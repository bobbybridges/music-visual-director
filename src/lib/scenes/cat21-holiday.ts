import type { SceneDefinition } from '../types';

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function drawSixPointCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, r * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.moveTo(0, 0);
    ctx.lineTo(ca * r, sa * r);
    const br = r * 0.55;
    const bl = r * 0.32;
    ctx.moveTo(ca * br, sa * br);
    ctx.lineTo(ca * br + Math.cos(a + 0.58) * bl, sa * br + Math.sin(a + 0.58) * bl);
    ctx.moveTo(ca * br, sa * br);
    ctx.lineTo(ca * br + Math.cos(a - 0.58) * bl, sa * br + Math.sin(a - 0.58) * bl);
  }
  ctx.stroke();
  ctx.restore();
}

export const CAT21_HOLIDAY: SceneDefinition[] = [
  // 1. Dendritic Snowflake Crystal
  {
    meta: {
      id: 'holiday-snowflake-crystal',
      name: 'Dendritic Snowflake Crystal',
      category: 'holiday',
      engine: 'canvas2d',
      description: 'High-precision hexagonal ice crystal unfurling recursively with musical harmony, framed by concentric winter halos, a live waveform frost aura, and orbiting micro-crystals.',
      tags: ['holiday', 'christmas', 'winter', 'snowflake', 'crystal', 'geometry', 'flat-math'],
      energyRange: [0.02, 0.92],
      bestFor: ['piano intro', 'sleigh bells', 'delicate winter ballad', 'final resolve'],
      defaultParams: { palette: 'winter-frost', bloom: 0.35, speed: 0.9, surfaceFinish: 'winter-snowfall' },
      customParams: [
        { type: 'range', key: 'branches', label: 'Branch Depth', min: 2, max: 5, step: 1, default: 4 },
        {
          type: 'select',
          key: 'symmetryFold',
          label: 'Symmetry Fold',
          default: '6',
          options: [
            { value: '6', label: '6-Fold' },
            { value: '8', label: '8-Fold' },
            { value: '12', label: '12-Fold' },
          ],
        },
        { type: 'range', key: 'frostDrift', label: 'Frost Drift', min: 0, max: 1, step: 0.05, default: 0.65 },
        {
          type: 'select',
          key: 'crystalStyle',
          label: 'Crystal Form',
          default: 'dendritic',
          options: [
            { value: 'dendritic', label: 'Dendritic' },
            { value: 'stellar', label: 'Stellar' },
            { value: 'fern', label: 'Fern' },
          ],
        },
      ],
    },
    create2D: () => {
      let smoothMid = 0.25;
      let smoothBass = 0.25;
      let smoothTreble = 0.2;
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime: time, custom }) {
          smoothMid += (audio.mid - smoothMid) * 0.09;
          smoothBass += (audio.bass - smoothBass) * 0.08;
          smoothTreble += (audio.treble - smoothTreble) * 0.12;

          const branches = Math.max(2, Math.min(5, Math.round(Number(custom.branches ?? 4))));
          const fold = parseInt(String(custom.symmetryFold ?? '6'), 10) || 6;
          const frostDrift = Number(custom.frostDrift ?? 0.65);
          const style = String(custom.crystalStyle ?? 'dendritic');

          // Deep twilight frost sky
          const bgGrad = ctx.createRadialGradient(
            width * 0.5, height * 0.48, 20,
            width * 0.5, height * 0.5, Math.hypot(width, height) * 0.58,
          );
          bgGrad.addColorStop(0, palette.css(palette.primary, 0.22));
          bgGrad.addColorStop(0.42, palette.css(palette.bg, 0.96));
          bgGrad.addColorStop(1, '#02050d');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const baseR = Math.min(width, height) * 0.34 * params.scale * (0.94 + smoothBass * 0.1);

          // Concentric delicate ice-halo rings
          ctx.save();
          ctx.translate(cx, cy);
          for (let rIdx = 0; rIdx < 4; rIdx++) {
            const rr = baseR * (0.48 + rIdx * 0.28 + Math.sin(time * 0.4 + rIdx) * 0.02);
            ctx.strokeStyle = palette.css(rIdx % 2 === 0 ? palette.secondary : palette.primary, 0.12 + smoothTreble * 0.08);
            ctx.lineWidth = rIdx === 1 ? 1.4 : 0.85;
            if (rIdx === 2) ctx.setLineDash([6, 10]);
            else ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(0, 0, rr, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.setLineDash([]);

          // Live circular audio.waveform frost aura
          const wfLen = audio.waveform.length;
          ctx.strokeStyle = palette.css(palette.accent, 0.28 + smoothTreble * 0.22);
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          for (let i = 0; i <= 128; i++) {
            const a = (i / 128) * Math.PI * 2 - time * 0.08;
            const s = audio.waveform[Math.floor((i / 128) * wfLen) % wfLen] ?? 0;
            const rr = baseR * (1.02 + s * 0.14 * params.reactivity);
            const px = Math.cos(a) * rr;
            const py = Math.sin(a) * rr;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();

          // Central faceted icy star glow
          const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, baseR * 0.72);
          coreGlow.addColorStop(0, palette.css(palette.accent, 0.26 + smoothBass * 0.12));
          coreGlow.addColorStop(0.5, palette.css(palette.primary, 0.12));
          coreGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = coreGlow;
          ctx.beginPath();
          ctx.arc(0, 0, baseR * 0.72, 0, Math.PI * 2);
          ctx.fill();

          // Recursive crystal arm builder
          const spreadAngle = style === 'stellar'
            ? 0.42 + smoothMid * 0.22
            : style === 'fern'
              ? 0.88 - smoothMid * 0.14
              : 0.62 + Math.sin(time * 0.45) * 0.05 + smoothMid * 0.16;
          const lengthFactor = 0.78 + params.complexity * 0.24 + smoothMid * 0.16;

          const drawBranch = (len: number, depth: number, thickness: number) => {
            if (depth <= 0 || len < 4) return;
            const isPrimary = depth >= branches - 1;
            ctx.strokeStyle = isPrimary
              ? palette.css(palette.accent, 0.9)
              : palette.css(depth % 2 === 0 ? palette.primary : palette.secondary, 0.62 + smoothTreble * 0.28);
            ctx.lineWidth = thickness;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -len);
            ctx.stroke();

            const subCount = style === 'fern' ? 4 : style === 'stellar' ? 2 : 3;
            for (let s = 1; s <= subCount; s++) {
              const frac = style === 'fern'
                ? 0.18 + (s / (subCount + 0.5)) * 0.76
                : 0.26 + (s / (subCount + 0.6)) * 0.64;
              const yOff = -len * frac;
              const specVal = audio.spectrum[Math.min(60, (branches - depth) * 10 + s * 4)] ?? 0;
              const subLen = len * (style === 'fern' ? 0.46 * (1 - frac * 0.42) : 0.44 * (1 - frac * 0.34)) * (0.85 + specVal * 0.38);

              for (const side of [-1, 1]) {
                ctx.save();
                ctx.translate(0, yOff);
                ctx.rotate(side * spreadAngle);
                drawBranch(subLen, depth - 1, Math.max(0.7, thickness * 0.62));
                ctx.restore();
              }
            }

            // Hexagonal tip plate on main spines
            if (isPrimary) {
              ctx.save();
              ctx.translate(0, -len);
              ctx.fillStyle = palette.css(palette.accent, 0.62 + smoothTreble * 0.28);
              ctx.beginPath();
              const tipR = Math.max(3, 5.5 + smoothTreble * 4.5);
              for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2;
                const px = Math.cos(a) * tipR;
                const py = Math.sin(a) * tipR;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
          };

          // Main crystal rotation
          const mainRot = time * 0.14 * (params.rotation >= 0 ? 1 : -1) * Math.max(0.25, Math.abs(params.rotation) * 1.4);
          ctx.save();
          ctx.rotate(mainRot);
          for (let i = 0; i < fold; i++) {
            ctx.save();
            ctx.rotate((i / fold) * Math.PI * 2);
            drawBranch(baseR * lengthFactor, branches, 2.8);
            ctx.restore();
          }

          // Inner luminous jewel hexagon
          ctx.fillStyle = palette.css(palette.bg, 0.55);
          ctx.strokeStyle = palette.css(palette.accent, 0.92);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          const hexR = baseR * (0.14 + smoothBass * 0.04);
          for (let i = 0; i < fold; i++) {
            const a = (i / fold) * Math.PI * 2;
            const px = Math.cos(a) * hexR;
            const py = Math.sin(a) * hexR;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // 6 counter-rotating satellite micro-crystals
          for (let s = 0; s < 6; s++) {
            const orbitA = (s / 6) * Math.PI * 2 - time * 0.11 + audio.cues.orientationAngle * 0.18;
            const orbitR = baseR * (1.22 + 0.08 * Math.sin(time * 0.7 + s));
            const sx = Math.cos(orbitA) * orbitR;
            const sy = Math.sin(orbitA) * orbitR;
            const sr = 14 + (s % 2) * 8 + smoothTreble * 7;
            drawSixPointCrystal(
              ctx,
              sx,
              sy,
              sr,
              time * 0.45 * (s % 2 === 0 ? 1 : -1),
              s % 2 === 0 ? palette.accent : palette.primary,
              0.42 + frostDrift * 0.34,
            );
          }

          ctx.restore();

          // Subtle background star-dust shimmer controlled by frostDrift
          if (frostDrift > 0.05) {
            const dustCount = Math.round(54 * frostDrift);
            for (let d = 0; d < dustCount; d++) {
              const px = hash01(d * 1.7 + 3) * width;
              const py = (hash01(d * 2.9 + 7) * height + time * (8 + hash01(d) * 14)) % height;
              const tw = 0.22 + 0.28 * Math.sin(time * (0.9 + hash01(d * 5) * 1.1) + d);
              ctx.fillStyle = palette.css(palette.accent, tw);
              ctx.beginPath();
              ctx.arc(px, py, 1.0 + hash01(d * 9) * 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        },
      };
    },
  },

  // 2. Gothic Cathedral Stained-Glass Rose Window
  {
    meta: {
      id: 'holiday-stained-glass-rose',
      name: 'Cathedral Rose Window',
      category: 'holiday',
      engine: 'canvas2d',
      description: 'Soaring Gothic Christmas rose window with ornate leadwork and jewel-toned petals illuminating like a pipe organ from bass core to treble outer lancets under sweeping sunbeams.',
      tags: ['holiday', 'christmas', 'cathedral', 'stained-glass', 'gothic', 'organ', 'geometry'],
      energyRange: [0.05, 1.0],
      bestFor: ['brass chorale', 'sacred ballad', 'gloria swell', 'cathedral climax'],
      defaultParams: { palette: 'gilded-noel', bloom: 0.4, speed: 0.85, surfaceFinish: 'winter-snowfall' },
      customParams: [
        { type: 'range', key: 'petals', label: 'Lancet Petals', min: 8, max: 24, step: 2, default: 16 },
        { type: 'range', key: 'leadWeight', label: 'Lead Weight', min: 0.5, max: 2.5, step: 0.1, default: 1.3 },
        { type: 'toggle', key: 'cathedralRays', label: 'Sunbeams', default: true },
        {
          type: 'select',
          key: 'glassMode',
          label: 'Glass Palette',
          default: 'nativity-gold',
          options: [
            { value: 'nativity-gold', label: 'Nativity Gold' },
            { value: 'winter-sapphire', label: 'Winter Sapphire' },
            { value: 'holly-ruby', label: 'Holly Ruby' },
          ],
        },
      ],
    },
    create2D: () => {
      let smoothBass = 0.25;
      let smoothMid = 0.25;
      let smoothTreble = 0.2;
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime: time, pointer, custom }) {
          smoothBass += (audio.bass - smoothBass) * 0.08;
          smoothMid += (audio.mid - smoothMid) * 0.1;
          smoothTreble += (audio.treble - smoothTreble) * 0.12;

          const petals = Math.max(8, Math.min(24, Math.round(Number(custom.petals ?? 16))));
          const leadWeight = Number(custom.leadWeight ?? 1.3);
          const cathedralRays = Boolean(custom.cathedralRays ?? true);
          const glassMode = String(custom.glassMode ?? 'nativity-gold');

          const jewels = glassMode === 'winter-sapphire'
            ? ['#0284c7', '#38bdf8', '#6366f1', '#e0f2fe', '#f59e0b']
            : glassMode === 'holly-ruby'
              ? ['#dc2626', '#991b1b', '#059669', '#fbbf24', '#fef3c7']
              : ['#b45309', '#dc2626', '#047857', '#1d4ed8', '#fde68a'];

          // Deep stone cathedral interior backdrop
          ctx.fillStyle = '#07060a';
          ctx.fillRect(0, 0, width, height);
          const stoneGrad = ctx.createRadialGradient(width * 0.5, height * 0.5, 40, width * 0.5, height * 0.5, Math.hypot(width, height) * 0.55);
          stoneGrad.addColorStop(0, palette.css(palette.primary, 0.18 + smoothBass * 0.08));
          stoneGrad.addColorStop(0.58, palette.css(palette.bg, 0.85));
          stoneGrad.addColorStop(1, '#030306');
          ctx.fillStyle = stoneGrad;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const maxR = Math.min(width, height) * 0.43 * params.scale;

          // Stone outer masonry arch frame
          ctx.save();
          ctx.translate(cx, cy);
          ctx.fillStyle = '#121015';
          ctx.beginPath();
          ctx.arc(0, 0, maxR * 1.12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = palette.css(palette.accent, 0.24);
          ctx.lineWidth = 3 * leadWeight;
          ctx.beginPath();
          ctx.arc(0, 0, maxR * 1.07, 0, Math.PI * 2);
          ctx.stroke();

          // Optional sweeping cathedral sunbeams behind glass rim
          const rayAngle = (pointer.x - 0.5) * 0.7 + audio.cues.orientationAngle * 0.25;
          if (cathedralRays) {
            ctx.save();
            ctx.rotate(rayAngle * 0.45);
            for (let b = 0; b < 6; b++) {
              const ba = (b / 6) * Math.PI * 2 + Math.sin(time * 0.16 + b) * 0.05;
              ctx.save();
              ctx.rotate(ba);
              const beamGrad = ctx.createLinearGradient(0, 0, maxR * 1.9, 0);
              beamGrad.addColorStop(0, palette.css(jewels[b % jewels.length], 0.11 + smoothMid * 0.09));
              beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = beamGrad;
              ctx.beginPath();
              ctx.moveTo(0, -18);
              ctx.lineTo(maxR * 1.9, -maxR * 0.26);
              ctx.lineTo(maxR * 1.9, maxR * 0.26);
              ctx.lineTo(0, 18);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          }

          const slowRot = time * 0.035 * Math.sign(params.rotation || 1);
          ctx.rotate(slowRot);

          // Outer dark glass backing disk
          ctx.fillStyle = '#09070e';
          ctx.beginPath();
          ctx.arc(0, 0, maxR, 0, Math.PI * 2);
          ctx.fill();

          const rCore = maxR * 0.22;
          const rInner = maxR * 0.50;
          const rOuter = maxR * 0.80;
          const rRim = maxR * 0.96;

          // Ring 3: Outer trefoil medallions (treble-reactive)
          for (let i = 0; i < petals; i++) {
            const a = (i / petals) * Math.PI * 2;
            const bin = (32 + (i * 2)) % 96;
            const amp = audio.spectrum[bin] ?? 0;
            const lum = 0.42 + amp * 0.48 + smoothTreble * 0.12;
            const col = jewels[(i + 2) % jewels.length];
            const mx = Math.cos(a) * ((rOuter + rRim) * 0.5);
            const my = Math.sin(a) * ((rOuter + rRim) * 0.5);
            const mr = (rRim - rOuter) * (0.48 + amp * 0.06);

            ctx.fillStyle = col;
            ctx.globalAlpha = Math.min(1, lum);
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.fill();

            // Inner glowing trefoil pearl
            ctx.fillStyle = '#fef3c7';
            ctx.globalAlpha = 0.28 + amp * 0.45;
            ctx.beginPath();
            ctx.arc(mx, my, mr * 0.36, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#0a080c';
            ctx.lineWidth = 2.6 * leadWeight;
            ctx.beginPath();
            ctx.arc(mx, my, mr, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Ring 2: Main Gothic Lancet Petals (spectrum pipe-organ map)
          const stepA = (Math.PI * 2) / petals;
          for (let i = 0; i < petals; i++) {
            const a0 = i * stepA;
            const aMid = a0 + stepA * 0.5;
            const a1 = a0 + stepA;
            const bin = 6 + ((i * 2) % 34);
            const amp = audio.spectrum[bin] ?? 0;
            const col = jewels[i % jewels.length];
            const fillAlpha = 0.38 + amp * 0.56 + smoothMid * 0.12;

            ctx.save();
            ctx.beginPath();
            ctx.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
            ctx.quadraticCurveTo(
              Math.cos(a0 + stepA * 0.15) * rOuter * 0.9,
              Math.sin(a0 + stepA * 0.15) * rOuter * 0.9,
              Math.cos(aMid) * rOuter,
              Math.sin(aMid) * rOuter,
            );
            ctx.quadraticCurveTo(
              Math.cos(a1 - stepA * 0.15) * rOuter * 0.9,
              Math.sin(a1 - stepA * 0.15) * rOuter * 0.9,
              Math.cos(a1) * rInner,
              Math.sin(a1) * rInner,
            );
            ctx.closePath();

            const pg = ctx.createRadialGradient(0, 0, rInner * 0.85, 0, 0, rOuter);
            pg.addColorStop(0, palette.css('#fef3c7', 0.25 + amp * 0.42));
            pg.addColorStop(0.55, col);
            pg.addColorStop(1, palette.css(col, Math.min(1, fillAlpha)));
            ctx.fillStyle = pg;
            ctx.globalAlpha = Math.min(1, fillAlpha);
            ctx.fill();

            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#09070b';
            ctx.lineWidth = 3.0 * leadWeight;
            ctx.stroke();

            // Delicate inner gilded lancet spine
            ctx.strokeStyle = palette.css('#fef3c7', 0.28 + amp * 0.38);
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(Math.cos(aMid) * (rInner * 1.06), Math.sin(aMid) * (rInner * 1.06));
            ctx.lineTo(Math.cos(aMid) * (rOuter * 0.92), Math.sin(aMid) * (rOuter * 0.92));
            ctx.stroke();
            ctx.restore();
          }

          // Ring 1: Inner Choir Quatrefoil Ring (lowMid/mid)
          for (let i = 0; i < petals; i++) {
            const a0 = i * stepA;
            const a1 = a0 + stepA;
            const col = jewels[(i + 1) % jewels.length];
            const amp = audio.spectrum[2 + (i % 16)] ?? 0;
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.42 + amp * 0.48;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a0) * rCore, Math.sin(a0) * rCore);
            ctx.arc(0, 0, rInner, a0, a1);
            ctx.lineTo(Math.cos(a1) * rCore, Math.sin(a1) * rCore);
            ctx.arc(0, 0, rCore, a1, a0, true);
            ctx.closePath();
            ctx.fill();

            ctx.globalAlpha = 1;
            ctx.strokeStyle = '#09070b';
            ctx.lineWidth = 2.6 * leadWeight;
            ctx.stroke();
          }

          // Structural concentric stone/lead mullions
          for (const rr of [rCore, rInner, rOuter, rRim, maxR]) {
            ctx.strokeStyle = '#0b090e';
            ctx.lineWidth = (rr === maxR ? 7 : 3.8) * leadWeight;
            ctx.beginPath();
            ctx.arc(0, 0, rr, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = palette.css('#fde68a', rr === rRim ? 0.24 : 0.14);
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(0, 0, rr - 2, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Central Star of Bethlehem Medallion (bass-breathing heart)
          const starGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, rCore);
          starGrad.addColorStop(0, '#fffbeb');
          starGrad.addColorStop(0.5, palette.css('#f59e0b', 0.8 + smoothBass * 0.2));
          starGrad.addColorStop(1, jewels[0]);
          ctx.fillStyle = starGrad;
          ctx.beginPath();
          ctx.arc(0, 0, rCore * (0.94 + smoothBass * 0.05), 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2 - slowRot * 1.4;
            const r = k % 2 === 0 ? rCore * (0.82 + smoothBass * 0.1) : rCore * 0.28;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#09070b';
          ctx.lineWidth = 2.0 * leadWeight;
          ctx.stroke();

          ctx.restore();
        },
      };
    },
  },

  // 3. Geometric Alpine Snowglobe Village
  {
    meta: {
      id: 'holiday-snowglobe-village',
      name: 'Alpine Snowglobe Village',
      category: 'holiday',
      engine: 'canvas2d',
      description: 'Wes Anderson geometric Christmas village nestled inside an ornate brass-pedestal glass snowglobe with music-lit cafe windows, a circling holiday express train, chimney smoke, and swirling snow.',
      tags: ['holiday', 'christmas', 'snowglobe', 'village', 'slice-of-life', 'train', 'cozy'],
      energyRange: [0.02, 0.92],
      bestFor: ['warm horn chorale', 'nostalgic waltz', 'holiday showcase', 'cozy finale'],
      defaultParams: { palette: 'holly-hearth', bloom: 0.3, speed: 1.0, surfaceFinish: 'studio' },
      interactionHint: 'Move pointer across the dome to swirl the snow.',
      customParams: [
        { type: 'range', key: 'snowSwirl', label: 'Snow Swirl', min: 0.1, max: 1.5, step: 0.05, default: 0.65 },
        { type: 'range', key: 'villageDensity', label: 'Chalets', min: 4, max: 10, step: 1, default: 7 },
        { type: 'range', key: 'trainSpeed', label: 'Train Speed', min: 0, max: 2, step: 0.1, default: 1.0 },
        { type: 'toggle', key: 'showPedestal', label: 'Brass Pedestal', default: true },
      ],
    },
    create2D: () => {
      interface Flake { x: number; y: number; vx: number; vy: number; r: number; a: number; }
      const flakes: Flake[] = [];
      for (let i = 0; i < 160; i++) {
        const ang = hash01(i * 3.1) * Math.PI * 2;
        const rad = Math.sqrt(hash01(i * 7.7)) * 0.94;
        flakes.push({
          x: Math.cos(ang) * rad,
          y: Math.sin(ang) * rad,
          vx: (hash01(i * 5.3) - 0.5) * 0.18,
          vy: 0.12 + hash01(i * 9.1) * 0.25,
          r: 1.1 + hash01(i * 11.7) * 2.4,
          a: 0.45 + hash01(i * 13.3) * 0.5,
        });
      }
      let trainPhase = 0;
      let smoothEnergy = 0.2;
      let smoothBass = 0.2;

      return {
        render({ ctx, width, height, audio, params, palette, sceneTime: time, dt, pointer, custom }) {
          smoothEnergy += (audio.energy - smoothEnergy) * 0.08;
          smoothBass += (audio.bass - smoothBass) * 0.08;

          const snowSwirl = Number(custom.snowSwirl ?? 0.65);
          const density = Math.max(4, Math.min(10, Math.round(Number(custom.villageDensity ?? 7))));
          const trainSpeed = Number(custom.trainSpeed ?? 1.0);
          const showPedestal = Boolean(custom.showPedestal ?? true);

          trainPhase += dt * (0.28 + smoothEnergy * 0.22) * trainSpeed;

          // Warm velvet holiday stage backdrop
          const stageGrad = ctx.createRadialGradient(width * 0.5, height * 0.44, 30, width * 0.5, height * 0.5, Math.hypot(width, height) * 0.6);
          stageGrad.addColorStop(0, palette.css(palette.primary, 0.2));
          stageGrad.addColorStop(0.55, palette.css(palette.bg, 0.96));
          stageGrad.addColorStop(1, '#04060b');
          ctx.fillStyle = stageGrad;
          ctx.fillRect(0, 0, width, height);

          // Soft ambient holiday table glow underneath
          const globeR = Math.min(width, height) * (showPedestal ? 0.35 : 0.41) * params.scale;
          const cx = width * 0.5;
          const cy = showPedestal ? height * 0.44 : height * 0.5;

          const tableY = cy + globeR * 1.18;
          const tableGrad = ctx.createLinearGradient(0, tableY - 24, 0, height);
          tableGrad.addColorStop(0, 'rgba(25, 16, 12, 0.65)');
          tableGrad.addColorStop(1, 'rgba(8, 5, 6, 0.95)');
          ctx.fillStyle = tableGrad;
          ctx.fillRect(0, tableY - 24, width, height - tableY + 24);

          // Clip strictly inside the glass globe
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, globeR, 0, Math.PI * 2);
          ctx.clip();

          // Deep midnight snowglobe sky
          const sky = ctx.createLinearGradient(cx, cy - globeR, cx, cy + globeR);
          sky.addColorStop(0, '#071124');
          sky.addColorStop(0.58, '#102441');
          sky.addColorStop(1, '#1d3b5c');
          ctx.fillStyle = sky;
          ctx.fillRect(cx - globeR, cy - globeR, globeR * 2, globeR * 2);

          // Gentle golden stars + crescent moon
          for (let s = 0; s < 38; s++) {
            const sx = cx + (hash01(s * 4.3) * 2 - 1) * globeR * 0.92;
            const sy = cy - hash01(s * 8.1) * globeR * 0.92;
            const tw = 0.35 + 0.45 * Math.sin(time * (1.2 + hash01(s)) + s);
            ctx.fillStyle = `rgba(254, 243, 199, ${tw.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 0.9 + hash01(s * 12) * 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.arc(cx + globeR * 0.34, cy - globeR * 0.48, globeR * 0.11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0a1830';
          ctx.beginPath();
          ctx.arc(cx + globeR * 0.38, cy - globeR * 0.51, globeR * 0.095, 0, Math.PI * 2);
          ctx.fill();

          // Distant snowy alpine peaks
          const horizonY = cy + globeR * 0.24;
          ctx.fillStyle = '#1b3553';
          ctx.beginPath();
          ctx.moveTo(cx - globeR, horizonY + 40);
          ctx.lineTo(cx - globeR * 0.62, horizonY - globeR * 0.42);
          ctx.lineTo(cx - globeR * 0.28, horizonY - globeR * 0.18);
          ctx.lineTo(cx + globeR * 0.06, horizonY - globeR * 0.56);
          ctx.lineTo(cx + globeR * 0.42, horizonY - globeR * 0.22);
          ctx.lineTo(cx + globeR * 0.72, horizonY - globeR * 0.44);
          ctx.lineTo(cx + globeR, horizonY + 20);
          ctx.closePath();
          ctx.fill();

          // Snow caps
          ctx.fillStyle = '#dbeafe';
          for (const [px, py, pw] of [
            [cx - globeR * 0.62, horizonY - globeR * 0.42, globeR * 0.12],
            [cx + globeR * 0.06, horizonY - globeR * 0.56, globeR * 0.16],
            [cx + globeR * 0.72, horizonY - globeR * 0.44, globeR * 0.12],
          ]) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px - pw, py + pw * 1.15);
            ctx.lineTo(px, py + pw * 0.8);
            ctx.lineTo(px + pw, py + pw * 1.15);
            ctx.closePath();
            ctx.fill();
          }

          // Background evergreen pine silhouettes
          const pineCount = 9;
          for (let i = 0; i < pineCount; i++) {
            const px = cx - globeR * 0.82 + (i / (pineCount - 1)) * globeR * 1.64;
            const ph = globeR * (0.24 + hash01(i * 3.7) * 0.18);
            const py = horizonY + globeR * 0.06;
            ctx.fillStyle = i % 2 === 0 ? '#064e3b' : '#047857';
            for (let t = 0; t < 3; t++) {
              const ty = py - t * ph * 0.26;
              const tw = ph * (0.36 - t * 0.08);
              ctx.beginPath();
              ctx.moveTo(px, ty - ph * 0.44);
              ctx.lineTo(px - tw, ty);
              ctx.lineTo(px + tw, ty);
              ctx.closePath();
              ctx.fill();
            }
            // Tiny golden twinkling tree-topper on tallest pines
            if (i === 1 || i === 7) {
              ctx.fillStyle = '#fde68a';
              ctx.beginPath();
              ctx.arc(px, py - ph * 0.96, 2.5 + audio.treble * 2, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Central snow hill
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.ellipse(cx, cy + globeR * 0.72, globeR * 1.08, globeR * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();

          // Geometric Wes Anderson Christmas chalets + center church spire
          const villageBaseY = horizonY + globeR * 0.14;
          const houseColors = ['#991b1b', '#0f766e', '#b45309', '#be123c', '#1e40af'];
          for (let h = 0; h < density; h++) {
            const u = density === 1 ? 0.5 : h / (density - 1);
            const hx = cx + (u - 0.5) * globeR * 1.24;
            const isChurch = h === Math.floor(density / 2);
            const hw = globeR * (isChurch ? 0.14 : 0.11 + hash01(h * 5.1) * 0.05);
            const hh = globeR * (isChurch ? 0.26 : 0.13 + hash01(h * 7.3) * 0.08);
            const hy = villageBaseY + Math.abs(u - 0.5) * globeR * 0.14;

            // Gentle rising chimney smoke on cottages
            if (!isChurch && h % 2 === 0) {
              for (let p = 0; p < 4; p++) {
                const age = ((time * 0.35 + p * 0.25 + h * 0.13) % 1);
                const sx = hx + hw * 0.28 + Math.sin(time * 1.2 + p + h) * 6 + age * 14;
                const sy = hy - hh - hw * 0.55 - age * globeR * 0.26;
                ctx.fillStyle = `rgba(241, 245, 249, ${(0.32 * (1 - age)).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(sx, sy, 3 + age * 9, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = '#475569';
              ctx.fillRect(hx + hw * 0.2, hy - hh - hw * 0.52, hw * 0.18, hw * 0.36);
            }

            // Facade
            ctx.fillStyle = isChurch ? '#f1f5f9' : houseColors[h % houseColors.length];
            ctx.fillRect(hx - hw * 0.5, hy - hh, hw, hh);

            // Roof & fresh snow cap
            ctx.fillStyle = isChurch ? '#0f172a' : '#1e293b';
            ctx.beginPath();
            ctx.moveTo(hx, hy - hh - (isChurch ? hh * 0.85 : hw * 0.55));
            ctx.lineTo(hx - hw * 0.62, hy - hh + 2);
            ctx.lineTo(hx + hw * 0.62, hy - hh + 2);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = isChurch ? 3 : 4.5;
            ctx.beginPath();
            ctx.moveTo(hx - hw * 0.6, hy - hh + 1);
            ctx.lineTo(hx, hy - hh - (isChurch ? hh * 0.85 : hw * 0.55));
            ctx.lineTo(hx + hw * 0.6, hy - hh + 1);
            ctx.stroke();

            if (isChurch) {
              // Golden star atop steeple
              ctx.fillStyle = '#fde68a';
              ctx.beginPath();
              ctx.arc(hx, hy - hh * 1.88, 4.5 + smoothBass * 2.5, 0, Math.PI * 2);
              ctx.fill();
            }

            // Warm amber cafe/home windows dancing smoothly to spectrum bins
            const winCols = isChurch ? 1 : 2;
            for (let wc = 0; wc < winCols; wc++) {
              const bin = (h * 6 + wc * 3 + 4) % 48;
              const amp = audio.spectrum[bin] ?? 0;
              const wx = isChurch ? hx - hw * 0.14 : hx - hw * 0.32 + wc * hw * 0.42;
              const wy = isChurch ? hy - hh * 0.72 : hy - hh * 0.68;
              const ww = isChurch ? hw * 0.28 : hw * 0.22;
              const wh = isChurch ? hh * 0.36 : hh * 0.28;
              ctx.fillStyle = '#fbbf24';
              ctx.globalAlpha = 0.65 + amp * 0.35;
              ctx.fillRect(wx, wy, ww, wh);
              ctx.globalAlpha = 1;
              // Soft window spill glow
              const wg = ctx.createRadialGradient(wx + ww * 0.5, wy + wh * 0.5, 1, wx + ww * 0.5, wy + wh * 0.5, ww * 1.8);
              wg.addColorStop(0, `rgba(253, 224, 71, ${(0.22 + amp * 0.18).toFixed(3)})`);
              wg.addColorStop(1, 'rgba(253, 224, 71, 0)');
              ctx.fillStyle = wg;
              ctx.beginPath();
              ctx.arc(wx + ww * 0.5, wy + wh * 0.5, ww * 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Miniature circular railway track + red & gold holiday express train
          const trackRx = globeR * 0.72;
          const trackRy = globeR * 0.13;
          const trackY = villageBaseY + globeR * 0.28;
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.72)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(cx, trackY, trackRx, trackRy, 0, 0, Math.PI * 2);
          ctx.stroke();

          if (trainSpeed > 0.01) {
            const cars = 4;
            for (let c = 0; c < cars; c++) {
              const ang = trainPhase - c * 0.16;
              if (Math.sin(ang) < -0.25) continue; // draw front arc clearly
              const tx = cx + Math.cos(ang) * trackRx;
              const ty = trackY + Math.sin(ang) * trackRy;
              ctx.save();
              ctx.translate(tx, ty);
              ctx.fillStyle = c === 0 ? '#dc2626' : c % 2 === 1 ? '#047857' : '#b45309';
              ctx.fillRect(-10, -9, 20, 10);
              ctx.fillStyle = '#fde68a';
              ctx.fillRect(-7, -7, 5, 4);
              ctx.fillRect(2, -7, 5, 4);
              if (c === 0) {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(4, -14, 4, 6);
              }
              ctx.restore();
            }
          }

          // Swirling physical snow particles inside dome propelled by audio energy + pointer
          const swirlX = (pointer.x - 0.5) * 0.8 + audio.cues.orientationAngle * 0.35;
          const swirlForce = snowSwirl * (0.65 + smoothEnergy * 1.15);
          for (const f of flakes) {
            const dx = f.x - (pointer.x - 0.5) * 1.2;
            const dy = f.y - (pointer.y - 0.5) * 1.2;
            const dist = Math.hypot(dx, dy) + 0.08;
            f.vx += (swirlX * 0.35 - dy * 0.12 / dist) * dt * swirlForce;
            f.vy += (0.28 + 0.15 * Math.sin(time * 0.9 + f.r * 5) + dx * 0.08 / dist) * dt * swirlForce;
            f.vx *= 0.985;
            f.vy *= 0.985;
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            const rr = Math.hypot(f.x, f.y);
            if (f.y > 0.95 || rr > 0.98) {
              f.y = -0.88 - hash01(f.x * 13 + time) * 0.12;
              f.x = (hash01(f.y * 23 + time * 1.7 + f.r) * 2 - 1) * 0.82;
              f.vx *= 0.2;
              f.vy = 0.12;
            }
            const sx = cx + f.x * globeR;
            const sy = cy + f.y * globeR;
            ctx.fillStyle = `rgba(255, 255, 255, ${f.a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, f.r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Glass spherical specular highlight crescent
          const glassSheen = ctx.createRadialGradient(
            cx - globeR * 0.32, cy - globeR * 0.34, globeR * 0.05,
            cx, cy, globeR * 1.05,
          );
          glassSheen.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
          glassSheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.03)');
          glassSheen.addColorStop(0.84, 'rgba(224, 242, 254, 0.04)');
          glassSheen.addColorStop(1, 'rgba(254, 243, 199, 0.28)');
          ctx.fillStyle = glassSheen;
          ctx.beginPath();
          ctx.arc(cx, cy, globeR, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore(); // end dome clip

          // Crisp glass rim
          ctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(cx, cy, globeR, 0, Math.PI * 2);
          ctx.stroke();

          // Ornate brass & mahogany Art Deco pedestal
          if (showPedestal) {
            const pedTopY = cy + globeR * 0.78;
            const pedWTop = globeR * 0.96;
            const pedWBot = globeR * 1.24;
            const pedH = globeR * 0.44;
            const pedGrad = ctx.createLinearGradient(cx - pedWBot * 0.5, pedTopY, cx + pedWBot * 0.5, pedTopY);
            pedGrad.addColorStop(0, '#2a120a');
            pedGrad.addColorStop(0.28, '#6e2c14');
            pedGrad.addColorStop(0.55, '#4b1b0e');
            pedGrad.addColorStop(0.85, '#7a3319');
            pedGrad.addColorStop(1, '#240f08');
            ctx.fillStyle = pedGrad;
            ctx.beginPath();
            ctx.moveTo(cx - pedWTop * 0.5, pedTopY);
            ctx.lineTo(cx + pedWTop * 0.5, pedTopY);
            ctx.lineTo(cx + pedWBot * 0.5, pedTopY + pedH);
            ctx.lineTo(cx - pedWBot * 0.5, pedTopY + pedH);
            ctx.closePath();
            ctx.fill();

            // Brushed brass trim rings
            ctx.fillStyle = '#d4a359';
            ctx.fillRect(cx - pedWTop * 0.52, pedTopY - 4, pedWTop * 1.04, 8);
            ctx.fillRect(cx - pedWBot * 0.52, pedTopY + pedH - 7, pedWBot * 1.04, 9);

            // Engraved brass nameplate
            const npW = globeR * 0.58;
            const npH = pedH * 0.34;
            ctx.fillStyle = '#eab308';
            ctx.beginPath();
            ctx.roundRect(cx - npW * 0.5, pedTopY + pedH * 0.32, npW, npH, 4);
            ctx.fill();
            ctx.strokeStyle = '#78350f';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = '#451a03';
            ctx.font = `600 ${Math.max(10, Math.round(globeR * 0.06))}px Georgia, serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('NOEL · JAZZ', cx, pedTopY + pedH * 0.49);
          }
        },
      };
    },
  },

  // 4. Polar Aurora Pines & Mirror Lake
  {
    meta: {
      id: 'holiday-aurora-pines',
      name: 'Aurora Pines & Mirror Lake',
      category: 'holiday',
      engine: 'canvas2d',
      description: 'Luminous polar aurora borealis curtains undulating directly to the live waveform above layered snow-dusted evergreens and a shimmering frozen mirror lake.',
      tags: ['holiday', 'winter', 'aurora', 'landscape', 'reflection', 'waveform', 'calm'],
      energyRange: [0.02, 0.9],
      bestFor: ['midnight ballad', 'ambient winter', 'silent night', 'peaceful interlude'],
      defaultParams: { palette: 'aurora-pine', bloom: 0.45, speed: 0.85, surfaceFinish: 'winter-snowfall' },
      customParams: [
        { type: 'range', key: 'curtains', label: 'Aurora Ribbons', min: 2, max: 6, step: 1, default: 4 },
        { type: 'range', key: 'starDensity', label: 'Star Density', min: 0.2, max: 1.0, step: 0.05, default: 0.75 },
        { type: 'range', key: 'lakeReflect', label: 'Lake Mirror', min: 0.2, max: 1.0, step: 0.05, default: 0.85 },
        { type: 'range', key: 'pineLayers', label: 'Pine Layers', min: 2, max: 4, step: 1, default: 3 },
      ],
    },
    create2D: () => {
      let smoothPitch = 0.4;
      let smoothEnergy = 0.25;
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime: time, custom }) {
          smoothPitch += (audio.dominantPitch - smoothPitch) * 0.06;
          smoothEnergy += (audio.energy - smoothEnergy) * 0.08;

          const curtains = Math.max(2, Math.min(6, Math.round(Number(custom.curtains ?? 4))));
          const starDensity = Number(custom.starDensity ?? 0.75);
          const lakeReflect = Number(custom.lakeReflect ?? 0.85);
          const pineLayers = Math.max(2, Math.min(4, Math.round(Number(custom.pineLayers ?? 3))));

          const horizonY = height * 0.64;

          // Arctic midnight sky
          const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
          sky.addColorStop(0, '#020812');
          sky.addColorStop(0.65, '#051924');
          sky.addColorStop(1, '#092c34');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, width, horizonY);

          // Twinkling stars
          const starCount = Math.round(110 * starDensity);
          for (let s = 0; s < starCount; s++) {
            const sx = hash01(s * 3.3 + 1) * width;
            const sy = hash01(s * 6.7 + 2) * horizonY * 0.88;
            const tw = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(time * (0.8 + hash01(s * 5)) + s));
            ctx.fillStyle = `rgba(248, 250, 252, ${tw.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 0.8 + hash01(s * 11) * 1.4, 0, Math.PI * 2);
            ctx.fill();
          }

          // Glowing crescent moon
          const mx = width * 0.8;
          const my = height * 0.16;
          const mr = Math.min(width, height) * 0.045;
          const moonGlow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.6);
          moonGlow.addColorStop(0, 'rgba(254, 249, 195, 0.32)');
          moonGlow.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = moonGlow;
          ctx.beginPath();
          ctx.arc(mx, my, mr * 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef9c3';
          ctx.beginPath();
          ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#030d18';
          ctx.beginPath();
          ctx.arc(mx + mr * 0.38, my - mr * 0.15, mr * 0.88, 0, Math.PI * 2);
          ctx.fill();

          // Function to render live waveform-driven aurora ribbons (reused mirrored in lake!)
          const drawAurora = (isReflection: boolean) => {
            const wfLen = audio.waveform.length;
            const auroraCols = [palette.primary, '#34d399', palette.accent, '#a78bfa', palette.secondary];
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let c = 0; c < curtains; c++) {
              const baseRatio = 0.24 + (c / Math.max(1, curtains - 1)) * 0.28 + (smoothPitch - 0.5) * 0.08;
              const col = auroraCols[c % auroraCols.length];
              const ribbonH = height * (0.17 + (c % 2) * 0.06 + smoothEnergy * 0.08) * (isReflection ? 0.65 : 1);
              const segs = 44;
              for (let i = 0; i < segs; i++) {
                const u = i / segs;
                const x = u * width;
                const segW = width / segs + 1.5;
                const wf = audio.waveform[Math.floor(u * wfLen) % wfLen] ?? 0;
                const waveY = Math.sin(u * Math.PI * (2.6 + c * 0.5) + time * (0.28 + c * 0.06) + c * 1.4) * height * 0.065;
                const audioLift = wf * height * 0.055 * params.reactivity;
                const y = isReflection
                  ? horizonY + (1 - baseRatio) * (height - horizonY) * 0.72 - waveY * 0.48 - audioLift * 0.35
                  : height * baseRatio + waveY + audioLift;
                const alpha = (0.06 + 0.07 * (0.5 + 0.5 * Math.sin(u * Math.PI * 3 - time * 0.5 + c)) + smoothEnergy * 0.05) * (isReflection ? lakeReflect * 0.6 : 1);

                const g = isReflection
                  ? ctx.createLinearGradient(0, y - ribbonH * 0.3, 0, y + ribbonH * 0.7)
                  : ctx.createLinearGradient(0, y - ribbonH, 0, y + ribbonH * 0.22);
                g.addColorStop(0, palette.css(col, 0));
                g.addColorStop(0.55, palette.css(col, alpha));
                g.addColorStop(1, palette.css(col, 0));
                ctx.fillStyle = g;
                const rippleOff = isReflection ? Math.sin(time * 2.2 + i * 0.9) * 3.2 : 0;
                ctx.fillRect(x + rippleOff, isReflection ? y - ribbonH * 0.3 : y - ribbonH, segW, ribbonH * (isReflection ? 1.0 : 1.22));
              }
            }
            ctx.restore();
          };

          drawAurora(false);

          // Frozen reflective midnight lake
          const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, height);
          lakeGrad.addColorStop(0, '#07222b');
          lakeGrad.addColorStop(1, '#020810');
          ctx.fillStyle = lakeGrad;
          ctx.fillRect(0, horizonY, width, height - horizonY);

          drawAurora(true);

          // Subtle horizontal ice shimmer lines across lake
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.1)';
          ctx.lineWidth = 1;
          for (let r = 0; r < 14; r++) {
            const ly = horizonY + 8 + ((r / 14) ** 1.4) * (height - horizonY - 12);
            const lx = (Math.sin(time * 0.6 + r * 2.1) * 0.5 + 0.5) * width * 0.6;
            const lw = width * (0.12 + hash01(r * 7) * 0.28);
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + lw, ly);
            ctx.stroke();
          }

          // Layered snow-dusted alpine evergreen pines along shoreline
          for (let l = 0; l < pineLayers; l++) {
            const depth = l / Math.max(1, pineLayers - 1);
            const baseCol = l === pineLayers - 1 ? '#040a10' : l === 0 ? '#0d262b' : '#081a1f';
            const snowAlpha = 0.22 + depth * 0.3;
            const count = 24 + l * 8;
            for (let i = 0; i < count; i++) {
              const px = (i / (count - 1)) * width + (hash01(l * 53 + i) - 0.5) * 28;
              const ph = (38 + hash01(l * 17 + i * 3) * 58) * (0.72 + depth * 0.45);
              const py = horizonY + 4 + l * 6;
              ctx.fillStyle = baseCol;
              for (let t = 0; t < 3; t++) {
                const ty = py - t * ph * 0.26;
                const tw = ph * (0.28 - t * 0.06);
                ctx.beginPath();
                ctx.moveTo(px, ty - ph * 0.4);
                ctx.lineTo(px - tw, ty);
                ctx.lineTo(px + tw, ty);
                ctx.closePath();
                ctx.fill();
                // Delicate snow dusting on top edge
                ctx.strokeStyle = `rgba(226, 232, 240, ${snowAlpha.toFixed(3)})`;
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(px - tw * 0.45, ty - ph * 0.22);
                ctx.lineTo(px, ty - ph * 0.4);
                ctx.lineTo(px + tw * 0.45, ty - ph * 0.22);
                ctx.stroke();
              }
            }
          }

          // Shoreline frost band
          ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
          ctx.fillRect(0, horizonY + pineLayers * 5, width, 2);
        },
      };
    },
  },

  // 5. Art Deco Cathedral Carillon Bells
  {
    meta: {
      id: 'holiday-cathedral-bells',
      name: 'Cathedral Carillon Bells',
      category: 'holiday',
      engine: 'canvas2d',
      description: 'Ornate Art Deco golden belfry housing swinging brass cathedral bells driven by separate frequency bands, emitting concentric golden acoustic shockwave rings through snowy midnight air.',
      tags: ['holiday', 'christmas', 'bells', 'cathedral', 'chimes', 'art-deco', 'acoustic'],
      energyRange: [0.05, 1.0],
      bestFor: ['tubular bells', 'chime climax', 'grand finale', 'majestic brass'],
      defaultParams: { palette: 'gilded-noel', bloom: 0.35, speed: 1.0, surfaceFinish: 'winter-snowfall' },
      customParams: [
        {
          type: 'select',
          key: 'bellCount',
          label: 'Carillon Bells',
          default: '5',
          options: [
            { value: '3', label: '3 Bells' },
            { value: '5', label: '5 Bells' },
            { value: '7', label: '7 Bells' },
          ],
        },
        { type: 'range', key: 'swingDepth', label: 'Swing Arc', min: 0.2, max: 1.4, step: 0.05, default: 0.85 },
        { type: 'range', key: 'ringDecay', label: 'Ring Decay', min: 0.3, max: 1.0, step: 0.05, default: 0.72 },
        { type: 'range', key: 'snowDensity', label: 'Snowfall', min: 0, max: 1, step: 0.05, default: 0.6 },
      ],
    },
    create2D: () => {
      interface Ring { x: number; y: number; r: number; life: number; color: string; }
      const rings: Ring[] = [];
      const bellAngles: number[] = new Array(7).fill(0);
      const bellVel: number[] = new Array(7).fill(0);
      const bellCooldown: number[] = new Array(7).fill(0);
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime: time, dt, custom }) {
          const bellCount = parseInt(String(custom.bellCount ?? '5'), 10) || 5;
          const swingDepth = Number(custom.swingDepth ?? 0.85);
          const ringDecay = Number(custom.ringDecay ?? 0.72);
          const snowDensity = Number(custom.snowDensity ?? 0.6);

          // Dramatic snowy midnight sky behind belfry arch
          const bg = ctx.createRadialGradient(width * 0.5, height * 0.38, 30, width * 0.5, height * 0.5, Math.hypot(width, height) * 0.62);
          bg.addColorStop(0, palette.css(palette.primary, 0.22));
          bg.addColorStop(0.55, palette.css(palette.bg, 0.96));
          bg.addColorStop(1, '#04050a');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, width, height);

          // Art Deco Gothic belfry arch opening
          const archW = Math.min(width * 0.82, height * 1.18);
          const beamY = height * 0.22;
          ctx.save();
          ctx.strokeStyle = palette.css(palette.accent, 0.28);
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(width * 0.5 - archW * 0.52, height);
          ctx.lineTo(width * 0.5 - archW * 0.52, beamY + 40);
          ctx.quadraticCurveTo(width * 0.5 - archW * 0.52, height * 0.04, width * 0.5, height * 0.04);
          ctx.quadraticCurveTo(width * 0.5 + archW * 0.52, height * 0.04, width * 0.5 + archW * 0.52, beamY + 40);
          ctx.lineTo(width * 0.5 + archW * 0.52, height);
          ctx.stroke();

          // Overhead iron & gilded crossbeam
          ctx.fillStyle = '#29221d';
          ctx.fillRect(width * 0.5 - archW * 0.52, beamY - 8, archW * 1.04, 16);
          ctx.strokeStyle = '#d4a359';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(width * 0.5 - archW * 0.52, beamY - 8, archW * 1.04, 16);
          ctx.restore();

          // Update & draw expanding golden acoustic shockwave rings
          for (let i = rings.length - 1; i >= 0; i--) {
            const rg = rings[i];
            rg.r += dt * (120 + audio.energy * 65);
            rg.life -= dt * (1.15 - ringDecay * 0.65);
            if (rg.life <= 0) {
              rings.splice(i, 1);
              continue;
            }
            ctx.save();
            ctx.strokeStyle = palette.css(rg.color, rg.life * 0.52);
            ctx.lineWidth = 1.4 + rg.life * 2.8;
            ctx.beginPath();
            ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Map bells symmetically across frequency bands (largest in center -> bass)
          const bands = [audio.bass, audio.lowMid, audio.mid, audio.highMid, audio.treble, audio.sub, audio.mid];
          const midIdx = (bellCount - 1) * 0.5;
          for (let i = 0; i < bellCount; i++) {
            const distFromCenter = Math.abs(i - midIdx);
            const sizeFactor = 1.0 - (distFromCenter / Math.max(1, midIdx + 0.5)) * 0.42;
            const bellScale = (archW / Math.max(3.6, bellCount * 1.15)) * sizeFactor * params.scale * 0.92;
            const px = width * 0.5 + (i - midIdx) * (archW * 0.86 / Math.max(1, bellCount));
            const bandEnergy = bands[Math.round(distFromCenter) % bands.length] ?? 0;

            bellCooldown[i] = Math.max(0, bellCooldown[i] - dt);
            const driveTarget = Math.sin(time * (1.4 + distFromCenter * 0.35) + i * 0.9) * (0.28 + bandEnergy * 0.58) * swingDepth;
            bellVel[i] += (driveTarget - bellAngles[i]) * dt * 11.0;
            bellVel[i] *= Math.pow(0.18, dt);
            bellAngles[i] = Math.max(-0.58, Math.min(0.58, bellAngles[i] + bellVel[i] * dt));

            const bellMouthY = beamY + bellScale * 1.35;
            if ((Math.abs(bellAngles[i]) > 0.36 * swingDepth || bandEnergy > 0.62) && bellCooldown[i] <= 0 && rings.length < 28) {
              rings.push({
                x: px + Math.sin(bellAngles[i]) * bellScale * 0.9,
                y: bellMouthY,
                r: bellScale * 0.4,
                life: 1.0,
                color: i % 2 === 0 ? palette.accent : palette.primary,
              });
              bellCooldown[i] = 0.85 + distFromCenter * 0.14;
            }

            // Draw ornate swinging brass bell
            ctx.save();
            ctx.translate(px, beamY);
            ctx.rotate(bellAngles[i]);

            // Yoke hanger
            ctx.fillStyle = '#5c4028';
            ctx.fillRect(-bellScale * 0.24, -4, bellScale * 0.48, 12);

            // Swinging clapper inside
            ctx.save();
            ctx.rotate(bellAngles[i] * 0.45);
            ctx.strokeStyle = '#d4a359';
            ctx.lineWidth = Math.max(2, bellScale * 0.055);
            ctx.beginPath();
            ctx.moveTo(0, bellScale * 0.3);
            ctx.lineTo(0, bellScale * 1.36);
            ctx.stroke();
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath();
            ctx.arc(0, bellScale * 1.38, bellScale * 0.11, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Bell silhouette with warm metallic gradient
            const bgBell = ctx.createLinearGradient(-bellScale * 0.6, 0, bellScale * 0.6, 0);
            bgBell.addColorStop(0, '#5c3408');
            bgBell.addColorStop(0.28, '#eab308');
            bgBell.addColorStop(0.46, '#fef3c7');
            bgBell.addColorStop(0.75, '#b45309');
            bgBell.addColorStop(1, '#3f1e04');
            ctx.fillStyle = bgBell;
            ctx.beginPath();
            ctx.moveTo(-bellScale * 0.2, 8);
            ctx.quadraticCurveTo(-bellScale * 0.38, bellScale * 0.72, -bellScale * 0.62, bellScale * 1.24);
            ctx.quadraticCurveTo(-bellScale * 0.66, bellScale * 1.34, -bellScale * 0.52, bellScale * 1.36);
            ctx.lineTo(bellScale * 0.52, bellScale * 1.36);
            ctx.quadraticCurveTo(bellScale * 0.66, bellScale * 1.34, bellScale * 0.62, bellScale * 1.24);
            ctx.quadraticCurveTo(bellScale * 0.38, bellScale * 0.72, bellScale * 0.2, 8);
            ctx.closePath();
            ctx.fill();

            // Art Deco engraved horizontal gold rings on bell body
            ctx.strokeStyle = 'rgba(255, 251, 235, 0.55)';
            ctx.lineWidth = Math.max(1.2, bellScale * 0.025);
            ctx.beginPath();
            ctx.moveTo(-bellScale * 0.28, bellScale * 0.45);
            ctx.lineTo(bellScale * 0.28, bellScale * 0.45);
            ctx.moveTo(-bellScale * 0.48, bellScale * 1.08);
            ctx.lineTo(bellScale * 0.48, bellScale * 1.08);
            ctx.stroke();

            ctx.restore();
          }

          // Falling gentle snow inside belfry
          if (snowDensity > 0.02) {
            const flakes = Math.round(52 * snowDensity);
            for (let s = 0; s < flakes; s++) {
              const sx = (hash01(s * 9.3) * width + time * 16 + Math.sin(time * 0.7 + s) * 18) % width;
              const sy = (hash01(s * 4.7) * height + time * (24 + hash01(s) * 28)) % height;
              ctx.fillStyle = `rgba(241, 245, 249, ${(0.28 + hash01(s * 2) * 0.42).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(sx, sy, 1.2 + hash01(s * 6) * 2.0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        },
      };
    },
  },

  // 6. PBR 3D Holiday Ornament Orrery
  {
    meta: {
      id: 'holiday-ornament-orrery',
      name: 'Holiday Ornament Orrery 3D',
      category: 'holiday',
      engine: 'three3d',
      description: 'Physically lit Three.js chandelier of glossy blown-glass crimson, emerald, and gold ornaments spiraling around glowing golden rings beneath a Bethlehem star and drifting 3D snow.',
      tags: ['holiday', 'christmas', '3d', 'pbr', 'ornaments', 'chandelier', 'tree'],
      energyRange: [0.05, 1.0],
      bestFor: ['brass fanfare', 'gloria climax', 'holiday centerpiece', '3d showcase'],
      defaultParams: { palette: 'holly-hearth', bloom: 0.35, speed: 0.9, surfaceFinish: 'winter-snowfall' },
      customParams: [
        { type: 'range', key: 'orbitSpeed', label: 'Orbit Speed', min: 0.1, max: 2.0, step: 0.05, default: 0.65 },
        { type: 'range', key: 'ornamentTiers', label: 'Tiers', min: 3, max: 6, step: 1, default: 5 },
        { type: 'range', key: 'candleWarmth', label: 'Candle Warmth', min: 0.2, max: 1.0, step: 0.05, default: 0.8 },
        {
          type: 'select',
          key: 'treeForm',
          label: 'Formation',
          default: 'spire',
          options: [
            { value: 'spire', label: 'Spire' },
            { value: 'chandelier', label: 'Chandelier' },
            { value: 'orrery', label: 'Orrery' },
          ],
        },
      ],
    },
    create3D: () => {
      let rootGroup: import('three').Group | null = null;
      let starGroup: import('three').Group | null = null;
      let candleA: import('three').PointLight | null = null;
      let candleB: import('three').PointLight | null = null;
      let snowPoints: import('three').Points | null = null;
      let tierGroups: Array<{ group: import('three').Group; baseY: number; baseR: number; idx: number; ornaments: Array<{ mesh: import('three').Group; ang: number; bobPhase: number }> }> = [];
      let snowBaseY: Float32Array | null = null;

      return {
        init({ THREE, scene, camera, palette }) {
          camera.position.set(0, 1.6, 15.5);
          camera.lookAt(0, 0.4, 0);
          scene.fog = new THREE.FogExp2(palette.bg, 0.022);

          scene.add(new THREE.AmbientLight(0x283044, 0.65));
          const moonLight = new THREE.DirectionalLight(0xdbeafe, 1.4);
          moonLight.position.set(-8, 12, 9);
          scene.add(moonLight);

          candleA = new THREE.PointLight(0xffc966, 6.5, 32);
          candleA.position.set(6, 3, 7);
          scene.add(candleA);
          candleB = new THREE.PointLight(0xff9b54, 4.8, 28);
          candleB.position.set(-6, -1.5, 6);
          scene.add(candleB);

          rootGroup = new THREE.Group();
          scene.add(rootGroup);

          const goldMat = new THREE.MeshStandardMaterial({
            color: 0xf5c451,
            metalness: 0.92,
            roughness: 0.22,
            emissive: 0x5c3a00,
            emissiveIntensity: 0.22,
          });
          const bulbColors = [0xdc2626, 0x10b981, 0xf59e0b, 0x38bdf8, 0xfef3c7];
          const bulbMats = bulbColors.map((hex) => new THREE.MeshStandardMaterial({
            color: hex,
            metalness: 0.72,
            roughness: 0.14,
            emissive: hex,
            emissiveIntensity: 0.16,
          }));
          const capGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.24, 12);
          const sphereGeo = new THREE.SphereGeometry(0.54, 24, 20);

          tierGroups = [];
          for (let t = 0; t < 6; t++) {
            const g = new THREE.Group();
            const frac = t / 5;
            const ringR = 1.6 + frac * 3.8;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.045, 12, 72), goldMat);
            ring.rotation.x = Math.PI * 0.5;
            g.add(ring);

            const count = 6 + t * 2;
            const ornaments: Array<{ mesh: import('three').Group; ang: number; bobPhase: number }> = [];
            for (let i = 0; i < count; i++) {
              const ang = (i / count) * Math.PI * 2;
              const oGroup = new THREE.Group();
              const mat = bulbMats[(i + t) % bulbMats.length];
              const ball = new THREE.Mesh(sphereGeo, mat);
              const sc = 0.74 + (t % 2) * 0.18 + ((i % 3) * 0.06);
              ball.scale.setScalar(sc);
              oGroup.add(ball);

              const cap = new THREE.Mesh(capGeo, goldMat);
              cap.position.y = 0.54 * sc;
              cap.scale.setScalar(sc);
              oGroup.add(cap);

              oGroup.position.set(Math.cos(ang) * ringR, -0.35, Math.sin(ang) * ringR);
              g.add(oGroup);
              ornaments.push({ mesh: oGroup, ang, bobPhase: i * 0.7 + t * 1.1 });
            }
            const baseY = 3.2 - t * 1.35;
            g.position.y = baseY;
            rootGroup.add(g);
            tierGroups.push({ group: g, baseY, baseR: ringR, idx: t, ornaments });
          }

          // Crown 8-point golden Bethlehem star
          starGroup = new THREE.Group();
          starGroup.position.y = 4.65;
          const starMat = new THREE.MeshStandardMaterial({
            color: 0xfff3c4,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.95,
            metalness: 0.85,
            roughness: 0.18,
          });
          const spikeGeo = new THREE.OctahedronGeometry(0.45, 0);
          for (let s = 0; s < 4; s++) {
            const sp = new THREE.Mesh(spikeGeo, starMat);
            sp.scale.set(0.32, s === 0 ? 2.4 : 1.75, 0.32);
            sp.rotation.z = (s / 4) * Math.PI;
            starGroup.add(sp);
          }
          const coreStar = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), starMat);
          starGroup.add(coreStar);
          rootGroup.add(starGroup);

          // 350 drifting 3D golden snow-dust particles
          const count = 350;
          const positions = new Float32Array(count * 3);
          snowBaseY = new Float32Array(count);
          for (let i = 0; i < count; i++) {
            positions[i * 3] = (hash01(i * 3.1) - 0.5) * 24;
            const py = (hash01(i * 7.3) - 0.5) * 16;
            positions[i * 3 + 1] = py;
            snowBaseY[i] = py;
            positions[i * 3 + 2] = (hash01(i * 11.7) - 0.5) * 22;
          }
          const sGeo = new THREE.BufferGeometry();
          sGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
          const sMat = new THREE.PointsMaterial({
            color: 0xfef3c7,
            size: 0.14,
            transparent: true,
            opacity: 0.72,
          });
          snowPoints = new THREE.Points(sGeo, sMat);
          scene.add(snowPoints);
        },
        update({ camera, audio, sceneTime: time, custom }) {
          const orbitSpeed = Number(custom.orbitSpeed ?? 0.65);
          const tiers = Math.max(3, Math.min(6, Math.round(Number(custom.ornamentTiers ?? 5))));
          const candleWarmth = Number(custom.candleWarmth ?? 0.8);
          const treeForm = String(custom.treeForm ?? 'spire');

          // Silky orbital camera glide (zero shakes!)
          const camA = time * 0.18 * orbitSpeed;
          const camR = 14.2 - audio.mid * 1.4;
          camera.position.set(
            Math.sin(camA) * camR,
            1.2 + Math.sin(time * 0.25) * 1.1 + audio.bass * 0.4,
            Math.cos(camA) * camR,
          );
          camera.lookAt(0, 0.2, 0);

          if (candleA && candleB) {
            candleA.intensity = (4.5 + candleWarmth * 4.5) * (0.9 + audio.energy * 0.25);
            candleA.position.set(Math.cos(time * 0.5) * 7, 3.2, Math.sin(time * 0.5) * 7);
            candleB.intensity = (3.2 + candleWarmth * 3.8) * (0.9 + audio.mid * 0.28);
            candleB.position.set(Math.cos(-time * 0.4 + 2) * 6.5, -1.8, Math.sin(-time * 0.4 + 2) * 6.5);
          }

          for (const tg of tierGroups) {
            const visible = tg.idx < tiers;
            tg.group.visible = visible;
            if (!visible) continue;

            const frac = tg.idx / Math.max(1, tiers - 1);
            let targetY = 3.2 - frac * 6.2;
            let tiltX = 0;
            let tiltZ = 0;
            if (treeForm === 'chandelier') {
              targetY = 2.8 - Math.sin(frac * Math.PI) * 3.2;
            } else if (treeForm === 'orrery') {
              targetY = 0.2;
              tiltX = Math.sin(time * 0.35 + tg.idx) * 0.42;
              tiltZ = Math.cos(time * 0.28 + tg.idx * 1.3) * 0.42;
            }
            tg.group.position.y += (targetY - tg.group.position.y) * 0.08;
            tg.group.rotation.y = time * orbitSpeed * (0.28 + tg.idx * 0.08) * (tg.idx % 2 === 0 ? 1 : -1);
            tg.group.rotation.x += (tiltX - tg.group.rotation.x) * 0.08;
            tg.group.rotation.z += (tiltZ - tg.group.rotation.z) * 0.08;

            for (const o of tg.ornaments) {
              const bob = Math.sin(time * 1.4 + o.bobPhase) * 0.14 + audio.bass * 0.18;
              o.mesh.position.y = -0.38 + bob;
            }
          }

          if (starGroup) {
            starGroup.rotation.y = time * 0.65;
            const sc = 0.96 + audio.bass * 0.16;
            starGroup.scale.setScalar(sc);
            starGroup.position.y = treeForm === 'orrery' ? 0.2 : 4.55;
          }

          if (snowPoints && snowBaseY) {
            const attr = snowPoints.geometry.getAttribute('position') as import('three').BufferAttribute;
            const arr = attr.array as Float32Array;
            for (let i = 0; i < snowBaseY.length; i++) {
              let py = arr[i * 3 + 1] - (0.014 + audio.energy * 0.01);
              if (py < -8) py = 8;
              arr[i * 3 + 1] = py;
            }
            attr.needsUpdate = true;
            snowPoints.rotation.y = time * 0.06;
          }
        },
        dispose() {
          rootGroup = null;
          starGroup = null;
          candleA = null;
          candleB = null;
          snowPoints = null;
          tierGroups = [];
          snowBaseY = null;
        },
      };
    },
  },
];
