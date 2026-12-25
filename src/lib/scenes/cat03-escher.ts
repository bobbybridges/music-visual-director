import type { SceneDefinition } from '../types';
import { mixRgb } from './helpers2d';
import { ESCHER_DIORAMAS } from './escher-dioramas';

export const CAT03_ESCHER: SceneDefinition[] = [
  ...ESCHER_DIORAMAS,

  // =========================================================================
  // 5. Living Penrose P3 Golden-Ratio Mosaic
  // =========================================================================
  {
    meta: {
      id: 'escher-penrose-tiling',
      name: 'Penrose Golden Mosaic',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Interactive aperiodic Penrose P3 rhombus tiling with selectable subdivision depth, golden Ammann bar overlays, stained-glass or woodcut finishes, and harmonic click ripples.',
      tags: ['penrose', 'aperiodic', 'tiling', 'golden-ratio', 'interactive', 'escher'],
      energyRange: [0.05, 0.85],
      bestFor: ['intellectual jazz', 'ballads', 'modern classical-jazz'],
      interactionHint: 'Click to emit a golden harmonic wave · Move pointer to illuminate tiles',
      defaultParams: { palette: 'copper-patina', trail: 0.12, bloom: 0.35 },
      customParams: [
        { type: 'range', key: 'subdivisions', label: 'Subdivisions', min: 2, max: 5, step: 1, default: 4 },
        { type: 'toggle', key: 'ammannBars', label: 'Ammann Bars', default: false },
        {
          type: 'select',
          key: 'tileMode',
          label: 'Finish',
          default: 'stained-glass',
          options: [
            { value: 'stained-glass', label: 'Stained' },
            { value: 'embossed-woodcut', label: 'Woodcut' },
            { value: 'wireframe-gold', label: 'Wireframe' },
            { value: 'ripple-mosaic', label: 'Ripple' },
          ],
        },
        { type: 'range', key: 'waveFrequency', label: 'Wave Freq', min: 1, max: 16, step: 0.5, default: 8.5 },
        { type: 'range', key: 'bevelDepth', label: 'Bevel Glow', min: 0, max: 1, step: 0.05, default: 0.5 },
      ],
    },
    create2D: () => {
      type Tri = { type: 0 | 1; ax: number; ay: number; bx: number; by: number; cx: number; cy: number };
      const PHI = (1 + Math.sqrt(5)) / 2;
      const cache = new Map<number, Tri[]>();
      const build = (depth: number): Tri[] => {
        if (cache.has(depth)) return cache.get(depth)!;
        let tris: Tri[] = [];
        for (let i = 0; i < 10; i++) {
          const a0 = ((2 * i - 1) * Math.PI) / 10;
          const a1 = ((2 * i + 1) * Math.PI) / 10;
          const bx = Math.cos(a0), by = Math.sin(a0);
          const cx = Math.cos(a1), cy = Math.sin(a1);
          tris.push(i % 2 === 0
            ? { type: 0, ax: 0, ay: 0, bx: cx, by: cy, cx: bx, cy: by }
            : { type: 0, ax: 0, ay: 0, bx, by, cx, cy });
        }
        for (let gen = 0; gen < depth; gen++) {
          const next: Tri[] = [];
          for (const t of tris) {
            if (t.type === 0) {
              const px = t.ax + (t.bx - t.ax) / PHI;
              const py = t.ay + (t.by - t.ay) / PHI;
              next.push({ type: 0, ax: t.cx, ay: t.cy, bx: px, by: py, cx: t.bx, cy: t.by });
              next.push({ type: 1, ax: px, ay: py, bx: t.cx, by: t.cy, cx: t.ax, cy: t.ay });
            } else {
              const qx = t.bx + (t.ax - t.bx) / PHI;
              const qy = t.by + (t.ay - t.by) / PHI;
              const rx = t.bx + (t.cx - t.bx) / PHI;
              const ry = t.by + (t.cy - t.by) / PHI;
              next.push({ type: 1, ax: rx, ay: ry, bx: t.cx, by: t.cy, cx: t.ax, cy: t.ay });
              next.push({ type: 1, ax: qx, ay: qy, bx: rx, by: ry, cx: t.bx, cy: t.by });
              next.push({ type: 0, ax: rx, ay: ry, bx: qx, by: qy, cx: t.ax, cy: t.ay });
            }
          }
          tris = next;
        }
        cache.set(depth, tris);
        return tris;
      };
      const ripples: Array<{ x: number; y: number; r: number }> = [];

      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const depth = Math.max(2, Math.min(5, Math.round(Number(custom.subdivisions ?? 4))));
          const ammann = Boolean(custom.ammannBars ?? false);
          const mode = String(custom.tileMode ?? 'stained-glass');
          const waveFreq = Number(custom.waveFrequency ?? 8.5);
          const bevel = Number(custom.bevelDepth ?? 0.5);

          if (pointer.justClicked) {
            ripples.push({ x: pointer.x * width, y: pointer.y * height, r: 10 });
          }
          for (let i = ripples.length - 1; i >= 0; i--) {
            ripples[i].r += dt * 360;
            if (ripples[i].r > Math.hypot(width, height)) ripples.splice(i, 1);
          }

          const tris = build(depth);
          const cx = width * 0.5;
          const cy = height * 0.5;
          const scale = Math.max(width, height) * 0.6 * params.scale * (1 + audio.beatPulse * 0.04);
          const mx = pointer.x * width;
          const my = pointer.y * height;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(sceneTime * params.rotation * 0.08);
          for (let i = 0; i < tris.length; i++) {
            const t = tris[i];
            const gx = ((t.ax + t.bx + t.cx) / 3) * scale;
            const gy = ((t.ay + t.by + t.cy) / 3) * scale;
            const midD = Math.hypot(gx, gy) / scale;
            const sp = audio.spectrum[Math.min(110, Math.floor(midD * 95))] ?? 0;
            const pulse = 0.5 + 0.5 * Math.sin(midD * waveFreq - sceneTime * 1.6);
            const mouseGlow = Math.max(0, 1 - Math.hypot(gx + cx - mx, gy + cy - my) / 170) * 0.7;
            let ripGlow = 0;
            for (const rp of ripples) {
              const d = Math.abs(Math.hypot(gx + cx - rp.x, gy + cy - rp.y) - rp.r);
              if (d < 65) ripGlow += (1 - d / 65) * 0.9;
            }
            const energy = Math.min(1, sp * 0.6 + pulse * 0.3 + mouseGlow + ripGlow);

            ctx.beginPath();
            ctx.moveTo(t.ax * scale, t.ay * scale);
            ctx.lineTo(t.bx * scale, t.by * scale);
            ctx.lineTo(t.cx * scale, t.cy * scale);
            ctx.closePath();

            if (mode === 'wireframe-gold') {
              ctx.fillStyle = palette.css(palette.bg, 0.25);
              ctx.fill();
              ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, energy, 0.5 + energy * 0.5);
              ctx.lineWidth = 1.1 + energy * 1.4;
              ctx.stroke();
            } else if (mode === 'embossed-woodcut') {
              ctx.fillStyle = t.type === 0
                ? mixRgb([0.88, 0.85, 0.79], palette.accentRgb, ripGlow + mouseGlow * 0.5, 0.95)
                : mixRgb([0.24, 0.22, 0.19], palette.primaryRgb, energy * 0.55, 0.95);
              ctx.fill();
              ctx.strokeStyle = '#14120f';
              ctx.lineWidth = 1.2 + bevel;
              ctx.stroke();
            } else if (mode === 'ripple-mosaic') {
              ctx.fillStyle = mixRgb(palette.bgRgb, t.type === 0 ? palette.primaryRgb : palette.secondaryRgb, 0.2 + energy * 0.8, 0.95);
              ctx.fill();
              ctx.strokeStyle = palette.css(palette.accent, bevel * 0.65);
              ctx.lineWidth = 0.8;
              ctx.stroke();
            } else {
              ctx.fillStyle = t.type === 0
                ? mixRgb(palette.primaryRgb, palette.accentRgb, energy * 0.75, 0.92)
                : mixRgb(palette.secondaryRgb, palette.bgRgb, 0.22 + (1 - energy) * 0.45, 0.92);
              ctx.fill();
              ctx.strokeStyle = bevel > 0.4 ? palette.css(palette.accent, bevel * 0.4) : palette.bg;
              ctx.lineWidth = 1.15;
              ctx.stroke();
            }

            if (ammann) {
              ctx.strokeStyle = palette.css(palette.accent, 0.55);
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo((t.ax + (t.bx - t.ax) * 0.382) * scale, (t.ay + (t.by - t.ay) * 0.382) * scale);
              ctx.lineTo((t.ax + (t.cx - t.ax) * 0.618) * scale, (t.ay + (t.cy - t.ay) * 0.618) * scale);
              ctx.stroke();
            }
          }
          ctx.restore();
        },
      };
    },
  },

  // =========================================================================
  // 6. Circle Limit Poincaré Hyperbolic Disk (GLSL + Mouse Lens)
  // =========================================================================
  {
    meta: {
      id: 'escher-poincare-disk',
      name: 'Poincaré Circle Limit',
      category: 'escher',
      engine: 'webgl2',
      description: 'Escher Circle-Limit hyperbolic plane tiling with selectable {p, q} curvature orders, 4 carved motifs, autonomous Möbius flight, and interactive pointer lens panning.',
      tags: ['escher', 'poincare', 'hyperbolic', 'circle-limit', 'interactive', 'shader'],
      energyRange: [0.1, 0.95],
      bestFor: ['psychedelic jazz', 'sax solo', 'heady fusion', 'hypnotic grooves'],
      interactionHint: 'Move pointer to steer hyperbolic pan lens · Click to pulse geodesics',
      defaultParams: { palette: 'escher-woodcut', bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'pOrder', label: 'Polygon P', min: 5, max: 8, step: 1, default: 5 },
        { type: 'range', key: 'qOrder', label: 'Vertex Q', min: 3, max: 5, step: 1, default: 4 },
        {
          type: 'select',
          key: 'motifStyle',
          label: 'Tile Motif',
          default: 'woodcut-fins',
          options: [
            { value: 'woodcut-fins', label: 'Engraved' },
            { value: 'geodesic-web', label: 'Geodesic' },
            { value: 'stained-arcs', label: 'Arcs' },
            { value: 'checker-limit', label: 'Checker' },
          ],
        },
        { type: 'range', key: 'panOrbit', label: 'Orbit Pan', min: 0, max: 1.5, step: 0.05, default: 0.7 },
        { type: 'range', key: 'rimGlow', label: 'Rim Glow', min: 0, max: 1.5, step: 0.05, default: 0.9 },
        { type: 'toggle', key: 'mouseLens', label: 'Pointer Lens', default: true },
      ],
    },
    fragmentShader: `
      void main() {
        vec2 uv = fragUV() * (2.2 / max(0.3, P_SCALE));
        float r2 = dot(uv, uv);
        if (r2 > 1.03) {
          fragColor = vec4(u_bg * (1.0 - smoothstep(1.0, 1.35, r2)), 1.0);
          return;
        }
        float p = clamp(floor(C0 + 0.5), 5.0, 8.0);
        float q = clamp(floor(C1 + 0.5), 3.0, 5.0);
        // Guarantee hyperbolic curvature 1/p + 1/q < 0.5
        if (1.0 / p + 1.0 / q >= 0.49) q = 4.0;
        float motif = floor(C2 + 0.5);
        float panAmt = C3;
        float rimAmt = C4;
        float useMouse = C5;

        float t = u_time * 0.24 * P_SPEED;
        vec2 autoPan = vec2(cos(t), sin(t * 0.7)) * (0.28 * panAmt + 0.08 * A_BASS);
        vec2 mousePan = (M_POS * 2.0 - 1.0) * 0.48 * useMouse;
        vec2 a = clamp(autoPan + mousePan, vec2(-0.62), vec2(0.62));
        if (length(a) > 0.68) a = normalize(a) * 0.68;

        vec2 num = uv - a;
        vec2 den = vec2(1.0 - dot(uv, a), -(uv.x * a.y - uv.y * a.x));
        vec2 z = vec2(num.x * den.x + num.y * den.y, num.y * den.x - num.x * den.y) / max(dot(den, den), 0.0001);
        z *= rot2D(u_time * P_ROT * 0.16);

        float ap = PI / p;
        float aq = PI / q;
        float sinP = sin(ap);
        float cosQ = cos(aq);
        float d = cosQ / sqrt(max(cosQ * cosQ - sinP * sinP, 0.001));
        float rad = sqrt(max(d * d - 1.0, 0.001));
        float rad2 = rad * rad;
        vec2 c = vec2(d, 0.0);
        vec2 n2 = vec2(sinP, -cos(ap));

        float flips = 0.0;
        for (int i = 0; i < 24; i++) {
          if (z.y < 0.0) { z.y = -z.y; flips += 1.0; }
          float dt2 = dot(z, n2);
          if (dt2 < 0.0) { z -= 2.0 * dt2 * n2; flips += 1.0; }
          vec2 dz = z - c;
          float dd = dot(dz, dz);
          if (dd < rad2) {
            z = c + dz * (rad2 / max(dd, 0.0001));
            flips += 1.0;
          }
          if (z.y < 0.0) { z.y = -z.y; flips += 1.0; }
        }
        float minEdge = min(min(abs(z.y), abs(dot(z, n2))), abs(length(z - c) - rad));
        float parity = mod(flips, 2.0);
        float edgeGlow = exp(-minEdge * (24.0 - A_MID * 7.0 - M_CLICK * 8.0));

        vec3 tileA = mix(u_bg + u_col2 * 0.2, u_col2 * 0.65, 0.35 + 0.3 * A_ENERGY);
        vec3 tileB = mix(u_col1 * 0.85, u_col3 * 0.9, 0.22 + 0.4 * A_CENTROID);
        vec3 col = mix(tileA, tileB, parity);

        if (motif < 0.5) {
          float fins = 0.66 + 0.34 * cos(length(z) * 26.0 - u_time * 1.4 + atan(z.y, z.x) * 4.0);
          col *= fins;
        } else if (motif < 1.5) {
          col = mix(u_bg * 1.2, col * 0.5, 0.55) + u_col3 * edgeGlow * 1.4;
        } else if (motif < 2.5) {
          float arcs = smoothstep(0.05, 0.01, abs(fract(length(z) * 3.5) - 0.5));
          col = mix(col, u_col3, arcs * 0.72);
        }
        col += u_col3 * edgeGlow * (0.35 + A_BEAT * 0.45 + M_CLICK * 0.7);
        float rim = smoothstep(0.0, 0.032, 1.0 - r2);
        col *= (0.45 + 0.65 * (1.0 - r2 * 0.42)) * rim;
        col += u_col3 * exp(-abs(sqrt(r2) - 0.995) * 46.0) * rimAmt * (0.85 + A_BEAT * 0.65);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  // =========================================================================
  // 7. Escher Sky & Water Metamorphosis (Hexagons -> Flapping Birds & Fish)
  // =========================================================================
  {
    meta: {
      id: 'escher-morphing-hex',
      name: 'Sky & Water Metamorphosis',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Escher Metamorphosis tessellation transforming interlocking hexagons seamlessly across the frame into animated flapping birds and swimming fish.',
      tags: ['escher', 'metamorphosis', 'birds', 'fish', 'tessellation', 'interactive'],
      energyRange: [0.08, 0.85],
      bestFor: ['groove', 'rhodes solo', 'bossa nova', 'dreamy jazz'],
      interactionHint: 'Move pointer to steer the metamorphosis focal zone · Click to invert sky/water',
      defaultParams: { palette: 'blue-note', trail: 0.12, bloom: 0.3 },
      customParams: [
        {
          type: 'select',
          key: 'morphAxis',
          label: 'Morph Axis',
          default: 'horizontal',
          options: [
            { value: 'horizontal', label: 'Left/Right' },
            { value: 'vertical', label: 'Sky/Water' },
            { value: 'radial', label: 'Radial' },
            { value: 'audio-driven', label: 'Audio' },
          ],
        },
        { type: 'range', key: 'creatureAmplitude', label: 'Wing/Tail Motion', min: 0, max: 1.5, step: 0.05, default: 0.95 },
        { type: 'range', key: 'tileScale', label: 'Tile Size', min: 36, max: 84, step: 2, default: 56 },
        { type: 'toggle', key: 'showContours', label: 'Ink Contours', default: true },
        { type: 'range', key: 'contrastSplit', label: 'Polarity Contrast', min: 0, max: 1, step: 0.05, default: 0.75 },
      ],
    },
    create2D: () => {
      let invert = false;
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          const axis = String(custom.morphAxis ?? 'horizontal');
          const amp = Number(custom.creatureAmplitude ?? 0.95);
          const size = Number(custom.tileScale ?? 56) * params.scale;
          const contours = Boolean(custom.showContours ?? true);
          const contrast = Number(custom.contrastSplit ?? 0.75);
          if (pointer.justClicked) invert = !invert;

          const dx = size * 1.65;
          const dy = size * 1.38;
          const cols = Math.ceil(width / dx) + 2;
          const rows = Math.ceil(height / dy) + 2;

          for (let r = -1; r < rows; r++) {
            for (let c = -1; c < cols; c++) {
              const x = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
              const y = r * dy;
              let morph = 0.5;
              if (axis === 'horizontal') morph = Math.max(0, Math.min(1, x / width + (pointer.x - 0.5) * 0.6));
              else if (axis === 'vertical') morph = Math.max(0, Math.min(1, y / height + (pointer.y - 0.5) * 0.6));
              else if (axis === 'radial') morph = Math.max(0, Math.min(1, Math.hypot(x - pointer.x * width, y - pointer.y * height) / (Math.min(width, height) * 0.62)));
              else morph = Math.max(0, Math.min(1, 0.5 + Math.sin(sceneTime * 1.1 + c * 0.35) * 0.45 + audio.bass * 0.3));

              if (invert) morph = 1 - morph;
              const isBird = morph < 0.45;
              const isFish = morph > 0.55;
              const flap = Math.sin(sceneTime * (4.2 + audio.energy * 3.0) + c * 0.7 + r * 0.5) * amp * size * 0.24;
              const sp = audio.spectrum[(Math.abs(c * 5 + r * 11)) % 96] ?? 0;

              ctx.save();
              ctx.translate(x, y);
              const fgCol = isBird
                ? mixRgb(palette.accentRgb, palette.primaryRgb, 0.25 + (1 - contrast) * 0.4, 0.92)
                : isFish
                  ? mixRgb(palette.secondaryRgb, palette.primaryRgb, 0.5, 0.92)
                  : mixRgb(palette.primaryRgb, palette.accentRgb, 0.3 + sp * 0.35, 0.65);

              ctx.fillStyle = fgCol;
              ctx.strokeStyle = palette.bg;
              ctx.lineWidth = contours ? 1.5 : 0.4;

              if (isBird) {
                const k = (0.45 - morph) / 0.45;
                // Flapping bird silhouette morphing from hex
                ctx.beginPath();
                ctx.moveTo(size * 0.52, 0);
                ctx.quadraticCurveTo(size * 0.1, -size * 0.2 - flap * k, -size * 0.48, -size * 0.48 * k - flap * k);
                ctx.lineTo(-size * 0.18, 0);
                ctx.quadraticCurveTo(-size * 0.38, size * 0.48 * k + flap * k, -size * 0.46, size * 0.28 + flap * k);
                ctx.quadraticCurveTo(size * 0.15, size * 0.24, size * 0.52, 0);
                ctx.closePath();
                ctx.fill();
                if (contours) ctx.stroke();
                ctx.fillStyle = palette.bg;
                ctx.beginPath(); ctx.arc(size * 0.26, -size * 0.05, 2.2, 0, Math.PI * 2); ctx.fill();
              } else if (isFish) {
                const k = (morph - 0.55) / 0.45;
                const swish = Math.sin(sceneTime * 5.2 + r * 0.8 + c * 0.6) * amp * size * 0.14 * k;
                // Swimming fish silhouette
                ctx.beginPath();
                ctx.moveTo(-size * 0.5, 0);
                ctx.quadraticCurveTo(-size * 0.05, -size * 0.36, size * 0.28, -size * 0.05);
                ctx.lineTo(size * 0.58, -size * 0.34 * k + swish);
                ctx.lineTo(size * 0.42, swish * 0.5);
                ctx.lineTo(size * 0.58, size * 0.34 * k + swish);
                ctx.lineTo(size * 0.28, size * 0.05);
                ctx.quadraticCurveTo(-size * 0.05, size * 0.36, -size * 0.5, 0);
                ctx.closePath();
                ctx.fill();
                if (contours) ctx.stroke();
                ctx.fillStyle = palette.accent;
                ctx.beginPath(); ctx.arc(-size * 0.28, -size * 0.06, 2.4, 0, Math.PI * 2); ctx.fill();
              } else {
                // Intermediate pure hexagonal tile
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                  const a = (i / 6) * Math.PI * 2;
                  const px = Math.cos(a) * size * 0.52;
                  const py = Math.sin(a) * size * 0.52;
                  if (i === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                if (contours) ctx.stroke();
              }
              ctx.restore();
            }
          }
        },
      };
    },
  },

  // =========================================================================
  // 8. Kinetic Truchet Marble-Run Pipe Machine
  // =========================================================================
  {
    meta: {
      id: 'escher-truchet-maze',
      name: 'Truchet Marble-Run',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Interactive curved Truchet pipe labyrinth with live marbles racing smoothly through the connected bends. Click any tile to rotate it 90° and reroute the marbles!',
      tags: ['truchet', 'pipes', 'marbles', 'kinetic', 'interactive', 'maze'],
      energyRange: [0.05, 0.9],
      bestFor: ['bebop', 'walking bass', 'drum groove', 'interactive showcase'],
      interactionHint: 'Click any tile to rotate it 90° & reroute the live racing marbles!',
      defaultParams: { palette: 'golden-brass', trail: 0.16, bloom: 0.5 },
      customParams: [
        { type: 'range', key: 'marbleCount', label: 'Marbles', min: 0, max: 60, step: 1, default: 28 },
        { type: 'range', key: 'pipeWidth', label: 'Pipe Width', min: 0.12, max: 0.42, step: 0.01, default: 0.24 },
        { type: 'range', key: 'flipWaveRate', label: 'Flip Wave', min: 0, max: 2, step: 0.05, default: 0.35 },
        { type: 'toggle', key: 'multiScale', label: 'Brass Junctions', default: true },
        {
          type: 'select',
          key: 'tileStyle',
          label: 'Pipe Style',
          default: 'brass-pipes',
          options: [
            { value: 'brass-pipes', label: 'Brass Pipes' },
            { value: 'neon-traces', label: 'Neon Traces' },
            { value: 'woven-ribbon', label: 'Woven' },
          ],
        },
      ],
    },
    create2D: () => {
      const GRID = 14;
      const flips = new Uint8Array(GRID * GRID);
      for (let i = 0; i < flips.length; i++) flips[i] = Math.random() > 0.5 ? 1 : 0;
      const animAngle = new Float32Array(GRID * GRID);
      for (let i = 0; i < flips.length; i++) animAngle[i] = flips[i] * Math.PI * 0.5;

      // Ports: 0=top, 1=right, 2=bottom, 3=left
      interface Marble { col: number; row: number; inPort: number; t: number; speed: number; hue: number }
      const marbles: Marble[] = Array.from({ length: 60 }, (_, i) => ({
        col: i % GRID,
        row: Math.floor(Math.random() * GRID),
        inPort: Math.floor(Math.random() * 4),
        t: Math.random(),
        speed: 0.9 + Math.random() * 0.7,
        hue: i / 59,
      }));
      const exitPort = (flip: number, inP: number): number => {
        // flip 0 connects (0<->3, 1<->2); flip 1 connects (0<->1, 2<->3)
        if (flip === 0) return inP === 0 ? 3 : inP === 3 ? 0 : inP === 1 ? 2 : 1;
        return inP === 0 ? 1 : inP === 1 ? 0 : inP === 2 ? 3 : 2;
      };
      const portPos = (p: number): [number, number] =>
        p === 0 ? [0.5, 0] : p === 1 ? [1, 0.5] : p === 2 ? [0.5, 1] : [0, 0.5];

      let waveTimer = 0;
      return {
        render({ ctx, width, height, audio, params, palette, dt, beatTriggered, pointer, custom }) {
          const marbleCount = Math.round(Number(custom.marbleCount ?? 28));
          const pipeW = Number(custom.pipeWidth ?? 0.24);
          const flipRate = Number(custom.flipWaveRate ?? 0.35);
          const junctions = Boolean(custom.multiScale ?? true);
          const style = String(custom.tileStyle ?? 'brass-pipes');

          const cols = GRID;
          const tile = Math.max(width / cols, height / 9) * 0.92;
          const rows = Math.min(GRID, Math.ceil(height / tile) + 1);
          const offX = (width - cols * tile) * 0.5;
          const offY = (height - rows * tile) * 0.5;

          // Click rotates the exact tile under the pointer 90°!
          if (pointer.justClicked) {
            const c = Math.floor((pointer.x * width - offX) / tile);
            const r = Math.floor((pointer.y * height - offY) / tile);
            if (c >= 0 && c < cols && r >= 0 && r < rows) {
              flips[r * GRID + c] ^= 1;
            }
          }
          waveTimer += dt * flipRate;
          if (waveTimer > 2.2 || (beatTriggered && flipRate > 0.8)) {
            waveTimer = 0;
            const rc = Math.floor(Math.random() * cols);
            const rr = Math.floor(Math.random() * rows);
            flips[rr * GRID + rc] ^= 1;
          }

          // Smoothly rotate visual angles & render pipe arcs
          ctx.save();
          ctx.lineCap = 'round';
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const i = r * GRID + c;
              const target = flips[i] * Math.PI * 0.5;
              animAngle[i] += (target - animAngle[i]) * Math.min(1, dt * 10);
              const cx = offX + (c + 0.5) * tile;
              const cy = offY + (r + 0.5) * tile;
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(animAngle[i]);

              const half = tile * 0.5;
              const drawPair = (color: string, lw: number, glow = 0) => {
                ctx.strokeStyle = color;
                ctx.lineWidth = lw;
                ctx.shadowBlur = glow;
                ctx.shadowColor = color;
                ctx.beginPath(); ctx.arc(-half, -half, half, 0, Math.PI * 0.5); ctx.stroke();
                ctx.beginPath(); ctx.arc(half, half, half, Math.PI, Math.PI * 1.5); ctx.stroke();
              };

              if (style === 'brass-pipes') {
                drawPair('#161412', tile * (pipeW + 0.08));
                drawPair(palette.secondary, tile * pipeW);
                drawPair(palette.accent, tile * pipeW * 0.25);
              } else if (style === 'neon-traces') {
                drawPair(palette.css(palette.primary, 0.35), tile * (pipeW + 0.08), params.bloom * 18);
                drawPair(palette.accent, tile * pipeW * 0.45, params.bloom * 14);
              } else {
                drawPair(palette.primary, tile * pipeW);
                drawPair(palette.bg, tile * pipeW * 0.2);
              }

              if (junctions) {
                ctx.fillStyle = palette.css(palette.accent, 0.45);
                ctx.beginPath();
                ctx.arc(-half, 0, 2.2, 0, Math.PI * 2);
                ctx.arc(half, 0, 2.2, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }
          }

          // Update & draw glowing marbles riding the actual tile bends
          for (let i = 0; i < marbleCount; i++) {
            const m = marbles[i];
            m.t += dt * m.speed * (0.7 + audio.energy * 0.9) * params.speed;
            if (m.t >= 1) {
              m.t -= 1;
              const flip = flips[(m.row % rows) * GRID + (m.col % cols)];
              const outP = exitPort(flip, m.inPort);
              if (outP === 0) { m.row = (m.row - 1 + rows) % rows; m.inPort = 2; }
              else if (outP === 1) { m.col = (m.col + 1) % cols; m.inPort = 3; }
              else if (outP === 2) { m.row = (m.row + 1) % rows; m.inPort = 0; }
              else { m.col = (m.col - 1 + cols) % cols; m.inPort = 1; }
            }
            const flip = flips[(m.row % rows) * GRID + (m.col % cols)];
            const outP = exitPort(flip, m.inPort);
            const [ax, ay] = portPos(m.inPort);
            const [bx, by] = portPos(outP);
            // Smooth quadratic bend through tile center curve
            const cxTile = (ax === 0 || bx === 0) ? 0 : 1;
            const cyTile = (ay === 0 || by === 0) ? 0 : 1;
            const u = m.t;
            const iu = 1 - u;
            const px = offX + (m.col + iu * iu * ax + 2 * iu * u * (cxTile * 0.25 + 0.375) + u * u * bx) * tile;
            const py = offY + (m.row + iu * iu * ay + 2 * iu * u * (cyTile * 0.25 + 0.375) + u * u * by) * tile;
            ctx.fillStyle = mixRgb(palette.accentRgb, palette.primaryRgb, m.hue, 0.95);
            ctx.shadowColor = palette.accent;
            ctx.shadowBlur = 12 + params.bloom * 18;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(3, tile * pipeW * 0.42) * (1 + audio.beatPulse * 0.22), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      };
    },
  },

  // =========================================================================
  // 9. Kinetic Bridget Riley / Vasarely Op-Art Engine (GLSL + Pointer Bulge)
  // =========================================================================
  {
    meta: {
      id: 'escher-op-art-vortex',
      name: 'Vasarely Op-Art Engine',
      category: 'escher',
      engine: 'webgl2',
      description: 'Four distinct kinetic Op-Art illusions (Checker Vortex, Riley Waves, Vasarely Sphere, Moiré Grid) with chromatic dispersion and interactive glass-lens pointer bulge.',
      tags: ['op-art', 'vasarely', 'riley', 'moire', 'optical-illusion', 'interactive', 'shader'],
      energyRange: [0.1, 0.95],
      bestFor: ['fast swing', 'drum solo', 'energetic fusion', 'brass tutti'],
      interactionHint: 'Move pointer across canvas to push a convex optical bulge lens through the pattern',
      defaultParams: { palette: 'monochrome-ink', bloom: 0.3 },
      customParams: [
        {
          type: 'select',
          key: 'illusionType',
          label: 'Illusion',
          default: 'vasarely-sphere',
          options: [
            { value: 'vortex-checker', label: 'Vortex' },
            { value: 'riley-waves', label: 'Riley' },
            { value: 'vasarely-sphere', label: 'Sphere' },
            { value: 'moire-grid', label: 'Moiré' },
          ],
        },
        { type: 'range', key: 'gridDensity', label: 'Grid Density', min: 4, max: 24, step: 0.5, default: 12 },
        { type: 'range', key: 'warpStrength', label: 'Warp Depth', min: 0, max: 2, step: 0.05, default: 1.05 },
        { type: 'range', key: 'chromaticEdge', label: 'Prism Split', min: 0, max: 1, step: 0.05, default: 0.35 },
        { type: 'range', key: 'twistAmount', label: 'Spiral Twist', min: -2, max: 2, step: 0.05, default: 0.6 },
        { type: 'toggle', key: 'mouseBulge', label: 'Pointer Bulge', default: true },
      ],
    },
    fragmentShader: `
      float opPattern(vec2 p, float mode, float density, float warp, float twist) {
        if (mode < 0.5) {
          // Vortex checker
          float r = length(p);
          float a = atan(p.y, p.x);
          float w = 0.35 / (r + 0.16) + sin(r * 10.0 - u_time * 1.8) * 0.2 * warp * (0.4 + A_BASS);
          float tw = a + (r * 2.5 - u_time * 0.4 * P_ROT) * twist;
          return smoothstep(-0.08, 0.08, sin(w * density) * sin(tw * floor(4.0 + P_SYMMETRY * 8.0) * 2.0));
        } else if (mode < 1.5) {
          // Bridget Riley undulating optical stripes
          float wave = sin(p.y * 5.0 * warp + u_time * 1.4) * 0.28 + sin(p.x * 3.5 - u_time * 1.1) * 0.16 * warp;
          return smoothstep(-0.1, 0.1, sin((p.x + wave) * density * 2.2 + A_BEAT * 0.8));
        } else if (mode < 2.5) {
          // Vasarely bulging checkerboard sphere
          float r = length(p);
          float bulge = r < 0.62 ? sqrt(max(0.0, 0.3844 - r * r)) : 0.0;
          vec2 q = r < 0.62 ? p * (0.55 + (1.0 - bulge * 1.45) * 0.9 * warp) : p;
          q *= rot2D(u_time * 0.12 * P_ROT + bulge * twist * 0.8);
          float pat = sin(q.x * density * 2.5) * sin(q.y * density * 2.5);
          return smoothstep(-0.08, 0.08, pat);
        }
        // Rotating dual Moiré grid
        vec2 p2 = p * rot2D(0.18 + sin(u_time * 0.35) * 0.32 * twist + A_MID * 0.2);
        float g1 = sin(p.x * density * 2.4) * sin(p.y * density * 2.4);
        float g2 = sin(p2.x * density * 2.6 + u_time * 0.8) * sin(p2.y * density * 2.6);
        return smoothstep(-0.12, 0.12, g1 + g2 * warp);
      }
      void main() {
        vec2 uv = fragUV() / max(0.3, P_SCALE);
        float mode = floor(C0 + 0.5);
        float density = C1;
        float warp = C2;
        float chroma = C3 * 0.025;
        float twist = C4;
        float useBulge = C5;

        // Interactive cursor convex lens distortion
        if (useBulge > 0.5) {
          vec2 m = (M_POS - 0.5) * (u_resolution / min(u_resolution.x, u_resolution.y)) / max(0.3, P_SCALE);
          vec2 d = uv - m;
          float dl = length(d);
          if (dl < 0.45) {
            uv -= d * (1.0 - smoothstep(0.0, 0.45, dl)) * (0.42 + M_CLICK * 0.35);
          }
        }
        float pR = opPattern(uv + vec2(chroma, 0.0), mode, density, warp, twist);
        float pG = opPattern(uv, mode, density, warp, twist);
        float pB = opPattern(uv - vec2(chroma, 0.0), mode, density, warp, twist);
        vec3 fg = mix(u_col1, u_col3, clamp(length(uv) * 0.85, 0.0, 1.0));
        vec3 col = vec3(
          mix(u_bg.r, fg.r, pR),
          mix(u_bg.g, fg.g, pG),
          mix(u_bg.b, fg.b, pB)
        );
        col += u_col2 * exp(-length(uv) * 3.8) * (0.2 + A_ENERGY * 0.35);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  // =========================================================================
  // 10. Print Gallery Droste Infinite Recursion Spiral (GLSL)
  // =========================================================================
  {
    meta: {
      id: 'escher-droste-spiral',
      name: 'Droste Print Gallery',
      category: 'escher',
      engine: 'webgl2',
      description: 'Complex-logarithm Droste self-recursion spiral with 4 architectural themes (gallery windows, clockwork gears, archway corridor, spiral tiles) and interactive focal offset.',
      tags: ['droste', 'escher', 'print-gallery', 'infinite', 'spiral', 'interactive', 'shader'],
      energyRange: [0.1, 0.95],
      bestFor: ['trippy solos', 'psych-jazz', 'fusion', 'big builds'],
      interactionHint: 'Move pointer to bend the recursive spiral center · Click to pulse frames',
      defaultParams: { palette: 'cosmic-violet', bloom: 0.5 },
      customParams: [
        {
          type: 'select',
          key: 'frameTheme',
          label: 'Theme',
          default: 'gallery-windows',
          options: [
            { value: 'gallery-windows', label: 'Gallery' },
            { value: 'clockwork-gears', label: 'Clockwork' },
            { value: 'archway-corridor', label: 'Archways' },
            { value: 'spiral-tiles', label: 'Tiles' },
          ],
        },
        { type: 'range', key: 'spiralArms', label: 'Spiral Arms', min: 1, max: 4, step: 1, default: 2 },
        { type: 'range', key: 'zoomSpeed', label: 'Zoom Speed', min: -2, max: 2, step: 0.05, default: 0.85 },
        { type: 'range', key: 'frameDepth', label: 'Frame Shadow', min: 0, max: 1, step: 0.05, default: 0.7 },
        { type: 'range', key: 'twistRatio', label: 'Twist Ratio', min: 0, max: 2, step: 0.05, default: 1.0 },
      ],
    },
    fragmentShader: `
      void main() {
        vec2 mOff = (M_POS - 0.5) * 0.35;
        vec2 uv = (fragUV() - mOff) / max(0.3, P_SCALE);
        float theme = floor(C0 + 0.5);
        float arms = max(1.0, floor(C1 + 0.5));
        float zSpeed = C2;
        float depth = C3;
        float twist = C4;

        float r = max(length(uv), 0.0005);
        float a = atan(uv.y, uv.x);
        vec2 w = vec2(log(r), a) / TAU;
        w = vec2(w.x * arms - w.y * twist, w.y * arms + w.x * 0.32 * twist);
        w.x -= u_time * 0.28 * zSpeed * P_SPEED;
        w.y += u_time * 0.05 * P_ROT;

        vec2 id = floor(w * 2.0);
        vec2 cell = fract(w * 2.0) - 0.5;
        float frame = max(abs(cell.x), abs(cell.y));
        vec3 base = mix(u_bg * 1.4, palette3(w.x * 0.45 + A_MID * 0.3), 0.28 + 0.32 * mod(id.x + id.y, 2.0));
        vec3 col = base;

        if (theme < 0.5) {
          float border = smoothstep(0.38, 0.42, frame) - smoothstep(0.47, 0.495, frame);
          float mullion = smoothstep(0.03, 0.01, min(abs(cell.x), abs(cell.y))) * step(frame, 0.39);
          col = col * (1.0 - depth * smoothstep(0.28, 0.46, frame))
              + u_col3 * border * (0.85 + A_BEAT * 0.8 + M_CLICK * 0.7)
              + u_col2 * mullion * 0.55;
        } else if (theme < 1.5) {
          float cr = length(cell);
          float ca = atan(cell.y, cell.x) + u_time * 1.2 * (mod(id.x, 2.0) * 2.0 - 1.0);
          float teeth = smoothstep(0.36 + 0.05 * sin(ca * 10.0), 0.31, cr);
          float hole = smoothstep(0.12, 0.14, cr);
          col = mix(col, mix(u_col2, u_col3, teeth), teeth * hole);
        } else if (theme < 2.5) {
          float arch = length(cell - vec2(0.0, 0.08));
          float ring = smoothstep(0.04, 0.01, abs(arch - 0.32));
          col = mix(col * (0.5 + 0.5 * (1.0 - frame)), u_col3, ring * (0.85 + A_BEAT * 0.7));
        } else {
          float check = smoothstep(-0.04, 0.04, sin(cell.x * 16.0) * sin(cell.y * 16.0));
          col = mix(u_bg, palette3(w.x + check * 0.3), 0.3 + 0.6 * check);
        }
        col *= smoothstep(0.015, 0.12, r);
        fragColor = vec4(toneMap(col), 1.0);
      }
    `,
  },

  // =========================================================================
  // 11. Living Alhambra Cairo Pentagonal Courtyard
  // =========================================================================
  {
    meta: {
      id: 'escher-cairo-pentagons',
      name: 'Alhambra Cairo Courtyard',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Interlocking Cairo pentagonal courtyard mosaic with golden vertex star inlays, shifting diagonal sunlight relief, and click-spawned courtyard ripple waves.',
      tags: ['cairo', 'pentagon', 'alhambra', 'tessellation', 'interactive', 'escher'],
      energyRange: [0.05, 0.85],
      bestFor: ['bossa nova', 'latin jazz', 'warm groove', 'acoustic guitar'],
      interactionHint: 'Click anywhere to send golden acoustic ripples · Move pointer to shift sunlight angle',
      defaultParams: { palette: 'amber-vinyl', trail: 0.12, bloom: 0.3 },
      customParams: [
        { type: 'range', key: 'tileSize', label: 'Tile Size', min: 36, max: 88, step: 2, default: 56 },
        { type: 'toggle', key: 'inlayStars', label: 'Gold Star Inlays', default: true },
        {
          type: 'select',
          key: 'waveMode',
          label: 'Relief Wave',
          default: 'fountain-ripples',
          options: [
            { value: 'fountain-ripples', label: 'Ripples' },
            { value: 'diagonal-sun', label: 'Sun Sweep' },
            { value: 'breathing-relief', label: 'Breathing' },
          ],
        },
        { type: 'range', key: 'groutWidth', label: 'Grout Width', min: 0.5, max: 4, step: 0.25, default: 1.8 },
        { type: 'range', key: 'reliefHeight', label: 'Relief Depth', min: 0, max: 1.5, step: 0.05, default: 0.8 },
      ],
    },
    create2D: () => {
      const ripples: Array<{ x: number; y: number; r: number }> = [];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const size = Number(custom.tileSize ?? 56) * params.scale;
          const stars = Boolean(custom.inlayStars ?? true);
          const waveMode = String(custom.waveMode ?? 'fountain-ripples');
          const grout = Number(custom.groutWidth ?? 1.8);
          const relief = Number(custom.reliefHeight ?? 0.8);

          if (pointer.justClicked) {
            ripples.push({ x: pointer.x * width, y: pointer.y * height, r: 8 });
          }
          for (let i = ripples.length - 1; i >= 0; i--) {
            ripples[i].r += dt * 320;
            if (ripples[i].r > Math.hypot(width, height)) ripples.splice(i, 1);
          }

          const cols = Math.ceil(width / size) + 2;
          const rows = Math.ceil(height / size) + 2;
          const sunX = (pointer.x - 0.5) * 2;
          const sunY = (pointer.y - 0.5) * 2;

          for (let r = -1; r < rows; r++) {
            for (let c = -1; c < cols; c++) {
              const x = c * size;
              const y = r * size;
              const cx = x + size * 0.5;
              const cy = y + size * 0.5;
              const sp = audio.spectrum[(Math.abs(c * 5 + r * 9)) % 96] ?? 0;

              let phase = Math.sin(c * 0.5 + r * 0.5 - sceneTime * 1.4);
              if (waveMode === 'fountain-ripples') {
                phase = Math.sin(Math.hypot(cx - width * 0.5, cy - height * 0.5) * 0.03 - sceneTime * 2.1);
              } else if (waveMode === 'diagonal-sun') {
                phase = Math.sin((cx * sunX + cy * sunY) * 0.012 - sceneTime * 1.2);
              }
              let rip = 0;
              for (const rp of ripples) {
                const d = Math.abs(Math.hypot(cx - rp.x, cy - rp.y) - rp.r);
                if (d < 68) rip += (1 - d / 68);
              }

              const m = size * 0.5;
              const k = size * (0.18 + 0.075 * phase * relief);

              ctx.save();
              ctx.translate(cx, cy);
              if ((c + r) % 2 === 0) ctx.rotate(Math.PI / 2);

              const drawHalf = (dir: number) => {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(dir * (m - grout), -k);
                ctx.lineTo(dir * (m - grout), k);
                ctx.lineTo(dir * k, m - grout);
                ctx.lineTo(-dir * k, m - grout);
                ctx.closePath();
                const lit = Math.min(1, sp * 0.5 + (phase * 0.5 + 0.5) * 0.35 + rip * 0.8);
                ctx.fillStyle = dir > 0
                  ? mixRgb(palette.primaryRgb, palette.accentRgb, lit * 0.72, 0.92)
                  : mixRgb(palette.secondaryRgb, palette.bgRgb, 0.25 + (1 - lit) * 0.35, 0.94);
                ctx.fill();
                ctx.strokeStyle = palette.bg;
                ctx.lineWidth = grout;
                ctx.stroke();
              };
              drawHalf(1);
              drawHalf(-1);

              if (stars && (c + r) % 2 === 0) {
                ctx.fillStyle = mixRgb(palette.accentRgb, palette.primaryRgb, 1 - Math.min(1, sp + rip), 0.85);
                ctx.beginPath();
                for (let s = 0; s < 8; s++) {
                  const a = (s / 8) * Math.PI * 2;
                  const rr = s % 2 === 0 ? size * (0.12 + audio.beatPulse * 0.03) : size * 0.045;
                  if (s === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
                  else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
                }
                ctx.closePath();
                ctx.fill();
              }
              ctx.restore();
            }
          }
        },
      };
    },
  },
];
