import type { SceneDefinition } from '../types';
import { clamp, mixRgb } from './helpers2d';

export const CAT01_OSCILLOSCOPE: SceneDefinition[] = [
  {
    meta: {
      id: 'osc-crt-trace',
      name: 'CRT Phosphor Oscilloscope',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Classic glowing laboratory CRT oscilloscope with calibrated graticule grid, harmonic twin traces, and phosphor bloom.',
      tags: ['oscilloscope', 'crt', 'minimal', 'waveform', 'analog'],
      energyRange: [0.05, 0.75],
      bestFor: ['intros', 'upright bass', 'muted trumpet', 'ballads'],
      defaultParams: { palette: 'emerald-smoke', trail: 0.45, bloom: 0.7 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const padX = width * 0.08;
        const spanW = width - padX * 2;
        const amp = height * 0.24 * params.scale * (0.65 + audio.energy * 0.75);

        // Graticule grid
        const divsX = 10;
        const divsY = 6;
        ctx.strokeStyle = palette.css(palette.primary, 0.12);
        ctx.lineWidth = 1;
        for (let i = 0; i <= divsX; i++) {
          const x = padX + (i / divsX) * spanW;
          ctx.beginPath();
          ctx.moveTo(x, height * 0.12);
          ctx.lineTo(x, height * 0.88);
          ctx.stroke();
        }
        for (let j = 0; j <= divsY; j++) {
          const y = height * 0.12 + (j / divsY) * height * 0.76;
          ctx.beginPath();
          ctx.moveTo(padX, y);
          ctx.lineTo(width - padX, y);
          ctx.stroke();
        }
        // Center crosshair ticks
        ctx.strokeStyle = palette.css(palette.primary, 0.28);
        ctx.beginPath();
        ctx.moveTo(padX, cy);
        ctx.lineTo(width - padX, cy);
        ctx.moveTo(cx, height * 0.12);
        ctx.lineTo(cx, height * 0.88);
        ctx.stroke();

        // Twin harmonic shadow trace + main live waveform trace
        const layers = 1 + Math.round(params.complexity * 3);
        for (let l = layers - 1; l >= 0; l--) {
          const isMain = l === 0;
          const color = isMain
            ? palette.accent
            : mixRgb(palette.primaryRgb, palette.secondaryRgb, l / layers, 0.5);
          ctx.save();
          ctx.strokeStyle = isMain ? palette.css(palette.accent, 0.96) : color;
          ctx.lineWidth = (isMain ? 2.8 : 1.5) * (0.8 + params.intensity * 0.45);
          ctx.shadowColor = isMain ? palette.primary : palette.secondary;
          ctx.shadowBlur = params.bloom * (isMain ? 28 : 12);
          ctx.beginPath();
          const wf = audio.waveform;
          const offset = l * 9;
          for (let i = 0; i < 256; i++) {
            const u = i / 255;
            const x = padX + u * spanW;
            const wv = wf[(i + offset) % 256];
            const harm = Math.sin(u * Math.PI * (2 + l * 2) + sceneTime * (1.2 + l * 0.4)) * 0.12 * l * audio.mid;
            const y = cy + (wv + harm) * amp * (1 - l * 0.12);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.restore();
        }
      },
    }),
  },

  {
    meta: {
      id: 'osc-lissajous-xy',
      name: 'XY Lissajous Harmonograph',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Hypnotic phase-shifted Lissajous harmonograph curves driven by audio harmonics and phosphor persistence trails.',
      tags: ['lissajous', 'harmonograph', 'vector', 'oscilloscope'],
      energyRange: [0.05, 0.85],
      bestFor: ['piano solos', 'intros', 'outros', 'chamber jazz'],
      defaultParams: { palette: 'golden-brass', trail: 0.72, bloom: 0.65 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const radius = Math.min(width, height) * 0.34 * params.scale * (0.78 + audio.energy * 0.35);
        const curves = 1 + Math.round(params.complexity * 3);
        const fx = 2 + Math.floor(params.symmetry * 5);
        const fy = fx + 1 + (audio.dominantPitch > 0.5 ? 2 : 0);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sceneTime * params.rotation * 0.25);

        for (let c = 0; c < curves; c++) {
          const phase = sceneTime * (0.45 + c * 0.18) + audio.mid * 1.4 + c * 0.8;
          ctx.strokeStyle = c === 0 ? palette.accent : mixRgb(palette.primaryRgb, palette.secondaryRgb, c / curves, 0.75);
          ctx.lineWidth = c === 0 ? 2.4 : 1.3;
          ctx.shadowColor = c % 2 === 0 ? palette.primary : palette.secondary;
          ctx.shadowBlur = params.bloom * 22;
          ctx.beginPath();
          const steps = 420;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const t = u * Math.PI * 2;
            const wv = audio.waveform[Math.floor(u * 255)];
            const damp = 1 - 0.14 * c;
            const x = Math.sin(fx * t + phase) * radius * damp + wv * radius * 0.14 * audio.bass;
            const y = Math.sin(fy * t + c * 0.4) * radius * damp + wv * radius * 0.14 * audio.mid;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'osc-circular-polar',
      name: 'Polar Radial Oscilloscope',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Concentric circular waveforms and spectral needles radiating cleanly from a breathing center aperture.',
      tags: ['polar', 'radial', 'waveform', 'spectrum'],
      energyRange: [0.1, 0.9],
      bestFor: ['groove', 'quartet head', 'swing', 'brass hits'],
      defaultParams: { palette: 'blue-note', trail: 0.35, bloom: 0.6 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const baseR = Math.min(width, height) * 0.2 * params.scale * (0.9 + audio.beatPulse * 0.18);
        const rings = 2 + Math.round(params.complexity * 3);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sceneTime * params.rotation * 0.2);

        // Spectral ticks around inner perimeter
        const barCount = 64;
        for (let i = 0; i < barCount; i++) {
          const a = (i / barCount) * Math.PI * 2;
          const v = audio.spectrum[Math.floor((i / barCount) * 100)];
          const len = v * baseR * 0.95 * params.intensity;
          ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, v, 0.72);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (baseR * 0.72), Math.sin(a) * (baseR * 0.72));
          ctx.lineTo(Math.cos(a) * (baseR * 0.72 + len), Math.sin(a) * (baseR * 0.72 + len));
          ctx.stroke();
        }

        // Polar waveform loops
        for (let r = 0; r < rings; r++) {
          const rr = baseR * (1.05 + r * 0.34);
          ctx.strokeStyle = r === 0 ? palette.accent : mixRgb(palette.primaryRgb, palette.secondaryRgb, r / rings, 0.8);
          ctx.lineWidth = r === 0 ? 2.6 : 1.6;
          ctx.shadowColor = r === 0 ? palette.primary : palette.secondary;
          ctx.shadowBlur = params.bloom * 18;
          ctx.beginPath();
          for (let i = 0; i <= 256; i++) {
            const u = i / 256;
            const a = u * Math.PI * 2 + r * 0.25;
            const wv = audio.waveform[(i + r * 24) % 256];
            const rad = rr + wv * baseR * (0.48 + 0.15 * r) * (0.6 + audio.focusedEnergy * 0.8);
            const x = Math.cos(a) * rad;
            const y = Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'osc-harmonic-fourier',
      name: 'Fourier Epicycle Machine',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Rotating harmonic phasor epicycles summed tip-to-tail to draw a live scrolling musical wave across the stage.',
      tags: ['fourier', 'epicycles', 'math', 'educational', 'minimal'],
      energyRange: [0.05, 0.7],
      bestFor: ['intros', 'bass solo', 'contemplative jazz', 'modern jazz'],
      defaultParams: { palette: 'monochrome-ink', trail: 0.3, bloom: 0.5 },
    },
    create2D: () => {
      const waveHistory: number[] = [];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime }) {
          const cx = width * 0.28;
          const cy = height * 0.5;
          const count = 4 + Math.round(params.complexity * 10);
          let x = cx;
          let y = cy;
          const scaleR = Math.min(width, height) * 0.18 * params.scale;

          ctx.save();
          for (let i = 0; i < count; i++) {
            const n = i * 2 + 1;
            const sp = audio.spectrum[Math.min(120, i * 7)] ?? 0.2;
            const radius = (scaleR * (1.25 / Math.pow(n, 0.75))) * (0.4 + sp * 1.15 * params.intensity);
            const freq = n * (0.85 + params.speed * 0.25);
            const angle = sceneTime * freq + i * 0.4;
            const prevX = x;
            const prevY = y;
            x += Math.cos(angle) * radius;
            y += Math.sin(angle) * radius;

            ctx.strokeStyle = palette.css(palette.primary, 0.28);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(prevX, prevY, Math.max(1, radius), 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = i < 2 ? palette.accent : mixRgb(palette.primaryRgb, palette.secondaryRgb, i / count, 0.85);
            ctx.lineWidth = i < 2 ? 2.2 : 1.4;
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(x, y);
            ctx.stroke();
          }

          waveHistory.unshift(y);
          const maxLen = Math.min(480, Math.floor(width * 0.6));
          if (waveHistory.length > maxLen) waveHistory.length = maxLen;

          const waveStartX = width * 0.48;
          // Projection connector line
          ctx.strokeStyle = palette.css(palette.secondary, 0.55);
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(waveStartX, y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Drawn waveform trail
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 2.6;
          ctx.shadowColor = palette.primary;
          ctx.shadowBlur = params.bloom * 20;
          ctx.beginPath();
          for (let i = 0; i < waveHistory.length; i++) {
            const wx = waveStartX + i * ((width * 0.46) / maxLen);
            const wy = waveHistory[i];
            if (i === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();

          ctx.fillStyle = palette.accent;
          ctx.beginPath();
          ctx.arc(x, y, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      };
    },
  },

  {
    meta: {
      id: 'osc-spirograph-rose',
      name: 'Rhodonea Spirograph Rose',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Mathematical polar rose curves weaving delicate guilloché petals that bloom outward with mid and treble energy.',
      tags: ['spirograph', 'rose', 'guilloche', 'geometric'],
      energyRange: [0.1, 0.85],
      bestFor: ['waltz', 'bossa nova', 'flute', 'rhodes'],
      defaultParams: { palette: 'velvet-crimson', trail: 0.6, bloom: 0.55 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const baseR = Math.min(width, height) * 0.36 * params.scale;
        const layers = 2 + Math.round(params.complexity * 4);
        const kBase = 2 + Math.round(params.symmetry * 5);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sceneTime * params.rotation * 0.22);

        for (let l = 0; l < layers; l++) {
          const k = kBase + l * 0.5;
          const phase = sceneTime * (0.3 + l * 0.1) + audio.lowMid * 1.1;
          const amp = baseR * (0.48 + l * 0.12) * (0.7 + audio.energy * 0.45);
          ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.secondaryRgb, l / Math.max(1, layers - 1), 0.72);
          ctx.lineWidth = l === 0 ? 2.2 : 1.3;
          ctx.shadowColor = l % 2 === 0 ? palette.primary : palette.accent;
          ctx.shadowBlur = params.bloom * 16;
          ctx.beginPath();
          const steps = 480;
          for (let i = 0; i <= steps; i++) {
            const theta = (i / steps) * Math.PI * 4;
            const r = amp * (0.35 + 0.65 * Math.cos(k * theta + phase)) + audio.waveform[i % 256] * 24 * audio.treble;
            const x = Math.cos(theta) * r;
            const y = Math.sin(theta) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'osc-ribbon-tape',
      name: 'Perspective Waveform Ribbons',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Layered 3D perspective ribbons scrolling back into the darkness, each capturing a moment of the live audio waveform.',
      tags: ['ribbons', 'perspective', 'waveform', 'depth'],
      energyRange: [0.15, 0.9],
      bestFor: ['piano trio', 'flowing solos', 'fusion'],
      defaultParams: { palette: 'cyber-cyan', trail: 0.25, bloom: 0.5 },
    },
    create2D: () => {
      const history: Float32Array[] = [];
      return {
        render({ ctx, width, height, audio, params, palette }) {
          const snap = new Float32Array(64);
          for (let i = 0; i < 64; i++) snap[i] = audio.waveform[i * 4];
          history.unshift(snap);
          const rows = 14 + Math.round(params.complexity * 20);
          if (history.length > rows) history.length = rows;

          for (let r = history.length - 1; r >= 0; r--) {
            const depth = r / Math.max(1, rows - 1);
            const yBase = height * (0.76 - depth * 0.52);
            const spanW = width * (0.94 - depth * 0.55) * params.scale;
            const startX = (width - spanW) * 0.5;
            const amp = height * 0.16 * (1 - depth * 0.65) * (0.65 + audio.energy * 0.9) * params.intensity;
            const row = history[r];

            ctx.strokeStyle = mixRgb(palette.accentRgb, palette.primaryRgb, depth, (1 - depth * 0.78) * 0.92);
            ctx.lineWidth = 2.8 * (1 - depth * 0.65);
            ctx.shadowColor = depth < 0.3 ? palette.accent : palette.primary;
            ctx.shadowBlur = params.bloom * (1 - depth) * 18;
            ctx.beginPath();
            for (let i = 0; i < 64; i++) {
              const x = startX + (i / 63) * spanW;
              const y = yBase + row[i] * amp;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        },
      };
    },
  },

  {
    meta: {
      id: 'osc-spectrum-waterfall',
      name: 'Pulsar Spectrogram Ridges',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Iconic monochrome-inspired stacked spectrogram mountain ridges scrolling over time like radio pulsar emissions.',
      tags: ['spectrogram', 'ridges', 'joy-division', 'minimal', 'iconic'],
      energyRange: [0.05, 0.9],
      bestFor: ['post-bop', 'ambient jazz', 'bass intro', 'drummer solo'],
      defaultParams: { palette: 'monochrome-ink', trail: 0.1, bloom: 0.35 },
    },
    create2D: () => {
      const rows: Float32Array[] = [];
      return {
        render({ ctx, width, height, audio, params, palette }) {
          const line = new Float32Array(72);
          for (let i = 0; i < 72; i++) {
            const u = i / 71;
            const windowBell = Math.pow(Math.sin(u * Math.PI), 1.4);
            const bin = Math.floor(Math.abs(u - 0.5) * 2 * 100);
            line[i] = (audio.spectrum[bin] ?? 0) * windowBell;
          }
          rows.unshift(line);
          const count = 22 + Math.round(params.complexity * 24);
          if (rows.length > count) rows.length = count;

          const startY = height * 0.14;
          const endY = height * 0.88;
          const spanW = width * 0.58 * params.scale;
          const left = (width - spanW) * 0.5;

          for (let r = rows.length - 1; r >= 0; r--) {
            const frac = r / Math.max(1, count - 1);
            const y0 = endY - frac * (endY - startY);
            const data = rows[r];
            const peakH = height * 0.16 * (0.65 + params.intensity * 0.55);

            ctx.beginPath();
            ctx.moveTo(left, y0);
            for (let i = 0; i < 72; i++) {
              const x = left + (i / 71) * spanW;
              const y = y0 - data[i] * peakH;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(left + spanW, y0);
            ctx.fillStyle = palette.bg;
            ctx.fill();

            ctx.strokeStyle = mixRgb(palette.accentRgb, palette.primaryRgb, frac, 0.95 - frac * 0.55);
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }
        },
      };
    },
  },

  {
    meta: {
      id: 'osc-vector-beam',
      name: 'Harmonic Vector Radar Scope',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Aviation-inspired circular vector scope with sweeping phosphor arm and audio-reactive harmonic blips.',
      tags: ['radar', 'vector', 'sweep', 'phosphor', 'retro'],
      energyRange: [0.05, 0.75],
      bestFor: ['spy jazz', 'noir', 'upright bass', 'brush drums'],
      defaultParams: { palette: 'emerald-smoke', trail: 0.65, bloom: 0.65 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const maxR = Math.min(width, height) * 0.4 * params.scale;

        ctx.save();
        ctx.translate(cx, cy);

        // Range rings
        for (let i = 1; i <= 4; i++) {
          ctx.strokeStyle = palette.css(palette.primary, i === 4 ? 0.45 : 0.18);
          ctx.lineWidth = i === 4 ? 2 : 1;
          ctx.beginPath();
          ctx.arc(0, 0, (maxR * i) / 4, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Degree crosshairs
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.strokeStyle = palette.css(palette.primary, 0.15);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -maxR, Math.sin(a) * -maxR);
          ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
          ctx.stroke();
        }

        // Sweep wedge
        const sweepAngle = sceneTime * (1.2 + params.rotation * 0.8);
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, maxR);
        grad.addColorStop(0, palette.css(palette.primary, 0.04));
        grad.addColorStop(1, palette.css(palette.primary, 0.25 + audio.energy * 0.2));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, maxR, sweepAngle - 0.55, sweepAngle);
        ctx.closePath();
        ctx.fill();

        // Main beam arm
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 2.4;
        ctx.shadowColor = palette.primary;
        ctx.shadowBlur = params.bloom * 20;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(sweepAngle) * maxR, Math.sin(sweepAngle) * maxR);
        ctx.stroke();

        // Harmonic frequency blips along the sweep
        const count = 20 + Math.round(params.complexity * 32);
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const sp = audio.spectrum[(i * 3) % 120] ?? 0;
          if (sp < 0.08) continue;
          const dist = maxR * (0.2 + ((i * 37) % 75) / 100);
          const diff = Math.abs((((sweepAngle - ang) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
          const proximity = clamp(1 - diff / 1.4, 0, 1);
          const alpha = 0.15 + proximity * 0.85 * sp * params.intensity;
          ctx.fillStyle = proximity > 0.7 ? palette.accent : palette.primary;
          ctx.globalAlpha = clamp(alpha, 0, 1);
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, 2.5 + sp * 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'osc-standing-chladni',
      name: 'Chladni Acoustic Plate',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Standing-wave Chladni nodal contours formed by resonant frequency modes shimmering like brass dust.',
      tags: ['chladni', 'acoustics', 'standing-wave', 'nodal', 'physics'],
      energyRange: [0.1, 0.85],
      bestFor: ['trumpet solo', 'vibraphone', 'modal jazz', 'overtones'],
      defaultParams: { palette: 'golden-brass', trail: 0.45, bloom: 0.45 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const size = Math.min(width, height) * 0.78 * params.scale;
        const left = (width - size) * 0.5;
        const top = (height - size) * 0.5;
        const grid = 40 + Math.round(params.complexity * 32);
        const n = 2 + Math.floor(audio.bass * 3 + params.symmetry * 3);
        const m = 3 + Math.floor(audio.mid * 4 + Math.sin(sceneTime * 0.18) * 1.5 + 1.5);
        const tol = 0.16 + audio.energy * 0.18;

        ctx.save();
        ctx.strokeStyle = palette.css(palette.primary, 0.25);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(left, top, size, size);

        const step = size / grid;
        const warp = Math.sin(sceneTime * 0.4) * 0.35 + audio.beatPulse * 0.25;
        for (let iy = 0; iy < grid; iy++) {
          const y = (iy / (grid - 1)) * 2 - 1;
          for (let ix = 0; ix < grid; ix++) {
            const x = (ix / (grid - 1)) * 2 - 1;
            const v =
              Math.cos(n * Math.PI * x + warp) * Math.cos(m * Math.PI * y) -
              Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y - warp);
            const av = Math.abs(v);
            if (av < tol) {
              const strength = 1 - av / tol;
              ctx.fillStyle = strength > 0.65
                ? palette.accent
                : mixRgb(palette.primaryRgb, palette.secondaryRgb, strength, strength * 0.9);
              const r = Math.max(0.8, step * (0.18 + strength * 0.34) * (0.85 + audio.treble * 0.4));
              ctx.fillRect(left + ix * step - r * 0.5, top + iy * step - r * 0.5, r, r);
            }
          }
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'osc-string-harmonics',
      name: 'Plucked Acoustic Strings',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Vertical harp and upright bass strings vibrating with standing-wave harmonics proportional to each frequency band.',
      tags: ['strings', 'bass', 'harp', 'acoustic', 'minimal'],
      energyRange: [0.05, 0.85],
      bestFor: ['upright bass solo', 'guitar trio', 'ballads', 'acoustic jazz'],
      defaultParams: { palette: 'amber-vinyl', trail: 0.4, bloom: 0.55 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const count = 8 + Math.round(params.complexity * 16);
        const padX = width * 0.1;
        const spanW = width - padX * 2;

        ctx.save();
        for (let s = 0; s < count; s++) {
          const u = s / Math.max(1, count - 1);
          const x0 = padX + u * spanW;
          const sp = audio.spectrum[Math.floor(u * 96)] ?? 0;
          const harmonic = 1 + (s % 4);
          const vib = (sp * 38 + audio.beatPulse * 12) * params.scale * params.intensity;
          const color = mixRgb(palette.primaryRgb, palette.secondaryRgb, u, 0.4 + sp * 0.6);

          ctx.strokeStyle = sp > 0.55 ? palette.accent : color;
          ctx.lineWidth = 1.2 + sp * 2.8;
          ctx.shadowColor = s % 2 === 0 ? palette.primary : palette.secondary;
          ctx.shadowBlur = params.bloom * sp * 22;

          ctx.beginPath();
          const segs = 48;
          for (let i = 0; i <= segs; i++) {
            const v = i / segs;
            const env = Math.sin(v * Math.PI);
            const osc = Math.sin(v * Math.PI * harmonic) * Math.sin(sceneTime * (12 + s * 2.7) + s);
            const x = x0 + env * osc * vib;
            const y = v * height;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Resonant node bead
          if (sp > 0.3) {
            ctx.fillStyle = palette.accent;
            ctx.beginPath();
            ctx.arc(x0, height * 0.5, 2 + sp * 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      },
    }),
  },

  {
    meta: {
      id: 'osc-phase-attractor',
      name: 'Takens Phase Portrait',
      category: 'oscilloscope',
      engine: 'canvas2d',
      description: 'Time-delay embedded audio phase-space trajectory revealing the hidden geometric signature of each chord and timbre.',
      tags: ['phase-space', 'takens', 'attractor', 'oscilloscope', 'experimental'],
      energyRange: [0.08, 0.85],
      bestFor: ['experimental jazz', 'saxophone', 'synth solos', 'outros'],
      defaultParams: { palette: 'cosmic-violet', trail: 0.68, bloom: 0.6 },
    },
    create2D: () => ({
      render({ ctx, width, height, audio, params, palette, sceneTime }) {
        const cx = width * 0.5;
        const cy = height * 0.5;
        const radius = Math.min(width, height) * 0.38 * params.scale * (0.7 + audio.energy * 0.65);
        const wf = audio.waveform;
        const delay = 8 + Math.round(params.symmetry * 28);
        const folds = 1 + Math.round(params.complexity * 2);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sceneTime * params.rotation * 0.18);

        for (let f = 0; f < folds; f++) {
          const d = delay + f * 7;
          ctx.strokeStyle = mixRgb(palette.primaryRgb, palette.accentRgb, f / Math.max(1, folds), 0.78);
          ctx.lineWidth = 2.1 - f * 0.4;
          ctx.shadowColor = f === 0 ? palette.accent : palette.primary;
          ctx.shadowBlur = params.bloom * 18;
          ctx.beginPath();
          for (let i = 0; i < 256; i++) {
            const x = wf[i] * radius;
            const y = wf[(i + d) % 256] * radius;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
      },
    }),
  },
];
