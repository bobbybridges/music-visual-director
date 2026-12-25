import type { AudioFeatures, PaletteColors, SurfaceFinish } from '../types';

/**
 * Global surface finish post-overlay applied crisply over any 2D, GLSL, or Three.js scene.
 */
export function renderSurfaceFinishOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  finish: SurfaceFinish | undefined,
  palette: PaletteColors,
  sceneTime: number,
  audio: AudioFeatures,
): void {
  if (!finish || finish === 'studio') return;

  ctx.save();
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';

  if (finish === 'archival-crisp') {
    // Minimal museum mat hairline border (zero blur)
    const m = 10;
    ctx.strokeStyle = palette.css(palette.accent, 0.28);
    ctx.lineWidth = 1.0;
    ctx.strokeRect(m, m, width - m * 2, height - m * 2);
  } else if (finish === 'plotter-paper') {
    // Subtle warm vellum paper wash + crisp registration crop marks
    ctx.fillStyle = 'rgba(244, 236, 218, 0.08)';
    ctx.fillRect(0, 0, width, height);

    const m = 22;
    const len = 18;
    ctx.strokeStyle = 'rgba(244, 236, 218, 0.48)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    // 4 corner registration crosshairs
    ctx.moveTo(m - 8, m); ctx.lineTo(m + len, m);
    ctx.moveTo(m, m - 8); ctx.lineTo(m, m + len);
    ctx.moveTo(width - m + 8, m); ctx.lineTo(width - m - len, m);
    ctx.moveTo(width - m, m - 8); ctx.lineTo(width - m, m + len);
    ctx.moveTo(m - 8, height - m); ctx.lineTo(m + len, height - m);
    ctx.moveTo(m, height - m + 8); ctx.lineTo(m, height - m - len);
    ctx.moveTo(width - m + 8, height - m); ctx.lineTo(width - m - len, height - m);
    ctx.moveTo(width - m, height - m + 8); ctx.lineTo(width - m, height - m - len);
    ctx.stroke();

    // Scale tick ruler along bottom margin
    ctx.strokeStyle = 'rgba(244, 236, 218, 0.28)';
    const ticks = 40;
    for (let i = 0; i <= ticks; i++) {
      const tx = m + (i / ticks) * (width - m * 2);
      const th = i % 5 === 0 ? 7 : 3.5;
      ctx.beginPath();
      ctx.moveTo(tx, height - m);
      ctx.lineTo(tx, height - m + th);
      ctx.stroke();
    }
  } else if (finish === 'film-celluloid') {
    // Authentic 35mm Norman McLaren direct-on-film strip framing & sprocket holes
    const stripW = Math.max(26, Math.min(46, width * 0.032));
    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, stripW, height);
    ctx.fillRect(width - stripW, 0, stripW, height);

    // Subtle film border rules
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(stripW, 0); ctx.lineTo(stripW, height);
    ctx.moveTo(width - stripW, 0); ctx.lineTo(width - stripW, height);
    ctx.stroke();

    // Scrolling sprocket perforations
    const holeH = 16;
    const holeW = stripW * 0.52;
    const pitch = 38;
    const scroll = (sceneTime * 220) % pitch;
    ctx.fillStyle = '#e7e0d2';
    for (let y = -pitch + scroll; y < height + pitch; y += pitch) {
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.roundRect((stripW - holeW) * 0.5, y, holeW, holeH, 3);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(width - stripW + (stripW - holeW) * 0.5, y, holeW, holeH, 3);
      ctx.fill();
    }

    // Subtle optical soundtrack pulse line along inner left edge
    ctx.globalAlpha = 0.48;
    ctx.fillStyle = '#fef3c7';
    const soundX = stripW + 3;
    const wfLen = audio.waveform.length;
    for (let y = 0; y < height; y += 6) {
      const idx = Math.floor((y / height) * wfLen) % wfLen;
      const amp = Math.abs(audio.waveform[idx] ?? 0);
      ctx.fillRect(soundX, y, 1.5 + amp * 12, 4);
    }

    // Occasional crisp vertical emulsion scratch
    const scratchSeed = Math.floor(sceneTime * 12);
    if (scratchSeed % 3 === 0) {
      const sx = stripW + (((scratchSeed * 197) % 100) / 100) * (width - stripW * 2);
      ctx.globalAlpha = 0.14;
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + ((scratchSeed % 5) - 2) * 3, height);
      ctx.stroke();
    }

    // Tiny dust flecks at 12fps cadence
    ctx.globalAlpha = 0.25;
    for (let f = 0; f < 5; f++) {
      const fx = stripW + (((scratchSeed * 73 + f * 31) % 97) / 97) * (width - stripW * 2);
      const fy = (((scratchSeed * 41 + f * 59) % 89) / 89) * height;
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(fx, fy, 1.8, 1.8);
    }
  } else if (finish === 'winter-snowfall') {
    const wind = audio.cues.orientationAngle * 28;
    const fallMul = 0.7 + audio.energy * 0.55;

    // 8 soft warm golden bokeh orbs gently breathing near the perimeter
    ctx.save();
    for (let b = 0; b < 8; b++) {
      const edgeAngle = (b / 8) * Math.PI * 2 + 0.35 + Math.sin(sceneTime * 0.18 + b) * 0.08;
      const bx = width * 0.5 + Math.cos(edgeAngle) * width * 0.44;
      const by = height * 0.5 + Math.sin(edgeAngle) * height * 0.41;
      const br = 36 + (b % 3) * 18 + audio.mid * 18;
      const grad = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      const a = 0.09 + 0.05 * Math.sin(sceneTime * 0.9 + b * 1.7) + audio.treble * 0.04;
      grad.addColorStop(0, `rgba(254, 243, 199, ${a.toFixed(3)})`);
      grad.addColorStop(0.6, `rgba(253, 230, 138, ${(a * 0.35).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(253, 230, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle frosty-ice Art Deco corner filigree stars
    const drawCornerFrost = (cx: number, cy: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      const alpha = 0.22 + audio.treble * 0.14;
      ctx.strokeStyle = `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(14, 14); ctx.lineTo(86, 14);
      ctx.moveTo(14, 14); ctx.lineTo(14, 86);
      ctx.moveTo(14, 14); ctx.lineTo(54, 54);
      // Small side frost barbs
      ctx.moveTo(36, 14); ctx.lineTo(44, 24);
      ctx.moveTo(58, 14); ctx.lineTo(68, 28);
      ctx.moveTo(14, 36); ctx.lineTo(24, 44);
      ctx.moveTo(14, 58); ctx.lineTo(28, 68);
      ctx.moveTo(38, 38); ctx.lineTo(50, 34);
      ctx.moveTo(38, 38); ctx.lineTo(34, 50);
      ctx.stroke();
      // Tiny corner 6-point crystal star
      drawSnowCrystal(ctx, 26, 26, 8 + audio.treble * 2, sceneTime * 0.15, alpha * 1.15);
      ctx.restore();
    };
    drawCornerFrost(0, 0, 1, 1);
    drawCornerFrost(width, 0, -1, 1);
    drawCornerFrost(0, height, 1, -1);
    drawCornerFrost(width, height, -1, -1);

    // 3-layer deterministic parallax snowfall (65 flakes total)
    drawParallaxSnow(ctx, width, height, sceneTime, wind, fallMul, 65, true);
  } else if (finish === 'holiday-garland') {
    // Festive evergreen corner pine boughs + crimson holly berries & gold ribbons
    const drawCornerBough = (cx: number, cy: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);

      // Sweeping dark evergreen pine spray along top & side
      const fanAngles = [0.06, 0.22, 0.38, 0.56, 0.78, 1.02, 1.24, 1.44];
      for (let i = 0; i < fanAngles.length; i++) {
        const ang = fanAngles[i];
        const len = 72 + (i % 2) * 34 + (i === 2 || i === 5 ? 26 : 0);
        const bx = Math.cos(ang) * len;
        const by = Math.sin(ang) * len;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(6, 78, 59, 0.78)' : 'rgba(16, 120, 82, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(bx, by);
        ctx.stroke();

        // Crisp pine needle barbs
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(52, 211, 153, 0.32)' : 'rgba(16, 185, 129, 0.44)';
        for (let s = 0.22; s <= 0.95; s += 0.14) {
          const px = bx * s;
          const py = by * s;
          const nLen = (1 - s * 0.4) * 16;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(ang + 0.65) * nLen, py + Math.sin(ang + 0.65) * nLen);
          ctx.moveTo(px, py);
          ctx.lineTo(px + Math.cos(ang - 0.65) * nLen, py + Math.sin(ang - 0.65) * nLen);
          ctx.stroke();
        }
      }

      // Gold Art Deco ribbon arcs tucked inside bough
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(18, 8);
      ctx.quadraticCurveTo(42, 34, 8, 58);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(52, 6);
      ctx.quadraticCurveTo(48, 38, 12, 84);
      ctx.stroke();

      // Clusters of 3 glossy crimson holly berries
      const berryClusters = [
        [24, 24],
        [62, 18],
        [19, 64],
      ];
      for (const [hx, hy] of berryClusters) {
        const offsets = [[-4.5, -3], [4.5, -2], [0, 4.5]];
        for (const [ox, oy] of offsets) {
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.arc(hx + ox, hy + oy, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 228, 230, 0.72)';
          ctx.beginPath();
          ctx.arc(hx + ox - 1.3, hy + oy - 1.3, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };
    drawCornerBough(0, 0, 1, 1);
    drawCornerBough(width, 0, -1, 1);

    // Two catenary strands of 18 warm fairy-light bulbs breathing smoothly with audio.spectrum
    const bulbPalette = ['#fbbf24', '#ef4444', '#10b981', '#fef3c7'];
    const strands: Array<{ x0: number; y0: number; x1: number; y1: number; sag: number; count: number; binBase: number }> = [
      { x0: 0, y0: 26, x1: width * 0.52, y1: 18, sag: 46, count: 9, binBase: 4 },
      { x0: width * 0.48, y0: 18, x1: width, y1: 26, sag: 46, count: 9, binBase: 28 },
    ];
    for (const st of strands) {
      // Dark cord
      ctx.strokeStyle = 'rgba(20, 32, 24, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(st.x0, st.y0);
      ctx.quadraticCurveTo((st.x0 + st.x1) * 0.5, st.y0 + st.sag * 1.4, st.x1, st.y1);
      ctx.stroke();

      for (let i = 1; i <= st.count; i++) {
        const u = i / (st.count + 1);
        const cx = (st.x0 + st.x1) * 0.5;
        const cy = st.y0 + st.sag * 1.4;
        const bx = (1 - u) * (1 - u) * st.x0 + 2 * (1 - u) * u * cx + u * u * st.x1;
        const by = (1 - u) * (1 - u) * st.y0 + 2 * (1 - u) * u * cy + u * u * st.y1;
        const bin = (st.binBase + i * 3) % audio.spectrum.length;
        const amp = audio.spectrum[bin] ?? 0;
        const col = bulbPalette[(i + st.binBase) % bulbPalette.length];
        const glowR = 13 + amp * 15;
        const glowA = 0.22 + amp * 0.28 + 0.05 * Math.sin(sceneTime * 1.6 + i);

        // Soft warm radial halo (zero harsh strobing)
        const grad = ctx.createRadialGradient(bx, by + 5, 1, bx, by + 5, glowR);
        grad.addColorStop(0, hexAlpha(col, Math.min(0.65, glowA * 1.4)));
        grad.addColorStop(0.5, hexAlpha(col, glowA * 0.55));
        grad.addColorStop(1, hexAlpha(col, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by + 5, glowR, 0, Math.PI * 2);
        ctx.fill();

        // Socket cap + glass bulb
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx - 2.2, by - 1, 4.4, 3.6);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.72 + amp * 0.28;
        ctx.beginPath();
        ctx.ellipse(bx, by + 5.8, 3.6, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(bx - 1.1, by + 4.2, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // Light layer of 32 gentle drifting snowflakes
    const wind = audio.cues.orientationAngle * 22;
    const fallMul = 0.65 + audio.energy * 0.45;
    drawParallaxSnow(ctx, width, height, sceneTime, wind, fallMul, 32, false);
  }

  ctx.restore();
}

function hexAlpha(hex: string, alpha: number): string {
  const c = hex.replace('#', '');
  const n = parseInt(c, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function drawSnowCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = `rgba(241, 245, 249, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
  ctx.lineWidth = Math.max(0.8, r * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.moveTo(0, 0);
    ctx.lineTo(ca * r, sa * r);
    const br = r * 0.56;
    const bLen = r * 0.34;
    ctx.moveTo(ca * br, sa * br);
    ctx.lineTo(ca * br + Math.cos(a + 0.6) * bLen, sa * br + Math.sin(a + 0.6) * bLen);
    ctx.moveTo(ca * br, sa * br);
    ctx.lineTo(ca * br + Math.cos(a - 0.6) * bLen, sa * br + Math.sin(a - 0.6) * bLen);
  }
  ctx.stroke();
  ctx.restore();
}

function drawParallaxSnow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sceneTime: number,
  wind: number,
  fallMul: number,
  count: number,
  includeStars: boolean,
): void {
  const pad = 24;
  const spanW = width + pad * 2;
  const spanH = height + pad * 2;
  for (let i = 0; i < count; i++) {
    // Deterministic pseudo-random seeds per flake
    const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const s3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const rx = s1 - Math.floor(s1);
    const ry = s2 - Math.floor(s2);
    const rz = s3 - Math.floor(s3);

    const layer = i % 3; // 0: far micro-dust, 1: mid bokeh, 2: near crisp crystal
    const speedY = (layer === 0 ? 18 : layer === 1 ? 34 : 52) * fallMul;
    const swayAmp = layer === 0 ? 10 : layer === 1 ? 18 : 26;
    const swayFreq = 0.6 + rz * 0.7;

    const rawY = (ry * spanH + sceneTime * speedY) % spanH;
    const rawX = (rx * spanW + sceneTime * wind * (0.4 + layer * 0.35) + Math.sin(sceneTime * swayFreq + i * 1.9) * swayAmp) % spanW;
    const x = (rawX < 0 ? rawX + spanW : rawX) - pad;
    const y = (rawY < 0 ? rawY + spanH : rawY) - pad;

    if (layer === 0) {
      ctx.fillStyle = `rgba(226, 232, 240, ${(0.25 + rz * 0.2).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.1 + rz * 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (layer === 1) {
      ctx.fillStyle = `rgba(241, 245, 249, ${(0.35 + rz * 0.25).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.0 + rz * 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (includeStars && i % 6 === 2) {
      drawSnowCrystal(ctx, x, y, 5.2 + rz * 4.2, sceneTime * (0.35 + rz * 0.4) * (i % 2 === 0 ? 1 : -1), 0.58 + rz * 0.22);
    } else {
      const r = 2.6 + rz * 2.2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.7);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.78)');
      g.addColorStop(0.55, 'rgba(224, 242, 254, 0.32)');
      g.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
