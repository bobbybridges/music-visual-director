import type { FocalPoint, SceneDefinition } from '../types';
import { mulberry32, tintHexWithRgb } from './helpers2d';

export const CAT11_SLICE_NATURE: SceneDefinition[] = [
  // =========================================================================
  // 6. Zen Koi Sanctuary Pond (Part 1 of Koi -> Bear -> Sushi Chain!)
  // =========================================================================
  {
    meta: {
      id: 'life-koi-pond',
      name: 'Zen Koi Sanctuary Pond',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Overhead Japanese sanctuary pond with articulated swimming Koi fish, fluttering fins, lotus lily pads, arched cedar footbridge, drifting sakura petals, and interactive feeding ripples.',
      tags: ['koi', 'pond', 'japanese', 'zen', 'fish', 'slice-of-life', 'interactive'],
      energyRange: [0.05, 0.85],
      bestFor: ['bossa nova', 'flute', 'ballads', 'koi-to-sushi opener'],
      interactionHint: 'Click anywhere in the pond to drop a glowing food ripple — nearby Koi swim right toward it!',
      defaultParams: { palette: 'emerald-smoke', trail: 0.16, bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'koiCount', label: 'Koi Fish', min: 4, max: 20, step: 1, default: 12 },
        { type: 'range', key: 'petalFall', label: 'Sakura Petals', min: 0, max: 1.5, step: 0.05, default: 0.85 },
        { type: 'range', key: 'waterClarity', label: 'Water Caustics', min: 0, max: 1, step: 0.05, default: 0.65 },
        {
          type: 'select',
          key: 'gardenStyle',
          label: 'Season',
          default: 'kyoto-gold',
          options: [
            { value: 'kyoto-gold', label: 'Kyoto' },
            { value: 'sumi-ink', label: 'Sumi Ink' },
            { value: 'autumn-maple', label: 'Autumn' },
            { value: 'moonlit-jade', label: 'Moonlit' },
          ],
        },
        { type: 'toggle', key: 'bridgeArch', label: 'Cedar Bridge', default: true },
        { type: 'range', key: 'swimSpeed', label: 'Swim Speed', min: 0.3, max: 2.0, step: 0.05, default: 1.0 },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1988);
      interface Koi { x: number; y: number; a: number; speed: number; size: number; color: string; spot: string; phase: number }
      const fish: Koi[] = Array.from({ length: 20 }, (_, i) => ({
        x: 0.14 + rand() * 0.72,
        y: 0.14 + rand() * 0.72,
        a: rand() * Math.PI * 2,
        speed: 0.055 + rand() * 0.04,
        size: i === 0 ? 1.32 : 0.8 + rand() * 0.45,
        color: i === 0 ? '#f59e0b' : ['#f8fafc', '#ea580c', '#facc15', '#dc2626', '#fb923c'][i % 5],
        spot: i === 0 ? '#fef3c7' : ['#dc2626', '#1c1917', '#f8fafc', '#fb923c'][i % 4],
        phase: rand() * Math.PI * 2,
      }));
      const pads = Array.from({ length: 11 }, () => ({ x: 0.08 + rand() * 0.84, y: 0.1 + rand() * 0.8, r: 22 + rand() * 24, ang: rand() * Math.PI * 2, lotus: rand() > 0.55 }));
      const petals = Array.from({ length: 42 }, () => ({ x: rand(), y: rand(), spd: 0.025 + rand() * 0.04, a: rand() * Math.PI * 2 }));
      const ripples: Array<{ x: number; y: number; r: number; a: number }> = [];
      let lure: { x: number; y: number; life: number } | null = null;
      let lastFocal: FocalPoint = { x: 0.5, y: 0.5, color: '#f59e0b', label: 'Golden Koi' };

      return {
        getFocalPoint: () => lastFocal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const cues = audio.cues;
          const koiCount = Math.max(4, Math.min(20, Math.round(Number(custom.koiCount ?? 12))));
          const petalFall = Number(custom.petalFall ?? 0.85);
          const clarity = Number(custom.waterClarity ?? 0.65);
          const style = String(custom.gardenStyle ?? 'kyoto-gold');
          const hasBridge = Boolean(custom.bridgeArch ?? true);
          const swimSpd = Number(custom.swimSpeed ?? 1.0);

          let water0 = '#0c3b46', water1 = '#06202a', padCol = '#2f6f4e', bridgeCol = '#7c2d12', petalCol = '#fbcfe8';
          if (style === 'sumi-ink') { water0 = '#18181b'; water1 = '#09090b'; padCol = '#3f3f46'; bridgeCol = '#52525b'; petalCol = '#e4e4e7'; }
          else if (style === 'autumn-maple') { water0 = '#12303a'; water1 = '#081820'; padCol = '#713f12'; bridgeCol = '#9a3412'; petalCol = '#fb923c'; }
          else if (style === 'moonlit-jade') { water0 = '#063336'; water1 = '#02151a'; padCol = '#115e59'; bridgeCol = '#334155'; petalCol = '#99f6e4'; }
          water0 = tintHexWithRgb(water0, palette.primaryRgb, 0.2 + cues.midPulse * 0.12);
          petalCol = tintHexWithRgb(petalCol, palette.accentRgb, 0.35 + cues.treblePulse * 0.2);

          const wg = ctx.createRadialGradient(width * 0.5, height * 0.5, 20, width * 0.5, height * 0.5, Math.hypot(width, height) * 0.6);
          wg.addColorStop(0, water0); wg.addColorStop(1, water1);
          ctx.fillStyle = wg; ctx.fillRect(0, 0, width, height);

          // Soft submerged caustic shimmer rings
          if (clarity > 0.05) {
            ctx.strokeStyle = `rgba(165, 243, 252, ${0.08 * clarity})`;
            ctx.lineWidth = 2;
            for (let i = 0; i < 6; i++) {
              const cx = width * (0.2 + ((i * 0.19) % 0.7));
              const cy = height * (0.2 + ((i * 0.31) % 0.7));
              const r = 40 + ((sceneTime * 18 + i * 35) % 140);
              ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
            }
          }

          if (pointer.justClicked || cues.bassHit) {
            const rx = pointer.justClicked ? pointer.x : (0.15 + Math.random() * 0.7);
            const ry = pointer.justClicked ? pointer.y : (0.15 + Math.random() * 0.7);
            if (pointer.justClicked) lure = { x: rx, y: ry, life: 5.0 };
            ripples.push({ x: rx * width, y: ry * height, r: 8, a: pointer.justClicked ? 0.95 : 0.65 });
          }
          if (cues.phraseHit) {
            // Audio-cue synchronized turn + golden food ripple
            lure = { x: 0.5 + cues.orientationAngle * 0.25, y: 0.5, life: 2.2 };
          }
          if (lure) {
            lure.life -= dt;
            if (lure.life <= 0) lure = null;
          }

          // Expanding pond water ripples
          for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += dt * 78;
            rp.a -= dt * 0.75;
            if (rp.a <= 0) { ripples.splice(i, 1); continue; }
            ctx.strokeStyle = `rgba(224, 242, 254, ${rp.a * 0.6})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
          }

          // Articulated multi-segment swimming Koi fish
          for (let i = 0; i < koiCount; i++) {
            const k = fish[i];
            let targetA = k.a + (Math.sin(cues.musicalTime * 0.7 + k.phase) * 0.65 + cues.orientationAngle * 0.9) * dt;
            if (lure) {
              targetA = Math.atan2(lure.y - k.y, lure.x - k.x);
            } else {
              if (k.x < 0.12) targetA = 0;
              if (k.x > 0.88) targetA = Math.PI;
              if (k.y < 0.12) targetA = Math.PI * 0.5;
              if (k.y > 0.88) targetA = -Math.PI * 0.5;
            }
            const diff = Math.atan2(Math.sin(targetA - k.a), Math.cos(targetA - k.a));
            k.a += diff * Math.min(1, dt * 2.2);
            const spd = k.speed * swimSpd * (0.85 + audio.energy * 0.5) * params.speed;
            k.x += Math.cos(k.a) * spd * dt;
            k.y += Math.sin(k.a) * spd * dt;

            const px = k.x * width, py = k.y * height;
            if (i === 0) lastFocal = { x: k.x, y: k.y, color: '#f59e0b', label: 'Hero Koi' };
            const len = 36 * k.size * params.scale;
            const wag = Math.sin(sceneTime * (6.2 + audio.energy * 3) + k.phase);

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(k.a);
            // Soft shadow on pond bed
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.beginPath(); ctx.ellipse(-4, 10, len * 0.52, len * 0.18, 0, 0, Math.PI * 2); ctx.fill();
            // Pectoral fins
            ctx.fillStyle = 'rgba(255,255,255,0.68)';
            ctx.beginPath(); ctx.ellipse(len * 0.1, -len * 0.24, len * 0.16, len * 0.08, -0.5 + wag * 0.15, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(len * 0.1, len * 0.24, len * 0.16, len * 0.08, 0.5 - wag * 0.15, 0, Math.PI * 2); ctx.fill();
            // Undulating tail fin
            ctx.fillStyle = k.spot;
            ctx.beginPath();
            ctx.moveTo(-len * 0.36, 0);
            ctx.lineTo(-len * 0.72, -len * 0.2 + wag * 7);
            ctx.lineTo(-len * 0.58, wag * 4);
            ctx.lineTo(-len * 0.72, len * 0.2 + wag * 7);
            ctx.closePath(); ctx.fill();
            // Koi body
            ctx.fillStyle = k.color;
            ctx.beginPath(); ctx.ellipse(0, 0, len * 0.44, len * 0.18, 0, 0, Math.PI * 2); ctx.fill();
            // Calico dorsal marking
            ctx.fillStyle = k.spot;
            ctx.beginPath(); ctx.ellipse(len * 0.08, 0, len * 0.18, len * 0.1, 0.2, 0, Math.PI * 2); ctx.fill();
            // Eyes
            ctx.fillStyle = '#09090b';
            ctx.beginPath(); ctx.arc(len * 0.31, -len * 0.08, 2, 0, Math.PI * 2); ctx.arc(len * 0.31, len * 0.08, 2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }

          // Floating geometric lily pads & blooming lotus flowers
          for (const pd of pads) {
            const px = pd.x * width + Math.sin(sceneTime * 0.5 + pd.ang) * 4;
            const py = pd.y * height + Math.cos(sceneTime * 0.45 + pd.ang) * 4;
            ctx.save(); ctx.translate(px, py); ctx.rotate(pd.ang);
            ctx.fillStyle = padCol;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, pd.r * params.scale, 0.25, Math.PI * 2 - 0.25); ctx.closePath(); ctx.fill();
            if (pd.lotus) {
              ctx.fillStyle = petalCol;
              for (let p = 0; p < 6; p++) {
                ctx.rotate(Math.PI / 3);
                ctx.beginPath(); ctx.ellipse(pd.r * 0.3, 0, pd.r * 0.28, pd.r * 0.12, 0, 0, Math.PI * 2); ctx.fill();
              }
              ctx.fillStyle = '#fde047';
              ctx.beginPath(); ctx.arc(0, 0, pd.r * 0.14, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }

          // Optional arched red/cedar Japanese footbridge across pond
          if (hasBridge) {
            const bw = width * 0.17;
            const bx = width * 0.5 - bw * 0.5;
            ctx.fillStyle = bridgeCol;
            ctx.fillRect(bx, 0, bw, height);
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(bx + 6, 0); ctx.lineTo(bx + 6, height); ctx.moveTo(bx + bw - 6, 0); ctx.lineTo(bx + bw - 6, height); ctx.stroke();
            for (let y = 18; y < height; y += 28) {
              ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(bx + 10, y); ctx.lineTo(bx + bw - 10, y); ctx.stroke();
            }
          }

          // Drifting sakura petals
          const nPet = Math.round(petals.length * Math.min(1, petalFall));
          ctx.fillStyle = petalCol;
          for (let i = 0; i < nPet; i++) {
            const pt = petals[i];
            pt.x = (pt.x + dt * pt.spd * 0.5) % 1;
            pt.y = (pt.y + dt * pt.spd * 0.35) % 1;
            ctx.save(); ctx.translate(pt.x * width, pt.y * height); ctx.rotate(pt.a + sceneTime);
            ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        },
      };
    },
  },

  // =========================================================================
  // 7. Salmon Waterfall & Grizzly Bears (Part 2 of Koi -> Bear -> Sushi!)
  // =========================================================================
  {
    meta: {
      id: 'life-bear-river',
      name: 'Salmon Falls & Bears',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Charley Harper geometric alpine river waterfall where gleaming coral salmon leap upward on drum beats while articulated grizzly bears wait on boulders to snap them mid-air!',
      tags: ['bears', 'salmon', 'waterfall', 'nature', 'charley-harper', 'slice-of-life', 'interactive'],
      energyRange: [0.1, 0.95],
      bestFor: ['playful groove', 'walking bass', 'koi-to-sushi middle chapter'],
      interactionHint: 'Click the river to launch a golden salmon arcing straight toward the nearest bear!',
      defaultParams: { palette: 'copper-patina', trail: 0.1, bloom: 0.4 },
      customParams: [
        { type: 'range', key: 'bearCount', label: 'Bears', min: 1, max: 4, step: 1, default: 2 },
        { type: 'range', key: 'salmonSurge', label: 'Salmon Leaps', min: 0.2, max: 2.2, step: 0.05, default: 1.15 },
        { type: 'range', key: 'riverFlow', label: 'Waterfall Flow', min: 0.3, max: 2.2, step: 0.05, default: 1.0 },
        {
          type: 'select',
          key: 'seasonTheme',
          label: 'Season',
          default: 'alaskan-gold',
          options: [
            { value: 'alaskan-gold', label: 'Alaskan' },
            { value: 'emerald-mist', label: 'Emerald' },
            { value: 'sunset-canyon', label: 'Sunset' },
            { value: 'midnight-aurora', label: 'Aurora' },
          ],
        },
        { type: 'range', key: 'pineLayers', label: 'Pine Layers', min: 1, max: 4, step: 1, default: 3 },
        { type: 'range', key: 'splashFoam', label: 'Splash Foam', min: 0, max: 1.5, step: 0.05, default: 0.9 },
      ],
    },
    create2D: () => {
      interface Salmon { x0: number; y0: number; x1: number; y1: number; t: number; dur: number; arc: number; gold: boolean }
      const fish: Salmon[] = [];
      let spawnTimer = 0;
      let lastFocal: FocalPoint = { x: 0.5, y: 0.52, color: '#fb7185', label: 'Leaping Salmon' };

      const drawBear = (
        ctx: CanvasRenderingContext2D,
        x: number,
        y: number,
        s: number,
        facing: 1 | -1,
        jawOpen: number,
        swipe: number,
        fur: string,
      ) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(facing, 1);
        // Body dome
        ctx.fillStyle = fur;
        ctx.beginPath(); ctx.ellipse(0, 0, s * 36, s * 28, -0.1, 0, Math.PI * 2); ctx.fill();
        // Legs on rock
        ctx.fillRect(-s * 24, s * 14, s * 14, s * 22);
        ctx.fillRect(s * 6, s * 14, s * 14, s * 22);
        // Swiping catching paw
        ctx.save();
        ctx.translate(s * 24, -s * 4);
        ctx.rotate(-swipe * 0.7);
        ctx.fillRect(0, -s * 5, s * 22, s * 10);
        ctx.restore();
        // Head + ears
        ctx.beginPath(); ctx.arc(s * 28, -s * 20, s * 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 18, -s * 34, s * 6, 0, Math.PI * 2); ctx.fill();
        // Animated jaw/snout
        ctx.fillStyle = '#a16207';
        ctx.beginPath(); ctx.ellipse(s * 44, -s * 18 - jawOpen * 4, s * 10, s * 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(s * 42, -s * 12 + jawOpen * 7, s * 9, s * 4.5, 0, 0, Math.PI * 2); ctx.fill();
        // Nose & eye
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(s * 50, -s * 20 - jawOpen * 3, s * 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(s * 34, -s * 25, s * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };

      return {
        getFocalPoint: () => lastFocal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const cues = audio.cues;
          const bearCount = Math.max(1, Math.min(4, Math.round(Number(custom.bearCount ?? 2))));
          const salmonSurge = Number(custom.salmonSurge ?? 1.15);
          const flow = Number(custom.riverFlow ?? 1.0);
          const theme = String(custom.seasonTheme ?? 'alaskan-gold');
          const pineLayers = Math.round(Number(custom.pineLayers ?? 3));
          const foam = Number(custom.splashFoam ?? 0.9);

          let sky0 = '#1e293b', sky1 = '#f59e0b', pine = '#14532d', water = '#0284c7', fur = '#5c3a21';
          if (theme === 'emerald-mist') { sky0 = '#0f2922'; sky1 = '#5eead4'; pine = '#064e3b'; water = '#0d9488'; fur = '#451a03'; }
          else if (theme === 'sunset-canyon') { sky0 = '#2e1065'; sky1 = '#fb7185'; pine = '#4c1d95'; water = '#0369a1'; fur = '#3b1d12'; }
          else if (theme === 'midnight-aurora') { sky0 = '#020617'; sky1 = '#2dd4bf'; pine = '#0f172a'; water = '#0e7490'; fur = '#271a14'; }
          sky0 = tintHexWithRgb(sky0, palette.bgRgb, 0.3);
          sky1 = tintHexWithRgb(sky1, palette.primaryRgb, 0.25 + cues.phrasePulse * 0.16);
          water = tintHexWithRgb(water, palette.secondaryRgb, 0.22 + cues.bassPulse * 0.15);

          const sg = ctx.createLinearGradient(0, 0, 0, height * 0.6);
          sg.addColorStop(0, sky0); sg.addColorStop(1, sky1);
          ctx.fillStyle = sg; ctx.fillRect(0, 0, width, height);

          // Layered Charley Harper geometric pine mountains
          for (let l = 0; l < pineLayers; l++) {
            const baseY = height * (0.44 + l * 0.055);
            ctx.fillStyle = pine;
            ctx.globalAlpha = 0.5 + l * 0.16;
            const trees = 10 + l * 4;
            for (let i = 0; i <= trees; i++) {
              const tx = (i / trees) * width;
              const th = height * (0.14 - l * 0.02 + ((i * 7 + l) % 3) * 0.025);
              ctx.beginPath(); ctx.moveTo(tx, baseY - th); ctx.lineTo(tx + 36, baseY); ctx.lineTo(tx - 36, baseY); ctx.closePath(); ctx.fill();
            }
          }
          ctx.globalAlpha = 1;

          // Cliff ledge & cascading turquoise waterfall
          const cliffY = height * 0.44;
          const riverY = height * 0.72;
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, cliffY, width, riverY - cliffY);
          const fw = width * 0.42;
          const fx = width * 0.5 - fw * 0.5;
          ctx.fillStyle = water;
          ctx.fillRect(fx, cliffY, fw, riverY - cliffY);
          // Animated whitewater foam ribbons
          ctx.strokeStyle = 'rgba(240, 249, 255, 0.58)';
          ctx.lineWidth = 4;
          ctx.setLineDash([24, 20]);
          ctx.lineDashOffset = -sceneTime * 190 * flow * params.speed;
          for (let i = 0; i < 6; i++) {
            const rx = fx + ((i + 0.5) / 6) * fw;
            ctx.beginPath(); ctx.moveTo(rx, cliffY); ctx.lineTo(rx, riverY); ctx.stroke();
          }
          ctx.setLineDash([]);

          // Lower churning river basin
          ctx.fillStyle = water;
          ctx.fillRect(0, riverY, width, height - riverY);
          if (foam > 0.05) {
            ctx.fillStyle = `rgba(240,249,255,${0.32 * foam})`;
            for (let i = 0; i < 9; i++) {
              const bx = fx + (i / 8) * fw;
              const rr = 14 + Math.sin(sceneTime * 5 + i) * 6 + audio.bass * 12;
              ctx.beginPath(); ctx.arc(bx, riverY, rr, 0, Math.PI * 2); ctx.fill();
            }
          }

          // Spawn salmon leaps directly from bassHit / midHit / phraseHit / click!
          spawnTimer -= dt * salmonSurge;
          if (pointer.justClicked || cues.phraseHit) {
            fish.push({
              x0: pointer.justClicked ? pointer.x : 0.5,
              y0: 0.74,
              x1: 0.5 + cues.orientationSign * 0.22,
              y1: 0.43,
              t: 0, dur: 1.0, arc: 0.28, gold: true,
            });
          } else if (cues.bassHit || cues.midHit || spawnTimer <= 0 || (beatTriggered && fish.length < 8)) {
            spawnTimer = 0.85;
            fish.push({
              x0: 0.34 + Math.random() * 0.32,
              y0: 0.74,
              x1: Math.max(0.22, Math.min(0.78, 0.5 + cues.orientationAngle * 0.24 + (Math.random() - 0.5) * 0.16)),
              y1: 0.42,
              t: 0,
              dur: 0.92 + Math.random() * 0.38,
              arc: 0.22 + audio.energy * 0.14,
              gold: cues.trebleHit,
            });
          }

          // Render articulated bears perched on flanking boulders
          const bearSlots: Array<{ x: number; y: number; face: 1 | -1 }> = [
            { x: 0.24, y: 0.48, face: 1 },
            { x: 0.76, y: 0.48, face: -1 },
            { x: 0.14, y: 0.68, face: 1 },
            { x: 0.86, y: 0.68, face: -1 },
          ];
          const bScale = Math.min(width, height) * 0.0014 * params.scale;
          for (let i = 0; i < bearCount; i++) {
            const bs = bearSlots[i];
            const bx = bs.x * width, by = bs.y * height;
            ctx.fillStyle = '#475569';
            ctx.beginPath(); ctx.ellipse(bx, by + bScale * 38, bScale * 58, bScale * 26, 0, 0, Math.PI * 2); ctx.fill();
            const excite = audio.beatPulse * 0.75 + Math.max(0, Math.sin(sceneTime * 2.5 + i)) * 0.35;
            drawBear(ctx, bx, by - audio.bass * 6, bScale, bs.face, excite, excite, fur);
          }

          // Update & draw leaping salmon in parabolic arcs!
          for (let i = fish.length - 1; i >= 0; i--) {
            const s = fish[i];
            s.t += (dt / s.dur) * params.speed;
            if (s.t >= 1) { fish.splice(i, 1); continue; }
            const u = s.t;
            const px = (s.x0 + (s.x1 - s.x0) * u) * width;
            const py = (s.y0 + (s.y1 - s.y0) * u - Math.sin(u * Math.PI) * s.arc) * height;
            const vx = (s.x1 - s.x0) * width;
            const vy = (s.y1 - s.y0 - Math.cos(u * Math.PI) * Math.PI * s.arc) * height;
            const ang = Math.atan2(vy, vx);
            if (i === 0) lastFocal = { x: px / width, y: py / height, color: '#fb7185', label: 'Leaping Salmon' };

            ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
            ctx.fillStyle = s.gold ? '#facc15' : '#fb7185';
            ctx.beginPath(); ctx.ellipse(0, 0, 20, 7.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-28, -9); ctx.lineTo(-28, 9); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.arc(12, -2, 2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        },
      };
    },
  },

  // =========================================================================
  // 8. Kaiten Conveyor-Belt Sushi Restaurant (Part 3 of Koi -> Bear -> Sushi!)
  // =========================================================================
  {
    meta: {
      id: 'life-sushi-conveyor',
      name: 'Conveyor-Belt Sushi Bar',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Overhead Wes Anderson diorama of a lively Kaiten sushi restaurant: slatted wooden conveyor belt gliding colorful geometric sushi plates past bustling chefs and chopstick-reaching diners!',
      tags: ['sushi', 'conveyor-belt', 'restaurant', 'tokyo', 'slice-of-life', 'interactive'],
      energyRange: [0.08, 0.95],
      bestFor: ['upbeat swing', 'fun grooves', 'koi-to-sushi finale', 'concert crowd pleaser'],
      interactionHint: 'Click the belt to have the head chef serve a sparkling Golden Salmon Toro plate!',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.08, bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'plateCount', label: 'Sushi Plates', min: 8, max: 36, step: 1, default: 20 },
        { type: 'range', key: 'beltSpeed', label: 'Belt Speed', min: 0.2, max: 2.4, step: 0.05, default: 1.0 },
        { type: 'range', key: 'dinerCount', label: 'Diners', min: 4, max: 14, step: 1, default: 10 },
        { type: 'range', key: 'chefHustle', label: 'Chef Speed', min: 0.2, max: 2.0, step: 0.05, default: 1.0 },
        {
          type: 'select',
          key: 'barStyle',
          label: 'Theme',
          default: 'tokyo-wood',
          options: [
            { value: 'tokyo-wood', label: 'Tokyo' },
            { value: 'neon-izakaya', label: 'Izakaya' },
            { value: 'pastel-bento', label: 'Bento' },
            { value: 'midnight-omakase', label: 'Omakase' },
          ],
        },
        { type: 'toggle', key: 'showLanterns', label: 'Paper Lanterns', default: true },
      ],
    },
    create2D: () => {
      const kinds = ['salmon', 'tuna', 'tamago', 'maki', 'ebi', 'tea'] as const;
      const plates = Array.from({ length: 36 }, (_, i) => ({
        u: i / 36,
        kind: kinds[i % kinds.length] as string,
        rim: ['#fb7185', '#ef4444', '#facc15', '#10b981', '#f97316', '#38bdf8'][i % 6],
        gold: false,
      }));
      let goldFlash = 0;
      let smoothBeltDir = 1;
      let beltU = 0;

      // Sample rounded-rectangle conveyor track position & tangent
      const sampleTrack = (u: number, w: number, h: number): [number, number] => {
        const t = ((u % 1) + 1) % 1;
        const bx = w * 0.16, bw = w * 0.68, by = h * 0.26, bh = h * 0.48;
        const perim = 2 * (bw + bh);
        let d = t * perim;
        if (d < bw) return [bx + d, by];
        d -= bw;
        if (d < bh) return [bx + bw, by + d];
        d -= bh;
        if (d < bw) return [bx + bw - d, by + bh];
        d -= bw;
        return [bx, by + bh - d];
      };

      const drawSushi = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kind: string, rim: string, gold: boolean) => {
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = gold ? '#fde047' : '#f8fafc';
        ctx.strokeStyle = gold ? '#d97706' : rim;
        ctx.lineWidth = gold ? 4 : 3;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (kind === 'salmon' || kind === 'tuna' || kind === 'ebi') {
          ctx.fillStyle = kind === 'salmon' ? '#fb923c' : kind === 'tuna' ? '#e11d48' : '#f43f5e';
          ctx.beginPath(); ctx.roundRect(-r * 0.58, -r * 0.26, r * 1.16, r * 0.52, 5); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(-r * 0.35, -r * 0.24); ctx.lineTo(-r * 0.15, r * 0.24);
          ctx.moveTo(0, -r * 0.24); ctx.lineTo(r * 0.2, r * 0.24); ctx.stroke();
        } else if (kind === 'tamago') {
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.roundRect(-r * 0.52, -r * 0.28, r * 1.04, r * 0.56, 4); ctx.fill();
          ctx.fillStyle = '#14532d';
          ctx.fillRect(-r * 0.14, -r * 0.29, r * 0.28, r * 0.58);
        } else if (kind === 'maki') {
          for (const dx of [-r * 0.32, r * 0.32]) {
            ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(dx, 0, r * 0.28, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(dx, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.arc(dx, 0, r * 0.11, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          ctx.fillStyle = '#065f46'; ctx.beginPath(); ctx.arc(0, 0, r * 0.44, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#34d399'; ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      };

      return {
        getFocalPoint: () => ({ x: 0.5, y: 0.5, color: '#fb923c', label: 'Head Sushi Chef' }),
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const cues = audio.cues;
          const plateCount = Math.max(8, Math.min(36, Math.round(Number(custom.plateCount ?? 20))));
          const beltSpeed = Number(custom.beltSpeed ?? 1.0);
          const dinerCount = Math.max(4, Math.min(14, Math.round(Number(custom.dinerCount ?? 10))));
          const hustle = Number(custom.chefHustle ?? 1.0);
          const style = String(custom.barStyle ?? 'tokyo-wood');
          const lanterns = Boolean(custom.showLanterns ?? true);

          let floor = '#241a15', counter = '#a16207', island = '#2f241d', belt = '#44403c', lantern = '#ef4444';
          if (style === 'neon-izakaya') { floor = '#100a1c'; counter = '#581c87'; island = '#1e1b4b'; belt = '#334155'; lantern = '#f43f5e'; }
          else if (style === 'pastel-bento') { floor = '#f2e8d5'; counter = '#e07a5f'; island = '#3d5a80'; belt = '#293241'; lantern = '#f59e0b'; }
          else if (style === 'midnight-omakase') { floor = '#090b10'; counter = '#52525b'; island = '#18181b'; belt = '#27272a'; lantern = '#f5b951'; }
          floor = tintHexWithRgb(floor, palette.bgRgb, 0.35);
          counter = tintHexWithRgb(counter, palette.primaryRgb, 0.22 + cues.midPulse * 0.12);
          lantern = tintHexWithRgb(lantern, palette.accentRgb, 0.28 + cues.treblePulse * 0.2);

          ctx.fillStyle = floor; ctx.fillRect(0, 0, width, height);

          if (pointer.justClicked || cues.phraseHit) {
            plates[0].gold = true;
            plates[0].kind = 'salmon';
            goldFlash = 1;
          }
          goldFlash = Math.max(0, goldFlash - dt * 1.4);
          smoothBeltDir += (cues.orientationSign - smoothBeltDir) * Math.min(1, dt * 1.5);
          beltU = (beltU + dt * 0.055 * beltSpeed * smoothBeltDir * params.speed + 10) % 1;

          // Wooden slatted outer conveyor bar counter
          const bx = width * 0.16, bw = width * 0.68, by = height * 0.26, bh = height * 0.48;
          ctx.strokeStyle = counter;
          ctx.lineWidth = 76;
          ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 38); ctx.stroke();

          // Dark moving conveyor track lane
          ctx.strokeStyle = belt;
          ctx.lineWidth = 44;
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 32); ctx.stroke();

          // Animated moving wooden belt slats
          ctx.strokeStyle = 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 40;
          ctx.setLineDash([4, 24]);
          ctx.lineDashOffset = -sceneTime * 110 * beltSpeed * params.speed;
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 32); ctx.stroke();
          ctx.setLineDash([]);

          // Central chef island
          ctx.fillStyle = island;
          ctx.beginPath(); ctx.roundRect(bx + 36, by + 36, bw - 72, bh - 72, 24); ctx.fill();

          // Two animated sushi chefs slicing & placing plates to the beat
          for (let c = 0; c < 2; c++) {
            const cx = width * (0.36 + c * 0.28);
            const cy = height * 0.5 + Math.sin(sceneTime * 4.5 * hustle + c * 2) * 5;
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f3d2b3';
            ctx.beginPath(); ctx.arc(cx, cy - 2, 16, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = c === 0 ? '#dc2626' : '#2563eb';
            ctx.fillRect(cx - 17, cy - 8, 34, 6);
            // Moving chopping knife / hand
            const chop = Math.abs(Math.sin(sceneTime * 8 * hustle + c)) * 10;
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(cx - 34, cy - 6 - chop, 22, 5);
          }

          // Update & draw colorful handcrafted sushi plates gliding smoothly along the audio-cued belt
          for (let i = 0; i < plateCount; i++) {
            const p = plates[i];
            p.u = (i / plateCount + beltU) % 1;
            const [px, py] = sampleTrack(p.u, width, height);
            drawSushi(ctx, px, py, p.gold ? 20 + goldFlash * 4 : 16, p.kind, p.rim, p.gold);
          }

          // Perimeter counter diners with bobbing heads & reaching chopsticks
          for (let i = 0; i < dinerCount; i++) {
            const u = (i / dinerCount + 0.04) % 1;
            const [dx, dy] = sampleTrack(u, width, height);
            // Push radially outside belt
            const cx = width * 0.5, cy = height * 0.5;
            const ang = Math.atan2(dy - cy, dx - cx);
            const px = dx + Math.cos(ang) * 56;
            const py = dy + Math.sin(ang) * 56;
            const bob = Math.abs(Math.sin(sceneTime * 3.8 + i)) * (2 + audio.beatPulse * 5);
            ctx.fillStyle = ['#0f766e', '#be123c', '#2563eb', '#b45309', '#7c3aed'][i % 5];
            ctx.beginPath(); ctx.arc(px, py - bob, 18, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1e293b';
            ctx.beginPath(); ctx.arc(px, py - bob - 2, 12, 0, Math.PI * 2); ctx.fill();
            // Chopsticks reaching toward passing plate on mid/treble cues
            if ((cues.midPulse > 0.35 || cues.treblePulse > 0.45) && i % 3 === cues.barBeat % 3) {
              ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(dx, dy); ctx.stroke();
            }
          }

          // Corner glowing red paper izakaya lanterns
          if (lanterns) {
            for (const [lx, ly] of [[width * 0.08, height * 0.14], [width * 0.92, height * 0.14], [width * 0.08, height * 0.86], [width * 0.92, height * 0.86]]) {
              ctx.save();
              ctx.fillStyle = lantern;
              ctx.shadowColor = lantern;
              ctx.shadowBlur = 22 + audio.energy * 20;
              ctx.beginPath(); ctx.ellipse(lx, ly + Math.sin(sceneTime * 2 + lx) * 4, 18, 24, 0, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }
          }
        },
      };
    },
  },

  // =========================================================================
  // 9. Twilight Boardwalk Ferris Pier
  // =========================================================================
  {
    meta: {
      id: 'life-ferris-pier',
      name: 'Twilight Boardwalk Pier',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Symmetrical coastal boardwalk pier with an illuminated spinning Ferris wheel, swinging pastel gondolas, twinkling string bulbs, water reflections, and click-triggered twilight fireworks.',
      tags: ['ferris-wheel', 'pier', 'boardwalk', 'twilight', 'reflection', 'slice-of-life'],
      energyRange: [0.08, 0.95],
      bestFor: ['encore', 'waltz', 'finale', 'romantic jazz'],
      interactionHint: 'Click the twilight sky to burst a firework reflected in the ocean below!',
      defaultParams: { palette: 'neon-tokyo', trail: 0.16, bloom: 0.6 },
      customParams: [
        { type: 'range', key: 'gondolaCount', label: 'Gondolas', min: 8, max: 24, step: 2, default: 16 },
        { type: 'range', key: 'wheelSpeed', label: 'Wheel Speed', min: 0.1, max: 2.0, step: 0.05, default: 0.65 },
        { type: 'range', key: 'waterReflect', label: 'Water Shimmer', min: 0, max: 1.5, step: 0.05, default: 1.0 },
        {
          type: 'select',
          key: 'pierTheme',
          label: 'Twilight',
          default: 'pastel-twilight',
          options: [
            { value: 'pastel-twilight', label: 'Pastel' },
            { value: 'vintage-carnival', label: 'Carnival' },
            { value: 'moonlit-indigo', label: 'Indigo' },
          ],
        },
        { type: 'range', key: 'fireworks', label: 'Fireworks', min: 0, max: 1.5, step: 0.05, default: 0.7 },
        { type: 'toggle', key: 'coasterCars', label: 'Pier Lights', default: true },
      ],
    },
    create2D: () => {
      interface Spark { x: number; y: number; vx: number; vy: number; life: number; col: string }
      const sparks: Spark[] = [];
      const burst = (x: number, y: number) => {
        const col = ['#f43f5e', '#facc15', '#38bdf8', '#c084fc'][Math.floor(Math.random() * 4)];
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2;
          const sp = 70 + Math.random() * 140;
          sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.2, col });
        }
      };
      return {
        getFocalPoint: () => ({ x: 0.5, y: 0.42, color: '#f5b951', label: 'Ferris Wheel' }),
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const cues = audio.cues;
          const gondolas = Math.round(Number(custom.gondolaCount ?? 16));
          const wSpd = Number(custom.wheelSpeed ?? 0.65);
          const reflect = Number(custom.waterReflect ?? 1.0);
          const theme = String(custom.pierTheme ?? 'pastel-twilight');
          const fw = Number(custom.fireworks ?? 0.7);
          const pierLights = Boolean(custom.coasterCars ?? true);

          const horizon = height * 0.68;
          const skies: Record<string, [string, string, string]> = {
            'pastel-twilight': ['#1e1b4b', '#be185d', '#0f172a'],
            'vintage-carnival': ['#1c1917', '#b45309', '#0c0a09'],
            'moonlit-indigo': ['#020617', '#1d4ed8', '#020617'],
          };
          const [raw0, raw1, raw2] = skies[theme] ?? skies['pastel-twilight'];
          const s0 = tintHexWithRgb(raw0, palette.bgRgb, 0.35);
          const s1 = tintHexWithRgb(raw1, palette.primaryRgb, 0.25 + cues.phrasePulse * 0.16);
          const w0 = tintHexWithRgb(raw2, palette.secondaryRgb, 0.25);
          const sg = ctx.createLinearGradient(0, 0, 0, horizon);
          sg.addColorStop(0, s0); sg.addColorStop(1, s1);
          ctx.fillStyle = sg; ctx.fillRect(0, 0, width, horizon);
          ctx.fillStyle = w0; ctx.fillRect(0, horizon, width, height - horizon);

          if (pointer.justClicked || cues.trebleHit || cues.phraseHit || (beatTriggered && fw > 0.6 && Math.random() < 0.25)) {
            burst(pointer.justClicked ? pointer.x * width : width * (0.18 + Math.random() * 0.64),
                  pointer.justClicked ? Math.min(horizon - 40, pointer.y * height) : height * (0.14 + Math.random() * 0.28));
          }

          // Illuminated Ferris Wheel
          const cx = width * 0.5;
          const cy = height * 0.42;
          const r = Math.min(width, height) * 0.24 * params.scale;
          ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - r * 0.55, horizon); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.55, horizon); ctx.stroke();

          ctx.save(); ctx.translate(cx, cy);
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(253,230,138,0.55)'; ctx.lineWidth = 1.5;
          for (let i = 0; i < gondolas; i++) {
            const a = (i / gondolas) * Math.PI * 2 + sceneTime * wSpd * 0.6 * params.speed;
            const gx = Math.cos(a) * r, gy = Math.sin(a) * r;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(gx, gy); ctx.stroke();
            ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#38bdf8';
            ctx.beginPath(); ctx.roundRect(gx - 7, gy, 14, 12, 4); ctx.fill();
          }
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(0, 0, 12 + audio.beatPulse * 6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          // Boardwalk pier deck & string bulbs
          ctx.fillStyle = '#1f1612';
          ctx.fillRect(0, horizon - 10, width, 16);
          if (pierLights) {
            for (let x = 24; x < width; x += 38) {
              ctx.fillStyle = (((Math.floor(x / 38) + cues.beatCount) % 2) === 0) ? '#fde68a' : palette.primary;
              ctx.beginPath(); ctx.arc(x, horizon - 12, 3.5 + cues.treblePulse * 1.5, 0, Math.PI * 2); ctx.fill();
            }
          }

          // Water shimmering reflections
          if (reflect > 0.05) {
            for (let y = horizon + 12; y < height; y += 10) {
              const w = Math.max(40, r * (1.2 - (y - horizon) / (height - horizon)));
              const sh = Math.sin(y * 0.25 + sceneTime * 4) * 16;
              ctx.fillStyle = `rgba(253, 224, 71, ${0.14 * reflect * (1 - (y - horizon) / (height - horizon))})`;
              ctx.fillRect(cx - w + sh, y, w * 2, 4);
            }
          }

          // Fireworks particles
          for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.life -= dt * 0.9;
            if (sp.life <= 0) { sparks.splice(i, 1); continue; }
            sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 80 * dt;
            ctx.fillStyle = sp.col;
            ctx.globalAlpha = sp.life;
            ctx.beginPath(); ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        },
      };
    },
  },

  // =========================================================================
  // 10. Victorian Botanical Greenhouse Conservatory
  // =========================================================================
  {
    meta: {
      id: 'life-greenhouse-conservatory',
      name: 'Victorian Conservatory',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Iron-and-glass Victorian domed conservatory filled with swaying geometric ferns, misting puffs, golden pollen, and fluttering butterflies drawn to blooming orchids.',
      tags: ['greenhouse', 'botanical', 'butterflies', 'victorian', 'plants', 'slice-of-life'],
      energyRange: [0.05, 0.85],
      bestFor: ['chamber jazz', 'flute', 'ballads', 'serene outro'],
      interactionHint: 'Click anywhere to bloom a glowing orchid that attracts nearby butterflies!',
      defaultParams: { palette: 'emerald-smoke', trail: 0.14, bloom: 0.5 },
      customParams: [
        { type: 'range', key: 'butterflyCount', label: 'Butterflies', min: 4, max: 24, step: 1, default: 12 },
        { type: 'range', key: 'foliageDensity', label: 'Foliage', min: 0.3, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'mistCycle', label: 'Mist Sprayers', min: 0, max: 1.5, step: 0.05, default: 0.7 },
        {
          type: 'select',
          key: 'glassStyle',
          label: 'Glass Mood',
          default: 'emerald-victorian',
          options: [
            { value: 'emerald-victorian', label: 'Emerald' },
            { value: 'botanical-pastel', label: 'Pastel' },
            { value: 'moon-orchid', label: 'Moonlit' },
          ],
        },
        { type: 'toggle', key: 'rainOnGlass', label: 'Sunlit Rays', default: true },
        { type: 'range', key: 'pollenGlow', label: 'Pollen Dust', min: 0, max: 1.5, step: 0.05, default: 0.85 },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1899);
      const bugs = Array.from({ length: 24 }, (_, i) => ({
        x: 0.15 + rand() * 0.7,
        y: 0.25 + rand() * 0.55,
        vx: (rand() - 0.5) * 0.08,
        vy: (rand() - 0.5) * 0.08,
        col: ['#fde047', '#fb7185', '#38bdf8', '#c084fc'][i % 4],
        phase: rand() * Math.PI * 2,
      }));
      const orchids: Array<{ x: number; y: number; r: number }> = [
        { x: 0.3, y: 0.76, r: 1 }, { x: 0.7, y: 0.76, r: 1 },
      ];
      return {
        getFocalPoint: () => ({ x: bugs[0].x, y: bugs[0].y, color: '#fde047', label: 'Lead Butterfly' }),
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const cues = audio.cues;
          const bugCount = Math.round(Number(custom.butterflyCount ?? 12));
          const foliage = Number(custom.foliageDensity ?? 1.0);
          const mistAmt = Number(custom.mistCycle ?? 0.7);
          const style = String(custom.glassStyle ?? 'emerald-victorian');
          const rays = Boolean(custom.rainOnGlass ?? true);
          const pollen = Number(custom.pollenGlow ?? 0.85);

          let bg = '#07221d', iron = '#0f3d33', leaf1 = '#10b981', leaf2 = '#047857';
          if (style === 'botanical-pastel') { bg = '#1e3a38'; iron = '#406a65'; leaf1 = '#5eead4'; leaf2 = '#2dd4bf'; }
          else if (style === 'moon-orchid') { bg = '#090d1e'; iron = '#1e293b'; leaf1 = '#0d9488'; leaf2 = '#312e81'; }
          bg = tintHexWithRgb(bg, palette.bgRgb, 0.35);
          leaf1 = tintHexWithRgb(leaf1, palette.primaryRgb, 0.25 + cues.midPulse * 0.14);

          ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);

          if (pointer.justClicked || cues.midHit) {
            const ox = pointer.justClicked ? pointer.x : (0.15 + Math.random() * 0.7);
            const oy = pointer.justClicked ? pointer.y : (0.55 + Math.random() * 0.28);
            orchids.push({ x: ox, y: oy, r: 0.1 });
            if (orchids.length > 8) orchids.shift();
          }

          // Glass dome curved Victorian iron ribs
          ctx.strokeStyle = iron; ctx.lineWidth = 4;
          for (let i = 0; i <= 8; i++) {
            const u = i / 8;
            ctx.beginPath();
            ctx.moveTo(width * 0.5, 0);
            ctx.quadraticCurveTo(width * (u * 1.15 - 0.075), height * 0.35, width * u, height);
            ctx.stroke();
          }
          for (let y = 0.22; y < 0.85; y += 0.2) {
            ctx.beginPath(); ctx.moveTo(0, height * y); ctx.lineTo(width, height * y); ctx.stroke();
          }

          if (rays) {
            ctx.fillStyle = 'rgba(254, 243, 199, 0.07)';
            for (let i = 0; i < 3; i++) {
              const bx = width * (0.18 + i * 0.28);
              ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 120, 0); ctx.lineTo(bx - 40, height); ctx.lineTo(bx - 160, height); ctx.closePath(); ctx.fill();
            }
          }

          // Swaying palm fronds & giant monstera silhouettes
          const leaves = Math.round(12 * foliage);
          for (let i = 0; i < leaves; i++) {
            const x = (i / Math.max(1, leaves - 1)) * width;
            const sway = Math.sin(sceneTime * 1.1 + i * 0.9) * (10 + audio.lowMid * 18);
            ctx.save(); ctx.translate(x, height);
            ctx.fillStyle = i % 2 === 0 ? leaf1 : leaf2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-34 + sway, -height * 0.18, sway * 1.6, -height * (0.28 + (i % 3) * 0.08));
            ctx.quadraticCurveTo(34 + sway, -height * 0.18, 0, 0);
            ctx.fill();
            ctx.restore();
          }

          // Blooming glowing orchids
          for (const oc of orchids) {
            oc.r = Math.min(1, oc.r + dt * 2.2);
            const ox = oc.x * width, oy = oc.y * height;
            ctx.save(); ctx.translate(ox, oy);
            ctx.fillStyle = '#f472b6';
            for (let p = 0; p < 5; p++) {
              ctx.rotate((Math.PI * 2) / 5);
              ctx.beginPath(); ctx.ellipse(12 * oc.r, 0, 11 * oc.r, 6 * oc.r, 0, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(0, 0, 5 * oc.r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }

          // Mist haze puffs & golden pollen motes
          if (mistAmt > 0.05) {
            ctx.fillStyle = `rgba(236, 253, 245, ${0.08 * mistAmt * (0.5 + audio.treble * 0.7)})`;
            for (let i = 0; i < 4; i++) {
              ctx.beginPath(); ctx.arc(width * (0.2 + i * 0.2), height * 0.78 + Math.sin(sceneTime + i) * 14, 90, 0, Math.PI * 2); ctx.fill();
            }
          }
          const motes = Math.round(28 * pollen);
          ctx.fillStyle = 'rgba(253, 230, 138, 0.55)';
          for (let i = 0; i < motes; i++) {
            const mx = ((i * 0.13 + sceneTime * 0.015) % 1) * width;
            const my = ((i * 0.27 - sceneTime * 0.02 + 10) % 1) * height;
            ctx.beginPath(); ctx.arc(mx, my, 2, 0, Math.PI * 2); ctx.fill();
          }

          // Fluttering geometric butterflies drawn toward nearest bloomed orchid
          for (let i = 0; i < bugCount; i++) {
            const b = bugs[i];
            const target = orchids[i % orchids.length];
            b.vx += ((target.x - b.x) * 0.22 + (Math.random() - 0.5) * 0.12) * dt;
            b.vy += ((target.y - b.y) * 0.22 + (Math.random() - 0.5) * 0.12) * dt;
            b.vx *= 0.985; b.vy *= 0.985;
            b.x = Math.max(0.06, Math.min(0.94, b.x + b.vx * dt * 1.4));
            b.y = Math.max(0.12, Math.min(0.88, b.y + b.vy * dt * 1.4));
            const flap = 0.25 + 0.75 * Math.abs(Math.sin(sceneTime * 12 + b.phase));
            ctx.save(); ctx.translate(b.x * width, b.y * height); ctx.fillStyle = b.col;
            ctx.beginPath(); ctx.ellipse(-7 * flap, 0, 8 * flap, 5, -0.35, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(7 * flap, 0, 8 * flap, 5, 0.35, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        },
      };
    },
  },
];
