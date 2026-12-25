import type { FocalPoint, SceneDefinition } from '../types';
import { clamp, mixRgb, mulberry32 } from './helpers2d';
import {
  drawChevronBand,
  drawDecoBorder,
  drawDecoLattice,
  drawPinstripeRule,
  drawStarburstMedallion,
  drawSteppedArch,
  drawSunburstFan,
  drawZigguratSilhouette,
} from './artDecoKit';

export const CAT12_ARTDECO: SceneDefinition[] = [
  // 1. Chrysler Spire & Sunburst
  {
    meta: {
      id: 'deco-chrysler-spire',
      name: 'Chrysler Spire & Sunburst',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Monumental Manhattan Art Deco skyline crowned by a fluted Chrysler arch spire, radiating golden sunburst fans, and searching brass skybeams.',
      tags: ['art-deco', 'chrysler', 'sunburst', 'skyline', 'geometric', 'manhattan'],
      energyRange: [0.1, 0.95],
      bestFor: ['concert opener', 'big band brass', 'swing finale', 'title backdrop'],
      interactionHint: 'Move pointer to steer the sunburst zenith & brass skybeams; click to fire a golden starburst flare.',
      defaultParams: { palette: 'golden-brass', trail: 0.14, bloom: 0.45, decoFrame: 'ziggurat-corner', decoAccent: 0.65 },
      customParams: [
        { type: 'range', key: 'rayCount', label: 'Sunburst Rays', min: 12, max: 48, step: 2, default: 28 },
        { type: 'range', key: 'towerCount', label: 'Skyline Towers', min: 3, max: 11, step: 2, default: 7 },
        { type: 'range', key: 'crownTiers', label: 'Crown Tiers', min: 3, max: 8, step: 1, default: 6 },
        { type: 'range', key: 'beamSweep', label: 'Skybeam Sweep', min: 0, max: 1, step: 0.05, default: 0.65 },
        { type: 'toggle', key: 'litWindows', label: 'Audio Windows', default: true },
      ],
    },
    create2D: () => {
      let focal: FocalPoint = { x: 0.5, y: 0.36, color: '#fde047' };
      const flares: Array<{ x: number; y: number; r: number; life: number }> = [];
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const rayCount = Number(custom.rayCount ?? 28);
          const towerCount = Math.max(3, Math.round(Number(custom.towerCount ?? 7)));
          const crownTiers = Math.max(3, Math.round(Number(custom.crownTiers ?? 6)));
          const beamSweep = Number(custom.beamSweep ?? 0.65);
          const litWindows = custom.litWindows !== false;

          const cuePulse = audio.cues.bassPulse * 0.6 + audio.beatPulse * 0.5;
          const steerX = (pointer.x - 0.5) * width * 0.18;
          const sunX = width * 0.5 + steerX * 0.45;
          const sunY = height * 0.54 + (pointer.y - 0.5) * height * 0.12;
          focal = { x: clamp(sunX / width, 0.2, 0.8), y: clamp(height * 0.32 / height, 0.15, 0.6), color: palette.accent };

          if (pointer.justClicked || audio.cues.phraseHit) {
            flares.push({
              x: pointer.justClicked ? pointer.x * width : sunX,
              y: pointer.justClicked ? pointer.y * height : height * 0.24,
              r: 18,
              life: 1.0,
            });
          }

          // Deep Art Deco sky gradient
          const sky = ctx.createLinearGradient(0, 0, 0, height);
          sky.addColorStop(0, palette.bg);
          sky.addColorStop(0.6, mixRgb(palette.bgRgb, palette.secondaryRgb, 0.28, 1));
          sky.addColorStop(1, mixRgb(palette.bgRgb, palette.primaryRgb, 0.22, 1));
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, width, height);

          // Full radiating sunburst fan from behind the skyline
          const maxR = Math.hypot(width, height) * 0.72 * params.scale;
          const rotDrift = sceneTime * 0.03 * audio.cues.orientationSign;
          drawSunburstFan(
            ctx,
            sunX,
            sunY,
            Math.min(width, height) * 0.08,
            maxR,
            rayCount,
            -Math.PI + rotDrift,
            rotDrift,
            palette.css(palette.primary, 0.22 + audio.energy * 0.24),
            palette.css(palette.secondary, 0.08 + audio.lowMid * 0.12),
            palette.css(palette.accent, 0.28 + cuePulse * 0.26),
            1.1,
            cuePulse,
          );

          // Sweeping brass searchlight cones counter-paired & steered by melody & brightness
          if (beamSweep > 0.02) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 4; i++) {
              const bx = width * (0.14 + (i / 3) * 0.72);
              const pairDir = i < 2 ? 1 : -1;
              const sway = Math.sin(sceneTime * (0.38 + (i % 2) * 0.14) + i * 0.8) * 0.42 * beamSweep * pairDir
                + (audio.dominantPitch - 0.5) * 0.48 * beamSweep * pairDir;
              const angle = -Math.PI * 0.5 + sway * 0.72;
              const len = height * 1.15;
              const spread = 0.045 + audio.mid * 0.065 + audio.spectralCentroid * 0.025;
              const grad = ctx.createLinearGradient(bx, height, bx + Math.cos(angle) * len, height + Math.sin(angle) * len);
              grad.addColorStop(0, palette.css(palette.accent, 0.2 + audio.mid * 0.18));
              grad.addColorStop(1, palette.css(palette.accent, 0));
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.moveTo(bx - 6, height);
              ctx.lineTo(bx + Math.cos(angle - spread) * len, height + Math.sin(angle - spread) * len);
              ctx.lineTo(bx + Math.cos(angle + spread) * len, height + Math.sin(angle + spread) * len);
              ctx.lineTo(bx + 6, height);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }

          // Back skyline terraced silhouettes — each tower is a live architectural pipe-organ band
          const spec = litWindows ? audio.spectrum : null;
          const centerIdx = Math.floor(towerCount / 2);
          const slotW = width / towerCount;
          for (let i = 0; i < towerCount; i++) {
            if (i === centerIdx) continue;
            const distFromCenter = Math.abs(i - centerIdx) / Math.max(1, centerIdx);
            const bandIdx = Math.floor((1 - distFromCenter) * 62 + 8);
            const sp = audio.spectrum[bandIdx] ?? 0.2;
            const tw = slotW * (0.86 - distFromCenter * 0.12);
            const tx = i * slotW + (slotW - tw) * 0.5;
            const th = height * (0.28 + (1 - distFromCenter) * 0.22 + sp * 0.24 * Math.min(1.6, params.intensity));
            drawZigguratSilhouette(
              ctx,
              tx,
              height,
              tw,
              th,
              3 + (i % 3),
              mixRgb(palette.bgRgb, palette.secondaryRgb, 0.16 + distFromCenter * 0.08, 1),
              palette.css(palette.primary, 0.72 + sp * 0.28),
              palette.accent,
              spec,
              sp * 0.9,
            );
            // Smooth bottom-to-top golden VU window ladder driven by each tower's spectrum band
            if (litWindows) {
              const rows = Math.max(4, Math.floor(th / 26));
              const litRows = Math.round(sp * rows * 1.15);
              const winW = Math.max(4, tw * 0.16);
              for (let r = 0; r < rows; r++) {
                const wy = height - 18 - r * 22;
                if (wy < height - th + 28) break;
                const on = r < litRows;
                ctx.fillStyle = palette.css(palette.accent, on ? (0.48 + (r / rows) * 0.48) : 0.06);
                ctx.fillRect(tx + tw * 0.28 - winW * 0.5, wy, winW, 9);
                ctx.fillRect(tx + tw * 0.72 - winW * 0.5, wy, winW, 9);
              }
            }
          }

          // Hero Central Chrysler Tower with fluted terraced arch crown
          const heroW = Math.min(width * 0.24, 290);
          const heroBaseH = height * (0.46 + audio.bass * 0.06);
          const heroTop = height - heroBaseH;
          const hcx = width * 0.5;
          drawZigguratSilhouette(
            ctx,
            hcx - heroW * 0.5,
            height,
            heroW,
            heroBaseH,
            4,
            mixRgb(palette.bgRgb, palette.primaryRgb, 0.12, 1),
            palette.accent,
            palette.accent,
            spec,
            audio.energy * 0.8,
          );

          // Stacked fluted Chrysler crown arches with upward-cascading golden highlight wave
          const crownWave = (sceneTime * 1.45) % crownTiers;
          for (let t = 0; t < crownTiers; t++) {
            const f = t / crownTiers;
            const arx = heroW * (0.36 * (1 - f * 0.62));
            const ary = (height * 0.075) * (1 - f * 0.35);
            const ay = heroTop - t * (height * 0.045);
            const waveGlow = Math.max(0, 1 - Math.abs(crownWave - t) * 0.8);
            drawSteppedArch(
              ctx,
              hcx,
              ay,
              arx,
              ary,
              2,
              waveGlow > 0.35 ? palette.accent : (t % 2 === 0 ? palette.accent : palette.primary),
              mixRgb(palette.bgRgb, palette.accentRgb, 0.16 + waveGlow * 0.36 + audio.mid * 0.14, 1),
              1.4 + waveGlow * 1.2,
            );
            // Triangular starburst windows around each crown tier
            const winN = Math.max(3, 7 - t);
            for (let w = 0; w < winN; w++) {
              const wa = Math.PI + ((w + 0.5) / winN) * Math.PI;
              const wx = hcx + Math.cos(wa) * arx * 0.74;
              const wy = ay + Math.sin(wa) * ary * 0.72;
              const lit = (audio.spectrum[(w * 7 + t * 13) % 100] ?? 0.25) + waveGlow * 0.45;
              ctx.fillStyle = palette.css(palette.accent, clamp(0.22 + lit * 0.78, 0.2, 1));
              ctx.beginPath();
              ctx.moveTo(wx, wy - 6);
              ctx.lineTo(wx + 4, wy + 2);
              ctx.lineTo(wx - 4, wy + 2);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Needle spire, live gilded Art Deco radio broadcast waveform & pulsing beacon
          const needleBase = heroTop - crownTiers * height * 0.045;
          const needleTop = Math.max(height * 0.06, needleBase - height * (0.14 + audio.treble * 0.035));
          drawPinstripeRule(ctx, hcx, needleBase, hcx, needleTop, palette.primary, palette.accent, 4, 1.4);
          // Live concentric broadcast radio wave arcs tracing audio.waveform outward from spire tip
          ctx.save();
          const wfLen = audio.waveform.length;
          for (let ring = 0; ring < 3; ring++) {
            const ph = ((sceneTime * 0.48 + ring / 3) % 1);
            const rr = 22 + ph * Math.min(width, height) * 0.34;
            ctx.strokeStyle = palette.css(ring % 2 === 0 ? palette.accent : palette.primary, (1 - ph) * 0.55);
            ctx.lineWidth = 1.6 - ph * 0.8;
            ctx.beginPath();
            for (let i = 0; i <= 64; i++) {
              const u = i / 64;
              const ang = -Math.PI + u * Math.PI;
              const sample = audio.waveform[Math.floor(u * (wfLen - 1))] ?? 0;
              const r = rr + sample * (18 + audio.energy * 26) * (1 - ph * 0.4);
              const px = hcx + Math.cos(ang) * r;
              const py = needleTop + Math.sin(ang) * r * 0.58;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          ctx.restore();
          drawStarburstMedallion(ctx, hcx, needleTop, 16 + audio.energy * 12, 8, sceneTime * 0.3, palette.primary, palette.accent, 1.3);

          // Expanding starburst flares on click / phrase cue
          for (let i = flares.length - 1; i >= 0; i--) {
            const fl = flares[i];
            fl.r += 220 * dt;
            fl.life -= dt * 1.1;
            if (fl.life <= 0) {
              flares.splice(i, 1);
              continue;
            }
            ctx.save();
            ctx.globalAlpha = fl.life;
            drawStarburstMedallion(ctx, fl.x, fl.y, fl.r * 0.35, 12, sceneTime * 0.9, palette.primary, palette.accent, 1.1);
            ctx.restore();
          }

          // Crisp horizontal Art Deco foreground pinstripe plinth
          drawPinstripeRule(ctx, width * 0.04, height * 0.95, width * 0.96, height * 0.95, palette.primary, palette.accent, 6, 1.5);
        },
      };
    },
  },

  // 2. Gilded Peacock Fans
  {
    meta: {
      id: 'deco-great-gatsby-fans',
      name: 'Gilded Peacock Fans',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Layered rows of shimmering Art Deco peacock fan scallops opening and undulating with inlaid brass hairlines and diamond pips.',
      tags: ['art-deco', 'gatsby', 'peacock', 'fans', 'scallops', 'pattern'],
      energyRange: [0.05, 0.9],
      bestFor: ['swing groove', 'cocktail jazz', 'vocal ballads', 'glamour stage'],
      interactionHint: 'Sweep pointer across the stage to ripple the fans open; click to trigger a diagonal shimmer wave.',
      defaultParams: { palette: 'emerald-smoke', trail: 0.12, bloom: 0.35, decoFrame: 'marquee-double', decoAccent: 0.6 },
      customParams: [
        { type: 'range', key: 'fanColumns', label: 'Fan Columns', min: 4, max: 12, step: 1, default: 7 },
        { type: 'range', key: 'fanRows', label: 'Fan Rows', min: 3, max: 9, step: 1, default: 6 },
        { type: 'range', key: 'ribsPerFan', label: 'Ribs per Fan', min: 5, max: 19, step: 2, default: 11 },
        { type: 'range', key: 'shimmer', label: 'Brass Shimmer', min: 0, max: 1, step: 0.05, default: 0.72 },
        { type: 'toggle', key: 'counterRipple', label: 'Counter Ripple', default: true },
      ],
    },
    create2D: () => {
      let waveTime = -10;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#d1fae5' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          const cols = Math.max(4, Math.round(Number(custom.fanColumns ?? 7)));
          const rows = Math.max(3, Math.round(Number(custom.fanRows ?? 6)));
          const ribs = Math.max(5, Math.round(Number(custom.ribsPerFan ?? 11)));
          const shimmer = Number(custom.shimmer ?? 0.72);
          const counterRipple = custom.counterRipple !== false;

          if (pointer.justClicked || audio.cues.phraseHit) waveTime = sceneTime;

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const cellW = width / (cols - 0.5);
          const rowH = height / (rows - 0.5);
          const baseR = Math.max(cellW * 0.58, rowH * 0.92) * (0.9 + params.scale * 0.14);
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          for (let r = rows + 1; r >= -1; r--) {
            const ox = r % 2 === 0 ? 0 : cellW * 0.5;
            for (let c = -1; c <= cols + 1; c++) {
              const fx = c * cellW + ox;
              const fy = r * rowH + rowH * 0.35;
              const distP = Math.hypot(fx - pointer.x * width, fy - pointer.y * height) / Math.hypot(width, height);
              const waveDist = Math.abs(distP - (sceneTime - waveTime) * 0.65);
              const waveBoost = waveTime > -5 && waveDist < 0.18 ? Math.cos((waveDist / 0.18) * Math.PI * 0.5) : 0;

              const specIdx = Math.min(127, Math.abs((c * 7 + r * 11) % 100));
              const sp = audio.spectrum[specIdx] ?? 0.25;
              const ripple = Math.sin(sceneTime * 1.4 + c * 0.7 + r * (counterRipple ? -0.9 : 0.9));
              const fanR = baseR * (0.9 + sp * 0.16 * params.intensity + waveBoost * 0.15 + audio.cues.bassPulse * 0.05);
              const sway = ripple * 0.06 * audio.cues.orientationSign;

              // Outer dark velvet scallop backdrop for crisp overlapping depth
              ctx.fillStyle = mixRgb(palette.bgRgb, palette.secondaryRgb, 0.14 + (r % 2) * 0.08 + sp * 0.15, 1);
              ctx.beginPath();
              ctx.arc(fx, fy, fanR, Math.PI + sway, sway);
              ctx.closePath();
              ctx.fill();

              // Sunburst fan ribs
              drawSunburstFan(
                ctx,
                fx,
                fy,
                fanR * 0.12,
                fanR,
                ribs,
                Math.PI + sway,
                sway,
                palette.css(palette.primary, 0.18 + shimmer * sp * 0.35 + waveBoost * 0.25),
                palette.css(palette.secondary, 0.1 + shimmer * 0.08),
                palette.css(palette.accent, 0.38 + shimmer * 0.45 + waveBoost * 0.35),
                1.05,
                sp * 0.5 + waveBoost * 0.6,
              );

              // Gilded diamond crown pip at each fan crest
              const pipR = 3.5 + sp * 3.5 + waveBoost * 3;
              ctx.fillStyle = palette.css(palette.accent, 0.55 + sp * 0.45);
              ctx.beginPath();
              ctx.moveTo(fx, fy - fanR - pipR);
              ctx.lineTo(fx + pipR * 0.7, fy - fanR);
              ctx.lineTo(fx, fy - fanR + pipR);
              ctx.lineTo(fx - pipR * 0.7, fy - fanR);
              ctx.closePath();
              ctx.fill();
            }
          }
        },
      };
    },
  },

  // 3. Radio City Proscenium
  {
    meta: {
      id: 'deco-radio-city-proscenium',
      name: 'Radio City Proscenium',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Iconic nested telescoping glowing stage arches framing a geometric equalizing horizon and gilded chevron apron.',
      tags: ['art-deco', 'radio-city', 'proscenium', 'arches', 'stage', 'theater'],
      energyRange: [0.1, 1.0],
      bestFor: ['concert intro', 'big band shout', 'encore', 'horns spotlight'],
      interactionHint: 'Move pointer vertically to adjust arch perspective; click to cascade an arch light chase.',
      defaultParams: { palette: 'velvet-crimson', trail: 0.16, bloom: 0.55 },
      customParams: [
        { type: 'range', key: 'archCount', label: 'Nested Arches', min: 4, max: 14, step: 1, default: 9 },
        { type: 'range', key: 'eqBars', label: 'Stage EQ Bars', min: 12, max: 48, step: 4, default: 28 },
        { type: 'range', key: 'chaseSpeed', label: 'Light Chase', min: 0.2, max: 3, step: 0.1, default: 1.2 },
        { type: 'toggle', key: 'showCurtainLines', label: 'Deco Drapery', default: true },
      ],
    },
    create2D: () => {
      let chaseOffset = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.58, color: '#ffe4e6' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const archCount = Math.max(4, Math.round(Number(custom.archCount ?? 9)));
          const eqBars = Math.max(12, Math.round(Number(custom.eqBars ?? 28)));
          const chaseSpeed = Number(custom.chaseSpeed ?? 1.2);
          const showCurtain = custom.showCurtainLines !== false;

          chaseOffset += dt * chaseSpeed * (1 + audio.energy * 1.6) * audio.cues.orientationSign;
          if (pointer.justClicked) chaseOffset += 2.5;

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const horizonY = height * (0.76 + (pointer.y - 0.5) * 0.08);
          const cx = width * 0.5 + (pointer.x - 0.5) * width * 0.08;
          focal = { x: clamp(cx / width, 0.25, 0.75), y: clamp((horizonY - height * 0.18) / height, 0.25, 0.75), color: palette.accent };

          // Telescoping Radio City concentric glowing band arches
          for (let i = 0; i < archCount; i++) {
            const u = 1 - i / archCount;
            const rx = width * (0.14 + u * 0.44) * params.scale;
            const ry = height * (0.18 + u * 0.56) * params.scale;
            const sp = audio.spectrum[Math.floor((i / archCount) * 80)] ?? 0.2;
            const chaseWave = 0.5 + 0.5 * Math.sin(chaseOffset * 3.0 + i * 0.75);
            const lit = clamp(0.28 + chaseWave * 0.45 + sp * 0.42 + audio.cues.bassPulse * 0.2, 0.18, 1);

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(cx, horizonY, rx, ry, 0, Math.PI, 0);
            ctx.closePath();
            ctx.fillStyle = mixRgb(palette.bgRgb, i % 2 === 0 ? palette.primaryRgb : palette.secondaryRgb, 0.08 + lit * 0.22, 1);
            ctx.fill();

            ctx.strokeStyle = palette.css(i % 2 === 0 ? palette.accent : palette.primary, lit);
            ctx.lineWidth = (i === archCount - 1 ? 3.2 : 2.0) + sp * 3.5;
            ctx.shadowColor = i % 2 === 0 ? palette.accent : palette.primary;
            ctx.shadowBlur = params.bloom * 22 * lit;
            ctx.stroke();

            // Fluted vertical side mullions dropping cleanly to the apron
            ctx.shadowBlur = 0;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(cx - rx, horizonY);
            ctx.lineTo(cx - rx, horizonY + height * 0.25);
            ctx.moveTo(cx + rx, horizonY);
            ctx.lineTo(cx + rx, horizonY + height * 0.25);
            ctx.stroke();
            ctx.restore();
          }

          // Geometric radial stage drapery lines inside proscenium
          if (showCurtain) {
            ctx.save();
            ctx.strokeStyle = palette.css(palette.accent, 0.22);
            ctx.lineWidth = 1.1;
            const drapes = 14;
            for (let d = 0; d < drapes; d++) {
              const frac = (d / (drapes - 1)) * 2 - 1;
              const topX = cx + frac * width * 0.12;
              const botX = cx + frac * width * 0.46;
              ctx.beginPath();
              ctx.moveTo(topX, horizonY - height * 0.16);
              ctx.lineTo(botX, horizonY);
              ctx.stroke();
            }
            ctx.restore();
          }

          // Stepped Art Deco stage spectrum equalizer bars across the apron
          const stageW = width * 0.72;
          const startX = (width - stageW) * 0.5;
          const barW = (stageW / eqBars) * 0.72;
          const gap = (stageW / eqBars) * 0.28;
          for (let b = 0; b < eqBars; b++) {
            const sym = Math.abs((b / (eqBars - 1)) * 2 - 1);
            const sp = audio.spectrum[Math.floor((1 - sym) * 64)] ?? 0.15;
            const bh = (12 + sp * height * 0.28 * params.intensity) * (1 - sym * 0.25);
            const bx = startX + b * (barW + gap);
            ctx.fillStyle = b % 2 === 0 ? palette.css(palette.primary, 0.85) : palette.css(palette.accent, 0.82);
            ctx.fillRect(bx, horizonY - bh, barW, bh);
            // Crisp floating cap pip
            ctx.fillStyle = palette.accent;
            ctx.fillRect(bx, horizonY - bh - 6, barW, 3);
          }

          // Perspective Deco floor chevron apron
          ctx.fillStyle = mixRgb(palette.bgRgb, palette.secondaryRgb, 0.18, 1);
          ctx.fillRect(0, horizonY, width, height - horizonY);
          drawChevronBand(
            ctx,
            0,
            horizonY + 14,
            width,
            Math.max(18, (height - horizonY) * 0.24),
            16,
            false,
            palette.css(palette.primary, 0.3),
            palette.css(palette.accent, 0.72),
            1.4,
          );
          drawPinstripeRule(ctx, 0, horizonY, width, horizonY, palette.primary, palette.accent, 6, 1.6);

          // Central sunburst keystone at apex
          drawStarburstMedallion(ctx, cx, horizonY - height * 0.28, 22 + audio.beatPulse * 10, 12, sceneTime * 0.25, palette.primary, palette.accent, 1.15);
        },
      };
    },
  },

  // 4. Metropolis Clockwork Dial
  {
    meta: {
      id: 'deco-metropolis-clockwork',
      name: 'Metropolis Clockwork Dial',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Monumental brass astronomical horology dial with counter-rotating notched gear rings, Roman ticks, and beat-locked sweep hands.',
      tags: ['art-deco', 'metropolis', 'clock', 'gears', 'roman', 'geometric'],
      energyRange: [0.1, 0.9],
      bestFor: ['odd meter', 'drum solo', 'syncopated swing', 'tempo build'],
      interactionHint: 'Move pointer to shift the dial tilt; click to chime a radial harmonic tick pulse.',
      defaultParams: { palette: 'copper-patina', trail: 0.15, bloom: 0.38, decoFrame: 'diamond-keyline', decoAccent: 0.5 },
      customParams: [
        { type: 'range', key: 'ringCount', label: 'Gear Rings', min: 2, max: 6, step: 1, default: 4 },
        { type: 'range', key: 'tickDensity', label: 'Dial Ticks', min: 24, max: 96, step: 12, default: 60 },
        { type: 'range', key: 'gearTeeth', label: 'Gear Teeth', min: 12, max: 40, step: 4, default: 24 },
        { type: 'toggle', key: 'beatLock', label: 'Beat-Lock Hands', default: true },
      ],
    },
    create2D: () => {
      const roman = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      let chime = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f1e3d3' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const ringCount = Math.max(2, Math.round(Number(custom.ringCount ?? 4)));
          const tickDensity = Math.max(24, Math.round(Number(custom.tickDensity ?? 60)));
          const gearTeeth = Math.max(12, Math.round(Number(custom.gearTeeth ?? 24)));
          const beatLock = custom.beatLock !== false;

          if (pointer.justClicked || audio.cues.phraseHit) chime = 1.0;
          chime = Math.max(0, chime - dt * 1.4);

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          // Subtle architectural radial guide grid
          drawDecoLattice(ctx, width, height, 90, 'sunburst-rays', palette.css(palette.primary, 0.14), palette.css(palette.accent, 0.18), sceneTime * 0.2, 0.85, audio.beatPulse * 0.3);

          const cx = width * 0.5 + (pointer.x - 0.5) * 32;
          const cy = height * 0.5 + (pointer.y - 0.5) * 24;
          const maxR = Math.min(width, height) * 0.41 * params.scale;
          focal = { x: cx / width, y: cy / height, color: palette.accent };

          ctx.save();
          ctx.translate(cx, cy);

          // Outer brass bezel rings
          for (const f of [1.06, 1.0, 0.83]) {
            ctx.strokeStyle = f === 1.0 ? palette.accent : palette.primary;
            ctx.lineWidth = f === 1.0 ? 3.2 : 1.4;
            ctx.beginPath();
            ctx.arc(0, 0, maxR * f, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Fine minute/harmonic ticks
          for (let i = 0; i < tickDensity; i++) {
            const a = (i / tickDensity) * Math.PI * 2 - Math.PI * 0.5;
            const isMajor = i % (tickDensity / 12) === 0;
            const sp = audio.spectrum[Math.floor((i / tickDensity) * 100)] ?? 0;
            const r0 = maxR * (isMajor ? 0.84 : 0.91);
            const r1 = maxR * (0.98 + sp * 0.06 * params.intensity + chime * 0.05);
            ctx.strokeStyle = isMajor ? palette.accent : palette.css(palette.primary, 0.72);
            ctx.lineWidth = isMajor ? 2.4 : 1.1;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
            ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.stroke();
          }

          // Roman numeral ring
          ctx.fillStyle = palette.accent;
          ctx.font = `600 ${Math.max(12, Math.round(maxR * 0.095))}px "Space Grotesk", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
            const tx = Math.cos(a) * maxR * 0.74;
            const ty = Math.sin(a) * maxR * 0.74;
            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate(a + Math.PI * 0.5);
            ctx.fillText(roman[i], 0, 0);
            ctx.restore();
          }

          // Counter-rotating notched Art Deco gear rings
          for (let r = 0; r < ringCount; r++) {
            const gr = maxR * (0.62 - r * (0.42 / ringCount));
            const dir = r % 2 === 0 ? 1 : -1;
            const speed = (0.14 + r * 0.09) * dir * audio.cues.orientationSign;
            const rot = sceneTime * speed;
            const teeth = Math.max(8, gearTeeth - r * 4);

            ctx.save();
            ctx.rotate(rot);
            ctx.strokeStyle = r % 2 === 0 ? palette.primary : palette.accent;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let t = 0; t <= teeth * 2; t++) {
              const a = (t / (teeth * 2)) * Math.PI * 2;
              const rr = t % 2 === 0 ? gr : gr - 10;
              const x = Math.cos(a) * rr;
              const y = Math.sin(a) * rr;
              if (t === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();

            // Inner spoke lattice
            ctx.strokeStyle = palette.css(palette.secondary, 0.55);
            ctx.lineWidth = 1.0;
            for (let s = 0; s < 6; s++) {
              const sa = (s / 6) * Math.PI * 2;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(sa) * (gr - 10), Math.sin(sa) * (gr - 10));
              ctx.stroke();
            }
            ctx.restore();
          }

          // Beat-locked geometric diamond clock hands
          const beatClock = beatLock ? audio.cues.musicalTime : sceneTime * 1.8;
          const hands = [
            { angle: (beatClock / 16) * Math.PI * 2 - Math.PI * 0.5, len: maxR * 0.56, w: 12, col: palette.primary },
            { angle: (beatClock / 4) * Math.PI * 2 - Math.PI * 0.5, len: maxR * 0.84, w: 8, col: palette.accent },
            { angle: beatClock * Math.PI * 0.5 - Math.PI * 0.5, len: maxR * 0.94, w: 3.5, col: palette.secondary },
          ];
          for (const h of hands) {
            ctx.save();
            ctx.rotate(h.angle);
            ctx.fillStyle = h.col;
            ctx.beginPath();
            ctx.moveTo(-h.len * 0.16, 0);
            ctx.lineTo(h.len * 0.18, -h.w);
            ctx.lineTo(h.len, 0);
            ctx.lineTo(h.len * 0.18, h.w);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          drawStarburstMedallion(ctx, 0, 0, maxR * (0.14 + chime * 0.05), 8, sceneTime * 0.4, palette.primary, palette.accent, 1.2);
          ctx.restore();
        },
      };
    },
  },

  // 5. Chevron & Diamond Cathedral
  {
    meta: {
      id: 'deco-stained-chevron-cathedral',
      name: 'Chevron & Diamond Cathedral',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Soaring symmetrical stained-glass chevron ribs and luminous diamond lancets pulsing upward with cathedral organ brilliance.',
      tags: ['art-deco', 'chevron', 'cathedral', 'stained-glass', 'symmetry', 'diamonds'],
      energyRange: [0.1, 0.95],
      bestFor: ['spiritual jazz', 'modal vamp', 'brass chorale', 'anthem'],
      interactionHint: 'Move pointer to steer vertical symmetry glow; click to illuminate every lancet upward.',
      defaultParams: { palette: 'arctic-aurora', trail: 0.18, bloom: 0.5 },
      customParams: [
        { type: 'range', key: 'tiers', label: 'Chevron Tiers', min: 5, max: 16, step: 1, default: 10 },
        { type: 'range', key: 'panels', label: 'Lancet Columns', min: 3, max: 9, step: 2, default: 5 },
        { type: 'range', key: 'pitch', label: 'Chevron Pitch', min: 0.2, max: 1.5, step: 0.05, default: 0.8 },
        { type: 'toggle', key: 'invertFlow', label: 'Invert Flow', default: false },
      ],
    },
    create2D: () => {
      let flash = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.45, color: '#c4b5fd' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const tiers = Math.max(5, Math.round(Number(custom.tiers ?? 10)));
          const panels = Math.max(3, Math.round(Number(custom.panels ?? 5)));
          const pitch = Number(custom.pitch ?? 0.8);
          const invert = Boolean(custom.invertFlow);

          if (pointer.justClicked || audio.cues.phraseHit) flash = 1.0;
          flash = Math.max(0, flash - dt * 1.5);

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const colW = width / panels;
          const rowH = height / tiers;
          const flowDir = (invert ? -1 : 1) * audio.cues.orientationSign;
          const flow = sceneTime * 1.2 * params.speed * flowDir;
          focal = { x: pointer.x, y: 0.45, color: palette.accent };

          // Vertical stained-glass lancets filled with traveling chevrons
          for (let c = 0; c < panels; c++) {
            const x0 = c * colW;
            const cx = x0 + colW * 0.5;
            const symIdx = Math.abs(c - Math.floor(panels / 2));

            for (let r = -1; r <= tiers + 1; r++) {
              const offset = ((flow + symIdx * 0.45) % 1 + 1) % 1;
              const y = (r + offset) * rowH;
              const apex = colW * 0.32 * pitch;
              const sp = audio.spectrum[(symIdx * 14 + Math.abs(r * 6)) % 100] ?? 0.25;
              const glow = clamp(sp * 0.72 + flash * 0.45 + audio.beatPulse * 0.16, 0.08, 1);

              const col = (r + c) % 3 === 0 ? palette.primaryRgb : (r + c) % 3 === 1 ? palette.secondaryRgb : palette.accentRgb;
              ctx.fillStyle = mixRgb(palette.bgRgb, col, 0.16 + glow * 0.5, 0.92);
              ctx.beginPath();
              ctx.moveTo(x0, y + apex);
              ctx.lineTo(cx, y);
              ctx.lineTo(x0 + colW, y + apex);
              ctx.lineTo(x0 + colW, y + rowH + apex);
              ctx.lineTo(cx, y + rowH);
              ctx.lineTo(x0, y + rowH + apex);
              ctx.closePath();
              ctx.fill();

              ctx.strokeStyle = palette.css(palette.accent, 0.3 + glow * 0.65);
              ctx.lineWidth = 1.6;
              ctx.stroke();

              // Inset floating diamond pane
              if (glow > 0.38) {
                const dr = Math.min(colW, rowH) * (0.14 + glow * 0.09);
                ctx.fillStyle = palette.css(palette.accent, glow * 0.7);
                ctx.beginPath();
                ctx.moveTo(cx, y + rowH * 0.5 - dr);
                ctx.lineTo(cx + dr * 0.72, y + rowH * 0.5);
                ctx.lineTo(cx, y + rowH * 0.5 + dr);
                ctx.lineTo(cx - dr * 0.72, y + rowH * 0.5);
                ctx.closePath();
                ctx.fill();
              }
            }

            // Crisp architectural column mullion separating lancets
            if (c > 0) {
              drawPinstripeRule(ctx, x0, 0, x0, height, palette.primary, palette.accent, 7, 1.5);
            }
          }

          drawDecoBorder(ctx, width, height, palette.css(palette.primary, 0.72), palette.css(palette.accent, 0.88), 1.5, 32, audio.beatPulse * 0.5);
        },
      };
    },
  },

  // 6. Orient Express Marquetry
  {
    meta: {
      id: 'deco-orient-express-lounge',
      name: 'Orient Express Marquetry',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Warm inlaid walnut-and-brass train carriage marquetry panels gliding past scrolling twilight silhouettes and geometric frosted lamps.',
      tags: ['art-deco', 'orient-express', 'train', 'marquetry', 'brass', 'luxury'],
      energyRange: [0.05, 0.8],
      bestFor: ['late-night lounge', 'bossa nova', 'tenor ballad', 'noir'],
      interactionHint: 'Move pointer horizontally to adjust travel speed; click to chime the carriage brass sconce lamps.',
      defaultParams: { palette: 'amber-vinyl', trail: 0.14, bloom: 0.42 },
      customParams: [
        { type: 'range', key: 'trainSpeed', label: 'Travel Speed', min: 0.2, max: 3, step: 0.1, default: 1.0 },
        { type: 'range', key: 'windowCount', label: 'Window Bays', min: 2, max: 5, step: 1, default: 3 },
        { type: 'range', key: 'inlayDetail', label: 'Inlay Detail', min: 0.2, max: 1, step: 0.05, default: 0.75 },
        { type: 'toggle', key: 'rainStreaks', label: 'Rain Streaks', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(1933);
      const rain = Array.from({ length: 70 }, () => ({ x: rand(), y: rand(), len: 12 + rand() * 26 }));
      let scroll = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.44, color: '#fcd34d' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const speed = Number(custom.trainSpeed ?? 1.0) * (0.65 + pointer.x * 0.9);
          const bays = Math.max(2, Math.round(Number(custom.windowCount ?? 3)));
          const inlay = Number(custom.inlayDetail ?? 0.75);
          const rainOn = custom.rainStreaks !== false;

          scroll += dt * speed * 140 * audio.cues.orientationSign;

          // Deep carriage interior backdrop
          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          // Upper ceiling arch frieze band
          const ceilH = height * 0.16;
          drawChevronBand(ctx, 0, 18, width, ceilH * 0.5, 18, false, palette.css(palette.secondary, 0.28), palette.css(palette.accent, 0.6), 1.2);
          drawPinstripeRule(ctx, 0, ceilH, width, ceilH, palette.primary, palette.accent, 6, 1.4);

          // Lower marquetry wainscot
          const sillY = height * 0.74;
          drawPinstripeRule(ctx, 0, sillY, width, sillY, palette.primary, palette.accent, 6, 1.5);

          const bayW = width / bays;
          const winTop = ceilH + 28;
          const winH = sillY - winTop - 26;
          const winPad = Math.max(26, bayW * 0.14);
          focal = { x: 0.5, y: (winTop + winH * 0.5) / height, color: palette.accent };

          for (let b = 0; b < bays; b++) {
            const bx = b * bayW;
            const wx = bx + winPad;
            const ww = bayW - winPad * 2;

            // Window twilight sky + scrolling geometric hills/poles
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(wx, winTop, ww, winH, [ww * 0.18, ww * 0.18, 6, 6]);
            ctx.clip();

            const wGrad = ctx.createLinearGradient(0, winTop, 0, winTop + winH);
            wGrad.addColorStop(0, mixRgb(palette.bgRgb, palette.primaryRgb, 0.18, 1));
            wGrad.addColorStop(0.75, mixRgb(palette.bgRgb, palette.secondaryRgb, 0.34, 1));
            wGrad.addColorStop(1, mixRgb(palette.bgRgb, palette.accentRgb, 0.22, 1));
            ctx.fillStyle = wGrad;
            ctx.fillRect(wx, winTop, ww, winH);

            // Scrolling stepped geometric hills & telegraph lines
            ctx.fillStyle = palette.bg;
            ctx.beginPath();
            ctx.moveTo(wx, winTop + winH);
            for (let x = 0; x <= ww + 12; x += 12) {
              const worldX = x + bx + scroll * 0.55;
              const hill = Math.sin(worldX * 0.008) * winH * 0.14 + Math.cos(worldX * 0.021) * winH * 0.05;
              ctx.lineTo(wx + x, winTop + winH * 0.72 + hill);
            }
            ctx.lineTo(wx + ww, winTop + winH);
            ctx.closePath();
            ctx.fill();

            // Passing golden signal lanterns
            const poleSpacing = 220;
            const poleOffset = ((-scroll * 1.45) % poleSpacing + poleSpacing) % poleSpacing;
            for (let px = -poleOffset; px < width + poleSpacing; px += poleSpacing) {
              if (px > wx - 10 && px < wx + ww + 10) {
                ctx.strokeStyle = palette.css(palette.accent, 0.35);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(px, winTop);
                ctx.lineTo(px, winTop + winH);
                ctx.stroke();
              }
            }

            if (rainOn) {
              ctx.strokeStyle = palette.css(palette.accent, 0.36);
              ctx.lineWidth = 1.1;
              for (const drop of rain) {
                const dx = wx + ((drop.x * ww - scroll * 0.3) % ww + ww) % ww;
                const dy = winTop + ((drop.y * winH + sceneTime * 290) % winH);
                ctx.beginPath();
                ctx.moveTo(dx, dy);
                ctx.lineTo(dx - 8 * speed, dy + drop.len);
                ctx.stroke();
              }
            }
            ctx.restore();

            // Double brass arched window trim
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.roundRect(wx, winTop, ww, winH, [ww * 0.18, ww * 0.18, 6, 6]);
            ctx.stroke();

            ctx.strokeStyle = palette.primary;
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.roundRect(wx - 7, winTop - 7, ww + 14, winH + 14, [ww * 0.2, ww * 0.2, 8, 8]);
            ctx.stroke();

            // Geometric frosted sconce lamp on each pillar
            const pillarX = bx;
            if (b > 0) {
              const lampY = winTop + winH * 0.38;
              const glow = 0.55 + audio.cues.midPulse * 0.4 + (pointer.justClicked ? 0.3 : 0);
              ctx.save();
              ctx.fillStyle = palette.css(palette.accent, clamp(glow, 0.35, 1));
              ctx.shadowColor = palette.accent;
              ctx.shadowBlur = params.bloom * 26 * glow;
              ctx.beginPath();
              ctx.moveTo(pillarX - 11, lampY - 24);
              ctx.lineTo(pillarX + 11, lampY - 24);
              ctx.lineTo(pillarX + 6, lampY + 26);
              ctx.lineTo(pillarX - 6, lampY + 26);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }

            // Lower marquetry sunburst inlay panel beneath each window
            if (inlay > 0.15) {
              const py = sillY + 18;
              const ph = height - py - 18;
              drawSunburstFan(
                ctx,
                wx + ww * 0.5,
                py + ph,
                8,
                Math.min(ww * 0.48, ph * 0.96),
                Math.max(6, Math.round(inlay * 16)),
                Math.PI,
                0,
                palette.css(palette.primary, 0.24 * inlay),
                palette.css(palette.secondary, 0.12 * inlay),
                palette.css(palette.accent, 0.55 * inlay),
                1.0,
                audio.beatPulse * 0.25,
              );
              ctx.strokeStyle = palette.css(palette.primary, 0.65);
              ctx.lineWidth = 1.4;
              ctx.strokeRect(wx, py, ww, ph);
            }
          }
        },
      };
    },
  },

  // 7. Deco Minimal Line & Prism
  {
    meta: {
      id: 'deco-bauhaus-prism-lines',
      name: 'Deco Minimal Line & Prism',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Ultra-clean Swiss/Art Deco geometric composition of floating intersecting circles, razor hairlines, offset prism bars, and golden diamonds.',
      tags: ['art-deco', 'minimal', 'lines', 'bauhaus', 'shapes', 'swiss', 'clean'],
      energyRange: [0.05, 0.9],
      bestFor: ['cool jazz', 'minimalist intro', 'piano trio', 'album poster'],
      interactionHint: 'Move pointer to parallax the geometric composition; click to cycle the prism orientation.',
      defaultParams: { palette: 'blue-note', trail: 0.1, bloom: 0.22 },
      customParams: [
        { type: 'range', key: 'ringLayers', label: 'Circle Rings', min: 2, max: 8, step: 1, default: 5 },
        { type: 'range', key: 'barPairs', label: 'Prism Bars', min: 2, max: 10, step: 1, default: 5 },
        { type: 'range', key: 'lineDensity', label: 'Drafting Lines', min: 0.2, max: 1, step: 0.05, default: 0.65 },
        { type: 'toggle', key: 'goldenGrid', label: 'Golden Ratio Grid', default: true },
      ],
    },
    create2D: () => {
      let rotOffset = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#f8fafc' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, pointer, custom }) {
          const ringLayers = Math.max(2, Math.round(Number(custom.ringLayers ?? 5)));
          const barPairs = Math.max(2, Math.round(Number(custom.barPairs ?? 5)));
          const lineDensity = Number(custom.lineDensity ?? 0.65);
          const goldenGrid = custom.goldenGrid !== false;

          if (pointer.justClicked || audio.cues.phraseHit) rotOffset += Math.PI * 0.25 * audio.cues.orientationSign;

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          const px = (pointer.x - 0.5) * 44;
          const py = (pointer.y - 0.5) * 32;
          const cx = width * 0.5;
          const cy = height * 0.5;
          const minD = Math.min(width, height);
          focal = { x: 0.5 + (pointer.x - 0.5) * 0.1, y: 0.5 + (pointer.y - 0.5) * 0.1, color: palette.accent };

          // Golden-ratio architectural drafting rules
          if (goldenGrid) {
            const gx1 = width * 0.382;
            const gx2 = width * 0.618;
            const gy1 = height * 0.382;
            const gy2 = height * 0.618;
            ctx.strokeStyle = palette.css(palette.accent, 0.14 + lineDensity * 0.12);
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(gx1, 0); ctx.lineTo(gx1, height);
            ctx.moveTo(gx2, 0); ctx.lineTo(gx2, height);
            ctx.moveTo(0, gy1); ctx.lineTo(width, gy1);
            ctx.moveTo(0, gy2); ctx.lineTo(width, gy2);
            ctx.stroke();
          }

          // Offset intersecting Bauhaus/Deco prism bars pulsing to spectrum
          const barSpacing = Math.max(26, minD * 0.085);
          for (let i = 0; i < barPairs; i++) {
            const u = (i / Math.max(1, barPairs - 1)) - 0.5;
            const sp = audio.spectrum[Math.floor((i / barPairs) * 80)] ?? 0.2;
            const len = minD * (0.28 + sp * 0.42 * params.intensity) * params.scale;
            const thickness = Math.max(6, minD * 0.022);
            const drift = Math.sin(sceneTime * 0.8 + i * 0.9) * 18;

            ctx.save();
            ctx.translate(cx + u * barSpacing * 2.2 + px * (0.4 + i * 0.1), cy + py * 0.3 + drift);
            ctx.rotate(Math.PI * 0.25 + rotOffset * 0.2);
            ctx.fillStyle = i % 2 === 0 ? palette.css(palette.primary, 0.78) : palette.css(palette.secondary, 0.72);
            ctx.fillRect(-len * 0.5, -thickness * 0.5, len, thickness);
            ctx.strokeStyle = palette.accent;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(-len * 0.5 + 4, -thickness * 0.5 + 4, len, thickness);
            ctx.restore();
          }

          // Concentric razor-crisp arcs & offset circles
          for (let r = 1; r <= ringLayers; r++) {
            const f = r / ringLayers;
            const sp = audio.spectrum[(r * 13) % 90] ?? 0.2;
            const rad = minD * (0.1 + f * 0.32) * params.scale * (1 + sp * 0.05);
            const shiftX = Math.sin(sceneTime * 0.45 + r) * 12 * lineDensity + px * f * 0.45;
            const shiftY = Math.cos(sceneTime * 0.35 + r) * 10 * lineDensity + py * f * 0.45;
            const rot = sceneTime * 0.22 * (r % 2 === 0 ? 1 : -1) * audio.cues.orientationSign + rotOffset;

            ctx.strokeStyle = r % 2 === 0 ? palette.accent : palette.primary;
            ctx.lineWidth = r === 1 ? 2.5 : 1.3;
            ctx.beginPath();
            ctx.arc(cx + shiftX, cy + shiftY, rad, rot, rot + Math.PI * (1.2 + f * 0.6));
            ctx.stroke();

            // Endpoint drafting diamond node
            const ex = cx + shiftX + Math.cos(rot) * rad;
            const ey = cy + shiftY + Math.sin(rot) * rad;
            ctx.fillStyle = palette.accent;
            ctx.beginPath();
            ctx.moveTo(ex, ey - 5); ctx.lineTo(ex + 5, ey); ctx.lineTo(ex, ey + 5); ctx.lineTo(ex - 5, ey);
            ctx.closePath(); ctx.fill();
          }

          // Central crisp diamond & vertical pinstripe axis
          drawPinstripeRule(ctx, cx, height * 0.08, cx, height * 0.92, palette.css(palette.primary, 0.5), palette.accent, 6, 1.15);
          drawStarburstMedallion(ctx, cx + px * 0.2, cy + py * 0.2, minD * (0.075 + audio.beatPulse * 0.025), 8, rotOffset + sceneTime * 0.2, palette.primary, palette.accent, 1.1);
        },
      };
    },
  },

  // 8. Gilded Deco Astrolabe
  {
    meta: {
      id: 'deco-celestial-astrolabe',
      name: 'Gilded Deco Astrolabe',
      category: 'art-deco',
      engine: 'canvas2d',
      description: 'Celestial Art Deco planetarium astrolabe with nested brass meridian arcs, orbiting geometric moons, and crisp constellation drafting lines.',
      tags: ['art-deco', 'astrolabe', 'celestial', 'stars', 'brass', 'geometry'],
      energyRange: [0.05, 0.95],
      bestFor: ['space jazz', 'celestial ballad', 'quartet build', 'encore finale'],
      interactionHint: 'Move pointer to tilt the orbital plane; click to fire a golden equinox alignment.',
      defaultParams: { palette: 'midnight-jazz', trail: 0.22, bloom: 0.48, decoFrame: 'chrysler-arch', decoAccent: 0.48 },
      customParams: [
        { type: 'range', key: 'orbitRings', label: 'Orbital Rings', min: 3, max: 8, step: 1, default: 5 },
        { type: 'range', key: 'starCount', label: 'Starbursts', min: 6, max: 24, step: 2, default: 14 },
        { type: 'range', key: 'tilt', label: 'Elliptic Tilt', min: 0.2, max: 1, step: 0.05, default: 0.58 },
        { type: 'toggle', key: 'constellationLines', label: 'Drafting Chords', default: true },
      ],
    },
    create2D: () => {
      const rand = mulberry32(421);
      const stars = Array.from({ length: 48 }, () => ({ x: rand(), y: rand(), r: 1 + rand() * 2.2, p: rand() * Math.PI * 2 }));
      let equinox = 0;
      let focal: FocalPoint = { x: 0.5, y: 0.5, color: '#fef3c7' };
      return {
        getFocalPoint: () => focal,
        render({ ctx, width, height, audio, params, palette, sceneTime, dt, pointer, custom }) {
          const orbits = Math.max(3, Math.round(Number(custom.orbitRings ?? 5)));
          const starCount = Math.max(6, Math.round(Number(custom.starCount ?? 14)));
          const tilt = clamp(Number(custom.tilt ?? 0.58) + (pointer.y - 0.5) * 0.25, 0.2, 1.0);
          const showChords = custom.constellationLines !== false;

          if (pointer.justClicked || audio.cues.phraseHit) equinox = 1.0;
          equinox = Math.max(0, equinox - dt * 1.1);

          ctx.fillStyle = palette.bg;
          ctx.fillRect(0, 0, width, height);

          // Crisp twinkling starfield
          for (const st of stars) {
            const tw = 0.28 + 0.72 * Math.abs(Math.sin(sceneTime * 1.8 + st.p));
            ctx.fillStyle = palette.css(palette.accent, tw * 0.72);
            ctx.beginPath();
            ctx.arc(st.x * width, st.y * height, st.r, 0, Math.PI * 2);
            ctx.fill();
          }

          const cx = width * 0.5;
          const cy = height * 0.5;
          const maxR = Math.min(width, height) * 0.41 * params.scale;
          focal = { x: 0.5, y: 0.5, color: palette.accent };

          const nodes: Array<[number, number]> = [];
          ctx.save();
          ctx.translate(cx, cy);

          // Meridian compass crosshair hairlines
          ctx.strokeStyle = palette.css(palette.primary, 0.26);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-maxR * 1.15, 0); ctx.lineTo(maxR * 1.15, 0);
          ctx.moveTo(0, -maxR * 1.15); ctx.lineTo(0, maxR * 1.15);
          ctx.stroke();

          for (let i = 1; i <= orbits; i++) {
            const f = i / orbits;
            const rx = maxR * (0.24 + f * 0.76);
            const ry = rx * (tilt + (1 - tilt) * f * 0.35);
            const rot = (i * 0.38) + (pointer.x - 0.5) * 0.5 + sceneTime * 0.08 * (i % 2 === 0 ? 1 : -1) * audio.cues.orientationSign;
            const sp = audio.spectrum[(i * 15) % 90] ?? 0.25;

            ctx.save();
            ctx.rotate(rot);
            ctx.strokeStyle = i % 2 === 0 ? palette.accent : palette.primary;
            ctx.lineWidth = 1.2 + sp * 1.4;
            ctx.beginPath();
            ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Orbiting moons / diamond astrolabe beads
            const moons = i <= 2 ? 1 : 2;
            for (let m = 0; m < moons; m++) {
              const a = sceneTime * (0.35 + (orbits - i) * 0.14) * (m === 0 ? 1 : -0.7) + i * 1.7;
              const mx = Math.cos(a) * rx;
              const my = Math.sin(a) * ry;
              const mr = 5 + sp * 7 + equinox * 4;
              ctx.fillStyle = m % 2 === 0 ? palette.accent : palette.secondary;
              ctx.beginPath();
              ctx.arc(mx, my, mr, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = palette.bg;
              ctx.lineWidth = 1.4;
              ctx.stroke();

              // Convert local moon to world-centered coords for constellation chords
              const cr = Math.cos(rot), sr = Math.sin(rot);
              nodes.push([mx * cr - my * sr, mx * sr + my * cr]);
            }
            ctx.restore();
          }

          // Crisp constellation chord drafting lines linking orbiting moons
          if (showChords && nodes.length > 2) {
            ctx.strokeStyle = palette.css(palette.accent, 0.32 + equinox * 0.45);
            ctx.lineWidth = 1.05;
            ctx.beginPath();
            for (let i = 0; i < nodes.length; i++) {
              const a = nodes[i];
              const b = nodes[(i + 1) % nodes.length];
              ctx.moveTo(a[0], a[1]);
              ctx.lineTo(b[0], b[1]);
            }
            ctx.stroke();
          }

          // Rim starburst ticks
          for (let s = 0; s < starCount; s++) {
            const a = (s / starCount) * Math.PI * 2 + sceneTime * 0.05;
            const sx = Math.cos(a) * maxR * 1.06;
            const sy = Math.sin(a) * maxR * 1.06;
            const r = s % 2 === 0 ? 8 + audio.beatPulse * 4 : 4;
            drawStarburstMedallion(ctx, sx, sy, r, 4, a, palette.primary, palette.accent, 0.9);
          }

          // Central radiant solar medallion
          drawStarburstMedallion(
            ctx,
            0,
            0,
            maxR * (0.16 + audio.cues.bassPulse * 0.04 + equinox * 0.05),
            12,
            sceneTime * 0.28 * audio.cues.orientationSign,
            palette.primary,
            palette.accent,
            1.4,
          );
          ctx.restore();
        },
      };
    },
  },
];
