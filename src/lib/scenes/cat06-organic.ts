import type { SceneDefinition } from '../types';
import { mixRgb, mulberry32 } from './helpers2d';

export const CAT06_ORGANIC: SceneDefinition[] = [
  {
    meta: {
      id: 'org-reaction-diffusion',
      name: 'Reaction-Diffusion Coral',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Live Gray-Scott chemical reaction-diffusion morphogenesis blooming into organic coral labyrinths.',
      tags: ['reaction-diffusion', 'gray-scott', 'coral', 'organic', 'cellular'],
      energyRange: [0.05, 0.85],
      bestFor: ['ambient jazz', 'deep groove', 'modal exploration', 'textured pads'],
      defaultParams: { palette: 'bioluminescent', trail: 0.1, bloom: 0.3 },
    },
    create2D: () => {
      const S = 72;
      let A = new Float32Array(S * S).fill(1);
      let B = new Float32Array(S * S).fill(0);
      let A2 = new Float32Array(S * S);
      let B2 = new Float32Array(S * S);
      const off = document.createElement('canvas');
      off.width = S; off.height = S;
      const octx = off.getContext('2d')!;
      const img = octx.createImageData(S, S);
      const seedPatch = (cx: number, cy: number, r: number) => {
        for (let y = -r; y <= r; y++) {
          for (let x = -r; x <= r; x++) {
            const px = (cx + x + S) % S;
            const py = (cy + y + S) % S;
            if (x * x + y * y <= r * r) B[py * S + px] = 1;
          }
        }
      };
      seedPatch(S >> 1, S >> 1, 7);
      seedPatch(22, 24, 5);
      seedPatch(50, 48, 5);
      return {
        render({ ctx, width, height, audio, palette, beatTriggered }) {
          if (beatTriggered && Math.random() < 0.6) {
            seedPatch(Math.floor(Math.random() * S), Math.floor(Math.random() * S), 3);
          }
          const f = 0.036 + audio.mid * 0.015;
          const k = 0.062 - audio.bass * 0.004;
          for (let step = 0; step < 3; step++) {
            for (let y = 0; y < S; y++) {
              const ym = ((y - 1 + S) % S) * S;
              const y0 = y * S;
              const yp = ((y + 1) % S) * S;
              for (let x = 0; x < S; x++) {
                const xm = (x - 1 + S) % S;
                const xp = (x + 1) % S;
                const i = y0 + x;
                const a = A[i], b = B[i];
                const lapA = (A[y0 + xm] + A[y0 + xp] + A[ym + x] + A[yp + x]) * 0.2 +
                  (A[ym + xm] + A[ym + xp] + A[yp + xm] + A[yp + xp]) * 0.05 - a;
                const lapB = (B[y0 + xm] + B[y0 + xp] + B[ym + x] + B[yp + x]) * 0.2 +
                  (B[ym + xm] + B[ym + xp] + B[yp + xm] + B[yp + xp]) * 0.05 - b;
                const ab2 = a * b * b;
                A2[i] = Math.max(0, Math.min(1, a + (1.0 * lapA - ab2 + f * (1 - a))));
                B2[i] = Math.max(0, Math.min(1, b + (0.5 * lapB + ab2 - (k + f) * b)));
              }
            }
            [A, A2] = [A2, A];
            [B, B2] = [B2, B];
          }
          const d = img.data;
          for (let i = 0; i < S * S; i++) {
            const v = Math.min(1, B[i] * 2.5);
            const p = i * 4;
            d[p]     = Math.round((palette.bgRgb[0] + (palette.primaryRgb[0] - palette.bgRgb[0]) * v + (palette.accentRgb[0] * Math.pow(v, 3))) * 255);
            d[p + 1] = Math.round((palette.bgRgb[1] + (palette.primaryRgb[1] - palette.bgRgb[1]) * v + (palette.accentRgb[1] * Math.pow(v, 3))) * 255);
            d[p + 2] = Math.round((palette.bgRgb[2] + (palette.primaryRgb[2] - palette.bgRgb[2]) * v + (palette.accentRgb[2] * Math.pow(v, 3))) * 255);
            d[p + 3] = 255;
          }
          octx.putImageData(img, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(off, 0, 0, width, height);
        },
      };
    },
  },

  {
    meta: {
      id: 'org-slime-mold',
      name: 'Physarum Slime Mold',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Emergent Physarum chemotaxis network weaving delicate glowing veins across an organic pheromone trail map.',
      tags: ['physarum', 'slime-mold', 'chemotaxis', 'network', 'organic'],
      energyRange: [0.05, 0.85],
      bestFor: ['experimental jazz', 'ambient', 'upright bass', 'slow builds'],
      defaultParams: { palette: 'emerald-smoke', trail: 0.88, bloom: 0.45 },
    },
    create2D: () => {
      const rand = mulberry32(88);
      const agents = Array.from({ length: 280 }, () => {
        const a = rand() * Math.PI * 2;
        return { x: 0.5 + Math.cos(a) * rand() * 0.25, y: 0.5 + Math.sin(a) * rand() * 0.25, a };
      });
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt }) {
          const count = 120 + Math.round(params.complexity * 160);
          const turn = 0.7 + audio.mid * 1.4;
          const speed = (0.09 + audio.energy * 0.16) * params.speed;
          ctx.save();
          for (let i = 0; i < count; i++) {
            const ag = agents[i];
            const bias = Math.sin(ag.x * 16 + sceneTime * 0.7) * Math.cos(ag.y * 14 - sceneTime * 0.5);
            ag.a += (bias * turn + (Math.random() - 0.5) * 1.6) * dt;
            // Gentle inward ring pull
            const dx = 0.5 - ag.x, dy = 0.5 - ag.y;
            const d = Math.hypot(dx, dy);
            if (d > 0.36) ag.a += Math.atan2(dy, dx) * dt * 0.5;
            ag.x = (ag.x + Math.cos(ag.a) * speed * dt + 1) % 1;
            ag.y = (ag.y + Math.sin(ag.a) * speed * dt + 1) % 1;

            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.accentRgb, (i % 40) / 40, 0.82);
            ctx.beginPath();
            ctx.arc(ag.x * width, ag.y * height, 1.8 + audio.beatPulse * 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'org-fractal-tree',
      name: 'Acoustic L-System Tree',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Recursive botanical tree swaying in harmonic winds, blooming luminous blossom tips on treble sparkles.',
      tags: ['l-system', 'tree', 'botanical', 'fractal', 'organic'],
      energyRange: [0.05, 0.8],
      bestFor: ['acoustic jazz', 'ballads', 'guitar solo', 'nature theme'],
      defaultParams: { palette: 'copper-patina', trail: 0.3, bloom: 0.45 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const maxDepth = 6 + Math.round(params.complexity * 3);
        const sway = Math.sin(sceneTime * 0.9) * (0.08 + audio.lowMid * 0.14);
        const spread = 0.38 + params.symmetry * 0.25 + audio.bass * 0.12;

        const branch = (x: number, y: number, len: number, ang: number, d: number) => {
          if (d === 0 || len < 4) {
            ctx.fillStyle = palette.css(palette.accent, 0.55 + audio.treble * 0.45);
            ctx.beginPath();
            ctx.arc(x, y, 2.2 + audio.treble * 4.5, 0, Math.PI * 2);
            ctx.fill();
            return;
          }
          const nx = x + Math.cos(ang) * len;
          const ny = y + Math.sin(ang) * len;
          ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, 1 - d / maxDepth, 0.85);
          ctx.lineWidth = Math.max(0.8, d * 1.45);
          ctx.beginPath();
          ctx.moveTo(x, y); ctx.lineTo(nx, ny);
          ctx.stroke();

          const ratio = 0.72 + audio.energy * 0.05;
          branch(nx, ny, len * ratio, ang - spread + sway, d - 1);
          branch(nx, ny, len * ratio, ang + spread + sway, d - 1);
        };

        ctx.save();
        ctx.lineCap = 'round';
        branch(width * 0.5, height * 0.94, Math.min(width, height) * 0.22 * params.scale, -Math.PI * 0.5, maxDepth);
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'org-game-of-life',
      name: 'Harmonic Game of Life',
      category: 'organic',
      engine: 'canvas2d',
      description: "Beat-seeded Conway's Game of Life cellular automaton displaying glowing age-gradient birth halos.",
      tags: ['game-of-life', 'automata', 'cellular', 'minimal', 'retro'],
      energyRange: [0.08, 0.85],
      bestFor: ['electronic jazz', 'rhythmic grooves', 'minimalist sets'],
      defaultParams: { palette: 'cyber-cyan', trail: 0.35, bloom: 0.4 },
    },
    create2D: () => {
      const cols = 48, rows = 30;
      let grid = new Uint8Array(cols * rows);
      let age = new Uint8Array(cols * rows);
      for (let i = 0; i < grid.length; i++) grid[i] = Math.random() < 0.28 ? 1 : 0;
      let acc = 0;
      return {
        render({ ctx, width, height, audio, params, palette, dt, beatTriggered }) {
          acc += dt * (4 + audio.energy * 6) * params.speed;
          if (beatTriggered) {
            const cx = Math.floor(Math.random() * cols);
            const cy = Math.floor(Math.random() * rows);
            for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) {
              const px = (cx + x + cols) % cols;
              const py = (cy + y + rows) % rows;
              if (Math.random() < 0.55) grid[py * cols + px] = 1;
            }
          }
          if (acc >= 1) {
            acc = 0;
            const next = new Uint8Array(cols * rows);
            for (let y = 0; y < rows; y++) {
              for (let x = 0; x < cols; x++) {
                let n = 0;
                for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                  if (dx === 0 && dy === 0) continue;
                  n += grid[((y + dy + rows) % rows) * cols + ((x + dx + cols) % cols)];
                }
                const i = y * cols + x;
                next[i] = grid[i] ? (n === 2 || n === 3 ? 1 : 0) : (n === 3 ? 1 : 0);
                age[i] = next[i] ? Math.min(20, age[i] + 1) : Math.max(0, age[i] - 2);
              }
            }
            grid = next;
          }
          const cw = width / cols, ch = height / rows;
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const i = y * cols + x;
              if (age[i] === 0 && !grid[i]) continue;
              const u = age[i] / 20;
              ctx.fillStyle = grid[i] ? mixRgb(palette.accentRgb, palette.primaryRgb, u, 0.92) : palette.css(palette.secondary, u * 0.4);
              ctx.beginPath();
              ctx.roundRect(x * cw + 2, y * ch + 2, cw - 4, ch - 4, 4);
              ctx.fill();
            }
          }
        },
      };
    },
  },

  {
    meta: {
      id: 'org-bioluminescent-jelly',
      name: 'Bioluminescent Medusae',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Ethereal deep-sea glowing jellyfish drifting upward with rippling bell umbrellas and trailing silk tentacles.',
      tags: ['jellyfish', 'bioluminescent', 'ocean', 'organic', 'ambient'],
      energyRange: [0.05, 0.75],
      bestFor: ['slow ballads', 'late night quartet', 'outros', 'ambient jazz'],
      defaultParams: { palette: 'bioluminescent', trail: 0.45, bloom: 0.65 },
    },
    create2D: () => {
      const rand = mulberry32(33);
      const jellies = Array.from({ length: 7 }, (_, i) => ({
        x: 0.12 + (i / 6) * 0.76,
        y: rand(),
        s: 0.7 + rand() * 0.75,
        phase: rand() * Math.PI * 2,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt }) {
          const count = 3 + Math.round(params.complexity * 4);
          ctx.save();
          for (let j = 0; j < count; j++) {
            const jl = jellies[j];
            const pulse = 0.5 + 0.5 * Math.sin(sceneTime * 2.1 + jl.phase);
            jl.y -= (0.025 + pulse * 0.035 + audio.bass * 0.03) * dt * params.speed;
            if (jl.y < -0.25) { jl.y = 1.18; jl.x = 0.12 + Math.random() * 0.76; }
            const cx = jl.x * width + Math.sin(sceneTime * 0.6 + jl.phase) * 28;
            const cy = jl.y * height;
            const r = Math.min(width, height) * 0.068 * jl.s * params.scale * (0.86 + pulse * 0.24 + audio.beatPulse * 0.08);

            // Trailing tentacles
            for (let t = -3; t <= 3; t++) {
              ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, Math.abs(t) / 3, 0.52);
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              for (let s = 0; s <= 12; s++) {
                const v = s / 12;
                const tx = cx + t * r * 0.2 + Math.sin(v * 5 - sceneTime * 2.8 + jl.phase + t) * r * 0.35 * v;
                const ty = cy + v * r * 2.8;
                if (s === 0) ctx.moveTo(tx, ty);
                else ctx.lineTo(tx, ty);
              }
              ctx.stroke();
            }

            // Bell glow dome
            const g = ctx.createRadialGradient(cx, cy - r * 0.2, 2, cx, cy, r * 1.4);
            g.addColorStop(0, palette.css(palette.accent, 0.9));
            g.addColorStop(0.55, palette.css(palette.primary, 0.62));
            g.addColorStop(1, palette.css(palette.secondary, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, r * 1.1, Math.PI, 0);
            ctx.quadraticCurveTo(cx + r * 0.6, cy + r * 0.28, cx, cy + r * 0.08);
            ctx.quadraticCurveTo(cx - r * 0.6, cy + r * 0.28, cx - r * 1.1, cy);
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'org-aurora-curtains',
      name: 'Borealis Aurora Curtains',
      category: 'organic',
      engine: 'webgl2',
      description: 'Shimmering Northern Lights ribbons rippling silently over a starlit arctic horizon.',
      tags: ['aurora', 'borealis', 'sky', 'atmospheric', 'shader'],
      energyRange: [0.05, 0.75],
      bestFor: ['nordic jazz', 'ECM ballads', 'intros', 'outros'],
      defaultParams: { palette: 'arctic-aurora', bloom: 0.6 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution;
        float t = u_time * 0.22 * P_SPEED;
        vec3 col = u_bg * 0.6;
        // Distant stars
        vec2 sg = floor(uv * vec2(160.0, 90.0));
        float star = pow(hash21(sg), 28.0) * (0.6 + 0.4 * sin(u_time * 3.0 + sg.x));
        col += u_col3 * star * 0.85;

        // Stacked aurora curtains
        for (int i = 0; i < 4; i++) {
          float fi = float(i);
          float x = uv.x * (2.6 + fi * 0.7) / max(0.35, P_SCALE);
          float ribbon = 0.34 + fi * 0.13 + sin(x * 2.2 + t * (1.1 + fi * 0.3)) * 0.09
            + (fbm2(vec2(x * 0.9, t * 0.5 + fi * 3.1)) - 0.5) * (0.24 + A_MID * 0.12);
          float d = abs(uv.y - ribbon);
          float rays = 0.6 + 0.4 * sin(x * 18.0 + fbm2(vec2(x * 4.0, t)) * 6.0);
          float mask = smoothstep(0.18, 0.0, d) * smoothstep(0.08, 0.45, uv.y) * rays;
          vec3 ac = mix(u_col1, mix(u_col2, u_col3, fi / 4.0), clamp((uv.y - ribbon) * 5.0 + 0.5, 0.0, 1.0));
          col += ac * mask * (0.38 + A_ENERGY * 0.52) * (1.0 - fi * 0.12);
        }
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'org-lightning-branches',
      name: 'Lichtenberg Lightning Arcs',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Recursive dielectric breakdown lightning branches crackling outward across the canvas on energetic hits.',
      tags: ['lightning', 'electric', 'lichtenberg', 'dramatic', 'energy'],
      energyRange: [0.3, 1.0],
      bestFor: ['drum solo', 'electric fusion', 'guitar shred', 'climaxes'],
      defaultParams: { palette: 'cyber-cyan', trail: 0.62, bloom: 0.85 },
    },
    create2D: () => {
      const bolt = (ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, disp: number, depth: number) => {
        if (depth <= 0) {
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
          return;
        }
        const mx = (x0 + x1) * 0.5 + (Math.random() - 0.5) * disp;
        const my = (y0 + y1) * 0.5 + (Math.random() - 0.5) * disp;
        bolt(ctx, x0, y0, mx, my, disp * 0.55, depth - 1);
        bolt(ctx, mx, my, x1, y1, disp * 0.55, depth - 1);
        if (Math.random() < 0.25 && depth > 2) {
          bolt(ctx, mx, my, mx + (Math.random() - 0.5) * disp * 2.2, my + Math.abs(disp) * 1.4, disp * 0.45, depth - 2);
        }
      };
      return {
        render({ ctx, width, height, audio, params, palette, beatTriggered }) {
          const bolts = beatTriggered ? 2 : (Math.random() < 0.14 + audio.treble * 0.35 ? 1 : 0);
          ctx.save();
          ctx.shadowColor = palette.primary;
          ctx.shadowBlur = params.bloom * 30;
          for (let b = 0; b < bolts; b++) {
            const x0 = width * (0.2 + Math.random() * 0.6);
            const x1 = x0 + (Math.random() - 0.5) * width * 0.45;
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 2.4 + audio.energy * 2.0;
            bolt(ctx, x0, 0, x1, height, 120 * params.scale, 5);
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'org-ink-diffusion',
      name: 'Sumi-e Ink Blossoms',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Soft translucent watercolor and Sumi-e ink droplets blooming gently like calligraphy on rice paper.',
      tags: ['ink', 'watercolor', 'sumi-e', 'painterly', 'organic'],
      energyRange: [0.05, 0.75],
      bestFor: ['quiet ballads', 'flute', 'zen jazz', 'outros'],
      defaultParams: { palette: 'monochrome-ink', trail: 0.78, bloom: 0.2 },
    },
    create2D: () => {
      interface Drop { x: number; y: number; r: number; maxR: number; hue: number; seed: number }
      const drops: Drop[] = [];
      return {
        render({ ctx, width, height, audio, params, palette, dt, beatTriggered }) {
          if (beatTriggered || (drops.length < 10 && Math.random() < 0.08 + audio.energy * 0.12)) {
            drops.push({
              x: Math.random() * width,
              y: Math.random() * height,
              r: 6,
              maxR: (90 + Math.random() * 140) * params.scale,
              hue: Math.random(),
              seed: Math.random() * 100,
            });
          }
          ctx.save();
          for (let i = drops.length - 1; i >= 0; i--) {
            const d = drops[i];
            d.r += (36 + audio.energy * 48) * params.speed * dt;
            const alpha = Math.max(0, 1 - d.r / d.maxR) * 0.22;
            if (alpha <= 0.005) { drops.splice(i, 1); continue; }
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, d.hue, alpha);
            ctx.beginPath();
            for (let k = 0; k <= 24; k++) {
              const a = (k / 24) * Math.PI * 2;
              const wobble = 1 + 0.18 * Math.sin(a * 5 + d.seed) + 0.1 * Math.cos(a * 9 - d.seed);
              const px = d.x + Math.cos(a) * d.r * wobble;
              const py = d.y + Math.sin(a) * d.r * wobble;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'org-neural-synapses',
      name: 'Firing Neural Synapses',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Biological neural graph firing luminous action-potential pulses across synaptic bridges on musical onsets.',
      tags: ['neural', 'synapse', 'network', 'brain', 'pulses'],
      energyRange: [0.1, 0.9],
      bestFor: ['fusion', 'fast bebop', 'interplay', 'modern jazz'],
      defaultParams: { palette: 'cosmic-violet', trail: 0.4, bloom: 0.6 },
    },
    create2D: () => {
      const rand = mulberry32(12);
      const nodes = Array.from({ length: 34 }, () => ({ x: 0.08 + rand() * 0.84, y: 0.12 + rand() * 0.76, glow: 0 }));
      const edges: Array<[number, number]> = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < 0.25) edges.push([i, j]);
        }
      }
      const pulses: Array<{ e: number; t: number; spd: number }> = [];
      return {
        render({ ctx, width, height, audio, params, palette, dt, beatTriggered }) {
          if (beatTriggered || Math.random() < audio.spectralFlux * 0.6) {
            for (let k = 0; k < 3; k++) pulses.push({ e: Math.floor(Math.random() * edges.length), t: 0, spd: 1.2 + Math.random() * 1.4 });
          }
          ctx.save();
          ctx.strokeStyle = palette.css(palette.primary, 0.2);
          ctx.lineWidth = 1.2;
          for (const [a, b] of edges) {
            ctx.beginPath();
            ctx.moveTo(nodes[a].x * width, nodes[a].y * height);
            ctx.lineTo(nodes[b].x * width, nodes[b].y * height);
            ctx.stroke();
          }
          for (let i = pulses.length - 1; i >= 0; i--) {
            const p = pulses[i];
            p.t += p.spd * params.speed * dt;
            if (p.t >= 1) { nodes[edges[p.e][1]].glow = 1; pulses.splice(i, 1); continue; }
            const [a, b] = edges[p.e];
            const px = (nodes[a].x + (nodes[b].x - nodes[a].x) * p.t) * width;
            const py = (nodes[a].y + (nodes[b].y - nodes[a].y) * p.t) * height;
            ctx.fillStyle = palette.accent;
            ctx.shadowColor = palette.accent;
            ctx.shadowBlur = params.bloom * 20;
            ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fill();
          }
          for (const n of nodes) {
            n.glow = Math.max(0, n.glow - dt * 1.8);
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.accentRgb, n.glow, 0.55 + n.glow * 0.45);
            ctx.beginPath(); ctx.arc(n.x * width, n.y * height, 4 + n.glow * 7, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'org-mycelium-growth',
      name: 'Mycelium Tendril Bloom',
      category: 'organic',
      engine: 'canvas2d',
      description: 'Organic fungal mycelium filaments weaving radial branching arcs toward harmonic peaks across the frame.',
      tags: ['mycelium', 'tendrils', 'growth', 'organic', 'web'],
      energyRange: [0.05, 0.8],
      bestFor: ['spiritual jazz', 'bass intro', 'textured ambient', 'outros'],
      defaultParams: { palette: 'acid-prism', trail: 0.72, bloom: 0.45 },
    },
    create2D: () => {
      const rand = mulberry32(606);
      const tips = Array.from({ length: 18 }, (_, i) => ({
        x: 0.5,
        y: 0.5,
        a: (i / 18) * Math.PI * 2 + rand() * 0.3,
        hue: i / 17,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, dt }) {
          ctx.save();
          const speed = (0.06 + audio.energy * 0.14) * params.speed;
          for (const tp of tips) {
            const ox = tp.x * width, oy = tp.y * height;
            tp.a += (Math.random() - 0.5) * (1.8 + audio.mid * 2.2) * dt;
            tp.x += Math.cos(tp.a) * speed * dt;
            tp.y += Math.sin(tp.a) * speed * dt;
            if (tp.x < 0.05 || tp.x > 0.95 || tp.y < 0.05 || tp.y > 0.95) {
              tp.x = 0.5; tp.y = 0.5; tp.a = Math.random() * Math.PI * 2;
              continue;
            }
            ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, tp.hue, 0.72);
            ctx.lineWidth = 1.6 + audio.bass * 2.2;
            ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(tp.x * width, tp.y * height); ctx.stroke();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'org-solar-coronas',
      name: 'Solar Eclipse Corona',
      category: 'organic',
      engine: 'webgl2',
      description: 'Fiery plasma corona loops roaring gracefully around a total solar eclipse disk.',
      tags: ['solar', 'eclipse', 'corona', 'plasma', 'fire', 'shader'],
      energyRange: [0.15, 0.95],
      bestFor: ['brass climax', 'sun-ra jazz', 'epic intro', 'finale'],
      defaultParams: { palette: 'solar-flare', bloom: 0.75 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        float r = length(uv);
        float a = atan(uv.y, uv.x);
        float sunR = 0.25 + A_BASS * 0.03;
        float t = u_time * 0.45 * P_SPEED;
        float n = fbm2(vec2(a * 4.0 + t * 0.3, r * 6.0 - t * 0.9));
        float n2 = fbm2(vec2(a * 8.0 - t * 0.4, r * 9.0 - t * 1.4));
        float flare = smoothstep(0.58 + A_ENERGY * 0.28, sunR, r - n * 0.14 - n2 * 0.07);
        float rim = smoothstep(0.055, 0.0, abs(r - sunR));
        vec3 col = u_bg * 0.4;
        col += mix(u_col2, u_col1, clamp((r - sunR) * 3.0, 0.0, 1.0)) * flare * (0.7 + A_ENERGY * 0.9);
        col += u_col3 * rim * (1.2 + A_BEAT * 1.1);
        float disk = smoothstep(sunR - 0.008, sunR + 0.008, r);
        col *= mix(0.03, 1.0, disk);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },
];
