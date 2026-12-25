export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function valueNoise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm2(x: number, y: number, octaves = 4): number {
  let v = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    v += valueNoise2(x * freq, y * freq) * amp;
    freq *= 2.02;
    amp *= 0.5;
  }
  return v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

export function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
  alpha = 1,
): string {
  const k = clamp(t, 0, 1);
  const r = Math.round((a[0] + (b[0] - a[0]) * k) * 255);
  const g = Math.round((a[1] + (b[1] - a[1]) * k) * 255);
  const bl = Math.round((a[2] + (b[2] - a[2]) * k) * 255);
  return `rgba(${r}, ${g}, ${bl}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function rgbCss(c: [number, number, number], alpha = 1): string {
  return `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function tintHexWithRgb(hex: string, rgb: [number, number, number], amount = 0.25): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((ch) => ch + ch).join('') : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  const r0 = ((num >> 16) & 255) / 255;
  const g0 = ((num >> 8) & 255) / 255;
  const b0 = (num & 255) / 255;
  const k = clamp(amount, 0, 1);
  const toB = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0');
  return `#${toB(r0 + (rgb[0] - r0) * k)}${toB(g0 + (rgb[1] - g0) * k)}${toB(b0 + (rgb[2] - b0) * k)}`;
}

export function isoProject(x: number, y: number, z: number, scale: number, cx: number, cy: number): [number, number] {
  const px = cx + (x - z) * 0.8660254 * scale;
  const py = cy + ((x + z) * 0.5 - y) * scale;
  return [px, py];
}

export function drawGlowCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  bloom: number,
): void {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.max(0, bloom * 28);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  angle: number,
): void {
  ctx.beginPath();
  for (let i = 0; i <= sides; i++) {
    const a = angle + (i / sides) * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function rotate3D(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz = 0,
): [number, number, number] {
  // X
  const cx = Math.cos(rx), sx = Math.sin(rx);
  let y1 = y * cx - z * sx;
  let z1 = y * sx + z * cx;
  // Y
  const cy = Math.cos(ry), sy = Math.sin(ry);
  let x2 = x * cy + z1 * sy;
  let z2 = -x * sy + z1 * cy;
  // Z
  const cz = Math.cos(rz), sz = Math.sin(rz);
  return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
}
