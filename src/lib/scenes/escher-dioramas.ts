import type { SceneDefinition } from '../types';
import { isoProject, mixRgb, mulberry32 } from './helpers2d';

// Helper to draw woodcut cross-hatching lines clipped inside the current path
function drawHatch(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  spacing: number,
  angle: number,
  color: string,
): void {
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.85;
  const cx = (x0 + x1) * 0.5;
  const cy = (y0 + y1) * 0.5;
  const span = Math.hypot(x1 - x0, y1 - y0) * 0.75;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  for (let d = -span; d <= span; d += spacing) {
    ctx.moveTo(d, -span);
    ctx.lineTo(d, span);
  }
  ctx.stroke();
  ctx.restore();
}

// Draw an isometric rectangular prism with optional shading + woodcut hatch
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  s: number,
  cx: number,
  cy: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  strokeCol: string,
  hatch: boolean,
  hatchCol = 'rgba(0,0,0,0.16)',
): void {
  const p0 = isoProject(x, y, z, s, cx, cy);
  const p1 = isoProject(x + w, y, z, s, cx, cy);
  const p2 = isoProject(x + w, y, z + d, s, cx, cy);
  const p3 = isoProject(x, y, z + d, s, cx, cy);
  const b1 = isoProject(x + w, y - h, z, s, cx, cy);
  const b2 = isoProject(x + w, y - h, z + d, s, cx, cy);
  const b3 = isoProject(x, y - h, z + d, s, cx, cy);

  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.2;

  // Left face
  ctx.beginPath();
  ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(b2[0], b2[1]); ctx.lineTo(b3[0], b3[1]);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();
  ctx.stroke();
  if (hatch) drawHatch(ctx, p3[0], p3[1], b2[0], b2[1], 5.5, 0.55, hatchCol);

  // Right face
  ctx.beginPath();
  ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(b2[0], b2[1]); ctx.lineTo(b1[0], b1[1]);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();
  ctx.stroke();
  if (hatch) drawHatch(ctx, p1[0], p1[1], b2[0], b2[1], 5.5, -0.55, hatchCol);

  // Top face
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
  ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]);
  ctx.closePath();
  ctx.fillStyle = topCol;
  ctx.fill();
  ctx.stroke();
}

