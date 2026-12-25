import type { SceneDefinition } from '../types';
import { mixRgb, mulberry32 } from './helpers2d';
import { drawChevronBand, drawDecoBorder, drawPinstripeRule, drawStarburstMedallion, drawSteppedArch, drawSunburstFan } from './artDecoKit';

export const CAT04_JAZZ: SceneDefinition[] = [
  {
    meta: {
      id: 'jazz-blue-note-blocks',
      name: 'Blue Note Constructivist',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Reid Miles inspired mid-century Blue Note album cover geometry — bold Swiss color blocks sliding crisply to the groove.',
      tags: ['blue-note', 'mid-century', 'jazz', 'minimal', 'poster'],
      energyRange: [0.1, 0.85],
      bestFor: ['hard bop', 'swing head', 'trumpet intro', 'album tribute'],
      defaultParams: { palette: 'blue-note', trail: 0.15, bloom: 0.15 },
      customParams: [
        { type: 'range', key: 'columns', label: 'Block Columns', min: 6, max: 18, step: 1, default: 10 },
        { type: 'range', key: 'ruleWeight', label: 'Hairline Weight', min: 0.6, max: 2.5, step: 0.1, default: 1.2 },
        { type: 'toggle', key: 'showGridRules', label: 'Swiss Guide Lines', default: true },
      ],
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime, custom }) {
        const bars = Math.max(6, Math.round(Number(custom.columns ?? 10) + (params.complexity - 0.5) * 6));
        const ruleW = Number(custom.ruleWeight ?? 1.2);
        const showRules = custom.showGridRules !== false;
        const padX = width * 0.08;
        const barW = ((width - padX * 2) / bars) * 0.84;
        const gap = ((width - padX * 2) / bars) * 0.16;

        ctx.save();
        if (showRules) {
          drawPinstripeRule(ctx, padX, height * 0.5, width - padX, height * 0.5, palette.css(palette.primary, 0.35), palette.accent, 6, ruleW);
          drawPinstripeRule(ctx, padX, height * 0.16, width - padX, height * 0.16, palette.css(palette.accent, 0.22), palette.accent, 4, ruleW * 0.8);
          drawPinstripeRule(ctx, padX, height * 0.84, width - padX, height * 0.84, palette.css(palette.accent, 0.22), palette.accent, 4, ruleW * 0.8);
        }

        for (let i = 0; i < bars; i++) {
          const u = i / Math.max(1, bars - 1);
          const sp = audio.spectrum[Math.floor(u * 90)] ?? 0.2;
          const h = height * (0.16 + sp * 0.62 * params.intensity);
          const x = padX + i * (barW + gap);
          const yShift = Math.sin(sceneTime * 0.8 * audio.cues.orientationSign + i * 0.7) * height * 0.06;
          const y = height * 0.5 - h * 0.5 + yShift;

          ctx.fillStyle = i % 3 === 0 ? palette.primary : i % 3 === 1 ? palette.secondary : palette.accent;
          ctx.fillRect(x, y, barW, h);

          // Crisp Swiss offset wireframe echo & geometric cap
          ctx.strokeStyle = palette.css(palette.accent, 0.55);
          ctx.lineWidth = ruleW;
          ctx.strokeRect(x + 4, y - 4, barW, h);
          ctx.fillStyle = palette.bg;
          ctx.fillRect(x + barW * 0.18, y + h * 0.14, barW * 0.64, 5);
        }

        // Bold vinyl-sleeve disc accent + hairline crosshairs
        const discR = Math.min(width, height) * (0.11 + audio.beatPulse * 0.035) * params.scale;
        ctx.fillStyle = palette.css(palette.accent, 0.92);
        ctx.beginPath();
        ctx.arc(width * 0.16, height * 0.24, discR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.bg;
        ctx.beginPath();
        ctx.arc(width * 0.16, height * 0.24, discR * 0.34, 0, Math.PI * 2);
        ctx.fill();
        drawDecoBorder(ctx, width, height, palette.css(palette.primary, 0.42), palette.css(palette.accent, 0.55), ruleW * 0.9, 24, audio.beatPulse * 0.4);
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'jazz-vinyl-grooves',
      name: 'Spinning Vinyl LP',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Rotating vinyl record with specular sheen, pulsing frequency micro-grooves, glowing center label, and tonearm.',
      tags: ['vinyl', 'record', 'retro', 'jazz', 'analog'],
      energyRange: [0.05, 0.75],
      bestFor: ['outros', 'intros', 'lounge jazz', 'nostalgic ballads'],
      defaultParams: { palette: 'amber-vinyl', trail: 0.2, bloom: 0.4 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.48;
        const cy = height * 0.5;
        const outerR = Math.min(width, height) * 0.42 * params.scale;

        ctx.save();
        ctx.translate(cx, cy);
        // Vinyl disc body
        ctx.fillStyle = '#09090c';
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.fill();

        // Diagonal specular vinyl sheen
        const rot = sceneTime * (1.1 + params.rotation * 0.5);
        ctx.save();
        ctx.rotate(rot * 0.15);
        const sheen = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
        sheen.addColorStop(0, 'rgba(255,255,255,0)');
        sheen.addColorStop(0.45, palette.css(palette.accent, 0.16));
        sheen.addColorStop(0.55, palette.css(palette.primary, 0.18));
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sheen;
        ctx.beginPath();
        ctx.arc(0, 0, outerR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Audio-reactive micro-grooves
        const grooves = 18 + Math.round(params.complexity * 20);
        for (let i = 0; i < grooves; i++) {
          const u = i / grooves;
          const r = outerR * (0.37 + u * 0.59);
          const sp = audio.spectrum[Math.floor(u * 100)] ?? 0;
          ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, sp, 0.18 + sp * 0.58);
          ctx.lineWidth = 1.0 + sp * 1.4;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Spinning center label
        ctx.save();
        ctx.rotate(rot);
        ctx.fillStyle = palette.primary;
        ctx.beginPath();
        ctx.arc(0, 0, outerR * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.secondary;
        ctx.fillRect(-outerR * 0.33, -outerR * 0.04, outerR * 0.66, outerR * 0.08);
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(0, 0, outerR * 0.14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.bg;
        ctx.beginPath();
        ctx.arc(0, 0, outerR * 0.035, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Tonearm silhouette
        const armBaseX = outerR * 1.15;
        const armBaseY = -outerR * 0.65;
        const needleX = outerR * (0.58 + Math.sin(sceneTime * 0.2) * 0.08);
        const needleY = outerR * 0.24;
        ctx.strokeStyle = palette.css(palette.accent, 0.85);
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(armBaseX, armBaseY);
        ctx.lineTo(needleX + 18, needleY - 38);
        ctx.lineTo(needleX, needleY);
        ctx.stroke();
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(armBaseX, armBaseY, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'jazz-piano-cascade',
      name: 'Harmonic Piano Cascade',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Illuminated keyboard keys at the base launching glowing harmonic chord ribbons upward into the night sky.',
      tags: ['piano', 'keyboard', 'waterfall', 'jazz', 'notes'],
      energyRange: [0.1, 0.9],
      bestFor: ['piano solo', 'rhodes comping', 'ballads', 'cocktail jazz'],
      defaultParams: { palette: 'midnight-jazz', trail: 0.45, bloom: 0.55 },
    },
    create2D: () => {
      interface Ribbon { x: number; y: number; w: number; h: number; speed: number; hue: number }
      const ribbons: Ribbon[] = [];
      return {
        render({ ctx, width, height, audio, params, palette, dt }) {
          const keys = 36;
          const keyW = width / keys;
          const kbY = height * 0.82;
          const kbH = height * 0.16;

          // Spawn ribbons for hot keys
          for (let k = 0; k < keys; k++) {
            const sp = audio.spectrum[Math.floor((k / keys) * 96)] ?? 0;
            if (sp > 0.42 && Math.random() < sp * 0.45) {
              ribbons.push({
                x: k * keyW + 2,
                y: kbY,
                w: Math.max(4, keyW - 4),
                h: 18 + sp * 48,
                speed: (110 + sp * 220) * params.speed,
                hue: k / keys,
              });
            }
          }
          if (ribbons.length > 180) ribbons.splice(0, ribbons.length - 180);

          // Update & draw ribbons
          ctx.save();
          for (let i = ribbons.length - 1; i >= 0; i--) {
            const r = ribbons[i];
            r.y -= r.speed * dt;
            if (r.y + r.h < 0) {
              ribbons.splice(i, 1);
              continue;
            }
            const fade = Math.max(0, Math.min(1, r.y / kbY));
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, r.hue, fade * 0.85);
            ctx.shadowColor = palette.accent;
            ctx.shadowBlur = params.bloom * 12;
            ctx.fillRect(r.x, r.y, r.w, r.h);
          }

          // Piano keys along bottom
          ctx.shadowBlur = 0;
          for (let k = 0; k < keys; k++) {
            const sp = audio.spectrum[Math.floor((k / keys) * 96)] ?? 0;
            const isBlack = [1, 3, 6, 8, 10].includes(k % 12);
            ctx.fillStyle = sp > 0.35
              ? mixRgb(palette.primaryRgb, palette.accentRgb, sp, 1)
              : isBlack ? palette.bg : palette.css(palette.accent, 0.22);
            ctx.fillRect(k * keyW + 1, kbY, keyW - 2, isBlack ? kbH * 0.65 : kbH);
            ctx.strokeStyle = palette.css(palette.primary, 0.2);
            ctx.strokeRect(k * keyW + 1, kbY, keyW - 2, isBlack ? kbH * 0.65 : kbH);
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'jazz-brass-bell',
      name: 'Brass Bell Soundwave Blooms',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Expanding golden acoustic horn-bell waves bursting softly outward with every trumpet, sax, and snare hit.',
      tags: ['brass', 'trumpet', 'saxophone', 'rings', 'bloom'],
      energyRange: [0.1, 0.95],
      bestFor: ['trumpet solo', 'sax solo', 'big band hits', 'fanfares'],
      defaultParams: { palette: 'golden-brass', trail: 0.4, bloom: 0.65 },
    },
    create2D: () => {
      interface Ring { r: number; maxR: number; alpha: number; colorMix: number; width: number }
      const rings: Ring[] = [];
      return {
        render({ ctx, width, height, audio, params, palette, dt, beatTriggered }) {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const maxR = Math.hypot(width, height) * 0.55;

          if (beatTriggered || (audio.mid > 0.5 && Math.random() < 0.22)) {
            rings.push({
              r: 18,
              maxR,
              alpha: 0.95,
              colorMix: Math.random(),
              width: 3 + audio.energy * 14,
            });
          }

          ctx.save();
          ctx.translate(cx, cy);
          // Central warm brass horn bell
          const bellR = Math.min(width, height) * (0.09 + audio.mid * 0.08 + audio.beatPulse * 0.04) * params.scale;
          const g = ctx.createRadialGradient(0, 0, bellR * 0.1, 0, 0, bellR * 1.8);
          g.addColorStop(0, palette.css(palette.accent, 0.95));
          g.addColorStop(0.45, palette.css(palette.primary, 0.72));
          g.addColorStop(1, palette.css(palette.secondary, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, bellR * 1.8, 0, Math.PI * 2);
          ctx.fill();

          for (let i = rings.length - 1; i >= 0; i--) {
            const rg = rings[i];
            rg.r += (180 + audio.energy * 260) * params.speed * dt;
            rg.alpha = Math.max(0, 1 - rg.r / rg.maxR);
            if (rg.alpha <= 0.01) {
              rings.splice(i, 1);
              continue;
            }
            ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, rg.colorMix, rg.alpha * 0.85);
            ctx.lineWidth = rg.width * rg.alpha;
            ctx.shadowColor = palette.primary;
            ctx.shadowBlur = params.bloom * 24;
            ctx.beginPath();
            ctx.arc(0, 0, rg.r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'jazz-neon-marquee',
      name: 'Midnight Neon Marquee',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Flickering late-night jazz club geometric neon frames, chevron arrows, and buzzing tube arcs.',
      tags: ['neon', 'club', 'marquee', 'retro', 'nightlife'],
      energyRange: [0.1, 0.9],
      bestFor: ['late-night swing', 'noir jazz', 'club opener', 'encore'],
      defaultParams: { palette: 'neon-tokyo', trail: 0.3, bloom: 0.85 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const w = width * 0.68 * params.scale;
        const h = height * 0.54 * params.scale;
        const layers = 3 + Math.round(params.complexity * 3);

        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < layers; i++) {
          const inset = i * 28;
          const rw = Math.max(60, w - inset * 2);
          const rh = Math.max(40, h - inset * 2);
          const flicker = 0.72 + 0.28 * Math.sin(sceneTime * (7 + i * 3.1) + audio.treble * 8);
          const col = i % 2 === 0 ? palette.primary : palette.secondary;
          ctx.strokeStyle = palette.css(col, flicker * (0.65 + audio.energy * 0.35));
          ctx.lineWidth = i === 0 ? 5 : 3;
          ctx.shadowColor = col;
          ctx.shadowBlur = params.bloom * 30;
          const r = 24;
          ctx.beginPath();
          ctx.roundRect(-rw * 0.5, -rh * 0.5, rw, rh, r);
          ctx.stroke();
        }

        // Pulsing neon treble bulbs around outer border
        const bulbs = 28;
        for (let b = 0; b < bulbs; b++) {
          const u = b / bulbs;
          const bx = -w * 0.5 + ((u < 0.5 ? u * 2 : (1 - u) * 2)) * w;
          const by = u < 0.5 ? -h * 0.5 - 14 : h * 0.5 + 14;
          const on = Math.floor(sceneTime * 6 + b) % 3 === 0 || audio.beatPulse > 0.5;
          ctx.fillStyle = on ? palette.accent : palette.css(palette.primary, 0.25);
          ctx.shadowColor = palette.accent;
          ctx.shadowBlur = on ? params.bloom * 18 : 0;
          ctx.beginPath();
          ctx.arc(bx, by, on ? 5.2 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'jazz-smoky-spotlights',
      name: 'Smoky Stage Spotlights',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Slow sweeping volumetric jazz-club stage spotlights cutting through warm drifting dust motes and soft haze.',
      tags: ['spotlights', 'stage', 'atmospheric', 'haze', 'concert'],
      energyRange: [0.05, 0.75],
      bestFor: ['intros', 'vocal ballads', 'quiet solos', 'live concert backdrop'],
      defaultParams: { palette: 'golden-brass', trail: 0.3, bloom: 0.6 },
    },
    create2D: () => {
      const rand = mulberry32(77);
      const motes = Array.from({ length: 120 }, () => ({
        x: rand(),
        y: rand(),
        r: 0.8 + rand() * 2.4,
        vx: (rand() - 0.5) * 0.015,
        vy: -0.006 - rand() * 0.018,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt }) {
          const beams = 3 + Math.round(params.complexity * 3);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < beams; i++) {
            const originX = width * ((i + 0.5) / beams);
            const sway = Math.sin(sceneTime * (0.28 + i * 0.07) + i * 1.9) * width * 0.32;
            const spread = width * (0.13 + audio.energy * 0.09);
            const grad = ctx.createLinearGradient(originX, 0, originX + sway, height);
            const col = i % 2 === 0 ? palette.primary : palette.secondary;
            grad.addColorStop(0, palette.css(palette.accent, 0.28 + audio.beatPulse * 0.14));
            grad.addColorStop(0.55, palette.css(col, 0.14 + audio.mid * 0.1));
            grad.addColorStop(1, palette.css(col, 0));

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(originX - 18, -10);
            ctx.lineTo(originX + 18, -10);
            ctx.lineTo(originX + sway + spread, height + 10);
            ctx.lineTo(originX + sway - spread, height + 10);
            ctx.closePath();
            ctx.fill();
          }

          // Floating illuminated dust motes
          ctx.globalCompositeOperation = 'source-over';
          for (const m of motes) {
            m.x = (m.x + m.vx * dt * params.speed + 1) % 1;
            m.y = (m.y + m.vy * dt * params.speed * (0.7 + audio.energy) + 1) % 1;
            const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(sceneTime * 1.5 + m.x * 20));
            ctx.fillStyle = palette.css(palette.accent, twinkle * (0.45 + audio.treble * 0.5));
            ctx.beginPath();
            ctx.arc(m.x * width, m.y * height, m.r * params.scale, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'jazz-kandinsky-improv',
      name: 'Kandinsky Improvisation',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Wassily Kandinsky inspired abstract composition of floating orbs, expressive ink lines, arcs, and geometric accents.',
      tags: ['kandinsky', 'abstract', 'art', 'improvisation', 'painterly'],
      energyRange: [0.1, 0.85],
      bestFor: ['free jazz', 'avant-garde', 'piano improvisation', 'sax cadenza'],
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.22, bloom: 0.25 },
    },
    create2D: () => {
      const rand = mulberry32(314);
      const shapes = Array.from({ length: 24 }, (_, i) => ({
        x: 0.12 + rand() * 0.76,
        y: 0.14 + rand() * 0.72,
        r: 0.025 + rand() * 0.085,
        kind: i % 3,
        phase: rand() * Math.PI * 2,
        band: (i * 5) % 100,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const minDim = Math.min(width, height);
          const count = 10 + Math.round(params.complexity * 14);
          ctx.save();

          // Sweeping connecting ink arcs
          ctx.strokeStyle = palette.css(palette.accent, 0.42);
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < count; i++) {
            const s = shapes[i];
            const x = (s.x + Math.sin(sceneTime * 0.35 + s.phase) * 0.04) * width;
            const y = (s.y + Math.cos(sceneTime * 0.28 + s.phase) * 0.04) * height;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.quadraticCurveTo(width * 0.5, height * 0.5, x, y);
          }
          ctx.stroke();

          for (let i = 0; i < count; i++) {
            const s = shapes[i];
            const sp = audio.spectrum[s.band] ?? 0.2;
            const x = (s.x + Math.sin(sceneTime * 0.45 + s.phase) * 0.045) * width;
            const y = (s.y + Math.cos(sceneTime * 0.38 + s.phase) * 0.045) * height;
            const r = s.r * minDim * params.scale * (0.85 + sp * 0.65);

            ctx.fillStyle = i % 3 === 0 ? palette.primary : i % 3 === 1 ? palette.secondary : palette.accent;
            ctx.globalAlpha = 0.45 + sp * 0.45;
            if (s.kind === 0) {
              ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = palette.bg; ctx.lineWidth = 3; ctx.stroke();
            } else if (s.kind === 1) {
              ctx.save(); ctx.translate(x, y); ctx.rotate(sceneTime * 0.25 + s.phase);
              ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.9, r * 0.8); ctx.lineTo(-r * 0.9, r * 0.8);
              ctx.closePath(); ctx.fill(); ctx.restore();
            } else {
              ctx.strokeStyle = palette.accent;
              ctx.lineWidth = 3 + sp * 4;
              ctx.beginPath(); ctx.arc(x, y, r, s.phase, s.phase + Math.PI * 1.3); ctx.stroke();
            }
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'jazz-mondrian-boogie',
      name: 'Broadway Boogie-Woogie',
      category: 'jazz',
      engine: 'canvas2d',
      description: "Piet Mondrian's jazz-inspired Manhattan street grid with pulsing syncopated traffic nodes racing down avenues.",
      tags: ['mondrian', 'boogie-woogie', 'grid', 'minimal', 'modern-art'],
      energyRange: [0.1, 0.9],
      bestFor: ['boogie-woogie', 'stride piano', 'uptempo swing', 'nyc jazz'],
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.15, bloom: 0.2 },
    },
    create2D: () => {
      const cols = [0.12, 0.28, 0.46, 0.62, 0.8, 0.9];
      const rows = [0.15, 0.34, 0.56, 0.74, 0.88];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          ctx.save();
          // Structural yellow/accent grid streets
          const thick = Math.max(8, 12 * params.scale);
          ctx.fillStyle = palette.css(palette.accent, 0.78);
          for (const c of cols) ctx.fillRect(c * width - thick * 0.5, 0, thick, height);
          for (const r of rows) ctx.fillRect(0, r * height - thick * 0.5, width, thick);

          // Colored city blocks pulsing to bands
          const blocks = [
            { x: cols[0], y: rows[0], w: cols[1] - cols[0], h: rows[1] - rows[0], c: palette.primary, b: 8 },
            { x: cols[2], y: rows[1], w: cols[3] - cols[2], h: rows[2] - rows[1], c: palette.secondary, b: 28 },
            { x: cols[4], y: rows[0], w: cols[5] - cols[4], h: rows[2] - rows[0], c: palette.primary, b: 56 },
            { x: cols[1], y: rows[2], w: cols[2] - cols[1], h: rows[3] - rows[2], c: palette.accent, b: 72 },
            { x: cols[3], y: rows[3], w: cols[4] - cols[3], h: rows[4] - rows[3], c: palette.secondary, b: 18 },
          ];
          for (const bl of blocks) {
            const sp = audio.spectrum[bl.b] ?? 0.2;
            ctx.fillStyle = bl.c;
            ctx.globalAlpha = 0.28 + sp * 0.7;
            ctx.fillRect(bl.x * width + thick * 0.5, bl.y * height + thick * 0.5, bl.w * width - thick, bl.h * height - thick);
          }

          // Racing syncopated traffic squares
          ctx.globalAlpha = 1;
          for (let i = 0; i < cols.length; i++) {
            const y = ((sceneTime * (0.2 + i * 0.06) + audio.energy * 0.15) % 1) * height;
            ctx.fillStyle = i % 2 === 0 ? palette.primary : palette.secondary;
            ctx.fillRect(cols[i] * width - thick * 0.5, y - thick * 0.5, thick, thick);
          }
          for (let j = 0; j < rows.length; j++) {
            const x = ((1 - (sceneTime * (0.18 + j * 0.05)) % 1) % 1) * width;
            ctx.fillStyle = j % 2 === 0 ? palette.secondary : palette.primary;
            ctx.fillRect(x - thick * 0.5, rows[j] * height - thick * 0.5, thick, thick);
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'jazz-art-deco-sunburst',
      name: 'Art Deco Sunburst',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Roaring 20s gilded Gatsby sunburst rays and stepped chevron arches radiating with big-band energy.',
      tags: ['art-deco', 'gatsby', 'sunburst', 'gold', 'big-band'],
      energyRange: [0.15, 0.95],
      bestFor: ['big band opener', 'swing finale', 'brass fanfare', 'concert title'],
      defaultParams: { palette: 'golden-brass', trail: 0.2, bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'rays', label: 'Sunburst Rays', min: 10, max: 40, step: 2, default: 22 },
        { type: 'range', key: 'arches', label: 'Stepped Arches', min: 3, max: 10, step: 1, default: 6 },
        { type: 'toggle', key: 'chevrons', label: 'Chevron Plinth', default: true },
      ],
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime, custom }) {
        const cx = width * 0.5;
        const cy = height * 0.74;
        const maxR = Math.hypot(width, height) * 0.78 * params.scale;
        const rays = Math.max(10, Math.round(Number(custom.rays ?? 22)));
        const arches = Math.max(3, Math.round(Number(custom.arches ?? 6)));
        const showChevrons = custom.chevrons !== false;
        const pulse = audio.beatPulse * 0.6 + audio.cues.bassPulse * 0.4;

        ctx.save();
        drawSunburstFan(
          ctx,
          cx,
          cy,
          Math.min(width, height) * 0.08,
          maxR,
          rays,
          -Math.PI + Math.sin(sceneTime * 0.25) * 0.04 * audio.cues.orientationSign,
          Math.sin(sceneTime * 0.25) * 0.04 * audio.cues.orientationSign,
          palette.css(palette.primary, 0.26 + audio.energy * 0.3),
          palette.css(palette.secondary, 0.14),
          palette.css(palette.accent, 0.55),
          1.2,
          pulse,
        );

        drawSteppedArch(ctx, cx, cy, Math.min(width, height) * 0.52, Math.min(width, height) * 0.48, arches, palette.accent, palette.css(palette.primary, 0.15), 2.0);
        drawStarburstMedallion(ctx, cx, cy, Math.min(width, height) * (0.1 + pulse * 0.03), 12, sceneTime * 0.35 * audio.cues.orientationSign, palette.primary, palette.accent, 1.3);

        if (showChevrons) {
          drawChevronBand(ctx, 0, cy + 16, width, Math.max(24, height - cy - 28), 14, false, palette.css(palette.secondary, 0.25), palette.accent, 1.4);
        }
        drawPinstripeRule(ctx, width * 0.04, cy, width * 0.96, cy, palette.primary, palette.accent, 6, 1.5);
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'jazz-vu-console',
      name: 'Analog Studio VU Console',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Warm backlit dual analog VU meters with ballistic needles reacting accurately to bass and treble channels.',
      tags: ['vu-meter', 'analog', 'studio', 'recording', 'retro'],
      energyRange: [0.05, 0.9],
      bestFor: ['recording studio vibe', 'quartet groove', 'drum solo', 'bass'],
      defaultParams: { palette: 'amber-vinyl', trail: 0.15, bloom: 0.35 },
    },
    create2D: () => {
      let leftVal = 0;
      let rightVal = 0;
      return {
        render({ ctx, width, height, audio, params, palette, dt }) {
          const targetL = Math.min(1, audio.bass * 0.8 + audio.lowMid * 0.45);
          const targetR = Math.min(1, audio.mid * 0.65 + audio.treble * 0.65);
          leftVal += (targetL - leftVal) * Math.min(1, dt * 12);
          rightVal += (targetR - rightVal) * Math.min(1, dt * 12);

          const drawMeter = (cx: number, cy: number, mw: number, mh: number, val: number, label: string) => {
            ctx.save();
            // Warm backlit glass face
            const grad = ctx.createRadialGradient(cx, cy + mh * 0.3, 10, cx, cy, mw * 0.65);
            grad.addColorStop(0, palette.css(palette.accent, 0.34));
            grad.addColorStop(1, palette.css(palette.secondary, 0.12));
            ctx.fillStyle = grad;
            ctx.strokeStyle = palette.primary;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.roundRect(cx - mw * 0.5, cy - mh * 0.5, mw, mh, 18);
            ctx.fill();
            ctx.stroke();

            // Arc scale
            const pivotX = cx;
            const pivotY = cy + mh * 0.48;
            const armR = mh * 0.72;
            const startA = -Math.PI * 0.78;
            const endA = -Math.PI * 0.22;
            ctx.strokeStyle = palette.css(palette.accent, 0.65);
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(pivotX, pivotY, armR * 0.88, startA, endA);
            ctx.stroke();

            // Red-zone tick arc
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(pivotX, pivotY, armR * 0.88, -Math.PI * 0.36, endA);
            ctx.stroke();

            // Scale ticks
            for (let t = 0; t <= 10; t++) {
              const a = startA + (t / 10) * (endA - startA);
              ctx.strokeStyle = t > 7 ? '#ef4444' : palette.accent;
              ctx.lineWidth = t % 2 === 0 ? 2.5 : 1.2;
              ctx.beginPath();
              ctx.moveTo(pivotX + Math.cos(a) * armR * 0.8, pivotY + Math.sin(a) * armR * 0.8);
              ctx.lineTo(pivotX + Math.cos(a) * armR * 0.94, pivotY + Math.sin(a) * armR * 0.94);
              ctx.stroke();
            }

            // Ballistic needle
            const na = startA + Math.max(0, Math.min(1, val)) * (endA - startA);
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 3.2;
            ctx.shadowColor = palette.accent;
            ctx.shadowBlur = params.bloom * 12;
            ctx.beginPath();
            ctx.moveTo(pivotX, pivotY);
            ctx.lineTo(pivotX + Math.cos(na) * armR, pivotY + Math.sin(na) * armR);
            ctx.stroke();

            ctx.fillStyle = palette.accent;
            ctx.font = `600 ${Math.round(mh * 0.14)}px "Space Grotesk", sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(label, cx, cy + mh * 0.18);
            ctx.restore();
          };

          const mw = Math.min(width * 0.4, 420) * params.scale;
          const mh = mw * 0.62;
          drawMeter(width * 0.28, height * 0.5, mw, mh, leftVal, 'VU · BASS');
          drawMeter(width * 0.72, height * 0.5, mw, mh, rightVal, 'VU · HORNS');
        },
      };
    },
  },

  {
    meta: {
      id: 'jazz-staff-constellation',
      name: 'Musical Staff Constellation',
      category: 'jazz',
      engine: 'canvas2d',
      description: 'Five gently undulating golden staff lines carrying glowing harmonic note orbs drifting across the projection.',
      tags: ['staff', 'sheet-music', 'notes', 'minimal', 'elegant'],
      energyRange: [0.05, 0.75],
      bestFor: ['ballads', 'chamber jazz', 'intro', 'outro'],
      defaultParams: { palette: 'champagne-noir', trail: 0.35, bloom: 0.5 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cy = height * 0.5;
        const lineGap = Math.min(height * 0.065, 52) * params.scale;

        ctx.save();
        // 5 waving staff lines
        for (let l = -2; l <= 2; l++) {
          ctx.strokeStyle = palette.css(palette.primary, 0.32 + audio.energy * 0.22);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 0; i <= 80; i++) {
            const u = i / 80;
            const x = u * width;
            const wave = Math.sin(u * Math.PI * 3 + sceneTime * 0.9 + l * 0.22) * lineGap * 0.45 * (0.5 + audio.lowMid);
            const y = cy + l * lineGap + wave;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Dancing note orbs positioned by frequency spectrum
        const notes = 12 + Math.round(params.complexity * 18);
        for (let i = 0; i < notes; i++) {
          const u = ((i / notes) + sceneTime * 0.06 * params.speed) % 1;
          const x = u * width;
          const sp = audio.spectrum[(i * 4) % 100] ?? 0;
          const slot = Math.floor((sp * 8) - 4);
          const wave = Math.sin(u * Math.PI * 3 + sceneTime * 0.9) * lineGap * 0.45;
          const y = cy + slot * lineGap * 0.5 + wave;
          const r = 5 + sp * 11 * params.intensity;

          ctx.fillStyle = sp > 0.5 ? palette.accent : palette.secondary;
          ctx.shadowColor = palette.accent;
          ctx.shadowBlur = params.bloom * 18;
          ctx.beginPath();
          ctx.ellipse(x, y, r * 1.25, r * 0.85, -0.35, 0, Math.PI * 2);
          ctx.fill();

          // Note stem
          ctx.strokeStyle = palette.css(palette.accent, 0.65);
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(x + r * 1.1, y);
          ctx.lineTo(x + r * 1.1, y - r * 3.8);
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },
];
