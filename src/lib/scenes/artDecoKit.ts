import type { DecoMotifStyle } from '../types';

/**
 * Draw crisp double drafting pinstripe lines with geometric diamond end caps.
 */
export function drawPinstripeRule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  accent: string,
  gap = 5,
  lineWidth = 1.25,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (gap * 0.5);
  const ny = (dx / len) * (gap * 0.5);

  ctx.save();
  ctx.lineCap = 'square';
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x1 + nx, y1 + ny);
  ctx.lineTo(x2 + nx, y2 + ny);
  ctx.moveTo(x1 - nx, y1 - ny);
  ctx.lineTo(x2 - nx, y2 - ny);
  ctx.stroke();

  // Crisp diamond caps at both endpoints
  const capR = Math.max(3, gap * 0.85);
  ctx.fillStyle = accent;
  for (const [ex, ey] of [[x1, y1], [x2, y2]]) {
    ctx.beginPath();
    ctx.moveTo(ex, ey - capR);
    ctx.lineTo(ex + capR * 0.72, ey);
    ctx.lineTo(ex, ey + capR);
    ctx.lineTo(ex - capR * 0.72, ey);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Build a notched stepped Art Deco corner rectangle path.
 */
export function traceNotchedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  notch: number,
  steps = 2,
): void {
  const s = Math.max(4, notch);
  const k = s / Math.max(1, steps);
  ctx.beginPath();
  // Top edge (left notch -> right notch)
  ctx.moveTo(x + s, y);
  ctx.lineTo(x + w - s, y);
  // Top-right stair steps
  for (let i = 1; i <= steps; i++) {
    ctx.lineTo(x + w - s + (i - 1) * k, y + i * k);
    ctx.lineTo(x + w - s + i * k, y + i * k);
  }
  // Right edge
  ctx.lineTo(x + w, y + h - s);
  // Bottom-right stair steps
  for (let i = 1; i <= steps; i++) {
    ctx.lineTo(x + w - i * k, y + h - s + (i - 1) * k);
    ctx.lineTo(x + w - i * k, y + h - s + i * k);
  }
  // Bottom edge
  ctx.lineTo(x + s, y + h);
  // Bottom-left stair steps
  for (let i = 1; i <= steps; i++) {
    ctx.lineTo(x + s - (i - 1) * k, y + h - i * k);
    ctx.lineTo(x + s - i * k, y + h - i * k);
  }
  // Left edge
  ctx.lineTo(x, y + s);
  // Top-left stair steps
  for (let i = 1; i <= steps; i++) {
    ctx.lineTo(x + i * k, y + s - (i - 1) * k);
    ctx.lineTo(x + i * k, y + s - i * k);
  }
  ctx.closePath();
}

/**
 * Draw stepped notched corner frames with double hairline rules and diamond corner pips.
 */
