// Interactive pieces used inside lessons and on the Drills page.
import { h, md, svg, say, onLeave, plural, fill } from './ui.js';
import { answerBox } from './quizui.js';
import { generate } from './gen.js';
import { rng, newSeed, shuffle } from './rng.js';
import { S, save, recordAnswer } from './store.js';
import { buzz } from './native.js';
import { MORE, RHYTHMS, LUNGS, PUPILS, lungPic, playLung, stopLung, strip, pupilPic } from './tools.js';

// --- sound ---
let ctx = null;
const audio = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
export function beep(f = 880, d = .06, v = .18, type = 'sine') { try { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d); } catch { } }
export function thump(v = .9) { try { const a = audio(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + .11); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(g).connect(a.destination); o.start(); o.stop(t + .17); } catch { } }

const panel = (title, ...kids) => h('section.widget', { 'aria-label': title }, h('h4', null, title), ...kids);
export { buzz };
export const best = (k, v, better = (a, b) => a > b) => { if (S.drills[k] === undefined || better(v, S.drills[k])) { S.drills[k] = v; save(); return true; } return false; };

// --- body figure ---
const bodyParts = back => [
  ['head', back ? 'Back of head and neck' : 'Face and front of neck', `<g><ellipse cx="70" cy="28" rx="17" ry="21"/><path d="M61 44h18v14H61z"/></g>`],
  ['trunk1', back ? 'Upper back' : 'Chest', `<path d="M46 60Q70 54 94 60L99 72 95 112H45L41 72Z"/>`],
  ['trunk2', back ? 'Lower back and buttocks' : 'Abdomen', `<path d="M45 113.5H95L98 160H42Z"/>`],
  ['armR', back ? 'Back of left arm' : 'Front of right arm', `<path d="M44 61Q31 63 29 82L21 128 13 170Q11 184 18 186 25 186 27 174L36 132 40 74Z"/>`],
  ['armL', back ? 'Back of right arm' : 'Front of left arm', `<path d="M96 61Q109 63 111 82L119 128 127 170Q129 184 122 186 115 186 113 174L104 132 100 74Z"/>`],
  ['legR', back ? 'Back of left leg' : 'Front of right leg', `<path d="M42 161.5H${back ? 69 : 61}L69 176 66 232 63 292 63 306H45L48 290 43 232Z"/>`],
  ['legL', back ? 'Back of right leg' : 'Front of left leg', `<path d="M98 161.5H${back ? 71 : 79}L71 176 74 232 77 292 77 306H95L92 290 97 232Z"/>`],
  ...(back ? [] : [['gen', 'Genitals', `<path d="M62.5 161.5H77.5L70 174Z"/>`]]),
];
const outline = `<g class="fig">${bodyParts(false).map(p => p[2]).join('')}</g>`;

