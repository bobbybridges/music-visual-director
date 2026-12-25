import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb, mulberry32 } from './helpers2d';

export const CAT19_FISCHINGER: SceneDefinition[] = [
  // 1. An Optical Poem · 1938
  {
    meta: {
      id: 'fischinger-optical-poem',
      name: 'An Optical Poem · 1938',
      category: 'fischinger',
      engine: 'canvas2d',
      description: 'Tribute to Oskar Fischinger\'s MGM masterpiece: multiplane stop-motion Technicolor paper-cutout circles, concentric discs, and squares gliding in 3D depth with cast shadows.',
      tags: ['fischinger', 'optical-poem', 'circles', 'paper-cutout', 'technicolor', 'visual-music'],
      energyRange: [0.05, 1.0],
      bestFor: ['rhapsody', 'orchestral jazz', 'concert opener', 'swing head'],
      interactionHint: 'Move pointer to shift multiplane camera parallax; click to burst a concentric rhapsody bloom.',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'discCount', label: 'Paper Cutouts', min: 18, max: 84, step: 6, default: 48 },
        { type: 'range', key: 'depthLayers', label: 'Depth Planes', min: 3, max: 7, step: 1, default: 5 },
        {
          type: 'select',
          key: 'choreography',
          label: 'Choreography',
          default: 'rhapsody-march',
          options: [
            { value: 'rhapsody-march', label: 'Rhapsody March' },
            { value: 'concentric-bloom', label: 'Concentric Bloom' },
            { value: 'orbital-waltz', label: 'Orbital Waltz' },
          ],
        },
        { type: 'toggle', key: 'paperShadows', label: 'Cut-Paper Shadows', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1938);
      const items = Array.from({ length: 84 }, (_, i) => ({
        layer: i % 7,
        angle: rand() * Math.PI * 2,
        radFrac: 0.14 + rand() * 0.72,
        size: 10 + rand() * 28,
        shape: i % 4 === 0 ? 'ring' : i % 4 === 1 ? 'disc' : i % 4 === 2 ? 'square' : 'bullseye',
        phase: rand() * Math.PI * 2,
        colorIdx: i % 5,
      }));
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#facc15' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          const count = Math.min(84, Math.round(Number(custom.discCount ?? 48)));
          const layers = Math.max(3, Math.round(Number(custom.depthLayers ?? 5)));
          const shadows = custom.paperShadows !== false;

          // Deep warm velvet theater ground breathing subtly with bass warmth (zero flashes)
          ctx.fillStyle = mixRgb(palette.bgRgb, palette.secondaryRgb, 0.06 + audio.sub * 0.1, 1);
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const minD = Math.min(width, height);
          const colors = [palette.primary, palette.secondary, palette.accent, '#f87171', '#f5f0e1'];
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          // Back-to-front true Fantasia multi-voice choreography:
          // Back planes = bass velvet discs in slow deep orbits
          // Mid planes  = cut-paper rings/discs riding sinusoidal melody elevation
          // Front plane = golden-angle treble seed spiral
          for (let layer = 0; layer < layers; layer++) {
            const depth = (layer + 1) / layers;
            const px = (pointer.x - 0.5) * depth * 72;
            const py = (pointer.y - 0.5) * depth * 48;

            for (let i = 0; i < count; i++) {
              const it = items[i];
              if (it.layer % layers !== layer) continue;

              const sp = audio.spectrum[(i * 3) % 100] ?? 0.2;
              let x = cx;
              let y = cy;
              let rSize = 10;

              if (depth <= 0.35) {
                // Bass voice: large slow-orbiting architectural velvet discs
                const a = it.angle + sceneTime * 0.14 * (layer % 2 === 0 ? 1 : -1);
                const r = minD * (0.2 + it.radFrac * 0.28) * (0.94 + audio.bass * 0.14);
                x = cx + Math.cos(a) * r * 1.18 + px;
                y = cy + Math.sin(a) * r * 0.85 + py;
                rSize = Math.max(8, it.size * 1.35 * params.scale * (0.85 + audio.sub * 0.28 + audio.bass * 0.22));
              } else if (depth <= 0.78) {
                // Melody voice: continuous sinuous horizontal procession tracking dominantPitch & spectrum
                const u = ((i / count + sceneTime * (0.045 + depth * 0.025)) % 1);
                const wfSample = audio.waveform[Math.floor(u * (audio.waveform.length - 1))] ?? 0;
                x = width * (-0.06 + u * 1.12) + px * 0.6;
                const pitchCenter = height * (0.68 - audio.dominantPitch * 0.36);
                y = pitchCenter + Math.sin(u * Math.PI * 3 + it.phase + sceneTime * 0.45) * minD * 0.19 + wfSample * minD * 0.09 + py * 0.5;
                rSize = Math.max(5, it.size * (0.65 + depth * 0.45) * params.scale * (0.78 + sp * 0.52 + audio.mid * 0.18));
              } else {
                // Treble voice: delicate golden-angle spiral gliding outward continuously
                const wave = ((sceneTime * 0.22 + it.phase / 6.28) % 1);
                const r = wave * minD * 0.56;
                const a = i * 2.39996 + sceneTime * 0.22;
                x = cx + Math.cos(a) * r * 1.15 + px;
                y = cy + Math.sin(a) * r * 0.9 + py;
                rSize = Math.max(3.5, it.size * 0.62 * params.scale * (0.75 + audio.treble * 0.65 + sp * 0.25));
              }

              const col = colors[it.colorIdx % colors.length];

              if (shadows) {
                ctx.fillStyle = 'rgba(0,0,0,0.38)';
                ctx.beginPath();
                if (it.shape === 'square') ctx.rect(x - rSize + 5, y - rSize + 7, rSize * 2, rSize * 2);
                else ctx.arc(x + 5, y + 7, rSize, 0, Math.PI * 2);
                ctx.fill();
              }

              ctx.save();
              ctx.translate(x, y);
              ctx.rotate(sceneTime * 0.24 * (i % 2 === 0 ? 1 : -1) + it.phase);
              if (it.shape === 'disc') {
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.arc(0, 0, rSize, 0, Math.PI * 2); ctx.fill();
              } else if (it.shape === 'ring') {
                ctx.strokeStyle = col;
                ctx.lineWidth = Math.max(2.5, rSize * 0.28);
                ctx.beginPath(); ctx.arc(0, 0, rSize * 0.85, 0, Math.PI * 2); ctx.stroke();
              } else if (it.shape === 'square') {
                ctx.fillStyle = col;
                ctx.fillRect(-rSize * 0.78, -rSize * 0.78, rSize * 1.56, rSize * 1.56);
              } else {
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.arc(0, 0, rSize, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = palette.bg;
                ctx.beginPath(); ctx.arc(0, 0, rSize * 0.56, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = palette.accent;
                ctx.beginPath(); ctx.arc(0, 0, rSize * 0.28, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();
            }
          }
        },
      };
    },
  },

  // 2. Allegretto · 1936
  {
    meta: {
      id: 'fischinger-allegretto',
      name: 'Allegretto · 1936',
      category: 'fischinger',
      engine: 'canvas2d',
      description: 'Joyous zero-blur Technicolor cel-animation of diamond chevrons, rhythmic horizontal bars, concentric rainbow rings, and syncopated star bursts in jazz counterpoint.',
      tags: ['fischinger', 'allegretto', 'technicolor', 'diamonds', 'flat', 'geometric'],
      energyRange: [0.1, 1.0],
      bestFor: ['uptempo swing', 'happy jazz', 'big band head', 'brass riffs'],
      interactionHint: 'Click to fire a bright starburst flourish across the diamond chorus.',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0, bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'diamondRows', label: 'Diamond Rows', min: 4, max: 14, step: 2, default: 8 },
        { type: 'range', key: 'starBurstCount', label: 'Starbursts', min: 3, max: 12, step: 1, default: 6 },
        { type: 'range', key: 'syncopation', label: 'Syncopation', min: 0.3, max: 1.8, step: 0.05, default: 1.0 },
        { type: 'toggle', key: 'technicolor', label: 'Technicolor Band', default: true },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#facc15' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, custom }) {
          const rows = Math.max(4, Math.round(Number(custom.diamondRows ?? 8)));
          const stars = Math.max(3, Math.round(Number(custom.starBurstCount ?? 6)));
          const sync = Number(custom.syncopation ?? 1.0);
          const tech = custom.technicolor !== false;

          ctx.fillStyle = tech ? '#16182c' : palette.bg;
          ctx.fillRect(0, 0, width, height);

          // Stacked horizontal Technicolor racing bands undulating smoothly along audio.waveform
          const bandCols = tech ? ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#f472b6'] : [palette.primary, palette.secondary, palette.accent];
          const bandH = height / rows;
          const wfLen = audio.waveform.length;
          focal = { x: 0.5, y: 0.5, color: '#fef08a' };

          for (let r = 0; r < rows; r++) {
            const baseY = r * bandH + bandH * 0.5;
            const dir = r % 2 === 0 ? 1 : -1;
            const scroll = ((sceneTime * (68 + (r % 3) * 20) * sync * dir) % 120 + 120) % 120;
            // Bass on bottom rows -> trumpets/cymbals on top rows
            const sp = audio.spectrum[Math.floor(((rows - 1 - r) / Math.max(1, rows - 1)) * 88)] ?? 0.2;
            const col = bandCols[r % bandCols.length];

            // Smooth waveform ribbon tracing the row centerline
            ctx.fillStyle = palette.css(col, 0.18 + sp * 0.36);
            ctx.beginPath();
            for (let x = 0; x <= width; x += 24) {
              const u = x / width;
              const wf = audio.waveform[Math.floor(u * (wfLen - 1))] ?? 0;
              const wy = baseY + wf * bandH * (0.28 + sp * 0.28) - bandH * (0.14 + sp * 0.1);
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            for (let x = width; x >= 0; x -= 24) {
              const u = x / width;
              const wf = audio.waveform[Math.floor(u * (wfLen - 1))] ?? 0;
              const wy = baseY + wf * bandH * (0.28 + sp * 0.28) + bandH * (0.14 + sp * 0.1);
              ctx.lineTo(x, wy);
            }
            ctx.closePath();
            ctx.fill();

            // Marching diamond chorus line riding the live waveform smoothly
            const dSize = bandH * (0.24 + sp * 0.24);
            ctx.fillStyle = col;
            for (let x = -120 + scroll; x < width + 120; x += 120) {
              const u = clamp(x / width, 0, 1);
              const wf = audio.waveform[Math.floor(u * (wfLen - 1))] ?? 0;
              const y = baseY + wf * bandH * (0.28 + sp * 0.28);
              ctx.beginPath();
              ctx.moveTo(x, y - dSize);
              ctx.lineTo(x + dSize * 0.92, y);
              ctx.lineTo(x, y + dSize);
              ctx.lineTo(x - dSize * 0.92, y);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Smooth continuous concentric rainbow rings expanding gently from center
          const cx = width * 0.5;
          const cy = height * 0.5;
          const maxR = Math.min(width, height) * 0.44;
          for (let i = 0; i < 5; i++) {
            const phase = ((sceneTime * 0.36 + i * 0.2) % 1);
            const r = Math.max(8, maxR * phase);
            ctx.strokeStyle = bandCols[i % bandCols.length];
            ctx.globalAlpha = (1 - phase * 0.72) * (0.55 + audio.energy * 0.4);
            ctx.lineWidth = 2 + (1 - phase) * 5.5;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;

          // Graceful orbiting star-bursts breathing smoothly with treble & energy
          for (let s = 0; s < stars; s++) {
            const a = (s / stars) * Math.PI * 2 + sceneTime * 0.34;
            const sx = cx + Math.cos(a) * maxR * (0.76 + Math.sin(sceneTime * 1.1 + s) * 0.22);
            const sy = cy + Math.sin(a) * maxR * (0.6 + Math.cos(sceneTime * 0.95 + s) * 0.18);
            const sr = 18 + audio.treble * 20 + audio.energy * 12;
            ctx.fillStyle = bandCols[s % bandCols.length];
            ctx.beginPath();
            const spikes = 12;
            for (let k = 0; k < spikes; k++) {
              const kr = k % 2 === 0 ? sr : sr * 0.4;
              const ka = a + (k / spikes) * Math.PI * 2;
              if (k === 0) ctx.moveTo(sx + Math.cos(ka) * kr, sy + Math.sin(ka) * kr);
              else ctx.lineTo(sx + Math.cos(ka) * kr, sy + Math.sin(ka) * kr);
            }
            ctx.closePath();
            ctx.fill();
          }
        },
      };
    },
  },

  // 3. Wax-Slicing Machine · 1920s (WebGL2 analytic fwidth)
  {
    meta: {
      id: 'fischinger-wax-experiments',
      name: 'Wax-Slicing Machine · 1920s',
      category: 'fischinger',
      engine: 'webgl2',
      description: 'Inspired by Fischinger\'s legendary 1920s wax-slicing apparatus: shaving ultra-thin flat cross-sections through multicolored folded wax strata with razor-crisp fwidth contours.',
      tags: ['fischinger', 'wax-slicing', 'strata', 'flat', 'crisp', 'glsl', 'organic-math'],
      energyRange: [0.05, 0.95],
      bestFor: ['hypnotic groove', 'ambient jazz', 'visual music showcase'],
      defaultParams: { palette: 'solar-flare', bloom: 0, surfaceFinish: 'archival-crisp' },
      customParams: [
        { type: 'range', key: 'sliceSpeed', label: 'Slice Depth Speed', min: 0.2, max: 2.0, step: 0.05, default: 0.8 },
        { type: 'range', key: 'waxLayers', label: 'Wax Strata', min: 4, max: 14, step: 1, default: 8 },
        { type: 'range', key: 'foldComplexity', label: 'Strata Fold', min: 0.4, max: 2.0, step: 0.05, default: 1.0 },
      ],
    },
    fragmentShader: `
void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);
  uv *= 2.2 / max(0.35, u_params1.w);
  float spd = u_custom1.x > 0.05 ? u_custom1.x : 0.8;
  float layers = clamp(u_custom1.y > 0.5 ? u_custom1.y : 8.0, 4.0, 14.0);
  float fold = u_custom1.z > 0.05 ? u_custom1.z : 1.0;

  float zSlice = u_time * 0.45 * spd + u_bands1.y * 0.35;
  vec2 p = uv;
  for (int i = 0; i < 3; i++) {
    float fi = float(i) + 1.0;
    p += (0.28 * fold / fi) * vec2(sin(p.y * fi * 2.1 + zSlice), cos(p.x * fi * 2.1 - zSlice * 0.8));
  }

  float field = length(p) + 0.32 * sin(p.x * 3.0 + p.y * 2.4 + zSlice);
  float bandVal = field * layers * 0.45;
  float idx = mod(floor(bandVal), 4.0);

  vec3 col = idx < 0.5 ? u_bg : (idx < 1.5 ? u_col1 : (idx < 2.5 ? u_col2 : u_col3));
  float f = abs(fract(bandVal) - 0.5);
  float aa = max(fwidth(bandVal), 0.004);
  float border = 1.0 - smoothstep(0.0, aa * 1.6, 0.5 - f);
  col = mix(col, u_bg, border * 0.85);
  fragColor = vec4(col, 1.0);
}
`,
  },

  // 4. Motion Painting No. 1 · 1947
  {
    meta: {
      id: 'fischinger-motion-painting',
      name: 'Motion Painting No. 1 · 1947',
      category: 'fischinger',
      engine: 'canvas2d',
      description: 'Inspired by Fischinger\'s oil-on-Plexiglas painting to Bach: concentric geometric spirals, Bauhaus color bars, and brush arcs layering in live polyphonic time-lapse.',
      tags: ['fischinger', 'motion-painting', 'plexiglas', 'spirals', 'painterly', 'polyphony'],
      energyRange: [0.05, 0.9],
      bestFor: ['chamber jazz', 'bach counterpoint', 'ballads', 'long builds'],
      interactionHint: 'Click to clear the Plexiglas canvas and start a fresh painting movement.',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0, bloom: 0 },
      customParams: [
        { type: 'range', key: 'strokeRate', label: 'Brush Rate', min: 0.3, max: 2.0, step: 0.05, default: 1.0 },
        {
          type: 'select',
          key: 'motif',
          label: 'Motif',
          default: 'polyphony',
          options: [
            { value: 'spirals', label: 'Spirals' },
            { value: 'bars-and-arcs', label: 'Bars & Arcs' },
            { value: 'polyphony', label: 'Polyphony' },
          ],
        },
        { type: 'toggle', key: 'clearOnPhrase', label: 'Fresh Layer on Phrase', default: false },
      ],
    },
    create2D: () => {
      interface Stroke { kind: string; x: number; y: number; r: number; a: number; len: number; colIdx: number }
      const strokes: Stroke[] = [];
      let lastPhrase = -1;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#facc15' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, pointer, custom }) {
          const rate = Number(custom.strokeRate ?? 1.0);
          const motif = String(custom.motif ?? 'polyphony');
          const clearOnPhrase = Boolean(custom.clearOnPhrase);

          if (pointer.justClicked || (clearOnPhrase && audio.cues.phraseCount !== lastPhrase && lastPhrase >= 0)) {
            strokes.length = 0;
          }
          lastPhrase = audio.cues.phraseCount;

          // Seed crisp opening composition on frame 0
          if (strokes.length < 18) {
            for (let i = 0; i < 24; i++) {
              const a = (i / 24) * Math.PI * 2;
              strokes.push({
                kind: i % 2 === 0 ? 'arc' : 'bar',
                x: width * 0.5 + Math.cos(a) * Math.min(width, height) * 0.18,
                y: height * 0.5 + Math.sin(a) * Math.min(width, height) * 0.18,
                r: 28 + (i % 5) * 18,
                a,
                len: 46 + (i % 4) * 20,
                colIdx: i % 4,
              });
            }
          }

          if (Math.random() < 0.42 * rate) {
            const a = sceneTime * (1.2 + audio.dominantPitch * 2.5);
            const dist = Math.min(width, height) * (0.06 + ((sceneTime * 0.08) % 0.36));
            strokes.push({
              kind: motif === 'spirals' ? 'arc' : motif === 'bars-and-arcs' ? 'bar' : (strokes.length % 2 === 0 ? 'arc' : 'bar'),
              x: width * 0.5 + Math.cos(a) * dist,
              y: height * 0.5 + Math.sin(a) * dist,
              r: 16 + audio.energy * 58,
              a,
              len: 28 + audio.mid * 72,
              colIdx: (audio.cues.barBeat + strokes.length) % 4,
            });
            if (strokes.length > 180) strokes.shift();
          }

          // Backlit Plexiglas studio ground
          ctx.fillStyle = mixRgb(palette.bgRgb, [0.12, 0.11, 0.1], 0.35, 1);
          ctx.fillRect(0, 0, width, height);

          const cols = [palette.primary, palette.secondary, palette.accent, '#f8f4e8'];
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          strokes.forEach((st, idx) => {
            const col = cols[st.colIdx % cols.length];
            const alpha = clamp(0.45 + (idx / strokes.length) * 0.5, 0.35, 0.96);
            ctx.save();
            ctx.translate(st.x, st.y);
            ctx.rotate(st.a);
            if (st.kind === 'arc') {
              ctx.strokeStyle = palette.css(col, alpha);
              ctx.lineWidth = 7;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(0, 0, Math.max(4, st.r), -0.6, 1.4);
              ctx.stroke();
            } else {
              ctx.fillStyle = palette.css(col, alpha);
              ctx.fillRect(-st.len * 0.5, -5, st.len, 10);
            }
            ctx.restore();
          });
        },
      };
    },
  },

  // 5. Studie Nr. 7 · Charcoal Arcs
  {
    meta: {
      id: 'fischinger-studie-charcoal',
      name: 'Studie Nr. 7 · Charcoal Arcs',
      category: 'fischinger',
      engine: 'canvas2d',
      description: 'Stark monochrome homage to Fischinger\'s German Studien films: crisp sweeping ivory crescents, comet arcs, and dancing triangles across velvety black.',
      tags: ['fischinger', 'studien', 'charcoal', 'monochrome', 'arcs', 'minimal', 'crisp'],
      energyRange: [0.05, 0.95],
      bestFor: ['noir jazz', 'clarinet', 'solo upright bass', 'minimalist stage'],
      defaultParams: { palette: 'monochrome-ink', trail: 0, bloom: 0, surfaceFinish: 'film-celluloid' },
      customParams: [
        { type: 'range', key: 'ribbonCount', label: 'Arc Ribbons', min: 4, max: 16, step: 2, default: 8 },
        { type: 'range', key: 'arcSweep', label: 'Sweep Span', min: 0.4, max: 1.8, step: 0.05, default: 1.0 },
        {
          type: 'select',
          key: 'symmetry',
          label: 'Symmetry',
          default: 'bilateral',
          options: [
            { value: 'bilateral', label: 'Bilateral' },
            { value: 'radial', label: 'Radial' },
            { value: 'counterpoint', label: 'Counterpoint' },
          ],
        },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#ffffff' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, sceneTime, custom }) {
          const ribbons = Math.max(4, Math.round(Number(custom.ribbonCount ?? 8)));
          const sweep = Number(custom.arcSweep ?? 1.0);
          const sym = String(custom.symmetry ?? 'bilateral');
          focal = { x: 0.5, y: 0.5, color: '#f8fafc' };

          ctx.fillStyle = '#070709';
          ctx.fillRect(0, 0, width, height);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const maxR = Math.min(width, height) * 0.44;

          for (let i = 0; i < ribbons; i++) {
            const u = i / Math.max(1, ribbons - 1);
            const sp = audio.spectrum[Math.floor(u * 90)] ?? 0.2;
            const r = maxR * (0.22 + u * 0.78);
            const baseA = sceneTime * (0.55 + u * 0.55) * (i % 2 === 0 ? 1 : -1) * audio.cues.orientationSign;
            const span = (0.45 + sp * 0.9) * sweep;

            const drawCrescent = (ang: number, col: string) => {
              ctx.strokeStyle = col;
              ctx.lineWidth = Math.max(3, 14 * (1 - u * 0.55) + audio.beatPulse * 5);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(cx, cy, r, ang, ang + span);
              ctx.stroke();
            };

            drawCrescent(baseA, i % 2 === 0 ? '#f4f0e4' : '#cbd5e1');
            if (sym === 'bilateral') {
              drawCrescent(Math.PI - baseA - span, '#94a3b8');
            } else if (sym === 'radial') {
              drawCrescent(baseA + Math.PI * 0.66, '#cbd5e1');
              drawCrescent(baseA + Math.PI * 1.33, '#64748b');
            } else {
              drawCrescent(-baseA * 1.25 + 1.2, '#e2e8f0');
            }
          }

          // Sharp white marching triangle accents
          ctx.fillStyle = '#f8f4e8';
          const triR = 14 + audio.beatPulse * 14;
          const ty = cy + Math.sin(sceneTime * 1.8) * maxR * 0.32;
          ctx.beginPath();
          ctx.moveTo(cx, ty - triR);
          ctx.lineTo(cx + triR * 0.85, ty + triR * 0.75);
          ctx.lineTo(cx - triR * 0.85, ty + triR * 0.75);
          ctx.closePath();
          ctx.fill();
        },
      };
    },
  },
];
