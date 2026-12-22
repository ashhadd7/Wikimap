/**
 * Decoupled Data Provider
 *
 * Isolates the rest of the application from where entity data and
 * relationships originate. Currently backed by local sample data; later,
 * Wikipedia/Wikidata fetchers can be plugged in behind these exact methods
 * without changing the renderer, camera, or window manager.
 */

import { ENTITIES, ENTITY_TYPES } from './entities.js';
import { RELATIONSHIPS } from './relationships.js';

const entityById = new Map(ENTITIES.map((entity) => [entity.id, entity]));
const detailsCache = new Map();

/**
 * Returns lightweight graph metadata suitable for initial rendering
 * (without pulling full article details into every tile).
 */
export function getGraphOverview() {
  const nodes = ENTITIES.map(({ id, label, type, subtitle, brief, tier }) => ({
    id,
    label,
    type,
    typeMeta: ENTITY_TYPES[type] || ENTITY_TYPES.league,
    subtitle,
    brief,
    tier,
  }));

  const edges = RELATIONSHIPS.map((rel) => ({ ...rel }));
  return { nodes, edges, entityTypes: ENTITY_TYPES };
}

/**
 * Lazily retrieves full entity details and its direct relationships,
 * caching the result in memory to mimic future API caching.
 */
export async function getEntityDetails(id) {
  if (detailsCache.has(id)) {
    return detailsCache.get(id);
  }

  const entity = entityById.get(id);
  if (!entity) return null;

  const relationships = RELATIONSHIPS.filter(
    (rel) => rel.from === id || rel.to === id
  ).map((rel) => {
    const isOutgoing = rel.from === id;
    const otherId = isOutgoing ? rel.to : rel.from;
    const other = entityById.get(otherId);
    return {
      id: rel.id,
      direction: isOutgoing ? 'outgoing' : 'incoming',
      label: rel.label,
      category: rel.category,
      source: rel.source,
      target: other
        ? {
            id: other.id,
            label: other.label,
            type: other.type,
            typeMeta: ENTITY_TYPES[other.type],
            subtitle: other.subtitle,
          }
        : null,
    };
  });

  const payload = {
    id: entity.id,
    label: entity.label,
    type: entity.type,
    typeMeta: ENTITY_TYPES[entity.type],
    subtitle: entity.subtitle,
    brief: entity.brief,
    summary: entity.details.summary,
    facts: entity.details.facts,
    sources: entity.details.sources,
    relationships,
  };

  detailsCache.set(id, payload);
  return payload;
}

/**
 * Lightweight local search across entity names, subtitles, types, and briefs.
 */
export function searchEntities(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  return ENTITIES.filter((entity) => {
    const typeLabel = ENTITY_TYPES[entity.type]?.label || '';
    return (
      entity.label.toLowerCase().includes(q) ||
      entity.subtitle.toLowerCase().includes(q) ||
      entity.brief.toLowerCase().includes(q) ||
      typeLabel.toLowerCase().includes(q)
    );
  }).map(({ id, label, type, subtitle, brief }) => ({
    id,
    label,
    type,
    typeMeta: ENTITY_TYPES[type],
    subtitle,
    brief,
  }));
}

/**
 * Returns direct neighbor node IDs and connecting edge IDs for a given entity.
 */
export function getDirectConnections(id) {
  const neighborIds = new Set();
  const edgeIds = new Set();

  for (const rel of RELATIONSHIPS) {
    if (rel.from === id) {
      neighborIds.add(rel.to);
      edgeIds.add(rel.id);
    } else if (rel.to === id) {
      neighborIds.add(rel.from);
      edgeIds.add(rel.id);
    }
  }

  return { neighborIds, edgeIds };
}
