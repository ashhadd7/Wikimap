/**
 * Entity Tile Interactions & Cached Preview Tooltip
 *
 * Uses event delegation on `#nodes-layer` so there are only a handful of
 * listeners regardless of graph size. Hovering highlights direct edges and
 * shows a crisp screen-space description drawn from already-cached metadata.
 */

import { getDirectConnections } from '../data/dataProvider.js';

export function createTileInteractions({
  nodesLayerEl,
  tooltipEl,
  nodes,
  renderer,
  camera,
  onSelectEntity,
}) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const dotEl = tooltipEl.querySelector('#tooltip-dot');
  const typeEl = tooltipEl.querySelector('#tooltip-type');
  const textEl = tooltipEl.querySelector('#tooltip-text');

  let hoveredId = null;
  let persistentId = null;

  function applyHighlight(id) {
    if (!id) {
      renderer.setHighlight(null);
      return;
    }
    const { neighborIds, edgeIds } = getDirectConnections(id);
    renderer.setHighlight(id, neighborIds, edgeIds);
  }

  function overlapArea(a, b) {
    const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return xOverlap * yOverlap;
  }

  function positionTooltip(tileEl) {
    const rect = tileEl.getBoundingClientRect();
    const tooltipW = tooltipEl.offsetWidth || 270;
    const tooltipH = tooltipEl.offsetHeight || 110;
    const margin = 14;
    const gap = 14;

    const candidates = [
      // Below
      {
        left: rect.left + rect.width / 2 - tooltipW / 2,
        top: rect.bottom + gap,
      },
      // Above
      {
        left: rect.left + rect.width / 2 - tooltipW / 2,
        top: rect.top - tooltipH - gap,
      },
      // Right
      {
        left: rect.right + gap,
        top: rect.top + rect.height / 2 - tooltipH / 2,
      },
      // Left
      {
        left: rect.left - tooltipW - gap,
        top: rect.top + rect.height / 2 - tooltipH / 2,
      },
    ];

    // Collect other visible tiles' bounding rects for lightweight collision scoring
    const otherRects = [];
    const tileEls = nodesLayerEl.querySelectorAll('.entity-tile');
    for (const el of tileEls) {
      if (el !== tileEl) {
        otherRects.push(el.getBoundingClientRect());
      }
    }

    let best = candidates[0];
    let bestScore = Infinity;

    for (const cand of candidates) {
      const clampedLeft = Math.max(margin, Math.min(window.innerWidth - tooltipW - margin, cand.left));
      const clampedTop = Math.max(margin, Math.min(window.innerHeight - tooltipH - margin, cand.top));

      // Penalize clamping away from the anchor tile (e.g. offscreen candidate)
      const shiftPenalty =
        (Math.abs(clampedLeft - cand.left) + Math.abs(clampedTop - cand.top)) * 120;

      const box = {
        left: clampedLeft - 4,
        top: clampedTop - 4,
        right: clampedLeft + tooltipW + 4,
        bottom: clampedTop + tooltipH + 4,
      };

      // Never cover the hovered tile itself
      let score = shiftPenalty + overlapArea(box, rect) * 10;

      for (const other of otherRects) {
        score += overlapArea(box, other);
      }

      if (score < bestScore) {
        bestScore = score;
        best = { left: clampedLeft, top: clampedTop };
      }
    }

    tooltipEl.style.left = `${Math.round(best.left)}px`;
    tooltipEl.style.top = `${Math.round(best.top)}px`;
  }

  function showTooltip(node, tileEl) {
    dotEl.style.background = node.typeMeta.color;
    typeEl.textContent = node.typeMeta.label;
    textEl.textContent = node.brief;
    positionTooltip(tileEl);
    tooltipEl.classList.add('is-visible');
    tooltipEl.setAttribute('aria-hidden', 'false');
  }

  function hideTooltip() {
    tooltipEl.classList.remove('is-visible');
    tooltipEl.setAttribute('aria-hidden', 'true');
  }

  function enterNode(id, tileEl) {
    if (hoveredId === id) return;
    const node = nodeMap.get(id);
    if (!node) return;

    hoveredId = id;
    applyHighlight(id);
    showTooltip(node, tileEl);
  }

  function clearHover() {
    if (!hoveredId) return;
    hoveredId = null;
    // Restore persistent highlight if one is active from an open info window
    applyHighlight(persistentId);
    hideTooltip();
  }

  function setPersistentHighlight(id) {
    persistentId = id || null;
    if (!hoveredId) {
      applyHighlight(persistentId);
    }
  }

  function handlePointerOver(event) {
    const tile = event.target.closest('.entity-tile');
    if (!tile || !nodesLayerEl.contains(tile)) return;
    // Do not pop tooltip while actively dragging the map
    if (camera.didDrag() && event.buttons === 1) return;
    enterNode(tile.dataset.entityId, tile);
  }

  function handlePointerOut(event) {
    const tile = event.target.closest('.entity-tile');
    if (!tile) return;
    const next = event.relatedTarget?.closest?.('.entity-tile');
    if (next === tile) return;
    clearHover();
  }

  function handleFocusIn(event) {
    const tile = event.target.closest('.entity-tile');
    if (!tile) return;
    enterNode(tile.dataset.entityId, tile);
  }

  function handleFocusOut(event) {
    const tile = event.target.closest('.entity-tile');
    if (!tile) return;
    clearHover();
  }

  function handleClick(event) {
    const tile = event.target.closest('.entity-tile');
    if (!tile) return;
    if (camera.didDrag()) {
      event.preventDefault();
      return;
    }
    const id = tile.dataset.entityId;
    hideTooltip();
    onSelectEntity?.(id);
  }

  // Keep tooltip anchored cleanly if user zooms while hovering a tile
  function syncTooltipPosition() {
    if (!hoveredId) return;
    const tileEl = renderer.getNodeElement(hoveredId);
    if (!tileEl) return;
    positionTooltip(tileEl);
  }

  nodesLayerEl.addEventListener('pointerover', handlePointerOver);
  nodesLayerEl.addEventListener('pointerout', handlePointerOut);
  nodesLayerEl.addEventListener('focusin', handleFocusIn);
  nodesLayerEl.addEventListener('focusout', handleFocusOut);
  nodesLayerEl.addEventListener('click', handleClick);

  return {
    syncTooltipPosition,
    clearHover,
    setPersistentHighlight,
    destroy() {
      nodesLayerEl.removeEventListener('pointerover', handlePointerOver);
      nodesLayerEl.removeEventListener('pointerout', handlePointerOut);
      nodesLayerEl.removeEventListener('focusin', handleFocusIn);
      nodesLayerEl.removeEventListener('focusout', handleFocusOut);
      nodesLayerEl.removeEventListener('click', handleClick);
    },
  };
}
