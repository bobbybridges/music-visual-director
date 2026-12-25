import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb, mulberry32 } from './helpers2d';

export const CAT16_FLAT_MATH: SceneDefinition[] = [
  // 1. Shape Builder & Bouncer Arena
  {
    meta: {
      id: 'math-shape-bouncer-lab',
      name: 'Shape Builder & Bouncer Arena',
      category: 'flat-math',
      engine: 'canvas2d',
      description: 'Interactive parametric polygon, star, stadium, and Superformula arena where audio beats spawn bouncing geometric shards tracing pure un-blurred caustic reflection chords.',
      tags: ['shape-builder', 'bouncer', 'caustics', 'superformula', 'physics', 'flat', 'crisp'],
      energyRange: [0.05, 1.0],
      bestFor: ['drum solo', 'polyrhythm', 'interactive jam', 'mathematical showcase'],
      interactionHint: 'Click inside the arena to launch a fresh bouncing ray/shard; move pointer to steer gravity.',
      defaultParams: { palette: 'escher-woodcut', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        {
          type: 'select',
          key: 'arenaShape',
          label: 'Arena Shape',
          default: 'superformula',
          options: [
            { value: 'polygon', label: 'Polygon' },
            { value: 'star', label: 'Star' },
            { value: 'superformula', label: 'Superformula' },
            { value: 'cardioid', label: 'Cardioid' },
          ],
        },
        { type: 'range', key: 'sides', label: 'Symmetry Sides', min: 3, max: 12, step: 1, default: 6 },
        { type: 'range', key: 'bouncers', label: 'Bouncers', min: 4, max: 40, step: 2, default: 18 },
        { type: 'range', key: 'gravity', label: 'Gravity', min: 0, max: 1.5, step: 0.05, default: 0.18 },
        { type: 'toggle', key: 'causticLines', label: 'Caustic Chords', default: true },
      ],
    },
    create2D: () => {
      interface Ball { x: number; y: number; vx: number; vy: number; pts: Array<[number, number]>; colIdx: number }
      const rand = mulberry32(2718);
      const balls: Ball[] = Array.from({ length: 40 }, (_, i) => {
        const a = rand() * Math.PI * 2;
        const spd = 160 + rand() * 140;
        return { x: (rand() - 0.5) * 80, y: (rand() - 0.5) * 80, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, pts: [], colIdx: i % 3 };
      });
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#c9a66b' };

      const arenaRadiusAt = (theta: number, baseR: number, shape: string, sides: number): number => {
        if (shape === 'star') {
          return baseR * (0.78 + 0.24 * Math.cos(sides * theta));
        }
        if (shape === 'cardioid') {
          return baseR * (0.64 + 0.36 * Math.cos(theta - Math.PI * 0.5));
        }
        if (shape === 'superformula') {
          const m = sides;
          const n1 = 1.6, n2 = 2.4, n3 = 2.4;
          const t1 = Math.pow(Math.abs(Math.cos(m * theta * 0.25)), n2);
          const t2 = Math.pow(Math.abs(Math.sin(m * theta * 0.25)), n3);
          const r = Math.pow(t1 + t2, -1 / n1);
          return baseR * clamp(r, 0.45, 1.15);
        }
        // Regular n-gon
        const sector = (Math.PI * 2) / sides;
        const a = ((theta % sector) + sector) % sector - sector * 0.5;
        return baseR * (Math.cos(sector * 0.5) / Math.max(0.25, Math.cos(a)));
      };

      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const shape = String(custom.arenaShape ?? 'superformula');
          const baseSides = Math.max(3, Math.round(Number(custom.sides ?? 6)));
          // Smooth continuous floating Superformula symmetry morphing (zero snapping!)
          const sides = baseSides + Math.sin(sceneTime * 0.32) * 1.6 + (audio.dominantPitch - 0.5) * 1.8;
          const activeCount = Math.min(40, Math.round(Number(custom.bouncers ?? 18)));
          const grav = Number(custom.gravity ?? 0.18) * 320;
          const caustics = custom.causticLines !== false;

          const cx = width * 0.5;
          const cy = height * 0.5;
          const baseR = Math.min(width, height) * 0.4 * params.scale * (0.95 + audio.bass * 0.1);
          const rot = sceneTime * 0.18;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          // Outer crisp mathematical arena boundary
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          for (let i = 0; i <= 180; i++) {
            const a = (i / 180) * Math.PI * 2;
            const r = arenaRadiusAt(a - rot, baseR, shape, sides);
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();

          // Secondary offset hairline echo
          ctx.strokeStyle = palette.css(palette.primary, 0.35);
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          for (let i = 0; i <= 180; i++) {
            const a = (i / 180) * Math.PI * 2;
            const r = arenaRadiusAt(a - rot, baseR * 1.04, shape, sides);
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();

          // Click or bassHit launches an explosive volley of rays
          if (pointer.justClicked || audio.cues.bassHit || audio.cues.midHit) {
            const volley = audio.cues.bassHit ? 4 : 2;
            for (let v = 0; v < volley; v++) {
              const b = balls[(audio.cues.beatCount + v * 3) % activeCount];
              b.x = pointer.justClicked ? (pointer.x - 0.5) * width * 0.4 : 0;
              b.y = pointer.justClicked ? (pointer.y - 0.5) * height * 0.4 : 0;
              const a = rand() * Math.PI * 2;
              const boost = 320 + audio.energy * 140;
              b.vx = Math.cos(a) * boost;
              b.vy = Math.sin(a) * boost;
            }
          }

          const gBiasX = (pointer.x - 0.5) * grav * 0.8;
          const gBiasY = grav;

          for (let i = 0; i < activeCount; i++) {
            const b = balls[i];
            b.vx += gBiasX * dt;
            b.vy += gBiasY * dt;
            const speedBoost = 1 + audio.energy * 0.5;
            b.x += b.vx * dt * speedBoost * params.speed;
            b.y += b.vy * dt * speedBoost * params.speed;

            const theta = Math.atan2(b.y, b.x);
            const dist = Math.hypot(b.x, b.y);
            const maxR = arenaRadiusAt(theta - rot, baseR - 6, shape, sides);

            if (dist >= maxR) {
              // Numerical tangent normal reflection
              const eps = 0.01;
              const rA = arenaRadiusAt(theta - rot - eps, baseR - 6, shape, sides);
              const rB = arenaRadiusAt(theta - rot + eps, baseR - 6, shape, sides);
              const ax = Math.cos(theta - eps) * rA;
              const ay = Math.sin(theta - eps) * rA;
              const bx = Math.cos(theta + eps) * rB;
              const by = Math.sin(theta + eps) * rB;
              const tx = bx - ax;
              const ty = by - ay;
              const len = Math.hypot(tx, ty) || 1;
              let nx = ty / len;
              let ny = -tx / len;
              if (nx * b.x + ny * b.y < 0) { nx = -nx; ny = -ny; }

              b.x = Math.cos(theta) * (maxR - 1);
              b.y = Math.sin(theta) * (maxR - 1);
              const dot = b.vx * nx + b.vy * ny;
              b.vx = b.vx - 2 * dot * nx;
              b.vy = b.vy - 2 * dot * ny;
              // Clamp velocity to avoid runaway
              const vLen = Math.hypot(b.vx, b.vy);
              if (vLen > 340) { b.vx = (b.vx / vLen) * 340; b.vy = (b.vy / vLen) * 340; }

              b.pts.push([b.x, b.y]);
              if (b.pts.length > 14) b.pts.shift();
            }

            const col = b.colIdx === 0 ? palette.primary : b.colIdx === 1 ? palette.secondary : palette.accent;
            if (caustics && b.pts.length >= 2) {
              ctx.strokeStyle = palette.css(col, 0.28 + audio.mid * 0.36);
              ctx.lineWidth = 0.9 + audio.energy * 0.55;
              ctx.beginPath();
              for (let k = 0; k < b.pts.length; k++) {
                if (k === 0) ctx.moveTo(b.pts[k][0], b.pts[k][1]);
                else ctx.lineTo(b.pts[k][0], b.pts[k][1]);
              }
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }

            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(b.x, b.y, 4.0 + audio.energy * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  // 2. Indra's Pearls · Kleinian Circles (WebGL2 analytic fwidth)
  {
    meta: {
      id: 'math-apollonian-kleinian',
      name: "Indra's Pearls · Kleinian Gasket",
      category: 'flat-math',
      engine: 'webgl2',
      description: 'Ultra-crisp zero-blur analytic WebGL2 Apollonian / Kleinian circle-inversion fractal gasket shaded purely in flat archival enamel tones with fwidth anti-aliasing.',
      tags: ['math', 'kleinian', 'apollonian', 'circles', 'flat', 'crisp', 'glsl', 'infinite'],
      energyRange: [0.05, 0.95],
      bestFor: ['intellectual jazz', 'minimalist groove', 'high-res projection'],
      defaultParams: { palette: 'escher-woodcut', bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'foldRadius', label: 'Inversion Scale', min: 0.72, max: 1.35, step: 0.01, default: 1.02 },
        { type: 'range', key: 'iterations', label: 'Recursion Depth', min: 4, max: 14, step: 1, default: 10 },
      ],
    },
    fragmentShader: `
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  uv *= 1.85 / max(0.35, u_params1.w);
  float rot = u_time * 0.08 * u_params2.w;
  uv = rot2D(rot) * uv;

  float kScale = max(0.6, u_custom1.x > 0.1 ? u_custom1.x : 1.02);
  int maxIter = int(clamp(u_custom1.y > 0.1 ? u_custom1.y : 10.0, 4.0, 14.0));

  vec2 p = uv;
  float drift = 0.14 * sin(u_time * 0.25) + 0.08 * u_bands1.y;
  float scale = 1.0;
  float parity = 0.0;

  for (int i = 0; i < 14; i++) {
    if (i >= maxIter) break;
    p = -1.0 + 2.0 * fract(0.5 * p + 0.5);
    float r2 = dot(p, p);
    float k = (kScale + drift * 0.18) / max(r2, 0.06);
    p *= k;
    scale *= k;
    if (r2 < 0.85) parity += 1.0;
  }

  float d = abs(p.y) / max(scale, 0.001);
  float aa = max(fwidth(d), 0.0005);
  float edge = 1.0 - smoothstep(0.0, aa * 1.6, d - 0.0025);

  float band = mod(floor(parity), 3.0);
  vec3 fillCol = band < 0.5 ? u_bg : (band < 1.5 ? mix(u_bg, u_col1, 0.82) : mix(u_bg, u_col2, 0.72));
  vec3 col = mix(fillCol, u_col3, edge * 0.92);
  fragColor = vec4(col, 1.0);
}
`,
  },

  // 3. Aperiodic Hat Monotile
  {
    meta: {
      id: 'math-einstein-monotile',
      name: 'Aperiodic Hat Monotile',
      category: 'flat-math',
      engine: 'canvas2d',
      description: 'Flat-shaded non-repeating geometric kite-and-hat tiling inspired by the Einstein aperiodic monotile, colored purely by orientation parity and audio beat waves.',
      tags: ['math', 'einstein', 'monotile', 'aperiodic', 'tiling', 'flat', 'crisp'],
      energyRange: [0.05, 0.85],
      bestFor: ['minimalist jazz', 'odd meter', 'art gallery projection'],
      interactionHint: 'Move pointer to shift the orientation wave; click to toggle crisp drafting hatch.',
      defaultParams: { palette: 'copper-patina', trail: 0, bloom: 0, surfaceFinish: 'plotter-paper' },
      customParams: [
        { type: 'range', key: 'tileScale', label: 'Tile Scale', min: 0.5, max: 2.0, step: 0.05, default: 1.0 },
        { type: 'range', key: 'lineWidth', label: 'Ink Weight', min: 0.6, max: 2.5, step: 0.1, default: 1.1 },
        { type: 'toggle', key: 'showKites', label: 'Kite Subgrid', default: true },
      ],
    },
    create2D: () => {
      let hatch = false;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f1e3d3' };
      // Exact Hat 13-vertex outline on axial kite coordinates
      const HAT_PTS: Array<[number, number]> = [
        [0, 0], [1, 0], [1.5, 0.866], [1, 1.732],
        [0, 1.732], [-0.5, 2.598], [-1.5, 2.598], [-2, 1.732],
        [-1.5, 0.866], [-2, 0], [-1.5, -0.866], [-0.5, -0.866], [0, 0],
      ];
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          if (pointer.justClicked) hatch = !hatch;
          const ts = Number(custom.tileScale ?? 1.0) * 32 * params.scale;
          const lw = Number(custom.lineWidth ?? 1.1);
          const kites = custom.showKites !== false;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const cols = Math.ceil(width / (ts * 3.2)) + 3;
          const rows = Math.ceil(height / (ts * 2.8)) + 3;
          const ox = (width * 0.5) - (cols * ts * 1.6) + Math.sin(sceneTime * 0.18) * ts;
          const oy = (height * 0.5) - (rows * ts * 1.4);

          for (let r = -1; r < rows; r++) {
            for (let c = -1; c < cols; c++) {
              const cx = ox + c * ts * 3.2 + (r % 2 === 0 ? 0 : ts * 1.6);
              const cy = oy + r * ts * 2.75;
              const hash = Math.abs(Math.sin(c * 12.9898 + r * 78.233));
              const rotStep = Math.floor(hash * 6 + audio.cues.phraseCount) % 6;
              const rot = (rotStep * Math.PI) / 3;
              const flip = hash > 0.78 ? -1 : 1;
              const distP = Math.hypot(cx - pointer.x * width, cy - pointer.y * height);
              const wave = Math.sin(distP * 0.009 - sceneTime * 2.2);
              const sp = audio.spectrum[(Math.abs(c * 7 + r * 11)) % 100] ?? 0.2;

              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(rot);
              const breathe = 0.96 + wave * 0.05 + sp * 0.06;
              ctx.scale(flip * ts * breathe, ts * breathe);

              ctx.beginPath();
              HAT_PTS.forEach(([x, y], idx) => {
                if (idx === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              });
              ctx.closePath();

              const col = flip < 0
                ? palette.accent
                : mixRgb(palette.bgRgb, wave + sp > 0.42 ? palette.primaryRgb : palette.secondaryRgb, 0.28 + clamp(wave * 0.25 + sp * 0.55, 0, 0.7), 1);
              ctx.fillStyle = col;
              ctx.fill();

              ctx.strokeStyle = palette.bg;
              ctx.lineWidth = lw / ts;
              ctx.stroke();

              if (kites) {
                ctx.strokeStyle = palette.css(palette.accent, 0.24);
                ctx.lineWidth = (lw * 0.55) / ts;
                ctx.beginPath();
                ctx.moveTo(0, 0); ctx.lineTo(0, 1.732);
                ctx.moveTo(0, 0); ctx.lineTo(-1.5, 0.866);
                ctx.moveTo(0, 0); ctx.lineTo(1.5, 0.866);
                ctx.stroke();
              }
              if (hatch && flip > 0 && rotStep % 2 === 0) {
                ctx.strokeStyle = palette.css(palette.bg, 0.45);
                ctx.lineWidth = 0.65 / ts;
                ctx.beginPath();
                for (let h = -2; h <= 2; h += 0.35) {
                  ctx.moveTo(h, -0.8); ctx.lineTo(h + 1, 2.4);
                }
                ctx.stroke();
              }
              ctx.restore();
            }
          }
        },
      };
    },
  },

  // 4. Banknote Guilloché Engraving
  {
    meta: {
      id: 'math-guilloche-engraving',
      name: 'Banknote Guilloché Engraving',
      category: 'flat-math',
      engine: 'canvas2d',
      description: 'Hair-thin intersecting hypotrochoid security-print rosettes and Moiré wave ribbons engraved like vintage luxury banknotes on crisp archival stock.',
      tags: ['math', 'guilloche', 'engraving', 'banknote', 'moire', 'flat', 'crisp', 'lines'],
      energyRange: [0.05, 0.9],
      bestFor: ['chamber jazz', 'intros', 'sophisticated stage', 'high-res projection'],
      defaultParams: { palette: 'escher-woodcut', trail: 0, bloom: 0, surfaceFinish: 'plotter-paper' },
      customParams: [
        { type: 'range', key: 'lobes', label: 'Rosette Lobes', min: 5, max: 24, step: 1, default: 12 },
        { type: 'range', key: 'layers', label: 'Engraving Passes', min: 6, max: 28, step: 2, default: 16 },
        { type: 'range', key: 'ribbonAmp', label: 'Wave Depth', min: 0.1, max: 1.0, step: 0.05, default: 0.45 },
        {
          type: 'select',
          key: 'paper',
          label: 'Stock',
          default: 'obsidian-gold',
          options: [
            { value: 'obsidian-gold', label: 'Obsidian Gold' },
            { value: 'archival-cream', label: 'Cream Banknote' },
            { value: 'emerald-note', label: 'Emerald Note' },
          ],
        },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#c9a66b' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, sceneTime, custom }) {
          const lobes = Math.max(5, Math.round(Number(custom.lobes ?? 12)));
          const layers = Math.max(6, Math.round(Number(custom.layers ?? 16)));
          const amp = Number(custom.ribbonAmp ?? 0.45);
          const paper = String(custom.paper ?? 'obsidian-gold');

          const bg = paper === 'archival-cream' ? '#efe8d5' : paper === 'emerald-note' ? '#071b16' : '#0b0a09';
          const inkA = paper === 'archival-cream' ? '#1e3a2f' : paper === 'emerald-note' ? '#d1fae5' : '#e7e0d2';
          const inkB = paper === 'archival-cream' ? '#92400e' : paper === 'emerald-note' ? '#fbbf24' : '#c9a66b';

          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const baseR = Math.min(width, height) * 0.34 * params.scale;
          focal = { x: 0.5, y: 0.5, color: inkB };

          ctx.save();
          ctx.translate(cx, cy);
          ctx.lineWidth = 0.72;

          const wfLen = audio.waveform.length;
          for (let l = 0; l < layers; l++) {
            const u = l / Math.max(1, layers - 1);
            const rMid = baseR * (0.54 + u * 0.62) * (0.94 + audio.bass * 0.1);
            const phase = u * Math.PI * 1.45 + sceneTime * 0.3 * (l % 2 === 0 ? 1 : -1);
            const modAmp = baseR * (0.08 + amp * 0.18) * (0.64 + audio.mid * 0.7);

            ctx.strokeStyle = l % 2 === 0 ? inkA : inkB;
            ctx.globalAlpha = 0.45 + Math.sin(u * Math.PI) * 0.42 + (u > 0.7 ? audio.treble * 0.14 : 0);
            ctx.lineWidth = 0.75 + (u < 0.3 ? audio.bass * 0.5 : 0);
            ctx.beginPath();
            const steps = 220;
            for (let i = 0; i <= steps; i++) {
              const frac = i / steps;
              const a = frac * Math.PI * 2;
              const wf = audio.waveform[Math.floor(frac * (wfLen - 1))] ?? 0;
              const wfRipple = (u > 0.25 && u < 0.75) ? wf * baseR * 0.08 * audio.mid : 0;
              const r = rMid + Math.cos(a * lobes + phase) * modAmp + Math.sin(a * (lobes * 2) - phase * 0.5) * (modAmp * 0.24) + wfRipple;
              const x = Math.cos(a) * r;
              const y = Math.sin(a) * r;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
          }

          // Fine central lathe medallion
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = inkB;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(0, 0, baseR * 0.34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        },
      };
    },
  },

  // 5. Conformal Complex Grid f(z) (WebGL2 analytic fwidth)
  {
    meta: {
      id: 'math-conformal-complex',
      name: 'Conformal Complex Map f(z)',
      category: 'flat-math',
      engine: 'webgl2',
      description: 'Razor-sharp complex-analysis conformal mapping (z^n, Joukowsky airfoil, sin(z)) rendered in flat crisp checkerboard and fwidth iso-contours with zero blur.',
      tags: ['math', 'complex-analysis', 'conformal', 'grid', 'flat', 'crisp', 'glsl'],
      energyRange: [0.05, 0.9],
      bestFor: ['intellectual jazz', 'minimal', 'projection mapping'],
      defaultParams: { palette: 'blue-note', bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'power', label: 'Map Power / Warp', min: 1, max: 5, step: 0.25, default: 2.0 },
        { type: 'range', key: 'gridFreq', label: 'Grid Density', min: 1, max: 8, step: 0.5, default: 3.5 },
      ],
    },
    fragmentShader: `
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }
vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x*b.x + a.y*b.y, a.y*b.x - a.x*b.y) / max(dot(b,b), 0.001); }

void main() {
  vec2 z = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  z *= 2.6 / max(0.35, u_params1.w);
  z = rot2D(u_time * 0.08) * z;

  float pwr = max(1.0, u_custom1.x > 0.1 ? u_custom1.x : 2.0);
  float freq = max(1.0, u_custom1.y > 0.1 ? u_custom1.y : 3.5);
  float t = u_time * 0.35;

  // Joukowsky + harmonic pole conformal warp
  vec2 pole = vec2(0.45 * cos(t), 0.45 * sin(t * 0.7)) * (0.6 + 0.5 * u_bands1.y);
  vec2 w = cmul(z - pole, z + pole);
  if (pwr > 2.2) w = cmul(w, z);
  w += 0.32 * cdiv(vec2(1.0, 0.0), z + vec2(0.001, 0.0)) * (0.7 + 0.5 * u_bands1.w);

  vec2 g = w * freq;
  vec2 gf = abs(fract(g - 0.5) - 0.5) / max(fwidth(g), vec2(0.002));
  float gridLine = 1.0 - min(min(gf.x, gf.y), 1.0);

  vec2 cell = floor(g);
  float checker = mod(cell.x + cell.y, 2.0);
  vec3 fill = checker < 0.5 ? u_bg : mix(u_bg, u_col1, 0.72);
  float ring = smoothstep(0.08, 0.02, abs(fract(length(w) * 1.4 - t * 0.3) - 0.5));
  fill = mix(fill, u_col2, ring * 0.45);
  vec3 col = mix(fill, u_col3, gridLine * 0.9);
  fragColor = vec4(col, 1.0);
}
`,
  },

  // 6. Miura-Ori Rigid Origami
  {
    meta: {
      id: 'math-origami-miura-ori',
      name: 'Miura-Ori Rigid Origami',
      category: 'flat-math',
      engine: 'canvas2d',
      description: 'Kinematic Miura-ori corrugated paper tessellation folding flat and expanding in crisp orthographic projection with stark directional flat-facet shading.',
      tags: ['math', 'origami', 'miura-ori', 'folding', 'flat', 'geometric', 'architectural'],
      energyRange: [0.05, 0.85],
      bestFor: ['quiet builds', 'acoustic jazz', 'modern architecture stage'],
      defaultParams: { palette: 'monochrome-ink', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'cols', label: 'Columns', min: 6, max: 18, step: 2, default: 12 },
        { type: 'range', key: 'rows', label: 'Rows', min: 4, max: 12, step: 2, default: 8 },
        { type: 'range', key: 'foldDepth', label: 'Fold Amplitude', min: 0.2, max: 1.0, step: 0.05, default: 0.65 },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#e5e7eb' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, pointer, custom }) {
          const cols = Math.max(6, Math.round(Number(custom.cols ?? 12)));
          const rows = Math.max(4, Math.round(Number(custom.rows ?? 8)));
          const foldAmp = Number(custom.foldDepth ?? 0.65);
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const fold = clamp(0.25 + (0.5 + 0.5 * Math.sin(sceneTime * 0.7)) * foldAmp + audio.cues.bassPulse * 0.14, 0.15, 0.96);
          const cellW = (width * 0.88) / cols;
          const cellH = (height * 0.82) / rows;
          const ox = width * 0.06;
          const oy = height * 0.09;
          const lightX = (pointer.x - 0.5) * 2;

          // Build 2D propagating acoustic origami terrain driven by spectrum & waveform
          const wfLen = audio.waveform.length;
          const pts: Array<Array<[number, number, number]>> = [];
          for (let r = 0; r <= rows; r++) {
            const rowPts: Array<[number, number, number]> = [];
            const zig = r % 2 === 0 ? -1 : 1;
            const vFrac = r / Math.max(1, rows);
            for (let c = 0; c <= cols; c++) {
              const ridge = c % 2 === 0 ? 1 : -1;
              const uFrac = c / Math.max(1, cols);
              const sp = audio.spectrum[Math.floor(uFrac * 84)] ?? 0.15;
              const wf = audio.waveform[Math.floor(((uFrac + vFrac * 0.35) % 1) * (wfLen - 1))] ?? 0;
              const localWave = Math.sin(uFrac * Math.PI * 3 + vFrac * Math.PI * 2 - sceneTime * 2.1) * 0.32;
              const localFold = clamp(fold * 0.72 + sp * 0.55 + wf * 0.25 + localWave * (0.4 + audio.energy * 0.6), 0.08, 1.05);
              const x = ox + c * cellW * (1 - localFold * 0.1) + zig * cellW * 0.24 * localFold;
              const y = oy + r * cellH * (1 - localFold * 0.06) + ridge * cellH * (0.14 + sp * 0.16) * localFold;
              const z = ridge * localFold;
              rowPts.push([x, y, z]);
            }
            pts.push(rowPts);
          }

          // Specular-shaded origami facets rippling with the travelling acoustic wave
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const p00 = pts[r][c];
              const p10 = pts[r][c + 1];
              const p11 = pts[r + 1][c + 1];
              const p01 = pts[r + 1][c];
              const tilt = ((c % 2 === 0 ? 1 : -1) * (r % 2 === 0 ? 1 : -0.6));
              const localHeight = clamp((Math.abs(p00[2]) + Math.abs(p10[2]) + Math.abs(p11[2])) / 3, 0, 1);
              const shade = clamp(0.24 + tilt * 0.28 + localHeight * 0.42 + lightX * 0.12, 0.08, 0.96);
              ctx.fillStyle = mixRgb(palette.bgRgb, (r + c) % 2 === 0 ? palette.accentRgb : palette.primaryRgb, shade * 0.88, 1);
              ctx.beginPath();
              ctx.moveTo(p00[0], p00[1]);
              ctx.lineTo(p10[0], p10[1]);
              ctx.lineTo(p11[0], p11[1]);
              ctx.lineTo(p01[0], p01[1]);
              ctx.closePath();
              ctx.fill();

              ctx.strokeStyle = palette.bg;
              ctx.lineWidth = 1.0;
              ctx.stroke();
            }
          }
        },
      };
    },
  },

  // 7. Fourier Epicycle Tracer
  {
    meta: {
      id: 'math-fourier-silhouette',
      name: 'Fourier Epicycle Tracer',
      category: 'flat-math',
      engine: 'canvas2d',
      description: 'Nested mechanical drafting epicycle circles rotating in pure vector precision to trace crisp jazz silhouettes (trumpet, treble clef, diamond star, infinity knot).',
      tags: ['math', 'fourier', 'epicycles', 'drafting', 'crisp', 'flat', 'silhouette'],
      energyRange: [0.05, 0.9],
      bestFor: ['solo spotlight', 'intros', 'educational showcase'],
      defaultParams: { palette: 'blue-note', trail: 0, bloom: 0, surfaceFinish: 'plotter-paper' },
      customParams: [
        {
          type: 'select',
          key: 'shape',
          label: 'Target Shape',
          default: 'treble-star',
          options: [
            { value: 'treble-star', label: 'Star Emblem' },
            { value: 'trumpet', label: 'Horn Bell' },
            { value: 'infinity', label: 'Lemniscate' },
          ],
        },
        { type: 'range', key: 'harmonics', label: 'Epicycles', min: 4, max: 24, step: 2, default: 12 },
        { type: 'toggle', key: 'showCircles', label: 'Show Gears', default: true },
      ],
    },
    create2D: () => {
      const trail: Array<[number, number]> = [];
      let prevShape = '';
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f8fafc' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, custom }) {
          const shape = String(custom.shape ?? 'treble-star');
          const harmonics = Math.max(4, Math.round(Number(custom.harmonics ?? 12)));
          const showCircles = custom.showCircles !== false;

          if (shape !== prevShape) {
            trail.length = 0;
            prevShape = shape;
          }

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const baseR = Math.min(width, height) * 0.24 * params.scale;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          let x = cx;
          let y = cy;
          const t = sceneTime * 1.15;

          for (let i = 0; i < harmonics; i++) {
            const n = shape === 'infinity' ? (i * 2 + 1) : (i === 0 ? 1 : (i % 2 === 1 ? -((i + 1) * 2) : (i + 1) * 2));
            const amp = shape === 'trumpet'
              ? baseR * (1.15 / (Math.abs(n) + 0.4))
              : shape === 'infinity'
                ? baseR * (1.05 / Math.pow(n, 1.3))
                : baseR * (0.9 / Math.pow(Math.abs(n), 0.92));
            const sp = audio.spectrum[(i * 7) % 80] ?? 0.2;
            const r = amp * (0.85 + sp * 0.35);
            const angle = n * t + (shape === 'infinity' && i > 0 ? Math.PI * 0.5 : 0);

            if (showCircles) {
              ctx.strokeStyle = palette.css(palette.primary, 0.38);
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2);
              ctx.stroke();
            }

            const nx = x + Math.cos(angle) * r;
            const ny = y + Math.sin(angle) * r;
            if (showCircles) {
              ctx.strokeStyle = palette.css(palette.accent, 0.65);
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(nx, ny);
              ctx.stroke();
            }
            x = nx;
            y = ny;
          }

          trail.push([x, y]);
          if (trail.length > 260) trail.shift();

          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (let i = 0; i < trail.length; i++) {
            if (i === 0) ctx.moveTo(trail[i][0], trail[i][1]);
            else ctx.lineTo(trail[i][0], trail[i][1]);
          }
          ctx.stroke();

          ctx.fillStyle = palette.accent;
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        },
      };
    },
  },

  // 8. Optical Moiré Acetate Plates
  {
    meta: {
      id: 'math-moire-acetate-loom',
      name: 'Optical Moiré Acetate Plates',
      category: 'flat-math',
      engine: 'canvas2d',
      description: 'Multiple high-DPI crisp line, concentric-ring, and radial-spoke acetate plates rotating over each other to synthesize hypnotic pure-optics Moiré interference.',
      tags: ['math', 'moire', 'optical', 'lines', 'flat', 'crisp', 'interference'],
      energyRange: [0.05, 0.95],
      bestFor: ['hypnotic vamp', 'minimalist groove', 'high-contrast projection'],
      defaultParams: { palette: 'monochrome-ink', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'ringCount', label: 'Plate Density', min: 18, max: 64, step: 2, default: 38 },
        { type: 'range', key: 'offsetSpread', label: 'Plate Offset', min: 0.1, max: 1.5, step: 0.05, default: 0.72 },
        { type: 'toggle', key: 'radialPlate', label: 'Radial Spoke Plate', default: true },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#ffffff' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          const rings = Math.max(18, Math.round(Number(custom.ringCount ?? 38)));
          const spread = Number(custom.offsetSpread ?? 0.72);
          const radialOn = custom.radialPlate !== false;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const maxR = Math.hypot(width, height) * 0.48;
          const cx = width * 0.5;
          const cy = height * 0.5;
          const ox1 = Math.cos(sceneTime * 0.35) * 62 * spread + (pointer.x - 0.5) * 90;
          const oy1 = Math.sin(sceneTime * 0.28) * 44 * spread + (pointer.y - 0.5) * 70;
          const ox2 = -ox1 * 0.72;
          const oy2 = -oy1 * 0.72;

          ctx.lineWidth = 1.65;
          const drawRingPlate = (px: number, py: number, col: string) => {
            ctx.strokeStyle = col;
            for (let i = 1; i <= rings; i++) {
              const r = (i / rings) * maxR * (0.94 + audio.cues.bassPulse * 0.05);
              ctx.beginPath();
              ctx.arc(px, py, r, 0, Math.PI * 2);
              ctx.stroke();
            }
          };

          drawRingPlate(cx + ox1, cy + oy1, palette.css(palette.primary, 0.85));
          drawRingPlate(cx + ox2, cy + oy2, palette.css(palette.accent, 0.82));

          if (radialOn) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(sceneTime * 0.08 * audio.cues.orientationSign * params.speed);
            ctx.strokeStyle = palette.css(palette.secondary, 0.65);
            ctx.lineWidth = 1.25;
            const spokes = rings * 2;
            for (let s = 0; s < spokes; s++) {
              const a = (s / spokes) * Math.PI * 2;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
              ctx.lineTo(Math.cos(a) * maxR * 1.2, Math.sin(a) * maxR * 1.2);
              ctx.stroke();
            }
            ctx.restore();
          }
        },
      };
    },
  },
];
