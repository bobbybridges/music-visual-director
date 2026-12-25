import type { AudioFeatures, PaletteColors, SceneParams } from '../types';
import {
  drawDecoBorder,
  drawDecoLattice,
  drawPinstripeRule,
  drawStarburstMedallion,
  drawSteppedArch,
} from '../scenes/artDecoKit';

/**
 * Composable modular Art Deco stage frame & geometric linework motif layer.
 * Can be layered cleanly over any 2D, GLSL, or Three.js scene via params.decoFrame & params.decoMotif.
 */
export function renderArtDecoStageLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  audio: AudioFeatures,
  params: SceneParams,
  palette: PaletteColors,
  sceneTime: number,
): void {
  const frame = params.decoFrame ?? 'none';
  const motif = params.decoMotif ?? 'none';
  if (frame === 'none' && motif === 'none') return;

  const accentAmt = Math.max(0, Math.min(1, params.decoAccent ?? 0.6));
  if (accentAmt <= 0.01) return;

  const lw = Math.max(0.5, Math.min(3.0, params.decoLineWeight ?? 1.25));
  const pulse = Math.min(1, audio.beatPulse * 0.7 + audio.cues.bassPulse * 0.35);
  const phase = sceneTime * audio.cues.orientationSign * (0.4 + params.speed * 0.25);

  ctx.save();
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';

  // 1. Optional repeating geometric linework motif
  if (motif !== 'none') {
    const motifStroke = palette.css(palette.primary, accentAmt * 0.28);
    const motifAccent = palette.css(palette.accent, accentAmt * 0.42);
    const spacing = Math.max(46, Math.min(width, height) * 0.14);
    drawDecoLattice(ctx, width, height, spacing, motif, motifStroke, motifAccent, phase, lw * 0.9, pulse);
  }

  // 2. Optional architectural stage frame
  if (frame !== 'none') {
    const primary = palette.css(palette.primary, Math.min(1, accentAmt * 0.78));
    const accent = palette.css(palette.accent, Math.min(1, accentAmt * 0.92));

    if (frame === 'proscenium') {
      const m = Math.max(16, Math.min(width, height) * 0.042);
      drawDecoBorder(ctx, width, height, primary, accent, lw, Math.min(width, height) * 0.055, pulse);
      // Top header arch keystone crest
      drawStarburstMedallion(ctx, width * 0.5, m + 4, 16 + pulse * 5, 8, phase * 0.35, primary, accent, lw * 0.9);
      // Flanking side pinstripe pillars
      drawPinstripeRule(ctx, m + 16, height * 0.18, m + 16, height * 0.82, primary, accent, 5, lw * 0.85);
      drawPinstripeRule(ctx, width - m - 16, height * 0.18, width - m - 16, height * 0.82, primary, accent, 5, lw * 0.85);
    } else if (frame === 'chrysler-arch') {
      const rx = width * 0.48;
      const ry = height * 0.44;
      drawSteppedArch(ctx, width * 0.5, height * 0.54, rx, ry, 5, accent, 'transparent', lw * 1.15);
      // Fluted crown ribs pointing inward from top center arch
      const ribs = 11;
      for (let i = 0; i < ribs; i++) {
        const a = Math.PI + (i / (ribs - 1)) * Math.PI;
        const x0 = width * 0.5 + Math.cos(a) * rx;
        const y0 = height * 0.54 + Math.sin(a) * ry;
        const x1 = width * 0.5 + Math.cos(a) * rx * 0.82;
        const y1 = height * 0.54 + Math.sin(a) * ry * 0.82;
        ctx.strokeStyle = i % 2 === 0 ? accent : primary;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      // Base horizon double pinstripe
      drawPinstripeRule(ctx, width * 0.06, height * 0.92, width * 0.94, height * 0.92, primary, accent, 5, lw);
    } else if (frame === 'ziggurat-corner') {
      const tierCount = 4;
      const baseSpan = Math.min(width, height) * 0.16;
      const step = baseSpan / tierCount;
      const m = 12;
      const corners: Array<[number, number, number, number]> = [
        [m, m, 1, 1],
        [width - m, m, -1, 1],
        [width - m, height - m, -1, -1],
        [m, height - m, 1, -1],
      ];
      for (const [cx, cy, sx, sy] of corners) {
        for (let t = 0; t < tierCount; t++) {
          const inset = t * 7;
          const len = baseSpan - t * step * 0.72;
          const thick = step * 0.42;
          ctx.strokeStyle = t % 2 === 0 ? accent : primary;
          ctx.lineWidth = lw * (1.2 - t * 0.14);
          ctx.beginPath();
          ctx.moveTo(cx + sx * inset, cy + sy * (len + inset * 0.2));
          ctx.lineTo(cx + sx * inset, cy + sy * inset);
          ctx.lineTo(cx + sx * (len + inset * 0.2), cy + sy * inset);
          ctx.stroke();

          ctx.strokeStyle = primary;
          ctx.lineWidth = Math.max(0.7, lw * 0.7);
          ctx.strokeRect(
            sx > 0 ? cx + inset : cx - inset - thick * 0.85,
            sy > 0 ? cy + inset : cy - inset - thick * 0.85,
            thick * 0.85,
            thick * 0.85,
          );
        }
      }
      // Subtle top and bottom connecting rules
      drawPinstripeRule(ctx, width * 0.22, m + 4, width * 0.78, m + 4, primary, accent, 4, lw * 0.8);
      drawPinstripeRule(ctx, width * 0.22, height - m - 4, width * 0.78, height - m - 4, primary, accent, 4, lw * 0.8);
    } else if (frame === 'marquee-double') {
      const m = 18;
      const gap = 10;
      ctx.strokeStyle = primary;
      ctx.lineWidth = lw * 1.4;
      ctx.strokeRect(m, m, width - m * 2, height - m * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = lw * 0.9;
      ctx.strokeRect(m + gap, m + gap, width - (m + gap) * 2, height - (m + gap) * 2);

      // Animated chasing marquee diamond pips around the perimeter
      const pipCountH = Math.max(10, Math.floor((width - m * 2) / 68));
      const pipR = 3.2 + pulse * 1.8;
      for (let i = 0; i <= pipCountH; i++) {
        const px = m + (i / pipCountH) * (width - m * 2);
        const lit = (i + Math.floor(audio.cues.beatCount + sceneTime * 2)) % 3 === 0;
        ctx.fillStyle = lit ? accent : primary;
        for (const py of [m + gap * 0.5, height - m - gap * 0.5]) {
          ctx.beginPath();
          ctx.moveTo(px, py - pipR);
          ctx.lineTo(px + pipR * 0.75, py);
          ctx.lineTo(px, py + pipR);
          ctx.lineTo(px - pipR * 0.75, py);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (frame === 'diamond-keyline') {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const rx = width * 0.46;
      const ry = height * 0.45;
      const breathe = 1 + pulse * 0.02;

      // Giant hairline diamond keyline inscribed across stage
      ctx.strokeStyle = accent;
      ctx.lineWidth = lw * 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry * breathe);
      ctx.lineTo(cx + rx * breathe, cy);
      ctx.lineTo(cx, cy + ry * breathe);
      ctx.lineTo(cx - rx * breathe, cy);
      ctx.closePath();
      ctx.stroke();

      // Secondary offset diamond echo
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(0.75, lw * 0.75);
      ctx.beginPath();
      ctx.moveTo(cx, cy - ry * 0.94);
      ctx.lineTo(cx + rx * 0.94, cy);
      ctx.lineTo(cx, cy + ry * 0.94);
      ctx.lineTo(cx - rx * 0.94, cy);
      ctx.closePath();
      ctx.stroke();

      // Crisp corner framing diagonals
      const k = Math.min(width, height) * 0.14;
      ctx.strokeStyle = primary;
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(18, k); ctx.lineTo(k, 18);
      ctx.moveTo(width - 18, k); ctx.lineTo(width - k, 18);
      ctx.moveTo(18, height - k); ctx.lineTo(k, height - 18);
      ctx.moveTo(width - 18, height - k); ctx.lineTo(width - k, height - 18);
      ctx.stroke();
    }
  }

  ctx.restore();
}
