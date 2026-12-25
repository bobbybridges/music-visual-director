import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb } from './helpers2d';

export const CAT20_WHITNEY: SceneDefinition[] = [
  // 1. Permutations · 1968 IBM 360
  {
    meta: {
      id: 'whitney-permutations',
      name: 'Permutations · 1968 IBM 360',
      category: 'whitney',
      engine: 'canvas2d',
      description: 'Authentic tribute to John Whitney\'s Permutations (1968): hundreds of crisp points orbiting in differential harmonic motion, drifting from chaos into exact rose-curve resonance.',
      tags: ['whitney', 'permutations', 'differential-motion', 'rose-curve', 'ibm', 'math', 'crisp'],
      energyRange: [0.05, 1.0],
      bestFor: ['modal jazz', 'quartet groove', 'hypnotic showcase', 'visual music'],
      interactionHint: 'Move pointer horizontally to scrub the differential ratio; click to lock a whole-number chord.',
      defaultParams: { palette: 'cosmic-violet', trail: 0.14, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'dotCount', label: 'Harmonic Dots', min: 60, max: 280, step: 20, default: 180 },
        { type: 'range', key: 'harmonicSpan', label: 'Ratio Speed', min: 0.4, max: 2.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'roseRatio', label: 'Rose Petals', min: 2, max: 9, step: 1, default: 5 },
        {
          type: 'select',
          key: 'dotStyle',
          label: 'Dot Shape',
          default: 'crisp-dot',
          options: [
            { value: 'crisp-dot', label: 'Crisp Dot' },
            { value: 'diamond', label: 'Diamond' },
            { value: 'ring', label: 'Ring' },
          ],
        },
        { type: 'toggle', key: 'showRatioHud', label: 'RD Ratio HUD', default: true },
      ],
    },
    create2D: () => {
      let lockedStep = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#38bdf8' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          const count = Math.max(60, Math.min(280, Math.round(Number(custom.dotCount ?? 180))));
          const span = Number(custom.harmonicSpan ?? 1.0);
          const baseRoseK = Math.max(2, Math.round(Number(custom.roseRatio ?? 5)));
          const roseK = 3 + ((baseRoseK - 3 + audio.cues.phraseCount) % 7);
          const style = String(custom.dotStyle ?? 'crisp-dot');
          const hudOn = custom.showRatioHud !== false;

          if (pointer.justClicked || audio.cues.phraseHit) lockedStep = (lockedStep + 1) % 6;

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const R = Math.min(width, height) * 0.42 * params.scale * (1 + audio.cues.bassPulse * 0.16);
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          // Core John Whitney differential ratio step (RD) surging on beats
          const rd = (sceneTime * 0.2 * span + (pointer.x - 0.5) * 0.65 + lockedStep * 0.25 + audio.cues.midPulse * 0.08) * audio.cues.orientationSign;

          const coords: Array<[number, number]> = [];
          for (let i = 0; i < count; i++) {
            const u = i / count;
            const theta = i * rd;
            const r = R * Math.cos(roseK * u * Math.PI * 2 + sceneTime * 0.35) * (0.76 + audio.energy * 0.38);
            coords.push([cx + Math.cos(theta + u * Math.PI * 2) * r, cy + Math.sin(theta + u * Math.PI * 2) * r]);
          }

          // Luminous resonant chord web linking harmonic pairs on bass/mid hits
          const chordAlpha = Math.max(audio.cues.bassPulse, audio.cues.midPulse) * 0.55;
          if (chordAlpha > 0.08) {
            ctx.save();
            ctx.strokeStyle = palette.css(palette.accent, chordAlpha);
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            const stride = 7 + (audio.cues.phraseCount % 11);
            for (let i = 0; i < count; i += 2) {
              const a = coords[i];
              const b = coords[(i + stride) % count];
              ctx.moveTo(a[0], a[1]);
              ctx.lineTo(b[0], b[1]);
            }
            ctx.stroke();
            ctx.restore();
          }

          for (let i = 0; i < count; i++) {
            const u = i / count;
            const [x, y] = coords[i];

            const col = mixRgb(palette.primaryRgb, palette.accentRgb, u, 0.95);
            const sz = 2.8 + audio.beatPulse * 2.8 + audio.cues.treblePulse * 1.8;
            ctx.fillStyle = col;
            ctx.strokeStyle = col;
            if (style === 'diamond') {
              ctx.beginPath();
              ctx.moveTo(x, y - sz); ctx.lineTo(x + sz, y); ctx.lineTo(x, y + sz); ctx.lineTo(x - sz, y);
              ctx.closePath(); ctx.fill();
            } else if (style === 'ring') {
              ctx.lineWidth = 1.25;
              ctx.beginPath(); ctx.arc(x, y, sz * 1.35, 0, Math.PI * 2); ctx.stroke();
            } else {
              ctx.beginPath(); ctx.arc(x, y, sz, 0, Math.PI * 2); ctx.fill();
            }
          }

          if (hudOn) {
            ctx.fillStyle = palette.css(palette.accent, 0.72);
            ctx.font = '600 10.5px "JetBrains Mono", monospace';
            ctx.fillText(`WHITNEY PERMUTATIONS · RD = ${rd.toFixed(4)} · K = ${roseK}`, 24, height - 24);
          }
        },
      };
    },
  },

  // 2. Arabesque · 1975 Digital Harmony
  {
    meta: {
      id: 'whitney-arabesque',
      name: 'Arabesque · 1975',
      category: 'whitney',
      engine: 'canvas2d',
      description: 'Homage to John Whitney\'s crowning masterpiece Arabesque (1975): jewel-toned differential curve points blooming into Islamic/floral star symmetries and flowing calligraphic ribbons.',
      tags: ['whitney', 'arabesque', 'floral', 'symmetry', 'calligraphy', 'digital-harmony'],
      energyRange: [0.05, 0.95],
      bestFor: ['eastern modal jazz', 'lush ballads', 'ambient climax', 'projection centerpiece'],
      interactionHint: 'Move pointer vertically to adjust star bloom depth.',
      defaultParams: { palette: 'golden-brass', trail: 0.25, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'curvePoints', label: 'Ribbon Points', min: 80, max: 260, step: 20, default: 160 },
        { type: 'range', key: 'symmetryFold', label: 'Star Symmetry', min: 3, max: 12, step: 1, default: 8 },
        {
          type: 'select',
          key: 'bloomMode',
          label: 'Bloom Mode',
          default: 'floral-star',
          options: [
            { value: 'floral-star', label: 'Floral Star' },
            { value: 'calligraphy', label: 'Calligraphy' },
            { value: 'mandala-wave', label: 'Mandala Wave' },
          ],
        },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fde047' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          const pts = Math.max(80, Math.min(260, Math.round(Number(custom.curvePoints ?? 160))));
          const sym = Math.max(3, Math.round(Number(custom.symmetryFold ?? 8)));
          const mode = String(custom.bloomMode ?? 'floral-star');
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const R = Math.min(width, height) * 0.4 * params.scale * (1 + audio.cues.bassPulse * 0.18);
          const bloomDepth = 0.18 + (1 - pointer.y) * 0.45 + audio.mid * 0.34 + audio.cues.midPulse * 0.22;

          ctx.save();
          ctx.translate(cx, cy);
          const whip = audio.cues.phraseCount * 0.35;
          for (let pass = 0; pass < 2; pass++) {
            const scalePass = pass === 0 ? 1.0 : (0.58 + audio.cues.midPulse * 0.28);
            const dir = pass === 0 ? 1 : -1;
            const alphaPass = pass === 0 ? 0.95 : (0.35 + audio.cues.midPulse * 0.5);
            ctx.globalAlpha = alphaPass;
            for (let f = 0; f < sym; f++) {
              ctx.save();
              ctx.rotate((f / sym) * Math.PI * 2 + (sceneTime * 0.14 * audio.cues.orientationSign + whip) * dir);
              ctx.strokeStyle = f % 2 === 0 ? (pass === 0 ? palette.primary : palette.secondary) : palette.accent;
              ctx.lineWidth = pass === 0 ? (1.6 + audio.cues.bassPulse * 1.2) : 1.1;
              ctx.beginPath();
              for (let i = 0; i <= pts; i++) {
                const u = i / pts;
                const phase = sceneTime * (0.85 * dir);
                const r = (mode === 'calligraphy'
                  ? R * (0.2 + u * 0.8) * (0.68 + Math.sin(u * Math.PI * 6 + phase) * bloomDepth)
                  : mode === 'mandala-wave'
                    ? R * (0.32 + Math.cos(u * Math.PI * 4 - phase) * 0.38 + bloomDepth * 0.35)
                    : R * (0.18 + Math.sin(u * Math.PI) * (0.6 + bloomDepth * Math.sin(u * sym * Math.PI + phase)))) * scalePass;
                const a = u * Math.PI * (mode === 'floral-star' ? 1.45 : 2.0) + Math.sin(phase * 0.7) * 0.34;
                const x = Math.cos(a) * r;
                const y = Math.sin(a) * r;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.stroke();

              // Crisp jewel beads sparking on treble hits
              if (pass === 0) {
                for (let b = 0; b < 8; b++) {
                  const bu = (b + 0.5) / 8;
                  const br = R * (0.25 + bu * 0.68);
                  const ba = bu * Math.PI * 1.45 + Math.sin(sceneTime * 0.6 + b) * 0.28;
                  ctx.fillStyle = b % 2 === 0 ? palette.accent : palette.secondary;
                  ctx.beginPath();
                  ctx.arc(Math.cos(ba) * br, Math.sin(ba) * br, 2.8 + audio.cues.treblePulse * 4.2, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
              ctx.restore();
            }
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        },
      };
    },
  },

  // 3. Matrix III · 1972 Minimal Lines
  {
    meta: {
      id: 'whitney-matrix-iii',
      name: 'Matrix III · 1972',
      category: 'whitney',
      engine: 'canvas2d',
      description: 'Tribute to John Whitney\'s Matrix III (score by Terry Riley): crisp flat nested triangles, hexagons, and squares streaming along harmonic Lissajous rails.',
      tags: ['whitney', 'matrix-iii', 'terry-riley', 'minimal', 'triangles', 'hexagons', 'crisp'],
      energyRange: [0.05, 0.9],
      bestFor: ['minimalist groove', 'piano vamp', 'hypnotic concert visual'],
      defaultParams: { palette: 'blue-note', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'elementCount', label: 'Elements', min: 16, max: 72, step: 4, default: 36 },
        {
          type: 'select',
          key: 'elementShape',
          label: 'Shape',
          default: 'hexagon',
          options: [
            { value: 'triangle', label: 'Triangle' },
            { value: 'hexagon', label: 'Hexagon' },
            { value: 'square', label: 'Square' },
            { value: 'line-pair', label: 'Line Pair' },
          ],
        },
        {
          type: 'select',
          key: 'railMode',
          label: 'Rail Path',
          default: 'lissajous',
          options: [
            { value: 'lissajous', label: 'Lissajous' },
            { value: 'horizon-wave', label: 'Horizon' },
            { value: 'spiral', label: 'Spiral' },
          ],
        },
        { type: 'range', key: 'lineWeight', label: 'Stroke Weight', min: 1, max: 4, step: 0.25, default: 1.8 },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f8fafc' };
      const drawPoly = (ctx: CanvasRenderingContext2D, r: number, sides: number) => {
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
          const a = (i / sides) * Math.PI * 2 - Math.PI * 0.5;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.stroke();
      };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, custom }) {
          const count = Math.max(16, Math.round(Number(custom.elementCount ?? 36)));
          const shapes = ['hexagon', 'triangle', 'square'];
          const baseShape = String(custom.elementShape ?? 'hexagon');
          const shape = baseShape === 'line-pair' ? 'line-pair' : shapes[(shapes.indexOf(baseShape) + audio.cues.phraseCount + 3) % shapes.length];
          const rail = String(custom.railMode ?? 'lissajous');
          const lw = Number(custom.lineWeight ?? 1.8);
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = '#07090e';
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const rx = width * (0.34 + audio.cues.bassPulse * 0.08);
          const ry = height * (0.32 + audio.cues.midPulse * 0.08);

          for (let i = 0; i < count; i++) {
            const u = i / count;
            const t = sceneTime * 0.78 * params.speed + u * Math.PI * 2;
            let x = cx, y = cy;
            if (rail === 'horizon-wave') {
              x = width * (0.08 + u * 0.84);
              y = cy + Math.sin(t * 2.2) * ry * (0.72 + audio.energy * 0.35);
            } else if (rail === 'spiral') {
              const sr = Math.min(width, height) * (0.06 + u * 0.42);
              x = cx + Math.cos(t * 2.8) * sr;
              y = cy + Math.sin(t * 2.8) * sr;
            } else {
              x = cx + Math.sin(t * 2.0 + audio.cues.midPulse * 0.35) * rx;
              y = cy + Math.sin(t * 3.0 + 0.4) * ry;
            }

            const size = (16 + Math.abs(Math.sin(t)) * 62) * (0.72 + audio.energy * 0.55 + audio.cues.bassPulse * 0.42 + audio.cues.midPulse * 0.3);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(t * 0.95 * audio.cues.orientationSign + audio.cues.phraseCount * 0.5);
            ctx.strokeStyle = audio.cues.treblePulse > 0.5 && i % 4 === 0 ? '#ffffff' : mixRgb(palette.primaryRgb, palette.accentRgb, u, 0.92);
            ctx.lineWidth = lw * (1 + audio.cues.treblePulse * 0.55);
            if (shape === 'triangle') drawPoly(ctx, size, 3);
            else if (shape === 'square') drawPoly(ctx, size, 4);
            else if (shape === 'line-pair') {
              ctx.beginPath();
              ctx.moveTo(-size, -8); ctx.lineTo(size, -8);
              ctx.moveTo(-size, 8); ctx.lineTo(size, 8);
              ctx.stroke();
            } else {
              drawPoly(ctx, size, 6);
            }
            ctx.restore();
          }
        },
      };
    },
  },

  // 4. Catalog · 1961 Mechanical Cam
  {
    meta: {
      id: 'whitney-catalog-analog',
      name: 'Catalog · 1961 Mechanical Cam',
      category: 'whitney',
      engine: 'canvas2d',
      description: 'Analog mechanical-computer curves inspired by Whitney\'s Catalog (1961) & Vertigo title geometry: stacked elliptical Lissajous envelopes and gear-ratio rosettes.',
      tags: ['whitney', 'catalog', 'vertigo', 'analog', 'rosette', 'crisp', 'spiral'],
      energyRange: [0.05, 0.95],
      bestFor: ['film noir jazz', 'mystery intro', 'solo trumpet'],
      defaultParams: { palette: 'solar-flare', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'camRatioA', label: 'Cam Ratio A', min: 1, max: 9, step: 1, default: 3 },
        { type: 'range', key: 'camRatioB', label: 'Cam Ratio B', min: 1, max: 9, step: 1, default: 5 },
        { type: 'range', key: 'envelopeLayers', label: 'Cam Layers', min: 6, max: 28, step: 2, default: 16 },
        { type: 'range', key: 'slitScanShift', label: 'Phase Twist', min: 0, max: 1.5, step: 0.05, default: 0.72 },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fde047' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, custom }) {
          const rA = Math.max(1, Math.round(Number(custom.camRatioA ?? 3)));
          const rB = Math.max(1, Math.round(Number(custom.camRatioB ?? 5)));
          const layers = Math.max(6, Math.round(Number(custom.envelopeLayers ?? 16)));
          const twist = Number(custom.slitScanShift ?? 0.72);
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const R = Math.min(width, height) * 0.4 * params.scale;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.lineWidth = 1.25;
          for (let l = 0; l < layers; l++) {
            const u = l / Math.max(1, layers - 1);
            const scale = 0.25 + u * 0.78;
            const phase = sceneTime * 0.35 + u * twist * Math.PI * 0.85;
            ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, u, 0.45 + u * 0.5);
            ctx.beginPath();
            for (let i = 0; i <= 140; i++) {
              const t = (i / 140) * Math.PI * 2;
              const x = Math.cos(t * rA + phase) * R * scale * (0.9 + audio.cues.bassPulse * 0.08);
              const y = Math.sin(t * rB - phase * 0.6) * R * scale * (0.85 + audio.mid * 0.14);
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
          }
          ctx.restore();
        },
      };
    },
  },

  // 5. Digital Harmony · Differential Chords
  {
    meta: {
      id: 'whitney-digital-harmony-chord',
      name: 'Digital Harmony · Chords',
      category: 'whitney',
      engine: 'canvas2d',
      description: 'Pure visualization of John Whitney\'s Digital Harmony (1980): harmonic voices traveling at exact integer speed multiples 1x, 2x, 3x… aligning into crisp visual chords at every rational fraction.',
      tags: ['whitney', 'digital-harmony', 'chords', 'harmonic-ratios', 'math', 'minimal'],
      energyRange: [0.05, 0.9],
      bestFor: ['harmonic study', 'modern jazz', 'clean stage projection'],
      defaultParams: { palette: 'arctic-aurora', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'voices', label: 'Harmonic Voices', min: 12, max: 64, step: 4, default: 32 },
        {
          type: 'select',
          key: 'layout',
          label: 'Layout',
          default: 'polar-ring',
          options: [
            { value: 'polar-ring', label: 'Polar Ring' },
            { value: 'horizontal-staff', label: 'Horizontal Staff' },
            { value: 'dual-lattice', label: 'Dual Lattice' },
          ],
        },
        { type: 'toggle', key: 'showHarmonicMarkers', label: 'Fraction Ticks', default: true },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#c4b5fd' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, custom }) {
          const voices = Math.max(12, Math.round(Number(custom.voices ?? 32)));
          const layout = String(custom.layout ?? 'polar-ring');
          const ticksOn = custom.showHarmonicMarkers !== false;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const baseClock = sceneTime * 0.28 * audio.cues.orientationSign;
          const cx = width * 0.5;
          const cy = height * 0.5;

          if (layout === 'horizontal-staff') {
            const padX = width * 0.08;
            const spanW = width - padX * 2;
            const topY = height * 0.14;
            const spanH = height * 0.72;
            for (let v = 0; v < voices; v++) {
              const u = v / Math.max(1, voices - 1);
              const y = topY + u * spanH;
              const phase = (v + 1) * baseClock;
              const x = padX + (0.5 + 0.5 * Math.sin(phase)) * spanW;
              if (ticksOn) {
                ctx.strokeStyle = palette.css(palette.primary, 0.15);
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(padX, y); ctx.lineTo(padX + spanW, y); ctx.stroke();
              }
              ctx.fillStyle = mixRgb(palette.primaryRgb, palette.accentRgb, u, 0.95);
              ctx.beginPath(); ctx.arc(x, y, 4.5 + audio.beatPulse * 2, 0, Math.PI * 2); ctx.fill();
            }
          } else {
            const maxR = Math.min(width, height) * 0.42;
            if (ticksOn) {
              ctx.strokeStyle = palette.css(palette.accent, 0.22);
              ctx.lineWidth = 1;
              [0, 1, 2, 3, 4, 5].forEach((k) => {
                const a = (k / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
                ctx.stroke();
              });
            }
            for (let v = 0; v < voices; v++) {
              const u = (v + 1) / voices;
              const r = maxR * (0.14 + u * 0.84);
              const a = (v + 1) * baseClock;
              ctx.strokeStyle = palette.css(palette.primary, 0.22);
              ctx.lineWidth = 0.8;
              ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

              const px = cx + Math.cos(a) * r;
              const py = cy + Math.sin(a) * r;
              ctx.fillStyle = mixRgb(palette.primaryRgb, palette.accentRgb, u, 0.95);
              ctx.beginPath(); ctx.arc(px, py, 4.2 + audio.beatPulse * 1.8, 0, Math.PI * 2); ctx.fill();

              if (layout === 'dual-lattice') {
                const qx = cx - Math.cos(a) * r;
                const qy = cy - Math.sin(a) * r;
                ctx.fillStyle = palette.secondary;
                ctx.beginPath(); ctx.arc(qx, qy, 3.2, 0, Math.PI * 2); ctx.fill();
              }
            }
          }
        },
      };
    },
  },
];
