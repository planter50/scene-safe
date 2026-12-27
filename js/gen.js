// Question generators. Each one builds a fresh question from a seed, so the
// numbers and patients change every time but any question can be rebuilt from its id.
import { rng, newSeed } from './rng.js';
import { EXTRA } from './gen2.js';

const mc = (good, bad) => [{ text: good, ok: true }, ...bad.map(t => ({ text: t, ok: false }))];
const fromSet = (good, all) => mc(good, all.filter(x => x !== good).slice(0, 3));
const near = (r, v, deltas) => { const s = new Set(); for (const d of r.shuffle(deltas)) { if (v + d > 0 && s.size < 3) s.add(v + d); } return [...s]; };
const who = r => { const m = r.chance(.5); return { he: m ? 'He' : 'She', his: m ? 'his' : 'her', man: m ? 'man' : 'woman', boy: m ? 'boy' : 'girl', him: m ? 'him' : 'her' }; };
const DEVICE = ['Nasal cannula', 'Non-rebreather mask', 'BVM with high-flow oxygen', 'No oxygen needed'];
const TAGS = ['Red', 'Yellow', 'Green', 'Black'];

export const GENS = {
  minsbp: { topic: 'lifespan', dom: 'pa', diff: 2, name: 'Child blood pressure', make(r) {
    const age = r.int(1, 10), v = 70 + 2 * age;
    return { stem: `What is the lowest acceptable systolic blood pressure for a ${age}-year-old?`, opts: mc(`${v} mmHg`, near(r, v, [-12, -8, 10, 14, -18, 20]).map(x => `${x} mmHg`)), why: `70 + (2 x ${age}) = ${v}. Anything lower is hypotension, which is a late sign of shock in a child.` };
  } },
  childsbp: { topic: 'peds', dom: 'pa', diff: 3, name: 'Is this child in shock?', make(r) {
    const age = r.int(2, 9), min = 70 + 2 * age, low = r.chance(.5), sbp = low ? min - r.int(4, 14) : min + r.int(12, 24), p = who(r);
    const good = low ? 'Decompensated shock' : 'Compensated shock';
    return { stem: `A ${age}-year-old ${p.boy} was hit by a car. ${p.he} is pale and sleepy with a heart rate of ${r.int(150, 176)}, capillary refill of ${r.int(3, 5)} seconds and a systolic pressure of ${sbp}. What is this?`, opts: fromSet(good, ['Decompensated shock', 'Compensated shock', 'Normal vital signs for age', 'Rising skull pressure']), why: `The lowest acceptable systolic at this age is 70 + (2 x ${age}) = ${min}. At ${sbp}, ${p.his} pressure is ${low ? 'below the limit, so the body can no longer compensate' : 'still being held up, but the fast pulse and slow refill show poor perfusion'}.` };
  } },
  gcs: { topic: 'secondary', dom: 'sa', diff: 3, name: 'Glasgow Coma Scale', make(r) {
    const E = [[4, 'opens {his} eyes without prompting'], [3, 'opens {his} eyes when you speak'], [2, 'opens {his} eyes only when you pinch {his} shoulder'], [1, 'does not open {his} eyes at all']];
    const V = [[5, 'answers every question correctly'], [4, 'speaks in sentences but is confused about the date and place'], [3, 'says random words that do not make sense'], [2, 'only moans'], [1, 'makes no sound']];
    const M = [[6, 'follows commands'], [5, 'reaches for your hand to push away the painful stimulus'], [4, 'pulls away from pain'], [3, 'curls {his} arms toward the chest when pinched'], [2, 'stiffly extends {his} arms when pinched'], [1, 'does not move']];
    let e = r.int(0, 3), v = Math.min(4, Math.max(0, e + r.int(-1, 1))), m = Math.min(5, Math.max(0, e + r.int(-1, 2)));
    if (e === 0) { v = r.int(0, 1); m = 0; }
    const p = who(r), t = E[e][0] + V[v][0] + M[m][0], f = s => s.replace(/\{his\}/g, p.his);
    const ds = near(r, t, [-2, 1, 2, -1, 3, -3]).filter(x => x >= 3 && x <= 15); let k = 3; while (ds.length < 3) { if (k !== t && !ds.includes(k)) ds.push(k); k++; }
    return { stem: `A ${r.int(19, 80)}-year-old ${p.man} ${f(E[e][1])}, ${f(V[v][1])} and ${f(M[m][1])}. What is the GCS score?`, opts: mc(String(t), ds.map(String)), why: `Eyes ${E[e][0]} + verbal ${V[v][0]} + motor ${M[m][0]} = ${t}.${t <= 8 ? ' At 8 or less, expect to manage the airway.' : ''}` };
  } },
  apgar: { topic: 'ob', dom: 'sa', diff: 3, name: 'APGAR score', make(r) {
    const A = ['blue all over', 'pink with blue hands and feet', 'pink all over'], P = ['no pulse', `a pulse of ${r.int(70, 96)}`, `a pulse of ${r.int(110, 160)}`], G = ['no reaction to stimulation', 'a grimace when stimulated', 'a sneeze and strong pull away when stimulated'], C = ['limp', 'some bending of the arms and legs', 'active movement'], R = ['no breathing', 'slow, weak breaths', 'a strong cry'];
    const lo = r.int(0, 1), s = [0, 1, 2, 3, 4].map(() => r.int(lo, 2)); if (s[1] === 0) { s[2] = s[3] = s[4] = 0; }
    const t = s.reduce((a, b) => a + b);
    const ds = near(r, t, [-2, 2, 1, -1, 3, -3]).filter(x => x <= 10); let k = 0; while (ds.length < 3) { if (k !== t && !ds.includes(k)) ds.push(k); k++; }
    return { stem: `One minute after birth a baby is ${A[s[0]]}, with ${P[s[1]]}, ${G[s[2]]}, ${C[s[3]]} and ${R[s[4]]}. What is the APGAR score?`, opts: mc(String(t), ds.map(String)), why: `Appearance ${s[0]}, pulse ${s[1]}, grimace ${s[2]}, activity ${s[3]}, respirations ${s[4]}. Total ${t}. Never delay care to work out the score.` };
  } },
  nitro: { topic: 'pharm', dom: 'tx', diff: 3, name: 'Give or hold nitroglycerin', make(r) {
    const p = who(r), problem = r.pick(['none', 'none', 'bp', 'ed', 'rx', 'max']);
    const sbp = problem === 'bp' ? r.int(76, 96) : r.int(112, 168), dbp = Math.round(sbp * .62), taken = problem === 'max' ? 3 : r.int(0, 2);
    const drug = r.pick(['sildenafil', 'tadalafil', 'vardenafil']);
    const rx = problem === 'rx' ? `The nitroglycerin in the house belongs to ${p.his} neighbor.` : `${p.he} has ${p.his} own nitroglycerin.`;
    const ed = problem === 'ed' ? ` ${p.he} took ${drug} ${r.int(8, 20)} hours ago.` : ` ${p.he} takes no other medications.`;
    const R = { none: 'Assist with one dose, then recheck blood pressure', bp: 'Hold it, because the systolic pressure is too low', ed: `Hold it, because of the ${drug}`, rx: 'Hold it, because it is not the patient\'s prescription', max: 'Hold it, because the maximum has been reached' };
    const good = R[problem], others = r.shuffle(Object.entries(R).filter(([k]) => k !== problem).map(([, v]) => v));
    if (problem !== 'none') { const g = others.indexOf(R.none); others.splice(g, 1); others.unshift(R.none); }
    const why = { none: `Systolic is ${sbp}, it is ${p.his} own prescription, no interacting drug was taken, and fewer than 3 doses have been used. Recheck pressure after every dose.`, bp: `A systolic of ${sbp} is under 100. Nitroglycerin would lower it further.`, ed: `${drug[0].toUpperCase() + drug.slice(1)} within 24 to 48 hours can cause a dangerous drop in blood pressure.`, rx: 'EMTs may assist only with the patient\'s own prescription.', max: 'The usual limit is 3 doses, 5 minutes apart. Contact medical control for more.' };
    return { stem: `A ${r.int(48, 79)}-year-old ${p.man} has crushing chest pain. BP is ${sbp}/${dbp}. ${rx}${ed}${taken ? ` ${p.he} has taken ${taken} dose${taken > 1 ? 's' : ''} so far.` : ''} What should you do about nitroglycerin?`, opts: mc(good, others.slice(0, 3)), why: why[problem] };
  } },
  device: { topic: 'vent', dom: 'pa', diff: 2, name: 'Pick the oxygen device', make(r) {
    const p = who(r), k = r.int(0, 3); let s, why;
    if (k === 0) { s = `is alert and speaks in full sentences. ${p.he} is breathing ${r.int(18, 22)} times a minute with good chest rise. SpO2 is ${r.int(91, 93)}% and ${p.he.toLowerCase()} has mild shortness of breath`; why = 'Mild hypoxia with adequate breathing. A cannula at 2 to 6 L/min is enough to reach 94%.'; }
    if (k === 1) { s = `is alert, pale and sweaty after ${r.pick(['a high-speed crash', 'a long fall', 'vomiting blood'])}. ${p.he} is breathing ${r.int(22, 28)} times a minute with good chest rise. SpO2 is ${r.int(84, 90)}%`; why = 'Breathing is adequate, but the patient is in shock and very hypoxic. Use high-flow oxygen by mask.'; }
    if (k === 2) { const slow = r.chance(.5); s = `is ${r.pick(['sleepy and hard to wake', 'confused and tiring'])}. ${p.he} is breathing ${slow ? r.int(4, 8) : r.int(34, 42)} times a minute with ${slow ? 'little' : 'shallow'} chest rise. SpO2 is ${r.int(74, 85)}%`; why = `${slow ? 'Slow' : 'Fast, shallow'} breathing with a falling mental state is inadequate. A mask cannot help if air is not moving, so ventilate.`; }
    if (k === 3) { s = `is alert and comfortable with a sprained wrist. ${p.he} is breathing ${r.int(13, 18)} times a minute with good chest rise. SpO2 is ${r.int(96, 99)}%`; why = 'Oxygen level is normal, with no distress and no sign of shock. Oxygen is not needed.'; }
    return { stem: `A ${r.int(20, 78)}-year-old ${p.man} ${s}. Which is the best choice?`, opts: mc(DEVICE[k], DEVICE.filter((_, i) => i !== k)), why };
  } },
  start: { topic: 'mci', dom: 'sc', diff: 2, name: 'START triage tags', make(r) {
    const p = who(r), k = r.pick(['walk', 'dead', 'opened', 'rr', 'pulse', 'mental', 'yellow', 'yellow']);
    const rr = r.int(12, 28), inj = r.pick(['a broken leg', 'back pain', 'burns on both legs', 'a crushed foot', 'a deep cut on the thigh with bleeding controlled']);
    const c = {
      walk: ['Green', `walks over to you holding ${p.his} ${r.pick(['wrist', 'forehead', 'shoulder'])} and answers your questions`, 'Anyone who can walk is green at first. Reassess them later.'],
      dead: ['Black', `is not breathing. You open the airway, and ${p.he.toLowerCase()} still does not breathe`, 'Not breathing after the airway is opened is black in START.'],
      opened: ['Red', `is not breathing. You open the airway, and ${p.he.toLowerCase()} begins to breathe`, 'Needing help to open the airway makes the patient red.'],
      rr: ['Red', `cannot walk and is breathing ${r.int(32, 44)} times a minute`, 'Over 30 breaths a minute is red. Stop there and move on.'],
      pulse: ['Red', `cannot walk, is breathing ${rr} times a minute and has no radial pulse`, 'Breathing passes, but perfusion fails. That is red.'],
      mental: ['Red', `cannot walk, is breathing ${rr} times a minute, has a radial pulse and does not follow commands`, 'Breathing and perfusion pass, but mental status fails. That is red.'],
      yellow: ['Yellow', `has ${inj} and cannot walk. ${p.he} is breathing ${rr} times a minute, has a radial pulse and follows commands`, `Passes 30, 2, can do, but cannot walk. That is yellow.`],
    }[k];
    return { stem: `Mass casualty incident: an adult ${p.man} ${c[1]}. Which START tag?`, opts: mc(c[0], TAGS.filter(t => t !== c[0])), why: c[2] };
  } },
  jump: { topic: 'mci', dom: 'sc', diff: 3, name: 'JumpSTART for children', make(r) {
    const p = who(r), age = r.int(2, 7), k = r.pick(['breaths', 'black', 'rr', 'ok', 'afterbreaths']);
    const c = {
      breaths: ['Give 5 rescue breaths', 'is not breathing after you open the airway, but has a pulse', 'JumpSTART gives a child with a pulse 5 rescue breaths, because children often stop breathing before the heart stops.'],
      black: ['Tag black', 'is not breathing after you open the airway, and has no pulse', 'No breathing and no pulse is black in JumpSTART.'],
      rr: ['Tag red', `is breathing ${r.chance(.5) ? r.int(6, 13) : r.int(47, 60)} times a minute`, 'Under 15 or over 45 breaths a minute is red for a child.'],
      ok: ['Tag yellow', `cannot walk because of a broken leg, is breathing ${r.int(18, 40)} times a minute, has a pulse and is alert`, 'All checks pass, but the child cannot walk. That is yellow.'],
      afterbreaths: ['Tag red', 'was not breathing but had a pulse. You gave 5 rescue breaths, and breathing has started', 'Breathing that returns after rescue breaths is red.'],
    }[k];
    return { stem: `Mass casualty incident: a ${age}-year-old ${p.boy} ${c[1]}. What is your next step using JumpSTART?`, opts: fromSet(c[0], r.shuffle(['Give 5 rescue breaths', 'Tag black', 'Tag red', 'Tag yellow'])), why: c[2] };
  } },
  nines: { topic: 'burns', dom: 'pa', diff: 3, name: 'Rule of nines', make(r) {
    const inf = r.chance(.3);
    const parts = inf ? [['the whole head', 18], ['the chest and abdomen', 18], ['the whole back', 18], ['one whole arm', 9]] : [['the whole head', 9], ['the chest and abdomen', 18], ['the whole back', 18], ['one whole arm', 9], ['both arms', 18], ['one whole leg', 18], ['the front of one leg', 9], ['both legs', 36], ['the chest only', 9]];
    let a, b; do { [a, b] = r.shuffle(parts); } while (/arm/.test(a[0]) && /arm/.test(b[0]) || /leg/.test(a[0]) && /leg/.test(b[0]) || /chest/.test(a[0]) && /chest/.test(b[0]));
    const t = a[1] + b[1];
    return { stem: `${inf ? 'An infant' : 'An adult'} has partial thickness burns to ${a[0]} and ${b[0]}. About how much of the body is burned?`, opts: mc(t + '%', near(r, t, [-9, 9, 18, -18, 27]).map(x => x + '%')), why: `${a[0][0].toUpperCase() + a[0].slice(1)} is ${a[1]}% and ${b[0]} is ${b[1]}%, for a total of ${t}%.${inf ? ' An infant\'s head counts as 18%.' : ''}` };
  } },
  vsig: { topic: 'shock', dom: 'pa', diff: 3, name: 'Read the vital signs', make(r) {
    const k = r.int(0, 3), age = r.int(20, 58), p = who(r); let v, why;
    const names = ['Blood loss with compensated shock', 'Blood loss with decompensated shock', 'Rising skull pressure', 'Neurogenic shock'];
    if (k === 0) { const s = r.int(106, 124); v = `BP ${s}/${s - r.int(18, 25)}, pulse ${r.int(112, 128)}, breathing ${r.int(22, 28)}, skin pale and cool`; why = 'Pressure is still normal, but the pulse is fast, the skin is pale and the pulse pressure is narrow.'; }
    if (k === 1) { const s = r.int(68, 86); v = `BP ${s}/${Math.round(s * .65)}, pulse ${r.int(128, 148)}, breathing ${r.int(28, 36)}, skin pale and wet`; why = 'Low pressure with a fast pulse means that compensation has failed.'; }
    if (k === 2) { const s = r.int(188, 226); v = `BP ${s}/${r.int(92, 108)}, pulse ${r.int(42, 54)}, breathing irregular`; why = 'High pressure, slow pulse and irregular breathing are Cushing\'s triad.'; }
    if (k === 3) { const s = r.int(74, 88); v = `BP ${s}/${Math.round(s * .6)}, pulse ${r.int(50, 64)}, breathing ${r.int(12, 18)}, skin warm and dry below the chest`; why = 'Low pressure with a slow pulse and warm, dry skin points to spinal cord injury.'; }
    return { stem: `A ${age}-year-old ${p.man} fell from a roof. ${v}. What do these signs suggest?`, opts: mc(names[k], names.filter((_, i) => i !== k)), why };
  } },
  agevitals: { topic: 'lifespan', dom: 'pa', diff: 2, name: 'Normal vitals by age', make(r) {
    const A = [['newborn', [110, 170], [34, 56]], ['10-month-old', [108, 150], [28, 46]], ['2-year-old', [96, 140], [22, 29]], ['8-year-old', [76, 112], [16, 20]], ['35-year-old', [62, 96], [13, 19]]];
    const k = r.int(0, 4), a = A[k], hr = r.int(...a[1]), rr = r.int(...a[2]);
    const good = `Heart rate ${hr}, breathing ${rr}`;
    const bad = k <= 2 ? [`Heart rate ${r.int(52, 68)}, breathing ${r.int(8, 14)}`, `Heart rate ${r.int(200, 230)}, breathing ${r.int(66, 80)}`, `Heart rate ${r.int(70, 82)}, breathing ${r.int(10, 15)}`] : [`Heart rate ${r.int(136, 160)}, breathing ${r.int(34, 44)}`, `Heart rate ${r.int(34, 46)}, breathing ${r.int(5, 9)}`, `Heart rate ${r.int(140, 170)}, breathing ${r.int(8, 10)}`];
    return { stem: `Which set of vital signs is normal for a resting ${a[0]}?`, opts: mc(good, bad), why: 'Younger patients have faster hearts and faster breathing. Slow numbers in a small child are a danger sign.' };
  } },
  fieldtriage: { topic: 'trauma', dom: 'tx', diff: 3, name: 'Field triage: red or yellow', make(r) {
    const red = [`a stab wound to the ${r.pick(['neck', 'chest', 'abdomen', 'groin'])}`, 'an unstable pelvis after a crash', `a room-air SpO2 of ${r.int(80, 88)}% after a chest injury`, 'a tourniquet in place for a leg that will not stop bleeding', `a systolic pressure of ${r.int(92, 106)} at age ${r.int(68, 86)} after a fall`, 'a head injury and does not follow commands', 'an amputation through the forearm', 'new numbness and weakness in both legs after a fall'];
    const yel = [`a sore ankle after a fall of ${r.int(12, 20)} feet, with normal vital signs`, 'minor cuts after being thrown from a car, with normal vital signs', 'a small bump on the head and takes a blood thinner, with normal vital signs', `a bruised hip after being thrown from a motorcycle at ${r.int(30, 45)} mph, with normal vital signs`, 'mild belly soreness after a crash at 26 weeks pregnant, with normal vital signs'];
    const non = ['a sprained ankle after stepping off a curb, with normal vital signs', 'a cut finger from a kitchen knife, with bleeding controlled', 'a sore wrist after tripping on a rug at age 30, with normal vital signs'];
    const L = ['Red: highest-level trauma center available', 'Yellow: trauma center preferred, any level', 'Neither: no trauma center criteria', 'Black: do not transport'];
    const k = r.pick([0, 0, 1, 1, 2]);
    return { stem: `A patient has ${r.pick([red, yel, non][k])}. How does the national field triage guideline class this patient?`, opts: mc(L[k], L.filter((_, i) => i !== k)), why: ['This is an injury pattern or vital sign with a high risk of serious injury.', 'This is a mechanism or risk factor with a moderate risk of serious injury.', 'There is no dangerous injury, vital sign, mechanism or risk factor.'][k] };
  } },
  epi: { topic: 'allergy', dom: 'tx', diff: 2, name: 'Epinephrine by weight', make(r) {
    const child = r.chance(.5), kg = child ? r.int(16, 26) : r.int(34, 95), p = who(r);
    return { stem: `A ${child ? 'child' : 'patient'} who weighs ${kg} kg (${Math.round(kg * 2.205)} lb) has hives, wheezing and vomiting after a sting. Which auto-injector dose is standard?`, opts: fromSet(child ? '0.15 mg' : '0.3 mg', ['0.15 mg', '0.3 mg', '1 mg', '3 mg']), why: child ? '0.15 mg covers about 15 to 30 kg.' : '0.3 mg is for patients of about 30 kg and over.' };
  } },
  sugar: { topic: 'endo', dom: 'tx', diff: 2, name: 'Blood sugar decisions', make(r) {
    const k = r.int(0, 2), p = who(r), age = r.int(19, 74); let s, why;
    const O = ['Give oral glucose', 'Manage the airway, give nothing by mouth, and call ALS', 'Support, transport and do not give glucose', 'Assist the patient with an insulin injection'];
    if (k === 0) { s = `is sweaty and irritable with a glucose of ${r.int(38, 57)}. ${p.he} follows commands and can swallow`; why = 'Low, awake and able to swallow: oral glucose is right.'; }
    if (k === 1) { s = `is unresponsive with snoring breaths and a glucose of ${r.int(22, 40)}`; why = 'Never put anything in the mouth of an unresponsive patient. ALS can give IV glucose or glucagon.'; }
    if (k === 2) { s = `has been very thirsty for two days, is breathing deeply and fast, and has a glucose of ${r.int(380, 560)}`; why = 'This looks like ketoacidosis. More sugar does not help, and EMTs do not give insulin.'; }
    return { stem: `A ${age}-year-old ${p.man} with diabetes ${s}. What is the best treatment?`, opts: mc(O[k], O.filter((_, i) => i !== k)), why };
  } },
  newborn: { topic: 'ob', dom: 'pa', diff: 3, name: 'Newborn decisions', make(r) {
    const k = r.int(0, 2); let s, why;
    const O = ['Skin to skin with the mother and keep warm', 'Ventilate with a BVM at 30 to 60 a minute', 'Begin compressions with ventilations at 3:1', 'Apply an AED'];
    if (k === 0) { s = `is crying with a heart rate of ${r.int(118, 160)} and has blue hands and feet`; why = 'Heart rate is over 100 with good breathing. Blue hands and feet are normal at first.'; }
    if (k === 1) { s = `has been dried and stimulated but is gasping, with a heart rate of ${r.int(66, 94)}`; why = 'Gasping or a heart rate under 100 needs ventilation.'; }
    if (k === 2) { s = `has had 30 seconds of effective ventilation, and the heart rate is ${r.int(34, 56)}`; why = 'Under 60 after effective ventilation needs compressions at 3:1.'; }
    return { stem: `A newborn ${s}. What should you do?`, opts: mc(O[k], O.filter((_, i) => i !== k)), why };
  } },
  ventrate: { topic: 'vent', dom: 'pa', diff: 1, name: 'Ventilation rates', make(r) {
    const A = [['adult', '1 breath every 6 seconds'], [`${r.int(2, 9)}-year-old`, '1 breath every 2 to 3 seconds'], [`${r.int(2, 11)}-month-old`, '1 breath every 2 to 3 seconds']], a = r.pick(A);
    return { stem: `${a[0] === 'adult' ? 'An' : 'A'} ${a[0]} has a pulse but is not breathing. How often do you ventilate?`, opts: fromSet(a[1], ['1 breath every 6 seconds', '1 breath every 2 to 3 seconds', '1 breath every 10 seconds', '2 breaths every 1 second']), why: 'Adults: every 6 seconds. Infants and children: every 2 to 3 seconds. Give each breath over 1 second.' };
  } },
  ratio: { topic: 'cpr', dom: 'pa', diff: 2, name: 'CPR ratios', make(r) {
    const age = r.pick(['adult', 'child', 'infant', 'newborn']), two = r.chance(.6);
    const good = age === 'newborn' ? '3:1' : age === 'adult' || !two ? '30:2' : '15:2';
    return { stem: `${two ? 'Two rescuers are' : 'You are alone'} doing CPR on ${age === 'adult' || age === 'infant' ? 'an' : 'a'} ${age}${age === 'newborn' ? ' minutes after birth' : ''}. No advanced airway is in place. What is the ratio of compressions to breaths?`, opts: fromSet(good, ['30:2', '15:2', '3:1', '5:1']), why: 'Adults are always 30:2. Children and infants are 30:2 with one rescuer and 15:2 with two. Newborns are 3:1.' };
  } },
  terms: { topic: 'terms', dom: 'sa', diff: 1, name: 'Decode medical terms', make(r) {
    const T = [['Tachycardia', 'fast heart rate'], ['Bradypnea', 'slow breathing'], ['Hematuria', 'blood in the urine'], ['Hypoglycemia', 'low blood sugar'], ['Hemiparesis', 'weakness on one side of the body'], ['Dysphagia', 'difficulty swallowing'], ['Hepatitis', 'inflammation of the liver'], ['Hypoxemia', 'low oxygen in the blood'], ['Hematemesis', 'vomiting blood'], ['Pneumothorax', 'air in the chest cavity'], ['Nephritis', 'inflammation of the kidney'], ['Apnea', 'absence of breathing'], ['Myalgia', 'muscle pain'], ['Cardiomegaly', 'enlarged heart'], ['Hyperthermia', 'high body temperature'], ['Paraplegia', 'paralysis of both legs'], ['Hemoptysis', 'coughing up blood'], ['Dysuria', 'painful urination'], ['Polyuria', 'frequent, heavy urination'], ['Tachypnea', 'fast breathing']];
    const [a, ...o] = r.shuffle(T);
    return r.chance(.5) ? { stem: `What does "${a[0].toLowerCase()}" mean?`, opts: mc(a[1][0].toUpperCase() + a[1].slice(1), o.slice(0, 3).map(x => x[1][0].toUpperCase() + x[1].slice(1))), why: `${a[0]} means ${a[1]}. Break it into its prefix, root and suffix.` } : { stem: `Which term means "${a[1]}"?`, opts: mc(a[0], o.slice(0, 3).map(x => x[0])), why: `${a[0]} means ${a[1]}.` };
  } },
  firststep: { topic: 'primary', dom: 'pa', diff: 3, name: 'What do you do first?', make(r) {
    const p = who(r), F = {
      scene: ['the car is leaking fuel onto a hot road', 'Move back and call the fire department'],
      bleed: ['bright red blood is spurting from the thigh', 'Control the bleeding'],
      suction: ['there is gurgling with each breath', 'Suction the airway'],
      open: ['there are loud snoring sounds', 'Open the airway'],
      vent: [`breathing is ${r.int(4, 8)} a minute and shallow`, 'Ventilate with a BVM'],
      o2: [`breathing is ${r.int(20, 26)} a minute with good chest rise, and SpO2 is ${r.int(84, 90)}%`, 'Give oxygen by mask'],
      splint: ['the left forearm is bent', 'Splint the forearm'],
      bp: ['the radial pulse is present', 'Take a blood pressure'] };
    const order = ['scene', 'bleed', 'suction', 'open', 'vent', 'o2', 'splint', 'bp'], top = r.int(0, 5), K = order[top];
    const conflict = { vent: ['o2'], o2: ['vent'], suction: ['open'], open: ['suction'] }[K] || [];
    let later = order.slice(top + 1).filter(k => !conflict.includes(k));
    if (later.includes('vent') && later.includes('o2')) later = later.filter(k => k !== (r.chance(.5) ? 'vent' : 'o2'));
    const facts = r.shuffle([K, ...r.shuffle(later).slice(0, 2)]);
    const acts = new Set([F[K][1]]), opts = [];
    for (const k of [...facts, ...r.shuffle(order.slice(Math.max(1, top)))]) if (!acts.has(F[k][1]) && opts.length < 3 && order.indexOf(k) > top) { acts.add(F[k][1]); opts.push(F[k][1]); }
    for (const x of ['Ask about medications', 'Check the pupils', 'Apply a cervical collar']) if (opts.length < 3) opts.push(x);
    const why = { scene: 'An unsafe scene comes before everything else.', bleed: 'Massive bleeding is treated before the airway, since it can kill in minutes.', suction: 'Fluid must be cleared before you ventilate, or it ends up in the lungs.', open: 'Snoring means that the tongue is blocking the airway. Open it before you do anything else.', vent: 'The airway is open but the breathing is inadequate. Ventilate now.', o2: 'The airway and breathing are adequate, and the patient is hypoxic. Oxygen comes next.' }[K];
    const f = facts.map(k => F[k][0]);
    return { stem: `You reach a crash where a ${r.int(19, 66)}-year-old ${p.man} is lying beside a car. You notice that ${f.slice(0, -1).join(', ')} and ${f.at(-1)}. What do you do first?`, opts: mc(F[K][1], opts), why };
  } },
  toxidrome: { topic: 'tox', dom: 'pa', diff: 2, name: 'Name the toxidrome', make(r) {
    const T = [['Opioid', ['pinpoint pupils', `breathing at ${r.int(4, 8)} a minute`, 'cannot be woken']], ['Stimulant', ['wide pupils', `heart rate of ${r.int(130, 160)}`, 'agitated and sweating']], ['Cholinergic (organophosphate)', ['pinpoint pupils', 'drooling and tears', 'muscle twitching']], ['Anticholinergic', ['wide pupils', 'dry, hot, red skin', 'confused and picking at the air']]];
    const k = r.int(0, 3), s = r.shuffle(T[k][1]);
    return { stem: `A ${r.int(18, 60)}-year-old has these signs: ${s[0]}, ${s[1]}, and ${s[2]}. Which type of poisoning fits best?`, opts: mc(T[k][0], T.filter((_, i) => i !== k).map(x => x[0])), why: ['Pinpoint pupils with slow breathing: opioid. Ventilate, then give naloxone.', 'Everything is sped up and the skin is wet: stimulant.', 'Wet everywhere with small pupils: cholinergic. Decontaminate first.', 'Dry, hot, red and confused: anticholinergic.'][k] };
  } },
  o2time: { topic: 'vent', dom: 'op', diff: 3, name: 'Oxygen tank time', make(r) {
    const [n, c] = r.pick([['D', .16], ['E', .28], ['M', 1.56]]), psi = r.pick([1200, 1400, 1600, 1800, 2000]), f = r.pick([10, 12, 15]), t = Math.round((psi - 200) * c / f);
    return { stem: `A ${n} cylinder (constant ${c}) reads ${psi.toLocaleString('en-US')} psi. You run it at ${f} L/min. With a safe residual of 200 psi, about how long will it last?`, opts: mc(`${t} minutes`, [Math.round(t * 1.9), Math.max(2, Math.round(t * .5)), Math.round(t * 3)].map(x => `${x} minutes`)), why: `(${psi} - 200) x ${c} / ${f} = about ${t} minutes.` };
  } },
  resource: { topic: 'scene', dom: 'sc', diff: 1, name: 'Who do you call?', make(r) {
    const S = [['a power line lying across a car', 'Utility company'], ['a strong smell of gas inside a house', 'Fire department and gas company'], ['a man waving a knife near the patient', 'Law enforcement'], ['a leaking drum with a placard', 'Hazardous materials team'], ['a driver pinned under the dashboard', 'Rescue team with extrication tools'], ['a worker who collapsed inside a storage tank', 'Confined space rescue team'], ['a hiker with a broken leg on a cliff ledge', 'Technical rescue team']];
    const [a, ...o] = r.shuffle(S);
    return { stem: `You arrive and find ${a[0]}. Which resource do you need first?`, opts: mc(a[1], o.slice(0, 3).map(x => x[1])), why: 'Stay at a safe distance until the right team has controlled the hazard.' };
  } },
  ...EXTRA,
};

export function generate(name, seed = newSeed()) {
  const g = GENS[name]; if (!g) return null;
  const q = g.make(rng(seed), seed);
  return { id: `gen:${name}:${seed}`, topic: g.topic, dom: g.dom, diff: g.diff, type: 'mc', gen: name, ...q, stem: q.stem.replace(/\b([Aa]) (?=(?:8|11|18|8\d)[- ])/g, '$1n ') };
}
export const fromId = id => { const [, n, s] = id.split(':'); return generate(n, +s); };
