/**
 * Independent Desktop-Style Information Window Manager
 *
 * Implements:
 *   • First opened entity docks cleanly on the right-hand side (`right-full`).
 *   • Windows-style right-side snapping: drag a window to the upper-right
 *     corner (`right-top`), lower-right corner (`right-bottom`), or middle
 *     right edge (`right-full`) with live visual preview and smooth animation.
 *   • Simultaneous upper-right and lower-right snapped panels supported without
 *     discarding existing windows.
 *   • Full 4-corner + 4-edge resizing on floating windows and horizontal
 *     resizing on docked/snapped right-side panels.
 *   • Persistent "Highlight Connections" toggle button replacing "Center in Graph".
 */

const MIN_WIDTH = 280;
const MIN_HEIGHT = 200;
const DOCK_MARGIN = 0;
const SNAP_GAP = 12;

const ICONS = {
  highlight: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="3.2" r="1.8" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="3.3" cy="11.8" r="1.8" stroke="currentColor" stroke-width="1.3"/>
    <circle cx="12.7" cy="11.8" r="1.8" stroke="currentColor" stroke-width="1.3"/>
    <path d="M6.9 4.7L4.3 10.1M9.1 4.7L11.7 10.1M5.1 11.8H10.9" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
  </svg>`,
  detach: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="2.5" y="4.5" width="8.5" height="8.5" rx="1.5" stroke="currentColor" stroke-width="1.3"/>
    <path d="M6.5 4.5V3.5C6.5 2.95 6.95 2.5 7.5 2.5H12.5C13.05 2.5 13.5 2.95 13.5 3.5V8.5C13.5 9.05 13.05 9.5 12.5 9.5H11" stroke="currentColor" stroke-width="1.3"/>
  </svg>`,
  dock: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" stroke="currentColor" stroke-width="1.3"/>
    <path d="M9.5 2.5V13.5" stroke="currentColor" stroke-width="1.3"/>
    <path d="M11 5.5H12.2M11 8H12.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
  </svg>`,
  minimize: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3.5 11.5H12.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`,
  maximize: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="3.2" y="3.2" width="9.6" height="9.6" rx="1.4" stroke="currentColor" stroke-width="1.3"/>
  </svg>`,
  restore: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="7.8" height="7.8" rx="1.2" stroke="currentColor" stroke-width="1.25"/>
    <path d="M5.5 5V3.8C5.5 3.36 5.86 3 6.3 3H12.2C12.64 3 13 3.36 13 3.8V9.7C13 10.14 12.64 10.5 12.2 10.5H10.8" stroke="currentColor" stroke-width="1.25"/>
  </svg>`,
  close: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>
  </svg>`,
};

const RESIZE_DIRECTIONS = ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'];

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function createWindowManager({
  windowsLayerEl,
  snapPreviewEl,
  trayEl,
  getEntityDetails,
  onNavigateToEntity,
  onToggleHighlight,
  onWindowClosed,
  onOpenEntitiesChange,
  onLayoutChange,
  getLeftReserve = () => 0,
}) {
  const SIDES = ['left', 'right'];
  const collapsed = { left: false, right: false };
  const toggles = {};
  for (const side of SIDES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `drawer-toggle is-${side}`;
    btn.hidden = true;
    btn.onclick = () => { collapsed[side] = !collapsed[side]; syncDrawer(); };
    windowsLayerEl.appendChild(btn);
    toggles[side] = btn;
  }
  const sideOf = (win) => win.snapZone.split('-')[0];
  const docked = (side) => [...windows.values()].filter((x) => x.snapZone && !x.minimized && !x.maximized && sideOf(x) === side);
  const windows = new Map(); // id -> state object
  let topZ = 100;
  let cascadeIndex = 0;
  let dockWidth = Infinity; // default: the widest allowed
  let highlightedId = null;

  function notifyOpenChange() {
    onOpenEntitiesChange?.(new Set(windows.keys()));
  }

  function hasRightPanel(excludeId = null) {
    for (const win of windows.values()) {
      if (win.id !== excludeId && win.snapZone && !win.minimized) {
        return true;
      }
    }
    return false;
  }

  function getMaxDockWidth() {
    return Math.max(MIN_WIDTH, Math.min(680, window.innerWidth - 180));
  }

  function getSnapRect(zone) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const [side, part] = zone.split('-');
    const other = side === 'left' ? 'right' : 'left';
    let w = clamp(dockWidth, MIN_WIDTH, getMaxDockWidth());
    // With panels on both sides, leave room for the sphere between them
    if (dockWidth === Infinity && docked(other).length && !collapsed[other]) {
      w = Math.min(w, Math.max(MIN_WIDTH, (vw - vh * 0.92 - 40) / 2));
    }
    const reserve = getLeftReserve();
    if (dockWidth === Infinity && side === 'right' && reserve && !docked('left').length) {
      w = Math.min(w, Math.max(MIN_WIDTH, vw - reserve - vh * 0.92 - 40));
    }
    const x = side === 'left' ? 0 : vw - w;
    const half = Math.floor(vh / 2);
    if (part === 'top') return { x, y: 0, w, h: half };
    if (part === 'bottom') return { x, y: half, w, h: vh - half };
    return { x, y: 0, w, h: vh };
  }

  function detectSnapZone(clientX, clientY) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const side = clientX <= 56 ? 'left' : clientX >= window.innerWidth - 56 ? 'right' : null;
    if (!side) return null;
    const share = clientY / window.innerHeight;
    return `${side}-${share < 0.28 ? 'top' : share > 0.72 ? 'bottom' : 'full'}`;
  }

  function showSnapPreview(zone) {
    if (!snapPreviewEl) return;
    if (!zone) {
      snapPreviewEl.classList.remove('is-visible');
      return;
    }
    const r = getSnapRect(zone);
    snapPreviewEl.style.left = `${Math.round(r.x)}px`;
    snapPreviewEl.style.top = `${Math.round(r.y)}px`;
    snapPreviewEl.style.width = `${Math.round(r.w)}px`;
    snapPreviewEl.style.height = `${Math.round(r.h)}px`;
    snapPreviewEl.classList.add('is-visible');
  }

  function getCascadeRect() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.min(368, vw - 40);
    const h = Math.min(Math.max(390, vh - 140), 540);
    const step = 30;
    const offset = (cascadeIndex % 6) * step;
    cascadeIndex += 1;

    const baseRight = hasRightPanel() ? dockWidth + DOCK_MARGIN + 24 : DOCK_MARGIN;
    const preferredX = vw - baseRight - w - offset;
    const x = clamp(preferredX, 24, Math.max(24, vw - w - 24));
    const y = clamp(72 + offset, 64, Math.max(64, vh - h - 24));
    return { x, y, w, h };
  }

  function applyRect(win, rect = win.rect, { animate = false } = {}) {
    if (animate) {
      win.el.classList.add('is-snapping');
      window.clearTimeout(win.snapTimer);
      win.snapTimer = window.setTimeout(() => {
        win.el.classList.remove('is-snapping');
      }, 240);
    }

    win.el.style.left = `${Math.round(rect.x)}px`;
    win.el.style.top = `${Math.round(rect.y)}px`;
    win.el.style.width = `${Math.round(rect.w)}px`;
    win.el.style.height = `${Math.round(rect.h)}px`;
  }

  function bringToFront(win) {
    topZ += 1;
    win.zIndex = topZ;
    win.el.style.zIndex = String(topZ);
    for (const other of windows.values()) {
      other.el.classList.toggle('is-focused', other.id === win.id);
    }
    if (win.snapZone) syncDrawer();
  }

  function updateHighlightButtons() {
    for (const win of windows.values()) {
      const btn = win.el.querySelector('[data-action="toggle-highlight"]');
      if (!btn) continue;
      const active = win.id === highlightedId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      btn.title = active ? 'Clear highlighted connections' : 'Highlight connections';
      btn.setAttribute('aria-label', btn.title);
    }
  }

  function updateWindowButtons(win) {
    const isSnapped = Boolean(win.snapZone);
    const dockBtn = win.el.querySelector('[data-action="toggle-dock"]');
    if (dockBtn) {
      dockBtn.innerHTML = isSnapped ? ICONS.detach : ICONS.dock;
      dockBtn.title = isSnapped ? 'Detach into floating window' : 'Snap to right side';
      dockBtn.setAttribute('aria-label', dockBtn.title);
    }

    const maxBtn = win.el.querySelector('[data-action="toggle-max"]');
    if (maxBtn) {
      maxBtn.innerHTML = win.maximized ? ICONS.restore : ICONS.maximize;
      maxBtn.title = win.maximized ? 'Restore size' : 'Maximize';
      maxBtn.setAttribute('aria-label', maxBtn.title);
    }

    win.el.classList.toggle('is-docked', isSnapped && !win.maximized);
    win.el.classList.toggle('is-snapped-half', (win.snapZone === 'right-top' || win.snapZone === 'right-bottom') && !win.maximized);
    win.el.classList.toggle('is-maximized', win.maximized);
    win.el.classList.toggle('is-minimized', win.minimized);
    win.el.dataset.snapZone = win.snapZone || '';
    syncDrawer();
  }

  function snapWindowTo(win, zone, { animate = true } = {}) {
    if (win.maximized) {
      win.maximized = false;
    }

    const [side, part] = zone.split('-');
    for (const other of docked(side)) {
      if (other.id === win.id) continue;
      const otherPart = other.snapZone.split('-')[1];
      if (part !== 'full' && otherPart === 'full') {
        other.snapZone = `${side}-${part === 'top' ? 'bottom' : 'top'}`;
      } else if (part === 'full' || part === otherPart) {
        detachWindow(other);
      }
    }
    collapsed[side] = false;
    win.snapZone = zone;
    win.rect = getSnapRect(zone);
    applyRect(win, win.rect, { animate });
    updateWindowButtons(win);
    bringToFront(win);
  }

  function detachWindow(win, { offset = true, animate = false } = {}) {
    win.snapZone = null;
    if (offset) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      win.rect = {
        x: clamp(win.rect.x - 42, 24, Math.max(24, vw - 350)),
        y: clamp(win.rect.y + 28, 64, Math.max(64, vh - 400)),
        w: Math.min(368, vw - 40),
        h: Math.min(490, vh - 110),
      };
    }
    applyRect(win, win.rect, { animate });
    updateWindowButtons(win);
    bringToFront(win);
  }

  function syncDrawer() {
    for (const side of SIDES) {
      const list = docked(side);
      for (const x of list) {
        x.rect = getSnapRect(x.snapZone);
        applyRect(x);
      }
      const btn = toggles[side];
      btn.hidden = !list.length;
      const open = !collapsed[side];
      btn.style[side] = open && list.length ? `${list[0].rect.w}px` : '0px';
      btn.textContent = (side === 'right') === open ? '›' : '‹';
      btn.setAttribute('aria-label', open ? 'Collapse panel' : 'Open panel');
    }
    for (const x of windows.values()) {
      x.el.style.display = x.snapZone && collapsed[sideOf(x)] ? 'none' : '';
    }
    onLayoutChange?.();
  }

  function renderTray() {
    const minimized = [...windows.values()].filter((w) => w.minimized);
    if (minimized.length === 0) {
      trayEl.hidden = true;
      trayEl.innerHTML = '';
      return;
    }

    trayEl.hidden = false;
    trayEl.innerHTML = '';
    for (const win of minimized) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-item';
      const dot = document.createElement('span');
      dot.className = 'type-dot';
      dot.style.background = win.color;
      const text = document.createElement('span');
      text.textContent = win.title;
      btn.append(dot, text);
      btn.addEventListener('click', () => {
        win.minimized = false;
        updateWindowButtons(win);
        bringToFront(win);
        renderTray();
      });
      trayEl.appendChild(btn);
    }
  }

  function buildBodyHtml(data) {
    const factsHtml = data.facts
      .map(
        (fact) => `
        <div class="win-fact-row">
          <span class="win-fact-label">${escapeHtml(fact.label)}</span>
          <span class="win-fact-value">${escapeHtml(fact.value)}</span>
        </div>`
      )
      .join('');

    // Each claim opens to show its evidence without leaving the graph
    const labels = { allegation: 'Allegation', finding: 'Official finding', admission: 'Admission', judgment: 'Court judgment', reported: 'Reported' };
    const relationsHtml = data.relationships
      .map((rel) => `
        <details class="claim">
          <summary><span class="claim-text">${escapeHtml(rel.statement)}</span>
            <span class="status status-${rel.status}">${labels[rel.status]}${rel.unresolved ? ' · unresolved' : ''}</span></summary>
          <dl>
            <dt>Event date</dt><dd>${escapeHtml(rel.date ?? 'Not dated')}</dd>
            ${rel.money ? `<dt>Amount</dt><dd>${new Intl.NumberFormat('en', { style: 'currency', currency: rel.money.currency, notation: 'compact', maximumFractionDigits: 3 }).format(rel.money.amount)} (${rel.money.stage})${rel.money.partOf || rel.money.sameAs ? '. Part of or same as another figure: do not add together' : ''}${rel.money.note ? `. ${escapeHtml(rel.money.note)}` : ''}</dd>` : ''}
            <dt>Source</dt><dd><a href="${escapeHtml(rel.source.url)}" target="_blank" rel="noopener">${escapeHtml(rel.source.title)}</a><br>${escapeHtml(rel.source.publisher)} · ${escapeHtml(rel.source.published ?? 'undated')}${rel.source.kind === 'secondary' ? ' · secondary reporting' : ''}</dd>
            <dt>Where</dt><dd>${escapeHtml(rel.locator)}</dd>
            <dt>Checked</dt><dd>${rel.source.read === 'full page' ? 'Full page read' : 'Search excerpt only: open the source to confirm'}</dd>
            ${rel.excerpt ? `<dt>Passage</dt><dd>“${escapeHtml(rel.excerpt)}”</dd>` : ''}
            ${rel.note ? `<dt>Note</dt><dd>${escapeHtml(rel.note)}</dd>` : ''}
            ${rel.conflictsWith ? '<dt>Conflict</dt><dd>Another account disagrees; both are listed.</dd>' : ''}
            ${(rel.documents ?? []).map((d) => `<dt>Document</dt><dd><a href="${escapeHtml(d.url)}" target="_blank" rel="noopener">${escapeHtml(d.title)}</a></dd>`).join('')}
          </dl>
          <button type="button" class="relation-chip" data-target-id="${escapeHtml(rel.target.id)}">Go to ${escapeHtml(rel.target.label)} →</button>
        </details>`)
      .join('');

    const sourcesHtml = data.sources
      .map((src) => `<li class="win-source-item"><a href="${escapeHtml(src.url)}" target="_blank" rel="noopener">${escapeHtml(src.title)}</a> · ${escapeHtml(src.kind)}</li>`)
      .join('');

    return `
      <div class="win-meta-row">
        <span class="type-dot" style="background:${data.typeMeta.color}"></span>
        <span>${escapeHtml(data.typeMeta.label)}</span>
      </div>
      <h2 class="win-entity-heading">${escapeHtml(data.label)}</h2>
      <p class="win-entity-subtitle">${escapeHtml(data.subtitle)}</p>
      <p class="win-summary">${escapeHtml(data.summary)}</p>

      <details class="win-section"><summary class="win-section-title">Key facts</summary>
        <div class="win-facts">${factsHtml}</div>
      </details>

      <details class="win-section" open><summary class="win-section-title">Claims and evidence (${data.relationships.length})</summary>
        <div class="win-relations">${relationsHtml}</div>
      </details>

      <details class="win-section"><summary class="win-section-title">Sources</summary>
        <ul class="win-sources">${sourcesHtml}</ul>
      </details>
    `;
  }

  function toggleDock(win) {
    win.pinned = true;
    if (win.maximized) {
      win.maximized = false;
    }

    if (win.snapZone) {
      detachWindow(win, { offset: true, animate: true });
    } else {
      snapWindowTo(win, 'right-full', { animate: true });
    }
  }

  function toggleMaximize(win) {
    if (!win.maximized) {
      win.restoreRect = { ...win.rect };
      win.restoreSnapZone = win.snapZone;
      win.maximized = true;
      win.snapZone = null;
      const pad = 22;
      applyRect(
        win,
        {
          x: pad,
          y: 68,
          w: Math.max(MIN_WIDTH, window.innerWidth - pad * 2),
          h: Math.max(MIN_HEIGHT, window.innerHeight - 68 - pad),
        },
        { animate: true }
      );
    } else {
      win.maximized = false;
      win.snapZone = win.restoreSnapZone || null;
      win.rect = win.snapZone
        ? getSnapRect(win.snapZone)
        : win.restoreRect || getCascadeRect();
      applyRect(win, win.rect, { animate: true });
    }
    updateWindowButtons(win);
    bringToFront(win);
  }

  function closeWindow(id) {
    const win = windows.get(id);
    if (!win) return;
    window.clearTimeout(win.snapTimer);
    win.el.remove();
    windows.delete(id);
    renderTray();
    syncDrawer();
    notifyOpenChange();
    onWindowClosed?.(id);
  }

  function attachDrag(win, headerEl) {
    headerEl.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      if (event.target.closest('button, .resize-handle')) return;
      if (win.maximized) return;

      bringToFront(win);

      const startX = event.clientX;
      const startY = event.clientY;
      const startRect = { ...win.rect };
      const pointerRatioX = clamp((startX - startRect.x) / Math.max(1, startRect.w), 0.15, 0.85);
      let detachedDuringDrag = false;
      win.pinned = true;
      let activeSnapZone = null;

      headerEl.setPointerCapture?.(event.pointerId);
      win.el.classList.remove('is-snapping');
      win.el.classList.add('is-dragging');

      function onMove(moveEvent) {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        // Dragging a snapped/docked window smoothly detaches it under the cursor
        if (win.snapZone && !detachedDuringDrag && Math.hypot(dx, dy) > 6) {
          win.snapZone = null;
          detachedDuringDrag = true;
          const floatW = Math.min(368, window.innerWidth - 40);
          const floatH = Math.min(480, window.innerHeight - 110);
          win.rect.w = floatW;
          win.rect.h = floatH;
          startRect.w = floatW;
          startRect.h = floatH;
          startRect.x = moveEvent.clientX - floatW * pointerRatioX;
          startRect.y = moveEvent.clientY - 18;
          updateWindowButtons(win);
        }

        if (!win.snapZone) {
          const maxLeft = Math.max(0, window.innerWidth - 120);
          const maxTop = Math.max(0, window.innerHeight - 48);
          if (detachedDuringDrag) {
            win.rect.x = clamp(moveEvent.clientX - win.rect.w * pointerRatioX, -win.rect.w + 140, maxLeft);
            win.rect.y = clamp(moveEvent.clientY - 18, 8, maxTop);
          } else {
            win.rect.x = clamp(startRect.x + dx, -win.rect.w + 140, maxLeft);
            win.rect.y = clamp(startRect.y + dy, 8, maxTop);
          }
          applyRect(win);

          activeSnapZone = detectSnapZone(moveEvent.clientX, moveEvent.clientY);
          showSnapPreview(activeSnapZone);
        }
      }

      function onUp() {
        win.el.classList.remove('is-dragging');
        showSnapPreview(null);
        headerEl.removeEventListener('pointermove', onMove);
        headerEl.removeEventListener('pointerup', onUp);
        headerEl.removeEventListener('pointercancel', onUp);

        if (activeSnapZone) {
          snapWindowTo(win, activeSnapZone, { animate: true });
        }
      }

      headerEl.addEventListener('pointermove', onMove);
      headerEl.addEventListener('pointerup', onUp);
      headerEl.addEventListener('pointercancel', onUp);
    });
  }

  function attachResizeHandles(win) {
    const handles = win.el.querySelectorAll('.resize-handle');

    for (const handleEl of handles) {
      const dir = handleEl.dataset.resizeDir;
      handleEl.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || win.maximized) return;
        event.stopPropagation();
        event.preventDefault();
        bringToFront(win);

        const startX = event.clientX;
        const startY = event.clientY;
        const startRect = { ...win.rect };
        const startedSnappedZone = win.snapZone;

        handleEl.setPointerCapture?.(event.pointerId);
        win.el.classList.remove('is-snapping');
        win.el.classList.add('is-resizing');

        function onMove(moveEvent) {
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;

          // Resizing the left edge of a right-side snapped/docked panel
          // resizes it horizontally while keeping its right edge anchored!
          if (startedSnappedZone && dir === (startedSnappedZone.startsWith('left') ? 'e' : 'w')) {
            const maxW = getMaxDockWidth();
            const newW = clamp(startRect.w + (dir === 'e' ? dx : -dx), MIN_WIDTH, maxW);
            dockWidth = newW;
            syncDrawer();
            return;
          }

          // Any other corner/edge resize detaches a snapped window into free floating mode
          if (win.snapZone) {
            win.snapZone = null;
            updateWindowButtons(win);
          }

          let newX = startRect.x;
          let newY = startRect.y;
          let newW = startRect.w;
          let newH = startRect.h;

          // Horizontal resizing
          if (dir.includes('e')) {
            const maxW = Math.max(MIN_WIDTH, window.innerWidth - startRect.x - 8);
            newW = clamp(startRect.w + dx, MIN_WIDTH, maxW);
          } else if (dir.includes('w')) {
            const maxLeft = startRect.x + startRect.w - MIN_WIDTH;
            const proposedX = clamp(startRect.x + dx, 8, maxLeft);
            newW = startRect.w + (startRect.x - proposedX);
            newX = proposedX;
          }

          // Vertical resizing
          if (dir.includes('s')) {
            const maxH = Math.max(MIN_HEIGHT, window.innerHeight - startRect.y - 8);
            newH = clamp(startRect.h + dy, MIN_HEIGHT, maxH);
          } else if (dir.includes('n')) {
            const maxTop = startRect.y + startRect.h - MIN_HEIGHT;
            const proposedY = clamp(startRect.y + dy, 8, maxTop);
            newH = startRect.h + (startRect.y - proposedY);
            newY = proposedY;
          }

          win.rect = { x: newX, y: newY, w: newW, h: newH };
          applyRect(win);
        }

        function onUp() {
          win.el.classList.remove('is-resizing');
          handleEl.removeEventListener('pointermove', onMove);
          handleEl.removeEventListener('pointerup', onUp);
          handleEl.removeEventListener('pointercancel', onUp);
        }

        handleEl.addEventListener('pointermove', onMove);
        handleEl.addEventListener('pointerup', onUp);
        handleEl.addEventListener('pointercancel', onUp);
      });
    }
  }

  async function openEntity(id) {
    for (const x of [...windows.values()]) {
      if (x.id !== id && !x.pinned && !x.minimized) closeWindow(x.id);
    }
    // If already open, restore (if minimized) and focus it
    if (windows.has(id)) {
      const existing = windows.get(id);
      if (existing.minimized) {
        existing.minimized = false;
        renderTray();
      }
      updateWindowButtons(existing);
      bringToFront(existing);
      return;
    }

    const data = await getEntityDetails(id);
    if (!data) return;

    const initialSnapZone = !docked('right').length ? 'right-full' : !docked('left').length ? 'left-full' : null;
    if (initialSnapZone) collapsed[initialSnapZone.split('-')[0]] = false;
    const rect = initialSnapZone ? getSnapRect(initialSnapZone) : getCascadeRect();

    const handlesHtml = RESIZE_DIRECTIONS.map(
      (dir) =>
        `<div class="resize-handle resize-handle-${dir}" data-resize-dir="${dir}" aria-hidden="true"></div>`
    ).join('');

    const el = document.createElement('article');
    el.id = `info-window-${data.id}`;
    el.className = 'info-window';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', `${data.label} details`);

    el.innerHTML = `
      <header class="window-header">
        <div class="window-title-group">
          <span class="type-dot" style="background:${data.typeMeta.color}"></span>
          <span class="window-title-text">${escapeHtml(data.label)}</span>
        </div>
        <div class="window-controls">
          <button type="button" class="win-btn" data-action="toggle-highlight" aria-pressed="false" title="Highlight connections" aria-label="Highlight connections">${ICONS.highlight}</button>
          <button type="button" class="win-btn" data-action="toggle-dock" title="Detach window" aria-label="Detach window">${ICONS.detach}</button>
          <button type="button" class="win-btn" data-action="minimize" title="Minimize" aria-label="Minimize">${ICONS.minimize}</button>
          <button type="button" class="win-btn" data-action="toggle-max" title="Maximize" aria-label="Maximize">${ICONS.maximize}</button>
          <button type="button" class="win-btn win-btn-close" data-action="close" title="Close" aria-label="Close">${ICONS.close}</button>
        </div>
      </header>
      <div class="window-body">${buildBodyHtml(data)}</div>
      ${handlesHtml}
    `;

    const win = {
      id: data.id,
      title: data.label,
      color: data.typeMeta.color,
      el,
      rect,
      snapZone: initialSnapZone,
      minimized: false,
      maximized: false,
      restoreRect: null,
      restoreSnapZone: null,
      snapTimer: null,
      zIndex: topZ,
    };

    windows.set(data.id, win);
    windowsLayerEl.appendChild(el);
    applyRect(win);
    updateWindowButtons(win);
    updateHighlightButtons();
    bringToFront(win);
    notifyOpenChange();

    // Bring to front on any click inside the window
    el.addEventListener('pointerdown', () => bringToFront(win));

    // Double-click header toggles maximize
    const headerEl = el.querySelector('.window-header');
    headerEl.addEventListener('dblclick', (event) => {
      if (event.target.closest('button, .resize-handle')) return;
      toggleMaximize(win);
    });

    // Header button actions
    el.querySelector('[data-action="toggle-highlight"]').addEventListener('click', () => {
      onToggleHighlight?.(win.id);
    });
    el.querySelector('[data-action="toggle-dock"]').addEventListener('click', () => {
      toggleDock(win);
    });
    el.querySelector('[data-action="minimize"]').addEventListener('click', () => {
      win.minimized = true;
      updateWindowButtons(win);
      renderTray();
    });
    el.querySelector('[data-action="toggle-max"]').addEventListener('click', () => {
      toggleMaximize(win);
    });
    el.querySelector('[data-action="close"]').addEventListener('click', () => {
      closeWindow(win.id);
    });

    // Direct relationship navigation chips
    el.querySelector('.window-body').addEventListener('click', (event) => {
      const chip = event.target.closest('.relation-chip');
      if (!chip) return;
      const targetId = chip.dataset.targetId;
      if (targetId) {
        onNavigateToEntity?.(targetId);
      }
    });

    attachDrag(win, headerEl);
    attachResizeHandles(win);
  }

  function setHighlightedEntity(id) {
    highlightedId = id || null;
    updateHighlightButtons();
  }

  // Keep docked, snapped & floating windows safely inside viewport when resizing browser
  function handleViewportResize() {
    for (const win of windows.values()) {
      if (win.maximized) {
        const pad = 22;
        applyRect(win, {
          x: pad,
          y: 68,
          w: Math.max(MIN_WIDTH, window.innerWidth - pad * 2),
          h: Math.max(MIN_HEIGHT, window.innerHeight - 68 - pad),
        });
      } else if (win.snapZone) {
        win.rect = getSnapRect(win.snapZone);
        applyRect(win);
      } else {
        win.rect.x = clamp(win.rect.x, 12, Math.max(12, window.innerWidth - 160));
        win.rect.y = clamp(win.rect.y, 8, Math.max(8, window.innerHeight - 60));
        applyRect(win);
      }
    }
  }

  window.addEventListener('resize', handleViewportResize, { passive: true });

  return {
    relayout: () => syncDrawer(),
    closeUnpinned() {
      for (const x of [...windows.values()]) if (!x.pinned) closeWindow(x.id);
    },
    openEntity,
    closeWindow,
    setHighlightedEntity,
    getDockSpace: () => {
      const space = (side) => {
        const list = docked(side);
        return list.length && !collapsed[side] && window.innerWidth > 900 ? list[0].rect.w : 0;
      };
      return { l: space('left'), r: space('right') };
    },
    getRightDockWidth: () => dockWidth,
    destroy() {
      window.removeEventListener('resize', handleViewportResize);
    },
  };
}
