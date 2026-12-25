# Jazz Concert Choreography Guide

Directing visuals for a live jazz band is fundamentally different from EDM/festival visuals. Jazz breathes, swings, listens, and leaves space.

## 1. Stage Lighting Discipline
- **Respect the musicians**: Keep `intensity` around `0.65–1.15` for ballads and `0.95–1.45` for climaxes. Avoid harsh full-white strobing.
- **Avoid rapid scene cuts**: Hold each cue at least `14–35s` so the audience inhabits each visual environment.
- **Match trail persistence to tempo**:
  - Slow ballads (`60–88 BPM`): higher `trail` (`0.45–0.82`) for silky phosphor/ink persistence.
  - Uptempo swing / fusion (`115–160 BPM`): lower `trail` (`0.10–0.38`) so rhythms stay crisp.

## 2. Cohesive Palette Arcs
Choose **one anchor palette** and at most **two neighboring palettes** per song:
- **Nocturnal Quartet**: `midnight-jazz` → `blue-note` → `amber-vinyl`
- **Gilded Brass Big Band**: `golden-brass` → `champagne-noir` → `solar-flare`
- **Woodcut / Escher Intellectual**: `escher-woodcut` → `monochrome-ink` → `copper-patina`
- **Cosmic / Spiritual Jazz (Sun Ra / Coltrane)**: `cosmic-violet` → `bioluminescent` → `arctic-aurora`
- **Smoky Club / Hard Bop**: `velvet-crimson` → `amber-vinyl` → `golden-brass`
- **Modern Electric Fusion**: `cyber-cyan` → `neon-tokyo` → `cosmic-violet`

## 3. Mapping Musical Sections to Scene Categories
| Section / Solo | Recommended Categories | Example Scenes | `audioFocus` |
|---|---|---|---|
| Quiet Intro / Rubato | `oscilloscope`, `euclidean`, `jazz` | `osc-crt-trace`, `osc-lissajous-xy`, `geo-flower-of-life`, `jazz-smoky-spotlights` | `full` or `treble` |
| Head / Main Theme | `jazz`, `escher`, `euclidean` | `jazz-blue-note-blocks`, `escher-impossible-stairs`, `escher-poincare-disk`, `geo-concentric-arcs` | `mid` or `full` |
| Upright Bass Solo | `oscilloscope`, `physics`, `shaders` | `osc-string-harmonics`, `phys-sand-dunes`, `shd-ferrofluid-spikes`, `frac3d-gyroid-cavern` | `bass` |
| Piano / Rhodes Solo | `physics`, `jazz`, `fractals2d` | `phys-fluid-curl`, `jazz-piano-cascade`, `phys-boids-flock`, `frac2d-newton-basins` | `mid` or `lowMid` |
| Sax / Trumpet Solo | `fractals2d`, `three3d`, `organic` | `frac2d-julia-morph`, `3d-ribbon-vortex`, `org-bioluminescent-jelly`, `jazz-brass-bell` | `mid` or `highMid` |
| Drum / Percussion Solo | `euclidean`, `physics`, `organic` | `geo-euclidean-rhythm`, `phys-fireworks-burst`, `phys-spring-web`, `org-lightning-branches` | `beat` |
| Shout Chorus / Peak Climax | `fractals3d`, `three3d`, `shaders` | `frac3d-mandelbulb`, `frac3d-blackhole-accretion`, `3d-cube-monolith`, `shd-tunnel-warp` | `full` |
| Coda / Quiet Outro | `oscilloscope`, `jazz`, `shaders` | `jazz-vinyl-grooves`, `osc-lissajous-xy`, `shd-starfield-warp`, `org-ink-diffusion` | `lowMid` or `full` |

## 4. Transitions & Easing
- **Geometric Shape-Morph Transitions (Recommended Default)**:
  - `shape-morph` (`1.4–2.0s`): rotating parametric polygon morphs (`diamond → hex → star → sunburst`) clipping the incoming scene inside triple gilded echoes.
  - `deco-fan-unfold` (`1.6–2.2s`): 14 alternating Art Deco sunburst fan blades sweep open in opposite directions.
  - `diamond-tile-morph` (`1.8–2.4s`): interlocking 9×5 diamond lattice flips in a crisp 3D perspective wave.
  - `kaleido-shard-morph` (`1.6–2.2s`): counter-rotating concentric stained-glass shard rings expand into place.
  - `chevron-louver-wipe` (`1.5–2.1s`): 8 V-chevron architectural ribbons slide across with double brass rails.
  - `ziggurat-iris` (`1.6–2.2s`): 5-tier stepped Art Deco portal closes with a golden drafting gleam and reopens.
  - `ribbon-weave-morph` (`1.6–2.2s`): 12 alternating pinstripes slide in and weave to full height.
- **Narrative / Slice-of-Life Transitions**:
  - `follow-zoom` (`1.8–2.4s`): dives straight into the outgoing scene's tracked character/object (`getFocalPoint()`, e.g., Featured Subway Traveler, Golden Koi, Leaping Salmon) and opens onto the next world!
  - `door-slide` (`1.8–2.4s`): symmetrical brass & pastel metro doors slide shut then glide open onto the next station/room.
  - `water-morph` (`2.0–2.6s`): undulating liquid foam wave sweeps upward between water-linked scenes (e.g., *Koi Pond → Bear Salmon Waterfall → Conveyor Sushi*).
  - `pan-dolly` (`1.8–2.4s`): Wes Anderson single-take lateral dollhouse tracking dolly across adjacent rooms.
  - `curtain-iris` (`1.8–2.4s`): vintage cinema aperture closing around the focal subject with a golden ring.
- **Classic Transitions**:
  - `crossfade` (`2.0–3.5s`, `easeInOutCubic`): universal smooth blend for continuous jazz flow.
  - `dissolve-black` (`2.5–3.5s`): theatrical curtain breath between major movements.
  - `iris-wipe` (`1.6–2.4s`): playful mid-century cinema transition entering a solo.
  - `zoom-blend` (`1.8–2.6s`): stepping deeper into fractals or 3D space worlds.
  - `flash-cut` (`0.5–0.8s`): use sparingly for shout-chorus downbeats or dramatic cymbal crashes.

## 5. Designing Parameter Automation
Every cue benefits from gentle motion across `[startTime, endTime]`:
- Opening solo cue: ramp `complexity` from `0.25` → `0.75` and `intensity` from `0.75` → `1.15`.
- Climactic peak: ramp `scale` from `0.9` → `1.35` and `bloom` from `0.45` → `0.8`.
- Resolution/coda: ramp `speed` from `1.0` → `0.35` and `intensity` from `0.95` → `0.55`.
- Use `sinePulse` easing on `rotation` or `scale` so parameters rise mid-solo and breathe back down cleanly.

## 6. Live Concert Band Tip
In live jazz, solos rarely last the exact same number of bars twice. Switch the web app's Timeline dock to **Live Concert Cues** mode: the current cue holds its scene and breathes live with the microphone/line-in feed until the operator presses `Space` to advance smoothly into the next soloist's scene!
