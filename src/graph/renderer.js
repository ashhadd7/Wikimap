/**
 * Graph Renderer
 *
 * Builds the SVG edge layer, midpoint relationship labels, and DOM entity
 * tiles once inside the shared camera container. During pan and zoom, zero
 * positions are recalculated here—only hover/selection highlight states
 * toggle lightweight CSS classes.
 */

import { NODE_POSITIONS, EDGE_CURVES } from './layout.js';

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

  return { d, labelX, labelY };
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

  const SECONDARY_CATEGORIES = new Set(['business', 'transaction']);

  function render() {
    edgesGroupEl.innerHTML = '';
    edgeLabelsEl.innerHTML = '';
    nodesLayerEl.innerHTML = '';

    // 1. Render curved SVG edges & world-space relationship labels
    const labelFragment = document.createDocumentFragment();

    for (const edge of edges) {
      const fromPos = NODE_POSITIONS[edge.from];
      const toPos = NODE_POSITIONS[edge.to];
      if (!fromPos || !toPos) continue;

      const bend = EDGE_CURVES[edge.id] ?? 0;
      const { d, labelX, labelY } = buildEdgeGeometry(fromPos, toPos, bend);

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
    setHighlight,
    setSelectedEntities,
    pulseNode,
    getNodeElement: (id) => nodeEls.get(id),
    getNodePosition: (id) => nodePositions.get(id),
  };
}
