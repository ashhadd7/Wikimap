/**
 * Wikimap — Application Entry Point
 *
 * Connects the decoupled modules:
 *   • dataProvider  (built research dataset)
 *   • starfield     (lightweight canvas background with parallax)
 *   • graphRenderer (SVG edges, midpoint labels, DOM entity tiles)
 *   • camera        (single shared CSS transform for pan & zoom)
 *   • tiles         (hover highlight, cached description tooltip, clicks)
 *   • windowManager (docked right panel + independent floating windows)
 *   • search        (jump directly to any entity)
 */

import { getGraphOverview, getEntityDetails, getDirectConnections } from './data/dataProvider.js';
import { createStory } from './ui/story.js';
import { toSphere } from './navigation/ball.js';
import { createResearch } from './ui/research.js';
import { computeLayout } from './graph/layout.js';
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
  computeLayout(nodes);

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

  // 4. Sphere camera
  let windowManager = null;
  let research = null;
  let story = null;
  let storyIds = new Set();
  const camera = createCamera({
    viewportEl,
    getDockSpace() {
      const space = windowManager?.getDockSpace() ?? { l: 0, r: 0 };
      return { l: Math.max(space.l, research?.width() ?? 0), r: Math.max(space.r, story?.width() ?? 0) };
    },
    onUpdate(view) {
      renderer.update(view);
      document.body.classList.toggle('two-panels', view.dl > 100 && view.dr > 100);
      document.documentElement.style.setProperty('--dl', `${Math.round(view.dl)}px`);
      document.documentElement.style.setProperty('--dr', `${Math.round(view.dr)}px`);
      starfield.setCameraOffset(-view.yaw * 320, view.pitch * 320);
      zoomReadoutEl.textContent = `${Math.round(view.zoom * 100)}%`;
      tileInteractions?.syncTooltipPosition();
    },
    onFirstInteract() {
      hintEl?.classList.add('is-hidden');
    },
  });

  // What is on screen: key entities, plus anything the reader has opened
  const revealed = new Set(nodes.filter((n) => n.key).map((n) => n.id));
  let showAll = false;
  let filters = null;
  function refreshVisible() {
    const year = (d) => d?.slice(0, 4);
    const filtering = filters && (filters.from || filters.to || filters.statuses.size < 5 || filters.types.size < 8);
    const passing = edges.filter((e) => !filtering || (filters.statuses.has(e.status)
      && (!e.date || ((!filters.from || year(e.date) >= filters.from) && (!filters.to || year(e.date) <= filters.to)))));
    const linked = new Set(passing.flatMap((e) => [e.from, e.to]));
    const shown = new Set(nodes.filter((n) => (filtering ? linked.has(n.id) && filters.types.has(n.type) : showAll || revealed.has(n.id))).map((n) => n.id));
    for (const id of storyIds) shown.add(id); // a timeline step is always shown in full
    const inStory = edges.filter((e) => storyIds.has(e.from) && storyIds.has(e.to));
    passing.push(...inStory.filter((e) => !passing.includes(e)));
    renderer.setVisible(shown, new Set(passing.filter((e) => shown.has(e.from) && shown.has(e.to)).map((e) => e.id)));
    camera.refresh();
  }
  function reveal(id) {
    revealed.add(id);
    for (const other of getDirectConnections(id).neighborIds) revealed.add(other);
    refreshVisible();
  }

  function focusEntityInCamera(entityId) {
    reveal(entityId);
    const pos = renderer.getNodePosition(entityId);
    if (!pos) return;
    camera.flyTo(pos);
    renderer.pulseNode(entityId);
  }

  function keepHighlight(id) {
    highlightedEntityId = id;
    windowManager.setHighlightedEntity(id);
    tileInteractions?.setPersistentHighlight(id);
  }

  // 5. Independent floating / snapped information windows
  windowManager = createWindowManager({
    getLeftReserve: () => research?.width() ?? 0,
    onLayoutChange: () => camera.refresh(),
    windowsLayerEl,
    snapPreviewEl,
    trayEl: minimizedTrayEl,
    getEntityDetails,
    onNavigateToEntity(entityId) {
      windowManager.openEntity(entityId).then(() => {
        focusEntityInCamera(entityId);
      });
    },
    onToggleHighlight(entityId) {
      keepHighlight(highlightedEntityId === entityId ? null : entityId);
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
      story.hide();
      reveal(entityId);
      windowManager.openEntity(entityId).then(() => keepHighlight(entityId));
    },
  });

  // A click on empty space (not a drag) clears the kept highlight
  viewportEl.addEventListener('click', (e) => {
    if (!e.target.closest('.entity-tile') && !camera.didDrag()) {
      keepHighlight(null);
      story.hide();
    }
  });

  // 7. Quick search bar
  createSearch({
    inputEl: searchInputEl,
    resultsEl: searchResultsEl,
    onSelectResult(entityId) {
      story.hide();
      hintEl?.classList.add('is-hidden');
      windowManager.openEntity(entityId).then(() => {
        focusEntityInCamera(entityId);
      });
    },
  });

  // 8. Wrap the layout around the sphere and start the intro
  research = createResearch({
    panelEl: document.getElementById('research-panel'),
    toggleEl: document.getElementById('btn-research'),
    onToggle: () => { windowManager.relayout(); camera.refresh(); },
    onShowAll() { showAll = !showAll; refreshVisible(); return showAll; },
    onFilter(next) { filters = next; refreshVisible(); },
    onPick: (claim) => story.show(claim),
  });
  story = createStory({
    panelEl: document.getElementById('story-panel'),
    onShow(claim, parties) {
      windowManager.closeUnpinned();
      keepHighlight(null);
      storyIds = new Set(parties);
      refreshVisible();
      renderer.setStory(storyIds, claim.date);
      viewportEl.classList.add('story');
      // Turn the globe to the middle of everyone involved
      const sum = parties.map((id) => toSphere(renderer.getNodePosition(id)).v).reduce((a, v) => a.map((n, i) => n + v[i]));
      camera.flyTo({ lon: Math.atan2(sum[0], sum[2]), lat: Math.atan2(sum[1], Math.hypot(sum[0], sum[2])) }, 1);
    },
    onHide() {
      storyIds = new Set();
      renderer.setStory();
      viewportEl.classList.remove('story');
      refreshVisible();
    },
    onEntity(id) {
      story.hide();
      reveal(id);
      windowManager.openEntity(id).then(() => { keepHighlight(id); focusEntityInCamera(id); });
    },
  });
  research.start();
  refreshVisible();

  // 9. Minimal HUD controls
  btnZoomIn.addEventListener('click', () => camera.zoomBy(1.24));
  btnZoomOut.addEventListener('click', () => camera.zoomBy(1 / 1.24));
  btnResetView.addEventListener('click', () => {
    story.hide();
    camera.reset();
    revealed.clear();
    for (const n of nodes) if (n.key) revealed.add(n.id);
    refreshVisible();
  });

  btnToggleLabels.addEventListener('click', () => {
    const showAll = viewportEl.classList.toggle('labels-all');
    btnToggleLabels.setAttribute('aria-pressed', String(showAll));
  });

  // Keyboard navigation shortcuts
  window.addEventListener('keydown', (event) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (event.key === '0') {
      camera.reset();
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
