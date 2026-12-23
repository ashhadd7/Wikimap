/**
 * Graph Renderer
 *
 * Builds the SVG edge layer, midpoint relationship labels, and DOM entity
 * tiles once inside the shared camera container. During pan and zoom, zero
 * positions are recalculated here—only hover/selection highlight states
 * toggle lightweight CSS classes.
 */

import { NODE_POSITIONS, EDGE_CURVES } from './layout.js';

import { project, toSphere } from '../navigation/ball.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

/**
 * Computes a gentle quadratic Bezier curve and its exact midpoint (t = 0.5)
 * between two world coordinates.
 */
function buildEdgeGeometry(fromPos, toPos, bend = 0) {
  const dx = toPos.x - fromPos.x;
  const dy = toPos.y - fromPos.y;
  const dist = Math.hypot(dx, dy) || 1;

  // Unit perpendicular vector for subtle edge separation
  const nx = -dy / dist;
  const ny = dx / dist;

  const midX = (fromPos.x + toPos.x) / 2;
  const midY = (fromPos.y + toPos.y) / 2;

  const ctrlX = midX + nx * bend;
  const ctrlY = midY + ny * bend;

  // Point on quadratic Bezier at t = 0.5
  const labelX = 0.25 * fromPos.x + 0.5 * ctrlX + 0.25 * toPos.x;
  const labelY = 0.25 * fromPos.y + 0.5 * ctrlY + 0.25 * toPos.y;

  const d =
    bend === 0
      ? `M ${fromPos.x} ${fromPos.y} L ${toPos.x} ${toPos.y}`
      : `M ${fromPos.x} ${fromPos.y} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${toPos.x} ${toPos.y}`;

  // Points along the curve, so it can be bent over the ball each frame
  const points = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const a = (1 - t) ** 2;
    const b = 2 * (1 - t) * t;
    const c = t * t;
    points.push([a * fromPos.x + b * ctrlX + c * toPos.x, a * fromPos.y + b * ctrlY + c * toPos.y]);
  }

  return { d, labelX, labelY, points };
}

