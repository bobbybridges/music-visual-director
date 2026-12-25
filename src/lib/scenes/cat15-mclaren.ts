import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb, mulberry32 } from './helpers2d';

export const CAT15_MCLAREN: SceneDefinition[] = [
  // 1. Begone Dull Care · Painted Film
  {
    meta: {
      id: 'mclaren-begone-dull-care',
      name: 'Begone Dull Care · Painted Film',
      category: 'mclaren',
      engine: 'canvas2d',
      description: 'Tribute to Norman McLaren & Evelyn Lambart (1949) with Oscar Peterson Trio: direct-on-film marbled dye washes, needle-scratched jittering emulsion lines, and kinetic bebop punches.',
      tags: ['mclaren', 'begone-dull-care', 'oscar-peterson', 'painted-film', 'scratch', 'jazz'],
      energyRange: [0.1, 1.0],
      bestFor: ['piano trio', 'uptempo swing', 'bebop', 'handcrafted jazz'],
      interactionHint: 'Click to scratch a fresh burst of geometric emulsion marks across the film frame.',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.08, bloom: 0, surfaceFinish: 'film-celluloid' },
      customParams: [
        { type: 'range', key: 'fpsCadence', label: 'Film Cadence (fps)', min: 8, max: 24, step: 4, default: 12 },
        { type: 'range', key: 'scratchDensity', label: 'Scratch Density', min: 0.2, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'brushEnergy', label: 'Paint Wash Energy', min: 0.2, max: 1.5, step: 0.05, default: 1.0 },
        {
          type: 'select',
          key: 'movement',
          label: 'Movement',
          default: 'auto-phrase',
          options: [
            { value: 'auto-phrase', label: 'Auto Phrase' },
            { value: 'bop-frenzy', label: 'Bop Frenzy' },
            { value: 'blues-drift', label: 'Blues Drift' },
          ],
        },
        { type: 'toggle', key: 'colorPunch', label: 'Beat Color Punch', default: true },
      ],
    },
    create2D: () => {
      let burstSeed = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#facc15' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, pointer, custom }) {
          const fps = Math.max(6, Number(custom.fpsCadence ?? 12));
          const scratchDens = Number(custom.scratchDensity ?? 1.0);
          const brushE = Number(custom.brushEnergy ?? 1.0);
          const movement = String(custom.movement ?? 'auto-phrase');
          const colorPunch = custom.colorPunch !== false;

          if (pointer.justClicked) burstSeed++;
          const frameStep = Math.floor(sceneTime * fps) + burstSeed * 7;
          const rand = mulberry32(frameStep * 997 + 13);

          const isBop = movement === 'bop-frenzy'
            ? true
            : movement === 'blues-drift'
              ? false
              : (audio.cues.phraseCount % 2 === 0 || audio.energy > 0.45);

          focal = { x: 0.5, y: 0.5, color: palette.accent };

          // Dyed celluloid base wash (cuts boldly on beats & phrase hits)
          const bgPalette = [palette.bg, '#2b0b2d', '#0b2f28', '#361909', '#0e2144', '#2e1018'];
          ctx.fillStyle = colorPunch && (audio.cues.bassHit || audio.cues.phraseHit)
            ? bgPalette[(frameStep + audio.cues.phraseCount) % bgPalette.length]
            : (audio.cues.treblePulse > 0.65 && colorPunch ? '#f5efe2' : palette.bg);
          ctx.fillRect(0, 0, width, height);

          // Hand-painted translucent marbled ink ribbons & sweeping diagonal brush bands
          const washCount = Math.max(5, Math.round((isBop ? 10 : 6) * brushE * (0.85 + audio.cues.bassPulse * 0.65)));
          for (let i = 0; i < washCount; i++) {
            const x0 = rand() * width;
            const y0 = rand() * height;
            const ang = (rand() - 0.5) * (isBop ? Math.PI : 0.75) + audio.cues.orientationAngle * 0.4;
            const len = width * (0.3 + rand() * 0.6);
            const thick = (isBop ? 16 : 36) + rand() * 52 * (0.55 + audio.energy * 0.95 + audio.cues.midPulse * 0.5);
            const col = i % 3 === 0 ? palette.primary : i % 3 === 1 ? palette.secondary : palette.accent;
            ctx.save();
            ctx.translate(x0, y0);
            ctx.rotate(ang);
            ctx.fillStyle = palette.css(col, isBop ? 0.46 + rand() * 0.36 : 0.28 + rand() * 0.32);
            ctx.fillRect(-len * 0.5, -thick * 0.5, len, thick);
            for (let d = 0; d < 4; d++) {
              const dx = (rand() - 0.5) * len * 0.85;
              ctx.beginPath();
              ctx.arc(dx, (rand() - 0.5) * thick * 0.9, 6 + rand() * 18, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Needle-scratched vibrating white emulsion doodles (surge 2.4x on snare/horn hits!)
          const scratchSurge = 1 + audio.cues.treblePulse * 1.15 + audio.cues.midPulse * 0.8;
          const scratches = Math.max(8, Math.round((isBop ? 22 : 12) * scratchDens * (0.65 + audio.energy * 0.9) * scratchSurge));
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (let s = 0; s < scratches; s++) {
            const sx = rand() * width;
            const sy = rand() * height;
            ctx.strokeStyle = s % 3 === 0 ? '#fffbeb' : s % 3 === 1 ? palette.accent : '#f8fafc';
            ctx.lineWidth = (1.4 + rand() * 2.8) * (1 + audio.cues.treblePulse * 0.5);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            const segs = isBop ? 5 : 4;
            let cx = sx, cy = sy;
            for (let k = 0; k < segs; k++) {
              cx += (rand() - 0.5) * (isBop ? 230 : 140);
              cy += (rand() - 0.5) * (isBop ? 175 : 105);
              ctx.lineTo(cx, cy);
            }
            ctx.stroke();
          }

          // Syncopated bold modernist ink punches pulsing dramatically with beat & brass hits
          const punches = isBop ? 6 : 3;
          for (let p = 0; p < punches; p++) {
            const px = (0.1 + rand() * 0.8) * width;
            const py = (0.12 + rand() * 0.76) * height;
            const r = (22 + rand() * 52) * (0.72 + audio.beatPulse * 0.95 + audio.cues.bassPulse * 0.45);
            ctx.fillStyle = p % 2 === 0 ? palette.accent : palette.primary;
            ctx.beginPath();
            if (p % 2 === 0) {
              ctx.moveTo(px, py - r);
              ctx.lineTo(px + r * 0.88, py + r * 0.78);
              ctx.lineTo(px - r * 0.88, py + r * 0.78);
            } else {
              ctx.arc(px, py, r * 0.7, 0, Math.PI * 2);
            }
            ctx.closePath();
            ctx.fill();
          }
        },
      };
    },
  },

  // 2. Synchromy · Optical Sound Blocks
  {
    meta: {
      id: 'mclaren-synchromy',
      name: 'Synchromy · Optical Sound',
      category: 'mclaren',
      engine: 'canvas2d',
      description: 'Directly inspired by McLaren\'s Synchromy (1971): razor-sharp flat-colored optical soundtrack stripe gratings duplicated across stereo columns in exact pitch rhythm.',
      tags: ['mclaren', 'synchromy', 'optical-sound', 'stripes', 'flat', 'geometric'],
      energyRange: [0.05, 1.0],
      bestFor: ['piano boogie', 'minimalist groove', 'polyrhythm', 'syncopation'],
      interactionHint: 'Click to invert column polarity; move pointer horizontally to bias stereo column split.',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'columns', label: 'Sound Columns', min: 1, max: 11, step: 2, default: 5 },
        { type: 'range', key: 'stripeScale', label: 'Grating Pitch', min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
        { type: 'range', key: 'scrollSpeed', label: 'Film Speed', min: 0.4, max: 2.5, step: 0.1, default: 1.2 },
        { type: 'toggle', key: 'mirrorStereo', label: 'Mirror Stereo', default: true },
        { type: 'toggle', key: 'hueBlocks', label: 'Block Tint Shift', default: true },
      ],
    },
    create2D: () => {
      const history: Array<number[]> = [];
      let invert = false;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#facc15' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, pointer, custom }) {
          const cols = Math.max(1, Math.round(Number(custom.columns ?? 5)));
          const stripeScale = Number(custom.stripeScale ?? 1.0);
          const speed = Number(custom.scrollSpeed ?? 1.2);
          const mirror = custom.mirrorStereo !== false;
          const tintShift = custom.hueBlocks !== false;

          if (pointer.justClicked) invert = !invert;

          // Push latest row of spectrum grating energies into rolling 35mm strip
          const bands = [audio.sub, audio.bass, audio.lowMid, audio.mid, audio.highMid, audio.treble, audio.energy, audio.dominantPitch];
          history.unshift(bands);
          const maxRows = 72;
          if (history.length > maxRows) history.length = maxRows;

          ctx.fillStyle = invert ? '#f4f0e4' : '#0b0c10';
          ctx.fillRect(0, 0, width, height);

          const colW = width / cols;
          const rowH = height / maxRows;
          const swatchCols = [palette.primary, palette.secondary, palette.accent, '#ef4444', '#2dd4bf', '#3b82f6'];
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          for (let c = 0; c < cols; c++) {
            const x0 = c * colW;
            const sym = mirror ? Math.abs(c - Math.floor(cols / 2)) : c;
            const cx = x0 + colW * 0.5;
            const bandIdx = sym % 6;

            for (let r = 0; r < history.length; r++) {
              const row = history[r];
              const energy = row[bandIdx] ?? 0.15;
              const y = r * rowH;

              // Crisp flat rectangular optical soundtrack block
              const blockW = colW * (0.18 + Math.min(0.8, energy * 0.85));
              const phaseShift = Math.floor((r + sceneTime * 6 * speed) / 8);
              const colHex = tintShift
                ? swatchCols[(sym + phaseShift + (invert ? 2 : 0)) % swatchCols.length]
                : swatchCols[sym % swatchCols.length];

              ctx.fillStyle = colHex;
              ctx.fillRect(cx - blockW * 0.5, y, blockW, Math.ceil(rowH + 0.5));

              // Signature Synchromy horizontal pitch grating teeth carved across the block
              const toothCount = Math.max(1, Math.floor((1 + energy * 4) * stripeScale));
              const step = Math.max(2, rowH / toothCount);
              ctx.fillStyle = invert ? '#f4f0e4' : '#0b0c10';
              for (let t = 0; t < toothCount; t += 2) {
                ctx.fillRect(cx - blockW * 0.5, y + t * step, blockW, Math.max(1, step * 0.42));
              }
            }

            // Crisp hairline divider separating each film soundtrack track
            if (c > 0) {
              ctx.strokeStyle = invert ? '#0b0c10' : 'rgba(255,255,255,0.22)';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(x0, 0);
              ctx.lineTo(x0, height);
              ctx.stroke();
            }
          }
        },
      };
    },
  },

  // 3. Lines: Vertical & Horizontal
  {
    meta: {
      id: 'mclaren-lines-vertical-horizontal',
      name: 'Lines: Vertical & Horizontal',
      category: 'mclaren',
      engine: 'canvas2d',
      description: 'Tribute to McLaren & Lambart\'s Lines Vertical (1960) & Lines Horizontal (1962): engraved ruled lines gliding, crossing, and pivoting 90° across breathing color washes.',
      tags: ['mclaren', 'lines-vertical', 'lines-horizontal', 'minimal', 'crisp', 'flat'],
      energyRange: [0.05, 0.85],
      bestFor: ['chamber jazz', 'calm intros', 'ballads', 'modernist backdrop'],
      interactionHint: 'Click to pivot all lines 90° between vertical and horizontal.',
      defaultParams: { palette: 'copper-patina', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'lineCount', label: 'Ruled Lines', min: 6, max: 32, step: 2, default: 16 },
        {
          type: 'select',
          key: 'orientation',
          label: 'Axis',
          default: 'auto-90',
          options: [
            { value: 'auto-90', label: 'Auto 90°' },
            { value: 'vertical', label: 'Vertical' },
            { value: 'horizontal', label: 'Horizontal' },
          ],
        },
        { type: 'range', key: 'lineWeight', label: 'Line Weight', min: 1, max: 6, step: 0.5, default: 2.5 },
        { type: 'toggle', key: 'crossingSet', label: 'Crossing Pairs', default: true },
      ],
    },
    create2D: () => {
      let manualRot = 0;
      let rotSmooth = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f1e3d3' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, dt, pointer, custom }) {
          const count = Math.max(6, Math.round(Number(custom.lineCount ?? 16)));
          const orient = String(custom.orientation ?? 'auto-90');
          const lw = Number(custom.lineWeight ?? 2.5);
          const crossing = custom.crossingSet !== false;

          if (pointer.justClicked) manualRot = 1 - manualRot;
          const targetRot = orient === 'vertical'
            ? 0
            : orient === 'horizontal'
              ? Math.PI * 0.5
              : (((audio.cues.phraseCount + manualRot) % 2) * Math.PI * 0.5);
          rotSmooth += (targetRot - rotSmooth) * Math.min(1, dt * 4.5);

          // Breathing dyed-celluloid solid color wash
          const washPhase = 0.5 + 0.5 * Math.sin(sceneTime * 0.35);
          const bg = mixRgb(palette.bgRgb, palette.secondaryRgb, 0.14 + washPhase * 0.24, 1);
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, width, height);

          // Secondary subtle horizon wash band
          ctx.fillStyle = palette.css(palette.primary, 0.18 + audio.lowMid * 0.14);
          ctx.fillRect(0, height * (0.28 + Math.sin(sceneTime * 0.22) * 0.15), width, height * 0.44);

          const span = Math.hypot(width, height) * 0.85;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.save();
          ctx.translate(width * 0.5, height * 0.5);
          ctx.rotate(rotSmooth);
          ctx.lineCap = 'butt';

          for (let i = 0; i < count; i++) {
            const u = i / Math.max(1, count - 1);
            const sp = audio.spectrum[Math.floor(u * 90)] ?? 0.2;
            const glide = Math.sin(sceneTime * (0.55 + (i % 5) * 0.17) + i * 0.9) * span * 0.36;
            const crossShift = crossing ? Math.cos(sceneTime * 0.4 + i * 0.6) * span * 0.08 : 0;
            const x = glide + crossShift;
            const ySpan = span * (0.38 + sp * 0.22);

            ctx.strokeStyle = i % 3 === 0 ? palette.accent : i % 3 === 1 ? '#f8f4e8' : palette.primary;
            ctx.lineWidth = lw + (i % 4 === 0 ? 1.5 : 0);
            ctx.beginPath();
            ctx.moveTo(x, -ySpan);
            ctx.lineTo(x, ySpan);
            ctx.stroke();

            // Delicate horizontal tie ticks when crossing enabled
            if (crossing && i % 3 === 0) {
              ctx.strokeStyle = palette.css(palette.accent, 0.55);
              ctx.lineWidth = Math.max(1, lw * 0.6);
              ctx.beginPath();
              ctx.moveTo(x - 24 - sp * 40, -glide * 0.4);
              ctx.lineTo(x + 24 + sp * 40, -glide * 0.4);
              ctx.stroke();
            }
          }
          ctx.restore();
        },
      };
    },
  },

  // 4. Blinkity Blank · Strobe Engraving
  {
    meta: {
      id: 'mclaren-blinkity-blank',
      name: 'Blinkity Blank · Persistence',
      category: 'mclaren',
      engine: 'canvas2d',
      description: 'Inspired by McLaren\'s Blinkity Blank (1955): intermittent chalk/emulsion scratches (birds, stars, arrows, arcs) flashing across black frames to trigger persistence of vision.',
      tags: ['mclaren', 'blinkity-blank', 'engraving', 'persistence', 'minimal', 'jazz'],
      energyRange: [0.1, 1.0],
      bestFor: ['drum solo', 'free jazz', 'percussion breaks', 'avant-garde'],
      interactionHint: 'Click to trigger a bright scratched burst cluster at the pointer.',
      defaultParams: { palette: 'monochrome-ink', trail: 0.12, bloom: 0, surfaceFinish: 'film-celluloid' },
      customParams: [
        { type: 'range', key: 'burstRate', label: 'Flash Density', min: 0.2, max: 1.5, step: 0.05, default: 0.85 },
        { type: 'range', key: 'blankFrames', label: 'Blank Ratio', min: 0, max: 0.7, step: 0.05, default: 0.25 },
        { type: 'toggle', key: 'colorBursts', label: 'Color Gels', default: true },
      ],
    },
    create2D: () => {
      let clickBoost = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fef3c7' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, dt, pointer, custom }) {
          const density = Number(custom.burstRate ?? 0.85);
          const blankRatio = Number(custom.blankFrames ?? 0.25);
          const colorGels = custom.colorBursts !== false;

          if (pointer.justClicked) clickBoost = 1.0;
          clickBoost = Math.max(0, clickBoost - dt * 2.5);

          const step = Math.floor(sceneTime * 14);
          const rand = mulberry32(step * 431 + 19);
          focal = { x: 0.5, y: 0.5, color: '#ffffff' };

          // Classic pitch-black emulsion frame
          ctx.fillStyle = '#050506';
          ctx.fillRect(0, 0, width, height);

          // Intermittent blank-frame rhythm (always draw on click / high energy / selftest)
          const skip = rand() < blankRatio && audio.beatPulse < 0.5 && clickBoost < 0.2 && step > 2;
          if (skip) return;

          const count = Math.max(3, Math.round((5 + audio.energy * 10) * density + clickBoost * 6));
          for (let i = 0; i < count; i++) {
            const x = clickBoost > 0.2 && i < 3 ? pointer.x * width + (rand() - 0.5) * 90 : (0.1 + rand() * 0.8) * width;
            const y = clickBoost > 0.2 && i < 3 ? pointer.y * height + (rand() - 0.5) * 90 : (0.12 + rand() * 0.76) * height;
            const r = 18 + rand() * 58 * (0.7 + audio.beatPulse * 0.5);
            const gelCols = ['#f43f5e', '#facc15', '#38bdf8', '#2dd4bf', '#ffffff'];
            ctx.strokeStyle = colorGels ? gelCols[Math.floor(rand() * gelCols.length)] : '#f8fafc';
            ctx.lineWidth = 2.0 + rand() * 2.2;
            ctx.lineCap = 'round';
            const kind = Math.floor(rand() * 4);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rand() * Math.PI * 2);
            ctx.beginPath();
            if (kind === 0) {
              // Stylised McLaren bird-wing chevron
              ctx.moveTo(-r, r * 0.25); ctx.quadraticCurveTo(-r * 0.3, -r * 0.5, 0, 0);
              ctx.quadraticCurveTo(r * 0.3, -r * 0.5, r, r * 0.25);
            } else if (kind === 1) {
              // Etched jazz starburst
              for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2;
                ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
              }
            } else if (kind === 2) {
              // Energetic scratched ellipse loop
              ctx.ellipse(0, 0, r * 0.8, r * 0.36, 0, 0, Math.PI * 1.75);
            } else {
              // Darting zig-zag lightning needle
              ctx.moveTo(-r * 0.8, 0); ctx.lineTo(-r * 0.2, -r * 0.3); ctx.lineTo(r * 0.2, r * 0.3); ctx.lineTo(r * 0.8, 0);
            }
            ctx.stroke();
            ctx.restore();
          }
        },
      };
    },
  },

  // 5. Dots & Loops · Drawn Sound
  {
    meta: {
      id: 'mclaren-dots-and-loops',
      name: 'Dots & Loops · Drawn Sound',
      category: 'mclaren',
      engine: 'canvas2d',
      description: 'Inspired by McLaren\'s Dots (1940) & Loops (1940): playful hand-inked bouncing dots and morphing ribbons synced directly to a visible optical soundtrack strip.',
      tags: ['mclaren', 'dots', 'loops', 'drawn-sound', 'playful', 'flat'],
      energyRange: [0.05, 0.9],
      bestFor: ['playful swing', 'scat vocals', 'bass & snare', 'minimal'],
      interactionHint: 'Click to bounce a fresh painted dot into the frame.',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.08, bloom: 0, surfaceFinish: 'plotter-paper' },
      customParams: [
        { type: 'range', key: 'dotCount', label: 'Ink Dots', min: 4, max: 24, step: 2, default: 12 },
        { type: 'range', key: 'loopCount', label: 'Ribbon Loops', min: 2, max: 8, step: 1, default: 4 },
        { type: 'toggle', key: 'showSoundStrip', label: 'Sound Strip', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1940);
      const dots = Array.from({ length: 24 }, (_, i) => ({
        x: 0.2 + rand() * 0.7,
        y: 0.2 + rand() * 0.6,
        vx: (rand() - 0.5) * 0.35,
        vy: (rand() - 0.5) * 0.35,
        r: 12 + rand() * 20,
        colIdx: i % 3,
      }));
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f87171' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const dotCount = Math.min(24, Math.round(Number(custom.dotCount ?? 12)));
          const loopCount = Math.max(2, Math.round(Number(custom.loopCount ?? 4)));
          const showStrip = custom.showSoundStrip !== false;

          // Warm cream archival film base
          ctx.fillStyle = '#181410';
          ctx.fillRect(0, 0, width, height);

          // Visible drawn optical soundtrack strip along left edge
          const stripX = showStrip ? 72 : 0;
          if (showStrip) {
            ctx.fillStyle = '#09090b';
            ctx.fillRect(14, 0, 48, height);
            ctx.fillStyle = '#fef3c7';
            for (let y = 0; y < height; y += 5) {
              const sp = Math.abs(audio.waveform[Math.floor((y / height) * 200) % 256] ?? 0);
              const w = 4 + sp * 34;
              ctx.fillRect(38 - w * 0.5, y, w, 3.5);
            }
          }

          // Flowing hand-inked Lissajous loops
          for (let l = 0; l < loopCount; l++) {
            const cx = stripX + (width - stripX) * 0.5;
            const cy = height * 0.5;
            const rx = (width - stripX) * (0.18 + l * 0.06);
            const ry = height * (0.18 + l * 0.055);
            ctx.strokeStyle = l % 2 === 0 ? palette.primary : palette.accent;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            for (let i = 0; i <= 72; i++) {
              const a = (i / 72) * Math.PI * 2;
              const x = cx + Math.cos(a * (l + 2) + sceneTime * 0.8) * rx * 0.65 + Math.cos(a) * rx * 0.35;
              const y = cy + Math.sin(a * (l + 1) - sceneTime * 0.65) * ry * (0.65 + audio.mid * 0.3);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
          }

          // Bouncing painted dots
          for (let i = 0; i < dotCount; i++) {
            const d = dots[i];
            d.x += d.vx * dt * params.speed * (0.7 + audio.energy * 0.9);
            d.y += d.vy * dt * params.speed * (0.7 + audio.energy * 0.9);
            if (d.x < 0.14 || d.x > 0.94) d.vx *= -1;
            if (d.y < 0.1 || d.y > 0.9) d.vy *= -1;
            const px = (d.x) * width;
            const py = (d.y) * height;
            const rr = d.r * (0.85 + audio.beatPulse * 0.42);
            ctx.fillStyle = d.colIdx === 0 ? palette.primary : d.colIdx === 1 ? palette.secondary : palette.accent;
            ctx.beginPath();
            ctx.ellipse(px, py, rr, rr * (0.88 + Math.sin(sceneTime * 5 + i) * 0.12), sceneTime + i, 0, Math.PI * 2);
            ctx.fill();
            if (i === 0) focal = { x: d.x, y: d.y, color: palette.accent };
          }
          if (pointer.justClicked) {
            dots[0].x = pointer.x;
            dots[0].y = pointer.y;
          }
        },
      };
    },
  },

  // 6. Pas de Deux · Optical Step-Print
  {
    meta: {
      id: 'mclaren-pas-de-deux',
      name: 'Pas de Deux · Optical Echoes',
      category: 'mclaren',
      engine: 'canvas2d',
      description: 'Tribute to Norman McLaren\'s Pas de deux (1968): stark high-contrast monochrome rim-lit duet figures trailing crystalline step-printed optical afterimages.',
      tags: ['mclaren', 'pas-de-deux', 'optical-printer', 'ballet', 'monochrome', 'echoes'],
      energyRange: [0.05, 0.8],
      bestFor: ['slow ballad', 'adagio', 'solo piano', 'dramatic spotlight'],
      interactionHint: 'Move pointer to guide the graceful duet arc; click to trigger a mirrored leap.',
      defaultParams: { palette: 'monochrome-ink', trail: 0, bloom: 0 },
      customParams: [
        { type: 'range', key: 'echoCount', label: 'Optical Echoes', min: 4, max: 20, step: 2, default: 12 },
        { type: 'range', key: 'echoLag', label: 'Step-Print Lag', min: 0.04, max: 0.28, step: 0.02, default: 0.12 },
        { type: 'range', key: 'contrast', label: 'Rim Contrast', min: 0.4, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'toggle', key: 'duoMirror', label: 'Duet Symmetry', default: true },
      ],
    },
    create2D: () => {
      let leap = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.48, color: '#ffffff' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, dt, pointer, custom }) {
          const echoes = Math.max(4, Math.round(Number(custom.echoCount ?? 12)));
          const lag = Number(custom.echoLag ?? 0.12);
          const contrast = Number(custom.contrast ?? 1.0);
          const duo = custom.duoMirror !== false;

          if (pointer.justClicked || audio.cues.phraseHit) leap = 1.0;
          leap = Math.max(0, leap - dt * 0.9);

          ctx.fillStyle = '#030305';
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.56;
          focal = { x: 0.5, y: 0.48, color: '#ffffff' };

          const drawDancer = (t: number, side: number, alpha: number) => {
            const sway = Math.sin(t * 1.15) * (width * 0.11 + (pointer.x - 0.5) * width * 0.16);
            const lift = Math.abs(Math.sin(t * 0.9)) * (45 + leap * 55 + audio.energy * 30);
            const x = cx + side * (58 + sway * 0.55);
            const y = cy - lift;
            const armAng = Math.sin(t * 1.7) * 0.9 - 0.4;

            ctx.save();
            ctx.translate(x, y);
            ctx.scale(side, 1);
            ctx.strokeStyle = palette.css('#f8fafc', clamp(alpha * contrast, 0.04, 0.95));
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';

            // Stylized high-contrast rim-lit silhouette curves (head, torso arc, raised arms, arabesque legs)
            ctx.beginPath();
            ctx.arc(0, -102, 13, 0, Math.PI * 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, -86);
            ctx.quadraticCurveTo(18, -35, 0, 12);
            ctx.stroke();

            // Expressive arms
            ctx.beginPath();
            ctx.moveTo(4, -74);
            ctx.quadraticCurveTo(42, -98 + armAng * 35, 78, -118 + armAng * 48);
            ctx.moveTo(-2, -74);
            ctx.quadraticCurveTo(-36, -62, -62, -32 - armAng * 25);
            ctx.stroke();

            // Graceful arabesque legs
            ctx.beginPath();
            ctx.moveTo(0, 12);
            ctx.quadraticCurveTo(-12, 68, -6, 122);
            ctx.moveTo(0, 12);
            ctx.quadraticCurveTo(44, 42, 82 + Math.sin(t * 1.4) * 22, 62 - lift * 0.3);
            ctx.stroke();
            ctx.restore();
          };

          for (let e = echoes - 1; e >= 0; e--) {
            const t = sceneTime - e * lag;
            const alpha = e === 0 ? 0.98 : (1 - e / echoes) * 0.38;
            drawDancer(t, 1, alpha);
            if (duo) drawDancer(t, -1, alpha);
          }
        },
      };
    },
  },
];
