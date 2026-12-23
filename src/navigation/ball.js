/** Sphere maths. view = { yaw, pitch, cx, cy, r } */
let extent = { x: 0, y: 0, w: 1, h: 1 };
export function setExtent(b) {
  extent = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2, w: (b.maxX - b.minX) / 2, h: (b.maxY - b.minY) / 2 };
}
/** Layout position -> unit vector: neighbours stay neighbours, spread around the globe. */
export function toSphere({ x, y }) {
  const lon = ((x - extent.x) / extent.w) * 2.4;
  const lat = ((y - extent.y) / extent.h) * 1.0;
  return { lon, lat, v: [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)] };
}
export function project([x, y, z], view) {
  const sy = Math.sin(view.yaw), cy = Math.cos(view.yaw);
  const sp = Math.sin(view.pitch), cp = Math.cos(view.pitch);
  const x1 = x * cy - z * sy;
  const z1 = x * sy + z * cy;
  const y1 = y * cp - z1 * sp;
  const sr = Math.sin(view.roll), cr = Math.cos(view.roll);
  return { x: view.cx + view.r * (x1 * cr - y1 * sr), y: view.cy + view.r * (x1 * sr + y1 * cr), z: y * sp + z1 * cp };
}
