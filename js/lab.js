// The Lab: drills that keep score, and the list of everything hands-on.
import { h, md, fill, plural, onLeave } from './ui.js';
import { shuffle } from './rng.js';
import { best, buzz, widget, cprDrill, bpDrill, countDrill } from './widgets.js';
import { RHYTHMS, LUNGS, PUPILS, lungPic, playLung, stopLung, strip, pupilPic } from './tools.js';
import { S } from './store.js';

// Name what you hear or see. keys: possible answers, show(k): the exhibit, info(k): what to learn from it
function nameIt({ key, keys, name, show, info, after, extra }) {
  let run = 0, k = null, last = null; const body = h('div'), score = h('p.minor');
  const upd = () => score.textContent = `Streak ${run}. Best ${S.drills[key] || 0}.`;
  const next = focus => {
    do k = keys[Math.floor(Math.random() * keys.length)]; while (k === last); last = k; const mine = k;
    const fb = h('div.fb', { 'aria-live': 'polite' }), nx = h('button.btn', { type: 'button', hidden: true, onclick: () => next(true) }, 'Next one');
    const bs = keys.map(x => h('button.pickb', { type: 'button', onclick: e => { const ok = x === mine; ok ? run++ : run = 0; best(key, run); buzz(ok ? 'good' : 'bad'); bs.forEach((b, i) => { b.disabled = true; if (keys[i] === mine) b.classList.add('good'); }); if (!ok) e.currentTarget.classList.add('bad'); fb.className = 'fb ' + (ok ? 'good' : 'bad'); fill(fb, h('strong', null, ok ? 'Correct. ' : `Not quite. It is ${name(mine)}. `), md('span', info(mine)), after?.(mine)); nx.hidden = false; nx.focus({ preventScroll: true }); upd(); } }, name(x)));
    fill(body, show(mine), h('div.picks', null, bs), fb, h('div.row', null, nx)); if (focus) bs[0].focus({ preventScroll: true });
  };
  upd(); next(); return h('section.widget', null, extra, body, score);
}
function ears() {
  onLeave(stopLung);
  return nameIt({ key: 'ears', keys: ['vesicular', 'wheeze', 'fine', 'rhonchi', 'stridor', 'diminished'], name: k => LUNGS[k][0], info: k => `${LUNGS[k][1]} Think of: ${LUNGS[k][2]}.`, after: k => h('div.snd', null, lungPic(k)),
    extra: h('p.minor', null, 'Press play and listen to a few breaths. Headphones help. After you answer, you see a picture of the sound.'),
    show: k => { let on = false; const b = h('button.btn.big', { type: 'button', onclick: () => { on = !on; on ? playLung(k) : stopLung(); b.textContent = on ? 'Stop' : 'Play the sound'; } }, 'Play the sound'); stopLung(); return h('div.row.listen', null, b); } });
}
const rhythms = () => nameIt({ key: 'rhythms', keys: ['sinus', 'tachy', 'brady', 'af', 'vt', 'vf', 'asystole'], name: k => RHYTHMS[k][0], info: k => `${RHYTHMS[k][1]} **AED:** ${RHYTHMS[k][2]}.`, show: k => strip(k, 1 + Math.floor(Math.random() * 1e6)), extra: h('p.minor', null, 'Six seconds. Is it regular? Is it fast or slow? Are the spikes narrow or wide?') });
const eyes = () => nameIt({ key: 'eyes', keys: ['equal', 'pin', 'wide', 'uneven'].filter(k => PUPILS[k]), name: k => PUPILS[k][0], info: k => PUPILS[k][2], show: pupilPic, extra: h('p.minor', null, 'Look at both pupils in the same light.') });