export function createGraphRenderer({
  edgesGroupEl,
  edgeLabelsEl,
  nodesLayerEl,
  nodes,
  edges,
}) {
  const nodeEls = new Map();
  const edgeEls = new Map();
  const labelEls = new Map();
  const nodePositions = new Map();
  const curves = [];
  let grid = null;
  let limb = null;
  let fieldEl = null;
  let polesEl = null;

  const SECONDARY_CATEGORIES = new Set(['business', 'transaction']);

  function render() {
    edgesGroupEl.innerHTML = '';
    curves.length = 0;
    grid = createSvgElement('path', { class: 'ball-grid' });
    limb = createSvgElement('circle', { class: 'ball-limb' });
    fieldEl = createSvgElement('path', { class: 'earth-field' });
    polesEl = createSvgElement('path', { class: 'earth-poles' });
    edgesGroupEl.append(limb, grid, fieldEl, polesEl);
    edgeLabelsEl.innerHTML = '';
    nodesLayerEl.innerHTML = '';

    // 1. Render curved SVG edges & world-space relationship labels
    const labelFragment = document.createDocumentFragment();

    for (const edge of edges) {
      const fromPos = NODE_POSITIONS[edge.from];
      const toPos = NODE_POSITIONS[edge.to];
      if (!fromPos || !toPos) continue;

      const bend = EDGE_CURVES[edge.id] ?? 0;
      const { d, labelX, labelY, points } = buildEdgeGeometry(fromPos, toPos, bend);

      const path = createSvgElement('path', {
        d,
        class: SECONDARY_CATEGORIES.has(edge.category)
          ? 'graph-edge is-secondary'
          : 'graph-edge',
        'data-edge-id': edge.id,
        'data-from': edge.from,
        'data-to': edge.to,
      });

      edgesGroupEl.appendChild(path);
      edgeEls.set(edge.id, path);
      curves.push({ path, edgeId: edge.id, from: edge.from, to: edge.to });

      const labelEl = document.createElement('span');
      labelEl.className = 'edge-label';
      labelEl.textContent = edge.label;
      labelEl.style.left = `${labelX.toFixed(1)}px`;
      labelEl.style.top = `${labelY.toFixed(1)}px`;
      labelEl.dataset.edgeId = edge.id;
      labelFragment.appendChild(labelEl);
      labelEls.set(edge.id, labelEl);
    }

    edgeLabelsEl.appendChild(labelFragment);

    // 2. Render interactive entity tiles positioned once in world coordinates
    const nodeFragment = document.createDocumentFragment();

    for (const node of nodes) {
      const pos = NODE_POSITIONS[node.id] || { x: 0, y: 0 };
      nodePositions.set(node.id, pos);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `entity-tile-${node.id}`;
      btn.className = 'entity-tile';
      btn.dataset.entityId = node.id;
      btn.dataset.tier = String(node.tier);
      btn.dataset.entityType = node.type;
      btn.style.left = `${pos.x}px`;
      btn.style.top = `${pos.y}px`;
      btn.style.setProperty('--entity-color', node.typeMeta.color);
      btn.setAttribute('aria-label', `${node.label} — ${node.typeMeta.label}. ${node.brief}`);

      const kicker = document.createElement('span');
      kicker.className = 'tile-kicker';
      const dot = document.createElement('span');
      dot.className = 'type-dot';
      dot.style.background = node.typeMeta.color;
      const typeText = document.createElement('span');
      typeText.textContent = node.typeMeta.label;
      kicker.append(dot, typeText);

      const title = document.createElement('span');
      title.className = 'tile-title';
      title.textContent = node.label;

      const subtitle = document.createElement('span');
      subtitle.className = 'tile-subtitle';
      subtitle.textContent = node.subtitle;

      btn.append(kicker, title, subtitle);
      nodeFragment.appendChild(btn);
      nodeEls.set(node.id, btn);
    }

    nodesLayerEl.appendChild(nodeFragment);
  }

  function place(el, p, view) {
    const hidden = p.z < 0.08;
    el.style.visibility = hidden ? 'hidden' : '';
    if (hidden) return;
    el.style.left = `${p.x.toFixed(1)}px`;
    el.style.top = `${p.y.toFixed(1)}px`;
    const size = Math.min(1.5, Math.max(0.2, view.r / 500));
    el.style.scale = (size * (0.45 + 0.55 * p.z)).toFixed(3);
    el.style.filter = `brightness(${(0.4 + 0.6 * p.z).toFixed(2)})`;
  }

  // Path over the sphere; parts on the far side are left out
  function trace(vectors, view) {
    let d = '';
    let pen = false;
    for (const v of vectors) {
      const p = project(v, view);
      if (p.z < 0) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      pen = true;
    }
    return d;
  }
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((n) => n / l); };
  const ring = (fn) => Array.from({ length: 49 }, (_, i) => fn((i / 48) * Math.PI * 2));
  const gridLines = [
    ...[-60, -30, 0, 30, 60].map((deg) => {
      const lat = (deg * Math.PI) / 180;
      return ring((t) => [Math.cos(lat) * Math.sin(t), Math.sin(lat), Math.cos(lat) * Math.cos(t)]);
    }),
    ...[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i * Math.PI) / 6;
      return ring((t) => [Math.cos(t) * Math.sin(a), Math.sin(t), Math.cos(t) * Math.cos(a)]);
    }),
  ];

  const fieldLines = [1.6, 2.3].flatMap((L) => Array.from({ length: 6 }, (_, i) => {
    const phi = (i * Math.PI) / 3;
    const start = Math.asin(Math.sqrt(1 / L));
    return Array.from({ length: 30 }, (_, k) => {
      const t = start + ((Math.PI - 2 * start) * k) / 29;
      const d = L * Math.sin(t) ** 2;
      return [d * Math.sin(t) * Math.sin(phi), d * Math.cos(t), d * Math.sin(t) * Math.cos(phi)];
    });
  }));
  const xy = (p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;

  function drawEarth(view) {
    fieldEl.style.opacity = view.field;
    polesEl.style.opacity = view.poles;
    fieldEl.setAttribute('d', view.field ? fieldLines.map((l) => `M${l.map((v) => xy(project(v, view))).join('L')}`).join('') : '');
    polesEl.setAttribute('d', view.poles ? [-1, 1].map((s) => {
      const tip = project([0, s * 1.35, 0], view);
      return `M${xy(project([0, s, 0], view))}L${xy(tip)}m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0`;
    }).join('') : '');
  }

  function update(view) {
    drawEarth(view);
    const vec = new Map();
    for (const [id, el] of nodeEls) {
      const { v } = toSphere(nodePositions.get(id));
      vec.set(id, v);
      const p = project(v, view);
      place(el, p, view);
      el.style.zIndex = Math.round(p.z * 100);
    }
    for (const { path, edgeId, from, to } of curves) {
      const a = vec.get(from);
      const b = vec.get(to);
      const mix = (t) => unit(a.map((n, i) => n * (1 - t) + b[i] * t));
      path.setAttribute('d', trace(Array.from({ length: 21 }, (_, i) => mix(i / 20)), view));
      const label = labelEls.get(edgeId);
      const p = project(mix(0.5), view);
      place(label, p, view);
      label.classList.toggle('is-far', p.z < 0.9 || view.zoom < 1.4);
    }
    grid.setAttribute('d', gridLines.map((g) => trace(g, view)).join(''));
    limb.setAttribute('cx', view.cx);
    limb.setAttribute('cy', view.cy);
    limb.setAttribute('r', view.r);
  }

  /**
   * Highlights a focus node, its direct neighbors, and connecting edges
   * while gently receding unrelated elements. Pass null to reset.
   */
  function setHighlight(focusId, neighborIds = null, edgeIds = null) {
    if (!focusId) {
      for (const el of nodeEls.values()) {
        el.classList.remove('is-hovered', 'is-neighbor', 'is-dimmed');
      }
      for (const el of edgeEls.values()) {
        el.classList.remove('is-active', 'is-dimmed');
      }
      for (const el of labelEls.values()) {
        el.classList.remove('is-active', 'is-dimmed');
      }
      return;
    }

    for (const [id, el] of nodeEls) {
      el.classList.toggle('is-hovered', id === focusId);
      el.classList.toggle('is-neighbor', id !== focusId && neighborIds.has(id));
      el.classList.toggle('is-dimmed', id !== focusId && !neighborIds.has(id));
    }

    for (const [id, el] of edgeEls) {
      const active = edgeIds.has(id);
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dimmed', !active);
    }

    for (const [id, el] of labelEls) {
      const active = edgeIds.has(id);
      el.classList.toggle('is-active', active);
      el.classList.toggle('is-dimmed', !active);
    }
  }

  function setSelectedEntities(selectedIds) {
    for (const [id, el] of nodeEls) {
      el.classList.toggle('is-selected', selectedIds.has(id));
    }
  }

  function pulseNode(id) {
    const el = nodeEls.get(id);
    if (!el) return;
    el.classList.remove('is-pulsing');
    // Force reflow once so repeated pulses replay cleanly
    void el.offsetWidth;
    el.classList.add('is-pulsing');
    window.setTimeout(() => el.classList.remove('is-pulsing'), 680);
  }

  return {
    render,
    update,
    setHighlight,
    setSelectedEntities,
    pulseNode,
    getNodeElement: (id) => nodeEls.get(id),
    getNodePosition: (id) => nodePositions.get(id),
  };
}
