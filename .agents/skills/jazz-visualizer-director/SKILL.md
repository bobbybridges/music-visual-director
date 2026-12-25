---
name: jazz-visualizer-director
description: >-
  Choreograph cohesive, multi-scene audio-reactive concert shows (.show.json) for
  the Nocturne Viz web audio visualizer (140 scenes, 20 palettes, modular Art Deco stage, live keyframes). Use whenever
  the user wants an LLM to analyze a song or jazz piece and control visualizer
  scenes, palettes, transitions, and parameter automation to form one unified
  audiovisual track.
---

# Jazz Visualizer Director

Act as a live jazz concert visual director. Given an audio file (or a song's
structure, tempo, instrumentation, and mood), produce a validated
`*.show.json` track that flows cohesively through distinct scenes from the
140-scene Nocturne Viz library.

## Workflow

1. **Analyze the song**
   - If the user provides a `.wav` file (or `.mp3`/`.flac`/`.m4a` when `ffmpeg` is available):
     ```bash
     python .agents/skills/jazz-visualizer-director/scripts/analyze_song.py "<audio_path>" --out analysis.json
     ```
   - Alternatively, accept an `OfflineSongAnalysis` JSON exported directly from the web app's **AI Director** modal.
   - If no audio file is available, ask briefly for (or infer from the user's description) duration, BPM, time signature, instrumentation, and structural sections (e.g., Intro, Head, Bass Solo, Piano Solo, Sax Solo, Drum Solo, Shout Chorus, Coda).

2. **Load the scene catalog & choreography guide**
   - Read [references/scene-catalog.json](./references/scene-catalog.json) to obtain all valid `sceneId` values, `palettes`, `paramRanges`, `audioFocusOptions`, `transitionTypes`, and `easingTypes`.
   - Read [references/choreography-guide.md](./references/choreography-guide.md) for concert lighting discipline, palette progression arcs, and jazz section-to-scene pairing strategies.

3. **Design a cohesive visual arc**
   - Keep **1 to 3 complementary palettes** across the entire track so all cues feel like one unified concert visual piece rather than random presets.
   - Assign **one cue per musical section** (typically 5–12 cues for a 2–6 minute tune, each ≥12s unless intentionally doing a rapid drum break).
   - Never jump abruptly from simple minimal geometry to blinding neon chaos without an intentional musical climax. Build complexity gradually: e.g., `oscilloscope` / `euclidean` → `jazz` / `escher` → `physics` / `organic` → `fractals2d` / `fractals3d` / `three3d` → calm `oscilloscope` or `jazz-vinyl-grooves` coda.
   - Match `audioFocus` to the featured soloist (`bass` for upright bass, `mid` for horns/piano, `treble` for brushed cymbals/vibraphone, `beat` for drum solos, `full` for ensemble tutti).
   - Add **1–3 subtle `automation` curves** per cue (e.g., sweeping `complexity`, `scale`, `bloom`, `rotation`, or scene-specific `custom.<key>` ranges when listed under `customParams` in `scene-catalog.json`) so scenes evolve organically within a solo.
   - When a scene defines `customParams` in `scene-catalog.json` (like the interactive Escher & Op-Art dioramas), populate `cue.params.custom` to tailor its architecture style, motifs, walker/marble counts, and optical modes to the song's mood!
   - Use **geometric shape-morph transitions** (`shape-morph`, `deco-fan-unfold`, `diamond-tile-morph`, `kaleido-shard-morph`, `chevron-louver-wipe`, `ziggurat-iris`, `ribbon-weave-morph`) to blend crisp geometric scenes cleanly instead of muddy opacity fades. You can also layer **Modular Art Deco Stage** options per cue (`decoFrame`: `none | proscenium | chrysler-arch | ziggurat-corner | marquee-double | diamond-keyline`; `decoMotif`: `none | sunburst-rays | fan-scales | chevron-weave | diamond-lattice | compass-halo`; `decoAccent`: `0..1`; `decoLineWeight`: `0.5..3`).
  - Use smooth transitions (`crossfade`, `dissolve-black`, `iris-wipe`, `zoom-blend`) OR **narrative story-chain transitions** (`follow-zoom`, `door-slide`, `water-morph`, `pan-dolly`, `curtain-iris`) when linking **Slice of Life** scenes (e.g., `life-subway-car` → `door-slide` → `life-subway-station`, or `life-koi-pond` → `water-morph` → `life-bear-river` → `follow-zoom` → `life-sushi-conveyor`). Reserve `flash-cut` strictly for big-band brass hits or climactic drops.

4. **Write & validate the show JSON**
   - Save to `public/shows/<song-slug>.show.json` (using `ShowTrack` schema v`1.0`; see [examples/midnight-quartet.show.json](./examples/midnight-quartet.show.json) and [examples/cosmic-big-band.show.json](./examples/cosmic-big-band.show.json)).
   - Validate strictly:
     ```bash
     python .agents/skills/jazz-visualizer-director/scripts/validate_show.py public/shows/<song-slug>.show.json --catalog .agents/skills/jazz-visualizer-director/references/scene-catalog.json
     ```
   - Fix any reported errors until validation exits `0`.

5. **Deliver to the user**
   - Provide a concise cue-sheet summary explaining the visual arc and palette choice.
   - Instruct the user to load it via:
     - `http://localhost:5173/?show=/shows/<song-slug>.show.json` (add `&concert=1` for full-bleed stage projection), OR
     - **AI Director** modal → paste JSON, OR drag-and-drop the `.show.json` onto the browser window.
   - Mention **Live Concert Cues** mode in the bottom Timeline dock for live improvised jazz bands (lets the operator hit `Space` when the soloist finishes, regardless of solo length).
