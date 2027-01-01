// Fletning af data fra flere enheder. Hver dosis, vejning, note osv. flettes for sig,
// så to enheder kan ændre hver sin ting uden at overskrive hinanden.
const LISTS = { plans: 'id', extraDoses: 'id', calcTemplates: 'id', measurements: 'id', workoutLogs: 'id', weights: 'date' };
const SCALARS = ['targetWeight', 'waterGoal'];
const DATED = ['dailyNotes', 'waterLogs'];
const NESTED = ['doseLogs', 'activeWorkout'];

export function flatten(state) {
  const out = {};
  for (const k of SCALARS) out[k] = state[k];
  for (const [k, by] of Object.entries(LISTS)) for (const x of state[k]) out[`${k}/${x[by]}`] = x;
  for (const k of DATED) for (const [d, v] of Object.entries(state[k])) out[`${k}/${d}`] = v;
  for (const k of NESTED) for (const [a, o] of Object.entries(state[k]))
    for (const [b, v] of Object.entries(o)) out[`${k}/${a}/${b}`] = v;
  return JSON.parse(JSON.stringify(out));
}

export function unflatten(flat, emptyState) {
  const s = emptyState;
  for (const k of Object.keys(LISTS)) s[k] = [];
  for (const [key, v] of Object.entries(JSON.parse(JSON.stringify(flat)))) {
    const [k, a, b] = key.split('/');
    if (SCALARS.includes(k)) s[k] = v;
    else if (k in LISTS) s[k].push(v);
    else if (DATED.includes(k)) s[k][a] = v;
    else if (NESTED.includes(k)) (s[k][a] ||= {})[b] = v;
  }
  // id'er slutter med oprettelsestidspunktet: planer ældste først, resten nyeste først
  const t = x => Number(String(x.id).split('-').pop()) || 0;
  s.plans.sort((a, b) => t(a) - t(b));
  for (const k of ['extraDoses', 'calcTemplates', 'measurements', 'workoutLogs']) s[k].sort((a, b) => t(b) - t(a));
  s.weights.sort((a, b) => a.date.localeCompare(b.date));
  return s;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// base = det begge sider sidst var enige om
export function merge3(base, local, remote) {
  const out = {};
  for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
    const b = base[k], l = local[k], r = remote[k];
    let v;
    if (same(l, b)) v = r;                                  // kun ændret (eller slettet) i skyen
    else if (l === undefined) v = same(r, b) ? undefined : r; // slettet her, men rettet andetsteds: behold
    else v = l;                                             // ændret her
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export function sameFlat(a, b) {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every(k => k in b && same(a[k], b[k]));
}
