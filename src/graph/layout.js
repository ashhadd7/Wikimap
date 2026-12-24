/** Cluster layout on the sphere: one area per theme. Positions are { lon, lat } in radians. */
export const CLUSTERS = {
  company: { label: 'Companies', lon: 0, lat: -0.02, head: -0.34 },
  people: { label: 'People', lon: -0.96, lat: 0.02, head: -0.6 },
  authorities: { label: 'Regulators & courts', lon: 0.96, lat: 0.02, head: -0.6 },
  technology: { label: 'Technology & pollution', lon: 0, lat: -0.8, head: -1.03 },
  outcomes: { label: 'Legal & consequences', lon: 0, lat: 0.72, head: 0.55 },
};
// Slots fill outward from the middle of each area, so key entities sit nearest the centre
const SLOTS = [[0, 0], [-1, -1], [1, 1], [1, -1], [-1, 1], [0, -2], [0, 2], [-1, -3], [1, 3], [1, -3], [-1, 3], [0, 4]];

export function computeLayout(nodes) {
  const used = {};
  for (const node of [...nodes].sort((a, b) => b.key - a.key || a.tier - b.tier)) {
    const home = CLUSTERS[node.cluster];
    const [col, row] = SLOTS[(used[node.cluster] = (used[node.cluster] ?? -1) + 1) % SLOTS.length];
    const wide = node.cluster === 'technology' || node.cluster === 'outcomes';
    node.position = { lon: home.lon + col * (wide ? 0.55 : node.cluster === 'company' ? 0.27 : 0.34), lat: home.lat + row * (wide ? 0.07 : 0.17) };
  }
}
