// Stage 3: refuse data that is incomplete or inconsistent.
export const STATUSES = ['allegation', 'finding', 'admission', 'judgment', 'reported'];
export const normalise = (name) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function validate({ entities, claims, sources, story = {}, terms = {} }) {
  const errors = [];
  for (const c of claims.filter((x) => x.milestone && x.date)) {
    const step = story[c.id];
    if (!step) errors.push(`${c.id}: no story`);
    for (const id of step?.parties ?? []) if (!entities.some((e) => e.id === id)) errors.push(`${c.id}: unknown party ${id}`);
    for (const key of step?.explain ?? []) if (!sources.some((s) => s.id === terms[key]?.[2])) errors.push(`${c.id}: unsourced term ${key}`);
  }
  const ids = new Set(), names = new Map(), src = new Map(sources.map((s) => [s.id, s])), claimIds = new Set(claims.map((c) => c.id));
  for (const e of entities) {
    if (ids.has(e.id)) errors.push(`duplicate entity id ${e.id}`);
    ids.add(e.id);
    for (const n of [e.name, ...e.aliases].map(normalise)) {
      if (names.has(n) && names.get(n) !== e.id) errors.push(`name "${n}" used by ${names.get(n)} and ${e.id}`);
      names.set(n, e.id);
    }
    if (e.wikidata && !/^Q\d+$/.test(e.wikidata)) errors.push(`bad QID on ${e.id}`);
  }
  for (const s of sources) if (!/^https:\/\//.test(s.url)) errors.push(`bad url ${s.id}`);
  const seen = new Set();
  for (const c of claims) {
    if (seen.has(c.id)) errors.push(`duplicate claim ${c.id}`);
    seen.add(c.id);
    if (!ids.has(c.subject) || !ids.has(c.object)) errors.push(`${c.id}: unknown entity`);
    if (!src.has(c.source)) errors.push(`${c.id}: missing source`);
    if (!STATUSES.includes(c.status)) errors.push(`${c.id}: bad status`);
    if (!c.locator) errors.push(`${c.id}: no locator`);
    if (c.date && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(c.date)) errors.push(`${c.id}: bad date`);
    if (c.excerpt && c.excerpt.split(/\s+/).length > 18) errors.push(`${c.id}: excerpt too long`);
    if (src.get(c.source)?.kind === 'secondary' && c.status !== 'reported') errors.push(`${c.id}: secondary source must be "reported"`);
    for (const ref of [c.conflictsWith, c.money?.partOf, c.money?.sameAs]) if (ref && !claimIds.has(ref)) errors.push(`${c.id}: unknown claim ${ref}`);
  }
  for (const e of entities) if (!claims.some((c) => c.subject === e.id || c.object === e.id)) errors.push(`${e.id}: no claims`);
  return errors;
}
export const timeline = (claims) => claims.filter((c) => c.milestone && c.date).sort((a, b) => a.date.localeCompare(b.date));
