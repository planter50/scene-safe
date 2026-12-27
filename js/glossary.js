// The glossary page, and the short definitions that open from a word in a lesson.
import { h, md, fill, plural, toast, onLeave, say } from './ui.js';
import { D } from './data.js';
import { S, save } from './store.js';
import { seedFor } from './gen2.js';
import { shuffle } from './rng.js';
import { canSpeak, speak } from './native.js';

const full = t => t.def + (t.more ? ' ' + t.more : '');
const isSaved = t => !!S.terms?.[t.id];
const starBtn = (t, after) => { const b = h('button.star', { type: 'button', 'aria-pressed': String(isSaved(t)), 'aria-label': 'Save ' + t.term, title: 'Save this term', onclick: () => { S.terms ||= {}; isSaved(t) ? delete S.terms[t.id] : S.terms[t.id] = 1; save(); b.setAttribute('aria-pressed', String(isSaved(t))); say(isSaved(t) ? 'Saved' : 'Removed'); after?.(); } }); return b; };
let hush = null;
const sayBtn = t => canSpeak ? h('button.sayb', { type: 'button', 'aria-label': 'Hear ' + t.term, onclick: () => { hush?.(); hush = speak([t.term + '. ' + full(t).replace(/\*/g, '')], () => { hush = null; }); } }, 'Hear it') : null;
const letterOf = t => /^[a-z]/i.test(t.term) ? t.term[0].toUpperCase() : '#';

export function glossary(q, startQuizWith) {
  let cat = q.get('cat') || '', find = q.get('q') || ''; const cats = [...new Set(D.terms.map(t => t.cat))].sort((a, b) => a.localeCompare(b)), list = h('div.glist'), info = h('p.minor', { 'aria-live': 'polite' }), abc = h('nav.abc', { 'aria-label': 'Jump to a letter' });
  const box = h('input.search', { type: 'search', value: find, placeholder: 'Search 800+ terms, such as "stridor" or "NRB"'.replace('800+', D.terms.length), 'aria-label': 'Search the glossary', oninput: () => { find = box.value; draw(); } });
  const sel = h('select', { 'aria-label': 'Category', onchange: () => { cat = sel.value; draw(); } }, [['', 'All categories'], ['saved', 'My saved terms'], ...cats.map(c => [c, `${c} (${D.terms.filter(t => t.cat === c).length})`])].map(([v, t]) => h('option', { value: v, selected: v === cat }, t)));
  const now = () => { const v = find.trim().toLowerCase(), L = D.terms.filter(t => (!cat || (cat === 'saved' ? isSaved(t) : t.cat === cat)) && (!v || (t.term + ' ' + t.def).toLowerCase().includes(v))); if (!v) return L; const r = t => { const x = t.term.toLowerCase(); return x === v ? 0 : x.startsWith(v) ? 1 : x.includes(v) ? 2 : 3; }; return L.map((t, i) => [r(t), i, t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]); };
  const quizB = h('button.btn', { type: 'button', onclick: () => { const L = shuffle(now()).slice(0, 10); startQuizWith(L.map(t => `gen:vocab:${seedFor(D.terms.indexOf(t))}`), cat && cat !== 'saved' ? cat : cat ? 'My saved terms' : 'Glossary', L.length); } }, 'Quiz me');
  const cardB = h('button.btn.quiet', { type: 'button', onclick: () => { S.gset = now().map(t => t.id); save(); location.hash = '#/cards?set=glossary'; } }, 'Study as flashcards');
  const draw = () => {
    const L = now(), flat = !!find.trim(); info.textContent = L.length ? `${plural(L.length, 'term')}.` : cat === 'saved' && !flat ? 'You have not saved any terms yet. Tap the star beside a term to keep it here.' : `Nothing found for "${find}". Try fewer letters.`; quizB.disabled = cardB.disabled = !L.length;
    const groups = []; for (const t of L) { const k = flat ? '' : letterOf(t); if (!groups.length || groups.at(-1)[0] !== k) groups.push([k, []]); groups.at(-1)[1].push(t); }
    fill(list, groups.map(([k, G]) => h('section.gsec', { id: 'g-' + (k === '#' ? 'num' : k) }, k && h('h2', null, k), h('dl.gterms', null, G.map(t => h('div.gterm', null, h('dt', null, t.term, t.say && h('span.pron', null, t.say)), md('dd', full(t)), h('div.gmeta', null, h('span', null, t.cat), sayBtn(t), starBtn(t))))))));
    abc.hidden = flat || L.length < 30; fill(abc, abc.hidden ? null : groups.map(([k]) => h('button', { type: 'button', 'aria-label': `Letter ${k}`, onclick: () => document.getElementById('g-' + (k === '#' ? 'num' : k)).scrollIntoView() }, k)));
  };
  onLeave(() => { hush?.(); hush = null; }); draw();
  return h('div.page.glossary', null, h('header.head', null, h('h1', { tabindex: -1 }, 'Glossary'), h('p.lead', null, 'The words, abbreviations and signs that EMTs and other medical professionals use, in plain English. Words in capitals are said with more stress.')), h('div.gtools', null, box, sel, h('div.row', null, quizB, cardB, info)), abc, list);
}