// --- one shift, twelve calls ---
const ACT = ['CPR now', 'Critical: treat life threats and go', 'Urgent: treat, then transport soon', 'Routine: take your time', 'Stay back until it is safe'];
const CALLS = [
  ['A man lies in a parking lot. He gasps once every ten seconds, and you feel no pulse.', 0, 'Gasps are not breathing. Start compressions and send for the AED.'],
  ['A woman collapsed at a bus stop. She does not respond, does not breathe, and has no pulse.', 0, 'Every minute without CPR lowers her chance of survival.'],
  ['A 4-year-old was pulled from a pool. No breathing, no pulse.', 0, 'Drowning: start with breaths, then CPR at 30:2 or 15:2.'],
  ['A cyclist hit a car. P 136, R 30, BP 84/60. The belly is hard.', 1, 'Bleeding inside. Ten minutes on scene at the most.'],
  ['A woman was stung by a bee. Hives, wheezing, BP 78/40.', 1, 'Anaphylaxis. Epinephrine now.'],
  ['A man is asleep with tiny pupils. R 4, SpO2 71%.', 1, 'Ventilate first, and then naloxone.'],
  ['A man with asthma sits bent forward and cannot finish a word. The chest is almost silent.', 1, 'A silent chest is worse than a loud one.'],
  ['A driver has a stab wound in the chest, full neck veins and BP 76/58.', 1, 'Think of a tension pneumothorax or tamponade.'],
  ['A woman at 34 weeks has a rigid belly, dark blood and P 128.', 1, 'Abruptio placentae. Left side, oxygen, go.'],
  ['An 81-year-old is newly confused. R 28, P 122, BP 86/50, T 102.8 F.', 1, 'Septic shock. Call it in early.'],
  ['A face droops on one side and one arm is weak since 40 minutes ago. Glucose 112.', 1, 'Stroke. Time is brain: go to a stroke center and call ahead.'],
  ['A man has chest pressure and sweats. P 96, BP 138/84, SpO2 96%.', 2, 'Possible heart attack. Rest, aspirin, 12-lead ECG, and an early call to the hospital.'],
  ['A teenager with diabetes is shaky but talks to you. Glucose 52.', 2, 'Awake and can swallow: oral glucose, then check again.'],
  ['A runner is dizzy, with cool, wet skin and normal thinking. T 100.6 F.', 2, 'Heat exhaustion. Cool place, lay flat, fluids if not nauseated.'],
  ['An older man fell. One leg is short and turned out. P 92, BP 142/80.', 2, 'Broken hip. Scoop stretcher, padding, watch for shock.'],
  ['A woman has pain in the lower right belly and a fever. P 98, BP 124/76.', 2, 'It may be appendicitis. Nothing by mouth.'],
  ['A child has a barking cough, pink skin, and plays with a toy.', 2, 'Mild croup. Keep the child calm on a parent\'s lap.'],
  ['A woman had a seizure that stopped by itself. She is sleepy, breathing well, SpO2 97%.', 2, 'Recovery position, glucose check, transport.'],
  ['A man turned his ankle on the stairs. Normal vital signs, good foot pulse.', 3, 'Splint it, and take the time to do it well.'],
  ['A cook has a small cut on a finger. The bleeding has stopped.', 3, 'Clean, dress, and offer transport.'],
  ['A woman has had a sore throat for two days. No trouble swallowing or breathing.', 3, 'Take a full history. She can sit.'],
  ['A man needs a ride to a scheduled dialysis visit. He feels well.', 3, 'Vital signs in the arm without the fistula.'],
  ['A boy has a nosebleed after bumping a door. He is alert and holds a towel.', 3, 'Lean forward and pinch for 10 to 15 minutes.'],
  ['A man lies on the kitchen floor. You smell gas as the door opens.', 4, 'Get out, keep others away, and call the fire department.'],
  ['A fight outside a bar. You hear that one man has a knife. Police are not there yet.', 4, 'Stage around the corner until police say that it is safe.'],
  ['A worker lies at the bottom of a manhole. A second worker went in and also collapsed.', 4, 'Bad air. Confined space rescue only, or you are number three.'],
  ['A car hit a pole, and a wire lies on the hood. The driver waves at you.', 4, 'Tell the driver to stay inside. Stay back until the utility company cuts the power.'],
  ['A truck is on its side and leaks. Three people nearby are coughing and rubbing their eyes.', 4, 'Upwind, uphill, and call hazmat.'],
];
function shift() {
  let q, i, right, t0; const body = h('div'), n = 12, time = k => { const m = 19 * 60 + k * 58 + (k * 37) % 23; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const pickSet = () => { const by = ACT.map((_, a) => shuffle(CALLS.filter(c => c[1] === a))), out = [...by[0].slice(0, 1), ...by[1].slice(0, 4), ...by[2].slice(0, 3), ...by[3].slice(0, 2), ...by[4].slice(0, 2)]; return shuffle(out); };
  const start = () => { q = pickSet(); i = right = 0; t0 = Date.now(); draw(true); };
  const draw = f => {
    if (i >= n) { const s = Math.round((Date.now() - t0) / 1000), nb = best('shift', right); fill(body, h('p.big.res', null, `${right} of ${n} calls sorted right`), h('p.verdict', null, right === n ? 'A perfect shift. Go home and sleep.' : right >= 9 ? 'A solid shift. Read the ones you missed again.' : 'A rough night. Review the primary assessment, and work another shift.'), h('p.minor', null, `${Math.floor(s / 60)} min ${s % 60} s. Best shift: ${S.drills.shift || 0} of ${n}.${nb ? ' New best.' : ''}`), h('div.row', null, h('button.btn', { type: 'button', onclick: start }, 'Work another shift'), h('a.btn.quiet', { href: '#/learn/primary' }, 'Lesson: Primary assessment'))); return; }
    const [t, a, w] = q[i], fb = h('div.fb', { 'aria-live': 'polite' }), nx = h('button.btn', { type: 'button', hidden: true, onclick: () => { i++; draw(true); } }, i === n - 1 ? 'End of shift' : 'Next call');
    const bs = ACT.map((o, k) => h('button.choice', { type: 'button', onclick: e => { const ok = k === a; if (ok) right++; buzz(ok ? 'good' : 'bad'); bs.forEach((b, j) => { b.disabled = true; if (j === a) b.classList.add('good'); }); if (!ok) e.currentTarget.classList.add('bad'); fb.className = 'fb ' + (ok ? 'good' : 'bad'); fill(fb, h('strong', null, ok ? 'Right. ' : `Not quite. ${ACT[a]}. `), w); nx.hidden = false; nx.focus({ preventScroll: true }); } }, h('span.txt', null, o)));
    fill(body, h('p.callno', null, h('b', null, time(i)), ` call ${i + 1} of ${n}`), h('p.stem', { tabindex: -1 }, t), h('div.choices', null, bs), fb, h('div.row', null, nx)); if (f && i) body.querySelector('.stem').focus({ preventScroll: true });
  };
  fill(body, h('p', null, 'Twelve calls between 19:00 and 07:00. For each one, decide how sick the patient is and how fast you move. The mix changes every shift.'), h('div.row', null, h('button.btn.big', { type: 'button', onclick: start }, 'Start the shift'))); return h('section.widget', null, body);
}
const W = n => () => widget(n), many = (...n) => () => h('div', null, n.map(widget));
export const LAB = [
  ['Keep score', {
    shift: ['Night shift', 'Twelve calls. Decide how sick each patient is, and how fast you move.', shift],
    ears: ['Name that lung sound', 'Listen first, and then see a picture of the sound.', ears],
    rhythms: ['Name that rhythm', 'A new strip every time. Would an AED shock it?', rhythms],
    eyes: ['Read the pupils', 'Equal, pinpoint, wide or unequal, and what it means.', eyes],
  }],
  ['Hands on', {
    bp: ['Blood pressure by ear', 'Pump the cuff, open the valve, listen for the first and last beat.', bpDrill], cpr: ['Compression rate', 'Tap 30 compressions at 100 to 120 a minute.', () => cprDrill()], count: ['Count pulse and breathing', 'Thirty seconds, one patient, two numbers.', countDrill], nines: ['Burn map', 'Shade the burned areas and see the total.', W('nines')],
    report: ['Fix the paperwork', 'Find what does not belong in a care report and in a radio report.', many('pcrfix', 'handoff')],
  }],
  ['Simulators', {
    perfusion: ['Pump, pipes and fluid', 'Move the sliders, and watch shock begin.', many('perfusion', 'shockstage', 'diamond')], air: ['How much air gets in?', 'Breaths, volume, oxygen level and the carbon dioxide wave.', many('minutevol', 'spo2', 'capno')], vitalage: ['Vital signs by age', 'Slide from newborn to adult.', many('vitalage', 'pat')], temp: ['Core temperature', 'From severe cold to heat stroke.', W('heatcold')], nrp: ['Newborn and labor', 'What does this baby need? Stay or go?', many('nrp', 'labor')], clock: ['Race the clock', 'Stroke timing and the ten minutes on scene.', many('strokeclock', 'platinum')],
  }],
  ['Yes or no', {
    sepsis: ['Could it be sepsis?', 'Tick what you find.', W('sepsis')], anaphyl: ['Is it anaphylaxis?', 'Two body systems, or low blood pressure.', W('anaphyl')], refusal: ['Can this patient refuse?', 'Capacity, step by step.', W('refusal')], cpapok: ['CPAP: yes or no?', 'Who gets it, and who must not.', W('cpapok')], smr: ['Spinal motion restriction?', 'Decide who needs a collar.', W('smr')],
  }],
  ['Sort it fast', {
    shocks: ['Shock and chest injuries', 'Which type of shock? Which chest injury?', many('shocktypes', 'chestinj')], bellies: ['Belly and pelvic pain', 'Match the story with the cause.', many('bellypain', 'gynpain')], poisons: ['Drugs and agents', 'Overdoses, nerve agents and more.', many('toxid', 'agents')], sugars: ['Low or high sugar?', 'Two emergencies that look alike from far away.', W('sugar2')], skins: ['Burns, eyes and splints', 'How deep, how to flush, how to splint.', many('burndepth', 'eyecare', 'splintpick')], asks: ['Questions and levels', 'AVPU, OPQRST and airway tools.', many('avpu', 'opqrst', 'adjunct')], rulesx: ['Consent and the rights', 'Which consent? Which "right" was missed?', many('consent', 'rights')], scenes: ['Zones, roles and transport', 'Hot or cold? Whose job? Which hospital?', many('zones', 'icsroles', 'fieldtri')], moves: ['Lifting and protection', 'Which device? Which precautions?', many('carry', 'isolation')],
  }],
  ['Pictures and words', {
    body: ['Name that part', 'Airway, heart, abdomen and pulse points. Press Quiz me on any picture.', many('airwaymap', 'heart', 'quadrants', 'pulses')], library: ['Sound and rhythm library', 'All lung sounds, heart rhythms and pupils, to browse.', many('lungsounds', 'strips', 'pupils')], looks: ['Skin, devices and placards', 'What it tells you at a glance.', many('skin', 'devices', 'placards', 'needs')], words: ['Build a medical word', 'Prefix, root and suffix.', many('wordbuild', 'directions', 'positions')], match: ['Matching game', 'Word parts, drugs, signs and abbreviations against the clock.', null],
  }],
];
export const DRILLS = Object.assign({}, ...LAB.map(x => x[1]));
