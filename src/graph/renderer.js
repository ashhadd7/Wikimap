/**
 * Graph Renderer
 *
 * Builds the SVG edge layer, midpoint relationship labels, and DOM entity
 * tiles once inside the shared camera container. During pan and zoom, zero
 * positions are recalculated here—only hover/selection highlight states
 * toggle lightweight CSS classes.
 */

import { CLUSTERS } from './layout.js';

import { project, toSphere } from '../navigation/ball.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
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
  const clusterEls = [];
  let shownNodes = null;
  let shownEdges = null;
  let grid = null;
  let limb = null;

  const SECONDARY_CATEGORIES = new Set(['business', 'transaction']);

  function render() {
    edgesGroupEl.innerHTML = '';
    curves.length = 0;
    grid = createSvgElement('path', { class: 'ball-grid' });
    limb = createSvgElement('circle', { class: 'ball-limb' });
    edgesGroupEl.append(limb, grid);
    edgeLabelsEl.innerHTML = '';
    nodesLayerEl.innerHTML = '';

    // 1. Render curved SVG edges & world-space relationship labels
    const labelFragment = document.createDocumentFragment();

    for (const edge of edges) {
      const path = createSvgElement('path', {
        class: SECONDARY_CATEGORIES.has(edge.category)
          ? 'graph-edge is-secondary'
          : 'graph-edge',
        'data-edge-id': edge.id,
        'data-from': edge.from,
        'data-to': edge.to,
      });

      edgesGroupEl.appendChild(path);
      edgeEls.set(edge.id, path);
      const pair = [edge.from, edge.to].sort().join('|');
      const nth = curves.filter((x) => x.pair === pair).length;
      curves.push({ path, pair, at: 0.5 + [0, -0.16, 0.16, -0.3][nth % 4], edgeId: edge.id, from: edge.from, to: edge.to, date: edge.date });

      const labelEl = document.createElement('span');
      labelEl.className = 'edge-label';
      labelEl.textContent = edge.label;
      labelEl.dataset.edgeId = edge.id;
      labelFragment.appendChild(labelEl);
      labelEls.set(edge.id, labelEl);
    }

    edgeLabelsEl.appendChild(labelFragment);

    // 2. Render interactive entity tiles positioned once in world coordinates
    const nodeFragment = document.createDocumentFragment();

    for (const node of nodes) {
      const pos = node.position;
      nodePositions.set(node.id, pos);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `entity-tile-${node.id}`;
      btn.className = 'entity-tile';
      btn.dataset.entityId = node.id;
      btn.dataset.tier = String(node.tier);
      btn.dataset.entityType = node.type;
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
    for (const cluster of Object.values(CLUSTERS)) {
      const name = document.createElement('span');
      name.className = 'cluster-label';
      name.textContent = cluster.label;
      edgeLabelsEl.appendChild(name);
      // Heading sits just above its group
      clusterEls.push({ name, v: toSphere({ lon: cluster.lon, lat: cluster.head }).v });
    }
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

  function setVisible(nodeIds, edgeIds) {
    shownNodes = nodeIds;
    shownEdges = edgeIds;
    for (const [id, el] of nodeEls) el.hidden = !nodeIds.has(id);
    for (const [id, el] of edgeEls) el.style.display = edgeIds.has(id) ? '' : 'none';
    for (const [id, el] of labelEls) el.hidden = !edgeIds.has(id);
  }

  /** Lights one timeline step in blue; pass nothing to clear. */
  function setStory(ids = new Set(), until = '') {
    for (const [id, el] of nodeEls) el.classList.toggle('is-story', ids.has(id));
    const lit = curves.filter((c) => ids.has(c.from) && ids.has(c.to) && (!c.date || c.date.slice(0, until.length) <= until));
    const litIds = new Set(lit.map((c) => c.edgeId));
    for (const [id, el] of edgeEls) el.classList.toggle('is-story', litIds.has(id));
    for (const [id, el] of labelEls) el.classList.toggle('is-story', litIds.size <= 8 && litIds.has(id));
  }

  function update(view) {
    const vec = new Map();
    for (const [id, el] of nodeEls) {
      const { v } = toSphere(nodePositions.get(id));
      vec.set(id, v);
      const p = project(v, view);
      place(el, p, view);
      el.style.zIndex = Math.round(p.z * 100);
    }
    for (const { path, edgeId, from, to, at } of curves) {
      const a = vec.get(from);
      const b = vec.get(to);
      const mix = (t) => unit(a.map((n, i) => n * (1 - t) + b[i] * t));
      path.setAttribute('d', trace(Array.from({ length: 21 }, (_, i) => mix(i / 20)), view));
      const label = labelEls.get(edgeId);
      const p = project(mix(at), view);
      place(label, p, view);
    }
    for (const { name, v } of clusterEls) place(name, project(v, view), view);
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
      // Busy hubs would be buried in names, so these stay in the panel
      const active = edgeIds.has(id) && edgeIds.size <= 8;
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
    setVisible,
    setStory,
    update,
    setHighlight,
    setSelectedEntities,
    pulseNode,
    getNodeElement: (id) => nodeEls.get(id),
    getNodePosition: (id) => nodePositions.get(id),
  };
}