// --- tap a word in a lesson to see what it means ---
let rx = null, by = null;
function build() { // only hard words (the ones with a pronunciation) and abbreviations, so that lessons stay easy to read
  const T = D.terms.filter(t => t.say || /^[A-Z][A-Za-z]*[A-Z0-9]$/.test(t.term) && !['OD', 'PE', 'CC', 'CO', 'OB', 'EMT', 'EMS', 'ABC', 'IN', 'ED', 'HR', 'BP', 'RR', 'CPR', 'AED'].includes(t.term)); by = new Map();
  const name = t => t.term.toLowerCase(); for (const t of T) if (!by.has(name(t))) by.set(name(t), t);
  const abbr = T.filter(t => !t.say || /^[A-Z]{3,}$/.test(t.term)).map(t => t.term), word = T.filter(t => !abbr.includes(t.term)).map(t => t.term); const E = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), L = a => a.sort((x, y) => y.length - x.length).map(E).join('|');
  rx = [new RegExp(`(^|[^\\w-])((?:${L(word)})s?)(?![\\w-])`, 'gi'), new RegExp(`(^|[^\\w-])(${L(abbr)})(?![\\w-])`, 'g')];
}
let open = null;
export function closeDef() { if (!open) return; const { el, from } = open; open = null; el.remove(); hush?.(); hush = null; if (from?.isConnected) from.setAttribute('aria-expanded', 'false'); }
function showDef(t, from) {
  if (open?.from === from) return closeDef(); closeDef();
  const el = h('div.defbox', { role: 'dialog', 'aria-label': t.term }, h('button.defx', { type: 'button', 'aria-label': 'Close', onclick: () => { closeDef(); from.focus({ preventScroll: true }); } }), h('p.defw', null, h('strong', null, t.term), t.say && h('span.pron', null, t.say)), md('p', full(t)), h('div.row', null, sayBtn(t), starBtn(t), h('a', { href: '#/glossary?q=' + encodeURIComponent(t.term) }, 'Open the glossary')));
  document.body.append(el); from.setAttribute('aria-expanded', 'true'); open = { el, from }; say(`${t.term}: ${full(t).replace(/\*/g, '')}`);
}
addEventListener('keydown', e => { if (e.key === 'Escape' && open) { const f = open.from; closeDef(); f?.focus?.(); } });
addEventListener('click', e => { if (open && !open.el.contains(e.target) && !e.target.closest?.('.def')) closeDef(); });
export function linkTerms(root) {
  if (!rx) build(); onLeave(closeDef); const seen = new Set(), nodes = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('button, a, h1, h2, h3, h4, h5, summary, label, svg, .tryit, .widget, .reveals, .stem') ? NodeFilter.FILTER_REJECT : n.data.trim().length > 3 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP });
  while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) {
    const hits = []; for (const r of rx) for (const m of n.data.matchAll(r)) hits.push([m.index + m[1].length, m[2]]);
    const bits = []; let at = 0; for (const [i, s] of hits.sort((a, b) => a[0] - b[0])) { if (i < at) continue; const t = by.get(s.toLowerCase()) || by.get(s.toLowerCase().replace(/s$/, '')); if (!t || seen.has(t.id)) continue; seen.add(t.id); bits.push(n.data.slice(at, i)); const b = h('button.def', { type: 'button', 'aria-expanded': 'false', 'aria-haspopup': 'dialog', onclick: () => showDef(t, b) }, s); bits.push(b); at = i + s.length; }
    if (bits.length) { bits.push(n.data.slice(at)); n.replaceWith(...bits); }
  }
  return root;
}
