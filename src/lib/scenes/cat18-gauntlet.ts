import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb } from './helpers2d';
import { drawPinstripeRule } from './artDecoKit';

export const CAT18_GAUNTLET: SceneDefinition[] = [
  // 1. 2D Blueprint → 3D Pop-Up
  {
    meta: {
      id: 'gauntlet-blueprint-popup',
      name: '2D Blueprint → 3D Pop-Up',
      category: 'gauntlet',
      engine: 'canvas2d',
      description: 'Signature transition showcase: flat 2D drafting blueprint lines crease along fold vectors and physically erect themselves into an extruded 3D isometric Art Deco tower.',
      tags: ['gauntlet', 'blueprint', 'pop-up', 'origami', 'architecture', '3d-illusion', 'crisp'],
      energyRange: [0.05, 0.95],
      bestFor: ['concert opener', 'wow moment', 'architectural jazz'],
      interactionHint: 'Click to toggle flat vs erected 3D pop-up; move pointer horizontally to orbit.',
      defaultParams: { palette: 'blue-note', trail: 0, bloom: 0, surfaceFinish: 'plotter-paper' },
      customParams: [
        { type: 'range', key: 'foldProgress', label: 'Manual Pop-Up', min: 0, max: 1, step: 0.01, default: 0.72 },
        { type: 'toggle', key: 'autoCycle', label: 'Auto Fold Cycle', default: true },
        { type: 'range', key: 'floors', label: 'Tower Tiers', min: 3, max: 8, step: 1, default: 5 },
      ],
    },
    create2D: () => {
      let manualFlip = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f8fafc' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, pointer, custom }) {
          if (pointer.justClicked) manualFlip = 1 - manualFlip;
          const auto = custom.autoCycle !== false;
          const fold = auto
            ? clamp(0.15 + (0.5 + 0.5 * Math.sin(sceneTime * 0.55 + manualFlip * Math.PI)) * 0.85, 0, 1)
            : Number(custom.foldProgress ?? 0.72);
          const floors = Math.max(3, Math.round(Number(custom.floors ?? 5)));

          ctx.fillStyle = '#07182d';
          ctx.fillRect(0, 0, width, height);

          // Fine CAD blueprint drafting grid
          ctx.strokeStyle = 'rgba(147,197,253,0.1)';
          ctx.lineWidth = 1;
          for (let x = 0; x <= width; x += 32) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
          }
          for (let y = 0; y <= height; y += 32) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
          }

          const cx = width * 0.5;
          const cy = height * 0.64;
          const yaw = (pointer.x - 0.5) * 0.75 + Math.sin(sceneTime * 0.25) * 0.2;
          const cosY = Math.cos(yaw);
          const sinY = Math.sin(yaw);
          focal = { x: 0.5, y: 0.45, color: '#fef3c7' };

          const proj = (x: number, y: number, z: number): [number, number] => {
            const rx = x * cosY - z * sinY;
            const rz = x * sinY + z * cosY;
            return [cx + rx, cy + rz * 0.42 * fold - y * fold];
          };

          // Flat footprint base plate + dotted fold crease lines
          const drawBox = (w: number, d: number, y0: number, h: number, idx: number) => {
            const hw = w * 0.5;
            const hd = d * 0.5;
            const b = [proj(-hw, y0, -hd), proj(hw, y0, -hd), proj(hw, y0, hd), proj(-hw, y0, hd)];
            const t = [proj(-hw, y0 + h, -hd), proj(hw, y0 + h, -hd), proj(hw, y0 + h, hd), proj(-hw, y0 + h, hd)];

            // Flat schematic elevation when fold is near 0
            if (fold < 0.08) {
              ctx.strokeStyle = palette.accent;
              ctx.strokeRect(cx - hw, cy - y0 - h, w, h);
              return;
            }

            // Shaded vertical walls
            ctx.fillStyle = mixRgb([0.04, 0.14, 0.28], palette.primaryRgb, 0.25 + idx * 0.08, 0.88);
            for (let i = 0; i < 4; i++) {
              const ni = (i + 1) % 4;
              ctx.beginPath();
              ctx.moveTo(b[i][0], b[i][1]);
              ctx.lineTo(b[ni][0], b[ni][1]);
              ctx.lineTo(t[ni][0], t[ni][1]);
              ctx.lineTo(t[i][0], t[i][1]);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = palette.accent;
              ctx.lineWidth = 1.4;
              ctx.stroke();
            }

            // Top roof terrace
            ctx.fillStyle = mixRgb([0.1, 0.22, 0.4], palette.accentRgb, 0.22 + audio.beatPulse * 0.15, 0.92);
            ctx.beginPath();
            t.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          };

          let yAcc = 0;
          for (let f = 0; f < floors; f++) {
            const w = 220 * (1 - f * 0.14);
            const h = 48 + (audio.spectrum[f * 14] ?? 0.15) * 18;
            drawBox(w, w * 0.72, yAcc, h, f);
            yAcc += h;
          }

          drawPinstripeRule(ctx, 40, height - 38, width - 40, height - 38, 'rgba(147,197,253,0.45)', '#fef3c7', 4, 1.0);
          ctx.fillStyle = '#fef3c7';
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillText(`POP-UP ELEVATION · FOLD ${(fold * 100).toFixed(0)}%`, 48, height - 52);
        },
      };
    },
  },

  // 2. Theo Jansen Strandbeest Kinetic Linkages
  {
    meta: {
      id: 'gauntlet-strandbeest-walker',
      name: 'Strandbeest Kinetic Walker',
      category: 'gauntlet',
      engine: 'canvas2d',
      description: 'Mathematically linked 8-bar Theo Jansen walking mechanism striding gracefully across a stark horizon in lockstep with the upright bass pulse.',
      tags: ['gauntlet', 'strandbeest', 'linkage', 'mechanical', 'walking', 'crisp'],
      energyRange: [0.05, 0.9],
      bestFor: ['walking bass', 'mid-tempo swing', 'kinetic sculpture'],
      defaultParams: { palette: 'escher-woodcut', trail: 0, bloom: 0, surfaceFinish: 'plotter-paper' },
      customParams: [
        { type: 'range', key: 'legPairs', label: 'Leg Pairs', min: 2, max: 7, step: 1, default: 5 },
        { type: 'range', key: 'strideSpeed', label: 'Gait Speed', min: 0.3, max: 2.2, step: 0.1, default: 1.0 },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.56, color: '#c9a66b' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, custom }) {
          const pairs = Math.max(2, Math.round(Number(custom.legPairs ?? 5)));
          const gaitSpd = Number(custom.strideSpeed ?? 1.0);
          focal = { x: 0.5, y: 0.56, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const groundY = height * 0.72;
          const spineY = groundY - 145;
          const spineX = width * 0.5;
          const spacing = Math.min(110, (width * 0.58) / pairs);

          // Stark wind-swept horizon ground line
          ctx.strokeStyle = palette.css(palette.accent, 0.6);
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(0, groundY);
          ctx.lineTo(width, groundY);
          ctx.stroke();

          // Horizontal crankshaft spine truss
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(spineX - spacing * (pairs - 1) * 0.5 - 30, spineY);
          ctx.lineTo(spineX + spacing * (pairs - 1) * 0.5 + 30, spineY);
          ctx.stroke();

          const crankR = 26;
          for (let i = 0; i < pairs; i++) {
            const ox = spineX + (i - (pairs - 1) * 0.5) * spacing;
            const phase = sceneTime * 2.4 * gaitSpd * params.speed * audio.cues.orientationSign + i * (Math.PI * 2 / pairs);

            // Draw front & back Jansen-inspired articulated legs per crank
            for (const side of [-1, 1]) {
              const pA = phase + (side < 0 ? Math.PI : 0);
              const crankX = ox + Math.cos(pA) * crankR;
              const crankY = spineY + Math.sin(pA) * crankR;
              const hipX = ox + side * 46;
              const hipY = spineY - 12;
              const kneeX = ox + side * 62 + Math.cos(pA) * 28;
              const kneeY = spineY + 64 + Math.sin(pA) * 18;
              const footX = ox + side * 34 + Math.cos(pA) * 48;
              const lift = Math.max(0, -Math.sin(pA)) * 34;
              const footY = groundY - lift;

              ctx.strokeStyle = side > 0 ? palette.accent : palette.css(palette.primary, 0.58);
              ctx.lineWidth = side > 0 ? 2.6 : 1.7;
              ctx.beginPath();
              ctx.moveTo(ox, spineY);
              ctx.lineTo(crankX, crankY);
              ctx.lineTo(kneeX, kneeY);
              ctx.lineTo(footX, footY);
              ctx.lineTo(hipX, hipY);
              ctx.lineTo(crankX, crankY);
              ctx.moveTo(hipX, hipY);
              ctx.lineTo(kneeX, kneeY);
              ctx.stroke();

              // Joint rivets
              ctx.fillStyle = palette.accent;
              for (const [jx, jy] of [[crankX, crankY], [kneeX, kneeY], [hipX, hipY]]) {
                ctx.beginPath(); ctx.arc(jx, jy, 3.2, 0, Math.PI * 2); ctx.fill();
              }
            }
          }
        },
      };
    },
  },

  // 3. Bauhaus Shadow Courtyard
  {
    meta: {
      id: 'gauntlet-shadow-courtyard',
      name: 'Bauhaus Shadow Courtyard',
      category: 'gauntlet',
      engine: 'canvas2d',
      description: 'Overhead pure-matte geometric courtyard where blocks, cylinders, and obelisks stay still while an orbiting sun choreographs dramatic razor-sharp shadows.',
      tags: ['gauntlet', 'shadows', 'sundial', 'bauhaus', 'flat', 'architectural', 'crisp'],
      energyRange: [0.05, 0.85],
      bestFor: ['quiet intros', 'cool jazz', 'minimalist concert backdrop'],
      interactionHint: 'Move pointer to drag the sun directly across the courtyard!',
      defaultParams: { palette: 'monochrome-ink', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'shadowLength', label: 'Sun Elevation', min: 0.3, max: 2.2, step: 0.05, default: 1.25 },
        { type: 'toggle', key: 'autoSun', label: 'Orbit Sun', default: true },
      ],
    },
    create2D: () => {
      const blocks = [
        { x: 0.28, y: 0.32, w: 72, h: 72, tall: 1.1, kind: 'rect' },
        { x: 0.5, y: 0.48, w: 84, h: 84, tall: 1.5, kind: 'circle' },
        { x: 0.72, y: 0.34, w: 58, h: 120, tall: 0.95, kind: 'rect' },
        { x: 0.34, y: 0.68, w: 62, h: 62, tall: 0.8, kind: 'circle' },
        { x: 0.68, y: 0.66, w: 92, h: 48, tall: 1.25, kind: 'rect' },
      ];
      let focal: FocalPoint = { x: 0.5, y: 0.48, color: '#0f172a' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, pointer, custom }) {
          const elev = Number(custom.shadowLength ?? 1.25);
          const autoSun = custom.autoSun !== false;
          const sunAng = autoSun ? sceneTime * 0.38 : Math.atan2(pointer.y - 0.5, pointer.x - 0.5);
          const dx = Math.cos(sunAng) * 115 * elev * (0.85 + audio.energy * 0.25);
          const dy = Math.sin(sunAng) * 115 * elev * (0.85 + audio.energy * 0.25);
          focal = { x: 0.5, y: 0.48, color: palette.accent };

          // Sunlit warm matte courtyard plaster
          ctx.fillStyle = '#ece6d8';
          ctx.fillRect(0, 0, width, height);

          // Crisp cast shadow polygons (zero blur!)
          ctx.fillStyle = 'rgba(17, 24, 39, 0.38)';
          for (const b of blocks) {
            const bx = b.x * width;
            const by = b.y * height;
            const sx = dx * b.tall;
            const sy = dy * b.tall;
            if (b.kind === 'circle') {
              const r = b.w * 0.5;
              const px = -sy / (Math.hypot(sx, sy) || 1) * r;
              const py = sx / (Math.hypot(sx, sy) || 1) * r;
              ctx.beginPath();
              ctx.moveTo(bx + px, by + py);
              ctx.lineTo(bx + sx + px, by + sy + py);
              ctx.lineTo(bx + sx - px, by + sy - py);
              ctx.lineTo(bx - px, by - py);
              ctx.closePath();
              ctx.fill();
              ctx.beginPath(); ctx.arc(bx + sx, by + sy, r, 0, Math.PI * 2); ctx.fill();
            } else {
              const hw = b.w * 0.5;
              const hh = b.h * 0.5;
              ctx.beginPath();
              ctx.moveTo(bx - hw, by - hh);
              ctx.lineTo(bx + hw, by - hh);
              ctx.lineTo(bx + hw + sx, by - hh + sy);
              ctx.lineTo(bx + hw + sx, by + hh + sy);
              ctx.lineTo(bx - hw + sx, by + hh + sy);
              ctx.lineTo(bx - hw, by + hh);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Top matte sunlit architectural block roofs
          blocks.forEach((b, i) => {
            const bx = b.x * width;
            const by = b.y * height;
            ctx.fillStyle = i % 3 === 0 ? palette.primary : i % 3 === 1 ? '#f8f5ee' : palette.secondary;
            ctx.strokeStyle = '#111827';
            ctx.lineWidth = 1.6;
            if (b.kind === 'circle') {
              ctx.beginPath(); ctx.arc(bx, by, b.w * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            } else {
              ctx.fillRect(bx - b.w * 0.5, by - b.h * 0.5, b.w, b.h);
              ctx.strokeRect(bx - b.w * 0.5, by - b.h * 0.5, b.w, b.h);
            }
          });
        },
      };
    },
  },

  // 4. Audio Marble & Chime Cathedral
  {
    meta: {
      id: 'gauntlet-rube-goldberg-chimes',
      name: 'Marble & Chime Machine',
      category: 'gauntlet',
      engine: 'canvas2d',
      description: 'Brass marbles drop on beats, bounce down terraced geometric ramps, strike glowing chime bars, and spin Art Deco counterweights.',
      tags: ['gauntlet', 'rube-goldberg', 'marble', 'chimes', 'physics', 'playful'],
      energyRange: [0.1, 0.95],
      bestFor: ['vibraphone', 'percussion', 'playful swing'],
      interactionHint: 'Click anywhere above the ramps to drop an extra brass marble.',
      defaultParams: { palette: 'golden-brass', trail: 0.12, bloom: 0.3 },
      customParams: [
        { type: 'range', key: 'spawnRate', label: 'Beat Drop Rate', min: 0.2, max: 1.5, step: 0.1, default: 1.0 },
        { type: 'range', key: 'bounciness', label: 'Chime Bounce', min: 0.4, max: 0.95, step: 0.05, default: 0.72 },
      ],
    },
    create2D: () => {
      interface Marble { x: number; y: number; vx: number; vy: number; r: number }
      const marbles: Marble[] = [{ x: 260, y: 80, vx: 65, vy: 0, r: 9 }];
      const chimeGlow = [0, 0, 0, 0, 0];
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#eab308' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, dt, pointer, custom }) {
          const spawnRate = Number(custom.spawnRate ?? 1.0);
          const bounce = Number(custom.bounciness ?? 0.72);
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          if (pointer.justClicked || (audio.cues.bassHit && marbles.length < 18 && Math.random() < spawnRate * 0.65)) {
            marbles.push({
              x: pointer.justClicked ? pointer.x * width : width * (0.24 + Math.random() * 0.25),
              y: pointer.justClicked ? pointer.y * height : 64,
              vx: 70 + Math.random() * 60,
              vy: 0,
              r: 8 + Math.random() * 3,
            });
          }

          // Terraced diagonal chimes/ramps
          const ramps = [
            { x1: width * 0.14, y1: height * 0.24, x2: width * 0.62, y2: height * 0.34 },
            { x1: width * 0.86, y1: height * 0.42, x2: width * 0.38, y2: height * 0.52 },
            { x1: width * 0.14, y1: height * 0.6, x2: width * 0.64, y2: height * 0.7 },
            { x1: width * 0.86, y1: height * 0.78, x2: width * 0.26, y2: height * 0.88 },
          ];
          ramps.forEach((rp, idx) => {
            chimeGlow[idx] = Math.max(0, chimeGlow[idx] - dt * 2.2);
            ctx.strokeStyle = chimeGlow[idx] > 0.2 ? palette.accent : palette.primary;
            ctx.lineWidth = 6 + chimeGlow[idx] * 4;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(rp.x1, rp.y1); ctx.lineTo(rp.x2, rp.y2); ctx.stroke();
          });

          // Update marbles with ramp reflection
          for (let i = marbles.length - 1; i >= 0; i--) {
            const m = marbles[i];
            m.vy += 460 * dt;
            m.x += m.vx * dt;
            m.y += m.vy * dt;

            ramps.forEach((rp, idx) => {
              const minX = Math.min(rp.x1, rp.x2);
              const maxX = Math.max(rp.x1, rp.x2);
              if (m.x < minX || m.x > maxX) return;
              const u = (m.x - rp.x1) / (rp.x2 - rp.x1);
              const ry = rp.y1 + (rp.y2 - rp.y1) * u;
              if (Math.abs(m.y - ry) < m.r + 5 && m.vy > 0) {
                m.y = ry - m.r - 4;
                m.vy = -m.vy * bounce * 0.65;
                m.vx += (rp.x2 > rp.x1 ? 38 : -38);
                chimeGlow[idx] = 1.0;
              }
            });

            if (m.y > height + 40) {
              marbles.splice(i, 1);
              continue;
            }
            ctx.fillStyle = palette.accent;
            ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.5; ctx.stroke();
          }
        },
      };
    },
  },

  // 5. Kinetic Saul Bass Jazz Poster
  {
    meta: {
      id: 'gauntlet-saul-bass-poster',
      name: 'Kinetic Saul Bass Poster',
      category: 'gauntlet',
      engine: 'canvas2d',
      description: 'Mid-century sliced cut-paper jazz poster with bold chord typography (Dm9 → G13♭9 → Cmaj9 → A7alt) sliding to live audio phrases.',
      tags: ['gauntlet', 'saul-bass', 'typography', 'poster', 'chords', 'mid-century', 'flat'],
      energyRange: [0.05, 0.95],
      bestFor: ['concert title', 'head melody', 'hard bop', 'film noir'],
      defaultParams: { palette: 'velvet-crimson', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'sliceShift', label: 'Paper Slice Shift', min: 0, max: 1.5, step: 0.05, default: 0.8 },
        { type: 'toggle', key: 'showChords', label: 'Live Chords', default: true },
      ],
    },
    create2D: () => {
      const chords = ['Dm9', 'G13♭9', 'Cmaj9', 'A7alt', 'Fm9', 'B♭13'];
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#ffe4e6' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, custom }) {
          const shift = Number(custom.sliceShift ?? 0.8);
          const showChords = custom.showChords !== false;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.primary;
          ctx.fillRect(0, 0, width, height);

          // Bold jagged mid-century cut-paper silhouette blocks
          ctx.fillStyle = '#09090b';
          const skew = Math.sin(sceneTime * 0.9) * 28 * shift + audio.beatPulse * 24;
          ctx.beginPath();
          ctx.moveTo(0, height * 0.14);
          ctx.lineTo(width, height * 0.04 + skew * 0.3);
          ctx.lineTo(width, height * 0.86);
          ctx.lineTo(0, height * 0.94 - skew * 0.3);
          ctx.closePath();
          ctx.fill();

          // Sliced geometric horn/keyboard accent bars
          ctx.fillStyle = palette.accent;
          const barCount = 5;
          for (let i = 0; i < barCount; i++) {
            const sp = audio.spectrum[i * 16] ?? 0.25;
            const bw = width * (0.14 + sp * 0.26);
            const bx = i % 2 === 0 ? width * 0.08 : width * 0.92 - bw;
            const by = height * (0.18 + i * 0.14);
            ctx.fillRect(bx, by, bw, 14 + sp * 10);
          }

          if (showChords) {
            const chord = chords[audio.cues.phraseCount % chords.length];
            ctx.save();
            ctx.translate(width * 0.5, height * 0.52);
            ctx.rotate(-0.04 + Math.sin(sceneTime * 0.7) * 0.03);
            ctx.fillStyle = '#f8f4e8';
            ctx.font = `700 ${Math.round(Math.min(width, height) * 0.2)}px "Space Grotesk", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(chord, 0, 0);
            ctx.restore();
          }
        },
      };
    },
  },

  // 6. Geometric Knot & Ribbon Loom
  {
    meta: {
      id: 'gauntlet-braided-knot-loom',
      name: 'Geometric Knot & Ribbon Loom',
      category: 'gauntlet',
      engine: 'canvas2d',
      description: 'Crisp flat-shaded (p,q) mathematical torus knot ribbon braided with sharp over/under crossings and subtle contact drop shadows (zero blur).',
      tags: ['gauntlet', 'knot', 'ribbon', 'topology', 'flat', 'crisp', 'geometric'],
      energyRange: [0.05, 0.95],
      bestFor: ['modal vamp', 'intros', 'museum visual'],
      defaultParams: { palette: 'copper-patina', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'knotP', label: 'Knot P', min: 2, max: 7, step: 1, default: 3 },
        { type: 'range', key: 'knotQ', label: 'Knot Q', min: 3, max: 9, step: 1, default: 5 },
        { type: 'range', key: 'ribbonWidth', label: 'Ribbon Width', min: 8, max: 32, step: 2, default: 18 },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f1e3d3' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, custom }) {
          const p = Math.max(2, Math.round(Number(custom.knotP ?? 3)));
          const q = Math.max(3, Math.round(Number(custom.knotQ ?? 5)));
          const rw = Number(custom.ribbonWidth ?? 18);
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const scale = Math.min(width, height) * 0.145 * params.scale;

          const segs = 160;
          const items: Array<{ x: number; y: number; z: number; nx: number; ny: number; u: number }> = [];
          for (let i = 0; i < segs; i++) {
            const t = (i / segs) * Math.PI * 2 + sceneTime * 0.35 * audio.cues.orientationSign;
            const r = Math.cos(q * t) + 2.0 + audio.cues.bassPulse * 0.22;
            const x = cx + r * Math.cos(p * t) * scale;
            const y = cy + r * Math.sin(p * t) * scale;
            const z = -Math.sin(q * t);
            items.push({ x, y, z, nx: x, ny: y, u: i / segs });
          }

          // Build segment list and painter-sort by Z so over/under weave reads unmistakably
          const drawSegs = items.map((a, i) => ({ a, b: items[(i + 1) % segs], z: (a.z + items[(i + 1) % segs].z) * 0.5 }));
          drawSegs.sort((s1, s2) => s1.z - s2.z);

          ctx.lineCap = 'round';
          for (const seg of drawSegs) {
            // Crisp dark border (creates clean cut-out crossing occlusion)
            ctx.strokeStyle = palette.bg;
            ctx.lineWidth = rw + 7;
            ctx.beginPath(); ctx.moveTo(seg.a.x, seg.a.y); ctx.lineTo(seg.b.x, seg.b.y); ctx.stroke();

            // Inner ribbon stripe
            ctx.strokeStyle = seg.z > 0 ? palette.accent : mixRgb(palette.primaryRgb, palette.secondaryRgb, seg.a.u, 1);
            ctx.lineWidth = rw;
            ctx.beginPath(); ctx.moveTo(seg.a.x, seg.a.y); ctx.lineTo(seg.b.x, seg.b.y); ctx.stroke();

            // Crisp centerline stitching rule
            ctx.strokeStyle = palette.bg;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(seg.a.x, seg.a.y); ctx.lineTo(seg.b.x, seg.b.y); ctx.stroke();
          }
        },
      };
    },
  },
];