// --- labelled picture with hotspots and a "find it" game ---
function hotspots(title, art, box, spots, { sequence = false } = {}) {
  const [W, H] = box; let cur = -1, game = null;
  const info = h('div.spot-info', { 'aria-live': 'polite' }, h('p', null, sequence ? 'Press Next to follow the path, or tap a number.' : 'Tap a number to see what it is.'));
  const dots = spots.map((s, i) => h('button.dot', { type: 'button', 'aria-label': `Point ${i + 1}`, style: { left: s[0] / W * 100 + '%', top: s[1] / H * 100 + '%' }, onclick: () => hit(i) }, i + 1));
  const pic = h('div.spot-pic', { style: { 'aspect-ratio': `${W}/${H}`, '--w': Math.max(W, 230) + 'px' } }, svg(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${art}</svg>`), dots);
  const show = i => { cur = i; dots.forEach((d, k) => d.classList.toggle('on', k === i)); fill(info, h('h5', null, `${i + 1}. ${spots[i][2]}`), md('p', spots[i][3])); };
  const ask = () => { if (!game.left.length) { fill(info, h('h5', null, `${game.right} of ${spots.length} on the first try`), h('p', null, game.right === spots.length ? 'All of them. Nice work.' : 'Go through the labels once more and try again.')); game = null; gb.textContent = 'Quiz me'; return; } game.t = game.left.pop(); game.miss = false; dots.forEach(d => d.classList.remove('on', 'wrong')); fill(info, h('h5', null, `Find: ${spots[game.t][2]}`), h('p', null, `${plural(game.left.length + 1, 'left', 'left')}. Tap the right number.`)); };
  const hit = i => { if (!game) return show(i); if (i === game.t) { if (!game.miss) game.right++; dots[i].classList.add('on'); say('Correct'); setTimeout(() => game && ask(), 420); } else { game.miss = true; dots[i].classList.add('wrong'); say('Not that one'); } };
  const gb = h('button.btn.quiet', { type: 'button', onclick: () => { if (game) { game = null; gb.textContent = 'Quiz me'; dots.forEach(d => d.classList.remove('on', 'wrong')); fill(info, h('p', null, 'Tap a number to see what it is.')); } else { game = { left: shuffle(spots.map((_, i) => i)), right: 0 }; gb.textContent = 'Stop quiz'; ask(); } } }, 'Quiz me');
  return panel(title, h('div.spot', null, pic, h('div', null, info, h('div.row', null, sequence && h('button.btn', { type: 'button', onclick: () => { if (!game) show((cur + 1) % spots.length); } }, 'Next'), gb))));
}

const tag = (x, y, t) => `<text x="${x}" y="${y}" class="lbl">${t}</text>`;
const W = {
  airwaymap: () => hotspots('The airway, from top to bottom', `
    <path class="skin" d="M180 2C228 2 252 34 250 74 249 108 232 134 212 146V170Q302 178 332 230V430H28V230Q58 178 148 170V146C128 134 111 108 110 74 108 34 132 2 180 2Z"/>
    <path class="air" d="M170 52Q180 44 190 52L194 76H166ZM156 92Q180 84 204 92 200 108 180 108 160 108 156 92Z"/>
    <path class="air" d="M172 76H188V122H172Z"/><path class="air" d="M170 122H190V146H170Z"/><path class="org2" d="M168 118Q180 108 192 118L188 124H172Z"/>
    <path class="air" d="M173 146H187V232H173Z"/><path class="rings" d="M172 160h16M172 172h16M172 184h16M172 196h16M172 208h16M172 220h16"/>
    <path class="lung" d="M152 214Q112 196 88 240 62 300 66 362 110 384 156 358 164 300 152 214ZM208 214Q248 196 272 240 298 300 294 362 250 384 212 352 196 300 208 214Z"/>
    <path class="tube" d="M180 228Q176 246 140 258M180 228Q184 246 220 258M140 258L112 280M140 258L126 306M112 280L92 306M112 280L108 318M126 306L118 344M126 306L142 336M220 258L248 280M220 258L234 306M248 280L268 306M248 280L252 318M234 306L242 344M234 306L220 336"/>
    <path class="dia" d="M48 388Q180 330 312 388"/>`, [360, 430], [
    [180, 64, 'Nose and mouth', 'Air is warmed, filtered and moistened. Infants breathe mostly through the nose.'],
    [180, 99, 'Pharynx', 'The throat. The tongue falls back here in an unresponsive patient and blocks the airway.'],
    [214, 118, 'Epiglottis', 'A flap that covers the airway when you swallow. Infection here (epiglottitis) can close the airway.'],
    [150, 138, 'Larynx', 'The voice box. Swelling here causes stridor and a hoarse voice.'],
    [180, 190, 'Trachea', 'The windpipe, held open by rings of cartilage. A shift to one side is a late sign of tension pneumothorax.'],
    [146, 256, 'Bronchi', 'The two main branches. The right is wider and straighter, so inhaled objects usually go there.'],
    [94, 330, 'Alveoli', 'Tiny sacs at the ends of the branches, where oxygen and carbon dioxide trade places. Fluid here makes **crackles**.'],
    [180, 362, 'Diaphragm', 'The main breathing muscle. It moves down to pull air in. Controlled by nerves from **C3 to C5**.']]),

  heart: () => hotspots('Follow the blood through the heart', `
    <path class="blue" d="M84 20H112V120H84ZM84 250H112V350H84Z"/><path class="red" d="M196 30Q250 6 262 70V120H232V76Q226 52 206 62Z"/><path class="blue" d="M162 236V70Q160 48 130 46V28Q186 26 190 70V236Z"/>
    <path class="red" d="M300 112H348V134H300ZM300 148H348V170H300Z"/>
    <path class="blue ch" d="M78 116Q60 120 60 160 60 206 96 212H164V130Q120 104 78 116Z"/><path class="blue2 ch" d="M96 220H168L184 340Q120 318 96 220Z"/>
    <path class="red ch" d="M220 130Q296 100 306 150 306 206 280 212H196V150Z"/><path class="red2 ch" d="M176 220H292Q290 320 196 362Z"/>
    <path class="wall" d="M174 214L190 360"/>
    ${tag(106, 164, 'RA')}${tag(118, 262, 'RV')}${tag(226, 166, 'LA')}${tag(226, 272, 'LV')}`, [380, 380], [
    [98, 60, 'Vena cava', 'Brings oxygen-poor blood back from the body.'], [82, 186, 'Right atrium', 'Collects blood from the body.'], [140, 292, 'Right ventricle', 'Pumps blood to the lungs.'],
    [142, 38, 'Pulmonary artery', 'The only artery that carries oxygen-**poor** blood. In the lungs, blood picks up oxygen and drops off carbon dioxide.'],
    [336, 140, 'Pulmonary veins', 'Bring oxygen-**rich** blood back from the lungs.'], [282, 186, 'Left atrium', 'Collects blood from the lungs. When the left side fails, pressure backs up into the lungs as pulmonary edema.'],
    [246, 312, 'Left ventricle', 'The strongest chamber. It pushes blood to the whole body.'], [246, 40, 'Aorta', 'The largest artery. The coronary arteries branch off right at its start.']], { sequence: true }),

  quadrants: () => hotspots('Abdominal organs', `
    <path class="skin" d="M22 10Q170-10 318 10L306 140Q298 240 322 390H18Q42 240 34 140Z"/>
    <path class="org1" d="M72 92Q120 60 196 86 190 128 128 140 84 142 72 92Z"/><path class="org3" d="M206 82Q258 74 250 118 236 150 196 142 176 128 206 118Z"/><path class="org2" d="M262 88Q286 92 280 124 268 142 256 122Z"/>
    <ellipse class="gb" cx="128" cy="146" rx="10" ry="16"/><path class="org4" d="M144 158Q200 146 252 156 252 170 204 170 160 176 144 170Z"/>
    <path class="colon" d="M92 336V206Q92 190 110 190H232Q250 190 250 206V320Q248 344 206 346"/><path class="org5" d="M118 214Q170 200 224 216 232 262 214 312 170 326 128 312 108 262 118 214Z"/><path class="colon2" d="M92 336Q98 354 112 358"/>
    <ellipse class="org4" cx="170" cy="364" rx="26" ry="16"/><path class="grid" d="M170 60V388M46 226H294"/>
    <g class="kid"><ellipse cx="68" cy="188" rx="11" ry="24"/><ellipse cx="274" cy="182" rx="11" ry="24"/></g>`, [340, 396], [
    [110, 104, 'Liver', 'Right upper quadrant. Solid and full of blood. Bleeds heavily when injured.'], [104, 162, 'Gallbladder', 'Right upper. Pain after fatty food, may refer to the right shoulder.'],
    [222, 104, 'Stomach', 'Left upper. Hollow. Air pushed in by hard BVM squeezes causes vomiting.'], [274, 112, 'Spleen', 'Left upper. Solid. The organ most often injured by blunt trauma. Refers pain to the **left shoulder**.'],
    [204, 163, 'Pancreas', 'Behind the stomach. Makes insulin. Pain goes through to the back.'], [68, 200, 'Kidneys', 'Behind the abdominal cavity on both sides. Stones cause flank pain moving to the groin.'],
    [170, 262, 'Small intestine', 'All four quadrants. Hollow. Leaks its contents when torn.'], [108, 350, 'Appendix', 'Right lower. Pain often starts near the navel and moves here.'],
    [250, 290, 'Descending colon', 'Left lower. Common site of diverticulitis.'], [170, 364, 'Bladder', 'Low in the middle. A full bladder can rupture in a pelvic injury.']]),

  pulses: () => hotspots('Pulse points', outline, [140, 312], [
    [78, 51, 'Carotid', 'Central. Beside the trachea. Use it in an unresponsive adult or child. Never press both sides at once.'], [103, 100, 'Brachial', 'Inner upper arm. Use it for **infants** and for blood pressure.'],
    [117, 162, 'Radial', 'Thumb side of the wrist. First choice in a responsive adult.'], [58, 172, 'Femoral', 'Central. In the crease of the groin.'],
    [54, 238, 'Popliteal', 'Behind the knee. At risk in a knee dislocation.'], [50, 290, 'Posterior tibial', 'Behind the inner ankle bone.'], [88, 302, 'Dorsalis pedis', 'Top of the foot. Check it before and after splinting a leg.']]),

  pads: () => hotspots('Where the pads go', `<path class="skin" d="M30 60Q60 26 118 24V4H182V24Q240 26 270 60L262 250H38Z"/><path class="ribs" d="M150 60V170M96 92Q150 78 204 92M90 118Q150 104 210 118M90 144Q150 132 210 144"/><path class="heartline" d="M150 126Q172 112 182 132 184 158 154 176 138 158 150 126Z"/><rect class="pad" x="72" y="62" width="52" height="64" rx="10" transform="rotate(-12 98 94)"/><rect class="pad" x="196" y="150" width="50" height="66" rx="10" transform="rotate(10 220 182)"/><circle class="pace" cx="206" cy="72" r="13"/>`, [300, 256], [
    [98, 94, 'First pad', 'Patient\'s upper **right** chest, below the collarbone.'], [221, 183, 'Second pad', 'Patient\'s lower **left** side, below the armpit. The current passes through the heart between the pads.'], [206, 72, 'Pacemaker bump', 'If you see a lump like this, keep the pad at least an inch away from it.']]),

  nfpa: () => {
    const info = h('div.spot-info', { 'aria-live': 'polite' }, h('p', null, 'Tap a color.'));
    const D = { b: ['Blue: health', '0 is no hazard. 4 can kill after a short exposure.'], r: ['Red: fire', '0 will not burn. 4 catches fire easily at normal temperatures.'], y: ['Yellow: reactivity', '0 is stable. 4 may explode by itself.'], w: ['White: special hazards', 'W with a line through it means that it reacts with water. OX means oxidizer.'] };
    const s = svg(`<svg viewBox="0 0 240 240" class="nfpa" role="group" aria-label="NFPA 704 diamond"><g transform="rotate(45 120 120)"><rect data-k="r" x="42" y="42" width="76" height="76" fill="#d32f2f"/><rect data-k="y" x="122" y="42" width="76" height="76" fill="#f2c200"/><rect data-k="b" x="42" y="122" width="76" height="76" fill="#1f5fc4"/><rect data-k="w" x="122" y="122" width="76" height="76" fill="#fff" stroke="#14213a" stroke-width="2"/></g><g class="nn"><text x="120" y="77" fill="#fff">3</text><text x="63" y="133" fill="#fff">2</text><text x="177" y="133" fill="#14213a">1</text><text x="120" y="189" fill="#14213a" class="st">W</text></g></svg>`);
    s.querySelectorAll('rect').forEach(r => { r.setAttribute('tabindex', 0); r.setAttribute('role', 'button'); r.setAttribute('aria-label', D[r.dataset.k][0]); const f = () => fill(info, h('h5', null, D[r.dataset.k][0]), h('p', null, D[r.dataset.k][1])); r.addEventListener('click', f); r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); });
    return panel('Read the diamond', h('div.spot', null, s, info));
  },

  domains: () => panel('Share of the exam', h('div.bars', null, [['Primary assessment', 39, 43], ['Treatment and transport', 20, 24], ['Scene size-up and safety', 15, 19], ['Operations', 10, 14], ['Secondary assessment', 5, 9]].map(([n, a, b]) => h('div.bar', null, h('span', null, n), h('div.track', null, h('i', { style: { width: (a + b) / 2 / 45 * 100 + '%' } })), h('b', null, `${a} to ${b}%`))))),

  gcs: () => scorer('GCS calculator', [
    ['Eyes', [[4, 'Open by themselves'], [3, 'Open to voice'], [2, 'Open to pain'], [1, 'Do not open']]],
    ['Verbal', [[5, 'Oriented'], [4, 'Confused'], [3, 'Wrong words'], [2, 'Sounds only'], [1, 'None']]],
    ['Motor', [[6, 'Follows commands'], [5, 'Pushes pain away'], [4, 'Pulls away from pain'], [3, 'Flexes (decorticate)'], [2, 'Extends (decerebrate)'], [1, 'None']]]],
    t => t === 15 ? 'Normal. Alert and following commands.' : t >= 13 ? 'Mild. Keep reassessing, since the trend matters most.' : t >= 9 ? 'Moderate. Watch the airway closely.' : 'Severe. Expect to manage the airway and go to a trauma center.'),
  apgar: () => scorer('APGAR calculator', [
    ['Appearance', [[2, 'Pink all over'], [1, 'Blue hands and feet'], [0, 'Blue or pale all over']]], ['Pulse', [[2, 'Over 100'], [1, 'Under 100'], [0, 'None']]],
    ['Grimace', [[2, 'Pulls away, sneezes, cries'], [1, 'Grimace only'], [0, 'No response']]], ['Activity', [[2, 'Active movement'], [1, 'Some bending'], [0, 'Limp']]], ['Respirations', [[2, 'Strong cry'], [1, 'Slow or weak'], [0, 'None']]]],
    t => t >= 7 ? 'Good. Routine care.' : t >= 4 ? 'Needs help. Stimulate and support breathing.' : 'Critical. Resuscitate now.'),

  pedsbp: () => { const o = h('output.big'), r = h('input', { type: 'range', min: 1, max: 10, value: 4, 'aria-label': 'Age in years', oninput: () => up() }); const l = h('p'); const up = () => { o.textContent = 70 + 2 * r.value; l.textContent = `Lowest acceptable systolic at age ${r.value}: 70 + (2 x ${r.value})`; }; up(); return panel('Minimum blood pressure for a child', r, o, l); },

  o2calc: () => {
    const p = h('input', { type: 'number', value: 1800, min: 0, max: 2200, step: 50 }), f = h('input', { type: 'number', value: 15, min: 1, max: 25 }), c = h('select', null, [['0.16', 'D cylinder'], ['0.28', 'E cylinder'], ['1.56', 'M cylinder']].map(([v, t]) => h('option', { value: v }, t))), o = h('output.big'), n = h('p');
    const up = () => { const m = Math.max(0, (p.value - 200) * c.value / f.value); o.textContent = isFinite(m) ? `${Math.round(m)} min` : ''; n.textContent = `(${p.value || 0} - 200) x ${c.value} / ${f.value || 0}`; }; [p, f, c].forEach(x => x.addEventListener('input', up)); up();
    return panel('How long will the oxygen last?', h('div.fields', null, h('label', null, 'Gauge (psi)', p), h('label', null, 'Flow (L/min)', f), h('label', null, 'Cylinder', c)), o, n);
  },

  breathpacer: () => {
    const M = { Adult: [6, 'One breath every 6 seconds'], 'Child or infant': [2.5, 'One breath every 2 to 3 seconds'], Newborn: [1.2, '30 to 60 breaths a minute'] }; let k = 'Adult', timer = null, sound = false;
    const lung = h('div.pacer', { 'aria-hidden': 'true' }, h('i')), t = h('p'), b = h('button.btn', { type: 'button', onclick: () => timer ? stop() : go() }, 'Start');
    const beat = () => { lung.classList.remove('in'); void lung.offsetWidth; lung.classList.add('in'); t.textContent = 'Squeeze'; if (sound) beep(520, .12, .12); setTimeout(() => { if (timer) t.textContent = 'Release and let them exhale'; }, 900); };
    const go = () => { clearInterval(timer); beat(); timer = setInterval(beat, M[k][0] * 1000); b.textContent = 'Stop'; }, stop = () => { clearInterval(timer); timer = null; b.textContent = 'Start'; t.textContent = M[k][1]; lung.classList.remove('in'); };
    onLeave(stop); t.textContent = M[k][1];
    const seg = h('div.seg', { role: 'group', 'aria-label': 'Patient' }, Object.keys(M).map(n => h('button', { type: 'button', 'aria-pressed': String(n === k), onclick: e => { k = n; [...seg.children].forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); if (timer) go(); else t.textContent = M[k][1]; } }, n)));
    return panel('Feel the ventilation rate', seg, h('div.pacer-row', null, lung, t), h('div.row', null, b, h('label.check', null, h('input', { type: 'checkbox', onchange: e => sound = e.target.checked }), 'Sound')));
  },
  cprmetronome: () => cprDrill(true),

  nines: () => {
    let infant = false; const on = new Set(); const o = h('output.big', null, '0%'), l = h('p', null, 'Tap the burned areas.');
    const val = id => { const p = id.split('-')[1]; if (p === 'head') return infant ? 9 : 4.5; if (p.startsWith('trunk')) return 9; if (p.startsWith('arm')) return 4.5; if (p.startsWith('leg')) return infant ? 6.75 : 9; return 1; };
    const fig = b => { const s = svg(`<svg viewBox="0 0 140 312" class="burn" role="group" aria-label="${b ? 'Back' : 'Front'} of the body">${bodyParts(b).map(([id, n, m]) => `<g data-id="${b ? 'b' : 'f'}-${id}" tabindex="0" role="button" aria-pressed="false" aria-label="${n}">${m}</g>`).join('')}</svg>`);
      s.querySelectorAll('[data-id]').forEach(g => { const t = () => { const id = g.dataset.id; on.has(id) ? on.delete(id) : on.add(id); g.setAttribute('aria-pressed', on.has(id)); l.textContent = `${g.getAttribute('aria-label')}: ${val(id)}%`; up(); }; g.addEventListener('click', t); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } }); }); return h('figure', null, s, h('figcaption', null, b ? 'Back' : 'Front')); };
    const up = () => o.textContent = +[...on].reduce((a, i) => a + val(i), 0).toFixed(1) + '%';
    const figs = h('div.figs', null, fig(false), fig(true));
    const seg = h('div.seg', { role: 'group', 'aria-label': 'Patient' }, ['Adult', 'Infant'].map((n, i) => h('button', { type: 'button', 'aria-pressed': String(!i), onclick: e => { infant = !!i; [...seg.children].forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); up(); } }, n)));
    return panel('Rule of nines', seg, h('div.nines', null, figs, h('div', null, o, l, h('button.btn.quiet', { type: 'button', onclick: () => { on.clear(); figs.querySelectorAll('[aria-pressed]').forEach(g => g.setAttribute('aria-pressed', 'false')); up(); l.textContent = 'Tap the burned areas.'; } }, 'Clear'))));
  },

  stroke: () => {
    const C = ['Face droops on one side', 'One arm drifts down', 'Speech is slurred or wrong', 'Sudden loss of balance', 'Sudden vision change'], on = new Set(), o = h('p.verdict', { 'aria-live': 'polite' });
    const up = () => o.textContent = on.size ? `${plural(on.size, 'abnormal sign')}. Treat as a stroke: check glucose, find last known well, call the stroke center.` : 'No signs selected. If the story still worries you, transport anyway.'; up();
    return panel('BE-FAST check', h('div.checks', null, C.map(c => h('label.check', null, h('input', { type: 'checkbox', onchange: e => { e.target.checked ? on.add(c) : on.delete(c); up(); } }), c))), o);
  },
  medcheck: () => stream(['nitro'], 'Give it or hold it?'),
  start: () => stream(['start'], 'Practice START tags'),
  ...MORE,
};
export const widget = n => W[n] ? W[n]() : h('p', null, '');

function scorer(title, groups, verdict) {
  const v = groups.map(g => g[1][0][0]), o = h('output.big'), t = h('p.verdict', { 'aria-live': 'polite' }), id = 's' + newSeed();
  const up = () => { const s = v.reduce((a, b) => a + b); o.textContent = s; t.textContent = verdict(s); }; up();
  return panel(title, h('div.scorer', null, groups.map(([n, os], i) => h('fieldset', null, h('legend', null, n), os.map(([p, l], k) => h('label.check', null, h('input', { type: 'radio', name: id + i, checked: k === 0, onchange: () => { v[i] = p; up(); } }), h('b', null, p), l))))), h('div.total', null, o, t));
}

// --- endless stream of generated questions ---
export function stream(names, title, { full = false } = {}) {
  let run = 0, n = 0, right = 0; const key = names.join('+'), body = h('div'), score = h('p.minor');
  const next = focus => {
    const q = generate(names[Math.floor(Math.random() * names.length)]); const go = h('button.btn', { type: 'button', disabled: true, onclick: () => grade() }, 'Check');
    const a = answerBox(q, ok => go.disabled = !ok), fb = h('div.fb', { 'aria-live': 'polite' }); let done = false;
    const grade = () => { if (done) return next(true); done = true; const ok = a.ok(); a.reveal(); n++; if (ok) { run++; right++; } else run = 0; const nb = best(key, run); recordAnswer(q, ok); buzz(ok ? 'good' : 'bad'); fb.className = 'fb ' + (ok ? 'good' : 'bad'); fill(fb, h('strong', null, ok ? 'Correct. ' : 'Not quite. '), q.why); go.textContent = 'Next one'; go.disabled = false; upd(nb); };
    fill(body, h('p.stem', null, q.stem), a.el, fb, h('div.row', null, go)); if (focus) body.querySelector('button')?.focus({ preventScroll: true });
  };
  const upd = () => score.textContent = n ? `${right} of ${n} correct. Streak ${run}, best ${S.drills[key] || 0}.` : `Best streak: ${S.drills[key] || 0}`;
  next(false); upd(); return full ? h('section.widget.streamx', null, score, body) : panel(title, score, body);
}

// --- CPR rate trainer ---
export function cprDrill(small) {
  let taps = [], met = null; const N = 30, bar = h('div.rate', { 'aria-hidden': 'true' }, h('i.zone'), h('i.pin')), o = h('output.big', null, '0'), msg = h('p.verdict', { 'aria-live': 'polite' }, `Tap ${N} compressions at 100 to 120 a minute. Space bar works too.`);
  const pad = h('button.press', { type: 'button', 'aria-label': 'Compress' }, h('span', null, 'Push'));
  const hit = () => {
    const t = performance.now(); buzz('medium'); if (taps.length && t - taps.at(-1) > 2500) taps = []; taps.push(t); pad.classList.remove('down'); void pad.offsetWidth; pad.classList.add('down');
    if (taps.length > 2) { const last = taps.slice(-6), bpm = 6e4 * (last.length - 1) / (last.at(-1) - last[0]); o.textContent = Math.round(bpm); bar.lastChild.style.left = Math.max(0, Math.min(100, (bpm - 60) / 120 * 100)) + '%'; msg.textContent = bpm < 98 ? 'Faster' : bpm > 122 ? 'Slower' : 'Good rate'; } else msg.textContent = 'Keep going';
    if (taps.length === N) { const iv = taps.slice(1).map((x, i) => 6e4 / (x - taps[i])), pct = Math.round(100 * iv.filter(b => b >= 96 && b <= 125).length / iv.length), avg = Math.round(6e4 * (N - 1) / (taps.at(-1) - taps[0])); best('cpr', pct); say(`Done. Average ${avg}. ${pct} percent on target.`); msg.textContent = `30 compressions at an average of ${avg} a minute, ${pct}% on target. Now give 2 breaths and go again. Best: ${S.drills.cpr}%.`; taps = []; }
  };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.focus({ preventScroll: true }); hit(); }); pad.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(); } else if (e.key === ' ') e.preventDefault(); });
  const mb = h('button.btn.quiet', { type: 'button', onclick: () => { if (met) { clearInterval(met); met = null; mb.textContent = 'Play a 110 beat'; } else { met = setInterval(() => { beep(700, .05, .15, 'square'); buzz('light'); }, 6e4 / 110); mb.textContent = 'Stop the beat'; } } }, 'Play a 110 beat'); onLeave(() => clearInterval(met));
  return panel(small ? 'Find the rhythm' : 'Compression rate trainer', h('div.cpr', null, pad, h('div', null, h('div.total', null, o, h('span', null, 'a minute')), bar, h('div.scale', { 'aria-hidden': 'true' }, h('span', null, '60'), h('span', null, '100 to 120'), h('span', null, '180')), msg)), h('div.row', null, mb));
}

// --- blood pressure by ear ---
export function bpDrill() {
  let sys, dia, hr, p = 0, inflating = false, dropping = false, last = 0, nextBeat = 0, raf = 0, eye = true, done = false;
  const g = svg(`<svg viewBox="0 0 240 240" class="gauge" role="img" aria-label="Pressure gauge"><circle class="rim" cx="120" cy="120" r="112"/><circle class="face" cx="120" cy="120" r="102"/>${Array.from({ length: 31 }, (_, i) => { const v = i * 10, a = (-140 + v / 300 * 280) * Math.PI / 180, b = v % 20 === 0, r = b ? 84 : 90, x = Math.sin(a), y = -Math.cos(a); return `<line x1="${120 + x * 97}" y1="${120 + y * 97}" x2="${120 + x * r}" y2="${120 + y * r}" class="${b ? 'maj' : ''}"/>${v % 40 === 0 ? `<text x="${120 + x * 69}" y="${125 + y * 69}">${v}</text>` : ''}`; }).join('')}<g class="needle"><path d="M120 34L124 120H116Z"/><circle cx="120" cy="120" r="9"/></g></svg>`);
  const needle = g.querySelector('.needle'), ear = h('div.ear', { 'aria-hidden': 'true' }, 'Beat'), msg = h('p.verdict', { 'aria-live': 'polite' }), si = h('input', { type: 'number', inputmode: 'numeric', 'aria-label': 'Systolic', placeholder: 'Systolic' }), di = h('input', { type: 'number', inputmode: 'numeric', 'aria-label': 'Diastolic', placeholder: 'Diastolic' });
  const set = b => { needle.style.transform = `rotate(${-140 + (p + b) / 300 * 280}deg)`; };
  const fresh = () => { const r = rng(newSeed()), k = r.int(0, 3); sys = [r.int(104, 134), r.int(76, 96), r.int(150, 196), r.int(110, 128)][k]; dia = Math.round((sys * (k === 3 ? .78 : r.int(58, 68) / 100)) / 2) * 2; sys = Math.round(sys / 2) * 2; hr = [r.int(64, 92), r.int(112, 136), r.int(60, 88), r.int(108, 126)][k]; p = 0; dropping = inflating = done = false; si.value = di.value = ''; msg.textContent = 'Pump the cuff to about 200, then open the valve and listen. The first beat is systolic. The last beat is diastolic.'; set(0); };
  const loop = t => { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; let b = 0; if (inflating) p = Math.min(290, p + 95 * dt); else if (dropping) { p = Math.max(0, p - (+slow.value) * dt); if (p <= 0) dropping = false; }
    if (dropping && t > nextBeat) { nextBeat = t + 6e4 / hr; if (p < sys && p > dia) { const mid = 1 - Math.abs((p - (sys + dia) / 2) / (sys - dia)) * .9; thump(.35 + mid * .6); buzz('light'); if (eye) { ear.classList.remove('hit'); void ear.offsetWidth; ear.classList.add('hit'); } b = 2; } }
    set(b); if (inflating || dropping) raf = requestAnimationFrame(loop); else raf = 0; };
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const slow = h('input', { type: 'range', min: 2, max: 10, value: 5, 'aria-label': 'How fast the pressure falls' });
  const pump = h('button.btn', { type: 'button' }, 'Hold to pump'); const up = () => { inflating = false; };
  pump.addEventListener('pointerdown', () => { audio(); inflating = true; dropping = false; run(); }); ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(e => pump.addEventListener(e, up)); pump.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { audio(); inflating = true; dropping = false; run(); } }); pump.addEventListener('keyup', up);
  const valve = h('button.btn', { type: 'button', onclick: () => { audio(); inflating = false; dropping = !dropping; run(); } }, 'Open or close valve');
  const check = h('button.btn', { type: 'button', onclick: () => { if (!si.value || !di.value) { msg.textContent = 'Enter both numbers.'; return; } const ok = Math.abs(si.value - sys) <= 6 && Math.abs(di.value - dia) <= 6; const pp = sys - dia; msg.textContent = `${ok ? 'Correct.' : 'Not quite.'} The pressure was ${sys}/${dia} with a pulse of ${hr}. ` + (sys < 100 && hr > 105 ? 'Low with a fast pulse: decompensated shock.' : pp / sys < .25 ? 'Narrow pulse pressure with a fast pulse: watch for compensated shock.' : sys > 145 ? 'High. Look for headache, vision changes or stroke signs.' : 'Within the normal range.'); if (!done && ok) { S.drills.bp = (S.drills.bp || 0) + 1; save(); } done = true; } }, 'Check reading');
  onLeave(() => { cancelAnimationFrame(raf); raf = 0; inflating = dropping = false; }); fresh();
  return panel('Blood pressure by ear', h('div.bp', null, h('div.gaugebox', null, g, ear), h('div', null, h('p', null, 'Turn your sound on, or watch the Beat light.'), h('div.row', null, pump, valve), h('label.slide', null, 'Valve speed', slow), h('label.check', null, h('input', { type: 'checkbox', checked: true, onchange: e => eye = e.target.checked }), 'Show the Beat light'), h('div.fields', null, si, di), h('div.row', null, check, h('button.btn.quiet', { type: 'button', onclick: fresh }, 'New patient')), msg)));
}

// --- count pulse and breathing ---
export function countDrill() {
  let hr, rr, timers = [], left = 30; const chest = h('div.chestbox', { 'aria-hidden': 'true' }, svg(`<svg viewBox="0 0 220 170"><path class="shoulders" d="M10 170Q14 84 78 66L90 46H130L142 66Q206 84 210 170Z"/><circle class="shoulders" cx="110" cy="28" r="24"/><path class="rise" d="M44 170Q48 100 110 94 172 100 176 170Z"/></svg>`), h('i.beatdot')), clock = h('output.big', null, '30'), msg = h('p.verdict', { 'aria-live': 'polite' }, 'You have 30 seconds. Count the chest rises first, then try again and count the flashes for the pulse.'), a = h('input', { type: 'number', placeholder: 'Breaths a minute', 'aria-label': 'Breaths per minute' }), b = h('input', { type: 'number', placeholder: 'Pulse a minute', 'aria-label': 'Pulse per minute' });
  const stop = () => { timers.forEach(clearInterval); timers = []; chest.classList.remove('live'); }; onLeave(stop);
  const fresh = () => { stop(); const r = rng(newSeed()); rr = r.pick([8, 12, 14, 16, 18, 20, 24, 28, 32, 36]); hr = r.pick([48, 56, 64, 72, 80, 88, 96, 108, 120, 132, 144]); a.value = b.value = ''; clock.textContent = 30; msg.textContent = 'New patient. Press Start counting.'; };
  const dot = chest.lastChild; const go = () => { stop(); left = 30; clock.textContent = 30; chest.style.setProperty('--rr', 60 / rr + 's'); void chest.offsetWidth; chest.classList.add('live'); timers.push(setInterval(() => { dot.classList.remove('hit'); void dot.offsetWidth; dot.classList.add('hit'); if (snd) thump(.3); }, 6e4 / hr)); timers.push(setInterval(() => { clock.textContent = --left; if (!left) { stop(); beep(440, .3); msg.textContent = 'Time. Multiply your count by 2 and enter it.'; } }, 1000)); }; let snd = false;
  fresh();
  return panel('Count pulse and breathing', h('div.bp', null, chest, h('div', null, clock, h('div.row', null, h('button.btn', { type: 'button', onclick: go }, 'Start counting'), h('button.btn.quiet', { type: 'button', onclick: fresh }, 'New patient')), h('label.check', null, h('input', { type: 'checkbox', onchange: e => { snd = e.target.checked; if (snd) audio(); } }), 'Pulse sound'), h('div.fields', null, a, b), h('button.btn', { type: 'button', onclick: () => { const ra = a.value && Math.abs(a.value - rr) <= 2, rb = b.value && Math.abs(b.value - hr) <= 6; if (!a.value && !b.value) { msg.textContent = 'Enter at least one number.'; return; } msg.textContent = `Breathing was ${rr} (${rr < 12 ? 'slow' : rr > 20 ? 'fast' : 'normal'} for an adult)${a.value ? ra ? ', and you got it' : `, and you entered ${a.value}` : ''}. Pulse was ${hr} (${hr < 60 ? 'slow' : hr > 100 ? 'fast' : 'normal'})${b.value ? rb ? ', and you got it' : `, and you entered ${b.value}` : ''}.`; if (ra && rb) { S.drills.count = (S.drills.count || 0) + 1; save(); } } }, 'Check'), msg)));
}

// --- matching game ---
export function matchDrill(sets) {
  let first = null, left = 0, t0 = 0, miss = 0, setName = Object.keys(sets)[0]; const grid = h('div.match'), msg = h('p.verdict', { 'aria-live': 'polite' });
  const deal = () => { const six = shuffle(sets[setName]).slice(0, 6), tiles = shuffle(six.flatMap(([a, b], i) => [[a, i, 0], [b, i, 1]])); left = 6; miss = 0; first = null; t0 = 0; msg.textContent = 'Match each term with its meaning.';
    fill(grid, ...tiles.map(([t, i]) => { const b = h('button.tile', { type: 'button', 'aria-pressed': 'false', onclick: () => { t0 ||= Date.now(); if (first === b) { b.setAttribute('aria-pressed', 'false'); first = null; return; } if (!first) { first = b; b.setAttribute('aria-pressed', 'true'); return; } const f = first; first = null; f.setAttribute('aria-pressed', 'false'); if (f._i === i) { f.classList.add('gone'); b.classList.add('gone'); f.disabled = b.disabled = true; say('Match'); if (!--left) { const s = Math.round((Date.now() - t0) / 1000) + miss * 3; const nb = best('match:' + setName, s, (x, y) => x < y); msg.textContent = `Finished in ${s} seconds${miss ? `, including ${miss * 3} for ${plural(miss, 'miss', 'misses')}` : ''}. ${nb ? 'New best.' : `Best: ${S.drills['match:' + setName]}.`}`; } } else { miss++; [f, b].forEach(x => { x.classList.add('no'); setTimeout(() => x.classList.remove('no'), 400); }); say('No match'); } } }, t); b._i = i; return b; })); };
  const sel = h('select', { 'aria-label': 'Set', onchange: e => { setName = e.target.value; deal(); } }, Object.keys(sets).map(k => h('option', { value: k }, k))); deal();
  return panel('Matching game', h('div.row', null, sel, h('button.btn.quiet', { type: 'button', onclick: deal }, 'Deal again')), grid, msg);
}
