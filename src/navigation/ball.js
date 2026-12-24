/** Sphere maths. view = { yaw, pitch, cx, cy, r } */
/** Layout position { lon, lat } -> unit vector. */
export function toSphere({ lon, lat }) {
  return { lon, lat, v: [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)] };
}
export function project([x, y, z], view) {
  const sy = Math.sin(view.yaw), cy = Math.cos(view.yaw);
  const sp = Math.sin(view.pitch), cp = Math.cos(view.pitch);
  const x1 = x * cy - z * sy;
  const z1 = x * sy + z * cy;
  const y1 = y * cp - z1 * sp;
  return { x: view.cx + view.r * x1, y: view.cy + view.r * y1, z: y * sp + z1 * cp };
}
