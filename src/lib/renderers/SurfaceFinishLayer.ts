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
  }

  ctx.restore();
}
