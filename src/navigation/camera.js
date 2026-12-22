/**
 * Shared Camera Navigation Controller
 *
 * Moves the entire graph world via a single GPU-composited transform:
 *   translate3d(tx, ty, 0) scale(scale)
 *
 * Key properties:
 *   • Cursor-centered smooth mouse-wheel zooming with min/max bounds.
 *   • Click-and-drag panning with brief, smooth inertia glide.
 *   • Progressive zoom-tier attribute (`far` | `mid` | `near`) updated only
 *     when crossing a threshold — avoids per-frame node style thrashing.
 *   • Zero continuous background loop: rAF shuts down completely once settled.
 */

const MIN_SCALE = 0.24;
const MAX_SCALE = 2.4;
const FAR_THRESHOLD = 0.38;
const NEAR_THRESHOLD = 0.9;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createCamera({ viewportEl, worldEl, onUpdate, onFirstInteract }) {
  // Current rendered state
  let tx = 0;
  let ty = 0;
  let scale = 0.85;

  // Target state for smooth wheel zoom & fly-to easing
  let targetTx = 0;
  let targetTy = 0;
  let targetScale = 0.85;

  // Momentum velocity for brief post-drag glide (px per frame at 60fps)
  let velX = 0;
  let velY = 0;

  let isPanning = false;
  let pointerId = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastMoveTime = 0;
  let totalDragDistance = 0;
  let dragMoved = false;

  let rafId = null;
  let currentTier = '';
  let interacted = false;

  function markInteracted() {
    if (!interacted) {
      interacted = true;
      onFirstInteract?.();
    }
  }

  function updateZoomTier() {
    const nextTier =
      scale < FAR_THRESHOLD ? 'far' : scale < NEAR_THRESHOLD ? 'mid' : 'near';
    if (nextTier !== currentTier) {
      currentTier = nextTier;
      viewportEl.dataset.zoomTier = nextTier;
    }
  }

  function applyTransform() {
    // Round minimally for smooth motion while keeping the single shared transform
    worldEl.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    updateZoomTier();
    onUpdate?.({ tx, ty, scale });
  }

  function tick() {
    let keepGoing = false;

    if (!isPanning && (Math.abs(velX) > 0.12 || Math.abs(velY) > 0.12)) {
      tx += velX;
      ty += velY;
      targetTx = tx;
      targetTy = ty;
      velX *= 0.88;
      velY *= 0.88;
      keepGoing = true;
    } else if (!isPanning) {
      velX = 0;
      velY = 0;
    }

    const dTx = targetTx - tx;
    const dTy = targetTy - ty;
    const dScale = targetScale - scale;

    if (
      Math.abs(dTx) > 0.18 ||
      Math.abs(dTy) > 0.18 ||
      Math.abs(dScale) > 0.0008
    ) {
      const ease = 0.22;
      tx += dTx * ease;
      ty += dTy * ease;
      scale += dScale * ease;
      keepGoing = true;
    } else if (dTx !== 0 || dTy !== 0 || dScale !== 0) {
      tx = targetTx;
      ty = targetTy;
      scale = targetScale;
    }

    applyTransform();

    if (keepGoing) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function ensureAnimating() {
    if (rafId === null) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function zoomAt(screenX, screenY, factor) {
    velX = 0;
    velY = 0;
    const nextScale = clamp(targetScale * factor, MIN_SCALE, MAX_SCALE);
    if (nextScale === targetScale) return;

    // Anchor zoom on the exact world coordinate beneath the pointer
    const worldX = (screenX - targetTx) / targetScale;
    const worldY = (screenY - targetTy) / targetScale;

    targetScale = nextScale;
    targetTx = screenX - worldX * nextScale;
    targetTy = screenY - worldY * nextScale;

    markInteracted();
    ensureAnimating();
  }

  // Wheel zooming (mouse wheel & trackpad pinch/scroll)
  function handleWheel(event) {
    event.preventDefault();
    const delta = clamp(event.deltaY, -160, 160);
    const sensitivity = event.ctrlKey ? 0.009 : 0.0016;
    const factor = Math.exp(-delta * sensitivity);
    zoomAt(event.clientX, event.clientY, factor);
  }

  // Pointer drag panning
  function handlePointerDown(event) {
    if (event.button !== 0) return;
    // Do not start a canvas drag inside UI elements outside the viewport
    if (!viewportEl.contains(event.target)) return;

    pointerId = event.pointerId;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastMoveTime = performance.now();
    totalDragDistance = 0;
    dragMoved = false;
    isPanning = true;
    velX = 0;
    velY = 0;

    // Freeze any in-progress ease at current position so drag feels immediate
    targetTx = tx;
    targetTy = ty;
    targetScale = scale;

    // Capture only on viewport background (wait until moved if starting on a tile
    // so tile clicks still fire cleanly!)
    if (!event.target.closest('.entity-tile')) {
      viewportEl.setPointerCapture?.(pointerId);
    }
  }

  function handlePointerMove(event) {
    if (!isPanning || event.pointerId !== pointerId) return;

    const now = performance.now();
    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    const dt = Math.max(8, now - lastMoveTime);

    totalDragDistance += Math.hypot(dx, dy);

    if (totalDragDistance > 5 && !dragMoved) {
      dragMoved = true;
      viewportEl.classList.add('is-panning');
      markInteracted();
      try {
        viewportEl.setPointerCapture?.(pointerId);
      } catch {
        // Ignore if already captured
      }
    }

    if (dragMoved) {
      tx += dx;
      ty += dy;
      targetTx = tx;
      targetTy = ty;

      // Normalized velocity estimate (~16.7ms frame) for gentle coasting
      const frameRatio = 16.67 / dt;
      velX = clamp(dx * frameRatio, -28, 28);
      velY = clamp(dy * frameRatio, -28, 28);
      applyTransform();
    }

    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastMoveTime = now;
  }

  function handlePointerUp(event) {
    if (event.pointerId !== pointerId) return;
    isPanning = false;
    viewportEl.classList.remove('is-panning');

    try {
      if (viewportEl.hasPointerCapture?.(pointerId)) {
        viewportEl.releasePointerCapture(pointerId);
      }
    } catch {
      // Safe no-op
    }

    pointerId = null;

    if (dragMoved) {
      // Suppress stale velocity if pointer paused before releasing
      if (performance.now() - lastMoveTime > 90) {
        velX = 0;
        velY = 0;
      } else {
        ensureAnimating();
      }
    }
  }

  function fitBounds(bounds, { animate = false, padding = 72 } = {}) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const bw = Math.max(1, bounds.maxX - bounds.minX);
    const bh = Math.max(1, bounds.maxY - bounds.minY);

    const usableW = Math.max(200, vw - padding * 2);
    const usableH = Math.max(200, vh - padding * 2 - 44);
    const nextScale = clamp(Math.min(usableW / bw, usableH / bh), MIN_SCALE, 1.05);

    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;

    targetScale = nextScale;
    targetTx = vw / 2 - centerX * nextScale;
    targetTy = vh / 2 - centerY * nextScale + 12;
    velX = 0;
    velY = 0;

    if (animate) {
      ensureAnimating();
    } else {
      tx = targetTx;
      ty = targetTy;
      scale = targetScale;
      applyTransform();
    }
  }

  function flyTo(worldX, worldY, desiredScale = Math.max(scale, 1.02), offsetX = 0) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const nextScale = clamp(desiredScale, MIN_SCALE, MAX_SCALE);

    velX = 0;
    velY = 0;
    targetScale = nextScale;
    targetTx = vw / 2 + offsetX - worldX * nextScale;
    targetTy = vh / 2 - worldY * nextScale;

    markInteracted();
    ensureAnimating();
  }

  function zoomBy(factor) {
    zoomAt(window.innerWidth / 2, window.innerHeight / 2, factor);
  }

  function worldToScreen(worldX, worldY) {
    return {
      x: tx + worldX * scale,
      y: ty + worldY * scale,
    };
  }

  viewportEl.addEventListener('wheel', handleWheel, { passive: false });
  viewportEl.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', handlePointerUp);
  window.addEventListener('pointercancel', handlePointerUp);

  return {
    fitBounds,
    flyTo,
    zoomBy,
    worldToScreen,
    didDrag() {
      return dragMoved;
    },
    getState() {
      return { tx, ty, scale };
    },
    destroy() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      viewportEl.removeEventListener('wheel', handleWheel);
      viewportEl.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    },
  };
}
