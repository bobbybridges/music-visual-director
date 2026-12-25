import type { SceneDefinition } from '../types';
import { fbm2, mixRgb, mulberry32 } from './helpers2d';

export const CAT05_PHYSICS: SceneDefinition[] = [
  {
    meta: {
      id: 'phys-boids-flock',
      name: 'Reynolds Boids Flock',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Emergent flocking swarm obeying separation, alignment, and cohesion rules around an orbiting harmonic attractor.',
      tags: ['boids', 'swarm', 'physics', 'emergence', 'flocking'],
      energyRange: [0.1, 0.9],
      bestFor: ['piano solos', 'flowing swing', 'bebop lines', 'ensemble interplay'],
      defaultParams: { palette: 'arctic-aurora', trail: 0.55, bloom: 0.5 },
    },
    create2D: () => {
      const rand = mulberry32(101);
      const boids = Array.from({ length: 130 }, () => ({
        x: rand(),
        y: rand(),
        vx: (rand() - 0.5) * 0.28,
        vy: (rand() - 0.5) * 0.28,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt }) {
          const count = 55 + Math.round(params.complexity * 75);
          const ax = 0.5 + Math.cos(sceneTime * 0.65) * 0.28;
          const ay = 0.5 + Math.sin(sceneTime * 0.48) * 0.24;
          const speedMax = (0.34 + audio.energy * 0.35) * params.speed;

          for (let i = 0; i < count; i++) {
            const b = boids[i];
            let sx = 0, sy = 0, cx = 0, cy = 0, vxAvg = 0, vyAvg = 0, n = 0;
            for (let j = 0; j < count; j++) {
              if (i === j) continue;
              const o = boids[j];
              const dx = o.x - b.x;
              const dy = o.y - b.y;
              const d = Math.hypot(dx, dy);
              if (d < 0.09 && d > 0.0001) {
                if (d < 0.032) { sx -= dx / d; sy -= dy / d; }
                cx += o.x; cy += o.y;
                vxAvg += o.vx; vyAvg += o.vy;
                n++;
              }
            }
            if (n > 0) {
              b.vx += ((cx / n - b.x) * 1.1 + (vxAvg / n - b.vx) * 2.2 + sx * 0.05) * dt;
              b.vy += ((cy / n - b.y) * 1.1 + (vyAvg / n - b.vy) * 2.2 + sy * 0.05) * dt;
            }
            // Gently steer toward moving harmonic attractor
            b.vx += (ax - b.x) * (0.9 + audio.bass * 1.8) * dt;
            b.vy += (ay - b.y) * (0.9 + audio.bass * 1.8) * dt;

            const sp = Math.hypot(b.vx, b.vy) || 0.001;
            const clampSp = Math.max(0.14, Math.min(speedMax, sp));
            b.vx = (b.vx / sp) * clampSp;
            b.vy = (b.vy / sp) * clampSp;
            b.x = (b.x + b.vx * dt + 1) % 1;
            b.y = (b.y + b.vy * dt + 1) % 1;
          }

          ctx.save();
          for (let i = 0; i < count; i++) {
            const b = boids[i];
            const ang = Math.atan2(b.vy, b.vx);
            const sz = (6 + audio.beatPulse * 3.5) * params.scale;
            ctx.save();
            ctx.translate(b.x * width, b.y * height);
            ctx.rotate(ang);
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.accentRgb, i / count, 0.9);
            ctx.beginPath();
            ctx.moveTo(sz * 1.4, 0);
            ctx.lineTo(-sz, -sz * 0.55);
            ctx.lineTo(-sz * 0.5, 0);
            ctx.lineTo(-sz, sz * 0.55);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-nbody-gravity',
      name: 'N-Body Orbital Gravity',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Mutual Newtonian gravity simulation with celestial bodies carving luminous elliptical orbits and trails.',
      tags: ['gravity', 'orbits', 'n-body', 'astronomy', 'physics'],
      energyRange: [0.05, 0.8],
      bestFor: ['space jazz', 'ballads', 'modal solos', 'intro'],
      defaultParams: { palette: 'midnight-jazz', trail: 0.78, bloom: 0.65 },
    },
    create2D: () => {
      interface Body { x: number; y: number; vx: number; vy: number; m: number; hue: number }
      let bodies: Body[] = [];
      const seedBodies = () => {
        const rand = mulberry32(7);
        bodies = [{ x: 0, y: 0, vx: 0, vy: 0, m: 14, hue: 1 }];
        for (let i = 0; i < 16; i++) {
          const r = 0.14 + (i / 16) * 0.34;
          const a = rand() * Math.PI * 2;
          const v = Math.sqrt(1.8 / r);
          bodies.push({
            x: Math.cos(a) * r,
            y: Math.sin(a) * r,
            vx: -Math.sin(a) * v,
            vy: Math.cos(a) * v,
            m: 0.4 + rand() * 1.4,
            hue: i / 16,
          });
        }
      };
      seedBodies();
      return {
        render({ ctx, width, height, audio, params, palette, dt }) {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const minDim = Math.min(width, height) * params.scale;
          const n = Math.min(bodies.length, 8 + Math.round(params.complexity * 9));
          const G = (0.14 + audio.bass * 0.08) * Math.max(0.2, params.speed);

          for (let i = 1; i < n; i++) {
            let fx = 0, fy = 0;
            for (let j = 0; j < n; j++) {
              if (i === j) continue;
              const dx = bodies[j].x - bodies[i].x;
              const dy = bodies[j].y - bodies[i].y;
              const d2 = dx * dx + dy * dy + 0.012;
              const inv = (G * bodies[j].m) / Math.pow(d2, 1.5);
              fx += dx * inv;
              fy += dy * inv;
            }
            bodies[i].vx += fx * dt;
            bodies[i].vy += fy * dt;
            bodies[i].x += bodies[i].vx * dt;
            bodies[i].y += bodies[i].vy * dt;
            if (Math.hypot(bodies[i].x, bodies[i].y) > 0.72) {
              bodies[i].vx *= -0.7;
              bodies[i].vy *= -0.7;
            }
          }

          ctx.save();
          ctx.translate(cx, cy);
          // Central star glow
          const starR = 14 + audio.energy * 16;
          const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, starR * 3.5);
          sg.addColorStop(0, palette.accent);
          sg.addColorStop(0.35, palette.css(palette.primary, 0.55));
          sg.addColorStop(1, palette.css(palette.primary, 0));
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.arc(0, 0, starR * 3.5, 0, Math.PI * 2); ctx.fill();

          for (let i = 1; i < n; i++) {
            const b = bodies[i];
            const px = b.x * minDim;
            const py = b.y * minDim;
            const r = 2.5 + b.m * 3.2 + audio.beatPulse * 2;
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, b.hue, 0.95);
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = params.bloom * 18;
            ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-double-pendulum',
      name: 'Chaotic Double Pendulums',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Ensemble of sensitivity-diverging Lagrangian double pendulums painting delicate chaotic ribbon trails.',
      tags: ['pendulum', 'chaos', 'lagrangian', 'physics', 'trails'],
      energyRange: [0.1, 0.9],
      bestFor: ['piano cadenza', 'polyrhythm', 'free jazz', 'drum solo'],
      defaultParams: { palette: 'velvet-crimson', trail: 0.82, bloom: 0.55 },
    },
    create2D: () => {
      interface Pend { a1: number; a2: number; v1: number; v2: number; hue: number }
      const pends: Pend[] = Array.from({ length: 6 }, (_, i) => ({
        a1: Math.PI * 0.65 + i * 0.018,
        a2: Math.PI * 0.5 + i * 0.012,
        v1: 0,
        v2: 0,
        hue: i / 5,
      }));
      const g = 9.81;
      return {
        render({ ctx, width, height, audio, params, palette, dt }) {
          const cx = width * 0.5;
          const cy = height * 0.36;
          const l1 = Math.min(width, height) * 0.22 * params.scale;
          const l2 = l1 * 0.92;
          const count = 2 + Math.round(params.complexity * 4);
          const stepDt = Math.min(0.03, dt * (0.9 + params.speed * 0.6));

          ctx.save();
          ctx.translate(cx, cy);
          for (let i = 0; i < count; i++) {
            const p = pends[i];
            const num1 = -g * 3 * Math.sin(p.a1) - g * Math.sin(p.a1 - 2 * p.a2) - 2 * Math.sin(p.a1 - p.a2) * (p.v2 * p.v2 * 1.0 + p.v1 * p.v1 * Math.cos(p.a1 - p.a2));
            const den1 = 3 - Math.cos(2 * p.a1 - 2 * p.a2);
            const acc1 = num1 / den1;

            const num2 = 2 * Math.sin(p.a1 - p.a2) * (p.v1 * p.v1 * 2 + g * 2 * Math.cos(p.a1) + p.v2 * p.v2 * Math.cos(p.a1 - p.a2));
            const acc2 = num2 / den1;

            p.v1 = (p.v1 + acc1 * stepDt) * 0.9994;
            p.v2 = (p.v2 + acc2 * stepDt) * 0.9994;
            // Keep energized softly by bass
            if (Math.abs(p.v1) + Math.abs(p.v2) < 2.2) {
              p.v1 += (Math.sin(p.a1) >= 0 ? 0.025 : -0.025) * (0.5 + audio.energy);
            }
            p.a1 += p.v1 * stepDt;
            p.a2 += p.v2 * stepDt;

            const x1 = l1 * Math.sin(p.a1);
            const y1 = l1 * Math.cos(p.a1);
            const x2 = x1 + l2 * Math.sin(p.a2);
            const y2 = y1 + l2 * Math.cos(p.a2);

            const col = mixRgb(palette.primaryRgb, palette.secondaryRgb, p.hue, 0.72);
            ctx.strokeStyle = col;
            ctx.lineWidth = i === 0 ? 2.4 : 1.5;
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.fillStyle = i === 0 ? palette.accent : col;
            ctx.shadowColor = palette.accent;
            ctx.shadowBlur = params.bloom * 18;
            ctx.beginPath(); ctx.arc(x2, y2, 5 + audio.beatPulse * 4, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-cloth-mesh',
      name: 'Acoustic Silk Cloth',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Suspended spring-mass silk fabric curtain undulating gracefully across acoustic wind gusts.',
      tags: ['cloth', 'mesh', 'silk', 'waves', 'physics'],
      energyRange: [0.05, 0.85],
      bestFor: ['ballads', 'strings', 'flute', 'ambient jazz'],
      defaultParams: { palette: 'deep-ocean', trail: 0.25, bloom: 0.35 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cols = 18 + Math.round(params.complexity * 14);
        const rows = 12 + Math.round(params.complexity * 10);
        const padX = width * 0.1;
        const padY = height * 0.14;
        const spanW = width - padX * 2;
        const spanH = height - padY * 2;

        const pts: [number, number][][] = [];
        for (let r = 0; r < rows; r++) {
          const row: [number, number][] = [];
          const vr = r / (rows - 1);
          for (let c = 0; c < cols; c++) {
            const uc = c / (cols - 1);
            const sp = audio.spectrum[Math.floor(uc * 96)] ?? 0;
            const pin = vr * vr;
            const wx = Math.sin(vr * 4.5 + uc * 3.0 - sceneTime * 1.9) * (18 + audio.bass * 36) * pin * params.scale;
            const wy = Math.cos(uc * 6.0 + vr * 2.5 - sceneTime * 2.3) * (12 + sp * 40) * pin * params.intensity;
            row.push([padX + uc * spanW + wx, padY + vr * spanH + wy]);
          }
          pts.push(row);
        }

        ctx.save();
        for (let r = 0; r < rows; r++) {
          const vr = r / (rows - 1);
          ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, vr, 0.25 + vr * 0.65);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let c = 0; c < cols; c++) {
            const [px, py] = pts[r][c];
            if (c === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        for (let c = 0; c < cols; c++) {
          const uc = c / (cols - 1);
          ctx.strokeStyle = mixRgb(palette.secondaryRgb, palette.primaryRgb, uc, 0.22 + audio.mid * 0.35);
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (let r = 0; r < rows; r++) {
            const [px, py] = pts[r][c];
            if (r === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'phys-magnetic-field',
      name: 'Dipole Magnetic Field',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Oriented magnetic iron-filing needles aligning dynamically around orbiting north and south acoustic dipoles.',
      tags: ['magnetic', 'field', 'vector-field', 'physics', 'iron-filings'],
      energyRange: [0.05, 0.85],
      bestFor: ['upright bass', 'vibraphone', 'minimal jazz', 'groove'],
      defaultParams: { palette: 'cyber-cyan', trail: 0.25, bloom: 0.45 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const sep = Math.min(width, height) * 0.22 * params.scale;
        const ang = sceneTime * params.rotation * 0.45;
        const poles = [
          { x: width * 0.5 + Math.cos(ang) * sep, y: height * 0.5 + Math.sin(ang) * sep, q: 1 },
          { x: width * 0.5 - Math.cos(ang) * sep, y: height * 0.5 - Math.sin(ang) * sep, q: -1 },
        ];
        const spacing = Math.max(24, 52 - params.complexity * 24);

        ctx.save();
        ctx.lineCap = 'round';
        for (let y = spacing * 0.5; y < height; y += spacing) {
          for (let x = spacing * 0.5; x < width; x += spacing) {
            let fx = 0, fy = 0;
            for (const p of poles) {
              const dx = x - p.x;
              const dy = y - p.y;
              const r2 = dx * dx + dy * dy + 600;
              fx += (p.q * dx) / Math.pow(r2, 1.3);
              fy += (p.q * dy) / Math.pow(r2, 1.3);
            }
            const mag = Math.hypot(fx, fy);
            const angle = Math.atan2(fy, fx);
            const len = spacing * (0.36 + Math.min(0.45, mag * 80000) * (0.5 + audio.energy * 0.8));
            const glow = Math.min(1, mag * 140000);
            ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, glow, 0.35 + glow * 0.65);
            ctx.lineWidth = 1.6 + glow * 1.8;
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(angle) * len * 0.5, y - Math.sin(angle) * len * 0.5);
            ctx.lineTo(x + Math.cos(angle) * len * 0.5, y + Math.sin(angle) * len * 0.5);
            ctx.stroke();
          }
        }

        for (const p of poles) {
          ctx.fillStyle = p.q > 0 ? palette.accent : palette.secondary;
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = params.bloom * 24;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10 + audio.beatPulse * 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'phys-fluid-curl',
      name: 'Curl-Noise Fluid Flow',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Hundreds of silky luminous tracers gliding through a divergence-free curl-noise velocity field.',
      tags: ['fluid', 'flow-field', 'curl-noise', 'particles', 'silky'],
      energyRange: [0.05, 0.9],
      bestFor: ['saxophone solo', 'midnight jazz', 'flowing ballads', 'rhodes'],
      defaultParams: { palette: 'emerald-smoke', trail: 0.82, bloom: 0.5 },
    },
    create2D: () => {
      const rand = mulberry32(55);
      const particles = Array.from({ length: 420 }, () => ({
        x: rand(),
        y: rand(),
        age: rand() * 5,
      }));
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt }) {
          const count = 160 + Math.round(params.complexity * 260);
          const scale = 2.6 / Math.max(0.4, params.scale);
          const spd = (0.09 + audio.energy * 0.22) * params.speed;

          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 0; i < count; i++) {
            const p = particles[i];
            const px = p.x * width;
            const py = p.y * height;
            const n = fbm2(p.x * scale + sceneTime * 0.08, p.y * scale - sceneTime * 0.06, 3);
            const ang = n * Math.PI * 4 + audio.mid * 1.1;
            p.x += Math.cos(ang) * spd * dt;
            p.y += Math.sin(ang) * spd * dt;
            p.age += dt;
            if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1 || p.age > 6.5) {
              p.x = Math.random();
              p.y = Math.random();
              p.age = 0;
              continue;
            }
            ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, (i % 50) / 50, 0.55 + audio.treble * 0.4);
            ctx.lineWidth = 1.6 + audio.beatPulse * 1.5;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(p.x * width, p.y * height);
            ctx.stroke();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-billiard-elastic',
      name: 'Harmonic Elastic Collisions',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Bouncing luminous spheres exchanging momentum in elastic collisions and spawning acoustic impact ripples.',
      tags: ['collisions', 'elastic', 'billiard', 'ripples', 'physics'],
      energyRange: [0.1, 0.9],
      bestFor: ['swing', 'walking bass', 'playful solos', 'percussion'],
      defaultParams: { palette: 'solar-flare', trail: 0.35, bloom: 0.5 },
    },
    create2D: () => {
      const rand = mulberry32(23);
      const balls = Array.from({ length: 24 }, (_, i) => ({
        x: 0.1 + rand() * 0.8,
        y: 0.1 + rand() * 0.8,
        vx: (rand() - 0.5) * 0.35,
        vy: (rand() - 0.5) * 0.35,
        r: 12 + rand() * 14,
        hue: i / 23,
      }));
      const ripples: Array<{ x: number; y: number; r: number; a: number }> = [];
      return {
        render({ ctx, width, height, audio, params, palette, dt }) {
          const count = 10 + Math.round(params.complexity * 14);
          const speedMul = (0.7 + audio.energy * 1.2) * params.speed;
          for (let i = 0; i < count; i++) {
            const b = balls[i];
            b.x += b.vx * dt * speedMul;
            b.y += b.vy * dt * speedMul;
            if (b.x < 0.04 || b.x > 0.96) { b.vx *= -1; b.x = Math.max(0.04, Math.min(0.96, b.x)); }
            if (b.y < 0.06 || b.y > 0.94) { b.vy *= -1; b.y = Math.max(0.06, Math.min(0.94, b.y)); }
          }

          for (let i = 0; i < count; i++) {
            for (let j = i + 1; j < count; j++) {
              const a = balls[i], b = balls[j];
              const dx = (b.x - a.x) * width;
              const dy = (b.y - a.y) * height;
              const d = Math.hypot(dx, dy);
              const minD = (a.r + b.r) * params.scale;
              if (d < minD && d > 0.01) {
                const nx = dx / d, ny = dy / d;
                const dvx = b.vx - a.vx, dvy = b.vy - a.vy;
                const vn = dvx * nx + dvy * ny;
                if (vn < 0) {
                  a.vx += nx * vn; a.vy += ny * vn;
                  b.vx -= nx * vn; b.vy -= ny * vn;
                  ripples.push({ x: (a.x + b.x) * 0.5 * width, y: (a.y + b.y) * 0.5 * height, r: 6, a: 0.9 });
                }
              }
            }
          }

          ctx.save();
          for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += 160 * dt;
            rp.a -= dt * 1.4;
            if (rp.a <= 0) { ripples.splice(i, 1); continue; }
            ctx.strokeStyle = palette.css(palette.accent, rp.a * 0.65);
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
          }

          for (let i = 0; i < count; i++) {
            const b = balls[i];
            const px = b.x * width, py = b.y * height;
            const r = b.r * params.scale * (1 + audio.beatPulse * 0.14);
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, b.hue, 0.88);
            ctx.shadowColor = ctx.fillStyle;
            ctx.shadowBlur = params.bloom * 18;
            ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-fireworks-burst',
      name: 'Ballistic Harmonic Bursts',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Beat-triggered ballistic sparks blooming under gravity and aerodynamic drag like celebratory brass fireworks.',
      tags: ['fireworks', 'ballistics', 'sparks', 'beats', 'celebration'],
      energyRange: [0.2, 1.0],
      bestFor: ['drum solo', 'finale', 'big band climax', 'cymbal crashes'],
      defaultParams: { palette: 'golden-brass', trail: 0.72, bloom: 0.75 },
    },
    create2D: () => {
      interface Spark { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; hue: number }
      const sparks: Spark[] = [];
      let cooldown = 0;
      const spawnBurst = (cx: number, cy: number, n: number, power: number) => {
        const baseHue = Math.random();
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
          const sp = (90 + Math.random() * 240) * power;
          sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, maxLife: 1.1 + Math.random() * 1.1, hue: baseHue });
        }
      };
      return {
        render({ ctx, width, height, audio, params, palette, dt, beatTriggered }) {
          cooldown -= dt;
          if (beatTriggered || cooldown <= 0) {
            const bx = width * (0.2 + Math.random() * 0.6);
            const by = height * (0.2 + Math.random() * 0.48);
            spawnBurst(bx, by, 28 + Math.round(params.complexity * 32), 0.7 + audio.energy * 0.9);
            cooldown = Math.max(0.28, 1.1 - audio.energy * 0.65);
          }
          if (sparks.length > 520) sparks.splice(0, sparks.length - 520);

          ctx.save();
          for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.life += dt;
            if (s.life >= s.maxLife) { sparks.splice(i, 1); continue; }
            s.vy += 180 * dt;
            s.vx *= Math.pow(0.45, dt);
            s.vy *= Math.pow(0.45, dt);
            s.x += s.vx * dt * params.speed;
            s.y += s.vy * dt * params.speed;
            const alpha = 1 - s.life / s.maxLife;
            ctx.fillStyle = mixRgb(palette.accentRgb, palette.primaryRgb, s.hue, alpha);
            ctx.shadowColor = palette.accent;
            ctx.shadowBlur = params.bloom * 12;
            ctx.beginPath(); ctx.arc(s.x, s.y, 1.8 + alpha * 3.0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-sand-dunes',
      name: 'Cymatic Sand Particles',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Thousands of vibrating acoustic sand grains settling organically along evolving harmonic resonance contours.',
      tags: ['cymatics', 'sand', 'particles', 'acoustics', 'physics'],
      energyRange: [0.05, 0.9],
      bestFor: ['vibraphone', 'percussion', 'ambient jazz', 'bass solo'],
      defaultParams: { palette: 'escher-woodcut', trail: 0.45, bloom: 0.35 },
    },
    create2D: () => {
      const rand = mulberry32(404);
      const grains = Array.from({ length: 1400 }, () => ({ x: rand() * 2 - 1, y: rand() * 2 - 1 }));
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt }) {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const half = Math.min(width, height) * 0.44 * params.scale;
          const count = 650 + Math.round(params.complexity * 750);
          const n = 2 + Math.floor(params.symmetry * 3);
          const m = 3 + Math.floor(Math.sin(sceneTime * 0.16) * 2 + 2);
          const jitter = (0.015 + audio.energy * 0.08) * params.speed;

          ctx.save();
          ctx.fillStyle = palette.accent;
          for (let i = 0; i < count; i++) {
            const p = grains[i];
            const val = Math.cos(n * Math.PI * p.x) * Math.cos(m * Math.PI * p.y) - Math.cos(m * Math.PI * p.x) * Math.cos(n * Math.PI * p.y);
            const kick = Math.abs(val) * jitter + 0.002;
            p.x += (Math.random() - 0.5) * kick * (dt * 60);
            p.y += (Math.random() - 0.5) * kick * (dt * 60);
            if (Math.abs(p.x) > 1) p.x = Math.random() * 2 - 1;
            if (Math.abs(p.y) > 1) p.y = Math.random() * 2 - 1;

            const px = cx + p.x * half;
            const py = cy + p.y * half;
            ctx.fillStyle = Math.abs(val) < 0.25 ? palette.accent : palette.css(palette.primary, 0.55);
            ctx.fillRect(px, py, 2.2, 2.2);
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-spring-web',
      name: 'Elastic Spring Lattice',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Interconnected Hookean spring web snapping and rippling dynamically when plucked by drum and bass transients.',
      tags: ['spring', 'lattice', 'web', 'hooke', 'physics'],
      energyRange: [0.1, 0.9],
      bestFor: ['upright bass', 'drum solo', 'modern fusion', 'rhythmic breaks'],
      defaultParams: { palette: 'neon-tokyo', trail: 0.3, bloom: 0.45 },
    },
    create2D: () => {
      const cols = 12, rows = 8;
      const disp = new Float32Array(cols * rows);
      const vel = new Float32Array(cols * rows);
      return {
        render({ ctx, width, height, audio, params, palette, dt, beatTriggered }) {
          if (beatTriggered || Math.random() < audio.bass * 0.14) {
            const idx = Math.floor(Math.random() * cols * rows);
            vel[idx] += 9.0 + audio.energy * 12;
          }
          // Spring solver
          for (let r = 1; r < rows - 1; r++) {
            for (let c = 1; c < cols - 1; c++) {
              const i = r * cols + c;
              const avg = (disp[i - 1] + disp[i + 1] + disp[i - cols] + disp[i + cols]) * 0.25;
              const force = (avg - disp[i]) * 26 - disp[i] * 3.2;
              vel[i] = (vel[i] + force * dt) * Math.pow(0.18, dt);
            }
          }
          for (let i = 0; i < disp.length; i++) disp[i] += vel[i] * dt;

          const padX = width * 0.08, padY = height * 0.12;
          const cw = (width - padX * 2) / (cols - 1);
          const ch = (height - padY * 2) / (rows - 1);
          const pt = (r: number, c: number): [number, number] => [
            padX + c * cw,
            padY + r * ch - disp[r * cols + c] * 26 * params.scale,
          ];

          ctx.save();
          ctx.lineWidth = 1.6;
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const [x, y] = pt(r, c);
              const e = Math.min(1, Math.abs(disp[r * cols + c]) * 1.4);
              ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, e, 0.45 + e * 0.55);
              if (c < cols - 1) {
                const [nx, ny] = pt(r, c + 1);
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
              }
              if (r < rows - 1) {
                const [nx, ny] = pt(r + 1, c);
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
              }
              ctx.fillStyle = e > 0.3 ? palette.accent : palette.secondary;
              ctx.beginPath(); ctx.arc(x, y, 2.5 + e * 5, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'phys-wave-ripple',
      name: 'Shallow-Water Wave Tank',
      category: 'physics',
      engine: 'canvas2d',
      description: 'Real-time 2D wave-equation interference tank dropping luminous ripples on musical transients and beats.',
      tags: ['water', 'ripples', 'interference', 'wave-equation', 'physics'],
      energyRange: [0.05, 0.85],
      bestFor: ['piano ballad', 'vibraphone', 'rainy noir', 'intros'],
      defaultParams: { palette: 'deep-ocean', trail: 0.25, bloom: 0.45 },
    },
    create2D: () => {
      const N = 48;
      let cur = new Float32Array(N * N);
      let prev = new Float32Array(N * N);
      return {
        render({ ctx, width, height, audio, params, palette, beatTriggered }) {
          if (beatTriggered || Math.random() < 0.08 + audio.treble * 0.14) {
            const rx = 4 + Math.floor(Math.random() * (N - 8));
            const ry = 4 + Math.floor(Math.random() * (N - 8));
            cur[ry * N + rx] = 2.6 + audio.energy * 3.0;
          }
          const next = new Float32Array(N * N);
          for (let y = 1; y < N - 1; y++) {
            for (let x = 1; x < N - 1; x++) {
              const i = y * N + x;
              next[i] = ((cur[i - 1] + cur[i + 1] + cur[i - N] + cur[i + N]) * 0.5 - prev[i]) * 0.965;
            }
          }
          prev = cur;
          cur = next;

          const cw = width / N;
          const ch = height / N;
          for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
              const v = Math.max(-1, Math.min(1, cur[y * N + x]));
              const mag = Math.abs(v);
              if (mag < 0.03) continue;
              ctx.fillStyle = v > 0
                ? mixRgb(palette.primaryRgb, palette.accentRgb, mag, mag * 0.92)
                : mixRgb(palette.secondaryRgb, palette.bgRgb, 0.4, mag * 0.65);
              const r = Math.min(cw, ch) * (0.3 + mag * 0.72) * params.scale;
              ctx.beginPath();
              ctx.arc((x + 0.5) * cw, (y + 0.5) * ch, r * 0.65, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        },
      };
    },
  },
];
