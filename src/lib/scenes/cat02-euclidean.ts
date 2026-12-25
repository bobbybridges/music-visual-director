import type { SceneDefinition } from '../types';
import { drawPolygon, mixRgb, mulberry32, rotate3D } from './helpers2d';

export const CAT02_EUCLIDEAN: SceneDefinition[] = [
  {
    meta: {
      id: 'geo-nested-polygons',
      name: 'Nested Euclidean Polygons',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Counter-rotating concentric Euclidean polygons breathing and morphing smoothly with bass and chord energy.',
      tags: ['euclidean', 'polygons', 'minimal', 'geometric', 'clean'],
      energyRange: [0.05, 0.85],
      bestFor: ['intros', 'head melody', 'cool jazz', 'modern quartet'],
      defaultParams: { palette: 'blue-note', trail: 0.35, bloom: 0.5 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.min(width, height) * 0.42 * params.scale;
        const count = 6 + Math.round(params.complexity * 14);
        const sidesBase = 3 + Math.round(params.symmetry * 5);

        ctx.save();
        ctx.translate(cx, cy);
        for (let i = 0; i < count; i++) {
          const u = i / Math.max(1, count - 1);
          const sp = audio.spectrum[Math.floor(u * 96)] ?? 0;
          const r = maxR * (0.12 + u * 0.88) * (1 + sp * 0.12 + audio.beatPulse * 0.06);
          const dir = i % 2 === 0 ? 1 : -1;
          const angle = sceneTime * params.rotation * dir * (0.35 + u * 0.25) + i * 0.14;
          const sides = sidesBase + (i % 3);

          drawPolygon(ctx, 0, 0, r, sides, angle);
          ctx.strokeStyle = mixRgb(palette.accentRgb, palette.primaryRgb, u, 0.35 + sp * 0.65);
          ctx.lineWidth = (1.2 + (1 - u) * 2.0 + sp * 1.6) * (0.75 + params.intensity * 0.35);
          ctx.shadowColor = i % 2 === 0 ? palette.primary : palette.secondary;
          ctx.shadowBlur = params.bloom * 16;
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'geo-flower-of-life',
      name: 'Sacred Flower of Life',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Interlocking hexagonal lattice of overlapping harmonic circles evoking timeless sacred Euclidean geometry.',
      tags: ['sacred', 'flower-of-life', 'circles', 'euclidean', 'zen'],
      energyRange: [0.05, 0.7],
      bestFor: ['spiritual jazz', 'ballads', 'meditative intros', 'flute'],
      defaultParams: { palette: 'champagne-noir', trail: 0.3, bloom: 0.45 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const rings = 2 + Math.round(params.complexity * 2);
        const r = Math.min(width, height) * 0.11 * params.scale * (1 + audio.beatPulse * 0.06);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sceneTime * params.rotation * 0.12);

        // Outer boundary double-circle
        ctx.strokeStyle = palette.css(palette.accent, 0.45 + audio.energy * 0.3);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * (rings + 1.04), 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * (rings + 1.18), 0, Math.PI * 2);
        ctx.stroke();

        // Hex axial coordinates
        for (let q = -rings; q <= rings; q++) {
          for (let s = -rings; s <= rings; s++) {
            const t = -q - s;
            if (Math.max(Math.abs(q), Math.abs(s), Math.abs(t)) > rings) continue;
            const px = r * Math.sqrt(3) * (q + s * 0.5) * 0.577;
            const py = r * 1.5 * s * 0.577;
            const dist = Math.hypot(px, py) / (r * (rings + 1));
            const pulse = 0.5 + 0.5 * Math.sin(dist * 7 - sceneTime * 1.8);
            const sp = audio.spectrum[Math.min(120, Math.floor(dist * 90))] ?? 0;

            ctx.strokeStyle = mixRgb(palette.accentRgb, palette.primaryRgb, dist, 0.25 + sp * 0.65 + pulse * 0.2);
            ctx.lineWidth = 1.1 + sp * 2.0;
            ctx.shadowColor = palette.primary;
            ctx.shadowBlur = params.bloom * sp * 18;
            ctx.beginPath();
            ctx.arc(px, py, r * (0.98 + pulse * 0.04 * audio.energy), 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'geo-metatron-cube',
      name: "Metatron's Cube & Solids",
      category: 'euclidean',
      engine: 'canvas2d',
      description: "Projected 3D Platonic wireframe solids rotating smoothly inside Metatron's 13-node sacred connecting graph.",
      tags: ['metatron', 'platonic', '3d-wireframe', 'sacred', 'euclidean'],
      energyRange: [0.1, 0.85],
      bestFor: ['modal jazz', 'trumpet', 'cerebral solos', 'outros'],
      defaultParams: { palette: 'golden-brass', trail: 0.3, bloom: 0.6 },
    },
    create2D: () => {
      const icoVerts: [number, number, number][] = [
        [0, 1, 1.618], [0, -1, 1.618], [0, 1, -1.618], [0, -1, -1.618],
        [1, 1.618, 0], [-1, 1.618, 0], [1, -1.618, 0], [-1, -1.618, 0],
        [1.618, 0, 1], [-1.618, 0, 1], [1.618, 0, -1], [-1.618, 0, -1],
      ];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const baseR = Math.min(width, height) * 0.3 * params.scale * (0.9 + audio.energy * 0.25);

          ctx.save();
          ctx.translate(cx, cy);

          // Metatron 13 nodes
          const nodes: [number, number][] = [[0, 0]];
          for (let ring = 1; ring <= 2; ring++) {
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2 + sceneTime * params.rotation * 0.12 * (ring === 1 ? 1 : -0.6);
              nodes.push([Math.cos(a) * baseR * 0.48 * ring, Math.sin(a) * baseR * 0.48 * ring]);
            }
          }

          // Connecting edges
          ctx.strokeStyle = palette.css(palette.primary, 0.2 + audio.mid * 0.25);
          ctx.lineWidth = 1;
          for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
              ctx.beginPath();
              ctx.moveTo(nodes[i][0], nodes[i][1]);
              ctx.lineTo(nodes[j][0], nodes[j][1]);
              ctx.stroke();
            }
          }

          // Node circles
          for (let i = 0; i < nodes.length; i++) {
            ctx.strokeStyle = i === 0 ? palette.accent : palette.css(palette.secondary, 0.72);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(nodes[i][0], nodes[i][1], baseR * (0.14 + audio.beatPulse * 0.04), 0, Math.PI * 2);
            ctx.stroke();
          }

          // Rotating projected icosahedron center
          const proj = icoVerts.map(([x, y, z]) => {
            const [rx, ry, rz] = rotate3D(x, y, z, sceneTime * 0.55, sceneTime * 0.72, sceneTime * 0.2);
            const p = 3.6 / (4.8 + rz);
            return [rx * baseR * 0.48 * p, ry * baseR * 0.48 * p] as [number, number];
          });
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 2.0;
          ctx.shadowColor = palette.accent;
          ctx.shadowBlur = params.bloom * 22;
          for (let i = 0; i < proj.length; i++) {
            for (let j = i + 1; j < proj.length; j++) {
              const d = Math.hypot(
                icoVerts[i][0] - icoVerts[j][0],
                icoVerts[i][1] - icoVerts[j][1],
                icoVerts[i][2] - icoVerts[j][2],
              );
              if (d < 2.1) {
                ctx.beginPath();
                ctx.moveTo(proj[i][0], proj[i][1]);
                ctx.lineTo(proj[j][0], proj[j][1]);
                ctx.stroke();
              }
            }
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'geo-golden-spiral',
      name: 'Fibonacci Phyllotaxis',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Golden-angle sunflower phyllotaxis seeds spiraling outward with spectral ripple waves.',
      tags: ['fibonacci', 'golden-ratio', 'spiral', 'phyllotaxis', 'organic-math'],
      energyRange: [0.05, 0.9],
      bestFor: ['piano solos', 'acoustic sets', 'building tension'],
      defaultParams: { palette: 'copper-patina', trail: 0.25, bloom: 0.45 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const count = 220 + Math.round(params.complexity * 380);
        const golden = Math.PI * (3 - Math.sqrt(5)) + Math.sin(sceneTime * 0.14) * 0.008 * (0.3 + audio.mid);
        const spread = Math.min(width, height) * 0.019 * params.scale * (1 + audio.beatPulse * 0.08);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sceneTime * params.rotation * 0.25);

        for (let i = 0; i < count; i++) {
          const u = i / count;
          const r = spread * Math.sqrt(i) * (1.2 + Math.sin(u * 10 - sceneTime * 2.5) * 0.08 * audio.energy);
          const theta = i * golden;
          const sp = audio.spectrum[Math.min(120, Math.floor(u * 110))] ?? 0;
          const dotR = (2.0 + u * 3.5 + sp * 7.5 * params.intensity);
          ctx.fillStyle = mixRgb(palette.accentRgb, palette.primaryRgb, u, 0.55 + sp * 0.45);
          ctx.beginPath();
          ctx.arc(Math.cos(theta) * r, Math.sin(theta) * r, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'geo-voronoi-stained',
      name: 'Voronoi Stained Glass',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Luminous architectural Voronoi cell mosaic orbiting gently like sunlit cathedral stained glass.',
      tags: ['voronoi', 'stained-glass', 'mosaic', 'cathedral'],
      energyRange: [0.1, 0.8],
      bestFor: ['organ trio', 'gospel jazz', 'slow builds', 'ballads'],
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.15, bloom: 0.3 },
    },
    create2D: () => {
      const rand = mulberry32(42);
      const seeds = Array.from({ length: 28 }, (_, i) => ({
        bx: rand(),
        by: rand(),
        vx: (rand() - 0.5) * 0.2,
        vy: (rand() - 0.5) * 0.2,
        band: i % 16,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const count = 12 + Math.round(params.complexity * 14);
          const pts = seeds.slice(0, count).map((s, i) => ({
            x: (s.bx + Math.sin(sceneTime * (0.4 + s.vx) + i) * 0.12) * width,
            y: (s.by + Math.cos(sceneTime * (0.35 + s.vy) + i * 1.3) * 0.12) * height,
            v: audio.spectrum[s.band * 6] ?? 0.2,
          }));

          // Low-res Voronoi cell fill for crisp mosaic aesthetic at 60 FPS
          const cell = 12;
          for (let y = 0; y < height; y += cell) {
            for (let x = 0; x < width; x += cell) {
              let best = 0;
              let d1 = 1e9;
              let d2 = 1e9;
              for (let i = 0; i < count; i++) {
                const dx = x - pts[i].x;
                const dy = y - pts[i].y;
                const d = dx * dx + dy * dy;
                if (d < d1) {
                  d2 = d1;
                  d1 = d;
                  best = i;
                } else if (d < d2) {
                  d2 = d;
                }
              }
              const edge = Math.sqrt(d2) - Math.sqrt(d1);
              if (edge < 5) {
                ctx.fillStyle = palette.bg;
              } else {
                const t = best / count;
                const bright = 0.22 + pts[best].v * 0.72 * params.intensity;
                ctx.fillStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, t, Math.min(1, bright));
              }
              ctx.fillRect(x, y, cell, cell);
            }
          }
        },
      };
    },
  },

  {
    meta: {
      id: 'geo-delaunay-constellation',
      name: 'Triangulated Constellation',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Floating starfield nodes woven into shimmering proximity triangles that pulse along musical transients.',
      tags: ['constellation', 'network', 'triangles', 'minimal', 'stars'],
      energyRange: [0.05, 0.8],
      bestFor: ['nocturnal jazz', 'intros', 'ambient piano', 'outros'],
      defaultParams: { palette: 'midnight-jazz', trail: 0.25, bloom: 0.5 },
    },
    create2D: () => {
      const rand = mulberry32(99);
      const nodes = Array.from({ length: 70 }, () => ({
        x: rand(),
        y: rand(),
        vx: (rand() - 0.5) * 0.04,
        vy: (rand() - 0.5) * 0.04,
        p: rand() * Math.PI * 2,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, dt }) {
          const count = 28 + Math.round(params.complexity * 42);
          const maxDist = Math.min(width, height) * 0.24 * params.scale;
          const speed = params.speed * (0.6 + audio.energy * 1.4);

          for (let i = 0; i < count; i++) {
            const n = nodes[i];
            n.x = (n.x + n.vx * dt * speed + 1) % 1;
            n.y = (n.y + n.vy * dt * speed + 1) % 1;
          }

          ctx.save();
          for (let i = 0; i < count; i++) {
            const ax = nodes[i].x * width;
            const ay = nodes[i].y * height;
            for (let j = i + 1; j < count; j++) {
              const bx = nodes[j].x * width;
              const by = nodes[j].y * height;
              const d = Math.hypot(bx - ax, by - ay);
              if (d < maxDist) {
                const alpha = (1 - d / maxDist) * (0.35 + audio.energy * 0.55);
                ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, 1 - d / maxDist, alpha);
                ctx.lineWidth = 1.0 + audio.beatPulse * 0.8;
                ctx.beginPath();
                ctx.moveTo(ax, ay);
                ctx.lineTo(bx, by);
                ctx.stroke();
              }
            }
          }

          for (let i = 0; i < count; i++) {
            const x = nodes[i].x * width;
            const y = nodes[i].y * height;
            const sp = audio.spectrum[(i * 2) % 110] ?? 0;
            ctx.fillStyle = sp > 0.5 ? palette.accent : palette.primary;
            ctx.shadowColor = palette.accent;
            ctx.shadowBlur = params.bloom * sp * 14;
            ctx.beginPath();
            ctx.arc(x, y, 2 + sp * 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'geo-mandala-kaleidoscope',
      name: 'N-Fold Vector Mandala',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Intricate radially mirrored geometric mandala with petal arcs, diamond spokes, and blooming concentric rings.',
      tags: ['mandala', 'kaleidoscope', 'symmetry', 'radial'],
      energyRange: [0.1, 0.9],
      bestFor: ['world jazz', 'ethio-jazz', 'vibraphone', 'climaxes'],
      defaultParams: { palette: 'arctic-aurora', trail: 0.35, bloom: 0.55 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const folds = 6 + Math.round(params.symmetry * 10);
        const layers = 3 + Math.round(params.complexity * 5);
        const maxR = Math.min(width, height) * 0.44 * params.scale;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sceneTime * params.rotation * 0.2);

        for (let l = 0; l < layers; l++) {
          const u = (l + 1) / layers;
          const sp = audio.spectrum[Math.floor(u * 90)] ?? 0;
          const r = maxR * u * (0.9 + sp * 0.16);
          const color = mixRgb(palette.primaryRgb, palette.secondaryRgb, u, 0.72);
          for (let f = 0; f < folds; f++) {
            ctx.save();
            ctx.rotate((f / folds) * Math.PI * 2 + l * 0.15 * Math.sin(sceneTime * 0.3));
            ctx.strokeStyle = l % 2 === 0 ? color : palette.accent;
            ctx.lineWidth = 1.6 + sp * 1.4;
            ctx.shadowColor = l % 2 === 0 ? palette.primary : palette.secondary;
            ctx.shadowBlur = params.bloom * 12;
            ctx.beginPath();
            ctx.moveTo(r * 0.5, 0);
            ctx.quadraticCurveTo(r * (0.85 + sp * 0.25), r * 0.22, r, 0);
            ctx.quadraticCurveTo(r * (0.85 + sp * 0.25), -r * 0.22, r * 0.5, 0);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'geo-concentric-arcs',
      name: 'Bauhaus Concentric Arcs',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Swiss minimalist broken arcs spinning in crisp tempo-locked bands inspired by vintage Blue Note vinyl sleeves.',
      tags: ['bauhaus', 'swiss', 'minimal', 'arcs', 'clean'],
      energyRange: [0.05, 0.85],
      bestFor: ['cool jazz', 'swing', 'drum intro', 'clean stage'],
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.2, bloom: 0.25 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.min(width, height) * 0.44 * params.scale;
        const rings = 7 + Math.round(params.complexity * 12);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.lineCap = 'butt';
        for (let i = 0; i < rings; i++) {
          const u = i / Math.max(1, rings - 1);
          const sp = audio.spectrum[Math.floor(u * 100)] ?? 0;
          const r = maxR * (0.14 + u * 0.86);
          const dir = i % 2 === 0 ? 1 : -1;
          const startA = sceneTime * params.rotation * dir * (0.35 + (i % 5) * 0.12) + i * 0.8;
          const span = Math.PI * (0.35 + sp * 1.15);

          ctx.strokeStyle = i % 3 === 0 ? palette.accent : i % 3 === 1 ? palette.primary : palette.secondary;
          ctx.lineWidth = (maxR / rings) * (0.45 + sp * 0.35);
          ctx.globalAlpha = 0.55 + sp * 0.45;
          ctx.beginPath();
          ctx.arc(0, 0, r, startA, startA + span);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(0, 0, r, startA + Math.PI, startA + Math.PI + span * 0.6);
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'geo-sri-yantra',
      name: 'Harmonic Interlocking Triangles',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Counter-rotating upward and downward harmonic triangles forming a luminous Sri Yantra acoustic emblem.',
      tags: ['triangles', 'yantra', 'sacred', 'minimal', 'symmetry'],
      energyRange: [0.05, 0.8],
      bestFor: ['spiritual jazz', 'modal', 'brass fanfare', 'intros'],
      defaultParams: { palette: 'solar-flare', trail: 0.32, bloom: 0.55 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.min(width, height) * 0.4 * params.scale;
        const layers = 4 + Math.round(params.complexity * 5);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = palette.css(palette.accent, 0.3);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, maxR * 1.06, 0, Math.PI * 2);
        ctx.stroke();

        for (let i = 0; i < layers; i++) {
          const u = i / Math.max(1, layers - 1);
          const up = i % 2 === 0;
          const r = maxR * (0.28 + u * 0.7) * (1 + audio.beatPulse * 0.08);
          const rot = (up ? -Math.PI / 2 : Math.PI / 2) + Math.sin(sceneTime * 0.4 + i) * 0.14 * (1 + audio.mid) + sceneTime * params.rotation * 0.15 * (up ? 1 : -1);
          drawPolygon(ctx, 0, 0, r, 3, rot);
          ctx.strokeStyle = up ? palette.primary : palette.secondary;
          ctx.lineWidth = 2.0 + audio.energy * 1.6;
          ctx.shadowColor = up ? palette.primary : palette.secondary;
          ctx.shadowBlur = params.bloom * 20;
          ctx.stroke();
        }

        // Bindu center dot
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + audio.bass * 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'geo-euclidean-rhythm',
      name: 'Euclidean Rhythm Necklaces',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Concentric Bjorklund polyrhythm rings (3/8, 5/12, 7/16) with orbiting beat cursors and glowing chord polygons.',
      tags: ['polyrhythm', 'euclidean', 'jazz-time', 'drums', 'rhythm'],
      energyRange: [0.1, 0.95],
      bestFor: ['drum solo', 'odd meter', 'afro-cuban jazz', 'big band'],
      defaultParams: { palette: 'neon-tokyo', trail: 0.25, bloom: 0.55 },
    },
    create2D: () => {
      const bjorklund = (steps: number, pulses: number): boolean[] => {
        const arr: boolean[] = [];
        for (let i = 0; i < steps; i++) arr.push(Math.floor(((i + 1) * pulses) / steps) > Math.floor((i * pulses) / steps));
        return arr;
      };
      const ringsDef = [
        { steps: 8, pulses: 3 },
        { steps: 12, pulses: 5 },
        { steps: 16, pulses: 7 },
        { steps: 12, pulses: 7 },
        { steps: 16, pulses: 11 },
      ];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const maxR = Math.min(width, height) * 0.42 * params.scale;
          const activeRings = Math.max(2, Math.min(5, 2 + Math.round(params.complexity * 3)));

          ctx.save();
          ctx.translate(cx, cy);

          for (let rIdx = 0; rIdx < activeRings; rIdx++) {
            const def = ringsDef[rIdx];
            const pat = bjorklund(def.steps, def.pulses);
            const radius = maxR * ((rIdx + 1) / activeRings);
            const cursor = (sceneTime * (0.45 + rIdx * 0.08) + audio.beatPhase * 0.5) % 1;
            const cAngle = cursor * Math.PI * 2 - Math.PI / 2;

            // Base circle
            ctx.strokeStyle = palette.css(palette.primary, 0.16);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.stroke();

            // Active pulse polygon
            const hits: [number, number][] = [];
            for (let s = 0; s < def.steps; s++) {
              const a = (s / def.steps) * Math.PI * 2 - Math.PI / 2;
              const px = Math.cos(a) * radius;
              const py = Math.sin(a) * radius;
              if (pat[s]) {
                hits.push([px, py]);
                ctx.fillStyle = palette.accent;
                ctx.beginPath();
                ctx.arc(px, py, 4.5 + audio.beatPulse * 4, 0, Math.PI * 2);
                ctx.fill();
              } else {
                ctx.fillStyle = palette.css(palette.secondary, 0.35);
                ctx.beginPath();
                ctx.arc(px, py, 2.2, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            if (hits.length > 1) {
              ctx.strokeStyle = rIdx % 2 === 0 ? palette.primary : palette.secondary;
              ctx.lineWidth = 2.0;
              ctx.shadowColor = ctx.strokeStyle;
              ctx.shadowBlur = params.bloom * 16;
              ctx.beginPath();
              hits.forEach(([hx, hy], idx) => (idx === 0 ? ctx.moveTo(hx, hy) : ctx.lineTo(hx, hy)));
              ctx.closePath();
              ctx.stroke();
            }

            // Orbiting playhead dot
            ctx.fillStyle = palette.accent;
            ctx.beginPath();
            ctx.arc(Math.cos(cAngle) * radius, Math.sin(cAngle) * radius, 7, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'geo-apollonian-circles',
      name: 'Apollonian Circle Packing',
      category: 'euclidean',
      engine: 'canvas2d',
      description: 'Recursive tangent circle packing filling a gilded lens with hypnotic nested geometric spheres.',
      tags: ['apollonian', 'circles', 'packing', 'fractal-geometry', 'euclidean'],
      energyRange: [0.05, 0.8],
      bestFor: ['piano ballad', 'minimalist jazz', 'chamber quartet'],
      defaultParams: { palette: 'escher-woodcut', trail: 0.25, bloom: 0.35 },
    },
    create2D: () => {
      interface Circ { x: number; y: number; r: number; d: number }
      const circles: Circ[] = [];
      const pack = (x: number, y: number, r: number, depth: number, maxD: number) => {
        circles.push({ x, y, r, d: depth });
        if (depth >= maxD || r < 0.04) return;
        const childR = r / 2.15;
        pack(x - childR, y, childR, depth + 1, maxD);
        pack(x + childR, y, childR, depth + 1, maxD);
        const topR = r / 3.0;
        pack(x, y - r + topR, topR, depth + 1, maxD);
        pack(x, y + r - topR, topR, depth + 1, maxD);
      };
      pack(0, 0, 1, 0, 4);

      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const scaleR = Math.min(width, height) * 0.42 * params.scale * (1 + audio.beatPulse * 0.05);
          const maxD = 2 + Math.round(params.complexity * 2);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(sceneTime * params.rotation * 0.14);

          for (const c of circles) {
            if (c.d > maxD) continue;
            const pulse = 1 + (audio.spectrum[(c.d * 20) % 100] ?? 0) * 0.08 * params.intensity;
            const u = c.d / Math.max(1, maxD);
            ctx.strokeStyle = mixRgb(palette.accentRgb, palette.primaryRgb, u, 0.88 - u * 0.25);
            ctx.lineWidth = Math.max(1, 2.8 - c.d * 0.55);
            ctx.beginPath();
            ctx.arc(c.x * scaleR, c.y * scaleR, c.r * scaleR * pulse, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        },
      };
    },
  },
];
