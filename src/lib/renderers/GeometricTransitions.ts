import type { PaletteColors, TransitionType } from '../types';
import { applyEasing } from '../engine/TimelineDirector';

export interface GeometricTransitionContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  outgoing: HTMLCanvasElement;
  incoming: HTMLCanvasElement;
  type: TransitionType;
  rawT: number;
  easedT: number;
  focalX: number; // normalized 0..1
  focalY: number; // normalized 0..1
  focalColor: string;
  palette: PaletteColors;
  orientationSign: 1 | -1;
}

const GEOMETRIC_TRANSITIONS = new Set<TransitionType>([
  'shape-morph',
  'deco-fan-unfold',
  'diamond-tile-morph',
  'kaleido-shard-morph',
  'chevron-louver-wipe',
  'ziggurat-iris',
  'ribbon-weave-morph',
]);

export function isGeometricTransition(type: TransitionType): boolean {
  return GEOMETRIC_TRANSITIONS.has(type);
}

/**
 * Trace a continuous parametric Art Deco star/polygon whose vertex count
 * and star-pinch morph smoothly across normalized progress u (0..1).
 */
function traceMorphPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  starPinch: number,
  rot: number,
): void {
  const samples = 96;
  ctx.beginPath();
  for (let i = 0; i <= samples; i++) {
    const theta = (i / samples) * Math.PI * 2;
    // Continuous harmonic polygon modulation so fractional side counts morph fluidly
    const polyWave = Math.cos(sides * theta);
    const pinchMod = 1 - starPinch * (0.5 - 0.5 * polyWave);
    const cornerBoost = 1 + (starPinch * 0.22) * Math.pow(Math.max(0, polyWave), 2);
    const r = Math.max(1, radius * pinchMod * cornerBoost);
    const x = cx + Math.cos(theta + rot) * r;
    const y = cy + Math.sin(theta + rot) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/**
 * Trace a stepped Art Deco ziggurat octagonal portal centered at (cx, cy).
 */
function traceZigguratPortal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  hw: number,
  hh: number,
  tiers: number,
): void {
  const n = Math.max(2, Math.floor(tiers));
  const stepX = (hw * 0.52) / n;
  const stepY = (hh * 0.44) / n;
  ctx.beginPath();
  // Start top-center-left
  ctx.moveTo(cx - hw + stepX * n, cy - hh);
  ctx.lineTo(cx + hw - stepX * n, cy - hh);
  // Top-right descending tiers
  for (let i = n - 1; i >= 0; i--) {
    ctx.lineTo(cx + hw - stepX * i, cy - hh + stepY * (n - i - 1));
    ctx.lineTo(cx + hw - stepX * i, cy - hh + stepY * (n - i));
  }
  // Right edge down to bottom-right tiers
  ctx.lineTo(cx + hw, cy + hh - stepY * n);
  for (let i = 0; i < n; i++) {
    ctx.lineTo(cx + hw - stepX * (i + 1), cy + hh - stepY * (n - i));
    ctx.lineTo(cx + hw - stepX * (i + 1), cy + hh - stepY * (n - i - 1));
  }
  // Bottom edge
  ctx.lineTo(cx - hw + stepX * n, cy + hh);
  // Bottom-left ascending tiers
  for (let i = n - 1; i >= 0; i--) {
    ctx.lineTo(cx - hw + stepX * i, cy + hh - stepY * (n - i - 1));
    ctx.lineTo(cx - hw + stepX * i, cy + hh - stepY * (n - i));
  }
  // Left edge up to top-left tiers
  ctx.lineTo(cx - hw, cy - hh + stepY * n);
  for (let i = 0; i < n; i++) {
    ctx.lineTo(cx - hw + stepX * (i + 1), cy - hh + stepY * (n - i));
    ctx.lineTo(cx - hw + stepX * (i + 1), cy - hh + stepY * (n - i - 1));
  }
  ctx.closePath();
}

/**
 * Render one of the 7 crisp geometric shape-morph transitions without muddy fade-outs.
 */
export function renderGeometricTransition(opts: GeometricTransitionContext): void {
  const {
    ctx, width, height, outgoing, incoming, type, rawT, easedT,
    focalX, focalY, focalColor, palette, orientationSign,
  } = opts;
  const fx = focalX * width;
  const fy = focalY * height;
  const maxR = Math.hypot(width, height) * 0.88;
  const primary = palette.primary;
  const accent = focalColor || palette.accent;

  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  if (type === 'shape-morph') {
    // Outgoing scene underneath, incoming revealed inside a morphing rotating Art Deco polygon
    ctx.drawImage(outgoing, 0, 0, width, height);

    const sides = 4 + easedT * 8; // diamond(4) -> hex(6) -> star(8) -> sunburst(12)
    const pinch = Math.sin(rawT * Math.PI) * 0.42 + (1 - rawT) * 0.16;
    const rot = easedT * Math.PI * 0.65 * orientationSign;
    const r = maxR * Math.pow(easedT, 0.92) * 1.12;

    // Clipped incoming scene inside morphing shape
    ctx.save();
    traceMorphPolygon(ctx, fx, fy, r, sides, pinch, rot);
    ctx.clip();
    ctx.drawImage(incoming, 0, 0, width, height);
    ctx.restore();

    // Radial alignment hairlines extending toward corners
    const hairFade = Math.sin(rawT * Math.PI);
    ctx.save();
    ctx.strokeStyle = palette.css(accent, hairFade * 0.45);
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 8; i++) {
      const a = rot + (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(fx + Math.cos(a) * r * 0.92, fy + Math.sin(a) * r * 0.92);
      ctx.lineTo(fx + Math.cos(a) * maxR * 1.2, fy + Math.sin(a) * maxR * 1.2);
      ctx.stroke();
    }

    // 3 nested crisp concentric morphing outline echoes
    const rings: Array<{ scale: number; lw: number; col: string; alpha: number }> = [
      { scale: 1.07, lw: 1.4, col: primary, alpha: 0.72 * hairFade + 0.18 },
      { scale: 1.0, lw: 3.6, col: accent, alpha: 0.95 },
      { scale: 0.93, lw: 1.5, col: palette.secondary, alpha: 0.75 * hairFade + 0.15 },
    ];
    for (const rg of rings) {
      ctx.strokeStyle = palette.css(rg.col, rg.alpha);
      ctx.lineWidth = rg.lw;
      traceMorphPolygon(ctx, fx, fy, r * rg.scale, sides, pinch, rot);
      ctx.stroke();
    }
    ctx.restore();
  } else if (type === 'deco-fan-unfold') {
    // 14 alternating Art Deco sunburst fan blades sweeping open in opposite directions
    ctx.drawImage(outgoing, 0, 0, width, height);
    const blades = 14;
    const sliceA = (Math.PI * 2) / blades;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < blades; i++) {
      const stagger = (i % 7) * 0.035;
      const localT = Math.max(0, Math.min(1, (rawT - stagger) / (1 - stagger * 1.6 + 0.001)));
      const p = applyEasing(localT, 'easeInOutCubic');
      if (p <= 0.005) continue;
      const baseA = i * sliceA;
      const sweep = sliceA * (p + 0.015);
      const isEven = i % 2 === 0;
      const a0 = isEven ? baseA : baseA + sliceA - sweep;
      const a1 = isEven ? baseA + sweep : baseA + sliceA;
      ctx.moveTo(fx, fy);
      ctx.arc(fx, fy, maxR * 1.25, a0, a1);
      ctx.closePath();
    }
    ctx.clip();
    ctx.drawImage(incoming, 0, 0, width, height);
    ctx.restore();

    // Gilded blade seams & 3 stepped Chrysler concentric arc rings
    const seamFade = Math.sin(rawT * Math.PI);
    ctx.save();
    for (let i = 0; i < blades; i++) {
      const stagger = (i % 7) * 0.035;
      const localT = Math.max(0, Math.min(1, (rawT - stagger) / (1 - stagger * 1.6 + 0.001)));
      const p = applyEasing(localT, 'easeInOutCubic');
      const baseA = i * sliceA;
      const sweep = sliceA * p;
      const isEven = i % 2 === 0;
      const leadA = isEven ? baseA + sweep : baseA + sliceA - sweep;
      ctx.strokeStyle = palette.css(accent, 0.35 + seamFade * 0.65);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(leadA) * maxR * 1.2, fy + Math.sin(leadA) * maxR * 1.2);
      ctx.stroke();
    }
    for (let k = 1; k <= 3; k++) {
      const rr = maxR * (0.24 * k * (0.75 + easedT * 0.35));
      ctx.strokeStyle = palette.css(k === 2 ? accent : primary, seamFade * 0.78);
      ctx.lineWidth = k === 2 ? 2.6 : 1.3;
      ctx.beginPath();
      ctx.arc(fx, fy, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (type === 'diamond-tile-morph') {
    // 9x5 interlocking diamond lattice performing a crisp 3D perspective flip wave
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    const cols = 9;
    const rows = 5;
    const cw = width / cols;
    const ch = height / rows;
    const hw = cw * 0.56;
    const hh = ch * 0.56;

    // Slight base backing so zero corner gaps ever show before wave completes
    ctx.drawImage(rawT < 0.5 ? outgoing : incoming, 0, 0, width, height);

    const drawDiamondTile = (tcx: number, tcy: number, flip: number, src: HTMLCanvasElement, flash: number) => {
      const sx = Math.max(0.02, Math.abs(flip));
      ctx.save();
      ctx.translate(tcx, tcy);
      ctx.scale(sx, 1);
      ctx.beginPath();
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(0, hh);
      ctx.lineTo(-hw, 0);
      ctx.closePath();
      ctx.save();
      ctx.clip();
      ctx.drawImage(src, -tcx, -tcy, width, height);
      if (flash > 0.01) {
        ctx.fillStyle = palette.css(accent, flash * 0.42);
        ctx.fillRect(-hw - 4, -hh - 4, hw * 2 + 8, hh * 2 + 8);
      }
      ctx.restore();

      ctx.strokeStyle = palette.css(flash > 0.3 ? accent : primary, 0.4 + flash * 0.6);
      ctx.lineWidth = 1.4 + flash * 2.2;
      ctx.stroke();
      ctx.restore();
    };

    const maxDist = Math.hypot(width, height);
    for (let r = -1; r <= rows + 1; r++) {
      for (let c = -1; c <= cols + 1; c++) {
        const tcx = (c + (r % 2 === 0 ? 0.5 : 0)) * cw;
        const tcy = r * ch + ch * 0.5;
        const dist = Math.hypot(tcx - fx, tcy - fy) / maxDist;
        const start = dist * 0.55;
        const localT = Math.max(0, Math.min(1, (rawT - start) / 0.45));
        const p = applyEasing(localT, 'easeInOutCubic');
        const flip = Math.cos(p * Math.PI);
        const flash = Math.pow(1 - Math.abs(flip), 3);
        const src = flip >= 0 ? outgoing : incoming;
        drawDiamondTile(tcx, tcy, flip, src, flash);
      }
    }
  } else if (type === 'kaleido-shard-morph') {
    // Inner morphing star polygon + 2 counter-rotating rings of 12 faceted stained-glass shards
    ctx.drawImage(outgoing, 0, 0, width, height);

    const shardCount = 12;
    const rings = [
      { r0: 0, r1: maxR * 0.28, dir: orientationSign, delay: 0.0 },
      { r0: maxR * 0.26, r1: maxR * 0.56, dir: -orientationSign, delay: 0.14 },
      { r0: maxR * 0.54, r1: maxR * 1.25, dir: orientationSign, delay: 0.28 },
    ];

    const sliceA = (Math.PI * 2) / shardCount;
    const lineFade = Math.sin(rawT * Math.PI);

    for (let ri = 0; ri < rings.length; ri++) {
      const rg = rings[ri];
      const localT = Math.max(0, Math.min(1, (rawT - rg.delay) / 0.72));
      const p = applyEasing(localT, 'easeInOutCubic');
      if (p <= 0.005) continue;

      const rot = (1 - p) * sliceA * 1.25 * rg.dir;
      const expand = 0.25 + p * 0.75;
      const rIn = rg.r0 * (1 - p * 0.05);
      const rOut = rg.r0 + (rg.r1 - rg.r0) * expand;

      for (let i = 0; i < shardCount; i++) {
        const a0 = rot + i * sliceA;
        const a1 = a0 + sliceA * (0.25 + p * 0.765);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(a0) * rIn, fy + Math.sin(a0) * rIn);
        ctx.lineTo(fx + Math.cos(a0) * rOut, fy + Math.sin(a0) * rOut);
        ctx.lineTo(fx + Math.cos((a0 + a1) * 0.5) * (rOut * 1.06), fy + Math.sin((a0 + a1) * 0.5) * (rOut * 1.06));
        ctx.lineTo(fx + Math.cos(a1) * rOut, fy + Math.sin(a1) * rOut);
        ctx.lineTo(fx + Math.cos(a1) * rIn, fy + Math.sin(a1) * rIn);
        ctx.closePath();

        ctx.save();
        ctx.clip();
        ctx.drawImage(incoming, 0, 0, width, height);
        ctx.restore();

        // Metallic lead-line framing each shard
        ctx.strokeStyle = palette.css(i % 2 === 0 ? accent : primary, 0.3 + lineFade * 0.7);
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (type === 'chevron-louver-wipe') {
    // 8 interlocking Art Deco V-chevron architectural ribbons sliding sequentially across stage
    ctx.drawImage(outgoing, 0, 0, width, height);

    const bands = 8;
    const bandW = width / bands;
    const tip = Math.min(height * 0.32, 180);

    for (let i = 0; i < bands; i++) {
      const delay = i * 0.055;
      const localT = Math.max(0, Math.min(1, (rawT - delay) / (1 - (bands - 1) * 0.055)));
      const p = applyEasing(localT, 'easeInOutCubic');
      if (p <= 0.005) continue;

      const x0 = i * bandW - 2;
      const w = (bandW + 4) * p;
      const x1 = x0 + w;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, -tip);
      ctx.lineTo(x1, -tip);
      ctx.lineTo(x1 + tip * 0.55, height * 0.5);
      ctx.lineTo(x1, height + tip);
      ctx.lineTo(x0, height + tip);
      ctx.lineTo(x0 + tip * 0.55, height * 0.5);
      ctx.closePath();

      ctx.save();
      ctx.clip();
      ctx.drawImage(incoming, 0, 0, width, height);
      ctx.restore();

      // Double brass pinstripe leading edge
      const railFade = Math.sin(localT * Math.PI);
      ctx.strokeStyle = palette.css(accent, 0.3 + railFade * 0.7);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(x1, -10);
      ctx.lineTo(x1 + tip * 0.55, height * 0.5);
      ctx.lineTo(x1, height + 10);
      ctx.stroke();

      ctx.strokeStyle = palette.css(primary, 0.25 + railFade * 0.65);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x1 - 7, -10);
      ctx.lineTo(x1 - 7 + tip * 0.55, height * 0.5);
      ctx.lineTo(x1 - 7, height + 10);
      ctx.stroke();
      ctx.restore();
    }
  } else if (type === 'ziggurat-iris') {
    // 5-tier stepped temple portal closing onto focal point then telescoping open
    const isClosing = rawT < 0.48;
    const isFlash = rawT >= 0.48 && rawT <= 0.52;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    if (isFlash) {
      // Crisp golden sunburst flash line during tier swap
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, width, height);
      const fp = (rawT - 0.48) / 0.04;
      const g = ctx.createRadialGradient(fx, fy, 4, fx, fy, maxR * 0.65);
      g.addColorStop(0, palette.css(accent, 0.95));
      g.addColorStop(0.5, palette.css(primary, 0.45 * Math.sin(fp * Math.PI)));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Horizontal drafting gleam
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, fy);
      ctx.lineTo(width, fy);
      ctx.stroke();
    } else {
      const p = isClosing
        ? 1 - applyEasing(rawT / 0.48, 'easeInQuad')
        : applyEasing((rawT - 0.52) / 0.48, 'easeOutQuad');
      const src = isClosing ? outgoing : incoming;
      const cx = isClosing ? fx : width * 0.5;
      const cy = isClosing ? fy : height * 0.5;
      const hw = Math.max(8, width * 0.84 * p);
      const hh = Math.max(8, height * 0.84 * p);
      const tiers = isClosing ? 4 : 5;

      ctx.save();
      traceZigguratPortal(ctx, cx, cy, hw, hh, tiers);
      ctx.save();
      ctx.clip();
      ctx.drawImage(src, 0, 0, width, height);
      ctx.restore();

      // Triple stepped golden architectural frame echoes
      for (let e = 0; e < 3; e++) {
        const s = 1 + e * 0.045;
        ctx.strokeStyle = palette.css(e === 0 ? accent : primary, 0.92 - e * 0.28);
        ctx.lineWidth = e === 0 ? 3.5 : 1.5;
        traceZigguratPortal(ctx, cx, cy, hw * s, hh * s, tiers);
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (type === 'ribbon-weave-morph') {
    // 12 alternating left/right geometric bands sliding in as pinstripes and expanding to full height
    ctx.drawImage(outgoing, 0, 0, width, height);

    const bands = 12;
    const bandH = height / bands;

    for (let i = 0; i < bands; i++) {
      const delay = (i % 6) * 0.05;
      const localT = Math.max(0, Math.min(1, (rawT - delay) / (1 - 0.28)));
      const slideT = applyEasing(Math.min(1, localT * 1.45), 'easeOutQuad');
      const expandT = applyEasing(Math.max(0, (localT - 0.22) / 0.78), 'easeInOutCubic');
      if (slideT <= 0.005) continue;

      const fromLeft = i % 2 === 0;
      const rw = width * slideT;
      const rx = fromLeft ? 0 : width - rw;
      const cy = (i + 0.5) * bandH;
      const rh = Math.max(3, (bandH + 2) * (0.08 + expandT * 0.92));
      const ry = cy - rh * 0.5;

      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.save();
      ctx.clip();
      ctx.drawImage(incoming, 0, 0, width, height);
      ctx.restore();

      // Gilded leading edge & hairline rails
      const fade = 1 - Math.pow(expandT, 3) * 0.85;
      ctx.strokeStyle = palette.css(i % 2 === 0 ? accent : primary, fade * 0.92);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + rw, ry);
      ctx.moveTo(rx, ry + rh);
      ctx.lineTo(rx + rw, ry + rh);
      ctx.stroke();

      // Vertical diamond cap at leading tip
      const tipX = fromLeft ? rx + rw : rx;
      ctx.fillStyle = palette.css(accent, fade);
      ctx.beginPath();
      ctx.moveTo(tipX, cy - rh * 0.45);
      ctx.lineTo(tipX + (fromLeft ? 8 : -8), cy);
      ctx.lineTo(tipX, cy + rh * 0.45);
      ctx.lineTo(tipX + (fromLeft ? -8 : 8), cy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}
