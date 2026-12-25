import type { SceneDefinition } from '../types';
import { mixRgb } from './helpers2d';

export const CAT07_FRACTALS2D: SceneDefinition[] = [
  {
    meta: {
      id: 'frac2d-mandelbrot-zoom',
      name: 'Mandelbrot Orbit Trap',
      category: 'fractals2d',
      engine: 'webgl2',
      description: 'Smoothly zooming orbit-trapped Mandelbrot fractal highlighting intricate filigree seahorse valleys.',
      tags: ['mandelbrot', 'fractal', 'complex', 'orbit-trap', 'shader'],
      energyRange: [0.1, 0.9],
      bestFor: ['psychedelic jazz', 'deep solo', 'fusion', 'exploration'],
      defaultParams: { palette: 'cosmic-violet', bloom: 0.45 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV();
        float zoom = exp(-mod(u_time * 0.25 * P_SPEED, 7.5)) * 1.6 / max(0.3, P_SCALE);
        vec2 center = vec2(-0.7436438, 0.1318259);
        vec2 c = center + uv * zoom * rot2D(u_time * P_ROT * 0.1);
        vec2 z = vec2(0.0);
        float trap = 1e9;
        float it = 0.0;
        const int MAX_IT = 72;
        for (int i = 0; i < MAX_IT; i++) {
          z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
          trap = min(trap, abs(length(z) - (0.7 + A_MID * 0.3)));
          if (dot(z, z) > 16.0) break;
          it += 1.0;
        }
        float smoothIt = it < float(MAX_IT) ? (it - log2(log2(max(dot(z, z), 1.001)))) / float(MAX_IT) : 0.0;
        vec3 col = paletteSoft(smoothIt * 4.0 + u_time * 0.06 + trap * 0.8);
        float glow = exp(-trap * 8.0) * (0.4 + A_ENERGY * 0.8);
        col = it >= float(MAX_IT) ? u_bg * 0.5 + u_col1 * glow * 0.5 : col * (0.45 + 0.8 * sqrt(smoothIt)) + u_col3 * glow * 0.4;
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac2d-julia-morph',
      name: 'Morphing Julia Set Dance',
      category: 'fractals2d',
      engine: 'webgl2',
      description: 'Complex Julia set constantly morphing its c-parameter around the cardioid boundary to the music.',
      tags: ['julia', 'fractal', 'complex', 'morph', 'shader'],
      energyRange: [0.1, 0.95],
      bestFor: ['saxophone solo', 'fusion', 'electric keys', 'hypnotic groove'],
      defaultParams: { palette: 'neon-tokyo', bloom: 0.5 },
    },
    fragmentShader: `
      void main() {
        vec2 z = fragUV() * (2.3 / max(0.3, P_SCALE));
        z *= rot2D(u_time * P_ROT * 0.14);
        float a = u_time * 0.28 * P_SPEED;
        vec2 c = vec2(0.7885 * cos(a), 0.7885 * sin(a)) + vec2(A_BASS, A_MID) * 0.08;
        float it = 0.0;
        const int MAX_IT = 64;
        for (int i = 0; i < MAX_IT; i++) {
          z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
          if (dot(z, z) > 12.0) break;
          it += 1.0;
        }
        float v = it / float(MAX_IT);
        vec3 col = mix(u_bg, palette3(v * 3.2 + u_time * 0.08 + A_CENTROID * 0.3), smoothstep(0.0, 0.25, v));
        col *= (0.45 + 0.9 * (1.0 - abs(v - 0.5)));
        if (it >= float(MAX_IT)) col = u_bg * 0.6 + u_col2 * A_BEAT * 0.3;
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac2d-burning-ship',
      name: 'Burning Ship Horizon',
      category: 'fractals2d',
      engine: 'webgl2',
      description: 'Fiery absolute-value Burning Ship fractal resembling cathedrals and ghost galleons aflame.',
      tags: ['burning-ship', 'fractal', 'fire', 'dramatic', 'shader'],
      energyRange: [0.2, 0.95],
      bestFor: ['intense solos', 'brass build', 'dramatic tension', 'rock-jazz'],
      defaultParams: { palette: 'solar-flare', bloom: 0.55 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV();
        uv.y = -uv.y;
        float zoom = 0.14 * (1.0 + 0.35 * sin(u_time * 0.18)) / max(0.3, P_SCALE);
        vec2 c = vec2(-1.755, -0.028) + uv * zoom;
        vec2 z = vec2(0.0);
        float it = 0.0;
        const int MAX_IT = 58;
        for (int i = 0; i < MAX_IT; i++) {
          z = vec2(abs(z.x), abs(z.y));
          z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
          if (dot(z, z) > 16.0) break;
          it += 1.0;
        }
        float v = it / float(MAX_IT);
        vec3 col = mix(u_bg, u_col2, smoothstep(0.0, 0.35, v));
        col = mix(col, u_col1, smoothstep(0.25, 0.65, v));
        col = mix(col, u_col3, smoothstep(0.6, 0.95, v) * (0.6 + A_ENERGY * 0.6));
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac2d-newton-basins',
      name: 'Newton Polynomial Basins',
      category: 'fractals2d',
      engine: 'webgl2',
      description: 'Graceful cubic Newton-Raphson root basins shimmering with crystalline fractal boundary filaments.',
      tags: ['newton', 'fractal', 'complex', 'basins', 'stained-glass', 'shader'],
      energyRange: [0.05, 0.85],
      bestFor: ['modal jazz', 'piano solo', 'contemplative groove'],
      defaultParams: { palette: 'arctic-aurora', bloom: 0.4 },
    },
    fragmentShader: `
      vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
      vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 0.0001); }
      void main() {
        vec2 z = fragUV() * (2.6 / max(0.3, P_SCALE));
        z *= rot2D(u_time * P_ROT * 0.14);
        vec2 relax = vec2(1.0 + sin(u_time * 0.4) * 0.18, A_MID * 0.25);
        float it = 0.0;
        for (int i = 0; i < 28; i++) {
          vec2 z2 = cmul(z, z);
          vec2 f = cmul(z2, z) - vec2(1.0, 0.0);
          vec2 df = 3.0 * z2;
          vec2 stepZ = cdiv(f, df);
          z -= cmul(relax, stepZ);
          if (length(stepZ) < 0.004) break;
          it += 1.0;
        }
        float rootAng = (atan(z.y, z.x) + PI) / TAU;
        float shade = exp(-it * 0.14);
        vec3 col = palette3(rootAng + u_time * 0.04) * (0.28 + 0.95 * shade);
        col += u_col3 * smoothstep(14.0, 26.0, it) * (0.3 + A_BEAT * 0.5);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac2d-sierpinski-carpet',
      name: 'Infinite Sierpinski Carpet',
      category: 'fractals2d',
      engine: 'webgl2',
      description: 'Endless logarithmic zoom into a self-similar geometric Sierpinski carpet vault.',
      tags: ['sierpinski', 'carpet', 'fractal', 'geometric', 'zoom', 'shader'],
      energyRange: [0.1, 0.9],
      bestFor: ['polyrhythm', 'structured solos', 'minimalist fusion'],
      defaultParams: { palette: 'golden-brass', bloom: 0.4 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        uv *= rot2D(u_time * P_ROT * 0.1);
        float zoom = pow(3.0, mod(u_time * 0.42 * P_SPEED, 2.0));
        uv *= zoom;
        float mask = 1.0;
        float depth = 0.0;
        for (int i = 0; i < 6; i++) {
          vec2 p = fract(uv + 0.5);
          if (p.x > 0.33333 && p.x < 0.66666 && p.y > 0.33333 && p.y < 0.66666) {
            mask = 0.0;
            depth = float(i) / 6.0;
            break;
          }
          uv *= 3.0;
        }
        vec3 col = mask > 0.5
          ? mix(u_col1, u_col3, 0.25 + A_ENERGY * 0.6)
          : mix(u_bg, u_col2, depth * 0.75 + A_BASS * 0.25);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac2d-dragon-curve',
      name: 'Heighway Dragon Curve',
      category: 'fractals2d',
      engine: 'canvas2d',
      description: 'Folding recursive Heighway dragon curve unfurling gracefully like golden origami ink.',
      tags: ['dragon-curve', 'origami', 'fractal', 'minimal', 'line'],
      energyRange: [0.05, 0.8],
      bestFor: ['intros', 'solo piano', 'minimal jazz', 'eastern modes'],
      defaultParams: { palette: 'golden-brass', trail: 0.35, bloom: 0.5 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const order = 8 + Math.round(params.complexity * 3);
        const turns: number[] = [];
        for (let i = 0; i < order; i++) {
          const rev = turns.slice().reverse().map((t) => -t);
          turns.push(1, ...rev);
        }
        const total = turns.length;
        const angleFold = Math.PI * (0.5 + Math.sin(sceneTime * 0.28) * 0.08 * (0.4 + audio.mid));
        const len = (Math.min(width, height) * 0.52 * params.scale) / Math.pow(1.414, order);

        ctx.save();
        ctx.translate(width * 0.35, height * 0.55);
        ctx.rotate(sceneTime * params.rotation * 0.12 - order * 0.38);
        let x = 0, y = 0, a = 0;
        const drawN = Math.max(16, Math.floor(total * (0.75 + 0.25 * Math.sin(sceneTime * 0.3))));
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = params.bloom * 16;
        ctx.lineWidth = 1.6 + audio.beatPulse * 1.2;

        const chunk = Math.max(1, Math.floor(drawN / 32));
        for (let i = 0; i < drawN; i += chunk) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, i / drawN, 0.88);
          for (let k = i; k < Math.min(drawN, i + chunk); k++) {
            x += Math.cos(a) * len;
            y += Math.sin(a) * len;
            a += turns[k] * angleFold;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'frac2d-barnsley-ifs',
      name: 'IFS Fractal Flame Fern',
      category: 'fractals2d',
      engine: 'canvas2d',
      description: 'Stochastic Iterated Function System chaos game rendering delicate glowing botanical fern flames.',
      tags: ['ifs', 'fern', 'chaos-game', 'fractal-flame', 'botanical'],
      energyRange: [0.05, 0.8],
      bestFor: ['bossa nova', 'acoustic guitar', 'ballads', 'warm sets'],
      defaultParams: { palette: 'emerald-smoke', trail: 0.72, bloom: 0.5 },
    },
    create2D: () => {
      let x = 0, y = 0;
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const cx = width * 0.5;
          const cy = height * 0.92;
          const s = height * 0.084 * params.scale;
          const sway = Math.sin(sceneTime * 0.8) * 0.03 * (1 + audio.energy * 1.5);
          const pts = 1800 + Math.round(params.complexity * 2400);

          ctx.save();
          for (let i = 0; i < pts; i++) {
            const r = Math.random();
            let nx = 0, ny = 0;
            if (r < 0.01) {
              nx = 0; ny = 0.16 * y;
            } else if (r < 0.85) {
              nx = 0.85 * x + (0.04 + sway) * y;
              ny = -0.04 * x + 0.85 * y + 1.6;
            } else if (r < 0.92) {
              nx = 0.2 * x - 0.26 * y;
              ny = 0.23 * x + 0.22 * y + 1.6;
            } else {
              nx = -0.15 * x + 0.28 * y;
              ny = 0.26 * x + 0.24 * y + 0.44;
            }
            x = nx; y = ny;
            const px = cx + x * s;
            const py = cy - y * s;
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.accentRgb, Math.min(1, y / 10), 0.72);
            ctx.fillRect(px, py, 1.8, 1.8);
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'frac2d-clifford-attractor',
      name: 'Clifford Strange Attractor',
      category: 'fractals2d',
      engine: 'canvas2d',
      description: 'Silky point-cloud density sculpture of a Clifford chaotic strange attractor slowly morphing with the music.',
      tags: ['clifford', 'strange-attractor', 'chaos', 'silky', 'minimal'],
      energyRange: [0.05, 0.85],
      bestFor: ['ambient jazz', 'piano trio', 'outros', 'dreamy solos'],
      defaultParams: { palette: 'champagne-noir', trail: 0.78, bloom: 0.45 },
    },
    create2D: () => {
      let x = 0.1, y = 0.1;
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const cx = width * 0.5;
          const cy = height * 0.5;
          const s = Math.min(width, height) * 0.21 * params.scale;
          const a = -1.7 + Math.sin(sceneTime * 0.18) * 0.22 + audio.bass * 0.08;
          const b = 1.8 + Math.cos(sceneTime * 0.15) * 0.18;
          const c = -0.9 + Math.sin(sceneTime * 0.11) * 0.2 + audio.mid * 0.1;
          const d = -0.4 + Math.cos(sceneTime * 0.13) * 0.18;
          const pts = 2400 + Math.round(params.complexity * 2800);

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(sceneTime * params.rotation * 0.08);
          for (let i = 0; i < pts; i++) {
            const nx = Math.sin(a * y) + c * Math.cos(a * x);
            const ny = Math.sin(b * x) + d * Math.cos(b * y);
            x = nx; y = ny;
            ctx.fillStyle = mixRgb(palette.primaryRgb, palette.accentRgb, (i % 64) / 64, 0.32 + audio.energy * 0.35);
            ctx.fillRect(x * s, y * s, 1.5, 1.5);
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'frac2d-lorenz-butterfly',
      name: 'Lorenz Chaos Butterfly',
      category: 'fractals2d',
      engine: 'canvas2d',
      description: '3D-projected iconic Lorenz strange attractor weaving twin looping chaotic wings across space.',
      tags: ['lorenz', 'butterfly', 'chaos', 'attractor', '3d-projection'],
      energyRange: [0.08, 0.85],
      bestFor: ['bebop', 'improvisation', 'trumpet solo', 'mathematical jazz'],
      defaultParams: { palette: 'blue-note', trail: 0.72, bloom: 0.6 },
    },
    create2D: () => {
      let lx = 0.1, ly = 0, lz = 0;
      const trail: Array<[number, number, number]> = [];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const sigma = 10, rho = 28 + audio.bass * 3, beta = 8 / 3;
          const dtSim = 0.008;
          for (let i = 0; i < 8; i++) {
            const dx = sigma * (ly - lx);
            const dy = lx * (rho - lz) - ly;
            const dz = lx * ly - beta * lz;
            lx += dx * dtSim; ly += dy * dtSim; lz += dz * dtSim;
            trail.push([lx, ly, lz - 25]);
          }
          const maxLen = 420 + Math.round(params.complexity * 500);
          if (trail.length > maxLen) trail.splice(0, trail.length - maxLen);

          const cx = width * 0.5, cy = height * 0.5;
          const s = Math.min(width, height) * 0.0155 * params.scale;
          const yaw = sceneTime * params.rotation * 0.35;
          const cosY = Math.cos(yaw), sinY = Math.sin(yaw);

          ctx.save();
          ctx.shadowColor = palette.primary;
          ctx.shadowBlur = params.bloom * 18;
          for (let i = 1; i < trail.length; i++) {
            const [x0, y0, z0] = trail[i - 1];
            const [x1, y1, z1] = trail[i];
            const sx0 = cx + (x0 * cosY - z0 * sinY) * s;
            const sy0 = cy - y0 * s;
            const sx1 = cx + (x1 * cosY - z1 * sinY) * s;
            const sy1 = cy - y1 * s;
            const u = i / trail.length;
            ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, u, u * 0.95);
            ctx.lineWidth = 1.0 + u * 2.4;
            ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(sx1, sy1); ctx.stroke();
          }
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'frac2d-domain-warp',
      name: 'Liquid Marble Domain Warp',
      category: 'fractals2d',
      engine: 'webgl2',
      description: 'Multi-octave recursive FBM domain warping creating hypnotic liquid silk and agate marble currents.',
      tags: ['domain-warp', 'fbm', 'marble', 'liquid', 'painterly', 'shader'],
      energyRange: [0.05, 0.9],
      bestFor: ['smooth jazz', 'rhodes', 'late night vibe', 'continuous bed'],
      defaultParams: { palette: 'velvet-crimson', bloom: 0.4 },
    },
    fragmentShader: `
      void main() {
        vec2 p = fragUV() * (2.4 / max(0.3, P_SCALE));
        float t = u_time * 0.16 * P_SPEED;
        vec2 q = vec2(fbm2(p + vec2(0.0, t)), fbm2(p + vec2(5.2, 1.3 - t)));
        vec2 r = vec2(fbm2(p + 3.2 * q + vec2(1.7, 9.2) + t * 0.6), fbm2(p + 3.2 * q + vec2(8.3, 2.8) - t * 0.5));
        float f = fbm2(p + 3.6 * r + A_BASS * 0.4);
        vec3 col = mix(u_bg, u_col1, smoothstep(0.1, 0.55, f));
        col = mix(col, u_col2, smoothstep(0.3, 0.8, length(q)));
        col = mix(col, u_col3, smoothstep(0.55, 1.0, length(r) * 0.65) * (0.45 + A_ENERGY * 0.6));
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  {
    meta: {
      id: 'frac2d-kaleido-ifs',
      name: 'Kaleidoscopic IFS Cathedral',
      category: 'fractals2d',
      engine: 'webgl2',
      description: 'Mirror-folded 2D iterated function system cathedral mosaic radiating geometric stained-glass light.',
      tags: ['kifs', 'kaleidoscope', 'cathedral', 'fractal', 'symmetry', 'shader'],
      energyRange: [0.15, 0.95],
      bestFor: ['climaxes', 'big band', 'organ solo', 'psychedelic fusion'],
      defaultParams: { palette: 'acid-prism', bloom: 0.55 },
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        uv *= rot2D(u_time * P_ROT * 0.18);
        vec2 uv0 = uv;
        vec3 finalCol = u_bg * 0.35;
        float iters = 3.0 + floor(P_COMPLEXITY * 2.0);
        for (float i = 0.0; i < 5.0; i += 1.0) {
          if (i >= iters) break;
          uv = fract(uv * 1.55) - 0.5;
          uv *= rot2D(u_time * 0.14 + A_MID * 0.3);
          float d = length(uv) * exp(-length(uv0));
          vec3 col = paletteSoft(length(uv0) + i * 0.32 + u_time * 0.15 + A_CENTROID * 0.25);
          d = sin(d * 8.0 + u_time * (0.9 + A_BASS * 0.5)) / 8.0;
          d = abs(d);
          d = pow(0.014 / max(d, 0.002), 1.15);
          finalCol += col * d * (0.38 + A_ENERGY * 0.45);
        }
        fragColor = vec4(toneMap(finalCol), 1.0);
      }
    `,
  },
];