// Draw a compound Escher polyhedron finial atop a tower
function drawFinial(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  r: number,
  kind: string,
  t: number,
  accent: string,
  primary: string,
  stroke: string,
  glow: number,
): void {
  ctx.save();
  ctx.translate(px, py);
  if (kind === 'polyhedra') {
    ctx.rotate(Math.sin(t * 0.45) * 0.14);
    // Starred octahedron / compound of two tetrahedra (Escher Waterfall signature!)
    const pts = (ang: number, sc: number) =>
      [0, 1, 2].map((i) => {
        const a = ang + (i * Math.PI * 2) / 3;
        return [Math.cos(a) * r * sc, Math.sin(a) * r * sc] as [number, number];
      });
    const t1 = pts(-Math.PI / 2 + t * 0.35, 1.0);
    const t2 = pts(Math.PI / 2 - t * 0.35, 0.92);
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = stroke;
    ctx.fillStyle = accent;
    ctx.beginPath();
    t1.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = primary;
    ctx.beginPath();
    t2.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'lanterns') {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 16 + glow * 26;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(-r * 0.45, -r * 0.65, r * 0.9, r * 1.1, r * 0.25);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-r * 0.48, -r * 0.68, r * 0.96, r * 1.15);
    // Cap
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-r * 0.72, -r * 0.62);
    ctx.lineTo(0, -r * 1.12);
    ctx.lineTo(r * 0.72, -r * 0.62);
    ctx.closePath();
    ctx.fill();
  } else {
    // Gothic stone spire
    ctx.fillStyle = primary;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.65);
    ctx.lineTo(r * 0.55, r * 0.2);
    ctx.lineTo(0, r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.65);
    ctx.lineTo(-r * 0.55, r * 0.2);
    ctx.lineTo(0, r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export const ESCHER_DIORAMAS: SceneDefinition[] = [
  // =========================================================================
  // 1. HERO SHOWPIECE: Perpetual Escher Waterfall & Undershot Waterwheel
  // =========================================================================
  {
    meta: {
      id: 'escher-impossible-waterfall',
      name: 'Perpetual Escher Waterfall',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Living isometric M.C. Escher Waterfall diorama with twin polyhedron towers, arched aqueducts, woodcut hatching, spinning waterwheel + coupled brass gears, falling foam particles, and lanterns.',
      tags: ['escher', 'waterfall', 'waterwheel', 'interactive', 'diorama', 'architecture'],
      energyRange: [0.05, 0.95],
      bestFor: ['concert centerpiece', 'quartet head', 'flowing ballads', 'showcase'],
      interactionHint: 'Click to surge a flood wave through the wheel · Move pointer to shift light & mist',
      defaultParams: { palette: 'escher-woodcut', trail: 0.08, bloom: 0.55, scale: 1.0 },
      customParams: [
        { type: 'range', key: 'flowRate', label: 'Water Flow', min: 0.2, max: 2.5, step: 0.05, default: 1.15 },
        { type: 'range', key: 'wheelCoupling', label: 'Wheel Speed', min: 0, max: 1.5, step: 0.05, default: 1.0 },
        { type: 'range', key: 'mistDensity', label: 'Spray Mist', min: 0, max: 1, step: 0.05, default: 0.65 },
        {
          type: 'select',
          key: 'architectureStyle',
          label: 'Finish',
          default: 'nocturne-gold',
          options: [
            { value: 'lithograph', label: 'Lithograph' },
            { value: 'nocturne-gold', label: 'Nocturne' },
            { value: 'blueprint', label: 'Blueprint' },
            { value: 'bioluminescent', label: 'Biolum' },
          ],
        },
        {
          type: 'select',
          key: 'towerFinials',
          label: 'Finials',
          default: 'polyhedra',
          options: [
            { value: 'polyhedra', label: 'Polyhedra' },
            { value: 'lanterns', label: 'Lanterns' },
            { value: 'spires', label: 'Spires' },
          ],
        },
        { type: 'toggle', key: 'showCrosshatch', label: 'Woodcut Cross-Hatch', default: true },
      ],
    },
    create2D: () => {
      interface Drop { u: number; lane: number; speed: number; size: number }
      interface Mist { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; sz: number }
      interface Surge { u: number; amp: number }
      const rand = mulberry32(1961);
      const drops: Drop[] = Array.from({ length: 170 }, () => ({
        u: rand(),
        lane: (rand() - 0.5) * 0.62,
        speed: 0.78 + rand() * 0.45,
        size: 1.6 + rand() * 2.4,
      }));
      const mist: Mist[] = [];
      const surges: Surge[] = [];
      let wheelAngle = 0;
      let wheelVel = 1.4;
      let lastSurgeClick = 0;

      // Exact isometric path along the closed impossible channel (0..1)
      const chPts: [number, number, number][] = [
        [-2.4, 2.35, -2.1],  // Top fall lip
        [-2.4, -0.35, -2.1], // Splash wheel basin
        [-2.4, -0.22, 1.5],  // Lower leg front-left
        [0.4, 0.25, 1.5],    // Mid terrace bend
        [0.4, 0.78, -0.5],   // Ascend back-center
        [2.6, 1.25, -0.5],   // Outer right bastion
        [2.6, 1.72, -2.1],   // Back turn
        [-2.4, 2.35, -2.1],  // Returns to waterfall lip!
      ];
      // Cumulative segment lengths for smooth constant-velocity flow
      const segLen: number[] = [];
      let totalLen = 0;
      for (let i = 0; i < chPts.length - 1; i++) {
        const l = Math.hypot(
          chPts[i + 1][0] - chPts[i][0],
          chPts[i + 1][1] - chPts[i][1],
          chPts[i + 1][2] - chPts[i][2],
        );
        segLen.push(l);
        totalLen += l;
      }
      const sampleChannel = (u: number): { pt: [number, number, number]; isFall: boolean } => {
        let target = (((u % 1) + 1) % 1) * totalLen;
        for (let i = 0; i < segLen.length; i++) {
          if (target <= segLen[i] || i === segLen.length - 1) {
            const f = segLen[i] > 0 ? target / segLen[i] : 0;
            const a = chPts[i];
            const b = chPts[i + 1];
            return {
              pt: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f],
              isFall: i === 0,
            };
          }
          target -= segLen[i];
        }
        return { pt: chPts[0], isFall: false };
      };

      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const flowRate = Number(custom.flowRate ?? 1.15);
          const wheelCoupling = Number(custom.wheelCoupling ?? 1.0);
          const mistDensity = Number(custom.mistDensity ?? 0.65);
          const style = String(custom.architectureStyle ?? 'nocturne-gold');
          const finials = String(custom.towerFinials ?? 'polyhedra');
          const hatch = Boolean(custom.showCrosshatch ?? true);

          // Style material lookup
          let bgTop = palette.bg;
          let bgBot = '#0f1320';
          let stoneTop = '#c9bfae';
          let stoneLeft = '#787166';
          let stoneRight = '#4f4a44';
          let ink = '#171514';
          let waterCol = '#38bdf8';
          let foamCol = '#e0f2fe';
          let lanternCol = '#fbbf24';
          if (style === 'lithograph') {
            bgTop = '#1c1a17'; bgBot = '#2d2822';
            stoneTop = '#dfd8ca'; stoneLeft = '#9e9586'; stoneRight = '#645d52';
            ink = '#11100e'; waterCol = '#c7d2d9'; foamCol = '#f8f5ee'; lanternCol = '#f59e0b';
          } else if (style === 'blueprint') {
            bgTop = '#07172b'; bgBot = '#0b2545';
            stoneTop = '#60a5fa'; stoneLeft = '#2563eb'; stoneRight = '#1e3a8a';
            ink = '#dbeafe'; waterCol = '#67e8f9'; foamCol = '#ecfeff'; lanternCol = '#fde047';
          } else if (style === 'bioluminescent') {
            bgTop = '#020b14'; bgBot = '#061a24';
            stoneTop = '#2dd4bf'; stoneLeft = '#0f766e'; stoneRight = '#134e4a';
            ink = '#042f2e'; waterCol = '#5eead4'; foamCol = '#f0fdfa'; lanternCol = '#c084fc';
          } else {
            // nocturne-gold blended with active palette
            bgTop = palette.bg;
            bgBot = mixRgb(palette.bgRgb, palette.primaryRgb, 0.14, 1);
            stoneTop = mixRgb(palette.accentRgb, palette.primaryRgb, 0.45, 1);
            stoneLeft = mixRgb(palette.primaryRgb, palette.bgRgb, 0.42, 1);
            stoneRight = mixRgb(palette.secondaryRgb, palette.bgRgb, 0.58, 1);
            ink = palette.bg;
            waterCol = palette.primary;
            foamCol = palette.accent;
            lanternCol = palette.secondary;
          }

          // Background gradient sky + subtle stars
          const sky = ctx.createLinearGradient(0, 0, 0, height);
          sky.addColorStop(0, bgTop);
          sky.addColorStop(1, bgBot);
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, width, height);

          // Soft atmospheric pointer-reactive moon/spot glow behind diorama
          const cx = width * 0.5;
          const cy = height * 0.62;
          const s = Math.min(width, height) * 0.08 * params.scale;
          const lightX = width * (0.28 + pointer.x * 0.44);
          const lightY = height * (0.14 + pointer.y * 0.36);
          const halo = ctx.createRadialGradient(lightX, lightY, 10, lightX, lightY, Math.min(width, height) * 0.62);
          halo.addColorStop(0, mixRgb(palette.accentRgb, palette.primaryRgb, 0.35, 0.24 + audio.energy * 0.18));
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.fillRect(0, 0, width, height);

          // Handle click / bassHit / phraseHit flood surge
          const cues = audio.cues;
          if (pointer.justClicked || cues.phraseHit || (cues.bassHit && surges.length < 3)) {
            if (pointer.justClicked || cues.phraseHit) {
              surges.push({ u: 0.0, amp: pointer.justClicked ? 1.5 : 1.25 });
              wheelVel += 2.6;
              lastSurgeClick = sceneTime;
            } else {
              surges.push({ u: 0.0, amp: 0.8 + cues.bassPulse * 0.7 });
            }
          }
          for (let i = surges.length - 1; i >= 0; i--) {
            surges[i].u += dt * 0.22 * flowRate * params.speed;
            if (surges[i].u > 1.0) surges.splice(i, 1);
          }

          // Wheel physics coupled to flow rate + audio cues + BPM
          const targetWheelVel = (1.5 * flowRate + cues.bassPulse * 2.6) * wheelCoupling * Math.max(0.15, params.speed) * (audio.bpm / 96);
          wheelVel += (targetWheelVel - wheelVel) * Math.min(1, dt * 2.4);
          wheelAngle += wheelVel * cues.orientationSign * dt;

          // Architectural courtyard base terrace
          drawIsoBox(ctx, -3.5, -0.5, -3.1, 7.2, 0.9, 5.8, s, cx, cy, stoneTop, stoneLeft, stoneRight, ink, hatch);

          // Recessed splash basin pool
          const poolPts = [
            isoProject(-3.2, -0.48, -2.8, s, cx, cy),
            isoProject(-1.3, -0.48, -2.8, s, cx, cy),
            isoProject(-1.3, -0.48, 0.1, s, cx, cy),
            isoProject(-3.2, -0.48, 0.1, s, cx, cy),
          ];
          ctx.fillStyle = waterCol;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          poolPts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Concentric animated pool ripples around waterfall impact
          const splashPos = isoProject(-2.4, -0.46, -2.0, s, cx, cy);
          for (let r = 0; r < 3; r++) {
            const ph = (sceneTime * 0.95 * flowRate + r / 3) % 1;
            ctx.strokeStyle = foamCol;
            ctx.globalAlpha = (1 - ph) * 0.65;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(splashPos[0], splashPos[1], s * (0.28 + ph * 0.9), s * (0.14 + ph * 0.42), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;

          // Back-right stone tower with arched doorway & window
          drawIsoBox(ctx, 2.0, 3.6, -2.8, 1.35, 4.1, 1.35, s, cx, cy, stoneTop, stoneLeft, stoneRight, ink, hatch);
          // Back-left grand waterfall tower
          drawIsoBox(ctx, -3.1, 4.2, -2.8, 1.45, 4.7, 1.45, s, cx, cy, stoneTop, stoneLeft, stoneRight, ink, hatch);
          // Front support stone pillars
          drawIsoBox(ctx, 0.15, 0.9, 1.15, 0.65, 1.4, 0.65, s, cx, cy, stoneTop, stoneLeft, stoneRight, ink, hatch);
          drawIsoBox(ctx, 2.35, 1.9, -0.8, 0.65, 2.4, 0.65, s, cx, cy, stoneTop, stoneLeft, stoneRight, ink, hatch);
          drawIsoBox(ctx, -2.75, 2.45, -1.65, 0.55, 2.95, 0.55, s, cx, cy, stoneTop, stoneLeft, stoneRight, ink, hatch);

          // Glowing Gothic arch windows mapped bottom-to-top to instrument registers (sub, lowMid, mid, highMid)
          const drawWindow = (wx: number, wy: number, wz: number, bandVal: number) => {
            const p = isoProject(wx, wy, wz, s, cx, cy);
            const glow = 0.24 + bandVal * 0.92;
            ctx.save();
            ctx.fillStyle = lanternCol;
            ctx.globalAlpha = Math.max(0.2, Math.min(1, glow));
            ctx.shadowColor = lanternCol;
            ctx.shadowBlur = (8 + params.bloom * 22) * glow;
            ctx.beginPath();
            ctx.arc(p[0], p[1] - s * 0.18, s * (0.15 + bandVal * 0.03), Math.PI, 0);
            ctx.lineTo(p[0] + s * (0.15 + bandVal * 0.03), p[1] + s * 0.22);
            ctx.lineTo(p[0] - s * (0.15 + bandVal * 0.03), p[1] + s * 0.22);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          };
          drawWindow(-1.62, 3.0, -2.0, audio.highMid);
          drawWindow(-1.62, 1.5, -2.0, audio.lowMid);
          drawWindow(2.0, 2.6, -2.0, audio.mid);
          drawWindow(2.0, 1.1, -2.0, audio.sub);

          // Draw aqueduct troughs with stone parapets
          const screenCh = chPts.map(([x, y, z]) => isoProject(x, y, z, s, cx, cy));
          // Shadow trough bed
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = ink;
          ctx.lineWidth = s * 0.62;
          ctx.beginPath();
          for (let i = 1; i < screenCh.length; i++) {
            if (i === 1) ctx.moveTo(screenCh[i][0], screenCh[i][1]);
            else ctx.lineTo(screenCh[i][0], screenCh[i][1]);
          }
          ctx.stroke();

          ctx.strokeStyle = stoneTop;
          ctx.lineWidth = s * 0.54;
          ctx.stroke();

          // Luminous water bed swelling smoothly with bass & sub energy
          ctx.strokeStyle = waterCol;
          ctx.lineWidth = s * (0.31 + audio.bass * 0.1 + audio.sub * 0.06);
          ctx.stroke();

          // Flowing water caustic streak lines accelerating gently with bass
          ctx.save();
          ctx.strokeStyle = foamCol;
          ctx.lineWidth = s * (0.1 + audio.energy * 0.06);
          ctx.globalAlpha = 0.52 + audio.energy * 0.32;
          ctx.setLineDash([s * 0.55, s * 0.65]);
          ctx.lineDashOffset = -sceneTime * s * (2.0 + audio.bass * 1.4) * flowRate * params.speed;
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // Vertical foaming waterfall sheet (segment 0 -> 1)
          const fallTop = screenCh[0];
          const fallBot = screenCh[1];
          const fallGrad = ctx.createLinearGradient(fallTop[0], fallTop[1], fallBot[0], fallBot[1]);
          fallGrad.addColorStop(0, foamCol);
          fallGrad.addColorStop(0.5, waterCol);
          fallGrad.addColorStop(1, foamCol);
          ctx.save();
          ctx.strokeStyle = fallGrad;
          ctx.lineWidth = s * (0.42 + audio.bass * 0.12 + (sceneTime - lastSurgeClick < 0.8 ? 0.16 : 0));
          ctx.shadowColor = waterCol;
          ctx.shadowBlur = params.bloom * 24;
          ctx.beginPath();
          ctx.moveTo(fallTop[0], fallTop[1]);
          ctx.lineTo(fallBot[0], fallBot[1]);
          ctx.stroke();
          ctx.restore();

          // Animated Undershot Waterwheel + Coupled Brass Gear
          const wheelCenter = isoProject(-2.05, 0.25, -1.7, s, cx, cy);
          const wheelR = s * 0.82;
          ctx.save();
          ctx.translate(wheelCenter[0], wheelCenter[1]);
          // Outer rim
          ctx.strokeStyle = style === 'lithograph' ? '#5c4b37' : '#d97706';
          ctx.lineWidth = Math.max(3, s * 0.11);
          ctx.beginPath();
          ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = ink;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          // 12 rotating paddles & spokes
          for (let p = 0; p < 12; p++) {
            const a = wheelAngle + (p / 12) * Math.PI * 2;
            ctx.strokeStyle = style === 'blueprint' ? '#bae6fd' : '#b45309';
            ctx.lineWidth = Math.max(2, s * 0.055);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * wheelR * 1.14, Math.sin(a) * wheelR * 1.14);
            ctx.stroke();
            // Wet paddle tip highlight
            ctx.fillStyle = foamCol;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * wheelR * 1.1, Math.sin(a) * wheelR * 1.1, Math.max(1.5, s * 0.04), 0, Math.PI * 2);
            ctx.fill();
          }
          // Axle hub
          ctx.fillStyle = lanternCol;
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = ink;
          ctx.stroke();
          ctx.restore();

          // Coupled smaller counter-rotating brass gear beside the wheel
          const gearC = [wheelCenter[0] + wheelR * 1.15, wheelCenter[1] - wheelR * 0.25];
          const gearR = wheelR * 0.48;
          ctx.save();
          ctx.translate(gearC[0], gearC[1]);
          ctx.rotate(-wheelAngle * 1.85);
          ctx.strokeStyle = lanternCol;
          ctx.fillStyle = mixRgb(palette.secondaryRgb, palette.bgRgb, 0.35, 0.9);
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let t = 0; t < 20; t++) {
            const a = (t / 20) * Math.PI * 2;
            const rr = t % 2 === 0 ? gearR * 1.18 : gearR * 0.88;
            if (t === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Physics-advected water droplets racing continuously around the impossible loop
          const activeDrops = Math.round(70 + params.complexity * 100);
          for (let i = 0; i < activeDrops; i++) {
            const dr = drops[i];
            dr.u = (dr.u + dt * 0.095 * dr.speed * flowRate * Math.max(0.15, params.speed)) % 1;
            const { pt, isFall } = sampleChannel(dr.u);
            const sp = isoProject(pt[0] + dr.lane * 0.25, pt[1] + 0.06, pt[2] + dr.lane * 0.25, s, cx, cy);
            // Boost size inside click surge waves
            let boost = 1;
            for (const sg of surges) {
              const dist = Math.min(Math.abs(dr.u - sg.u), 1 - Math.abs(dr.u - sg.u));
              if (dist < 0.07) boost += (1 - dist / 0.07) * sg.amp * 0.9;
            }
            ctx.fillStyle = isFall || boost > 1.3 ? foamCol : waterCol;
            ctx.beginPath();
            ctx.arc(sp[0], sp[1], dr.size * boost * (0.75 + audio.energy * 0.4), 0, Math.PI * 2);
            ctx.fill();
          }

          // Spawn & animate rising waterfall spray mist on trebleHit & pointer attraction
          if (mistDensity > 0.05 && (cues.trebleHit || Math.random() < mistDensity * (0.45 + audio.energy * 0.45))) {
            mist.push({
              x: splashPos[0] + (Math.random() - 0.5) * s * 0.9,
              y: splashPos[1] - Math.random() * s * 0.2,
              vx: (Math.random() - 0.5) * 42 + (pointer.x * width - splashPos[0]) * 0.04,
              vy: -28 - Math.random() * 64 - audio.bass * 36,
              life: 0,
              maxLife: 0.9 + Math.random() * 1.1,
              sz: 2 + Math.random() * 6,
            });
          }
          if (mist.length > 90) mist.splice(0, mist.length - 90);
          for (let i = mist.length - 1; i >= 0; i--) {
            const m = mist[i];
            m.life += dt;
            if (m.life >= m.maxLife) { mist.splice(i, 1); continue; }
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            const alpha = (1 - m.life / m.maxLife) * 0.36 * mistDensity;
            ctx.fillStyle = foamCol;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.sz * (1 + m.life * 0.7), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Tower crown finials (Escher compound polyhedra / glowing lanterns / spires)
          const leftTop = isoProject(-2.38, 4.72, -2.08, s, cx, cy);
          const rightTop = isoProject(2.68, 4.12, -2.12, s, cx, cy);
          drawFinial(ctx, leftTop[0], leftTop[1], s * 0.62, finials, sceneTime, foamCol, stoneTop, ink, audio.beatPulse);
          drawFinial(ctx, rightTop[0], rightTop[1], s * 0.54, finials, -sceneTime * 0.9, lanternCol, stoneTop, ink, audio.beatPulse);

          // Tiny strolling courtyard silhouettes carrying glowing dots along the front terrace
          for (let w = 0; w < 2; w++) {
            const ph = (sceneTime * (0.09 + w * 0.03) + w * 0.5) % 1;
            const px = -1.1 + ph * 3.8;
            const wp = isoProject(px, -0.46, 2.25, s, cx, cy);
            const bob = Math.abs(Math.sin(sceneTime * 5 + w * 2)) * 2.5;
            ctx.fillStyle = ink;
            ctx.beginPath();
            ctx.moveTo(wp[0], wp[1] - s * 0.34 - bob);
            ctx.lineTo(wp[0] + s * 0.09, wp[1]);
            ctx.lineTo(wp[0] - s * 0.09, wp[1]);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = lanternCol;
            ctx.beginPath();
            ctx.arc(wp[0] + s * 0.09, wp[1] - s * 0.16 - bob, 2.6 + audio.treble * 2, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      };
    },
  },

  // =========================================================================
  // 2. Ascending & Descending Clockwork Monastery
  // =========================================================================
  {
    meta: {
      id: 'escher-impossible-stairs',
      name: 'Ascending Monastery Stairs',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Escher Ascending & Descending courtyard monastery with 20 vaulted Penrose steps, articulated robed walkers carrying lanterns, opposing marchers, and courtyard monuments.',
      tags: ['escher', 'penrose', 'stairs', 'walkers', 'monastery', 'interactive'],
      energyRange: [0.05, 0.85],
      bestFor: ['thelonious monk style', 'quirky head', 'piano trio', 'processions'],
      interactionHint: 'Click to spawn a lantern-bearing walker & ripple · Move pointer to aim spotlight',
      defaultParams: { palette: 'escher-woodcut', trail: 0.14, bloom: 0.45 },
      customParams: [
        { type: 'range', key: 'walkerCount', label: 'Walkers', min: 2, max: 24, step: 1, default: 10 },
        { type: 'toggle', key: 'counterMarch', label: 'Opposing March', default: true },
        { type: 'range', key: 'stepHeight', label: 'Step Rise', min: 0.06, max: 0.32, step: 0.01, default: 0.14 },
        {
          type: 'select',
          key: 'courtyardArt',
          label: 'Courtyard',
          default: 'fountain',
          options: [
            { value: 'fountain', label: 'Fountain' },
            { value: 'obelisk', label: 'Obelisk' },
            { value: 'compass', label: 'Compass' },
            { value: 'none', label: 'Open' },
          ],
        },
        { type: 'range', key: 'archDetail', label: 'Arch Bays', min: 0, max: 1, step: 0.05, default: 0.8 },
        { type: 'range', key: 'strideBounce', label: 'Stride Bounce', min: 0, max: 1.5, step: 0.05, default: 0.9 },
      ],
    },
    create2D: () => {
      interface Walker { u: number; dir: 1 | -1; speed: number; lantern: boolean }
      const rand = mulberry32(1960);
      const walkers: Walker[] = Array.from({ length: 24 }, (_, i) => ({
        u: i / 24,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.05 + rand() * 0.025,
        lantern: i % 3 === 0,
      }));
      let rippleU = 0;
      let ripplePower = 0;
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const walkerCount = Math.round(Number(custom.walkerCount ?? 10));
          const counterMarch = Boolean(custom.counterMarch ?? true);
          const stepRise = Number(custom.stepHeight ?? 0.14);
          const courtyardArt = String(custom.courtyardArt ?? 'fountain');
          const archDetail = Number(custom.archDetail ?? 0.8);
          const strideBounce = Number(custom.strideBounce ?? 0.9);

          const cx = width * 0.5;
          const cy = height * 0.56;
          const s = Math.min(width, height) * 0.07 * params.scale;

          // Spotlight sweep guided by pointer
          const spotX = width * (0.2 + pointer.x * 0.6);
          const spotY = height * (0.1 + pointer.y * 0.55);
          const spot = ctx.createRadialGradient(spotX, spotY, 8, spotX, spotY, Math.min(width, height) * 0.65);
          spot.addColorStop(0, palette.css(palette.accent, 0.22 + audio.energy * 0.14));
          spot.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = spot;
          ctx.fillRect(0, 0, width, height);

          const cues = audio.cues;
          if (pointer.justClicked || cues.bassHit || cues.phraseHit || beatTriggered) {
            if (pointer.justClicked || cues.phraseHit) {
              rippleU = (rippleU + 0.3) % 1;
              ripplePower = 1.25;
            } else {
              ripplePower = Math.max(ripplePower, 0.72);
            }
          }
          rippleU = (rippleU + dt * 0.28 * params.speed * cues.orientationSign + 1) % 1;
          ripplePower = Math.max(0, ripplePower - dt * 1.1);

          // Recessed inner courtyard slab
          drawIsoBox(ctx, -1.5, -1.25, -1.5, 4.0, 0.35, 4.0, s, cx, cy,
            mixRgb(palette.bgRgb, palette.primaryRgb, 0.16, 1),
            mixRgb(palette.bgRgb, palette.secondaryRgb, 0.14, 1),
            palette.bg, palette.css(palette.primary, 0.25), false);

          // Courtyard centerpiece
          if (courtyardArt === 'fountain') {
            const fc = isoProject(0.5, -1.2, 0.5, s, cx, cy);
            ctx.fillStyle = palette.primary;
            ctx.beginPath(); ctx.ellipse(fc[0], fc[1], s * 0.85, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 1.6;
            const r = (sceneTime * 0.9) % 1;
            ctx.globalAlpha = 1 - r;
            ctx.beginPath(); ctx.ellipse(fc[0], fc[1], s * (0.2 + r * 0.65), s * (0.1 + r * 0.32), 0, 0, Math.PI * 2); ctx.stroke();
            ctx.globalAlpha = 1;
            // Water jet plume
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(fc[0], fc[1]); ctx.lineTo(fc[0], fc[1] - s * (0.7 + audio.bass * 0.55)); ctx.stroke();
          } else if (courtyardArt === 'obelisk') {
            drawIsoBox(ctx, 0.15, 0.65, 0.15, 0.7, 1.9, 0.7, s, cx, cy, palette.accent, palette.primary, palette.secondary, palette.bg, true);
            const tip = isoProject(0.5, 0.65, 0.5, s, cx, cy);
            ctx.fillStyle = palette.accent;
            ctx.beginPath(); ctx.moveTo(tip[0], tip[1] - s * 0.75); ctx.lineTo(tip[0] + s * 0.36, tip[1]); ctx.lineTo(tip[0] - s * 0.36, tip[1]); ctx.closePath(); ctx.fill();
          } else if (courtyardArt === 'compass') {
            const cc = isoProject(0.5, -1.2, 0.5, s, cx, cy);
            ctx.save(); ctx.translate(cc[0], cc[1]); ctx.scale(1, 0.5); ctx.rotate(sceneTime * 0.4);
            for (let k = 0; k < 8; k++) {
              ctx.rotate(Math.PI / 4);
              ctx.fillStyle = k % 2 === 0 ? palette.accent : palette.primary;
              ctx.beginPath(); ctx.moveTo(0, -s * 1.1); ctx.lineTo(s * 0.18, 0); ctx.lineTo(-s * 0.18, 0); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          }

          // Closed 20-step seamless Penrose square loop
          const steps: Array<{ x: number; y: number; z: number; idx: number }> = [];
          const N = 5;
          let idx = 0;
          for (let i = 0; i < N; i++) steps.push({ x: -2.5 + i, y: i * stepRise, z: -2.5, idx: idx++ });
          for (let i = 0; i < N; i++) steps.push({ x: 2.5, y: (N + i) * stepRise, z: -2.5 + i, idx: idx++ });
          for (let i = 0; i < N; i++) steps.push({ x: 2.5 - i, y: (2 * N + i) * stepRise, z: 2.5, idx: idx++ });
          for (let i = 0; i < N; i++) steps.push({ x: -2.5, y: (3 * N + i) * stepRise, z: 2.5 - i, idx: idx++ });

          const bob = Math.sin(sceneTime * 0.9) * 0.14;
          const sorted = [...steps].sort((a, b) => (a.x + a.z) - (b.x + b.z));

          // Update walkers (reversing cleanly on phraseHit orientation flip)
          for (let i = 0; i < walkerCount; i++) {
            const w = walkers[i];
            const dir = (counterMarch ? w.dir : 1) * cues.orientationSign;
            w.u = (w.u + dir * w.speed * (0.8 + audio.energy * 0.7) * params.speed * dt + 1) % 1;
          }

          for (const st of sorted) {
            const stU = st.idx / steps.length;
            const dRip = Math.min(Math.abs(stU - rippleU), 1 - Math.abs(stU - rippleU));
            const glow = Math.max(0, 1 - dRip / 0.14) * (0.55 + ripplePower * 0.85);
            const topCol = glow > 0.18 ? mixRgb(palette.primaryRgb, palette.accentRgb, Math.min(1, glow), 1) : palette.primary;
            drawIsoBox(
              ctx, st.x, st.y + bob, st.z, 1, 1.45, 1, s, cx, cy,
              topCol,
              mixRgb(palette.secondaryRgb, palette.bgRgb, 0.32, 1),
              mixRgb(palette.primaryRgb, palette.bgRgb, 0.54, 1),
              palette.bg,
              archDetail > 0.25,
            );
            // Vaulted Gothic arch inset under tall steps
            if (archDetail > 0.35 && st.idx % 2 === 0 && (st.x === 2.5 || st.z === 2.5)) {
              const ap = isoProject(st.x + 0.5, st.y - 0.85 + bob, st.z + 0.5, s, cx, cy);
              ctx.fillStyle = palette.css(palette.bg, 0.65 * archDetail);
              ctx.beginPath();
              ctx.arc(ap[0], ap[1], s * 0.22, Math.PI, 0);
              ctx.lineTo(ap[0] + s * 0.22, ap[1] + s * 0.34);
              ctx.lineTo(ap[0] - s * 0.22, ap[1] + s * 0.34);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Render articulated robed figures marching on top of the stairs
          for (let i = 0; i < walkerCount; i++) {
            const w = walkers[i];
            const fIdx = w.u * steps.length;
            const i0 = Math.floor(fIdx) % steps.length;
            const i1 = (i0 + 1) % steps.length;
            const frac = fIdx - Math.floor(fIdx);
            const a = steps[i0];
            const b = steps[i1];
            const wx = a.x + (b.x - a.x) * frac + 0.5;
            const wy = a.y + (b.y - a.y) * frac + bob;
            const wz = a.z + (b.z - a.z) * frac + 0.5;
            const wp = isoProject(wx, wy, wz, s, cx, cy);
            const bounce = Math.abs(Math.sin(sceneTime * 8.5 + i * 1.4)) * s * 0.09 * strideBounce * (0.6 + audio.beatPulse * 0.8);

            ctx.save();
            ctx.fillStyle = w.dir > 0 ? palette.bg : mixRgb(palette.secondaryRgb, palette.bgRgb, 0.72, 1);
            // Cloak body
            ctx.beginPath();
            ctx.moveTo(wp[0], wp[1] - s * 0.48 - bounce);
            ctx.lineTo(wp[0] + s * 0.14, wp[1]);
            ctx.lineTo(wp[0] - s * 0.14, wp[1]);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 0.8;
            ctx.stroke();
            // Head
            ctx.beginPath();
            ctx.arc(wp[0], wp[1] - s * 0.54 - bounce, s * 0.09, 0, Math.PI * 2);
            ctx.fill();
            // Optional glowing swinging lantern
            if (w.lantern) {
              ctx.fillStyle = palette.accent;
              ctx.shadowColor = palette.accent;
              ctx.shadowBlur = 14 + params.bloom * 18;
              ctx.beginPath();
              ctx.arc(wp[0] + s * 0.16 * w.dir, wp[1] - s * 0.28 - bounce, 3.2 + audio.beatPulse * 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
        },
      };
    },
  },

  // =========================================================================
  // 3. Living Convex/Concave Kinetic Isometric Cube City
  // =========================================================================
  {
    meta: {
      id: 'escher-isometric-cubes',
      name: 'Kinetic Tumbling Blocks',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Necker illusion city of piston-extruding cubes flipping optically between convex stacks and concave vaults with gliding transit light orbs.',
      tags: ['escher', 'necker', 'cubes', 'optical-illusion', 'interactive', 'city'],
      energyRange: [0.05, 0.9],
      bestFor: ['walking bass', 'groove', 'minimal jazz', 'rhythmic head'],
      interactionHint: 'Click to trigger an optical-flip shockwave · Move pointer to elevate towers',
      defaultParams: { palette: 'monochrome-ink', trail: 0.08, bloom: 0.35 },
      customParams: [
        {
          type: 'select',
          key: 'illusionMode',
          label: 'Mode',
          default: 'breathing',
          options: [
            { value: 'breathing', label: 'Breathing' },
            { value: 'flip-on-beat', label: 'Beat Flip' },
            { value: 'wave-cascade', label: 'Cascade' },
            { value: 'stairwell', label: 'Stairwell' },
          ],
        },
        { type: 'range', key: 'extrusionDepth', label: 'Extrusion', min: 0, max: 1.5, step: 0.05, default: 0.85 },
        { type: 'range', key: 'cubeSize', label: 'Cube Size', min: 32, max: 88, step: 2, default: 56 },
        { type: 'range', key: 'orbTraffic', label: 'Light Orbs', min: 0, max: 1, step: 0.05, default: 0.65 },
        { type: 'toggle', key: 'woodcutLines', label: 'Woodcut Hatch', default: true },
        { type: 'range', key: 'flipBias', label: 'Convex/Concave', min: -1, max: 1, step: 0.05, default: 0 },
      ],
    },
    create2D: () => {
      let flipParity = 1;
      const waves: Array<{ x: number; y: number; r: number }> = [];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, beatTriggered, pointer, custom }) {
          const mode = String(custom.illusionMode ?? 'breathing');
          const ext = Number(custom.extrusionDepth ?? 0.85);
          const size = Number(custom.cubeSize ?? 56) * params.scale;
          const orbTraffic = Number(custom.orbTraffic ?? 0.65);
          const woodcut = Boolean(custom.woodcutLines ?? true);
          const flipBias = Number(custom.flipBias ?? 0);

          const cues = audio.cues;
          if (pointer.justClicked || cues.phraseHit) {
            waves.push({
              x: pointer.justClicked ? pointer.x * width : width * (0.5 + cues.orientationAngle * 0.28),
              y: pointer.justClicked ? pointer.y * height : height * 0.5,
              r: 10,
            });
            flipParity *= -1;
          }
          if ((beatTriggered || cues.bassHit) && mode === 'flip-on-beat') flipParity *= -1;
          for (let i = waves.length - 1; i >= 0; i--) {
            waves[i].r += dt * 480;
            if (waves[i].r > Math.hypot(width, height)) waves.splice(i, 1);
          }

          const dx = size * 1.732;
          const dy = size * 1.5;
          const cols = Math.ceil(width / dx) + 2;
          const rows = Math.ceil(height / dy) + 2;
          const mx = pointer.x * width;
          const my = pointer.y * height;

          for (let r = -1; r < rows; r++) {
            for (let c = -1; c < cols; c++) {
              const cx = c * dx + (r % 2 === 0 ? 0 : dx * 0.5);
              const cyBase = r * dy;
              const dMouse = Math.hypot(cx - mx, cyBase - my);
              const mouseLift = Math.max(0, 1 - dMouse / 220) * 26 * ext;
              const sp = audio.spectrum[(Math.abs(c * 7 + r * 11)) % 96] ?? 0;

              let wave = Math.sin(c * 0.55 + r * 0.45 - sceneTime * 1.5);
              if (mode === 'wave-cascade') wave = Math.sin(c * 0.85 - sceneTime * 2.4 + Math.sin(r * 0.6));
              if (mode === 'stairwell') wave = Math.sin((c + r) * 0.7 - sceneTime * 1.8);

              let shock = 0;
              for (const wv of waves) {
                const dw = Math.abs(Math.hypot(cx - wv.x, cyBase - wv.y) - wv.r);
                if (dw < 90) shock += 1 - dw / 90;
              }

              const cy = cyBase - (wave * 10 + sp * 20) * ext - mouseLift - shock * 18;
              const s = size * (0.94 + 0.08 * wave * (0.3 + sp));
              const flip = (flipBias + Math.sin(sceneTime * 0.4) * 0.25 + (shock > 0.4 ? -1 : 0)) * flipParity < 0;

              const vx = (i: number) => cx + Math.cos((i * Math.PI) / 3 - Math.PI / 6) * s;
              const vy = (i: number) => cy + Math.sin((i * Math.PI) / 3 - Math.PI / 6) * s;

              const cTop = mixRgb(palette.accentRgb, palette.primaryRgb, 0.28 + sp * 0.42, 1);
              const cL = mixRgb(palette.primaryRgb, palette.bgRgb, flip ? 0.62 : 0.34, 1);
              const cR = mixRgb(palette.secondaryRgb, palette.bgRgb, flip ? 0.28 : 0.55, 1);

              // Top diamond
              ctx.beginPath();
              ctx.moveTo(cx, cy); ctx.lineTo(vx(4), vy(4)); ctx.lineTo(vx(5), vy(5)); ctx.lineTo(vx(0), vy(0));
              ctx.closePath(); ctx.fillStyle = flip ? cR : cTop; ctx.fill();

              // Left diamond
              ctx.beginPath();
              ctx.moveTo(cx, cy); ctx.lineTo(vx(2), vy(2)); ctx.lineTo(vx(3), vy(3)); ctx.lineTo(vx(4), vy(4));
              ctx.closePath(); ctx.fillStyle = cL; ctx.fill();
              ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.2; ctx.stroke();
              if (woodcut) drawHatch(ctx, vx(3), vy(4), vx(2), vy(2), 6, 0.52, 'rgba(0,0,0,0.2)');

              // Right diamond
              ctx.beginPath();
              ctx.moveTo(cx, cy); ctx.lineTo(vx(0), vy(0)); ctx.lineTo(vx(1), vy(1)); ctx.lineTo(vx(2), vy(2));
              ctx.closePath(); ctx.fillStyle = flip ? cTop : cR; ctx.fill();
              ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.2; ctx.stroke();
              if (woodcut) drawHatch(ctx, cx, cy, vx(1), vy(2), 6, -0.52, 'rgba(0,0,0,0.22)');

              ctx.strokeStyle = palette.bg;
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.moveTo(cx, cy); ctx.lineTo(vx(0), vy(0));
              ctx.moveTo(cx, cy); ctx.lineTo(vx(2), vy(2));
              ctx.moveTo(cx, cy); ctx.lineTo(vx(4), vy(4));
              ctx.stroke();

              // Gliding luminous orbs traveling along selected cube rims
              if (orbTraffic > 0.05 && (Math.abs(c * 13 + r * 7) % 10) < orbTraffic * 5) {
                const t = (sceneTime * 0.9 + c * 0.3 + r * 0.2) % 1;
                const ox = vx(4) + (vx(0) - vx(4)) * t;
                const oy = vy(4) + (vy(0) - vy(4)) * t;
                ctx.fillStyle = palette.accent;
                ctx.shadowColor = palette.accent;
                ctx.shadowBlur = params.bloom * 14;
                ctx.beginPath();
                ctx.arc(ox, oy, 2.4 + audio.beatPulse * 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
              }
            }
          }
        },
      };
    },
  },

  // =========================================================================
  // 4. Kinetic Penrose Tribar Marble Orrery
  // =========================================================================
  {
    meta: {
      id: 'escher-impossible-tribar',
      name: 'Kinetic Tribar Orrery',
      category: 'escher',
      engine: 'canvas2d',
      description: 'Nested impossible Penrose triangles with beveled brass, woodcut ink, or neon-glass beams and glowing spheres rolling perpetually around the paradox.',
      tags: ['escher', 'tribar', 'impossible', 'marbles', 'kinetic', 'interactive'],
      energyRange: [0.05, 0.85],
      bestFor: ['intros', 'quartet head', 'noir jazz', 'clean stage'],
      interactionHint: 'Click to reverse sphere direction & burst sparks · Move pointer to shift light',
      defaultParams: { palette: 'golden-brass', trail: 0.2, bloom: 0.55 },
      customParams: [
        { type: 'range', key: 'nestCount', label: 'Nested Rings', min: 1, max: 5, step: 1, default: 3 },
        { type: 'range', key: 'runnerBalls', label: 'Rolling Spheres', min: 0, max: 18, step: 1, default: 9 },
        { type: 'range', key: 'beamThickness', label: 'Beam Width', min: 0.14, max: 0.34, step: 0.01, default: 0.24 },
        {
          type: 'select',
          key: 'shadingStyle',
          label: 'Material',
          default: 'metallic-brass',
          options: [
            { value: 'metallic-brass', label: 'Brass' },
            { value: 'woodcut-ink', label: 'Woodcut' },
            { value: 'neon-glass', label: 'Neon Glass' },
          ],
        },
        { type: 'range', key: 'orbitTilt', label: 'Breathing Tilt', min: 0, max: 1, step: 0.05, default: 0.45 },
      ],
    },
    create2D: () => {
      let dir = 1;
      const sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number }> = [];
      return {
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const nestCount = Math.round(Number(custom.nestCount ?? 3));
          const runnerBalls = Math.round(Number(custom.runnerBalls ?? 9));
          const beamW = Number(custom.beamThickness ?? 0.24);
          const style = String(custom.shadingStyle ?? 'metallic-brass');
          const orbitTilt = Number(custom.orbitTilt ?? 0.45);

          const cx = width * 0.5;
          const cy = height * 0.52;
          const baseR = Math.min(width, height) * 0.34 * params.scale;

          const cues = audio.cues;
          if (pointer.justClicked || cues.phraseHit) {
            dir *= -1;
            const sx = pointer.justClicked ? pointer.x * width : cx;
            const sy = pointer.justClicked ? pointer.y * height : cy;
            for (let i = 0; i < (cues.phraseHit ? 10 : 18); i++) {
              const a = (i / 18) * Math.PI * 2;
              const spd = 80 + Math.random() * 140;
              sparks.push({ x: sx, y: sy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1 });
            }
          }

          const drawTribar = (r: number, alpha: number, layerIdx: number) => {
            const w = r * beamW;
            const lightShift = (pointer.x - 0.5) * 0.35;
            const c0 = style === 'woodcut-ink' ? '#e7e0d2' : style === 'neon-glass' ? palette.css(palette.accent, 0.35) : palette.accent;
            const c1 = style === 'woodcut-ink' ? '#9e9586' : style === 'neon-glass' ? palette.css(palette.primary, 0.28) : palette.primary;
            const c2 = style === 'woodcut-ink' ? '#4a433b' : style === 'neon-glass' ? palette.css(palette.secondary, 0.25) : mixRgb(palette.secondaryRgb, palette.bgRgb, 0.4 + lightShift, 1);
            const cols = [c0, c1, c2];

            for (let i = 0; i < 3; i++) {
              ctx.save();
              ctx.rotate((i * Math.PI * 2) / 3);
              ctx.fillStyle = cols[i];
              ctx.globalAlpha = alpha;
              ctx.strokeStyle = style === 'neon-glass' ? palette.accent : palette.bg;
              ctx.lineWidth = style === 'neon-glass' ? 2.2 : 1.8;
              ctx.beginPath();
              ctx.moveTo(-r * 0.866, r * 0.5);
              ctx.lineTo(r * 0.866, r * 0.5);
              ctx.lineTo(r * 0.866 - w * 0.5, r * 0.5 - w);
              ctx.lineTo(-r * 0.866 + w * 1.4, r * 0.5 - w);
              ctx.lineTo(0, -r + w * 1.15);
              ctx.lineTo(-w * 0.9, -r + w * 1.15);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              if (style === 'woodcut-ink' && i > 0) drawHatch(ctx, -r, -r, r, r, 6, i * 0.8, 'rgba(0,0,0,0.28)');

              // Brass mechanical corner rivet
              ctx.fillStyle = palette.accent;
              ctx.beginPath();
              ctx.arc(0, r * 0.5 - w * 0.5, Math.max(2, w * 0.14), 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }

            // Perpetual spheres rolling along the 3 impossible edges
            const ballsOnLayer = Math.ceil(runnerBalls / nestCount);
            const verts: [number, number][] = [
              [-r * 0.866 + w * 0.45, r * 0.5 - w * 0.5],
              [r * 0.866 - w * 0.45, r * 0.5 - w * 0.5],
              [0, -r + w * 0.85],
            ];
            for (let b = 0; b < ballsOnLayer; b++) {
              const u = (((sceneTime * 0.22 * dir * (1 + layerIdx * 0.18) * params.speed) + b / ballsOnLayer) % 1 + 1) % 1;
              const seg = Math.floor(u * 3);
              const f = u * 3 - seg;
              const v0 = verts[seg];
              const v1 = verts[(seg + 1) % 3];
              const bx = v0[0] + (v1[0] - v0[0]) * f;
              const by = v0[1] + (v1[1] - v0[1]) * f;
              ctx.save();
              ctx.fillStyle = palette.accent;
              ctx.shadowColor = palette.accent;
              ctx.shadowBlur = 12 + params.bloom * 18;
              ctx.beginPath();
              ctx.arc(bx, by, w * (0.28 + audio.beatPulse * 0.08), 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          };

          ctx.save();
          ctx.translate(cx, cy);
          for (let l = nestCount - 1; l >= 0; l--) {
            ctx.save();
            const scale = (1 - l * 0.17) * (1 + audio.beatPulse * 0.05);
            const tilt = Math.sin(sceneTime * 0.5 + l * 0.9) * orbitTilt * 0.25;
            ctx.rotate(sceneTime * params.rotation * 0.22 * (l % 2 === 0 ? 1 : -1) + tilt + l * 0.35);
            ctx.shadowColor = l === 0 ? palette.accent : palette.primary;
            ctx.shadowBlur = params.bloom * 16;
            drawTribar(baseR * scale, Math.max(0.45, 1 - l * 0.13), l);
            ctx.restore();
          }
          ctx.restore();

          for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.life -= dt * 1.4;
            if (sp.life <= 0) { sparks.splice(i, 1); continue; }
            sp.x += sp.vx * dt; sp.y += sp.vy * dt;
            ctx.fillStyle = palette.css(palette.accent, sp.life);
            ctx.beginPath(); ctx.arc(sp.x, sp.y, 2.8 * sp.life, 0, Math.PI * 2); ctx.fill();
          }
        },
      };
    },
  },
];
