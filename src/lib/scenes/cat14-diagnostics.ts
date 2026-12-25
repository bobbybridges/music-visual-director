import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb } from './helpers2d';

function drawBlueprintGrid(ctx: CanvasRenderingContext2D, w: number, h: number, strokeMinor: string, strokeMajor: string): void {
  const step = 32;
  ctx.save();
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += step) {
    ctx.strokeStyle = (x / step) % 4 === 0 ? strokeMajor : strokeMinor;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
  }
  for (let y = 0; y <= h; y += step) {
    ctx.strokeStyle = (y / step) % 4 === 0 ? strokeMajor : strokeMinor;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.restore();
}

export const CAT14_DIAGNOSTICS: SceneDefinition[] = [
  // 1. Trumpet Piston & Harmonic Cutaway
  {
    meta: {
      id: 'diag-trumpet-valves',
      name: 'Trumpet Valve & Bore Cutaway',
      category: 'diagnostics',
      engine: 'canvas2d',
      description: 'Technical blueprint cutaway of a jazz Bb trumpet showing 3 piston valves pumping in fingering combinations, airflow routing, standing waves, and bell radiation lobes.',
      tags: ['trumpet', 'diagnostic', 'blueprint', 'valves', 'brass', 'acoustics', 'jazz'],
      energyRange: [0.1, 1.0],
      bestFor: ['trumpet solo', 'horn section', 'technical showcase', 'hard bop'],
      interactionHint: 'Click to trigger a fresh valve fingering chord; move pointer to tilt harmonic pressure display.',
      defaultParams: { palette: 'cyber-cyan', trail: 0.12, bloom: 0.35 },
      customParams: [
        {
          type: 'select',
          key: 'harmonicMode',
          label: 'Flow Mode',
          default: 'standing-wave',
          options: [
            { value: 'standing-wave', label: 'Standing Wave' },
            { value: 'airflow-particles', label: 'Airflow Dots' },
            { value: 'pressure-heat', label: 'Pressure Map' },
          ],
        },
        { type: 'range', key: 'valveSpeed', label: 'Valve Speed', min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
        { type: 'range', key: 'bellRadiation', label: 'Bell Radiation', min: 0, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'toggle', key: 'blueprintGrid', label: 'Blueprint Grid', default: true },
        { type: 'toggle', key: 'telemetry', label: 'Hz Telemetry', default: true },
      ],
    },
    create2D: () => {
      const FINGERINGS = [
        [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
        [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
      ];
      let valvePos = [0, 0, 0];
      let manualIdx = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.46, color: '#22d3ee' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, dt, pointer, custom }) {
          const mode = String(custom.harmonicMode ?? 'standing-wave');
          const vSpd = Number(custom.valveSpeed ?? 1.0);
          const bellRad = Number(custom.bellRadiation ?? 1.0);
          const gridOn = custom.blueprintGrid !== false;
          const telemetryOn = custom.telemetry !== false;

          if (pointer.justClicked) manualIdx = (manualIdx + 1) % FINGERINGS.length;

          // Deep engineering blueprint canvas
          ctx.fillStyle = '#061529';
          ctx.fillRect(0, 0, width, height);
          if (gridOn) {
            drawBlueprintGrid(ctx, width, height, 'rgba(56,189,248,0.08)', 'rgba(56,189,248,0.18)');
          }

          const pitchIdx = (Math.floor(audio.dominantPitch * 8) + manualIdx) % FINGERINGS.length;
          const targetFing = FINGERINGS[pitchIdx];
          for (let i = 0; i < 3; i++) {
            valvePos[i] += (targetFing[i] - valvePos[i]) * Math.min(1, dt * 14 * vSpd);
          }

          const cx = width * 0.44;
          const cy = height * 0.48;
          const scale = Math.min(width / 920, height / 560) * 0.95;
          focal = { x: 0.46, y: 0.48, color: palette.accent };

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(scale, scale);

          // Main horizontal leadpipe -> bell bore outline
          const boreY = -12;
          const boreH = 24;
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 2.6;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';

          // Mouthpiece cup
          ctx.beginPath();
          ctx.moveTo(-340, boreY - 14);
          ctx.lineTo(-300, boreY);
          ctx.lineTo(-300, boreY + boreH);
          ctx.lineTo(-340, boreY + boreH + 14);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Leadpipe tube
          ctx.fillRect(-300, boreY, 450, boreH);
          ctx.strokeRect(-300, boreY, 450, boreH);

          // Lower tuning slide loop
          ctx.strokeStyle = palette.css(palette.accent, 0.72);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(-240, boreY + boreH + 28, 360, 42, 21);
          ctx.stroke();

          // Acoustic pressure / standing wave inside the main bore
          if (mode === 'pressure-heat') {
            for (let x = -290; x < 145; x += 12) {
              const p = 0.5 + 0.5 * Math.sin(x * 0.055 - sceneTime * 14) * (0.4 + audio.mid * 0.6);
              ctx.fillStyle = mixRgb([0.08, 0.45, 0.85], [0.98, 0.74, 0.14], p, 0.78);
              ctx.fillRect(x, boreY + 2, 11, boreH - 4);
            }
          } else if (mode === 'airflow-particles') {
            for (let i = 0; i < 28; i++) {
              const u = ((i / 28) + sceneTime * (0.35 + audio.energy * 0.5)) % 1;
              const px = -295 + u * 445;
              const py = boreY + 12 + Math.sin(u * 20 - sceneTime * 10 + i) * 7 * (0.4 + audio.mid);
              ctx.fillStyle = palette.accent;
              ctx.beginPath(); ctx.arc(px, py, 2.8, 0, Math.PI * 2); ctx.fill();
            }
          } else {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (let x = -295; x <= 150; x += 5) {
              const k = 0.04 + (pitchIdx * 0.008);
              const env = Math.sin(x * k) * (4 + audio.mid * 8 + audio.energy * 4);
              const y = boreY + 12 + env * Math.cos(sceneTime * 18);
              if (x === -295) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }

          // Flared Brass Bell section
          ctx.fillStyle = 'rgba(245, 185, 81, 0.14)';
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(150, boreY);
          ctx.bezierCurveTo(220, boreY, 270, boreY - 26, 305, boreY - 82);
          ctx.lineTo(305, boreY + boreH + 82);
          ctx.bezierCurveTo(270, boreY + boreH + 26, 220, boreY + boreH, 150, boreY + boreH);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // 3 Mechanical Piston Valve Casings & Cutaway Ports
          const valveLengths = [54, 34, 82]; // 1st, 2nd, 3rd valve tubing loop lengths
          for (let v = 0; v < 3; v++) {
            const vx = -110 + v * 72;
            const dep = valvePos[v]; // 0 = up (open), 1 = pressed (routed through loop)

            // Valve detour tubing loop below
            const loopH = valveLengths[v];
            ctx.strokeStyle = dep > 0.45 ? '#fde047' : 'rgba(148,163,184,0.35)';
            ctx.lineWidth = dep > 0.45 ? 4.2 : 2.2;
            ctx.beginPath();
            ctx.moveTo(vx - 10, boreY + boreH);
            ctx.lineTo(vx - 10, boreY + boreH + loopH);
            ctx.arc(vx, boreY + boreH + loopH, 10, Math.PI, 0, true);
            ctx.lineTo(vx + 10, boreY + boreH);
            ctx.stroke();

            // Fixed casing cylinder
            ctx.fillStyle = '#0f1f3a';
            ctx.strokeStyle = palette.primary;
            ctx.lineWidth = 2.2;
            ctx.fillRect(vx - 20, boreY - 38, 40, 100);
            ctx.strokeRect(vx - 20, boreY - 38, 40, 100);

            // Moving piston core + top stem + finger button
            const pyOff = dep * 22;
            ctx.fillStyle = dep > 0.45 ? 'rgba(253,224,71,0.32)' : 'rgba(56,189,248,0.22)';
            ctx.fillRect(vx - 14, boreY - 26 + pyOff, 28, 56);
            ctx.strokeStyle = dep > 0.45 ? '#fde047' : '#93c5fd';
            ctx.strokeRect(vx - 14, boreY - 26 + pyOff, 28, 56);

            // Finger button & stem
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(vx, boreY - 38);
            ctx.lineTo(vx, boreY - 76 + pyOff);
            ctx.stroke();
            ctx.fillStyle = dep > 0.45 ? '#fde047' : '#cbd5e1';
            ctx.fillRect(vx - 14, boreY - 82 + pyOff, 28, 8);

            // Valve label
            ctx.fillStyle = '#93c5fd';
            ctx.font = '600 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`V${v + 1}`, vx, boreY - 92);
          }

          // Polar acoustic radiation lobe blooming out of the bell
          if (bellRad > 0.05) {
            for (let ring = 1; ring <= 4; ring++) {
              const phase = (sceneTime * 1.4 + ring * 0.25) % 1;
              const rr = (20 + phase * 185) * bellRad * (0.75 + audio.mid * 0.55);
              ctx.strokeStyle = palette.css(palette.accent, (1 - phase) * 0.72);
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.arc(305, boreY + 12, rr, -Math.PI * 0.36, Math.PI * 0.36);
              ctx.stroke();
            }
          }
          ctx.restore();

          // Technical Telemetry Overlay Panel
          if (telemetryOn) {
            const freqHz = Math.round(233 + audio.dominantPitch * 698);
            const fingLabel = targetFing.map((b, i) => (b ? i + 1 : '·')).join('-');
            ctx.save();
            ctx.fillStyle = 'rgba(2, 12, 27, 0.78)';
            ctx.strokeStyle = palette.css(palette.primary, 0.55);
            ctx.lineWidth = 1.4;
            ctx.fillRect(width - 236, 78, 210, 124);
            ctx.strokeRect(width - 236, 78, 210, 124);

            ctx.fillStyle = palette.accent;
            ctx.font = '600 11px "JetBrains Mono", monospace';
            ctx.fillText('Bb TRUMPET · SCHEMATIC 01', width - 224, 98);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(`FINGERING : [ ${fingLabel} ]`, width - 224, 120);
            ctx.fillText(`EST PITCH : ${freqHz} Hz`, width - 224, 138);
            ctx.fillText(`BORE PRESS: ${(audio.energy * 100).toFixed(0)} kPa`, width - 224, 156);

            // Harmonic partial bars
            for (let p = 0; p < 8; p++) {
              const sp = audio.spectrum[p * 10] ?? 0.15;
              ctx.fillStyle = p === 0 ? '#fde047' : palette.primary;
              ctx.fillRect(width - 224 + p * 22, 192 - sp * 26, 16, Math.max(3, sp * 26));
            }
            ctx.restore();
          }
        },
      };
    },
  },

  // 2. Tenor Saxophone Keywork & Bore
  {
    meta: {
      id: 'diag-saxophone-bore',
      name: 'Saxophone Keywork & Bore',
      category: 'diagnostics',
      engine: 'canvas2d',
      description: 'Precision blueprint of a curved tenor saxophone displaying animated tone-hole key cups, magnified oscillating cane reed, standing pressure nodes, and overtone dial.',
      tags: ['saxophone', 'diagnostic', 'blueprint', 'reed', 'keywork', 'jazz', 'woodwind'],
      energyRange: [0.05, 0.95],
      bestFor: ['sax solo', 'ballads', 'bebop lines', 'modal jazz'],
      interactionHint: 'Move pointer vertically to adjust airflow intensity; click to trigger an overtone key ripple.',
      defaultParams: { palette: 'golden-brass', trail: 0.14, bloom: 0.35 },
      customParams: [
        { type: 'range', key: 'padCount', label: 'Key Pads', min: 6, max: 14, step: 1, default: 10 },
        { type: 'range', key: 'reedZoom', label: 'Reed Zoom', min: 0.4, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'airflowGlow', label: 'Bore Airflow', min: 0, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'toggle', key: 'blueprintGrid', label: 'Blueprint Grid', default: true },
        { type: 'toggle', key: 'overtoneDial', label: 'Overtone Dial', default: true },
      ],
    },
    create2D: () => {
      let ripple = -10;
      let focal: FocalPoint = { x: 0.48, y: 0.5, color: '#eab308' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, pointer, custom }) {
          const padCount = Math.max(6, Math.round(Number(custom.padCount ?? 10)));
          const reedZoom = Number(custom.reedZoom ?? 1.0);
          const flowGlow = Number(custom.airflowGlow ?? 1.0);
          const gridOn = custom.blueprintGrid !== false;
          const dialOn = custom.overtoneDial !== false;

          if (pointer.justClicked || audio.cues.phraseHit) ripple = sceneTime;

          ctx.fillStyle = '#0c0b07';
          ctx.fillRect(0, 0, width, height);
          if (gridOn) {
            drawBlueprintGrid(ctx, width, height, 'rgba(234,179,8,0.06)', 'rgba(234,179,8,0.16)');
          }

          const cx = width * 0.48;
          const cy = height * 0.52;
          const s = Math.min(width / 820, height / 580);
          focal = { x: 0.48, y: 0.5, color: palette.accent };

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(s, s);

          // Saxophone centerline spline (mouthpiece neck -> main tube -> U-bow -> bell)
          const pts: Array<[number, number, number]> = [
            [-210, -180, 10], [-145, -190, 12], [-95, -145, 16],
            [-65, -70, 22], [-40, 15, 28], [-15, 95, 34],
            [18, 155, 40], [85, 175, 46], [148, 130, 52],
            [168, 55, 62], [176, -35, 86],
          ];

          // Outer golden conical bore envelope
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let i = 0; i < pts.length; i++) {
            const [x, y, r] = pts[i];
            if (i === 0) ctx.moveTo(x - r * 0.5, y);
            else ctx.lineTo(x - r * 0.5, y);
          }
          for (let i = pts.length - 1; i >= 0; i--) {
            const [x, y, r] = pts[i];
            ctx.lineTo(x + r * 0.5, y);
          }
          ctx.closePath();
          ctx.fillStyle = `rgba(234, 179, 8, ${(0.08 + audio.energy * 0.14 * flowGlow).toFixed(3)})`;
          ctx.fill();
          ctx.stroke();

          // Glowing airflow pressure nodes traveling down bore
          for (let i = 0; i < 18; i++) {
            const u = ((i / 18) + sceneTime * 0.45) % 1;
            const fIdx = u * (pts.length - 1);
            const i0 = Math.floor(fIdx);
            const i1 = Math.min(pts.length - 1, i0 + 1);
            const f = fIdx - i0;
            const ax = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * f;
            const ay = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * f;
            const ar = pts[i0][2] + (pts[i1][2] - pts[i0][2]) * f;
            const sp = audio.spectrum[(i * 6) % 100] ?? 0.25;
            ctx.fillStyle = palette.css(palette.accent, clamp((0.25 + sp * 0.7) * flowGlow, 0.1, 0.95));
            ctx.beginPath();
            ctx.arc(ax, ay, Math.max(2, ar * (0.14 + sp * 0.2)), 0, Math.PI * 2);
            ctx.fill();
          }

          // Animated Key Cups / Tone Holes along main body
          for (let k = 0; k < padCount; k++) {
            const u = 0.2 + (k / Math.max(1, padCount - 1)) * 0.52;
            const fIdx = u * (pts.length - 1);
            const i0 = Math.floor(fIdx);
            const i1 = Math.min(pts.length - 1, i0 + 1);
            const f = fIdx - i0;
            const kx = pts[i0][0] + (pts[i1][0] - pts[i0][0]) * f;
            const ky = pts[i0][1] + (pts[i1][1] - pts[i0][1]) * f;
            const kr = 8 + k * 0.9;
            const sp = audio.spectrum[(k * 8) % 90] ?? 0.2;
            const age = sceneTime - ripple;
            const waveOpen = age >= 0 && Math.abs(u - age * 0.7) < 0.12 ? 1 : 0;
            const openAmt = clamp(sp * 1.15 + waveOpen, 0, 1);

            // Key pad lever arm
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(kx - 28, ky - openAmt * 14);
            ctx.lineTo(kx, ky - openAmt * 10);
            ctx.stroke();

            // Key cup circle (bright when open)
            ctx.fillStyle = openAmt > 0.45 ? palette.accent : '#1f1b10';
            ctx.strokeStyle = palette.primary;
            ctx.beginPath();
            ctx.arc(kx, ky - openAmt * 10, kr, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // Up-bell sound radiation waves
          for (let r = 1; r <= 3; r++) {
            const p = (sceneTime * 1.2 + r * 0.33) % 1;
            ctx.strokeStyle = palette.css(palette.accent, (1 - p) * 0.65);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(176, -42 - p * 95, 42 + p * 65, 14 + p * 18, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();

          // Magnified Cane Reed Oscillation Callout Box
          ctx.save();
          const bx = 26, by = 88, bw = 204, bh = 112;
          ctx.fillStyle = 'rgba(12,11,7,0.85)';
          ctx.strokeStyle = palette.css(palette.primary, 0.65);
          ctx.lineWidth = 1.4;
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = palette.accent;
          ctx.font = '600 10.5px "JetBrains Mono", monospace';
          ctx.fillText('REED VIBRATION (ZOOM)', bx + 12, by + 20);
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= 48; i++) {
            const u = i / 48;
            const wx = bx + 14 + u * (bw - 28);
            const wy = by + 66 + (audio.waveform[i * 4] ?? 0) * 28 * reedZoom;
            if (i === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
          ctx.restore();

          // Overtone Polar Dial
          if (dialOn) {
            const dx = width - 115, dy = 154, dr = 62;
            ctx.save();
            ctx.translate(dx, dy);
            ctx.strokeStyle = palette.css(palette.primary, 0.45);
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(0, 0, dr, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, dr * 0.55, 0, Math.PI * 2); ctx.stroke();
            for (let h = 0; h < 12; h++) {
              const a = (h / 12) * Math.PI * 2 - Math.PI * 0.5;
              const sp = audio.spectrum[h * 8] ?? 0.2;
              ctx.strokeStyle = h % 3 === 0 ? palette.accent : palette.primary;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(a) * dr * (0.25 + sp * 0.72), Math.sin(a) * dr * (0.25 + sp * 0.72));
              ctx.stroke();
            }
            ctx.fillStyle = palette.accent;
            ctx.font = '600 9.5px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('OVERTONES', 0, dr + 16);
            ctx.restore();
          }
        },
      };
    },
  },

  // 3. Grand Piano Hammer Action & Harp
  {
    meta: {
      id: 'diag-grand-piano-action',
      name: 'Grand Piano Action & Harp',
      category: 'diagnostics',
      engine: 'canvas2d',
      description: 'Split acoustic cutaway showing the cast-iron grand piano harp with vibrating transverse strings above an animated key, whippen, felt hammer, and damper mechanism.',
      tags: ['piano', 'diagnostic', 'blueprint', 'hammer', 'harp', 'strings', 'jazz'],
      energyRange: [0.05, 0.95],
      bestFor: ['piano solo', 'comping', 'ballads', 'cocktail jazz'],
      interactionHint: 'Click to strike the hero felt hammer and send a soundboard resonance ripple.',
      defaultParams: { palette: 'champagne-noir', trail: 0.14, bloom: 0.3 },
      customParams: [
        { type: 'range', key: 'stringCount', label: 'Harp Strings', min: 18, max: 48, step: 2, default: 32 },
        { type: 'range', key: 'damperPedal', label: 'Sustain Pedal', min: 0, max: 1, step: 0.05, default: 0.55 },
        { type: 'range', key: 'soundboardWaves', label: 'Resonance Ripples', min: 0, max: 1.5, step: 0.05, default: 0.9 },
        { type: 'toggle', key: 'hammerDetail', label: 'Hammer Action', default: true },
        { type: 'toggle', key: 'schematicLines', label: 'Schematic Grid', default: true },
      ],
    },
    create2D: () => {
      let hammerVel = 0;
      let hammerAngle = 0;
      let ripple = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.42, color: '#fff8ec' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, dt, pointer, custom }) {
          const strings = Math.max(18, Math.min(48, Math.round(Number(custom.stringCount ?? 32))));
          const sustain = Number(custom.damperPedal ?? 0.55);
          const waves = Number(custom.soundboardWaves ?? 0.9);
          const hammerOn = custom.hammerDetail !== false;
          const gridOn = custom.schematicLines !== false;

          if (pointer.justClicked || audio.cues.midHit) {
            hammerVel = 1.0;
            ripple = 1.0;
          }
          hammerAngle += (hammerVel - hammerAngle) * Math.min(1, dt * 16);
          hammerVel *= Math.max(0, 1 - dt * 5.2);
          ripple = Math.max(0, ripple - dt * (1.2 - sustain * 0.7));

          ctx.fillStyle = '#09090c';
          ctx.fillRect(0, 0, width, height);
          if (gridOn) {
            drawBlueprintGrid(ctx, width, height, 'rgba(214,195,165,0.06)', 'rgba(214,195,165,0.14)');
          }

          const splitY = hammerOn ? height * 0.62 : height * 0.88;
          focal = { x: 0.5, y: 0.36, color: palette.accent };

          // Upper Panel: Curved Cast-Iron Harp & Vibrating Strings
          const harpL = width * 0.08;
          const harpW = width * 0.84;
          const harpT = height * 0.08;
          const harpH = splitY - harpT - 18;

          ctx.save();
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(harpL, harpT + harpH);
          ctx.lineTo(harpL, harpT);
          ctx.bezierCurveTo(harpL + harpW * 0.42, harpT, harpL + harpW * 0.76, harpT + harpH * 0.14, harpL + harpW, harpT + harpH * 0.58);
          ctx.lineTo(harpL + harpW, harpT + harpH);
          ctx.closePath();
          ctx.fillStyle = 'rgba(214,195,165,0.07)';
          ctx.fill();
          ctx.stroke();

          // Soundboard resonance contour rings
          if (waves > 0.05) {
            ctx.save();
            ctx.clip();
            for (let r = 1; r <= 4; r++) {
              const rad = (40 + r * 72 + (1 - ripple) * 90) * waves;
              ctx.strokeStyle = palette.css(palette.accent, (0.14 + ripple * 0.25) / r);
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(harpL + harpW * 0.35, harpT + harpH * 0.65, rad, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Vibrating transverse harp strings
          for (let i = 0; i < strings; i++) {
            const u = i / (strings - 1);
            const sx = harpL + 18 + u * (harpW - 36);
            const topY = harpT + 14 + Math.pow(u, 1.8) * (harpH * 0.52);
            const botY = harpT + harpH - 8;
            const sp = audio.spectrum[Math.floor(u * 96)] ?? 0.1;
            const amp = sp * (12 + sustain * 10);
            ctx.strokeStyle = sp > 0.4 ? palette.accent : palette.css(palette.primary, 0.55);
            ctx.lineWidth = 1.0 + (1 - u) * 1.4;
            ctx.beginPath();
            ctx.moveTo(sx, topY);
            ctx.quadraticCurveTo(sx + Math.sin(sceneTime * (22 + i) + i) * amp, (topY + botY) * 0.5, sx, botY);
            ctx.stroke();
          }
          ctx.restore();

          // Lower Panel: Animated Mechanical Key / Whippen / Felt Hammer / Damper
          if (hammerOn) {
            ctx.save();
            const hy = splitY + 12;
            const hh = height - splitY - 26;
            const cx = width * 0.5;
            ctx.strokeStyle = palette.css(palette.primary, 0.4);
            ctx.strokeRect(harpL, hy, harpW, hh);

            // Overhead target string
            const strY = hy + hh * 0.22;
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(harpL + 30, strY);
            ctx.quadraticCurveTo(cx, strY - Math.sin(sceneTime * 45) * ripple * 16, harpL + harpW - 30, strY);
            ctx.stroke();

            // Pivoting Key lever
            const keyTilt = hammerAngle * 0.08;
            ctx.save();
            ctx.translate(cx, hy + hh * 0.78);
            ctx.rotate(keyTilt);
            ctx.fillStyle = '#e7e0d2';
            ctx.fillRect(-190, -8, 380, 16);
            ctx.restore();

            // Felt Hammer Shank & Head swinging up to strike string
            const pivotX = cx - 40;
            const pivotY = hy + hh * 0.56;
            const swing = -0.35 - hammerAngle * 0.48;
            ctx.save();
            ctx.translate(pivotX, pivotY);
            ctx.rotate(swing);
            ctx.strokeStyle = palette.primary;
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(145, 0); ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.ellipse(152, -8, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();

            // Damper felt lifting with sustain pedal or strike
            const damperLift = Math.max(sustain * 14, hammerAngle * 18);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(cx + 95, strY - 14 - damperLift, 38, 10);

            ctx.fillStyle = palette.accent;
            ctx.font = '600 10.5px "JetBrains Mono", monospace';
            ctx.fillText(`ACTION CUTAWAY · SUSTAIN ${(sustain * 100).toFixed(0)}%`, harpL + 16, hy + hh - 12);
            ctx.restore();
          }
        },
      };
    },
  },

  // 4. Upright Double Bass Acoustics
  {
    meta: {
      id: 'diag-upright-bass-bridge',
      name: 'Upright Bass Acoustics',
      category: 'diagnostics',
      engine: 'canvas2d',
      description: 'Symmetrical acoustic blueprint of an upright double bass with 4 wound strings, carved f-hole Chladni resonance contours, rocking maple bridge gauge, and sub-bass oscilloscope.',
      tags: ['bass', 'upright', 'diagnostic', 'blueprint', 'f-hole', 'chladni', 'jazz'],
      energyRange: [0.05, 0.9],
      bestFor: ['upright bass solo', 'walking bass', 'rubato intro', 'duo'],
      interactionHint: 'Click to pluck all 4 wound strings; move pointer horizontally to choose pluck position.',
      defaultParams: { palette: 'amber-vinyl', trail: 0.14, bloom: 0.32 },
      customParams: [
        { type: 'range', key: 'chladniPlate', label: 'Chladni Glow', min: 0, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'pluckDecay', label: 'String Decay', min: 0.3, max: 1.5, step: 0.05, default: 0.9 },
        { type: 'toggle', key: 'harmonicOverlay', label: 'Harmonic Envelope', default: true },
        { type: 'toggle', key: 'bridgeGauge', label: 'Bridge Gauge', default: true },
        { type: 'toggle', key: 'blueprintGrid', label: 'Blueprint Grid', default: true },
      ],
    },
    create2D: () => {
      const notes = ['E1', 'A1', 'D2', 'G2'];
      let pluckEnv = [0.2, 0.2, 0.2, 0.2];
      let focal: FocalPoint = { x: 0.5, y: 0.52, color: '#fcd34d' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, dt, pointer, custom }) {
          const chladni = Number(custom.chladniPlate ?? 1.0);
          const decay = Number(custom.pluckDecay ?? 0.9);
          const harmOn = custom.harmonicOverlay !== false;
          const gaugeOn = custom.bridgeGauge !== false;
          const gridOn = custom.blueprintGrid !== false;

          if (pointer.justClicked || audio.cues.bassHit) {
            const idx = pointer.justClicked ? Math.floor(pointer.x * 4) % 4 : (audio.cues.beatCount % 4);
            pluckEnv[idx] = 1.0;
          }
          for (let i = 0; i < 4; i++) {
            pluckEnv[i] = Math.max(audio.bass * 0.45, pluckEnv[i] - dt * (1.8 / decay));
          }

          ctx.fillStyle = '#0c0906';
          ctx.fillRect(0, 0, width, height);
          if (gridOn) {
            drawBlueprintGrid(ctx, width, height, 'rgba(217,119,6,0.06)', 'rgba(217,119,6,0.16)');
          }

          const cx = width * 0.5;
          const cy = height * 0.52;
          const s = Math.min(width / 620, height / 620) * 1.08;
          focal = { x: 0.5, y: 0.52, color: palette.accent };

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(s, s);

          // Upright Bass Hourglass Bout Silhouette
          ctx.fillStyle = 'rgba(180,83,9,0.16)';
          ctx.strokeStyle = palette.primary;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(0, -230);
          ctx.bezierCurveTo(105, -230, 128, -120, 76, -55);
          ctx.bezierCurveTo(155, -20, 178, 175, 0, 210);
          ctx.bezierCurveTo(-178, 175, -155, -20, -76, -55);
          ctx.bezierCurveTo(-128, -120, -105, -230, 0, -230);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Chladni top-plate resonance contour rings
          if (chladni > 0.05) {
            ctx.save();
            ctx.clip();
            for (let r = 1; r <= 5; r++) {
              const rad = (r * 38 + Math.sin(sceneTime * 3 + r) * 8) * (0.75 + audio.sub * 0.45);
              ctx.strokeStyle = palette.css(palette.accent, clamp((0.36 - r * 0.05) * chladni * (0.5 + audio.bass), 0.05, 0.8));
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.ellipse(0, 62, rad * 1.15, rad * 0.85, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Iconic carved f-holes
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 3;
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(side * 66, -24);
            ctx.bezierCurveTo(side * 98, 12, side * 56, 78, side * 88, 114);
            ctx.stroke();
          }

          // Maple Bridge & rocking gauge
          const rock = Math.sin(sceneTime * 12) * audio.sub * 0.08;
          ctx.save();
          ctx.translate(0, 58);
          ctx.rotate(rock);
          ctx.fillStyle = '#e7c28e';
          ctx.fillRect(-44, -6, 88, 12);
          ctx.restore();

          // 4 Wound Strings (E, A, D, G)
          for (let i = 0; i < 4; i++) {
            const x = -27 + i * 18;
            const env = pluckEnv[i];
            const freq = 18 + i * 7;
            ctx.strokeStyle = env > 0.5 ? '#fef08a' : palette.accent;
            ctx.lineWidth = 3.2 - i * 0.55;
            ctx.beginPath();
            ctx.moveTo(x, -265);
            for (let y = -265; y <= 145; y += 10) {
              const norm = (y + 265) / 410;
              const shape = Math.sin(norm * Math.PI);
              const dx = Math.sin(sceneTime * freq) * shape * env * 14;
              ctx.lineTo(x + dx, y);
            }
            ctx.stroke();

            if (harmOn && env > 0.25) {
              ctx.strokeStyle = palette.css(palette.primary, 0.35 * env);
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(x - env * 12, 58); ctx.lineTo(x - env * 12, -265);
              ctx.moveTo(x + env * 12, 58); ctx.lineTo(x + env * 12, -265);
              ctx.stroke();
            }
          }
          ctx.restore();

          // Bridge Tilt Gauge & String Labels
          if (gaugeOn) {
            ctx.save();
            ctx.fillStyle = 'rgba(12,9,6,0.82)';
            ctx.strokeStyle = palette.css(palette.primary, 0.55);
            ctx.fillRect(24, 86, 178, 108);
            ctx.strokeRect(24, 86, 178, 108);
            ctx.fillStyle = palette.accent;
            ctx.font = '600 10.5px "JetBrains Mono", monospace';
            ctx.fillText('DOUBLE BASS TELEMETRY', 34, 106);
            notes.forEach((n, idx) => {
              ctx.fillStyle = pluckEnv[idx] > 0.5 ? '#fef08a' : '#cbd5e1';
              ctx.fillText(`${n}`, 34 + idx * 38, 134);
              ctx.fillStyle = palette.primary;
              ctx.fillRect(34 + idx * 38, 174 - pluckEnv[idx] * 30, 22, Math.max(3, pluckEnv[idx] * 30));
            });
            ctx.restore();
          }
        },
      };
    },
  },

  // 5. Jazz Drum Kit Overhead Telemetry
  {
    meta: {
      id: 'diag-drum-kit-telemetry',
      name: 'Drum Kit Overhead Telemetry',
      category: 'diagnostics',
      engine: 'canvas2d',
      description: 'Overhead acoustic blueprint of a 4-piece jazz trap kit displaying Bessel drumhead vibration rings, bronze cymbal shimmers, stick impact vectors, and 4-beat metronome ring.',
      tags: ['drums', 'diagnostic', 'blueprint', 'cymbals', 'percussion', 'jazz', 'telemetry'],
      energyRange: [0.1, 1.0],
      bestFor: ['drum solo', 'trading fours', 'swing ride', 'odd meter'],
      interactionHint: 'Click directly on any drum or cymbal to trigger a live impact ripple.',
      defaultParams: { palette: 'midnight-jazz', trail: 0.16, bloom: 0.42 },
      customParams: [
        { type: 'range', key: 'cymbalShimmer', label: 'Cymbal Shimmer', min: 0.3, max: 1.8, step: 0.05, default: 1.0 },
        { type: 'range', key: 'membraneModes', label: 'Nodal Rings', min: 1, max: 5, step: 1, default: 3 },
        { type: 'toggle', key: 'metronomeRing', label: 'Metronome Ring', default: true },
        { type: 'toggle', key: 'stickVectors', label: 'Stick Vectors', default: true },
        { type: 'toggle', key: 'blueprintGrid', label: 'Blueprint Grid', default: true },
      ],
    },
    create2D: () => {
      const hits = { kick: 0, snare: 0, rack: 0, floor: 0, hat: 0, ride: 0, crash: 0 };
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fef3c7' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, palette, sceneTime, dt, pointer, custom }) {
          const shimmer = Number(custom.cymbalShimmer ?? 1.0);
          const modes = Math.max(1, Math.round(Number(custom.membraneModes ?? 3)));
          const metroOn = custom.metronomeRing !== false;
          const stickOn = custom.stickVectors !== false;
          const gridOn = custom.blueprintGrid !== false;

          if (audio.cues.bassHit) hits.kick = 1;
          if (audio.cues.midHit) hits.snare = 1;
          if (audio.cues.trebleHit) hits.ride = 1;
          if (audio.cues.phraseHit) { hits.crash = 1; hits.floor = 0.85; }
          if (audio.lowMid > 0.55) hits.rack = Math.max(hits.rack, audio.lowMid);
          if (audio.highMid > 0.55) hits.hat = Math.max(hits.hat, audio.highMid);

          // Click hits nearest piece
          const cx = width * 0.5;
          const cy = height * 0.52;
          const s = Math.min(width, height) / 560;
          const pieces = [
            { k: 'kick', x: 0, y: -18, r: 86, type: 'drum', lbl: 'KICK' },
            { k: 'snare', x: -115, y: 72, r: 58, type: 'drum', lbl: 'SNARE' },
            { k: 'rack', x: -68, y: -88, r: 46, type: 'drum', lbl: 'RACK' },
            { k: 'floor', x: 122, y: 66, r: 64, type: 'drum', lbl: 'FLOOR' },
            { k: 'hat', x: -195, y: 12, r: 50, type: 'cymbal', lbl: 'HI-HAT' },
            { k: 'crash', x: -165, y: -112, r: 68, type: 'cymbal', lbl: 'CRASH' },
            { k: 'ride', x: 162, y: -74, r: 82, type: 'cymbal', lbl: 'RIDE' },
          ] as const;

          if (pointer.justClicked) {
            const lx = (pointer.x * width - cx) / s;
            const ly = (pointer.y * height - cy) / s;
            let best: (typeof pieces)[number] = pieces[0];
            let bestD = Infinity;
            for (const p of pieces) {
              const d = Math.hypot(lx - p.x, ly - p.y);
              if (d < bestD) { bestD = d; best = p; }
            }
            hits[best.k] = 1.0;
          }

          (Object.keys(hits) as Array<keyof typeof hits>).forEach((k) => {
            hits[k] = Math.max(0, hits[k] - dt * 2.1);
          });

          ctx.fillStyle = '#070a14';
          ctx.fillRect(0, 0, width, height);
          if (gridOn) {
            drawBlueprintGrid(ctx, width, height, 'rgba(59,130,246,0.07)', 'rgba(59,130,246,0.16)');
          }

          focal = { x: 0.5, y: 0.52, color: palette.accent };

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(s, s);

          // 4-Beat Radial Metronome Compass Ring
          if (metroOn) {
            const mr = 248;
            ctx.strokeStyle = palette.css(palette.primary, 0.25);
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(0, 0, mr, 0, Math.PI * 2); ctx.stroke();
            for (let b = 0; b < 4; b++) {
              const a = (b / 4) * Math.PI * 2 - Math.PI * 0.5;
              const active = audio.cues.barBeat === b;
              ctx.fillStyle = active ? palette.accent : palette.css(palette.primary, 0.4);
              ctx.beginPath();
              ctx.arc(Math.cos(a) * mr, Math.sin(a) * mr, active ? 10 : 5, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Render Drums & Cymbals
          for (const p of pieces) {
            const e = hits[p.k];
            ctx.save();
            ctx.translate(p.x, p.y);
            if (p.type === 'drum') {
              ctx.fillStyle = mixRgb(palette.bgRgb, palette.primaryRgb, 0.14 + e * 0.42, 0.94);
              ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = e > 0.35 ? palette.accent : palette.primary;
              ctx.lineWidth = 2.4 + e * 2;
              ctx.stroke();

              // Bessel nodal membrane rings
              for (let m = 1; m <= modes; m++) {
                const rr = p.r * (m / (modes + 1)) * (1 + Math.sin(sceneTime * 18 + m) * e * 0.08);
                ctx.strokeStyle = palette.css(palette.accent, 0.22 + e * 0.58);
                ctx.lineWidth = 1.2;
                ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
              }
            } else {
              // Bronze cymbal with concentric lathing + treble shimmer rays
              ctx.fillStyle = `rgba(234,179,8,${(0.1 + e * 0.28 * shimmer).toFixed(3)})`;
              ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = e > 0.35 ? '#fef08a' : '#d97706';
              ctx.lineWidth = 2.0;
              ctx.stroke();

              for (let g = 1; g <= 4; g++) {
                ctx.strokeStyle = `rgba(253,224,71,${(0.14 + e * 0.32).toFixed(3)})`;
                ctx.lineWidth = 0.9;
                ctx.beginPath(); ctx.arc(0, 0, p.r * (g / 4.5), 0, Math.PI * 2); ctx.stroke();
              }
              // Shimmer vibration wedge on strike
              if (e > 0.1) {
                const a0 = sceneTime * 8;
                ctx.strokeStyle = '#fffbeb';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(0, 0, p.r * 0.85, a0, a0 + e * Math.PI * 1.1); ctx.stroke();
              }
            }

            // Piece label
            ctx.fillStyle = palette.accent;
            ctx.font = '600 10px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(p.lbl, 0, 4);
            ctx.restore();
          }

          // Animated stick-impact transient vectors from snare/ride
          if (stickOn && (hits.snare > 0.35 || hits.ride > 0.35)) {
            ctx.strokeStyle = palette.css('#fef08a', 0.72);
            ctx.lineWidth = 2;
            if (hits.snare > 0.35) {
              ctx.beginPath(); ctx.moveTo(-40, 150); ctx.lineTo(-115, 72); ctx.stroke();
            }
            if (hits.ride > 0.35) {
              ctx.beginPath(); ctx.moveTo(60, 140); ctx.lineTo(162, -74); ctx.stroke();
            }
          }

          ctx.restore();
        },
      };
    },
  },
];