export function drawDecoBorder(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  primary: string,
  accent: string,
  lineWeight = 1.4,
  stepDepth = 26,
  pulse = 0,
): void {
  const m = Math.max(12, Math.min(w, h) * 0.032);
  const gap = 8 + pulse * 3;
  const notch = Math.max(12, stepDepth);

  ctx.save();
  ctx.lineJoin = 'miter';

  // Outer stepped frame
  ctx.strokeStyle = primary;
  ctx.lineWidth = lineWeight * 1.35;
  traceNotchedRect(ctx, m, m, w - m * 2, h - m * 2, notch, 2);
  ctx.stroke();

  // Inner hairline frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(0.8, lineWeight * 0.75);
  traceNotchedRect(ctx, m + gap, m + gap, w - (m + gap) * 2, h - (m + gap) * 2, Math.max(8, notch - 4), 2);
  ctx.stroke();

  // Corner diagonal struts + gilded diamond pips
  const corners: Array<[number, number, number, number]> = [
    [m, m, 1, 1],
    [w - m, m, -1, 1],
    [w - m, h - m, -1, -1],
    [m, h - m, 1, -1],
  ];
  const pipR = 4.5 + pulse * 2.5;
  for (const [cx, cy, sx, sy] of corners) {
    ctx.fillStyle = accent;
    const px = cx + sx * (notch * 0.42);
    const py = cy + sy * (notch * 0.42);
    ctx.beginPath();
    ctx.moveTo(px, py - pipR);
    ctx.lineTo(px + pipR * 0.8, py);
    ctx.lineTo(px, py + pipR);
    ctx.lineTo(px - pipR * 0.8, py);
    ctx.closePath();
    ctx.fill();

    // Fine bracket rays
    ctx.strokeStyle = primary;
    ctx.lineWidth = Math.max(0.75, lineWeight * 0.65);
    ctx.beginPath();
    ctx.moveTo(cx + sx * notch, cy);
    ctx.lineTo(cx + sx * (notch + 42), cy + sy * (gap * 0.5));
    ctx.moveTo(cx, cy + sy * notch);
    ctx.lineTo(cx + sx * (gap * 0.5), cy + sy * (notch + 42));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw sharp radiating geometric sunburst fan wedges with hairline spokes & concentric step arcs.
 */
export function drawSunburstFan(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  rayCount: number,
  startA: number,
  endA: number,
  fillA: string,
  fillB: string,
  lineColor: string,
  lineWeight = 1.1,
  pulse = 0,
): void {
  const count = Math.max(2, Math.floor(rayCount));
  const span = endA - startA;
  const step = span / count;

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < count; i++) {
    const a0 = startA + i * step;
    const a1 = a0 + step;
    const rOut = outerR * (1 + (i % 2 === 0 ? pulse * 0.08 : -pulse * 0.02));
    const fill = i % 2 === 0 ? fillA : fillB;

    if (fill && fill !== 'transparent') {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.5, rOut), a0, a1);
      ctx.arc(0, 0, Math.max(0, innerR), a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = lineWeight;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
    ctx.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
    ctx.stroke();
  }

  // Closing spoke
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = lineWeight;
  ctx.beginPath();
  ctx.moveTo(Math.cos(endA) * innerR, Math.sin(endA) * innerR);
  ctx.lineTo(Math.cos(endA) * outerR, Math.sin(endA) * outerR);
  ctx.stroke();

  // Concentric brass step arcs
  const ringFracs = [0.35, 0.62, 0.86, 1.0];
  for (let rIdx = 0; rIdx < ringFracs.length; rIdx++) {
    const rr = innerR + (outerR - innerR) * ringFracs[rIdx];
    ctx.lineWidth = rIdx === ringFracs.length - 1 ? lineWeight * 1.4 : lineWeight * 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(1, rr), startA, endA);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw crisp zigzag Art Deco chevron ribbons with inlaid double rules.
 */
export function drawChevronBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  teeth: number,
  vertical: boolean,
  fillA: string,
  strokeColor: string,
  lineWeight = 1.25,
): void {
  const n = Math.max(1, Math.floor(teeth));
  ctx.save();
  ctx.lineWidth = lineWeight;
  ctx.lineJoin = 'miter';

  const drawSingle = (offset: number, doFill: boolean) => {
    ctx.beginPath();
    if (!vertical) {
      const segW = w / n;
      for (let i = 0; i <= n; i++) {
        const px = x + i * segW;
        const py = y + offset + (i % 2 === 0 ? 0 : h * 0.55);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      if (doFill) {
        for (let i = n; i >= 0; i--) {
          const px = x + i * segW;
          const py = y + offset + h * 0.45 + (i % 2 === 0 ? 0 : h * 0.55);
          ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
    } else {
      const segH = h / n;
      for (let i = 0; i <= n; i++) {
        const py = y + i * segH;
        const px = x + offset + (i % 2 === 0 ? 0 : w * 0.55);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      if (doFill) {
        for (let i = n; i >= 0; i--) {
          const py = y + i * segH;
          const px = x + offset + w * 0.45 + (i % 2 === 0 ? 0 : w * 0.55);
          ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
    }
    if (doFill && fillA && fillA !== 'transparent') {
      ctx.fillStyle = fillA;
      ctx.fill();
    }
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
  };

  drawSingle(0, true);
  // Inlaid parallel rule
  ctx.lineWidth = Math.max(0.7, lineWeight * 0.65);
  drawSingle(vertical ? w * 0.22 : h * 0.22, false);
  ctx.restore();
}

/**
 * Draw Chrysler / Radio City stepped architectural concentric arches.
 */
export function drawSteppedArch(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  steps: number,
  strokeColor: string,
  fillColor: string,
  lineWidth = 1.4,
): void {
  const n = Math.max(1, Math.floor(steps));
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = n; i >= 1; i--) {
    const f = i / n;
    const arx = Math.max(2, rx * f);
    const ary = Math.max(2, ry * f);
    ctx.beginPath();
    ctx.ellipse(0, 0, arx, ary, 0, Math.PI, 0, false);
    if (fillColor && fillColor !== 'transparent') {
      ctx.fillStyle = fillColor;
      ctx.globalAlpha = 0.2 + (1 - f) * 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = i === n ? lineWidth * 1.4 : lineWidth * (0.65 + f * 0.45);
    ctx.stroke();

    // Subtle stepped vertical shoulder drop lines on outer arches
    if (i > 1) {
      ctx.lineWidth = Math.max(0.7, lineWidth * 0.65);
      ctx.beginPath();
      ctx.moveTo(-arx, 0);
      ctx.lineTo(-arx, ry * 0.14);
      ctx.moveTo(arx, 0);
      ctx.lineTo(arx, ry * 0.14);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draw terraced geometric Art Deco skyscrapers with pinstripe mullions and audio-lit windows.
 */
export function drawZigguratSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  tiers: number,
  fillColor: string,
  strokeColor: string,
  windowColor: string,
  spectrum: Float32Array | null,
  pulse = 0,
): void {
  const n = Math.max(2, Math.floor(tiers));
  ctx.save();
  ctx.lineWidth = 1.25;

  for (let t = 0; t < n; t++) {
    const f = t / n;
    const tw = w * (1 - f * 0.58);
    const tierTop = baseY - h * ((t + 1) / n);
    const tierBot = baseY - h * (t / n) + 1;
    const th = Math.max(4, tierBot - tierTop);
    const tx = x + (w - tw) * 0.5;

    ctx.fillStyle = fillColor;
    ctx.fillRect(tx, tierTop, tw, th);

    ctx.strokeStyle = strokeColor;
    ctx.strokeRect(tx, tierTop, tw, th);

    // Top cornice highlight
    ctx.beginPath();
    ctx.moveTo(tx - 2, tierTop);
    ctx.lineTo(tx + tw + 2, tierTop);
    ctx.stroke();

    // Vertical pinstripe mullions & audio-lit slit windows
    const cols = Math.max(2, Math.floor(tw / 14));
    const cellW = tw / (cols + 1);
    const rows = Math.max(1, Math.floor(th / 16));
    for (let c = 1; c <= cols; c++) {
      const wx = tx + c * cellW;
      const specIdx = Math.min(127, Math.floor(((c + t * 5) / 16) * 100));
      const sp = spectrum ? spectrum[specIdx] : 0.35;

      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.moveTo(wx, tierTop + 4);
      ctx.lineTo(wx, tierBot - 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      for (let r = 0; r < rows; r++) {
        const wy = tierTop + 6 + r * 14;
        if (wy + 8 > tierBot) break;
        const hash = Math.abs(Math.sin(c * 12.9 + r * 78.2 + t * 31.4));
        const lit = sp + pulse * 0.35 > hash * 0.92;
        if (lit) {
          ctx.fillStyle = windowColor;
          ctx.globalAlpha = 0.35 + sp * 0.65;
          ctx.fillRect(wx - 2.2, wy, 4.4, 8);
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  // Spire needle
  const cx = x + w * 0.5;
  const topY = baseY - h;
  const spireH = h * (0.22 + pulse * 0.08);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx, topY - spireH);
  ctx.stroke();

  ctx.fillStyle = windowColor;
  ctx.beginPath();
  ctx.arc(cx, topY - spireH, 2.5 + pulse * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a tapered needle-and-diamond Art Deco compass starburst medallion.
 */
export function drawStarburstMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  points: number,
  rot: number,
  primary: string,
  accent: string,
  lineWeight = 1.2,
): void {
  const n = Math.max(4, Math.floor(points));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Double concentric hairline rings
  ctx.strokeStyle = primary;
  ctx.lineWidth = lineWeight;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = Math.max(0.7, lineWeight * 0.65);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
  ctx.stroke();

  // Alternating long needle rays and shorter faceted triangles
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const isMajor = i % 2 === 0;
    const tipR = isMajor ? r : r * 0.56;
    const baseW = isMajor ? r * 0.11 : r * 0.075;

    ctx.save();
    ctx.rotate(a);
    // Bright half facet
    ctx.fillStyle = isMajor ? accent : primary;
    ctx.beginPath();
    ctx.moveTo(tipR, 0);
    ctx.lineTo(0, -baseW);
    ctx.lineTo(r * 0.12, 0);
    ctx.closePath();
    ctx.fill();

    // Shaded half facet
    ctx.fillStyle = isMajor ? primary : accent;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(tipR, 0);
    ctx.lineTo(0, baseW);
    ctx.lineTo(r * 0.12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // Central diamond hub
  const hub = r * 0.16;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, -hub);
  ctx.lineTo(hub, 0);
  ctx.lineTo(0, hub);
  ctx.lineTo(-hub, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw modular repeating clean-line Art Deco patterns across a viewport.
 */
export function drawDecoLattice(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spacing: number,
  motif: DecoMotifStyle,
  strokeColor: string,
  accentColor: string,
  phase = 0,
  lineWeight = 1.0,
  pulse = 0,
): void {
  if (motif === 'none') return;
  const sp = Math.max(36, spacing);

  ctx.save();
  ctx.lineWidth = lineWeight;

  if (motif === 'sunburst-rays') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(w, h) * 0.64;
    const rays = Math.max(12, Math.round(720 / sp) * 2);
    const rot = phase * 0.06;
    for (let i = 0; i < rays; i++) {
      const a = rot + (i / rays) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? strokeColor : accentColor;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (maxR * (0.14 - pulse * 0.03)), cy + Math.sin(a) * (maxR * (0.14 - pulse * 0.03)));
      ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
      ctx.stroke();
    }
    // Two whisper-thin concentric guide circles
    ctx.strokeStyle = accentColor;
    for (const f of [0.22, 0.44]) {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(w, h) * f * (1 + pulse * 0.04), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (motif === 'fan-scales') {
    const r = sp * 0.62;
    const cols = Math.ceil(w / (r * 1.6)) + 2;
    const rows = Math.ceil(h / (r * 0.85)) + 2;
    const drift = ((phase * 14) % (r * 0.85));
    for (let row = -1; row < rows; row++) {
      const ox = (row % 2 === 0 ? 0 : r * 0.8);
      const cy = row * r * 0.85 + drift;
      for (let col = -1; col < cols; col++) {
        const cx = col * r * 1.6 + ox;
        for (let ring = 1; ring <= 3; ring++) {
          ctx.strokeStyle = ring === 3 ? accentColor : strokeColor;
          ctx.beginPath();
          ctx.arc(cx, cy, (r * ring) / 3, Math.PI, 0);
          ctx.stroke();
        }
        // Fine fan spokes
        ctx.strokeStyle = strokeColor;
        for (let s = 1; s <= 3; s++) {
          const a = Math.PI + (s / 4) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          ctx.stroke();
        }
      }
    }
  } else if (motif === 'chevron-weave') {
    const stepX = sp * 0.9;
    const stepY = sp * 0.65;
    const driftY = (phase * 18) % stepY;
    const cols = Math.ceil(w / stepX) + 2;
    const rows = Math.ceil(h / stepY) + 3;
    for (let row = -2; row < rows; row++) {
      const by = row * stepY + driftY;
      ctx.strokeStyle = row % 2 === 0 ? strokeColor : accentColor;
      ctx.beginPath();
      for (let col = -1; col <= cols; col++) {
        const bx = col * stepX;
        const yOff = (col % 2 === 0 ? -1 : 1) * (stepY * (0.28 + pulse * 0.08));
        if (col === -1) ctx.moveTo(bx, by + yOff);
        else ctx.lineTo(bx, by + yOff);
      }
      ctx.stroke();
    }
  } else if (motif === 'diamond-lattice') {
    const diag = sp * 1.05;
    const drift = (phase * 12) % diag;
    const span = w + h + diag * 2;
    ctx.strokeStyle = strokeColor;
    ctx.beginPath();
    for (let d = -h - diag; d < span; d += diag) {
      ctx.moveTo(d + drift, 0);
      ctx.lineTo(d + drift - h, h);
      ctx.moveTo(d - drift, 0);
      ctx.lineTo(d - drift + h, h);
    }
    ctx.stroke();

    // Accent pips at alternating intersections
    ctx.fillStyle = accentColor;
    const pipR = 2.6 + pulse * 1.6;
    for (let gx = -diag; gx < w + diag; gx += diag * 2) {
      for (let gy = -diag; gy < h + diag; gy += diag * 2) {
        const px = gx + (drift % diag);
        const py = gy;
        ctx.beginPath();
        ctx.moveTo(px, py - pipR);
        ctx.lineTo(px + pipR, py);
        ctx.lineTo(px, py + pipR);
        ctx.lineTo(px - pipR, py);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (motif === 'compass-halo') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const minD = Math.min(w, h);
    const outerR = minD * 0.44 * (1 + pulse * 0.03);
    const innerR = minD * 0.34;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(phase * 0.08);
    ctx.strokeStyle = strokeColor;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();

    // Compass tick marks
    const ticks = 48;
    for (let i = 0; i < ticks; i++) {
      const a = (i / ticks) * Math.PI * 2;
      const isMajor = i % 6 === 0;
      const r0 = isMajor ? innerR * 0.9 : outerR * 0.94;
      const r1 = isMajor ? outerR * 1.08 : outerR * 1.02;
      ctx.strokeStyle = isMajor ? accentColor : strokeColor;
      ctx.lineWidth = isMajor ? lineWeight * 1.4 : lineWeight * 0.8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }

    // Inscribed octagon
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWeight * 0.85;
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * outerR;
      const y = Math.sin(a) * outerR;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
