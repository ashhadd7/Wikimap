/** Turns the built dataset into what the graph and panels need. */
import { DATASET } from './dataset.js';

export const ENTITY_TYPES = {
  company: { label: 'Company', color: '#55D6E8' }, person: { label: 'Person', color: '#edf1f8' },
  regulator: { label: 'Authority', color: '#ffb05c' }, court: { label: 'Court', color: '#A99AFF' },
  research: { label: 'Research', color: '#78dec9' }, technology: { label: 'Technology', color: '#ff7d7d' },
  legal: { label: 'Legal matter', color: '#e2c26b' }, consequence: { label: 'Consequence', color: '#9fd46b' },
};
export const STATUS_LABELS = { allegation: 'Allegation', finding: 'Official finding', admission: 'Admission', judgment: 'Court judgment', reported: 'Reported' };
export const { issue, entities, claims, sources, story, terms } = DATASET;
const byId = new Map(entities.map((e) => [e.id, e]));
const sourceById = new Map(DATASET.sources.map((s) => [s.id, s]));
const degree = (id) => claims.filter((c) => c.subject === id || c.object === id).length;
const light = (e) => ({ id: e.id, label: e.name, type: e.type, typeMeta: ENTITY_TYPES[e.type], subtitle: ENTITY_TYPES[e.type].label, brief: e.description, cluster: e.cluster, key: e.key, tier: degree(e.id) > 7 ? 1 : e.key ? 2 : 3 });

export const getGraphOverview = () => ({
  nodes: entities.map(light),
  edges: claims.map((c) => ({ id: c.id, from: c.subject, to: c.object, label: c.predicate, category: c.status === 'allegation' || c.status === 'reported' ? 'business' : 'affiliation', status: c.status, date: c.date })),
});

export async function getEntityDetails(id) {
  const e = byId.get(id);
  if (!e) return null;
  const mine = claims.filter((c) => c.subject === id || c.object === id).sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''));
  return {
    ...light(e),
    summary: e.description,
    facts: [
      { label: 'Wikidata', value: e.wikidata ?? 'Not yet verified' },
      { label: 'Also known as', value: e.aliases.join(', ') || '—' },
    ],
    sources: [...new Set(mine.map((c) => c.source))].map((s) => ({ title: sourceById.get(s).title, kind: sourceById.get(s).publisher, url: sourceById.get(s).url })),
    relationships: mine.map((c) => ({
      ...c,
      direction: c.subject === id ? 'outgoing' : 'incoming',
      statement: `${byId.get(c.subject).name} ${c.predicate} ${byId.get(c.object).name}`,
      target: light(byId.get(c.subject === id ? c.object : c.subject)),
      source: sourceById.get(c.source),
    })),
  };
}

export function searchEntities(query) {
  const q = query.trim().toLowerCase();
  return q ? entities.filter((e) => [e.name, ...e.aliases, e.description, e.type].join(' ').toLowerCase().includes(q)).map(light) : [];
}

export function getDirectConnections(id) {
  const neighborIds = new Set(), edgeIds = new Set();
  for (const c of claims) {
    if (c.subject !== id && c.object !== id) continue;
    neighborIds.add(c.subject === id ? c.object : c.subject);
    edgeIds.add(c.id);
  }
  return { neighborIds, edgeIds };
}
