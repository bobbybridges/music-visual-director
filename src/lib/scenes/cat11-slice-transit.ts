import type { FocalPoint, SceneDefinition } from '../types';
import { mulberry32, tintHexWithRgb } from './helpers2d';

// Stylized geometric person helper used across Slice of Life urban scenes
function drawPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  coat: string,
  hatColor: string,
  skin: string,
  bob: number,
  hatType: number,
  action: 'idle' | 'headphones' | 'paper' | 'umbrella' | 'sax' | 'coffee' | 'cello',
  accent: string,
  time: number,
  beat: number,
): void {
  const s = scale;
  const hy = y - s * 46 - bob;
  ctx.save();

  // Legs tapping softly to the beat
  const tap = Math.sin(time * 9 + x * 0.1) * beat * s * 2.5;
  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(x - s * 5.5, y - s * 14, s * 4, s * 14);
  ctx.fillRect(x + s * 1.5, y - s * 14 - Math.max(0, tap), s * 4, s * 14);

  // Mid-century tailored coat trapezoid
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - s * 8.5, y - s * 38 - bob * 0.6);
  ctx.lineTo(x + s * 8.5, y - s * 38 - bob * 0.6);
  ctx.lineTo(x + s * 11, y - s * 13);
  ctx.lineTo(x - s * 11, y - s * 13);
  ctx.closePath();
  ctx.fill();

  // Collar / scarf stripe
  ctx.fillStyle = accent;
  ctx.fillRect(x - s * 5, y - s * 38 - bob * 0.6, s * 10, s * 3.5);

  // Head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(x, hy, s * 7.2, 0, Math.PI * 2);
  ctx.fill();

  // Hats (Wes Anderson geometric silhouettes!)
  ctx.fillStyle = hatColor;
  if (hatType === 0) {
    // Beret
    ctx.beginPath();
    ctx.ellipse(x - s * 1.5, hy - s * 6, s * 9, s * 3.8, -0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatType === 1) {
    // Bowler / fedora
    ctx.fillRect(x - s * 10, hy - s * 5.2, s * 20, s * 2.5);
    ctx.beginPath();
    ctx.roundRect(x - s * 6, hy - s * 12, s * 12, s * 7.5, [s * 4, s * 4, 0, 0]);
    ctx.fill();
  } else if (hatType === 2) {
    // Beanie / knit cap
    ctx.beginPath();
    ctx.arc(x, hy - s * 2.2, s * 7.6, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, hy - s * 10.5, s * 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Hair bob
    ctx.beginPath();
    ctx.arc(x, hy - s * 1, s * 8.1, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
  }

  // Distinct animated musical props/actions
  if (action === 'headphones') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = s * 2.2;
    ctx.beginPath();
    ctx.arc(x, hy, s * 8.2, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(x - s * 9.5, hy - s * 3, s * 3.4, s * 6);
    ctx.fillRect(x + s * 6.1, hy - s * 3, s * 3.4, s * 6);
  } else if (action === 'paper') {
    ctx.fillStyle = '#f3ede0';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.8;
    const flutter = Math.sin(time * 2.2 + x) * s * 1.2;
    ctx.save();
    ctx.translate(x, y - s * 27 - bob * 0.5);
    ctx.rotate(flutter * 0.03);
    ctx.fillRect(-s * 9.5, -s * 7, s * 19, s * 13);
    ctx.strokeRect(-s * 9.5, -s * 7, s * 19, s * 13);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-s * 7, -s * 4.5, s * 14, s * 1.8);
    ctx.fillRect(-s * 7, -s * 1, s * 10, s * 1.4);
    ctx.fillRect(-s * 7, s * 2, s * 12, s * 1.4);
    ctx.restore();
  } else if (action === 'coffee') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x + s * 7.5, y - s * 28 - bob, s * 5, s * 7);
    ctx.fillStyle = accent;
    ctx.fillRect(x + s * 7.5, y - s * 25.5 - bob, s * 5, s * 2.2);
    // Tiny rising steam curl
    const st = (time * 0.9 + x * 0.1) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${(1 - st) * 0.55})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x + s * 10, y - s * (30 + st * 14) - bob, s * 2, 0, Math.PI);
    ctx.stroke();
  } else if (action === 'sax') {
    ctx.strokeStyle = '#f5b951';
    ctx.lineWidth = s * 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + s * 4, hy + s * 3);
    ctx.lineTo(x + s * 12, y - s * 24 - bob * 0.6);
    ctx.quadraticCurveTo(x + s * 16, y - s * 20 - bob * 0.6, x + s * 18, y - s * 28 - bob * 0.6);
    ctx.stroke();
    if (beat > 0.35) {
      ctx.strokeStyle = `rgba(245,185,81,${beat * 0.7})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x + s * 19, y - s * 31 - bob * 0.6, s * (4 + (1 - beat) * 10), 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (action === 'cello') {
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.ellipse(x - s * 11, y - s * 16, s * 6.5, s * 11, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5b951';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - s * 9, y - s * 40);
    ctx.lineTo(x - s * 12, y - s * 4);
    ctx.stroke();
  } else if (action === 'umbrella') {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = s * 1.8;
    ctx.beginPath();
    ctx.moveTo(x + s * 9, y - s * 26);
    ctx.lineTo(x + s * 9, y);
    ctx.stroke();
  }

  ctx.restore();
}

export const CAT11_SLICE_TRANSIT: SceneDefinition[] = [
  // =========================================================================
  // 1. Midnight Jazz Subway Car (Hero Story-Chain Starter!)
  // =========================================================================
  {
    meta: {
      id: 'life-subway-car',
      name: 'Midnight Jazz Subway Car',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Symmetrical Wes Anderson cutaway of a vintage subway car rushing through a lit tiled tunnel. Diverse geometric passengers groove, read, play pocket horn, and board at stations while one Featured Traveler is tracked for seamless Follow-Zoom handoff!',
      tags: ['subway', 'wes-anderson', 'passengers', 'slice-of-life', 'story', 'interactive'],
      energyRange: [0.05, 0.95],
      bestFor: ['story opener', 'swing groove', 'walking bass', 'concert centerpiece'],
      interactionHint: 'Click any passenger to make them the Featured Traveler · Click the doors to stop & board',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.08, bloom: 0.4 },
      customParams: [
        { type: 'range', key: 'passengerCount', label: 'Passengers', min: 4, max: 18, step: 1, default: 11 },
        { type: 'range', key: 'trainSpeed', label: 'Train Speed', min: 0, max: 2.5, step: 0.05, default: 1.15 },
        {
          type: 'select',
          key: 'stationMode',
          label: 'Route Mode',
          default: 'auto',
          options: [
            { value: 'auto', label: 'Auto Stops' },
            { value: 'cruising', label: 'Cruising' },
            { value: 'boarding', label: 'Boarding' },
            { value: 'express', label: 'Express' },
          ],
        },
        {
          type: 'select',
          key: 'lightingMood',
          label: 'Mood',
          default: 'wes-pastel',
          options: [
            { value: 'wes-pastel', label: 'Wes Pastel' },
            { value: 'midnight-noir', label: 'Noir' },
            { value: 'tokyo-amber', label: 'Tokyo' },
            { value: 'vintage-mint', label: 'Mint' },
          ],
        },
        { type: 'range', key: 'handleSway', label: 'Strap Sway', min: 0, max: 2, step: 0.05, default: 1.0 },
        { type: 'toggle', key: 'showFeaturedHalo', label: 'Follow Halo', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1972);
      const coats = ['#d97706', '#2563eb', '#be123c', '#0f766e', '#7c3aed', '#b45309', '#334155', '#0284c7', '#c2410c'];
      const hats = ['#1e293b', '#7f1d1d', '#064e3b', '#92400e', '#312e81'];
      const skins = ['#f3d2b3', '#d9a074', '#a66e46', '#f7e1cb', '#8d5524'];
      const actions: Array<'idle' | 'headphones' | 'paper' | 'umbrella' | 'sax' | 'coffee' | 'cello'> =
        ['headphones', 'paper', 'coffee', 'sax', 'cello', 'idle', 'umbrella'];

      interface Rider {
        x: number; // 0.08..0.92
        targetX: number;
        coat: string;
        hat: string;
        skin: string;
        hatType: number;
        action: typeof actions[number];
        scale: number;
        phase: number;
        state: 'riding' | 'leaving' | 'entering';
      }

      const riders: Rider[] = Array.from({ length: 18 }, (_, i) => ({
        x: 0.09 + ((i * 0.13 + rand() * 0.04) % 0.82),
        targetX: 0.09 + ((i * 0.13 + rand() * 0.04) % 0.82),
        coat: i === 0 ? '#eab308' : coats[i % coats.length],
        hat: i === 0 ? '#be123c' : hats[i % hats.length],
        skin: skins[i % skins.length],
        hatType: i === 0 ? 0 : i % 4,
        action: i === 0 ? 'headphones' : actions[i % actions.length],
        scale: 0.92 + rand() * 0.18,
        phase: rand() * Math.PI * 2,
        state: 'riding',
      }));

      let featuredIdx = 0;
      let doorOpen = 0;
      let tunnelX = 0;
      let manualBoarding = false;
      let smoothDir = 1;
      let lastFocal: FocalPoint = { x: 0.5, y: 0.62, color: '#eab308', label: 'Featured Traveler' };

      return {
        getFocalPoint: () => lastFocal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const cues = audio.cues;
          const count = Math.max(4, Math.min(18, Math.round(Number(custom.passengerCount ?? 11))));
          const speedSetting = Number(custom.trainSpeed ?? 1.15);
          const routeMode = String(custom.stationMode ?? 'auto');
          const mood = String(custom.lightingMood ?? 'wes-pastel');
          const strapSway = Number(custom.handleSway ?? 1.0);
          const showHalo = Boolean(custom.showFeaturedHalo ?? true);

          // Color themes blended harmonically with active palette & audio hue shift
          let wall = '#f2e8d5', lower = '#2c5d63', floor = '#1f2933', trim = '#d4a359', tunnel = '#0e141c', lamp = '#fff3c4';
          if (mood === 'midnight-noir') {
            wall = '#1e2430'; lower = '#11161f'; floor = '#090b10'; trim = '#c9a66b'; tunnel = '#05070c'; lamp = '#fde68a';
          } else if (mood === 'tokyo-amber') {
            wall = '#2f2118'; lower = '#5c2c16'; floor = '#17100c'; trim = '#f59e0b'; tunnel = '#0d0907'; lamp = '#fed7aa';
          } else if (mood === 'vintage-mint') {
            wall = '#d8e9e4'; lower = '#3a6b65'; floor = '#243533'; trim = '#e07a5f'; tunnel = '#102022'; lamp = '#fef9c3';
          }
          wall = tintHexWithRgb(wall, palette.primaryRgb, 0.14 + cues.midPulse * 0.1);
          lower = tintHexWithRgb(lower, palette.secondaryRgb, 0.22 + cues.bassPulse * 0.1);
          trim = tintHexWithRgb(trim, palette.accentRgb, 0.35 + cues.phrasePulse * 0.25);

          // Audio-cue station boarding & direction orientation
          const isBoarding =
            routeMode === 'boarding' ||
            manualBoarding ||
            (routeMode === 'auto' && (cues.energyState === 'quiet' || cues.phrasePulse > 0.65));
          smoothDir += (cues.orientationSign - smoothDir) * Math.min(1, dt * 1.4);
          const effectiveSpeed = isBoarding ? 0 : speedSetting * (routeMode === 'express' ? 1.85 : 1.0) * params.speed * (0.75 + audio.bass * 0.5);
          tunnelX = (tunnelX + effectiveSpeed * smoothDir * 520 * dt + 2400) % 240;
          doorOpen += ((isBoarding ? 1 : 0) - doorOpen) * Math.min(1, dt * 4.5);

          // Phrase-hit featured traveler spotlight swap
          if (cues.phraseHit && !manualBoarding) {
            featuredIdx = (featuredIdx + 1) % count;
          }

          // BPM-locked train suspension bounce
          const rattle = effectiveSpeed > 0.1
            ? Math.sin(cues.musicalTime * Math.PI * 2) * (1.2 + cues.bassPulse * 2.4)
            : 0;
          const floorY = height * 0.8 + rattle;
          const ceilY = height * 0.12 + rattle;
          const winTop = height * 0.24 + rattle;
          const winH = height * 0.34;
          const doorX = width * 0.5;
          const doorW = Math.min(width * 0.2, 220);

          // Click interaction: toggle door boarding OR select passenger as Featured Traveler
          if (pointer.justClicked) {
            const px = pointer.x * width;
            const py = pointer.y * height;
            if (Math.abs(px - doorX) < doorW * 0.55 && py > winTop - 20 && py < floorY) {
              manualBoarding = !manualBoarding;
            } else {
              let best = featuredIdx;
              let bestD = 90;
              for (let i = 0; i < count; i++) {
                const rx = riders[i].x * width;
                const ry = floorY - 56 * riders[i].scale;
                const d = Math.hypot(px - rx, py - ry);
                if (d < bestD) { bestD = d; best = i; }
              }
              featuredIdx = best;
            }
          }

          // Background tunnel seen through windows
          ctx.fillStyle = tunnel;
          ctx.fillRect(0, 0, width, height);

          // Passing tunnel columns & warm station tile bands
          for (let x = -tunnelX - 240; x < width + 240; x += 240) {
            ctx.fillStyle = isBoarding ? 'rgba(244, 224, 184, 0.16)' : 'rgba(255,255,255,0.06)';
            ctx.fillRect(x, winTop - 10, 26, winH + 20);
            ctx.fillStyle = 'rgba(245, 185, 81, 0.22)';
            ctx.fillRect(x + 90, winTop + winH * 0.28, 72, 10);
          }

          // Subway car upper interior wall frame around windows
          ctx.fillStyle = wall;
          ctx.fillRect(0, 0, width, winTop);
          ctx.fillRect(0, winTop + winH, width, floorY - (winTop + winH));
          // Vertical pillars dividing symmetrical windows
          const pillars = [0, 0.22, 0.39, 0.61, 0.78, 1.0];
          for (const u of pillars) {
            ctx.fillStyle = wall;
            ctx.fillRect(u * width - 16, winTop - 4, 32, winH + 8);
          }
          // Rounded brass window bezels
          ctx.strokeStyle = trim;
          ctx.lineWidth = 4;
          const winSegs: Array<[number, number]> = [
            [0.03, 0.19], [0.24, 0.37], [0.63, 0.76], [0.81, 0.97],
          ];
          for (const [a, b] of winSegs) {
            ctx.beginPath();
            ctx.roundRect(a * width, winTop, (b - a) * width, winH, 16);
            ctx.stroke();
          }

          // Lower wainscot & wooden ribbed subway floor
          ctx.fillStyle = lower;
          ctx.fillRect(0, height * 0.62 + rattle, width, floorY - (height * 0.62 + rattle));
          ctx.fillStyle = trim;
          ctx.fillRect(0, height * 0.62 + rattle, width, 6);
          ctx.fillStyle = floor;
          ctx.fillRect(0, floorY, width, height - floorY);

          // Glowing LED route map above the doors
          const mapW = Math.min(width * 0.42, 460);
          const mapX = width * 0.5 - mapW * 0.5;
          const mapY = ceilY + 20;
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(mapX, mapY, mapW, 28, 8);
          ctx.fill();
          const stops = 8;
          const curStop = cues.beatCount % stops;
          for (let i = 0; i < stops; i++) {
            const sx = mapX + 28 + (i / (stops - 1)) * (mapW - 56);
            ctx.strokeStyle = i < curStop ? '#f59e0b' : 'rgba(255,255,255,0.25)';
            ctx.lineWidth = 2.5;
            if (i < stops - 1) {
              const nx = mapX + 28 + ((i + 1) / (stops - 1)) * (mapW - 56);
              ctx.beginPath(); ctx.moveTo(sx, mapY + 14); ctx.lineTo(nx, mapY + 14); ctx.stroke();
            }
            ctx.fillStyle = i === curStop ? '#fef08a' : i < curStop ? '#f59e0b' : '#475569';
            ctx.beginPath(); ctx.arc(sx, mapY + 14, i === curStop ? 5.5 : 3.5, 0, Math.PI * 2); ctx.fill();
          }

          // Sliding symmetrical brass center double doors
          const leafW = doorW * 0.5;
          const slide = doorOpen * (leafW * 0.92);
          // Station platform seen behind open doors
          if (doorOpen > 0.02) {
            ctx.fillStyle = '#25211d';
            ctx.fillRect(doorX - leafW, winTop - 6, doorW, floorY - winTop + 6);
            ctx.fillStyle = '#f5b951';
            ctx.fillRect(doorX - leafW, floorY - 12, doorW, 6);
            ctx.fillStyle = 'rgba(255,243,199,0.75)';
            ctx.font = '600 13px "Space Grotesk", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('NEXT STOP · JAZZ ATRIUM', doorX, winTop + 36);
          }
          const drawLeaf = (lx: number) => {
            ctx.fillStyle = lower;
            ctx.fillRect(lx, winTop - 6, leafW, floorY - winTop + 6);
            ctx.strokeStyle = trim;
            ctx.lineWidth = 3;
            ctx.strokeRect(lx + 2, winTop - 4, leafW - 4, floorY - winTop + 2);
            ctx.fillStyle = tunnel;
            ctx.beginPath();
            ctx.roundRect(lx + leafW * 0.2, winTop + 14, leafW * 0.6, winH * 0.85, 12);
            ctx.fill();
          };
          drawLeaf(doorX - leafW - slide);
          drawLeaf(doorX + slide);

          // Bench seats on left & right sides
          ctx.fillStyle = '#8b3a3a';
          ctx.beginPath();
          ctx.roundRect(width * 0.03, floorY - 46, width * 0.34, 18, 6);
          ctx.roundRect(width * 0.63, floorY - 46, width * 0.34, 18, 6);
          ctx.fill();

          // Overhead ceiling lamps pulsing gently with audio warmth
          ctx.fillStyle = wall;
          ctx.fillRect(0, 0, width, ceilY);
          const lampCount = 5;
          for (let i = 0; i < lampCount; i++) {
            const lx = width * ((i + 0.5) / lampCount);
            ctx.save();
            ctx.fillStyle = lamp;
            ctx.shadowColor = lamp;
            ctx.shadowBlur = 18 + audio.energy * 26 * params.bloom;
            ctx.beginPath();
            ctx.roundRect(lx - 42, ceilY - 8, 84, 11, 5);
            ctx.fill();
            ctx.restore();
          }

          // Handrail pole & swaying overhead leather grab straps
          const barY = height * 0.29 + rattle;
          ctx.strokeStyle = trim;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(0, barY);
          ctx.lineTo(width, barY);
          ctx.stroke();

          const strapCount = 10;
          for (let i = 0; i < strapCount; i++) {
            const sx = width * ((i + 0.5) / strapCount);
            const sway = Math.sin(cues.musicalTime * Math.PI + i * 0.45) * (0.12 + cues.bassPulse * 0.34) * strapSway + cues.orientationAngle * 0.18;
            ctx.save();
            ctx.translate(sx, barY);
            ctx.rotate(sway);
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 34); ctx.stroke();
            ctx.strokeStyle = trim;
            ctx.lineWidth = 3.2;
            ctx.beginPath(); ctx.arc(0, 44, 10, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
          }

          // Update & draw passengers bobbing/grooving to the live music
          for (let i = 0; i < count; i++) {
            const r = riders[i];
            if (isBoarding && i !== featuredIdx && i % 4 === 0 && r.state === 'riding' && Math.random() < 0.008) {
              r.state = 'leaving';
              r.targetX = 0.5;
            }
            if (!isBoarding && r.state === 'leaving') {
              r.state = 'entering';
              r.targetX = 0.1 + ((i * 0.19) % 0.8);
            }
            r.x += (r.targetX - r.x) * Math.min(1, dt * 1.4);
            if (r.state === 'entering' && Math.abs(r.targetX - r.x) < 0.02) r.state = 'riding';

            const rx = r.x * width;
            const bob = Math.abs(Math.sin(cues.musicalTime * Math.PI * (i % 2 === 0 ? 1 : 0.5) + r.phase)) * (3 + audio.energy * 10 + cues.midPulse * 5);
            const isFeat = i === featuredIdx;
            const pScale = r.scale * Math.min(width, height) * 0.0029 * params.scale;

            if (isFeat && showHalo) {
              ctx.save();
              ctx.strokeStyle = trim;
              ctx.lineWidth = 2.5;
              ctx.shadowColor = trim;
              ctx.shadowBlur = 18 + cues.phrasePulse * 18 + audio.beatPulse * 14;
              ctx.beginPath();
              ctx.arc(rx, floorY - pScale * 28 - bob * 0.5, pScale * 34 + audio.beatPulse * 5, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              lastFocal = { x: r.x, y: (floorY - pScale * 28) / height, color: trim, label: 'Featured Traveler' };
            }

            const riderCoat = isFeat ? trim : tintHexWithRgb(r.coat, palette.primaryRgb, 0.2 + cues.midPulse * 0.14);
            drawPerson(
              ctx, rx, floorY, pScale, riderCoat, r.hat, r.skin, bob, r.hatType, r.action,
              isFeat ? palette.accent : trim, cues.musicalTime * 0.8 + r.phase, audio.beatPulse,
            );
          }
        },
      };
    },
  },

  // =========================================================================
  // 2. Wes Anderson Escalator Metro Station Atrium
  // =========================================================================
  {
    meta: {
      id: 'life-subway-station',
      name: 'Wes Anderson Escalator Atrium',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Symmetrical pastel-and-brass metro station cutaway with crisscrossing animated escalators, gliding commuters, lower express trains, brass station clock, and fluttering birds.',
      tags: ['station', 'escalator', 'wes-anderson', 'architecture', 'symmetry', 'interactive'],
      energyRange: [0.08, 0.95],
      bestFor: ['transition from subway', 'upbeat swing', 'big band', 'story chapter 2'],
      interactionHint: 'Click anywhere to summon an express platform train & chime the station clock',
      defaultParams: { palette: 'pastel-bauhaus', trail: 0.08, bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'escalatorCount', label: 'Escalators', min: 2, max: 5, step: 1, default: 4 },
        { type: 'range', key: 'crowdDensity', label: 'Commuters', min: 6, max: 32, step: 1, default: 18 },
        { type: 'range', key: 'trainFrequency', label: 'Express Trains', min: 0, max: 1.5, step: 0.05, default: 0.9 },
        {
          type: 'select',
          key: 'architecturePalette',
          label: 'Station Style',
          default: 'grand-budapest',
          options: [
            { value: 'grand-budapest', label: 'Budapest' },
            { value: 'paris-metro', label: 'Paris' },
            { value: 'tokyo-tile', label: 'Tokyo' },
            { value: 'bauhaus-brass', label: 'Bauhaus' },
          ],
        },
        { type: 'toggle', key: 'clockChime', label: 'Beat Clock Pulse', default: true },
        { type: 'range', key: 'escalatorSpeed', label: 'Escalator Speed', min: 0.2, max: 2.2, step: 0.05, default: 1.0 },
      ],
    },
    create2D: () => {
      const rand = mulberry32(2014);
      const commuters = Array.from({ length: 32 }, (_, i) => ({
        u: rand(),
        esc: i % 5,
        coat: i === 0 ? '#eab308' : ['#2563eb', '#be123c', '#0f766e', '#7c3aed', '#b45309', '#334155'][i % 6],
        hat: i === 0 ? '#be123c' : ['#1e293b', '#7f1d1d', '#92400e', '#064e3b'][i % 4],
        hatType: i % 4,
      }));
      let trainX = -1.2;
      let trainDir: 1 | -1 = 1;
      let chimeGlow = 0;
      let smoothEscDir = 1;
      let lastFocal: FocalPoint = { x: 0.5, y: 0.35, color: '#f5b951', label: 'Station Clock' };

      return {
        getFocalPoint: () => lastFocal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const cues = audio.cues;
          const escCount = Math.max(2, Math.min(5, Math.round(Number(custom.escalatorCount ?? 4))));
          const crowd = Math.max(6, Math.min(32, Math.round(Number(custom.crowdDensity ?? 18))));
          const trainFreq = Number(custom.trainFrequency ?? 0.9);
          const archStyle = String(custom.architecturePalette ?? 'grand-budapest');
          const clockChime = Boolean(custom.clockChime ?? true);
          const escSpeed = Number(custom.escalatorSpeed ?? 1.0);

          let bg = '#2b1e24', arch = '#e7c6c2', mid = '#7e3b4e', brass = '#e0b363', tile = '#3d2c35';
          if (archStyle === 'paris-metro') { bg = '#0f2321'; arch = '#d4e8de'; mid = '#2f6f5e'; brass = '#f3d079'; tile = '#1b3b36'; }
          else if (archStyle === 'tokyo-tile') { bg = '#0e1726'; arch = '#cbd5e1'; mid = '#1e3a5f'; brass = '#38bdf8'; tile = '#142238'; }
          else if (archStyle === 'bauhaus-brass') { bg = '#16161a'; arch = '#f4f1ea'; mid = '#b91c1c'; brass = '#f59e0b'; tile = '#23232a'; }
          bg = tintHexWithRgb(bg, palette.bgRgb, 0.35);
          arch = tintHexWithRgb(arch, palette.accentRgb, 0.2 + cues.midPulse * 0.14);
          mid = tintHexWithRgb(mid, palette.primaryRgb, 0.24 + cues.bassPulse * 0.12);
          brass = tintHexWithRgb(brass, palette.accentRgb, 0.35);

          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, width, height);

          // Spawn express train on click, bassHit (when clear), or phraseHit!
          if (pointer.justClicked || ((cues.bassHit || cues.phraseHit) && trainFreq > 0.1 && (trainX > 1.35 || trainX < -0.95))) {
            trainDir = cues.orientationSign;
            trainX = trainDir > 0 ? -0.75 : 1.15;
            chimeGlow = 1.0;
          }
          if (beatTriggered && clockChime) chimeGlow = Math.max(chimeGlow, 0.7);
          chimeGlow = Math.max(0, chimeGlow - dt * 2.2);
          smoothEscDir += (cues.orientationSign - smoothEscDir) * Math.min(1, dt * 1.6);

          // Symmetrical vaulted tile arches
          const archCols = 5;
          for (let i = 0; i < archCols; i++) {
            const x = width * (i / archCols);
            const w = width / archCols;
            ctx.fillStyle = tile;
            ctx.beginPath();
            ctx.moveTo(x + 8, height * 0.74);
            ctx.lineTo(x + 8, height * 0.24);
            ctx.arc(x + w * 0.5, height * 0.24, w * 0.5 - 8, Math.PI, 0);
            ctx.lineTo(x + w - 8, height * 0.74);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = brass;
            ctx.lineWidth = 2;
            ctx.stroke();
          }

          // Upper mezzanine balcony rail
          const mezY = height * 0.3;
          ctx.fillStyle = mid;
          ctx.fillRect(0, mezY, width, 16);
          ctx.fillStyle = brass;
          ctx.fillRect(0, mezY, width, 4);

          // Lower platform track deck
          const platY = height * 0.76;
          ctx.fillStyle = mid;
          ctx.fillRect(0, platY, width, height - platY);
          ctx.fillStyle = brass;
          ctx.fillRect(0, platY, width, 5);

          // Express train rushing through the lower platform!
          trainX += dt * trainDir * (0.55 + trainFreq * 0.5) * params.speed;
          if (trainX > 1.8 && trainFreq > 0.05) {
            if (Math.random() < trainFreq * dt * 0.45) trainX = -0.8;
          }
          if (trainX > -0.85 && trainX < 1.2) {
            const tx = trainX * width;
            const tw = width * 0.62;
            const th = height * 0.14;
            const ty = platY - th - 4;
            ctx.fillStyle = arch;
            ctx.beginPath();
            ctx.roundRect(tx, ty, tw, th, 14);
            ctx.fill();
            ctx.fillStyle = brass;
            ctx.fillRect(tx, ty + th * 0.65, tw, 6);
            for (let w = 0; w < 9; w++) {
              ctx.fillStyle = '#fde68a';
              ctx.beginPath();
              ctx.roundRect(tx + 24 + w * ((tw - 48) / 9), ty + 16, (tw - 48) / 11, th * 0.42, 6);
              ctx.fill();
            }
          }

          // Crisscrossing symmetrical diagonal kinetic escalators
          const escs: Array<{ x0: number; y0: number; x1: number; y1: number; dir: 1 | -1 }> = [];
          for (let i = 0; i < escCount; i++) {
            const u = escCount === 1 ? 0.5 : i / (escCount - 1);
            const leftToRight = i % 2 === 0;
            const x0 = width * (leftToRight ? 0.08 + u * 0.34 : 0.92 - u * 0.34);
            const x1 = width * (leftToRight ? 0.46 + u * 0.34 : 0.54 - u * 0.34);
            escs.push({ x0, y0: platY, x1, y1: mezY + 14, dir: leftToRight ? 1 : -1 });
          }

          for (const e of escs) {
            // Escalator steel truss body
            ctx.strokeStyle = '#18181b';
            ctx.lineWidth = 34;
            ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(e.x0, e.y0); ctx.lineTo(e.x1, e.y1); ctx.stroke();

            // Animated moving stair treads
            ctx.strokeStyle = arch;
            ctx.lineWidth = 22;
            ctx.setLineDash([8, 12]);
            ctx.lineDashOffset = -cues.musicalTime * 28 * escSpeed * e.dir * smoothEscDir * params.speed;
            ctx.beginPath(); ctx.moveTo(e.x0, e.y0); ctx.lineTo(e.x1, e.y1); ctx.stroke();
            ctx.setLineDash([]);

            // Glowing brass handrails
            ctx.strokeStyle = brass;
            ctx.lineWidth = 5;
            ctx.beginPath(); ctx.moveTo(e.x0, e.y0 - 20); ctx.lineTo(e.x1, e.y1 - 20); ctx.stroke();
          }

          // Commuters riding smoothly up & down the crisscrossing escalators
          for (let i = 0; i < crowd; i++) {
            const c = commuters[i];
            const e = escs[c.esc % escs.length];
            c.u = (c.u + dt * 0.14 * escSpeed * e.dir * smoothEscDir * params.speed + 1) % 1;
            const px = e.x0 + (e.x1 - e.x0) * c.u;
            const py = e.y0 + (e.y1 - e.y0) * c.u;
            const pScale = Math.min(width, height) * 0.00145 * params.scale;
            if (i === 0) {
              ctx.save();
              ctx.strokeStyle = '#f5b951';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(px, py - pScale * 24, pScale * 30, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
              lastFocal = { x: px / width, y: (py - pScale * 24) / height, color: '#f5b951', label: 'Featured Traveler' };
            }
            drawPerson(ctx, px, py, pScale, c.coat, c.hat, '#f3d2b3', audio.beatPulse * 2, c.hatType, 'idle', brass, sceneTime, audio.beatPulse);
          }

          // Grand centered symmetrical brass station clock
          const clkX = width * 0.5;
          const clkY = height * 0.22;
          const clkR = Math.min(width, height) * 0.072;
          ctx.save();
          ctx.translate(clkX, clkY);
          ctx.fillStyle = arch;
          ctx.strokeStyle = brass;
          ctx.lineWidth = 5;
          ctx.shadowColor = brass;
          ctx.shadowBlur = chimeGlow * 28 + params.bloom * 12;
          ctx.beginPath(); ctx.arc(0, 0, clkR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.shadowBlur = 0;
          for (let h = 0; h < 12; h++) {
            const a = (h / 12) * Math.PI * 2;
            ctx.strokeStyle = bg;
            ctx.lineWidth = h % 3 === 0 ? 3 : 1.5;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * clkR * 0.72, Math.sin(a) * clkR * 0.72);
            ctx.lineTo(Math.cos(a) * clkR * 0.88, Math.sin(a) * clkR * 0.88);
            ctx.stroke();
          }
          // Beat-locked minute & hour hands
          const minA = cues.barPhase * Math.PI * 2 - Math.PI / 2;
          const hrA = ((cues.beatCount % 12) / 12) * Math.PI * 2 - Math.PI / 2;
          ctx.strokeStyle = bg; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(hrA) * clkR * 0.48, Math.sin(hrA) * clkR * 0.48); ctx.stroke();
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(minA) * clkR * 0.72, Math.sin(minA) * clkR * 0.72); ctx.stroke();
          ctx.restore();
        },
      };
    },
  },

  // =========================================================================
  // 3. Midnight Rainy Jazz Café Window
  // =========================================================================
  {
    meta: {
      id: 'life-rainy-cafe',
      name: 'Midnight Rainy Café',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Cozy corner jazz café framed through rain-streaked arched windows with swaying pendant lamps, steaming espresso plumes, a live corner jazz trio, and umbrellas drifting past outside.',
      tags: ['cafe', 'rain', 'umbrellas', 'jazz-trio', 'cozy', 'slice-of-life'],
      energyRange: [0.05, 0.8],
      bestFor: ['ballads', 'bossa nova', 'late night quartet', 'outros'],
      interactionHint: 'Click to send a bright umbrella strolling past & puff warm espresso steam',
      defaultParams: { palette: 'amber-vinyl', trail: 0.14, bloom: 0.55 },
      customParams: [
        { type: 'range', key: 'rainIntensity', label: 'Rain Intensity', min: 0, max: 1.5, step: 0.05, default: 0.9 },
        { type: 'range', key: 'steamPlumes', label: 'Espresso Steam', min: 0, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'streetTraffic', label: 'Street Life', min: 0, max: 1.5, step: 0.05, default: 0.85 },
        {
          type: 'select',
          key: 'cafeTheme',
          label: 'City Mood',
          default: 'paris-rain',
          options: [
            { value: 'paris-rain', label: 'Paris' },
            { value: 'kyoto-kissaten', label: 'Kyoto' },
            { value: 'greenwich-village', label: 'NYC' },
          ],
        },
        { type: 'range', key: 'warmth', label: 'Lamp Warmth', min: 0, max: 1, step: 0.05, default: 0.78 },
        { type: 'toggle', key: 'showWindowReflections', label: 'Rain Streaks', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(424);
      const drops = Array.from({ length: 120 }, () => ({ x: rand(), y: rand(), len: 14 + rand() * 24, spd: 0.4 + rand() * 0.6 }));
      const strollers: Array<{ x: number; dir: 1 | -1; color: string; spd: number }> = [
        { x: 0.15, dir: 1, color: '#e11d48', spd: 0.08 },
        { x: 0.75, dir: -1, color: '#eab308', spd: 0.065 },
      ];
      const steam: Array<{ x: number; y: number; life: number; sz: number }> = [];
      return {
        getFocalPoint: () => ({ x: 0.5, y: 0.58, color: '#f5b951', label: 'Café Stage' }),
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const cues = audio.cues;
          const rain = Number(custom.rainIntensity ?? 0.9);
          const steamAmt = Number(custom.steamPlumes ?? 1.0);
          const traffic = Number(custom.streetTraffic ?? 0.85);
          const theme = String(custom.cafeTheme ?? 'paris-rain');
          const warmth = Number(custom.warmth ?? 0.78);
          const reflections = Boolean(custom.showWindowReflections ?? true);

          let nightBg = '#0b1020', wall = '#2b1b14', counter = '#522e1d', glow = '#f5b951';
          if (theme === 'kyoto-kissaten') { nightBg = '#0d1924'; wall = '#201815'; counter = '#422c20'; glow = '#fb923c'; }
          else if (theme === 'greenwich-village') { nightBg = '#0b0e18'; wall = '#2e161b'; counter = '#3d1f26'; glow = '#facc15'; }
          nightBg = tintHexWithRgb(nightBg, palette.bgRgb, 0.35);
          wall = tintHexWithRgb(wall, palette.secondaryRgb, 0.18 + cues.bassPulse * 0.08);
          glow = tintHexWithRgb(glow, palette.accentRgb, 0.35 + cues.treblePulse * 0.2);

          ctx.fillStyle = wall;
          ctx.fillRect(0, 0, width, height);

          if (pointer.justClicked || cues.midHit) {
            if (strollers.length < 7) {
              strollers.push({
                x: cues.orientationSign > 0 ? -0.05 : 1.05,
                dir: cues.orientationSign,
                color: palette.primary,
                spd: 0.09 + audio.mid * 0.08,
              });
            }
          }
          if (pointer.justClicked || cues.trebleHit) {
            for (let i = 0; i < 4; i++) steam.push({ x: width * 0.74, y: height * 0.65, life: 0, sz: 6 + Math.random() * 7 });
          }

          // Large arched exterior window looking out onto rainy street
          const winX = width * 0.1;
          const winW = width * 0.8;
          const winY = height * 0.12;
          const winH = height * 0.56;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(winX, winY, winW, winH, [winW * 0.18, winW * 0.18, 10, 10]);
          ctx.clip();
          ctx.fillStyle = nightBg;
          ctx.fillRect(winX, winY, winW, winH);

          // Distant soft streetlight bokeh reflections
          for (let i = 0; i < 7; i++) {
            const bx = winX + (i / 6) * winW;
            const by = winY + winH * (0.45 + (i % 2) * 0.12);
            const g = ctx.createRadialGradient(bx, by, 2, bx, by, 54);
            g.addColorStop(0, `rgba(251, 191, 36, ${0.35 * (0.5 + traffic * 0.5)})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(bx, by, 54, 0, Math.PI * 2); ctx.fill();
          }

          // Passing pedestrians holding colorful geometric umbrellas
          for (let i = strollers.length - 1; i >= 0; i--) {
            const st = strollers[i];
            st.x += st.dir * st.spd * (0.4 + traffic) * dt;
            if (st.x < -0.15 || st.x > 1.15) {
              if (strollers.length > 2) { strollers.splice(i, 1); continue; }
              st.dir = st.dir === 1 ? -1 : 1;
            }
            const sx = st.x * width;
            const sy = winY + winH * 0.82;
            const bob = Math.abs(Math.sin(sceneTime * 5 + i)) * 3;
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(sx - 9, sy - 42 - bob, 18, 42);
            ctx.fillStyle = st.color;
            ctx.beginPath();
            ctx.arc(sx, sy - 48 - bob, 28, Math.PI, 0);
            ctx.closePath();
            ctx.fill();
          }

          // Falling angled rain streaks outside the glass
          if (reflections && rain > 0.05) {
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
            ctx.lineWidth = 1.4;
            const n = Math.floor(drops.length * Math.min(1, rain));
            const slant = cues.orientationAngle * 14;
            for (let i = 0; i < n; i++) {
              const d = drops[i];
              d.y = (d.y + dt * d.spd * rain * 1.4) % 1;
              d.x = (d.x + dt * (0.04 + cues.orientationAngle * 0.08) + 1) % 1;
              const rx = winX + d.x * winW;
              const ry = winY + d.y * winH;
              ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + slant, ry + d.len); ctx.stroke();
            }
          }
          ctx.restore();

          // Warm arched brass window mullions
          ctx.strokeStyle = glow;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.roundRect(winX, winY, winW, winH, [winW * 0.18, winW * 0.18, 10, 10]);
          ctx.stroke();
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(width * 0.36, winY); ctx.lineTo(width * 0.36, winY + winH);
          ctx.moveTo(width * 0.64, winY); ctx.lineTo(width * 0.64, winY + winH);
          ctx.stroke();

          // Three warm swaying pendant globes
          for (let i = 0; i < 3; i++) {
            const lx = width * (0.24 + i * 0.26);
            const sway = Math.sin(sceneTime * 1.2 + i * 1.7) * 0.06;
            ctx.save();
            ctx.translate(lx, 0);
            ctx.rotate(sway);
            ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, height * 0.22); ctx.stroke();
            ctx.fillStyle = glow;
            ctx.shadowColor = glow;
            ctx.shadowBlur = 24 + warmth * 34 + audio.energy * 18;
            ctx.beginPath(); ctx.arc(0, height * 0.24, 18, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }

          // Foreground mahogany café counter + corner espresso machine + grooving trio silhouettes
          ctx.fillStyle = counter;
          ctx.fillRect(0, height * 0.72, width, height * 0.28);
          ctx.fillStyle = glow;
          ctx.fillRect(0, height * 0.72, width, 4);

          // Espresso machine
          const ex = width * 0.74;
          const ey = height * 0.64;
          ctx.fillStyle = '#cbd5e1';
          ctx.beginPath(); ctx.roundRect(ex - 36, ey, 72, height * 0.08, 8); ctx.fill();
          ctx.fillStyle = '#b45309';
          ctx.fillRect(ex - 28, ey + 14, 56, 12);

          if (steamAmt > 0.05 && Math.random() < 0.25 * steamAmt) {
            steam.push({ x: ex + (Math.random() - 0.5) * 18, y: ey, life: 0, sz: 6 + Math.random() * 6 });
          }
          for (let i = steam.length - 1; i >= 0; i--) {
            const s = steam[i];
            s.life += dt;
            s.y -= dt * 42;
            s.x += Math.sin(sceneTime * 3 + i) * 12 * dt;
            if (s.life > 1.8) { steam.splice(i, 1); continue; }
            ctx.fillStyle = `rgba(255, 248, 235, ${(1 - s.life / 1.8) * 0.38})`;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.sz * (1 + s.life * 1.1), 0, Math.PI * 2); ctx.fill();
          }

          // Corner grooving sax player + bassist silhouettes
          const pScale = Math.min(width, height) * 0.0024 * params.scale;
          drawPerson(ctx, width * 0.26, height * 0.73, pScale, '#1e293b', '#be123c', '#d9a074', Math.abs(Math.sin(sceneTime * 3.8)) * 6, 0, 'sax', glow, sceneTime, audio.beatPulse);
          drawPerson(ctx, width * 0.44, height * 0.73, pScale, '#0f172a', '#1e293b', '#f3d2b3', Math.abs(Math.cos(sceneTime * 2.6)) * 4, 1, 'cello', glow, sceneTime, audio.beatPulse);
        },
      };
    },
  },

  // =========================================================================
  // 4. Brownstone Rooftop Jazz Quintet
  // =========================================================================
  {
    meta: {
      id: 'life-rooftop-jazz',
      name: 'Rooftop Jazz Quintet',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Dusk mid-century skyline rooftop terrace strung with Edison fairy lights, an animated geometric jazz band pulsing to bass/horns, and circling rooftop pigeons.',
      tags: ['rooftop', 'skyline', 'jazz-band', 'fairy-lights', 'pigeons', 'slice-of-life'],
      energyRange: [0.1, 0.95],
      bestFor: ['quartet live vibe', 'encore', 'golden hour set', 'swing'],
      interactionHint: 'Click to release brass blooms & launch a swooping flock of pigeons',
      defaultParams: { palette: 'golden-brass', trail: 0.14, bloom: 0.5 },
      customParams: [
        { type: 'range', key: 'bandSize', label: 'Band Members', min: 3, max: 5, step: 1, default: 5 },
        { type: 'range', key: 'skylineGlow', label: 'City Windows', min: 0, max: 1.5, step: 0.05, default: 0.9 },
        { type: 'toggle', key: 'stringLights', label: 'Edison Lights', default: true },
        {
          type: 'select',
          key: 'timeOfDay',
          label: 'Sky',
          default: 'velvet-dusk',
          options: [
            { value: 'golden-hour', label: 'Golden' },
            { value: 'velvet-dusk', label: 'Dusk' },
            { value: 'midnight-blue', label: 'Midnight' },
            { value: 'neon-rain', label: 'Neon' },
          ],
        },
        { type: 'range', key: 'pigeonFlock', label: 'Pigeons', min: 0, max: 12, step: 1, default: 6 },
        { type: 'range', key: 'swingGroove', label: 'Band Groove', min: 0.3, max: 1.8, step: 0.05, default: 1.0 },
      ],
    },
    create2D: () => {
      const rand = mulberry32(909);
      const buildings = Array.from({ length: 14 }, (_, i) => ({
        x: i / 14,
        w: 0.055 + rand() * 0.04,
        h: 0.24 + rand() * 0.38,
      }));
      const birds = Array.from({ length: 12 }, (_, i) => ({ a: (i / 12) * Math.PI * 2, r: 0.16 + rand() * 0.14, spd: 0.55 + rand() * 0.45 }));
      const bursts: Array<{ x: number; y: number; r: number; a: number }> = [];
      return {
        getFocalPoint: () => ({ x: 0.5, y: 0.65, color: '#f5b951', label: 'Rooftop Band' }),
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const cues = audio.cues;
          const bandSize = Math.round(Number(custom.bandSize ?? 5));
          const winGlow = Number(custom.skylineGlow ?? 0.9);
          const fairy = Boolean(custom.stringLights ?? true);
          const tod = String(custom.timeOfDay ?? 'velvet-dusk');
          const birdCount = Math.round(Number(custom.pigeonFlock ?? 6));
          const groove = Number(custom.swingGroove ?? 1.0);

          const skies: Record<string, [string, string]> = {
            'golden-hour': ['#3b1d2e', '#e07a5f'],
            'velvet-dusk': ['#14162c', '#5b345c'],
            'midnight-blue': ['#050814', '#162447'],
            'neon-rain': ['#090418', '#30143f'],
          };
          const [raw0, raw1] = skies[tod] ?? skies['velvet-dusk'];
          const s0 = tintHexWithRgb(raw0, palette.bgRgb, 0.35);
          const s1 = tintHexWithRgb(raw1, palette.primaryRgb, 0.28 + cues.phrasePulse * 0.16);
          const grad = ctx.createLinearGradient(0, 0, 0, height);
          grad.addColorStop(0, s0); grad.addColorStop(1, s1);
          ctx.fillStyle = grad; ctx.fillRect(0, 0, width, height);

          if (pointer.justClicked || cues.midHit || beatTriggered) {
            bursts.push({ x: width * 0.5, y: height * 0.62, r: 16, a: 0.85 });
          }

          // Moon disc
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath(); ctx.arc(width * 0.78, height * 0.2, Math.min(width, height) * 0.065, 0, Math.PI * 2); ctx.fill();

          // Layered mid-century skyline with pulsing windows
          for (let i = 0; i < buildings.length; i++) {
            const b = buildings[i];
            const bx = b.x * width;
            const bw = b.w * width + 18;
            const bh = b.h * height;
            const by = height * 0.78 - bh;
            ctx.fillStyle = '#121521';
            ctx.fillRect(bx, by, bw, bh);
            const cols = 3, rows = Math.floor(bh / 24);
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
              const lit = ((i * 11 + r * 7 + c * 3) % 5) === 0;
              if (!lit) continue;
              ctx.fillStyle = `rgba(253, 230, 138, ${(0.35 + audio.spectrum[(i * 7 + r) % 90] * 0.6) * winGlow})`;
              ctx.fillRect(bx + 10 + c * ((bw - 20) / cols), by + 12 + r * 22, 8, 12);
            }
          }

          // Rooftop brick parapet deck
          const deckY = height * 0.78;
          ctx.fillStyle = '#2b1919';
          ctx.fillRect(0, deckY, width, height - deckY);
          ctx.fillStyle = '#d4a359';
          ctx.fillRect(0, deckY, width, 4);

          // Swaying Edison fairy string lights
          if (fairy) {
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, height * 0.26);
            ctx.quadraticCurveTo(width * 0.5, height * 0.42, width, height * 0.26);
            ctx.stroke();
            for (let i = 1; i < 14; i++) {
              const u = i / 14;
              const lx = u * width;
              const ly = (1 - u) * (1 - u) * height * 0.26 + 2 * (1 - u) * u * height * 0.42 + u * u * height * 0.26;
              ctx.save();
              ctx.fillStyle = '#fde68a';
              ctx.shadowColor = '#f59e0b';
              ctx.shadowBlur = 12 + audio.treble * 18;
              ctx.beginPath(); ctx.arc(lx, ly + 4, 4 + audio.beatPulse * 2, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }
          }

          // Brass pulse rings
          for (let i = bursts.length - 1; i >= 0; i--) {
            const bt = bursts[i];
            bt.r += dt * 210; bt.a -= dt * 1.1;
            if (bt.a <= 0) { bursts.splice(i, 1); continue; }
            ctx.strokeStyle = `rgba(245, 185, 81, ${bt.a})`;
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.arc(bt.x, bt.y, bt.r, 0, Math.PI * 2); ctx.stroke();
          }

          // Geometric Jazz Quintet swaying to the live music!
          const roles: Array<'cello' | 'sax' | 'coffee' | 'headphones' | 'paper'> = ['cello', 'sax', 'sax', 'headphones', 'paper'];
          const coats = ['#b45309', '#be123c', '#2563eb', '#0f766e', '#7c3aed'];
          const pScale = Math.min(width, height) * 0.0026 * params.scale;
          for (let i = 0; i < bandSize; i++) {
            const u = bandSize === 1 ? 0.5 : 0.24 + (i / (bandSize - 1)) * 0.52;
            const bob = Math.abs(Math.sin(sceneTime * (3.6 + i * 0.35) * groove)) * (4 + audio.energy * 14);
            drawPerson(ctx, u * width, deckY, pScale, coats[i], '#1e293b', '#f3d2b3', bob, i % 4, roles[i], '#f5b951', sceneTime, audio.beatPulse);
          }

          // Circling geometric rooftop pigeons reversing gently on phraseHit
          for (let i = 0; i < birdCount; i++) {
            const bd = birds[i];
            bd.a += dt * cues.orientationSign * bd.spd * (1 + cues.treblePulse * 0.8) * params.speed;
            const bx = width * 0.5 + Math.cos(bd.a) * width * bd.r;
            const by = height * 0.22 + Math.sin(bd.a * 2) * height * 0.07;
            const flap = Math.sin(sceneTime * 11 + i) * 7;
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bx - 10, by - flap);
            ctx.lineTo(bx, by);
            ctx.lineTo(bx + 10, by - flap);
            ctx.stroke();
          }
        },
      };
    },
  },

  // =========================================================================
  // 5. Wes Anderson Vinyl Record Emporium
  // =========================================================================
  {
    meta: {
      id: 'life-vinyl-shop',
      name: 'Wes Anderson Vinyl Shop',
      category: 'slice-of-life',
      engine: 'canvas2d',
      description: 'Cozy symmetrical record emporium with spinning wall turntables, flipping LP bins, swaying listening headphones, drifting sunbeams, browsing customers, and a tail-wagging shop cat.',
      tags: ['vinyl', 'record-shop', 'cat', 'turntable', 'slice-of-life', 'cozy'],
      energyRange: [0.05, 0.85],
      bestFor: ['intros', 'outros', 'soul jazz', 'record tribute'],
      interactionHint: 'Click to drop a golden LP onto the center turntable & wake the shop cat',
      defaultParams: { palette: 'amber-vinyl', trail: 0.1, bloom: 0.4 },
      customParams: [
        { type: 'range', key: 'turntableCount', label: 'Turntables', min: 2, max: 6, step: 1, default: 4 },
        { type: 'range', key: 'binFlipRate', label: 'LP Flipping', min: 0, max: 2, step: 0.05, default: 0.7 },
        { type: 'toggle', key: 'shopCat', label: 'Shop Cat', default: true },
        {
          type: 'select',
          key: 'shopTheme',
          label: 'Interior',
          default: 'warm-cedar',
          options: [
            { value: 'warm-cedar', label: 'Cedar' },
            { value: 'pastel-mint', label: 'Mint' },
            { value: 'blue-note-vault', label: 'Blue Note' },
          ],
        },
        { type: 'range', key: 'sunbeams', label: 'Sunbeams', min: 0, max: 1.5, step: 0.05, default: 0.8 },
        { type: 'range', key: 'customerBrowsing', label: 'Listeners', min: 0, max: 6, step: 1, default: 3 },
      ],
    },
    create2D: () => {
      let goldDrop = 0;
      return {
        getFocalPoint: () => ({ x: 0.5, y: 0.42, color: '#f5b951', label: 'Hero Turntable' }),
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const cues = audio.cues;
          const ttCount = Math.round(Number(custom.turntableCount ?? 4));
          const flipRate = Number(custom.binFlipRate ?? 0.7);
          const hasCat = Boolean(custom.shopCat ?? true);
          const theme = String(custom.shopTheme ?? 'warm-cedar');
          const beams = Number(custom.sunbeams ?? 0.8);
          const customers = Math.round(Number(custom.customerBrowsing ?? 3));

          let wall = '#332218', shelf = '#5c3c28', accent = '#f5b951', binCol = '#211610';
          if (theme === 'pastel-mint') { wall = '#cfe5df'; shelf = '#497972'; accent = '#e07a5f'; binCol = '#2b4d48'; }
          else if (theme === 'blue-note-vault') { wall = '#0b1930'; shelf = '#1d3a68'; accent = '#38bdf8'; binCol = '#091224'; }
          wall = tintHexWithRgb(wall, palette.bgRgb, 0.28);
          accent = tintHexWithRgb(accent, palette.accentRgb, 0.45);

          ctx.fillStyle = wall;
          ctx.fillRect(0, 0, width, height);
          if (pointer.justClicked || cues.phraseHit) goldDrop = 1.0;
          goldDrop = Math.max(0, goldDrop - dt * 1.4);

          // Diagonal sunbeam shafts
          if (beams > 0.05) {
            ctx.save();
            ctx.fillStyle = `rgba(254, 243, 199, ${0.09 * beams})`;
            for (let i = 0; i < 3; i++) {
              const bx = width * (0.14 + i * 0.28);
              ctx.beginPath();
              ctx.moveTo(bx, 0); ctx.lineTo(bx + 120, 0);
              ctx.lineTo(bx - 10, height); ctx.lineTo(bx - 140, height);
              ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          }

          // Wall shelf displaying spinning LP turntables
          const shelfY = height * 0.36;
          ctx.fillStyle = shelf;
          ctx.fillRect(width * 0.06, shelfY, width * 0.88, 18);
          for (let i = 0; i < ttCount; i++) {
            const tx = width * (0.16 + (ttCount === 1 ? 0.34 : (i / (ttCount - 1)) * 0.68));
            const ty = shelfY - 46;
            const r = Math.min(width, height) * (0.052 + (i === Math.floor(ttCount / 2) ? goldDrop * 0.015 : 0));
            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate(cues.musicalTime * Math.PI * (i % 2 === 0 ? 1 : -1) * 0.5 * cues.orientationSign * params.speed);
            ctx.fillStyle = '#0f1014';
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = i === Math.floor(ttCount / 2) && goldDrop > 0.1 ? '#fde047' : 'rgba(255,255,255,0.18)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = i % 2 === 0 ? accent : '#e11d48';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }

          // Colorful alphabetical LP record bins flipping sleeves gently to music
          const binY = height * 0.56;
          ctx.fillStyle = binCol;
          ctx.fillRect(width * 0.06, binY, width * 0.88, height * 0.24);
          const sleeveCols = ['#e11d48', '#f59e0b', '#2563eb', '#10b981', '#a855f7', '#f97316', '#38bdf8'];
          const bins = 6;
          for (let b = 0; b < bins; b++) {
            const bx = width * (0.08 + b * 0.142);
            const bw = width * 0.125;
            for (let s = 0; s < 4; s++) {
              const pop = Math.max(0, Math.sin(sceneTime * 1.4 * flipRate + b * 1.1 + s * 0.9)) * 22 * (0.3 + audio.energy);
              ctx.fillStyle = sleeveCols[(b + s * 2) % sleeveCols.length];
              ctx.fillRect(bx + s * 6, binY - 26 - pop, bw - 20, 48);
              ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeRect(bx + s * 6, binY - 26 - pop, bw - 20, 48);
            }
          }

          // Browsing headphone listeners
          const pScale = Math.min(width, height) * 0.0021 * params.scale;
          for (let i = 0; i < customers; i++) {
            const u = 0.18 + (i / Math.max(1, customers)) * 0.64;
            const bob = Math.abs(Math.sin(sceneTime * 3.2 + i)) * (2 + audio.beatPulse * 6);
            drawPerson(ctx, u * width, height * 0.84, pScale, sleeveCols[(i * 2) % sleeveCols.length], '#1e293b', '#f3d2b3', bob, i % 4, 'headphones', accent, sceneTime, audio.beatPulse);
          }

          // Counter-top geometric shop cat wagging its tail!
          if (hasCat) {
            const cx = width * 0.86;
            const cy = shelfY - 12 - goldDrop * 14;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(-14, -8, 10, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-21, -14); ctx.lineTo(-17, -25); ctx.lineTo(-12, -16); ctx.fill();
            ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(-7, -25); ctx.lineTo(-4, -15); ctx.fill();
            // Tail sway
            const tw = Math.sin(sceneTime * 4.2 + audio.bass * 3) * 12;
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(16, -2); ctx.quadraticCurveTo(28, -16, 20 + tw, -28); ctx.stroke();
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(-18, -9, 2, 0, Math.PI * 2); ctx.arc(-11, -9, 2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        },
      };
    },
  },
];
