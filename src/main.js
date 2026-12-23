/**
 * Wikimap — Application Entry Point
 *
 * Connects the decoupled modules:
 *   • dataProvider  (local Raptors 2018–19 dataset, ready for Wikipedia/Wikidata)
 *   • starfield     (lightweight canvas background with parallax)
 *   • graphRenderer (SVG edges, midpoint labels, DOM entity tiles)
 *   • camera        (single shared CSS transform for pan & zoom)
 *   • tiles         (hover highlight, cached description tooltip, clicks)
 *   • windowManager (docked right panel + independent floating windows)
 *   • search        (jump directly to any entity)
 */

import { getGraphOverview, getEntityDetails } from './data/dataProvider.js';
import { computeLayout, getGraphBounds } from './graph/layout.js';
import { createGraphRenderer } from './graph/renderer.js';
import { createCamera } from './navigation/camera.js';
import { createTileInteractions } from './interactions/tiles.js';
import { createWindowManager } from './ui/windowManager.js';
import { createSearch } from './ui/search.js';
import { createStarfield } from './effects/starfield.js';

function init() {
  const starfieldCanvas = document.getElementById('starfield-canvas');
  const viewportEl = document.getElementById('viewport');
  const worldEl = document.getElementById('world');
  const edgesGroupEl = document.getElementById('edges-group');
  const edgeLabelsEl = document.getElementById('edge-labels-layer');
  const nodesLayerEl = document.getElementById('nodes-layer');
  const tooltipEl = document.getElementById('hover-tooltip');
  const windowsLayerEl = document.getElementById('windows-layer');
  const snapPreviewEl = document.getElementById('snap-preview');
  const minimizedTrayEl = document.getElementById('minimized-tray');
  const zoomReadoutEl = document.getElementById('zoom-readout');
  const hintEl = document.getElementById('hud-hint');

  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnResetView = document.getElementById('btn-reset-view');
  const btnToggleLabels = document.getElementById('btn-toggle-labels');
  const searchInputEl = document.getElementById('entity-search-input');
  const searchResultsEl = document.getElementById('search-results');

  // 1. Load lightweight graph metadata
  const { nodes, edges } = getGraphOverview();
  computeLayout(nodes, edges);

  // 2. Initialize deep midnight starfield
  const starfield = createStarfield(starfieldCanvas);

  // 3. Render edges, relationship labels, and entity tiles once in world space
  const renderer = createGraphRenderer({
    edgesGroupEl,
    edgeLabelsEl,
    nodesLayerEl,
    nodes,
    edges,
  });
  renderer.render();

  let tileInteractions = null;
  let highlightedEntityId = null;

  // 4. Shared camera controller (single transform moves the entire graph)
  const camera = createCamera({
    viewportEl,
    worldEl,
    onUpdate({ tx, ty, scale }) {
      renderer.update({ tx, ty, scale });
      starfield.setCameraOffset(tx, ty);
      zoomReadoutEl.textContent = `${Math.round(scale * 100)}%`;
      tileInteractions?.syncTooltipPosition();
    },
    onFirstInteract() {
      hintEl?.classList.add('is-hidden');
    },
  });

  // Helper: smoothly center an entity, accounting for any right-side panel
  function focusEntityInCamera(entityId, windowManager) {
    const pos = renderer.getNodePosition(entityId);
    if (!pos) return;
    const dockOffset =
      windowManager.hasDockedWindow() && window.innerWidth > 900
        ? -Math.round((windowManager.getRightDockWidth() + 18) / 2)
        : 0;
    const currentScale = camera.getState().scale;
    camera.flyTo(pos.x, pos.y, Math.max(currentScale, 0.92), dockOffset);
    renderer.pulseNode(entityId);
  }

  // 5. Independent floating / snapped information windows
  const windowManager = createWindowManager({
    windowsLayerEl,
    snapPreviewEl,
    trayEl: minimizedTrayEl,
    getEntityDetails,
    onNavigateToEntity(entityId) {
      windowManager.openEntity(entityId).then(() => {
        focusEntityInCamera(entityId, windowManager);
      });
    },
    onToggleHighlight(entityId) {
      // Toggle persistent highlight WITHOUT moving or recentering the camera
      highlightedEntityId = highlightedEntityId === entityId ? null : entityId;
      windowManager.setHighlightedEntity(highlightedEntityId);
      tileInteractions?.setPersistentHighlight(highlightedEntityId);
    },
    onWindowClosed(entityId) {
      if (highlightedEntityId === entityId) {
        highlightedEntityId = null;
        windowManager.setHighlightedEntity(null);
        tileInteractions?.setPersistentHighlight(null);
      }
    },
    onOpenEntitiesChange(openIds) {
      renderer.setSelectedEntities(openIds);
    },
  });

  // 6. Delegated tile hover & click behavior
  tileInteractions = createTileInteractions({
    nodesLayerEl,
    tooltipEl,
    nodes,
    renderer,
    camera,
    onSelectEntity(entityId) {
      hintEl?.classList.add('is-hidden');
      windowManager.openEntity(entityId).then(() => {
        if (!windowManager.hasDockedWindow() || window.innerWidth <= 900) return;
        const pos = renderer.getNodePosition(entityId);
        if (!pos) return;
        const screen = camera.worldToScreen(pos.x, pos.y);
        const dockW = windowManager.getRightDockWidth();
        const safeRight = window.innerWidth - dockW - 40;
        if (screen.x > safeRight) {
          camera.flyTo(pos.x, pos.y, camera.getState().scale, -Math.round((dockW + 18) / 2));
        }
      });
    },
  });

  // 7. Quick search bar
  createSearch({
    inputEl: searchInputEl,
    resultsEl: searchResultsEl,
    onSelectResult(entityId) {
      hintEl?.classList.add('is-hidden');
      windowManager.openEntity(entityId).then(() => {
        focusEntityInCamera(entityId, windowManager);
      });
    },
  });

  // 8. Frame the entire constellation cleanly on initial load
  const graphBounds = getGraphBounds();
  camera.fitBounds(graphBounds, { animate: false, padding: 64 });

  // 9. Minimal HUD controls
  btnZoomIn.addEventListener('click', () => camera.zoomBy(1.24));
  btnZoomOut.addEventListener('click', () => camera.zoomBy(1 / 1.24));
  btnResetView.addEventListener('click', () => {
    camera.fitBounds(graphBounds, { animate: true, padding: 64 });
  });

  btnToggleLabels.addEventListener('click', () => {
    const nextHidden = viewportEl.classList.toggle('labels-hidden');
    btnToggleLabels.setAttribute('aria-pressed', String(!nextHidden));
  });

  // Keyboard navigation shortcuts
  window.addEventListener('keydown', (event) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (event.key === '0') {
      camera.fitBounds(graphBounds, { animate: true, padding: 64 });
    } else if (event.key === '+' || event.key === '=') {
      camera.zoomBy(1.2);
    } else if (event.key === '-' || event.key === '_') {
      camera.zoomBy(1 / 1.2);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
