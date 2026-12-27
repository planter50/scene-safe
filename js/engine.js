// Question selection and the adaptive exam.
import { D, question } from './data.js';
import { S, status } from './store.js';
import { GENS, generate } from './gen.js';
import { TOPICS, DOMAINS } from './topics.js';

const weighted = (items, w) => { let t = 0; const c = items.map(x => t += w(x)); const r = Math.random() * t; return items[c.findIndex(v => v >= r)]; };

export function pick({ topics = null, count = 20, mode = 'smart', dom = null, diff = null, types = null }) {
  const inT = q => (!topics || topics.includes(q.topic)) && (!dom || q.dom === dom) && (!diff || q.diff === diff) && (!types || types.includes(q.type));
  let pool = D.qs.filter(inT);
  if (mode === 'missed') pool = pool.filter(q => S.q[q.id] && !S.q[q.id].lastOk);
  if (mode === 'flagged') pool = pool.filter(q => S.flags[q.id]);
  if (mode === 'new') pool = pool.filter(q => !S.q[q.id]);
  const now = Date.now();
  const w = q => {
    const r = S.q[q.id], s = status(q.topic); let v = 1;
    if (!r) v = 3; else if (!r.lastOk) v = 5; else if (r.due < now) v = 2.5; else v = .25;
    if (s.pct !== null) v *= 1 + (100 - s.pct) / 60;
    return v;
  };
  const gens = mode === 'smart' && (!types || types.includes('mc')) ? Object.keys(GENS).filter(n => inT({ ...GENS[n], type: 'mc' })) : [];
  const out = [], used = new Set(), gcount = {};
  while (out.length < count) {
    const left = pool.filter(q => !used.has(q.id));
    const g = gens.filter(n => (gcount[n] || 0) < Math.max(1, Math.ceil(count / 12)));
    if (!left.length && !g.length) break;
    if (g.length && (!left.length || Math.random() < .22)) { const n = g[Math.floor(Math.random() * g.length)]; gcount[n] = (gcount[n] || 0) + 1; out.push(generate(n)); continue; }
    const q = weighted(left, w); used.add(q.id); out.push(q);
  }
  return out;
}
export function countFor(o) {
  const inT = q => (!o.topics || o.topics.includes(q.topic)) && (!o.dom || q.dom === o.dom) && (!o.diff || q.diff === o.diff) && (!o.types || o.types.includes(q.type));
  const p = D.qs.filter(inT);
  return { missed: p.filter(q => S.q[q.id] && !S.q[q.id].lastOk).length, flagged: p.filter(q => S.flags[q.id]).length, fresh: p.filter(q => !S.q[q.id]).length, all: p.length };
}
export function sizeUp() { // one medium question from every topic
  return TOPICS.map(t => { const p = D.qs.filter(q => q.topic === t.id && q.diff === 2 && q.type === 'mc'); return p[Math.floor(Math.random() * p.length)]; });
}

// --- Adaptive exam: a one-parameter (Rasch) model with a grid estimate of ability ---
const B = { 1: -1, 2: 0, 3: 1 };
export const CUT = 1; // ability at which a medium question is answered right about 73% of the time. Set a little strict on purpose.
export const scaled = th => Math.round(Math.max(100, Math.min(1500, 950 + (th > CUT ? 180 : 170) * (th - CUT))) / 10) * 10; // 100 to 1500, with 950 as the passing line, as on the real scale
const GRID = Array.from({ length: 81 }, (_, i) => -4 + i * .1);
const P = (th, b) => 1 / (1 + Math.exp(b - th));
export function ability(answers) {
  const w = GRID.map(th => { let l = -th * th / 4.5; for (const a of answers) { const p = P(th, B[a.diff]); l += Math.log(a.ok ? p : 1 - p); } return l; });
  const mx = Math.max(...w), e = w.map(x => Math.exp(x - mx)), s = e.reduce((a, b) => a + b);
  const th = GRID.reduce((a, t, i) => a + t * e[i], 0) / s, v = GRID.reduce((a, t, i) => a + (t - th) ** 2 * e[i], 0) / s;
  const above = GRID.reduce((a, t, i) => a + (t >= CUT ? e[i] : 0), 0) / s;
  return { th, se: Math.sqrt(v), above };
}
export const EXAMS = { full: { min: 70, max: 120, mins: 120 }, half: { min: 40, max: 40, mins: 40 } };

export function nextExamQuestion(ex) {
  const n = ex.items.length, { th } = ability(ex.items.filter(a => a.ok !== undefined));
  const have = {}; ex.items.forEach(a => have[a.dom] = (have[a.dom] || 0) + 1);
  const dom = Object.keys(DOMAINS).sort((a, b) => (DOMAINS[b].mid * (n + 1) - (have[b] || 0)) - (DOMAINS[a].mid * (n + 1) - (have[a] || 0)))[0];
  const used = new Set(ex.items.map(a => a.id)), tcount = {}; ex.items.forEach(a => tcount[a.topic] = (tcount[a.topic] || 0) + 1);
  const gused = {}; ex.items.forEach(a => { if (a.id.startsWith('gen:')) { const g = a.id.split(':')[1]; gused[g] = (gused[g] || 0) + 1; } });
  const gens = Object.keys(GENS).filter(g => g !== 'vocab' && GENS[g].dom === dom && (gused[g] || 0) < 2);
  if (gens.length && Math.random() < .15) return generate(gens[Math.floor(Math.random() * gens.length)]);
  const now = Date.now(), pool = D.qs.filter(q => q.dom === dom && !used.has(q.id)), special = ex.items.filter(a => a.type && a.type !== 'mc').length / Math.max(8, n);
  if (!pool.length) return gens.length ? generate(gens[0]) : D.qs.find(q => !used.has(q.id));
  const cost = q => Math.abs(B[q.diff] - th) + (tcount[q.topic] || 0) * .35 + (S.q[q.id]?.last > now - 3 * 864e5 ? .8 : 0) + (q.type !== 'mc' ? (special < .25 ? -.2 : 1.6) : 0) + Math.random() * .7;
  return pool.map(q => [cost(q), q]).sort((a, b) => a[0] - b[0])[0][1];
}
export function examDone(ex) {
  const cfg = EXAMS[ex.kind], a = ex.items.filter(x => x.ok !== undefined), n = a.length;
  if (n >= cfg.max) return true; if (n < cfg.min) return false;
  const { above } = ability(a); return above > .95 || above < .05;
}
export function examResult(ex) {
  const a = ex.items.filter(x => x.ok !== undefined), { th, above } = ability(a), dom = {};
  a.forEach(x => { const d = dom[x.dom] || (dom[x.dom] = [0, 0]); d[0]++; if (x.ok) d[1]++; });
  const enough = a.length >= EXAMS[ex.kind].min;
  return { ts: Date.now(), kind: ex.kind, n: a.length, right: a.filter(x => x.ok).length, th: +th.toFixed(2), above: +above.toFixed(3), pass: enough && th >= CUT, enough, dom, mins: Math.round((Date.now() - ex.start) / 6e4) };
}
export { question };
