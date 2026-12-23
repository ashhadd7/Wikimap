/** Ball lens: wraps flat camera coordinates over an ellipsoid filling the screen. */
const RX = 0.54; // ball radius as a share of viewport width
const RY = 0.56; // ...and height (set both from one value for a round ball)
const LIMIT = Math.PI / 2;

export function project(x, y) {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const rx = window.innerWidth * RX;
  const ry = window.innerHeight * RY;
  const dx = x - cx;
  const dy = y - cy;
  const r = Math.hypot(dx / rx, dy / ry);
  if (r < 1e-6) return { x, y, depth: 1 };
  const angle = LIMIT * Math.tanh(r / LIMIT); // never rolls fully out of sight
  const k = Math.sin(angle) / r;
  return { x: cx + dx * k, y: cy + dy * k, depth: Math.cos(angle) };
}
