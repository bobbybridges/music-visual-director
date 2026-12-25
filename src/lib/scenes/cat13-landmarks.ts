import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb, mulberry32 } from './helpers2d';
import { drawDecoBorder, drawPinstripeRule, drawStarburstMedallion, drawSunburstFan } from './artDecoKit';

function drawStar5(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, rot = -Math.PI / 2): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export const CAT13_LANDMARKS: SceneDefinition[] = [
  // 1. Shibuya Scramble & Traffic Flow
  {
    meta: {
      id: 'landmark-shibuya-crossing',
      name: 'Shibuya Scramble & Traffic',
      category: 'landmarks',
      engine: 'canvas2d',
      description: 'Aerial Tokyo scramble intersection alternating between neon avenue traffic streams and diagonal pedestrian umbrella waves on musical phrases.',
      tags: ['shibuya', 'tokyo', 'traffic', 'intersection', 'pedestrians', 'aerial', 'neon'],
      energyRange: [0.1, 0.95],
      bestFor: ['uptempo fusion', 'city jazz', 'neon groove', 'phrase breaks'],
      interactionHint: 'Click to toggle the crossing signal phase; move pointer to sweep the neon corner billboard sheen.',
      defaultParams: { palette: 'neon-tokyo', trail: 0.16, bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'trafficDensity', label: 'Traffic Density', min: 0.3, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'pedestrianWave', label: 'Pedestrian Wave', min: 0.3, max: 1.5, step: 0.05, default: 1.0 },
        {
          type: 'select',
          key: 'signalMode',
          label: 'Signal Phase',
          default: 'auto-phrase',
          options: [
            { value: 'auto-phrase', label: 'Auto Phrase' },
            { value: 'traffic', label: 'Traffic' },
            { value: 'scramble', label: 'Scramble' },
          ],
        },
        { type: 'range', key: 'neonSignage', label: 'Neon Billboards', min: 0, max: 1, step: 0.05, default: 0.8 },
        { type: 'toggle', key: 'rainGloss', label: 'Rain Gloss', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(2026);
      const peds = Array.from({ length: 90 }, (_, i) => ({
        lane: i % 5,
        t: rand(),
        offset: (rand() - 0.5) * 0.85,
        speed: 0.11 + rand() * 0.09,
        colorIdx: i % 4,
      }));
      const cars = Array.from({ length: 40 }, (_, i) => ({
        dir: i % 4, // 0:N->S, 1:S->N, 2:W->E, 3:E->W
        lane: i % 2,
        t: rand(),
        speed: 0.18 + rand() * 0.12,
        taxi: i % 5 === 0,
      }));
      let manualFlip = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fef08a' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const tDens = Number(custom.trafficDensity ?? 1.0);
          const pDens = Number(custom.pedestrianWave ?? 1.0);
          const signalMode = String(custom.signalMode ?? 'auto-phrase');
          const neonAmt = Number(custom.neonSignage ?? 0.8);
          const rainGloss = custom.rainGloss !== false;

          if (pointer.justClicked) manualFlip++;
          const isScramble = signalMode === 'scramble'
            ? true
            : signalMode === 'traffic'
              ? false
              : ((audio.cues.phraseCount + manualFlip) % 2 === 1);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const roadW = Math.min(width, height) * 0.24;
          const halfR = roadW * 0.5;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          // Asphalt plaza base
          ctx.fillStyle = mixRgb(palette.bgRgb, [0.06, 0.07, 0.11], 0.65, 1);
          ctx.fillRect(0, 0, width, height);

          // Main orthogonal road corridors
          ctx.fillStyle = '#0d1018';
          ctx.fillRect(cx - halfR, 0, roadW, height);
          ctx.fillRect(0, cy - halfR, width, roadW);

          // Rain-slicked billboard reflections on wet asphalt
          if (rainGloss) {
            const refl = ctx.createRadialGradient(cx, cy, roadW * 0.1, cx, cy, Math.max(width, height) * 0.42);
            refl.addColorStop(0, palette.css(isScramble ? palette.secondary : palette.primary, 0.22 + audio.energy * 0.16));
            refl.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = refl;
            ctx.fillRect(0, 0, width, height);
          }

          // Corner building blocks with glowing curved Shibuya LED billboards
          const corners = [
            { x: 0, y: 0, w: cx - halfR - 14, h: cy - halfR - 14, bx: 1, by: 1 },
            { x: cx + halfR + 14, y: 0, w: width - (cx + halfR + 14), h: cy - halfR - 14, bx: 0, by: 1 },
            { x: 0, y: cy + halfR + 14, w: cx - halfR - 14, h: height - (cy + halfR + 14), bx: 1, by: 0 },
            { x: cx + halfR + 14, y: cy + halfR + 14, w: width - (cx + halfR + 14), h: height - (cy + halfR + 14), bx: 0, by: 0 },
          ];
          corners.forEach((cn, idx) => {
            if (cn.w <= 4 || cn.h <= 4) return;
            ctx.fillStyle = mixRgb(palette.bgRgb, palette.secondaryRgb, 0.12 + idx * 0.03, 1);
            ctx.fillRect(cn.x, cn.y, cn.w, cn.h);
            ctx.strokeStyle = palette.css(idx % 2 === 0 ? palette.primary : palette.secondary, 0.55 + neonAmt * 0.4);
            ctx.lineWidth = 2.5;
            ctx.strokeRect(cn.x + 2, cn.y + 2, cn.w - 4, cn.h - 4);

            // Animated rooftop spectrum billboard bars facing intersection
            if (neonAmt > 0.05) {
              const barCount = 8;
              const bw = Math.min(cn.w * 0.65, 160);
              const bh = 22;
              const gx = cn.bx ? cn.x + cn.w - bw - 12 : cn.x + 12;
              const gy = cn.by ? cn.y + cn.h - bh - 12 : cn.y + 12;
              for (let b = 0; b < barCount; b++) {
                const sp = audio.spectrum[(b * 9 + idx * 17) % 100] ?? 0.3;
                const col = b % 2 === 0 ? palette.primary : palette.accent;
                ctx.fillStyle = palette.css(col, (0.35 + sp * 0.65) * neonAmt);
                ctx.fillRect(gx + b * (bw / barCount), gy + (1 - sp) * bh * 0.5, (bw / barCount) - 3, Math.max(4, sp * bh));
              }
            }
          });

          // 5 Iconic zebra crosswalks (4 cardinal + 1 diagonal Shibuya scramble X)
          const drawZebra = (x1: number, y1: number, x2: number, y2: number, cw: number, lit: number) => {
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy) || 1;
            const angle = Math.atan2(dy, dx);
            const stripes = Math.max(6, Math.floor(len / 18));
            ctx.save();
            ctx.translate(x1, y1);
            ctx.rotate(angle);
            ctx.fillStyle = palette.css(isScramble ? palette.accent : '#e2e8f0', 0.42 + lit * 0.45);
            for (let i = 0; i < stripes; i++) {
              ctx.fillRect(i * (len / stripes) + 3, -cw * 0.5, (len / stripes) * 0.54, cw);
            }
            ctx.restore();
          };
          const pulse = isScramble ? audio.cues.bassPulse * 0.6 + 0.25 : 0.08;
          drawZebra(cx - halfR + 6, cy - halfR - 22, cx + halfR - 6, cy - halfR - 22, 22, pulse);
          drawZebra(cx - halfR + 6, cy + halfR + 22, cx + halfR - 6, cy + halfR + 22, 22, pulse);
          drawZebra(cx - halfR - 22, cy - halfR + 6, cx - halfR - 22, cy + halfR - 6, 22, pulse);
          drawZebra(cx + halfR + 22, cy - halfR + 6, cx + halfR + 22, cy + halfR - 6, 22, pulse);
          drawZebra(cx - halfR, cy - halfR, cx + halfR, cy + halfR, 20, pulse * 1.1);
          drawZebra(cx - halfR, cy + halfR, cx + halfR, cy - halfR, 20, pulse * 1.1);

          // Traffic flow phase (vehicles stop at lines when scramble active)
          const carCount = Math.min(cars.length, Math.round(24 * tDens));
          for (let i = 0; i < carCount; i++) {
            const c = cars[i];
            const distToCenter = Math.abs(c.t - 0.5);
            const holdAtLine = isScramble && distToCenter > 0.14 && distToCenter < 0.22;
            if (!holdAtLine) {
              c.t = (c.t + c.speed * dt * (isScramble ? 0.45 : 1.0) * (0.7 + params.speed * 0.5)) % 1;
            }
            const laneOff = (c.lane === 0 ? 0.28 : 0.66) * halfR;
            let x = cx, y = cy, ang = 0;
            if (c.dir === 0) { x = cx - laneOff; y = c.t * height; ang = Math.PI * 0.5; }
            else if (c.dir === 1) { x = cx + laneOff; y = (1 - c.t) * height; ang = -Math.PI * 0.5; }
            else if (c.dir === 2) { x = c.t * width; y = cy + laneOff; ang = 0; }
            else { x = (1 - c.t) * width; y = cy - laneOff; ang = Math.PI; }

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(ang);
            // Headlight beam
            const hGrad = ctx.createLinearGradient(12, 0, 56, 0);
            hGrad.addColorStop(0, palette.css(palette.accent, 0.55));
            hGrad.addColorStop(1, palette.css(palette.accent, 0));
            ctx.fillStyle = hGrad;
            ctx.beginPath();
            ctx.moveTo(10, -5); ctx.lineTo(56, -15); ctx.lineTo(56, 15); ctx.lineTo(10, 5);
            ctx.closePath();
            ctx.fill();
            // Car body
            ctx.fillStyle = c.taxi ? '#facc15' : i % 2 === 0 ? palette.primary : '#e2e8f0';
            ctx.beginPath();
            ctx.roundRect(-14, -7, 28, 14, 4);
            ctx.fill();
            // Taillight glow on bass hits
            ctx.fillStyle = holdAtLine || audio.cues.bassHit ? '#ff2a5f' : '#991b1b';
            ctx.fillRect(-15, -6, 3, 4);
            ctx.fillRect(-15, 2, 3, 4);
            ctx.restore();
          }

          // Pedestrian scramble umbrellas weaving along all 5 crosswalk paths
          const pedCount = Math.min(peds.length, Math.round(58 * pDens));
          const pedAlpha = isScramble ? 0.96 : 0.25;
          for (let i = 0; i < pedCount; i++) {
            const p = peds[i];
            if (isScramble) {
              p.t = (p.t + p.speed * dt * (0.8 + audio.energy * 0.8) * params.speed) % 1;
            }
            const u = p.t * 2 - 1;
            const spread = p.offset * 16;
            let px = cx, py = cy;
            if (p.lane === 0) { px = cx + u * halfR; py = cy - halfR - 22 + spread; }
            else if (p.lane === 1) { px = cx - u * halfR; py = cy + halfR + 22 + spread; }
            else if (p.lane === 2) { px = cx - halfR - 22 + spread; py = cy + u * halfR; }
            else if (p.lane === 3) { px = cx + u * halfR + spread * 0.5; py = cy + u * halfR - spread * 0.5; }
            else { px = cx + u * halfR - spread * 0.5; py = cy - u * halfR - spread * 0.5; }

            const col = p.colorIdx === 0 ? palette.accent : p.colorIdx === 1 ? palette.primary : p.colorIdx === 2 ? palette.secondary : '#f8fafc';
            const r = 4.2 + audio.cues.treblePulse * 1.4;
            ctx.fillStyle = palette.css(col, pedAlpha);
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Central signal state indicator ring
          const sigCol = isScramble ? '#2dd4bf' : '#f43f5e';
          ctx.strokeStyle = palette.css(sigCol, 0.55 + audio.beatPulse * 0.4);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 18 + audio.beatPulse * 12, 0, Math.PI * 2);
          ctx.stroke();

          // Subtle sweep light from pointer
          ctx.fillStyle = palette.css(palette.accent, 0.08);
          ctx.beginPath();
          ctx.arc(pointer.x * width, pointer.y * height, 90, 0, Math.PI * 2);
          ctx.fill();
          void sceneTime;
        },
      };
    },
  },

  // 2. Étoile 12-Avenue Roundabout (Arc de Triomphe)
  {
    meta: {
      id: 'landmark-arc-de-triomphe',
      name: 'Étoile 12-Avenue Roundabout',
      category: 'landmarks',
      engine: 'canvas2d',
      description: 'Top-down Parisian Place Charles de Gaulle roundabout with 12 radiating avenues, swirling multi-lane headlight ribbons, and the glowing Arc de Triomphe.',
      tags: ['paris', 'roundabout', 'traffic', 'arc-de-triomphe', 'radial', 'aerial'],
      energyRange: [0.1, 0.95],
      bestFor: ['gypsy jazz', 'waltz', 'walking bass', 'mesmerizing loops'],
      interactionHint: 'Move pointer to steer roundabout glow; click to pulse the eternal flame outward down all avenues.',
      defaultParams: { palette: 'amber-vinyl', trail: 0.25, bloom: 0.48 },
      customParams: [
        { type: 'range', key: 'avenues', label: 'Radial Avenues', min: 6, max: 16, step: 2, default: 12 },
        { type: 'range', key: 'carCount', label: 'Car Count', min: 24, max: 100, step: 4, default: 64 },
        { type: 'range', key: 'ringLanes', label: 'Ring Lanes', min: 3, max: 7, step: 1, default: 5 },
        { type: 'range', key: 'headlightTrails', label: 'Light Trails', min: 0, max: 1, step: 0.05, default: 0.72 },
        { type: 'toggle', key: 'archGlow', label: 'Eternal Flame', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1806);
      const cars = Array.from({ length: 100 }, (_, i) => ({
        lane: i % 7,
        angle: rand() * Math.PI * 2,
        speed: 0.22 + rand() * 0.26,
        isRadial: i % 4 === 0,
        aveIdx: i % 16,
        rFrac: rand(),
      }));
      let flamePulse = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fcd34d' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const aveCount = Math.max(6, Math.round(Number(custom.avenues ?? 12)));
          const carCount = Math.max(24, Math.min(100, Math.round(Number(custom.carCount ?? 64))));
          const ringLanes = Math.max(3, Math.round(Number(custom.ringLanes ?? 5)));
          const trailAmt = Number(custom.headlightTrails ?? 0.72);
          const archGlow = custom.archGlow !== false;

          if (pointer.justClicked || audio.cues.phraseHit) flamePulse = 1.0;
          flamePulse = Math.max(0, flamePulse - dt * 1.2);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const maxR = Math.hypot(width, height) * 0.56;
          const innerR = Math.min(width, height) * 0.13 * params.scale;
          const outerRingR = Math.min(width, height) * 0.31 * params.scale;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          // Radial Haussmann avenues
          for (let i = 0; i < aveCount; i++) {
            const a = (i / aveCount) * Math.PI * 2;
            const aveW = Math.max(22, Math.min(width, height) * 0.055);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(a);
            ctx.fillStyle = '#0d1018';
            ctx.fillRect(innerR, -aveW * 0.5, maxR, aveW);
            // Center dashed divider
            ctx.strokeStyle = palette.css(palette.accent, 0.35);
            ctx.lineWidth = 1.2;
            ctx.setLineDash([10, 12]);
            ctx.beginPath();
            ctx.moveTo(outerRingR, 0);
            ctx.lineTo(maxR, 0);
            ctx.stroke();
            ctx.setLineDash([]);
            // Curbstone tree-lined edges
            ctx.strokeStyle = palette.css(palette.primary, 0.42);
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(outerRingR, -aveW * 0.5); ctx.lineTo(maxR, -aveW * 0.5);
            ctx.moveTo(outerRingR, aveW * 0.5); ctx.lineTo(maxR, aveW * 0.5);
            ctx.stroke();
            ctx.restore();
          }

          // Concentric cobblestone roundabout ring
          ctx.fillStyle = '#11131c';
          ctx.beginPath();
          ctx.arc(cx, cy, outerRingR, 0, Math.PI * 2);
          ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
          ctx.fill();

          // Concentric lane markings
          for (let l = 0; l <= ringLanes; l++) {
            const rr = innerR + (l / ringLanes) * (outerRingR - innerR);
            ctx.strokeStyle = palette.css(l === 0 || l === ringLanes ? palette.accent : palette.primary, l === 0 || l === ringLanes ? 0.65 : 0.25);
            ctx.lineWidth = l === 0 || l === ringLanes ? 2.0 : 1.0;
            ctx.beginPath();
            ctx.arc(cx, cy, rr, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Swirling roundabout & radial avenue traffic ribbons
          const dir = audio.cues.orientationSign;
          for (let i = 0; i < carCount; i++) {
            const c = cars[i];
            const spd = c.speed * (0.65 + audio.energy * 0.75) * params.speed;
            if (!c.isRadial) {
              c.angle += spd * dt * dir * (1.2 - (c.lane % ringLanes) * 0.1);
              const rr = innerR + (((c.lane % ringLanes) + 0.5) / ringLanes) * (outerRingR - innerR);
              const tailSpan = 0.08 + trailAmt * 0.22;

              // Glowing warm headlight & ruby taillight arc ribbon
              ctx.strokeStyle = palette.css(i % 3 === 0 ? '#ff4d6d' : palette.accent, 0.55 + audio.cues.bassPulse * 0.35);
              ctx.lineWidth = 3.2;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(cx, cy, rr, c.angle - tailSpan * dir, c.angle, dir < 0);
              ctx.stroke();

              // Crisp bright headlight pip
              const hx = cx + Math.cos(c.angle) * rr;
              const hy = cy + Math.sin(c.angle) * rr;
              ctx.fillStyle = '#fffbeb';
              ctx.beginPath();
              ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
              ctx.fill();
            } else {
              c.rFrac = (c.rFrac + spd * 0.35 * dt) % 1;
              const a = ((c.aveIdx % aveCount) / aveCount) * Math.PI * 2;
              const outbound = i % 2 === 0;
              const dist = outerRingR + (outbound ? c.rFrac : 1 - c.rFrac) * (maxR - outerRingR);
              const laneOff = outbound ? 11 : -11;
              const x = cx + Math.cos(a) * dist - Math.sin(a) * laneOff;
              const y = cy + Math.sin(a) * dist + Math.cos(a) * laneOff;
              const col = outbound ? '#ff4d6d' : palette.accent;
              ctx.fillStyle = palette.css(col, 0.85);
              ctx.beginPath();
              ctx.arc(x, y, 2.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Central stone island & top-down Arc de Triomphe
          ctx.fillStyle = mixRgb(palette.bgRgb, palette.secondaryRgb, 0.22, 1);
          ctx.beginPath();
          ctx.arc(cx, cy, innerR * 0.92, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-Math.PI * 0.12 + (pointer.x - 0.5) * 0.12);
          const aw = innerR * 1.15;
          const ah = innerR * 0.62;
          ctx.fillStyle = '#e7e0d2';
          ctx.fillRect(-aw * 0.5, -ah * 0.5, aw, ah);
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 2.2;
          ctx.strokeRect(-aw * 0.5 + 5, -ah * 0.5 + 5, aw - 10, ah - 10);
          // Stepped central cornice roof rectangle
          ctx.fillStyle = '#cbbca1';
          ctx.fillRect(-aw * 0.34, -ah * 0.32, aw * 0.68, ah * 0.64);
          if (archGlow) {
            const fr = innerR * (0.14 + flamePulse * 0.26 + audio.beatPulse * 0.08);
            const g = ctx.createRadialGradient(0, 0, 1, 0, 0, fr * 2.2);
            g.addColorStop(0, '#fffbeb');
            g.addColorStop(0.4, palette.css(palette.accent, 0.65));
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, fr * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          void sceneTime;
        },
      };
    },
  },

  // 3. Golden Gate Twilight Suspension
  {
    meta: {
      id: 'landmark-golden-gate-traffic',
      name: 'Golden Gate Twilight Bridge',
      category: 'landmarks',
      engine: 'canvas2d',
      description: 'Iconic Art Deco International Orange suspension bridge spanning SF bay reflections, vibrating cables, drifting fog banks, and flowing twilight traffic ribbons.',
      tags: ['golden-gate', 'san-francisco', 'bridge', 'traffic', 'landmark', 'usa'],
      energyRange: [0.05, 0.9],
      bestFor: ['west coast cool jazz', 'ballads', 'sunset groove', 'roadtrip'],
      interactionHint: 'Move pointer vertically to lift or lower the bay fog bank; click to pulse bridge deck beacons.',
      defaultParams: { palette: 'solar-flare', trail: 0.14, bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'trafficFlow', label: 'Traffic Speed', min: 0.3, max: 2.0, step: 0.05, default: 1.0 },
        { type: 'range', key: 'fogLayer', label: 'Bay Fog Bank', min: 0, max: 1, step: 0.05, default: 0.42 },
        { type: 'range', key: 'cableVibration', label: 'Cable Harmonics', min: 0, max: 1.5, step: 0.05, default: 0.65 },
        {
          type: 'select',
          key: 'timeOfDay',
          label: 'Sky Mood',
          default: 'twilight',
          options: [
            { value: 'twilight', label: 'Twilight' },
            { value: 'golden', label: 'Golden Hour' },
            { value: 'midnight', label: 'Midnight' },
          ],
        },
        { type: 'toggle', key: 'waterShimmer', label: 'Water Shimmer', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1937);
      const cars = Array.from({ length: 48 }, (_, i) => ({
        x: rand(),
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.08 + rand() * 0.09,
      }));
      let beaconFlash = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.42, color: '#fde047' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const tFlow = Number(custom.trafficFlow ?? 1.0);
          const fog = clamp(Number(custom.fogLayer ?? 0.42) + (pointer.y - 0.5) * 0.25, 0, 1);
          const vib = Number(custom.cableVibration ?? 0.65);
          const tod = String(custom.timeOfDay ?? 'twilight');
          const shimmer = custom.waterShimmer !== false;

          if (pointer.justClicked || audio.cues.phraseHit) beaconFlash = 1.0;
          beaconFlash = Math.max(0, beaconFlash - dt * 1.4);

          const horizonY = height * 0.7;
          const deckY = height * 0.59;
          const t1x = width * 0.27;
          const t2x = width * 0.73;
          const towerTopY = height * 0.16;
          focal = { x: 0.5, y: 0.45, color: palette.accent };

          // Sky gradient by timeOfDay
          const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
          if (tod === 'golden') {
            sky.addColorStop(0, '#1e1b4b');
            sky.addColorStop(0.55, '#c2410c');
            sky.addColorStop(1, '#fbbf24');
          } else if (tod === 'midnight') {
            sky.addColorStop(0, '#020617');
            sky.addColorStop(1, '#1e293b');
          } else {
            sky.addColorStop(0, '#0b1026');
            sky.addColorStop(0.6, '#581c45');
            sky.addColorStop(1, '#f97316');
          }
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, width, horizonY);

          // Setting sun / bay moon disc
          const sunR = Math.min(width, height) * (0.09 + audio.cues.bassPulse * 0.02);
          ctx.fillStyle = tod === 'midnight' ? '#e2e8f0' : '#fef08a';
          ctx.beginPath();
          ctx.arc(width * 0.5, horizonY - sunR * 0.55, sunR, 0, Math.PI * 2);
          ctx.fill();

          // Marin headlands silhouette
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(0, horizonY);
          ctx.lineTo(width * 0.18, horizonY - height * 0.1);
          ctx.lineTo(width * 0.34, horizonY - height * 0.02);
          ctx.lineTo(width * 0.68, horizonY - height * 0.015);
          ctx.lineTo(width * 0.86, horizonY - height * 0.08);
          ctx.lineTo(width, horizonY - height * 0.04);
          ctx.lineTo(width, horizonY);
          ctx.closePath();
          ctx.fill();

          // Parabolic main suspension cables + vibrating vertical suspenders
          const cablePoint = (x: number): number => {
            if (x < t1x) {
              const u = x / t1x;
              return deckY - (deckY - towerTopY) * Math.pow(u, 1.55);
            }
            if (x > t2x) {
              const u = (width - x) / (width - t2x);
              return deckY - (deckY - towerTopY) * Math.pow(u, 1.55);
            }
            const u = (x - t1x) / (t2x - t1x);
            const sag = Math.pow(u * 2 - 1, 2);
            return towerTopY + (deckY - towerTopY - 22) * (1 - sag);
          };

          // Suspender harp strings
          const wires = 42;
          ctx.strokeStyle = 'rgba(234, 88, 12, 0.72)';
          ctx.lineWidth = 1.15;
          for (let i = 1; i < wires; i++) {
            const x = (i / wires) * width;
            if (Math.abs(x - t1x) < 16 || Math.abs(x - t2x) < 16) continue;
            const cyTop = cablePoint(x);
            const sp = audio.spectrum[(i * 3) % 100] ?? 0.2;
            const sway = Math.sin(sceneTime * 10 + i * 0.9) * sp * 8 * vib;
            ctx.beginPath();
            ctx.moveTo(x, cyTop);
            ctx.quadraticCurveTo(x + sway, (cyTop + deckY) * 0.5, x, deckY);
            ctx.stroke();
          }

          // Twin sweeping main cables
          ctx.strokeStyle = '#ea580c';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 12) {
            const y = cablePoint(x);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();

          // Stepped Art Deco International Orange Towers
          const drawTower = (tx: number) => {
            const tw = Math.max(24, width * 0.026);
            ctx.fillStyle = '#c2410c';
            ctx.fillRect(tx - tw * 0.5, towerTopY, tw, horizonY - towerTopY);
            // Stepped Deco setbacks
            ctx.fillStyle = '#ea580c';
            ctx.fillRect(tx - tw * 0.36, towerTopY, tw * 0.72, horizonY - towerTopY);
            // Horizontal portal struts
            ctx.fillStyle = '#9a3412';
            for (const frac of [0.16, 0.38, 0.62, 0.82]) {
              const py = towerTopY + (deckY - towerTopY) * frac;
              ctx.fillRect(tx - tw * 0.68, py, tw * 1.36, 9);
            }
            // Beacon light atop spire
            const lit = 0.45 + audio.beatPulse * 0.55 + beaconFlash * 0.5;
            ctx.fillStyle = palette.css('#ff2a5f', clamp(lit, 0.3, 1));
            ctx.beginPath();
            ctx.arc(tx, towerTopY - 4, 4.5 + beaconFlash * 5, 0, Math.PI * 2);
            ctx.fill();
          };
          drawTower(t1x);
          drawTower(t2x);

          // Bridge deck girder + opposing headlight/taillight traffic streams
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, deckY - 5, width, 11);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(0, deckY + 4, width, 4);

          for (const c of cars) {
            c.x = (c.x + c.dir * c.speed * tFlow * dt * params.speed + 1) % 1;
            const cx = c.x * width;
            const cy = deckY + (c.dir > 0 ? -1 : 1.5);
            const col = c.dir > 0 ? '#fef08a' : '#ff2a5f';
            ctx.fillStyle = col;
            ctx.fillRect(cx - 4, cy - 1.8, 8, 3.2);
          }

          // San Francisco Bay water & golden/bridge reflections
          const water = ctx.createLinearGradient(0, horizonY, 0, height);
          water.addColorStop(0, '#0f172a');
          water.addColorStop(1, '#020617');
          ctx.fillStyle = water;
          ctx.fillRect(0, horizonY, width, height - horizonY);

          if (shimmer) {
            for (let i = 0; i < 24; i++) {
              const fy = horizonY + (i / 24) * (height - horizonY);
              const w = sunR * (1.8 - (i / 24) * 0.9) + Math.sin(sceneTime * 3 + i) * 28;
              ctx.fillStyle = palette.css(tod === 'midnight' ? '#e2e8f0' : '#fbbf24', 0.16 + audio.energy * 0.12);
              ctx.fillRect(width * 0.5 - w * 0.5, fy, w, 2.5);
            }
          }

          // Drifting bay fog layers
          if (fog > 0.02) {
            for (let i = 0; i < 4; i++) {
              const fx = ((sceneTime * (18 + i * 9) + i * 260) % (width + 400)) - 200;
              const fy = horizonY - height * (0.04 + i * 0.05);
              ctx.fillStyle = `rgba(226, 232, 240, ${(fog * (0.14 + (i % 2) * 0.08)).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(fx, fy, 260 + i * 45, 28 + i * 8, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        },
      };
    },
  },

  // 4. Times Square Bowtie Traffic
  {
    meta: {
      id: 'landmark-times-square',
      name: 'Times Square Bowtie Traffic',
      category: 'landmarks',
      engine: 'canvas2d',
      description: 'Aerial Manhattan bowtie intersection of Broadway & 7th Ave with yellow NYC cab streams, kinetic neon billboards, and sweeping skybeams.',
      tags: ['times-square', 'nyc', 'broadway', 'traffic', 'taxi', 'landmark', 'usa'],
      energyRange: [0.15, 1.0],
      bestFor: ['bebop', 'nyc jazz', 'big band shout', 'encore'],
      interactionHint: 'Move pointer to steer Broadway spotlights; click to fire a golden marquee strobe wave.',
      defaultParams: { palette: 'neon-tokyo', trail: 0.18, bloom: 0.52 },
      customParams: [
        { type: 'range', key: 'cabDensity', label: 'NYC Cabs', min: 12, max: 56, step: 4, default: 32 },
        { type: 'range', key: 'marqueeIntensity', label: 'Billboard Glow', min: 0.2, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'toggle', key: 'skybeams', label: 'Broadway Beams', default: true },
        { type: 'toggle', key: 'crosswalkPulse', label: 'Crosswalk Pulse', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(4242);
      const cabs = Array.from({ length: 56 }, (_, i) => ({
        road: i % 2, // 0: vertical 7th Ave, 1: diagonal Broadway
        dir: i % 4 < 2 ? 1 : -1,
        lane: (i % 3) - 1,
        t: rand(),
        speed: 0.14 + rand() * 0.12,
        yellow: i % 3 !== 0,
      }));
      let strobe = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fef08a' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const cabCount = Math.min(56, Math.round(Number(custom.cabDensity ?? 32)));
          const marq = Number(custom.marqueeIntensity ?? 1.0);
          const beams = custom.skybeams !== false;
          const cwPulse = custom.crosswalkPulse !== false;

          if (pointer.justClicked || audio.cues.phraseHit) strobe = 1.0;
          strobe = Math.max(0, strobe - dt * 1.8);

          const cx = width * 0.5;
          const cy = height * 0.5;
          const roadW = Math.min(width, height) * 0.2;
          focal = { x: 0.5, y: 0.5, color: '#facc15' };

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          // 7th Ave (vertical)
          ctx.fillStyle = '#0c0f17';
          ctx.fillRect(cx - roadW * 0.5, 0, roadW, height);

          // Broadway (diagonal X)
          const bwyAng = -0.34;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(bwyAng);
          ctx.fillStyle = '#111521';
          ctx.fillRect(-roadW * 0.48, -Math.hypot(width, height), roadW * 0.96, Math.hypot(width, height) * 2);
          ctx.restore();

          // Illuminated central bowtie pedestrian plaza
          ctx.fillStyle = palette.css(palette.accent, 0.14 + strobe * 0.22);
          ctx.beginPath();
          ctx.moveTo(cx - roadW * 0.35, cy - roadW * 0.55);
          ctx.lineTo(cx + roadW * 0.35, cy - roadW * 0.55);
          ctx.lineTo(cx + roadW * 0.15, cy);
          ctx.lineTo(cx + roadW * 0.35, cy + roadW * 0.55);
          ctx.lineTo(cx - roadW * 0.35, cy + roadW * 0.55);
          ctx.lineTo(cx - roadW * 0.15, cy);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = palette.css('#facc15', 0.65);
          ctx.lineWidth = 2;
          ctx.stroke();

          // Crosswalk pulse strips
          if (cwPulse) {
            ctx.fillStyle = palette.css('#f8fafc', 0.3 + audio.beatPulse * 0.45);
            for (const oy of [-roadW * 0.68, roadW * 0.68]) {
              for (let s = -4; s <= 4; s++) {
                ctx.fillRect(cx + s * 16 - 5, cy + oy - 10, 10, 20);
              }
            }
          }

          // Yellow NYC cabs & traffic streams
          for (let i = 0; i < cabCount; i++) {
            const c = cabs[i];
            c.t = (c.t + c.speed * dt * params.speed * (0.7 + audio.energy * 0.6)) % 1;
            const u = c.dir > 0 ? c.t : 1 - c.t;
            ctx.save();
            if (c.road === 0) {
              ctx.translate(cx + c.lane * 28, u * height);
              ctx.rotate(c.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
            } else {
              ctx.translate(cx, cy);
              ctx.rotate(bwyAng);
              ctx.translate(c.lane * 26, (u - 0.5) * Math.hypot(width, height));
              ctx.rotate(c.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
            }
            ctx.fillStyle = c.yellow ? '#facc15' : i % 2 === 0 ? palette.primary : '#e2e8f0';
            ctx.beginPath();
            ctx.roundRect(-12, -6, 24, 12, 3);
            ctx.fill();
            ctx.fillStyle = '#fffbeb';
            ctx.fillRect(10, -5, 3, 3);
            ctx.fillRect(10, 2, 3, 3);
            ctx.restore();
          }

          // Flanking kinetic LED marquee towers along outer edges
          const drawMarqueeSide = (isLeft: boolean) => {
            const x = isLeft ? 18 : width - 118;
            for (let b = 0; b < 5; b++) {
              const y = 32 + b * ((height - 64) / 5);
              const bh = ((height - 64) / 5) - 18;
              const sp = audio.spectrum[(b * 15 + (isLeft ? 0 : 40)) % 100] ?? 0.35;
              const col = b % 3 === 0 ? palette.primary : b % 3 === 1 ? palette.secondary : palette.accent;
              ctx.fillStyle = palette.css(col, clamp((0.28 + sp * 0.68 + strobe * 0.25) * marq, 0.15, 1));
              ctx.fillRect(x, y, 100, bh);
              ctx.strokeStyle = palette.accent;
              ctx.lineWidth = 1.6;
              ctx.strokeRect(x, y, 100, bh);
              // Inner ticker line
              ctx.fillStyle = palette.bg;
              ctx.fillRect(x + 8, y + bh * 0.5 - 3, Math.max(10, 84 * sp), 6);
            }
          };
          drawMarqueeSide(true);
          drawMarqueeSide(false);

          // Broadway sweeping beams
          if (beams) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 2; i++) {
              const bx = i === 0 ? cx - roadW * 0.8 : cx + roadW * 0.8;
              const tx = pointer.x * width + Math.sin(sceneTime * 1.1 + i * 2.1) * 160;
              const g = ctx.createLinearGradient(bx, height, tx, 0);
              g.addColorStop(0, palette.css(palette.accent, 0.18 + audio.beatPulse * 0.12));
              g.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.moveTo(bx - 12, height);
              ctx.lineTo(tx - 65, 0);
              ctx.lineTo(tx + 65, 0);
              ctx.lineTo(bx + 12, height);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
        },
      };
    },
  },

  // 5. Statue of Liberty & Harbor Fireworks
  {
    meta: {
      id: 'landmark-liberty-harbor',
      name: 'Statue of Liberty & Harbor',
      category: 'landmarks',
      engine: 'canvas2d',
      description: 'WPA / Art Deco silkscreen vista of Lady Liberty with radiating crown halo, glowing torch beacon, stepped skyline, and geometric harbor fireworks.',
      tags: ['statue-of-liberty', 'nyc', 'patriotic', 'usa', 'fireworks', 'landmark', 'wpa'],
      energyRange: [0.05, 1.0],
      bestFor: ['patriotic concert', 'americana', 'finale', 'encore'],
      interactionHint: 'Click anywhere in the harbor sky to launch a geometric firework starburst.',
      defaultParams: { palette: 'copper-patina', trail: 0.16, bloom: 0.48 },
      customParams: [
        { type: 'range', key: 'fireworkRate', label: 'Fireworks', min: 0, max: 1.5, step: 0.1, default: 0.85 },
        { type: 'range', key: 'crownRays', label: 'Crown Rays', min: 5, max: 15, step: 2, default: 7 },
        { type: 'range', key: 'harborReflection', label: 'Water Glow', min: 0, max: 1, step: 0.05, default: 0.72 },
        {
          type: 'select',
          key: 'decoStyle',
          label: 'Poster Style',
          default: 'wpa-poster',
          options: [
            { value: 'wpa-poster', label: 'WPA Poster' },
            { value: 'gilded-deco', label: 'Gilded Deco' },
            { value: 'midnight-glow', label: 'Midnight' },
          ],
        },
        { type: 'toggle', key: 'torchFlare', label: 'Torch Flare', default: true },
      ],
    },
    create2D: () => {
      const bursts: Array<{ x: number; y: number; r: number; life: number; color: string }> = [];
      let focal: FocalPoint = { x: 0.5, y: 0.25, color: '#fef08a' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const fwRate = Number(custom.fireworkRate ?? 0.85);
          const crownRays = Math.max(5, Math.round(Number(custom.crownRays ?? 7)));
          const reflAmt = Number(custom.harborReflection ?? 0.72);
          const style = String(custom.decoStyle ?? 'wpa-poster');
          const torchOn = custom.torchFlare !== false;

          const cx = width * 0.5;
          const waterY = height * 0.76;
          focal = { x: 0.5, y: 0.24, color: '#fde047' };

          // Spawn geometric fireworks on click / phrase / bass accents
          if (pointer.justClicked || (fwRate > 0.1 && (audio.cues.phraseHit || (audio.cues.bassHit && Math.random() < fwRate * 0.28)))) {
            const cols = ['#ef4444', '#f8fafc', '#3b82f6', '#fbbf24'];
            bursts.push({
              x: pointer.justClicked ? pointer.x * width : width * (0.15 + Math.random() * 0.7),
              y: pointer.justClicked ? pointer.y * height : height * (0.12 + Math.random() * 0.34),
              r: 12,
              life: 1.0,
              color: cols[Math.floor(Math.random() * cols.length)],
            });
          }

          // Sky background
          const sky = ctx.createLinearGradient(0, 0, 0, waterY);
          if (style === 'gilded-deco') {
            sky.addColorStop(0, '#0f172a');
            sky.addColorStop(1, '#1e3a5f');
          } else if (style === 'midnight-glow') {
            sky.addColorStop(0, '#030712');
            sky.addColorStop(1, '#172554');
          } else {
            sky.addColorStop(0, '#0c1f3d');
            sky.addColorStop(0.65, '#1d4e89');
            sky.addColorStop(1, '#3b82f6');
          }
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, width, waterY);

          // Radiating Art Deco sunburst behind Liberty
          drawSunburstFan(
            ctx,
            cx,
            height * 0.42,
            24,
            Math.hypot(width, height) * 0.62,
            24,
            -Math.PI,
            0,
            palette.css(style === 'gilded-deco' ? '#eab308' : '#fef3c7', 0.12 + audio.energy * 0.1),
            'transparent',
            palette.css(palette.accent, 0.18),
            0.9,
            audio.cues.bassPulse * 0.35,
          );

          // Distant stepped Manhattan skyline silhouette
          ctx.fillStyle = '#0a1426';
          const towers = [0.06, 0.12, 0.18, 0.24, 0.76, 0.82, 0.88, 0.94];
          towers.forEach((tx, idx) => {
            const h = height * (0.1 + ((idx * 37) % 10) * 0.015);
            ctx.fillRect(tx * width - 22, waterY - h, 44, h);
          });

          // Starburst harbor fireworks
          for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.r += 110 * dt;
            b.life -= dt * 0.72;
            if (b.life <= 0) { bursts.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = b.life;
            drawStarburstMedallion(ctx, b.x, b.y, b.r, 12, sceneTime * 0.5, b.color, '#fef3c7', 1.2);
            ctx.restore();
          }

          // Stepped Pedestal & Fort Base
          const pedW = Math.min(width * 0.16, 150);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(cx - pedW * 0.62, waterY - 28, pedW * 1.24, 28);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(cx - pedW * 0.44, waterY - 122, pedW * 0.88, 94);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(cx - pedW * 0.36, waterY - 110, pedW * 0.72, 72);

          // Stylized Geometric Lady Liberty silhouette in verdigris copper patina
          const baseFigY = waterY - 122;
          const figH = Math.min(height * 0.34, 260) * params.scale;
          ctx.fillStyle = '#45b8a9';
          // Flowing pleated robe trapezoid
          ctx.beginPath();
          ctx.moveTo(cx - figH * 0.16, baseFigY);
          ctx.lineTo(cx + figH * 0.16, baseFigY);
          ctx.lineTo(cx + figH * 0.09, baseFigY - figH * 0.72);
          ctx.lineTo(cx - figH * 0.09, baseFigY - figH * 0.72);
          ctx.closePath();
          ctx.fill();
          // Tablet arm
          ctx.fillStyle = '#2dd4bf';
          ctx.fillRect(cx - figH * 0.18, baseFigY - figH * 0.58, figH * 0.1, figH * 0.15);
          // Raised torch arm
          ctx.beginPath();
          ctx.moveTo(cx + figH * 0.06, baseFigY - figH * 0.66);
          ctx.lineTo(cx + figH * 0.19, baseFigY - figH * 0.98);
          ctx.lineTo(cx + figH * 0.24, baseFigY - figH * 0.96);
          ctx.lineTo(cx + figH * 0.11, baseFigY - figH * 0.6);
          ctx.closePath();
          ctx.fill();
          // Head & crown
          const headY = baseFigY - figH * 0.79;
          ctx.fillStyle = '#5eead4';
          ctx.beginPath();
          ctx.arc(cx, headY, figH * 0.068, 0, Math.PI * 2);
          ctx.fill();
          // Crown halo spikes
          ctx.strokeStyle = '#99f6e4';
          ctx.lineWidth = 2.6;
          for (let i = 0; i < crownRays; i++) {
            const a = -Math.PI * 0.92 + (i / (crownRays - 1)) * Math.PI * 0.84;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * figH * 0.065, headY + Math.sin(a) * figH * 0.065);
            ctx.lineTo(cx + Math.cos(a) * figH * 0.16, headY + Math.sin(a) * figH * 0.16);
            ctx.stroke();
          }

          // Glowing Torch Beacon
          if (torchOn) {
            const tx = cx + figH * 0.215;
            const ty = baseFigY - figH * 1.01;
            const flameR = figH * (0.06 + audio.beatPulse * 0.035 + audio.energy * 0.03);
            const tg = ctx.createRadialGradient(tx, ty, 2, tx, ty, flameR * 2.8);
            tg.addColorStop(0, '#fffbeb');
            tg.addColorStop(0.35, '#fbbf24');
            tg.addColorStop(1, 'rgba(251,191,36,0)');
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.arc(tx, ty, flameR * 2.8, 0, Math.PI * 2);
            ctx.fill();
          }

          // Harbor water & shimmering reflection
          ctx.fillStyle = '#071124';
          ctx.fillRect(0, waterY, width, height - waterY);
          if (reflAmt > 0.02) {
            for (let i = 0; i < 18; i++) {
              const wy = waterY + 8 + (i / 18) * (height - waterY - 12);
              const rw = pedW * (0.8 + Math.sin(sceneTime * 2.5 + i) * 0.25);
              ctx.fillStyle = palette.css('#fbbf24', reflAmt * (0.14 + audio.beatPulse * 0.08) * (1 - i / 20));
              ctx.fillRect(cx - rw * 0.5, wy, rw, 3);
            }
          }
          drawDecoBorder(ctx, width, height, palette.css('#fbbf24', 0.48), palette.css('#f8fafc', 0.65), 1.3, 24, audio.beatPulse * 0.3);
        },
      };
    },
  },

  // 6. National Mall & Reflecting Pool
  {
    meta: {
      id: 'landmark-national-mall-monument',
      name: 'National Mall Reflecting Pool',
      category: 'landmarks',
      engine: 'canvas2d',
      description: 'Symmetrical architectural vista of the Washington Monument mirrored in the Reflecting Pool with patriotic sunburst rays, flanking trees, and July 4th starbursts.',
      tags: ['washington-monument', 'dc', 'patriotic', 'usa', 'reflecting-pool', 'landmark'],
      energyRange: [0.05, 0.95],
      bestFor: ['patriotic anthem', 'brass fanfare', 'concert opener', 'americana'],
      interactionHint: 'Click to launch a symmetrical pair of celebration fireworks over the monument.',
      defaultParams: { palette: 'blue-note', trail: 0.14, bloom: 0.42 },
      customParams: [
        { type: 'range', key: 'starRings', label: 'Star Halo Rings', min: 1, max: 5, step: 1, default: 3 },
        { type: 'range', key: 'stripeCount', label: 'Sunburst Stripes', min: 7, max: 19, step: 2, default: 13 },
        { type: 'range', key: 'poolRipple', label: 'Pool Ripple', min: 0, max: 1, step: 0.05, default: 0.5 },
        {
          type: 'select',
          key: 'season',
          label: 'Season',
          default: 'july-fourth',
          options: [
            { value: 'cherry-blossom', label: 'Cherry Blossom' },
            { value: 'july-fourth', label: 'July 4th' },
            { value: 'twilight-gold', label: 'Twilight Gold' },
          ],
        },
        { type: 'toggle', key: 'fireworks', label: 'Fireworks', default: true },
      ],
    },
    create2D: () => {
      const bursts: Array<{ x: number; y: number; r: number; life: number; col: string }> = [];
      let focal: FocalPoint = { x: 0.5, y: 0.32, color: '#f8fafc' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const starRings = Math.max(1, Math.round(Number(custom.starRings ?? 3)));
          const stripes = Math.max(7, Math.round(Number(custom.stripeCount ?? 13)));
          const ripple = Number(custom.poolRipple ?? 0.5);
          const season = String(custom.season ?? 'july-fourth');
          const fw = custom.fireworks !== false;

          const cx = width * 0.5;
          const horizonY = height * 0.58;
          focal = { x: 0.5, y: 0.32, color: '#fef08a' };

          if (pointer.justClicked || (fw && audio.cues.phraseHit)) {
            const ox = pointer.justClicked ? Math.abs(pointer.x * width - cx) : width * (0.14 + Math.random() * 0.22);
            const py = pointer.justClicked ? Math.min(horizonY - 40, pointer.y * height) : height * (0.16 + Math.random() * 0.2);
            bursts.push({ x: cx - ox, y: py, r: 10, life: 1.0, col: '#ef4444' });
            bursts.push({ x: cx + ox, y: py, r: 10, life: 1.0, col: '#f8fafc' });
          }

          // Sky
          const skyCol = season === 'cherry-blossom' ? '#1e3a5f' : season === 'twilight-gold' ? '#172554' : '#0b1938';
          ctx.fillStyle = skyCol;
          ctx.fillRect(0, 0, width, horizonY);

          // Patriotic sunburst stripes radiating behind monument
          drawSunburstFan(
            ctx, cx, horizonY, 20, Math.hypot(width, height) * 0.72, stripes, -Math.PI, 0,
            season === 'july-fourth' ? 'rgba(225, 29, 72, 0.24)' : palette.css(palette.primary, 0.24),
            season === 'july-fourth' ? 'rgba(248, 250, 252, 0.12)' : palette.css(palette.accent, 0.1),
            'rgba(248, 250, 252, 0.18)',
            1.0,
            audio.beatPulse * 0.2,
          );

          // Rotating star halo rings
          for (let r = 1; r <= starRings; r++) {
            const rad = Math.min(width, height) * (0.14 + r * 0.085);
            const count = 8 + r * 4;
            for (let i = 0; i < count; i++) {
              const a = -Math.PI + (i / (count - 1)) * Math.PI + Math.sin(sceneTime * 0.35 + r) * 0.05;
              const sx = cx + Math.cos(a) * rad;
              const sy = horizonY + Math.sin(a) * rad;
              ctx.fillStyle = palette.css('#f8fafc', 0.38 + audio.cues.treblePulse * 0.45);
              drawStar5(ctx, sx, sy, 5 + audio.beatPulse * 2, 2.2);
              ctx.fill();
            }
          }

          // Fireworks bursts
          for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.r += 105 * dt;
            b.life -= dt * 0.75;
            if (b.life <= 0) { bursts.splice(i, 1); continue; }
            ctx.save();
            ctx.globalAlpha = b.life;
            drawStarburstMedallion(ctx, b.x, b.y, b.r, 10, sceneTime * 0.6, b.col, '#fef08a', 1.15);
            ctx.restore();
          }

          // Washington Monument obelisk
          const obW = Math.min(width * 0.046, 44);
          const obH = height * 0.42 * params.scale;
          ctx.fillStyle = '#f1f5f9';
          ctx.beginPath();
          ctx.moveTo(cx - obW * 0.5, horizonY);
          ctx.lineTo(cx + obW * 0.5, horizonY);
          ctx.lineTo(cx + obW * 0.34, horizonY - obH + 34);
          ctx.lineTo(cx, horizonY - obH);
          ctx.lineTo(cx - obW * 0.34, horizonY - obH + 34);
          ctx.closePath();
          ctx.fill();
          // Shadowed right facet for crisp 3D monument lighting
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(cx, horizonY);
          ctx.lineTo(cx + obW * 0.5, horizonY);
          ctx.lineTo(cx + obW * 0.34, horizonY - obH + 34);
          ctx.lineTo(cx, horizonY - obH);
          ctx.closePath();
          ctx.fill();

          // Ground lawn & perspective Reflecting Pool
          ctx.fillStyle = season === 'cherry-blossom' ? '#14532d' : '#0f172a';
          ctx.fillRect(0, horizonY, width, height - horizonY);

          // Flanking perspective tree rows
          const treeCol = season === 'cherry-blossom' ? '#f9a8d4' : '#1e3a2f';
          for (let i = 0; i < 10; i++) {
            const u = (i + 1) / 10;
            const ty = horizonY + Math.pow(u, 1.55) * (height - horizonY);
            const spread = width * (0.09 + u * 0.36);
            const tr = 8 + u * 22;
            ctx.fillStyle = treeCol;
            ctx.beginPath();
            ctx.arc(cx - spread, ty - tr * 0.4, tr, 0, Math.PI * 2);
            ctx.arc(cx + spread, ty - tr * 0.4, tr, 0, Math.PI * 2);
            ctx.fill();
          }

          // Trapezoidal Reflecting Pool
          const poolTopW = width * 0.14;
          const poolBotW = width * 0.56;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(cx - poolTopW * 0.5, horizonY);
          ctx.lineTo(cx + poolTopW * 0.5, horizonY);
          ctx.lineTo(cx + poolBotW * 0.5, height);
          ctx.lineTo(cx - poolBotW * 0.5, height);
          ctx.closePath();
          const pg = ctx.createLinearGradient(0, horizonY, 0, height);
          pg.addColorStop(0, '#1e3a8a');
          pg.addColorStop(1, '#09152d');
          ctx.fillStyle = pg;
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Mirrored obelisk shimmer inside Reflecting Pool
          ctx.clip();
          for (let y = 0; y < height - horizonY; y += 6) {
            const wave = Math.sin(sceneTime * 4 + y * 0.14) * 10 * ripple;
            const frac = y / (height - horizonY);
            const rw = obW * (0.6 + frac * 0.65);
            ctx.fillStyle = `rgba(248, 250, 252, ${(0.38 - frac * 0.28).toFixed(3)})`;
            ctx.fillRect(cx - rw * 0.5 + wave, horizonY + y, rw, 4);
          }
          ctx.restore();
          drawPinstripeRule(ctx, width * 0.04, horizonY, width * 0.96, horizonY, '#cbd5e1', '#fbbf24', 4, 1.1);
        },
      };
    },
  },

  // 7. Patriotic Art Deco Stars & Stripes
  {
    meta: {
      id: 'landmark-americana-stars-stripes',
      name: 'Patriotic Art Deco Banner',
      category: 'landmarks',
      engine: 'canvas2d',
      description: '1940s gilded Jazz-at-Lincoln-Center patriotic banner with billowing geometric stripes, rotating 5-point star constellations, and brass sunburst chevrons.',
      tags: ['patriotic', 'usa', 'stars', 'stripes', 'americana', 'art-deco', 'flag'],
      energyRange: [0.1, 1.0],
      bestFor: ['patriotic encore', 'big band parade', 'swing anthem', 'july 4th'],
      interactionHint: 'Move pointer to wave the banner; click to ripple a golden star salute across the field.',
      defaultParams: { palette: 'velvet-crimson', trail: 0.12, bloom: 0.35, decoFrame: 'ziggurat-corner', decoAccent: 0.55 },
      customParams: [
        { type: 'range', key: 'stripeWave', label: 'Ribbon Wave', min: 0.2, max: 1.5, step: 0.05, default: 0.8 },
        { type: 'range', key: 'starField', label: 'Star Count', min: 13, max: 50, step: 1, default: 25 },
        { type: 'range', key: 'ribbonCount', label: 'Stripes', min: 7, max: 17, step: 2, default: 13 },
        {
          type: 'select',
          key: 'style',
          label: 'Banner Style',
          default: 'deco-banner',
          options: [
            { value: 'deco-banner', label: 'Deco Banner' },
            { value: 'radial-shield', label: 'Radial Shield' },
            { value: 'parade-chevrons', label: 'Chevrons' },
          ],
        },
        { type: 'range', key: 'gilding', label: 'Gold Trim', min: 0, max: 1, step: 0.05, default: 0.72 },
      ],
    },
    create2D: () => {
      let salute = 0;
      let focal: FocalPoint = { x: 0.28, y: 0.32, color: '#fef3c7' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, sceneTime, dt, pointer, custom }) {
          const waveAmt = Number(custom.stripeWave ?? 0.8);
          const stars = Math.max(13, Math.round(Number(custom.starField ?? 25)));
          const stripes = Math.max(7, Math.round(Number(custom.ribbonCount ?? 13)));
          const style = String(custom.style ?? 'deco-banner');
          const gold = Number(custom.gilding ?? 0.72);

          if (pointer.justClicked || audio.cues.phraseHit) salute = 1.0;
          salute = Math.max(0, salute - dt * 1.4);

          const navy = '#0b1d45';
          const crimson = '#b91c1c';
          const cream = '#f8f4e8';
          const brass = '#eab308';

          ctx.fillStyle = navy;
          ctx.fillRect(0, 0, width, height);

          if (style === 'radial-shield') {
            const cx = width * 0.5;
            const cy = height * 0.5;
            focal = { x: 0.5, y: 0.5, color: cream };
            drawSunburstFan(ctx, cx, cy, 40, Math.hypot(width, height) * 0.65, stripes * 2, 0, Math.PI * 2, crimson, cream, `rgba(234,179,8,${0.4 * gold})`, 1.4, audio.beatPulse * 0.3);
            const shieldR = Math.min(width, height) * (0.28 + audio.cues.bassPulse * 0.03) * params.scale;
            ctx.fillStyle = navy;
            ctx.beginPath();
            ctx.arc(cx, cy, shieldR, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = brass;
            ctx.lineWidth = 4;
            ctx.stroke();

            for (let i = 0; i < stars; i++) {
              const ring = i < 1 ? 0 : i < 9 ? 1 : 2;
              const rad = ring === 0 ? 0 : ring === 1 ? shieldR * 0.42 : shieldR * 0.76;
              const cnt = ring === 0 ? 1 : ring === 1 ? 8 : Math.max(1, stars - 9);
              const idx = ring === 0 ? 0 : ring === 1 ? i - 1 : i - 9;
              const a = (idx / cnt) * Math.PI * 2 + sceneTime * (ring === 1 ? 0.3 : -0.2) * audio.cues.orientationSign;
              ctx.fillStyle = cream;
              drawStar5(ctx, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, (ring === 0 ? 22 : 11) + salute * 5, (ring === 0 ? 9 : 4.5));
              ctx.fill();
            }
          } else {
            // Billowing wave stripes (deco-banner or parade-chevrons)
            const stripeH = height / stripes;
            focal = { x: 0.28, y: 0.32, color: cream };
            for (let i = 0; i < stripes; i++) {
              const yBase = i * stripeH;
              ctx.fillStyle = i % 2 === 0 ? crimson : cream;
              ctx.beginPath();
              for (let s = 0; s <= 40; s++) {
                const u = s / 40;
                const x = u * width;
                const chev = style === 'parade-chevrons' ? Math.abs(u - 0.5) * stripeH * 2.2 : 0;
                const wv = Math.sin(u * Math.PI * 3 - sceneTime * 2.4 * params.speed + i * 0.25) * 14 * waveAmt * (0.6 + audio.energy * 0.8);
                const y = yBase + wv + chev * (u > 0 ? 1 : -1) - chev * 0.4;
                if (s === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              for (let s = 40; s >= 0; s--) {
                const u = s / 40;
                const x = u * width;
                const chev = style === 'parade-chevrons' ? Math.abs(u - 0.5) * stripeH * 2.2 : 0;
                const wv = Math.sin(u * Math.PI * 3 - sceneTime * 2.4 * params.speed + i * 0.25) * 14 * waveAmt * (0.6 + audio.energy * 0.8);
                ctx.lineTo(x, yBase + stripeH + wv + chev * (u > 0 ? 1 : -1) - chev * 0.4 + 2);
              }
              ctx.closePath();
              ctx.fill();

              if (gold > 0.1) {
                ctx.strokeStyle = `rgba(234, 179, 8, ${(0.38 * gold).toFixed(3)})`;
                ctx.lineWidth = 1.1;
                ctx.stroke();
              }
            }

            // Crisp Art Deco Canton star field
            const cw = width * 0.44;
            const ch = height * 0.54;
            ctx.fillStyle = navy;
            ctx.fillRect(0, 0, cw, ch);
            ctx.strokeStyle = brass;
            ctx.lineWidth = 3;
            ctx.strokeRect(4, 4, cw - 8, ch - 8);

            const cols = Math.ceil(Math.sqrt(stars * 1.35));
            const rows = Math.ceil(stars / cols);
            let drawn = 0;
            for (let r = 0; r < rows && drawn < stars; r++) {
              for (let c = 0; c < cols && drawn < stars; c++) {
                const sx = ((c + 0.5) / cols) * (cw - 32) + 16;
                const sy = ((r + 0.5) / rows) * (ch - 32) + 16;
                const sp = audio.spectrum[(drawn * 5) % 100] ?? 0.2;
                const sr = Math.min(cw / cols, ch / rows) * (0.28 + sp * 0.16 + salute * 0.18 + audio.cues.treblePulse * 0.08);
                ctx.fillStyle = drawn % 5 === 0 ? brass : cream;
                drawStar5(ctx, sx, sy, sr, sr * 0.44, -Math.PI * 0.5 + (pointer.x - 0.5) * 0.4);
                ctx.fill();
                drawn++;
              }
            }
          }
        },
      };
    },
  },
];
