/**
 * Automatic force-directed layout, computed once on load. The best-connected
 * entity starts in the middle; linked entities pull together, all others push apart.
 * Suitable for a few hundred nodes.
 */
export const NODE_POSITIONS = {};
export const EDGE_CURVES = {};

export function computeLayout(nodes, edges) {
  const degree = new Map(nodes.map((n) => [n.id, 0]));
  for (const e of edges) {
    degree.set(e.from, degree.get(e.from) + 1);
    degree.set(e.to, degree.get(e.to) + 1);
  }
  // Deterministic spiral start, so the map looks the same on every visit
  const pts = [...nodes]
    .sort((a, b) => degree.get(b.id) - degree.get(a.id))
    .map((n, i) => ({ id: n.id, x: 160 * Math.sqrt(i) * Math.cos(i * 2.4), y: 120 * Math.sqrt(i) * Math.sin(i * 2.4) }));
  const byId = new Map(pts.map((p) => [p.id, p]));
  const STEPS = 400;

  for (let step = 0; step < STEPS; step++) {
    const heat = 1 - step / STEPS;
    const moves = new Map(pts.map((p) => [p, { x: -p.x * 0.01, y: -p.y * 0.025 }]));
    const push = (p, fx, fy) => { const m = moves.get(p); m.x += fx; m.y += fy; };

    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = (pts[i].y - pts[j].y) * 1.8; // tiles are wider than tall
        const d2 = Math.max(400, dx * dx + dy * dy);
        const f = 7000 / d2;
        push(pts[i], dx * f, (dy * f) / 1.8);
        push(pts[j], -dx * f, (-dy * f) / 1.8);
      }
    }
    for (const e of edges) {
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      const dx = b.x - a.x;
      const dy = (b.y - a.y) * 1.8;
      const d = Math.hypot(dx, dy) || 1;
      // Weaker pull on busy hubs keeps them from collapsing into a knot
      const f = ((d - 180) / d) * 0.12 / Math.sqrt(Math.min(degree.get(e.from), degree.get(e.to)));
      push(a, dx * f, (dy * f) / 1.8);
      push(b, -dx * f, (-dy * f) / 1.8);
    }
    for (const [p, m] of moves) {
      const len = Math.hypot(m.x, m.y) || 1;
      const k = Math.min(len, 30 * heat) / len;
      p.x += m.x * k;
      p.y += m.y * k;
    }
  }

  // Final pass: separate any tiles that still overlap
  for (let pass = 0; pass < 60; pass++) {
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i];
        const b = pts[j];
        const ox = 240 - Math.abs(a.x - b.x);
        const oy = 100 - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        const axis = ox / 240 < oy / 100 ? 'x' : 'y';
        const shift = ((axis === 'x' ? ox : oy) / 2) * (a[axis] < b[axis] ? -1 : 1);
        a[axis] += shift;
        b[axis] -= shift;
      }
    }
  }
  for (const p of pts) NODE_POSITIONS[p.id] = { x: p.x, y: p.y };
}

export function getGraphBounds() {
  const all = Object.values(NODE_POSITIONS);
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  return {
    minX: Math.min(...xs) - 135,
    maxX: Math.max(...xs) + 135,
    minY: Math.min(...ys) - 90,
    maxY: Math.max(...ys) + 80,
  };
}
