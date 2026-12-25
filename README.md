# Nocturne Viz — Procedural Jazz Audio Visualizer Library, Concert Studio & AI Director Skill

A web-based procedural audio visualizer studio and framework-agnostic TypeScript library featuring **120 distinct scenes** across **11 visual disciplines**, built for live jazz band concerts and AI-choreographed audiovisual tracks.

## Highlights

- **Bespoke Scene Controls & Interactive Dioramas** — rich per-scene sliders and pointer interactivity across Escher/Op-Art dioramas and Slice of Life real-world environments.
- **Real-Time AudioCues Engine** — beat- and bar-synced colors, orientations, spawning, and phrase-synced transitions, paired with a live `B M H P [BPM]` cue monitor.
- **10 Seamless Procedural Transitions** — `crossfade`, `flash-cut`, `zoom-warp`, `radial-wipe`, `kaleido-melt`, `follow-zoom`, `door-slide`, `water-morph`, `pan-dolly`, and `curtain-iris` with focal-point handoff.
- **5 Bundled `.show.json` Tracks** — `midnight-transit-story`, `koi-to-sushi-odyssey`, `escher-impossible-suite`, `midnight-quartet`, and `cosmic-big-band`.

## Quick Start

```bash
git clone https://github.com/bobbybridges/music-visual-director.git && cd music-visual-director
npm install
npm run dev
```

Open `http://localhost:5173`.
- Click **Play** to start the built-in procedural **Jazz Synth Demo** (3 live grooves: *Midnight Quartet*, *Blue Note Swing*, *Cosmic Fusion*).
- Switch to **Audio File** (or drag-and-drop an `.mp3`/`.wav` onto the window) to visualize your own tracks.
- Switch to **Live Mic** during a concert to react directly to stage microphones or a mixer line-in (feedback-safe: live mic input is never routed back to speakers).
- Press **`H`** to enter pure **Concert Projection Mode** (hides all UI), **`F`** for fullscreen, **`Space`** to play/pause (or advance to the next cue in **Live Concert Cues** mode), and **`[` / `]`** to step through scenes.

## Scene Library (120 Scenes · 11 Categories)

1. **Oscilloscope & Waveforms (11)** — CRT phosphor trace, XY Lissajous harmonograph, polar radial scope, Fourier epicycles, spirograph rose, perspective ribbons, pulsar spectrogram ridges, radar scope, Chladni acoustic plate, plucked strings, Takens phase portrait.
2. **Euclidean & Sacred Geometry (11)** — nested polygons, Flower of Life, Metatron's cube, Fibonacci phyllotaxis, Voronoi stained glass, constellation mesh, N-fold vector mandala, Bauhaus concentric arcs, interlocking triangles, Bjorklund Euclidean polyrhythms, Apollonian packing.
3. **M.C. Escher & Op-Art (11)** — Penrose impossible staircase, Necker tumbling blocks, aperiodic Penrose P3 tiling, Poincaré hyperbolic disk (GLSL), Penrose tribar, metamorphosis hex field, Truchet labyrinth, Vasarely op-art vortex (GLSL), Droste infinite spiral (GLSL), Cairo pentagons, Escher aqueduct loop.
4. **Jazz Stage & Retro (11)** — Blue Note constructivist blocks, spinning vinyl LP, piano cascade waterfall, brass bell blooms, neon marquee, smoky stage spotlights, Kandinsky improvisation, Mondrian Broadway Boogie-Woogie, Art Deco sunburst, analog VU console, musical staff constellation.
5. **Physics Simulations (11)** — Reynolds boids flock, N-body orbital gravity, chaotic double pendulums, silk cloth mesh, dipole magnetic field, curl-noise fluid flow, elastic billiard collisions, ballistic fireworks, cymatic sand dunes, Hookean spring lattice, shallow-water wave equation tank.
6. **Organic & Cellular (11)** — Gray-Scott reaction-diffusion coral, Physarum slime mold, recursive L-system tree, Conway's Game of Life, bioluminescent jellyfish, borealis aurora curtains (GLSL), Lichtenberg lightning, Sumi-e ink blossoms, neural synapses, mycelium tendrils, solar eclipse corona (GLSL).
7. **2D Fractals & Chaos (11)** — orbit-trapped Mandelbrot, morphing Julia set, Burning Ship, Newton basins, infinite Sierpinski carpet, Heighway dragon curve, Barnsley IFS fern, Clifford strange attractor, Lorenz chaos butterfly, FBM domain warping, kaleidoscopic IFS cathedral.
8. **3D Raymarched Fractals (11)** — Mandelbulb, infinite Menger sponge, 3D Apollonian vaults, Sierpinski tetrahedron, Mandelbox citadel, 4D quaternion Julia coral, pseudo-Kleinian arches, bioluminescent gyroid cavern, octahedral KIFS chandelier, iridescent metaballs, relativistic black hole accretion disk.
9. **Three.js 3D Worlds (11)** — wireframe audio terrain, iridescent torus knot, 12K spiral galaxy, exploding icosahedron core, instanced monolith equalizer matrix, silk ribbon vortex, geometric ring tunnel, celestial gyroscope orrery, DNA spectrum helix, brutalist colonnade, parametric Möbius band.
10. **Optics & Volumetric Shaders (11)** — harmonic plasma, underwater Voronoi caustics, volumetric nebula, hyperspace wormhole warp, iridescent silk, chromatic glass prism beams, deep parallax starfield, retro lava lamp, mirrored kaleidoscope chamber, metallic ferrofluid spikes, dual-sun liquid horizon.
11. **Slice of Life (10)** — Wes Anderson-inspired geometric real-world scenes with moving characters, procedural choreography, and focal-point story transitions:
    - `life-subway-car`, `life-subway-station`, `life-rainy-cafe`, `life-rooftop-jazz`, `life-vinyl-shop`
    - `life-koi-pond`, `life-bear-river`, `life-sushi-conveyor`, `life-ferris-pier`, `life-greenhouse-conservatory`

## Using the TypeScript Library

```ts
import { VisualizerEngine, ALL_SCENES } from './src/lib';

const engine = new VisualizerEngine(document.getElementById('stage')!, {
  scenes: ALL_SCENES,
  initialSceneId: 'frac3d-mandelbulb',
  initialParams: { palette: 'cosmic-violet', intensity: 1.15 },
});
engine.start();
```

Build the standalone ES library bundle:
```bash
npm run build:lib
```

## Companion AI Director Skill

Located at `.agents/skills/jazz-visualizer-director/`:
```bash
# 1. Analyze any song (.wav natively; other formats with ffmpeg)
python .agents/skills/jazz-visualizer-director/scripts/analyze_song.py song.wav --out analysis.json

# 2. Ask your LLM to run the jazz-visualizer-director skill on analysis.json
# 3. Validate the generated show against all 120 scenes and 20 palettes
python .agents/skills/jazz-visualizer-director/scripts/validate_show.py public/shows/my-song.show.json \
  --catalog .agents/skills/jazz-visualizer-director/references/scene-catalog.json

# 4. Launch directly in concert projection mode
# http://localhost:5173/?show=/shows/my-song.show.json&concert=1
```

Re-export the catalog whenever you add or edit scenes:
```bash
npm run export:catalog
```
