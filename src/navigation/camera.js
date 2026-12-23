/** Sphere camera: drag to rotate, wheel to zoom, spin-in intro you can catch. */
import { toSphere } from './ball.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const INTRO_MS = 2000;

export function createCamera({ viewportEl, getDockSpace, onUpdate, onFirstInteract }) {
  let yaw = 0, pitch = 0, zoom = 1;
  let goal = { yaw: 0, pitch: 0, zoom: 1 };
  let velX = 0, velY = 0, dl = 0, dr = 0;
  let drag = null, moved = false, raf = null;
  let intro = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : { start: null };
  let spin = 0, grow = 1;
  // Earth intro: axial tilt, pole rods and magnetic field
  const TILT = 0.41;
  let roll = intro ? TILT : 0, poles = intro ? 1 : 0, field = intro ? 1 : 0;

  const radius = () => 0.45 * Math.min(window.innerHeight, Math.max(320, window.innerWidth - dl - dr));
  const state = () => ({
    yaw: yaw + spin, pitch, zoom: zoom * grow,
    cx: dl + (window.innerWidth - dl - dr) / 2, cy: window.innerHeight / 2 + 8,
    r: radius() * zoom * grow, roll, poles, field, dl, dr,
  });

  function frame(now) {
    raf = null;
    let busy = false;
    if (intro) {
      intro.start ??= now;
      const p = Math.min(1, (now - intro.start) / INTRO_MS);
      const e = 1 - (1 - p) ** 3;
      spin = -(1 - e) * Math.PI * 4;
      grow = 0.2 + 0.8 * e;
      poles = clamp((0.62 - p) / 0.14, 0, 1);
      field = clamp((0.82 - p) / 0.14, 0, 1);
      roll = TILT * clamp((1 - p) / 0.35, 0, 1);
      if (p === 1) intro = null;
      busy = true;
    } else if (grow < 0.999) {
      grow += (1 - grow) * 0.18; // settle after being caught
      busy = true;
    } else grow = 1;

    if (!intro && roll + poles + field > 0) { // caught or finished: fade the rest
      roll = roll > 0.002 ? roll * 0.85 : 0;
      poles = poles > 0.02 ? poles * 0.8 : 0;
      field = field > 0.02 ? field * 0.88 : 0;
      busy = true;
    }
    if (!drag && Math.hypot(velX, velY) > 0.0004) {
      goal.yaw = yaw -= velX;
      goal.pitch = pitch = clamp(pitch - velY, -1.3, 1.3);
      velX *= 0.93;
      velY *= 0.93;
      busy = true;
    }
    const space = getDockSpace();
    for (const d of [goal.yaw - yaw, goal.pitch - pitch, goal.zoom - zoom, (space.l - dl) / 500, (space.r - dr) / 500]) {
      if (Math.abs(d) > 0.001) busy = true;
    }
    yaw += (goal.yaw - yaw) * 0.16;
    pitch += (goal.pitch - pitch) * 0.16;
    zoom += (goal.zoom - zoom) * 0.16;
    dl += (space.l - dl) * 0.2;
    dr += (space.r - dr) * 0.2;
    onUpdate(state());
    if (busy) wake();
  }
  function wake() { raf ??= requestAnimationFrame(frame); }

  viewportEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    moved = false;
    if (intro || grow < 1) {
      yaw += spin; // catch the ball where it is
      goal = { yaw, pitch, zoom };
      spin = 0;
      intro = null;
      moved = true; // a catch is not a click
    }
    velX = velY = 0;
    goal.yaw = yaw;
    goal.pitch = pitch;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), total: 0 };
    if (!e.target.closest('.entity-tile')) viewportEl.setPointerCapture?.(e.pointerId);
    wake();
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.total += Math.hypot(dx, dy);
    Object.assign(drag, { x: e.clientX, y: e.clientY, t: performance.now() });
    if (drag.total < 5) return;
    moved = true;
    viewportEl.classList.add('is-panning');
    onFirstInteract?.();
    velX = clamp(dx / state().r, -0.09, 0.09);
    velY = clamp(dy / state().r, -0.09, 0.09);
    goal.yaw = yaw -= dx / state().r;
    goal.pitch = pitch = clamp(pitch - dy / state().r, -1.3, 1.3);
    wake();
  });
  const release = () => {
    if (!drag) return;
    if (performance.now() - drag.t > 90) velX = velY = 0;
    drag = null;
    viewportEl.classList.remove('is-panning');
    wake();
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  function zoomBy(f) {
    goal.zoom = clamp(goal.zoom * f, 0.6, 4);
    onFirstInteract?.();
    wake();
  }
  viewportEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomBy(Math.exp(-clamp(e.deltaY, -160, 160) * (e.ctrlKey ? 0.009 : 0.0016)));
  }, { passive: false });
  window.addEventListener('resize', wake);

  return {
    zoomBy,
    refresh: wake,
    didDrag: () => moved,
    flyTo(pos) {
      const { lon, lat } = toSphere(pos);
      intro = null;
      spin = 0;
      velX = velY = 0;
      const turn = Math.atan2(Math.sin(lon - yaw), Math.cos(lon - yaw)); // shortest way round
      goal = { yaw: yaw + turn, pitch: lat, zoom: Math.max(goal.zoom, 1.3) };
      wake();
    },
    reset() {
      goal = { yaw: goal.yaw - Math.atan2(Math.sin(goal.yaw), Math.cos(goal.yaw)), pitch: 0, zoom: 1 };
      velX = velY = 0;
      wake();
    },
  };
}
