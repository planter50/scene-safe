export const UNITS = [
  ['The job', ['ems', 'safety', 'lifting', 'legal', 'docs', 'comms']],
  ['Body and language', ['terms', 'anatomy', 'patho', 'lifespan', 'vitals', 'sounds']],
  ['Patient assessment', ['scene', 'primary', 'secondary']],
  ['Airway and resuscitation', ['airway', 'vent', 'cpr', 'shock']],
  ['Medical emergencies', ['pharm', 'resp', 'cardiac', 'neuro', 'endo', 'allergy', 'infect', 'abd', 'gyn', 'tox', 'psych']],
  ['Trauma', ['trauma', 'bleeding', 'burns', 'faceneck', 'headspine', 'chest', 'ortho', 'environ', 'multi']],
  ['Special patients', ['ob', 'newborn', 'peds', 'geri', 'special']],
  ['Operations', ['ops', 'mci', 'hazmat', 'terror']],
];
const SHORT = { ems: 'EMS systems', safety: 'Safety and wellness', legal: 'Law and ethics', comms: 'Communication', lifting: 'Lifting and moving', docs: 'Documentation', terms: 'Medical terms', patho: 'Why patients crash', vitals: 'Vital signs and monitors', sounds: 'Lung sounds and rhythms', infect: 'Infectious disease', gyn: 'Gynecologic', faceneck: 'Face, eye and neck', multi: 'Multisystem trauma', newborn: 'Newborn care', special: 'Special needs', terror: 'Attacks and violence', anatomy: 'Anatomy', lifespan: 'Vitals by age', scene: 'Scene size-up', primary: 'Primary assessment', secondary: 'History and exam', airway: 'Airway', vent: 'Oxygen and ventilation', cpr: 'CPR and AED', shock: 'Shock', pharm: 'Medications', resp: 'Respiratory', cardiac: 'Cardiac', neuro: 'Stroke and seizure', endo: 'Diabetes and blood', allergy: 'Anaphylaxis', abd: 'Abdominal', tox: 'Overdose and poison', psych: 'Behavioral', trauma: 'Trauma and triage', bleeding: 'Bleeding control', burns: 'Wounds and burns', headspine: 'Head and spine', chest: 'Chest and abdomen trauma', ortho: 'Bones and joints', environ: 'Heat, cold and water', ob: 'Childbirth', peds: 'Children', geri: 'Older adults', ops: 'Ambulance operations', mci: 'Command and triage', hazmat: 'Hazmat and rescue' };
export const TOPICS = UNITS.flatMap(([unit, ids], u) => ids.map((id, i) => ({ id, unit, u, num: `${u + 1}.${i + 1}`, name: SHORT[id] })));
export const NT = TOPICS.length;
export const topicName = id => SHORT[id] || id;
export const DOMAINS = {
  sc: { name: 'Scene size-up and safety', lo: 15, hi: 19, mid: .17 },
  pa: { name: 'Primary assessment', lo: 39, hi: 43, mid: .41 },
  sa: { name: 'Secondary assessment', lo: 5, hi: 9, mid: .07 },
  tx: { name: 'Treatment and transport', lo: 20, hi: 24, mid: .22 },
  op: { name: 'Operations', lo: 10, hi: 14, mid: .13 },
};
