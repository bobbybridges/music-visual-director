#!/usr/bin/env python3
"""Generate the rapid-fire 65-cue (~5s each) Groovin' Hard experimental art showcase."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / ".agents" / "skills" / "jazz-visualizer-director" / "references" / "scene-catalog.json"
OUT_PUBLIC = ROOT / "public" / "shows" / "groovin-hard.show.json"
OUT_EXAMPLE = ROOT / ".agents" / "skills" / "jazz-visualizer-director" / "examples" / "groovin-hard.show.json"

catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
scenes_by_id = {s["id"]: s for s in catalog["scenes"]}

# (start, end, name, sceneId, palette, finish, focus, frame, motif, trans_type, trans_dur, extra_params, custom_overrides, automation)
RAW_CUES = [
    # Intro & Count-Off (0-28s, 6 cues)
    (0.0, 5.0, "Escher — Impossible Waterfall", "escher-impossible-waterfall", "escher-woodcut", "plotter-paper", "bass", "marquee-double", "none", None, 0.0,
     {"intensity": 0.85, "speed": 1.0, "reactivity": 1.4, "bloom": 0},
     {"flowRate": 1.15, "architectureStyle": "lithograph", "towerFinials": "polyhedra", "showCrosshatch": True},
     [{"param": "custom.flowRate", "from": 0.8, "to": 1.8, "curve": "easeInQuad"}]),
    (5.0, 10.0, "Banknote Guilloche Rosette", "math-guilloche-engraving", "amber-vinyl", "archival-crisp", "bass", "diamond-keyline", "none", "diamond-tile-morph", 0.55,
     {"intensity": 1.0, "speed": 1.1, "reactivity": 1.45, "bloom": 0},
     {"lobes": 12, "layers": 18, "ribbonAmp": 0.6, "paper": "obsidian-gold"},
     [{"param": "custom.ribbonAmp", "from": 0.35, "to": 0.9, "curve": "easeInQuad"}]),
    (10.0, 14.5, "Fischinger — Charcoal Arcs", "fischinger-studie-charcoal", "monochrome-ink", "plotter-paper", "bass", "none", "none", "shape-morph", 0.5,
     {"intensity": 1.1, "speed": 1.15, "reactivity": 1.5, "bloom": 0},
     {},
     []),
    (14.5, 19.0, "Origami Miura-Ori Tessellation", "math-origami-miura-ori", "copper-patina", "archival-crisp", "lowMid", "none", "none", "chevron-louver-wipe", 0.55,
     {"intensity": 1.15, "speed": 1.2, "reactivity": 1.5, "bloom": 0},
     {},
     []),
    (19.0, 23.5, "Blueprint Pop-Up ('All right...')", "gauntlet-blueprint-popup", "blue-note", "archival-crisp", "mid", "none", "none", "ziggurat-iris", 0.55,
     {"intensity": 1.22, "speed": 1.25, "reactivity": 1.55, "bloom": 0},
     {},
     []),
    (23.5, 28.0, "Metropolis Clockwork Pickup", "deco-metropolis-clockwork", "golden-brass", "studio", "beat", "ziggurat-corner", "none", "kaleido-shard-morph", 0.55,
     {"intensity": 1.38, "speed": 1.4, "reactivity": 1.65, "bloom": 0.45},
     {},
     [{"param": "intensity", "from": 1.15, "to": 1.65, "curve": "easeInQuad"}]),

    # Big Band Fanfare (28-42s, 3 cues)
    (28.0, 33.0, "Fanfare — Chrysler Spire", "deco-chrysler-spire", "golden-brass", "studio", "full", "ziggurat-corner", "sunburst-rays", "flash-cut", 0.22,
     {"intensity": 1.65, "speed": 1.45, "reactivity": 1.8, "bloom": 0.62, "decoAccent": 0.88, "decoLineWeight": 1.6},
     {"rayCount": 38, "towerCount": 9, "crownTiers": 7, "beamSweep": 0.9, "litWindows": True},
     [{"param": "scale", "from": 1.0, "to": 1.22, "curve": "easeOutQuad"}]),
    (33.0, 37.5, "Fanfare — Great Gatsby Fans", "deco-great-gatsby-fans", "champagne-noir", "studio", "full", "proscenium", "fan-scales", "deco-fan-unfold", 0.55,
     {"intensity": 1.58, "speed": 1.45, "reactivity": 1.75, "bloom": 0.55, "decoAccent": 0.8},
     {},
     []),
    (37.5, 42.0, "Fanfare — Chevron Cathedral", "deco-stained-chevron-cathedral", "velvet-crimson", "studio", "full", "chrysler-arch", "none", "chevron-louver-wipe", 0.5,
     {"intensity": 1.62, "speed": 1.5, "reactivity": 1.8, "bloom": 0.58},
     {},
     []),

    # Main Theme A — Swinging Head (42-69s, 5 cues)
    (42.0, 47.5, "McLaren — Begone Dull Care", "mclaren-begone-dull-care", "pastel-bauhaus", "film-celluloid", "mid", "none", "none", "deco-fan-unfold", 0.55,
     {"intensity": 1.42, "speed": 1.45, "reactivity": 1.7, "bloom": 0.25},
     {"fpsCadence": 12, "scratchDensity": 1.2, "brushEnergy": 1.25, "movement": "bop-frenzy", "colorPunch": True},
     []),
    (47.5, 53.0, "McLaren — Dots & Loops", "mclaren-dots-and-loops", "acid-prism", "film-celluloid", "mid", "none", "none", "shape-morph", 0.5,
     {"intensity": 1.42, "speed": 1.45, "reactivity": 1.7, "bloom": 0.25},
     {},
     []),
    (53.0, 58.5, "Fischinger — An Optical Poem", "fischinger-optical-poem", "velvet-crimson", "film-celluloid", "mid", "proscenium", "none", "diamond-tile-morph", 0.55,
     {"intensity": 1.45, "speed": 1.4, "reactivity": 1.7, "bloom": 0.35},
     {"discCount": 66, "depthLayers": 6, "choreography": "rhapsody-march", "paperShadows": True},
     []),
    (58.5, 63.5, "Kandinsky Improv Geometry", "jazz-kandinsky-improv", "pastel-bauhaus", "archival-crisp", "mid", "none", "none", "ribbon-weave-morph", 0.5,
     {"intensity": 1.38, "speed": 1.35, "reactivity": 1.65, "bloom": 0},
     {},
     []),
    (63.5, 69.0, "Mondrian Boogie Grid", "jazz-mondrian-boogie", "amber-vinyl", "archival-crisp", "lowMid", "marquee-double", "none", "chevron-louver-wipe", 0.5,
     {"intensity": 1.36, "speed": 1.35, "reactivity": 1.65, "bloom": 0},
     {},
     []),

    # Brass Stabs & Interplay (69-96s, 6 cues)
    (69.0, 73.5, "Saul Bass Kinetic Cutouts", "gauntlet-saul-bass-poster", "acid-prism", "archival-crisp", "mid", "none", "none", "flash-cut", 0.22,
     {"intensity": 1.52, "speed": 1.45, "reactivity": 1.78, "bloom": 0},
     {"sliceShift": 1.05, "showChords": True},
     []),
    (73.5, 78.0, "Radio City Proscenium", "deco-radio-city-proscenium", "velvet-crimson", "studio", "mid", "proscenium", "sunburst-rays", "deco-fan-unfold", 0.55,
     {"intensity": 1.48, "speed": 1.4, "reactivity": 1.75, "bloom": 0.52},
     {},
     []),
    (78.0, 82.5, "Escher — Ascending & Descending", "escher-impossible-stairs", "monochrome-ink", "plotter-paper", "lowMid", "chrysler-arch", "none", "ziggurat-iris", 0.55,
     {"intensity": 1.32, "speed": 1.3, "reactivity": 1.6, "bloom": 0},
     {"walkerCount": 16, "counterMarch": True, "stepHeight": 0.16, "courtyardArt": "compass", "strideBounce": 1.2},
     []),
    (82.5, 87.0, "Escher — Isometric Cubes", "escher-isometric-cubes", "escher-woodcut", "plotter-paper", "lowMid", "none", "none", "diamond-tile-morph", 0.5,
     {"intensity": 1.3, "speed": 1.3, "reactivity": 1.6, "bloom": 0},
     {},
     []),
    (87.0, 91.5, "Bauhaus Prism Lines", "deco-bauhaus-prism-lines", "pastel-bauhaus", "archival-crisp", "mid", "none", "none", "shape-morph", 0.5,
     {"intensity": 1.35, "speed": 1.35, "reactivity": 1.65, "bloom": 0},
     {},
     []),
    (91.5, 96.0, "Blue Note Sleeve Blocks", "jazz-blue-note-blocks", "blue-note", "archival-crisp", "mid", "marquee-double", "none", "chevron-louver-wipe", 0.5,
     {"intensity": 1.38, "speed": 1.35, "reactivity": 1.65, "bloom": 0},
     {},
     []),

    # Tutti Build & Brass Pyramids (96-117s, 4 cues)
    (96.0, 101.0, "PBR 3D — Optical Prism Bench", "pbr-optical-prism-bench", "cosmic-violet", "studio", "full", "diamond-keyline", "none", "kaleido-shard-morph", 0.55,
     {"intensity": 1.52, "speed": 1.4, "reactivity": 1.7, "bloom": 0.55},
     {"iridescence": 0.95, "rotationSpeed": 1.1},
     []),
    (101.0, 106.5, "PBR 3D — Brass Music Box", "pbr-brass-music-box", "golden-brass", "studio", "full", "marquee-double", "none", "shape-morph", 0.5,
     {"intensity": 1.48, "speed": 1.35, "reactivity": 1.68, "bloom": 0.5},
     {},
     []),
    (106.5, 111.5, "PBR 3D — Chladni Brass Plate", "pbr-chladni-brass-plate", "copper-patina", "studio", "full", "none", "compass-halo", "diamond-tile-morph", 0.55,
     {"intensity": 1.52, "speed": 1.4, "reactivity": 1.72, "bloom": 0.52},
     {},
     []),
    (111.5, 117.0, "PBR 3D — Brutalist Concert Hall", "pbr-brutalist-concert-hall", "golden-brass", "studio", "full", "proscenium", "none", "ziggurat-iris", 0.6,
     {"intensity": 1.6, "speed": 1.35, "reactivity": 1.75, "bloom": 0.54},
     {"sunAngle": -0.5, "waterReflect": 0.9, "pillarBounce": 0.85},
     [{"param": "custom.sunAngle", "from": -0.8, "to": 0.8, "curve": "easeInOutCubic"}]),

    # Tenor Sax Solo Part I (117-151s, 7 cues)
    (117.0, 122.0, "Saxophone Bore Blueprint", "diag-saxophone-bore", "golden-brass", "archival-crisp", "mid", "diamond-keyline", "none", "curtain-iris", 0.55,
     {"intensity": 1.28, "speed": 1.25, "reactivity": 1.65, "bloom": 0},
     {},
     []),
    (122.0, 127.0, "John Whitney — Arabesque", "whitney-arabesque", "arctic-aurora", "archival-crisp", "mid", "none", "compass-halo", "ribbon-weave-morph", 0.55,
     {"intensity": 1.38, "speed": 1.35, "reactivity": 1.68, "bloom": 0},
     {"curvePoints": 220, "symmetryFold": 8, "bloomMode": "floral-star"},
     []),
    (127.0, 132.0, "John Whitney — Permutations", "whitney-permutations", "cyber-cyan", "archival-crisp", "mid", "none", "none", "shape-morph", 0.5,
     {"intensity": 1.4, "speed": 1.38, "reactivity": 1.7, "bloom": 0},
     {},
     []),
    (132.0, 136.5, "Escher — Poincare Hyperbolic Disk", "escher-poincare-disk", "cosmic-violet", "studio", "mid", "diamond-keyline", "none", "diamond-tile-morph", 0.55,
     {"intensity": 1.45, "speed": 1.42, "reactivity": 1.72, "bloom": 0.42},
     {"pOrder": 7, "qOrder": 3, "motifStyle": "stained-arcs", "panOrbit": 1.0, "rimGlow": 1.15},
     []),
    (136.5, 141.5, "Escher — Impossible Tribar", "escher-impossible-tribar", "amber-vinyl", "plotter-paper", "mid", "none", "none", "kaleido-shard-morph", 0.55,
     {"intensity": 1.36, "speed": 1.35, "reactivity": 1.68, "bloom": 0},
     {},
     []),
    (141.5, 146.0, "Fourier Epicycle Silhouette", "math-fourier-silhouette", "bioluminescent", "archival-crisp", "mid", "none", "none", "ribbon-weave-morph", 0.5,
     {"intensity": 1.38, "speed": 1.38, "reactivity": 1.7, "bloom": 0},
     {},
     []),
    (146.0, 151.0, "Fischinger — Motion Painting", "fischinger-motion-painting", "velvet-crimson", "film-celluloid", "mid", "none", "none", "deco-fan-unfold", 0.55,
     {"intensity": 1.42, "speed": 1.4, "reactivity": 1.7, "bloom": 0.32},
     {},
     []),

    # Tenor Sax Climax & Brass Punches (151-181s, 6 cues)
    (151.0, 156.0, "Superformula Caustic Bouncers", "math-shape-bouncer-lab", "solar-flare", "archival-crisp", "highMid", "none", "diamond-lattice", "shape-morph", 0.5,
     {"intensity": 1.56, "speed": 1.65, "reactivity": 1.82, "bloom": 0, "trail": 0.42},
     {"arenaShape": "superformula", "sides": 7, "bouncers": 30, "gravity": 0.14, "causticLines": True},
     []),
    (156.0, 161.0, "Fischinger — Wax-Slicing Strata", "fischinger-wax-experiments", "neon-tokyo", "studio", "highMid", "none", "none", "kaleido-shard-morph", 0.55,
     {"intensity": 1.62, "speed": 1.6, "reactivity": 1.82, "bloom": 0.48},
     {"sliceSpeed": 1.4, "waxLayers": 11, "foldComplexity": 1.5},
     []),
    (161.0, 166.0, "Conformal Complex Mapping", "math-conformal-complex", "acid-prism", "archival-crisp", "highMid", "none", "none", "diamond-tile-morph", 0.5,
     {"intensity": 1.55, "speed": 1.55, "reactivity": 1.8, "bloom": 0},
     {},
     []),
    (166.0, 171.0, "Escher — Droste Infinite Spiral", "escher-droste-spiral", "cosmic-violet", "studio", "highMid", "chrysler-arch", "none", "ziggurat-iris", 0.55,
     {"intensity": 1.58, "speed": 1.55, "reactivity": 1.8, "bloom": 0.45},
     {},
     []),
    (171.0, 176.0, "Chromatic Dispersion Prism", "shd-chromatic-prism", "infrared", "studio", "highMid", "none", "none", "kaleido-shard-morph", 0.55,
     {"intensity": 1.6, "speed": 1.58, "reactivity": 1.82, "bloom": 0.55},
     {},
     []),
    (176.0, 181.0, "Kaleidoscopic IFS Burst", "frac2d-kaleido-ifs", "solar-flare", "studio", "highMid", "none", "sunburst-rays", "flash-cut", 0.22,
     {"intensity": 1.68, "speed": 1.62, "reactivity": 1.85, "bloom": 0.58},
     {},
     []),

    # Funky Deep Sax/Brass Soli (181-208s, 5 cues)
    (181.0, 186.5, "McLaren — Synchromy Track", "mclaren-synchromy", "amber-vinyl", "archival-crisp", "lowMid", "marquee-double", "none", "chevron-louver-wipe", 0.5,
     {"intensity": 1.38, "speed": 1.38, "reactivity": 1.65, "bloom": 0},
     {"columns": 7, "stripeScale": 1.05, "scrollSpeed": 1.45, "mirrorStereo": True, "hueBlocks": True},
     []),
    (186.5, 192.0, "McLaren — Lines Vertical & Horiz", "mclaren-lines-vertical-horizontal", "monochrome-ink", "film-celluloid", "lowMid", "none", "none", "shape-morph", 0.5,
     {"intensity": 1.35, "speed": 1.4, "reactivity": 1.65, "bloom": 0},
     {},
     []),
    (192.0, 197.5, "Einstein Hat Aperiodic Monotile", "math-einstein-monotile", "emerald-smoke", "archival-crisp", "lowMid", "diamond-keyline", "none", "diamond-tile-morph", 0.55,
     {"intensity": 1.36, "speed": 1.32, "reactivity": 1.65, "bloom": 0},
     {"tileScale": 1.15, "lineWidth": 1.35, "showKites": True},
     []),
    (197.5, 202.5, "Escher — Cairo Pentagons", "escher-cairo-pentagons", "copper-patina", "plotter-paper", "lowMid", "none", "none", "ribbon-weave-morph", 0.55,
     {"intensity": 1.34, "speed": 1.32, "reactivity": 1.62, "bloom": 0},
     {},
     []),
    (202.5, 208.0, "Escher — Morphing Hex Tiles", "escher-morphing-hex", "bioluminescent", "archival-crisp", "lowMid", "none", "none", "shape-morph", 0.5,
     {"intensity": 1.4, "speed": 1.38, "reactivity": 1.68, "bloom": 0},
     {},
     []),

    # Ensemble Crescendo (208-239s, 6 cues)
    (208.0, 213.0, "Moire Acetate Interference", "math-moire-acetate-loom", "arctic-aurora", "archival-crisp", "mid", "none", "compass-halo", "chevron-louver-wipe", 0.5,
     {"intensity": 1.45, "speed": 1.42, "reactivity": 1.72, "bloom": 0},
     {},
     []),
    (213.0, 218.0, "Op-Art — Vasarely Sphere Vortex", "escher-op-art-vortex", "cyber-cyan", "studio", "mid", "none", "chevron-weave", "shape-morph", 0.55,
     {"intensity": 1.52, "speed": 1.48, "reactivity": 1.78, "bloom": 0.44},
     {"illusionType": "vasarely-sphere", "gridDensity": 14, "warpStrength": 1.35, "chromaticEdge": 0.72, "twistAmount": 1.0},
     []),
    (218.0, 223.5, "Braided Torus Knot Loom", "gauntlet-braided-knot-loom", "neon-tokyo", "archival-crisp", "mid", "none", "none", "ribbon-weave-morph", 0.55,
     {"intensity": 1.48, "speed": 1.48, "reactivity": 1.75, "bloom": 0},
     {},
     []),
    (223.5, 228.5, "Sacred Geometry — Metatron Cube", "geo-metatron-cube", "golden-brass", "archival-crisp", "full", "diamond-keyline", "none", "diamond-tile-morph", 0.5,
     {"intensity": 1.52, "speed": 1.45, "reactivity": 1.78, "bloom": 0},
     {},
     []),
    (228.5, 234.0, "John Whitney — Catalog Analog", "whitney-catalog-analog", "cosmic-violet", "archival-crisp", "full", "none", "none", "kaleido-shard-morph", 0.55,
     {"intensity": 1.55, "speed": 1.52, "reactivity": 1.8, "bloom": 0},
     {},
     []),
    (234.0, 239.0, "Apollonian Kleinian ('Yeah!')", "math-apollonian-kleinian", "solar-flare", "archival-crisp", "full", "ziggurat-corner", "none", "ziggurat-iris", 0.55,
     {"intensity": 1.65, "speed": 1.58, "reactivity": 1.85, "bloom": 0},
     {"foldRadius": 1.04, "iterations": 12},
     [{"param": "custom.foldRadius", "from": 0.88, "to": 1.24, "curve": "easeInQuad"}]),

    # SHOUT CHORUS I (239-259s, 4 cues)
    (239.0, 244.0, "SHOUT I — Penrose Stained Glass", "escher-penrose-tiling", "golden-brass", "studio", "full", "proscenium", "sunburst-rays", "flash-cut", 0.22,
     {"intensity": 1.75, "speed": 1.58, "reactivity": 1.88, "bloom": 0.62, "decoAccent": 0.85},
     {"subdivisions": 4, "ammannBars": True, "tileMode": "stained-glass", "waveFrequency": 11.0, "bevelDepth": 0.85},
     []),
    (244.0, 249.0, "Voronoi Stained Cathedral", "geo-voronoi-stained", "velvet-crimson", "studio", "full", "diamond-keyline", "none", "kaleido-shard-morph", 0.5,
     {"intensity": 1.72, "speed": 1.55, "reactivity": 1.85, "bloom": 0.58},
     {},
     []),
    (249.0, 254.0, "Screaming Brass — 3D Mandelbulb", "frac3d-mandelbulb", "solar-flare", "studio", "highMid", "none", "sunburst-rays", "zoom-blend", 0.5,
     {"intensity": 1.82, "speed": 1.62, "complexity": 0.92, "scale": 1.2, "reactivity": 1.9, "bloom": 0.72},
     {},
     []),
    (254.0, 259.0, "Kleinian 3D Arch Cathedral", "frac3d-kleinian-arches", "acid-prism", "studio", "highMid", "chrysler-arch", "none", "kaleido-shard-morph", 0.5,
     {"intensity": 1.8, "speed": 1.65, "reactivity": 1.9, "bloom": 0.68},
     {},
     []),

    # BUDDY RICH DRUM BREAK (259-271s, 3 rapid 4s cues!)
    (259.0, 263.0, "DRUM BREAK — Blinkity Blank", "mclaren-blinkity-blank", "acid-prism", "film-celluloid", "beat", "none", "none", "flash-cut", 0.2,
     {"intensity": 1.85, "speed": 1.95, "reactivity": 1.98, "bloom": 0.38},
     {"burstRate": 1.4, "blankFrames": 0.16, "colorBursts": True},
     []),
    (263.0, 267.0, "DRUM BREAK — Kit Telemetry", "diag-drum-kit-telemetry", "midnight-jazz", "studio", "beat", "marquee-double", "compass-halo", "shape-morph", 0.4,
     {"intensity": 1.78, "speed": 1.9, "reactivity": 1.95, "bloom": 0.55},
     {"cymbalShimmer": 1.65, "membraneModes": 4, "metronomeRing": True, "stickVectors": True, "blueprintGrid": True},
     []),
    (267.0, 271.0, "DRUM BREAK — Pas de Deux Echo", "mclaren-pas-de-deux", "monochrome-ink", "film-celluloid", "beat", "none", "none", "flash-cut", 0.2,
     {"intensity": 1.82, "speed": 1.95, "reactivity": 1.98, "bloom": 0.45},
     {},
     []),

    # FINAL SHOUT CHORUS II & COLOSSAL FINALE (271-312s, 8 cues)
    (271.0, 276.5, "SHOUT II — Fischinger Allegretto", "fischinger-allegretto", "golden-brass", "film-celluloid", "full", "proscenium", "fan-scales", "deco-fan-unfold", 0.55,
     {"intensity": 1.8, "speed": 1.68, "complexity": 0.92, "scale": 1.18, "reactivity": 1.9, "bloom": 0.58, "decoAccent": 0.85},
     {"diamondRows": 10, "starBurstCount": 10, "syncopation": 1.5, "technicolor": True},
     []),
    (276.5, 281.5, "Whitney — Digital Harmony", "whitney-digital-harmony-chord", "arctic-aurora", "archival-crisp", "full", "none", "none", "ribbon-weave-morph", 0.5,
     {"intensity": 1.75, "speed": 1.65, "reactivity": 1.88, "bloom": 0},
     {},
     []),
    (281.5, 286.5, "Menger Sponge 3D Brutalism", "frac3d-menger-sponge", "golden-brass", "studio", "full", "ziggurat-corner", "none", "ziggurat-iris", 0.5,
     {"intensity": 1.8, "speed": 1.65, "reactivity": 1.9, "bloom": 0.65},
     {},
     []),
    (286.5, 291.5, "Kaleido Warp Tunnel", "shd-kaleido-tunnel", "neon-tokyo", "studio", "full", "none", "none", "kaleido-shard-morph", 0.5,
     {"intensity": 1.85, "speed": 1.75, "reactivity": 1.92, "bloom": 0.68},
     {},
     []),
    (291.5, 296.5, "Kinetic Strandbeest March", "gauntlet-strandbeest-walker", "escher-woodcut", "plotter-paper", "full", "none", "none", "shape-morph", 0.5,
     {"intensity": 1.6, "speed": 1.68, "reactivity": 1.85, "bloom": 0},
     {},
     []),
    (296.5, 301.5, "3D Apollonian Cathedral", "frac3d-apollonian-3d", "cosmic-violet", "studio", "full", "diamond-keyline", "none", "kaleido-shard-morph", 0.5,
     {"intensity": 1.85, "speed": 1.72, "reactivity": 1.92, "bloom": 0.7},
     {},
     []),
    (301.5, 307.0, "FINALE — Whitney Matrix III", "whitney-matrix-iii", "solar-flare", "archival-crisp", "full", "chrysler-arch", "sunburst-rays", "flash-cut", 0.25,
     {"intensity": 1.9, "speed": 1.78, "scale": 1.25, "reactivity": 1.95, "bloom": 0, "decoAccent": 0.9},
     {"elementCount": 60, "elementShape": "hexagon", "railMode": "lissajous", "lineWeight": 2.5},
     [{"param": "custom.elementCount", "from": 40, "to": 72, "curve": "easeInQuad"}]),
    (307.0, 312.0, "FINALE — Blackhole Accretion", "frac3d-blackhole-accretion", "solar-flare", "studio", "full", "proscenium", "sunburst-rays", "zoom-blend", 0.45,
     {"intensity": 1.95, "speed": 1.8, "scale": 1.22, "reactivity": 1.98, "bloom": 0.78},
     {},
     []),

    # Live Ovation Coda (312-325s, 2 cues)
    (312.0, 318.5, "OVATION — Kintsugi Marble", "pbr-kintsugi-marble-gallery", "amber-vinyl", "studio", "full", "proscenium", "none", "curtain-iris", 1.1,
     {"intensity": 1.18, "speed": 0.72, "reactivity": 1.15, "bloom": 0.55},
     {"goldGlow": 1.45, "spinSpeed": 0.65},
     [{"param": "intensity", "from": 1.25, "to": 0.75, "curve": "easeOutQuad"}]),
    (318.5, 325.0, "OVATION — Smoky Spotlights", "jazz-smoky-spotlights", "amber-vinyl", "studio", "full", "proscenium", "none", "crossfade", 1.2,
     {"intensity": 0.85, "speed": 0.55, "reactivity": 0.95, "bloom": 0.48},
     {},
     [{"param": "intensity", "from": 0.9, "to": 0.32, "curve": "easeOutQuad"}]),
]

# Verify uniqueness and exact coverage
seen_scenes = set()
cues = []
for i, row in enumerate(RAW_CUES, 1):
    st, en, name, sid, pal, fin, focus, frame, motif, ttype, tdur, extra, custom_ov, auto = row
    assert sid in scenes_by_id, f"Missing scene in catalog: {sid}"
    assert sid not in seen_scenes, f"Duplicate scene: {sid}"
    seen_scenes.add(sid)

    # Filter custom overrides strictly to catalog schema
    cdefs = {cd["key"]: cd for cd in scenes_by_id[sid].get("customParams", [])}
    custom = {}
    for ck, cv in custom_ov.items():
        if ck in cdefs:
            custom[ck] = cv

    params = {
        "palette": pal,
        "surfaceFinish": fin,
        "audioFocus": focus,
        "decoFrame": frame,
        "decoMotif": motif,
        "decoAccent": extra.get("decoAccent", 0.58 if frame != "none" else 0.0),
        "decoLineWeight": extra.get("decoLineWeight", 1.25),
        "intensity": extra.get("intensity", 1.35),
        "speed": extra.get("speed", 1.35),
        # Tune reactivity for the adaptive contrast curve (1.15-1.45 gives maximum dynamic punch)
        "reactivity": round(min(1.45, max(1.15, extra.get("reactivity", 1.35) * 0.78)), 2),
        "bloom": extra.get("bloom", 0.0 if fin in ("archival-crisp", "plotter-paper") else 0.45),
    }
    for opt_k in ("complexity", "scale", "trail", "rotation", "hueShift"):
        if opt_k in extra:
            params[opt_k] = extra[opt_k]
    if custom:
        params["custom"] = custom

    cue = {
        "id": f"cue-{i:02d}",
        "name": name,
        "startTime": st,
        "endTime": en,
        "sceneId": sid,
        "params": params,
    }
    if ttype is not None:
        # Never use jarring flash-cut transitions — glide smoothly with geometric morphs
        if ttype == "flash-cut":
            morph_cycle = ["deco-fan-unfold", "shape-morph", "diamond-tile-morph", "kaleido-shard-morph", "ribbon-weave-morph", "ziggurat-iris"]
            ttype = morph_cycle[i % len(morph_cycle)]
            tdur = 0.72
        elif tdur < 0.65:
            tdur = 0.68
        cue["transition"] = {"type": ttype, "duration": tdur, "easing": "easeInOutCubic"}
    # Ensure EVERY cue visibly evolves from start to finish with purposeful automation sweeps
    cue_auto = list(auto)
    existing = {a["param"] for a in cue_auto}
    if i < len(RAW_CUES):
        if i % 3 == 0 and "scale" not in existing:
            cue_auto.append({"param": "scale", "from": 0.92, "to": 1.28, "curve": "easeInOutCubic"})
        elif i % 3 == 1 and "hueShift" not in existing:
            cue_auto.append({"param": "hueShift", "from": -28 if i % 2 == 0 else 28, "to": 28 if i % 2 == 0 else -28, "curve": "easeInOutCubic"})
        elif "rotation" not in existing:
            cue_auto.append({"param": "rotation", "from": -0.55 if i % 2 == 0 else 0.55, "to": 0.65 if i % 2 == 0 else -0.65, "curve": "easeInOutCubic"})
        if not auto and "intensity" not in existing:
            cue_auto.append({"param": "intensity", "from": round(max(0.85, params["intensity"] - 0.25), 2), "to": round(min(1.9, params["intensity"] + 0.22), 2), "curve": "easeInQuad"})
    if cue_auto:
        cue["automation"] = cue_auto
    cues.append(cue)

keyframes = [
    {"id": "kf-01", "time": 21.0, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.5}, "label": "Bandleader 'All right...'"},
    {"id": "kf-02", "time": 27.0, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.42}, "label": "Snare Pickup Hit"},
    {"id": "kf-03", "time": 28.2, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.35}, "label": "Fanfare Brass Blast 1"},
    {"id": "kf-04", "time": 34.0, "kind": "click", "target": "stageClick", "value": {"x": 0.32, "y": 0.45}, "label": "Fanfare Brass Blast 2"},
    {"id": "kf-05", "time": 40.4, "kind": "click", "target": "stageClick", "value": {"x": 0.68, "y": 0.38}, "label": "Sustained Brass Swell"},
    {"id": "kf-06", "time": 45.0, "kind": "color", "target": "customColors", "value": ["#12081a", "#ff4d6d", "#ffd166", "#06d6a0"], "label": "McLaren Technicolor Punch"},
    {"id": "kf-07", "time": 55.8, "kind": "color", "target": "customColors", "value": ["#0c0f16", "#ff595e", "#ffca3a", "#1982c4"], "label": "Optical Poem Bauhaus Chord"},
    {"id": "kf-08", "time": 71.0, "kind": "click", "target": "stageClick", "value": {"x": 0.28, "y": 0.46}, "label": "Horn Stab Left"},
    {"id": "kf-09", "time": 76.0, "kind": "click", "target": "stageClick", "value": {"x": 0.72, "y": 0.46}, "label": "Horn Stab Right"},
    {"id": "kf-10", "time": 80.2, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.42}, "label": "Stairwell Accent"},
    {"id": "kf-11", "time": 98.5, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.5}, "label": "Prism Flash"},
    {"id": "kf-12", "time": 114.0, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.38}, "label": "Tutti Pyramid Peak"},
    {"id": "kf-13", "time": 124.5, "kind": "toggle", "target": "custom.bloomMode", "value": "mandala-wave", "label": "Arabesque Mandala Wave"},
    {"id": "kf-14", "time": 129.0, "kind": "click", "target": "stageClick", "value": {"x": 0.52, "y": 0.5}, "label": "Tenor Solo Burst"},
    {"id": "kf-15", "time": 134.2, "kind": "color", "target": "customColors", "value": ["#050c18", "#00f5d4", "#fee440", "#f15bb5"], "label": "Poincare Electric Teal/Gold"},
    {"id": "kf-16", "time": 139.0, "kind": "click", "target": "stageClick", "value": {"x": 0.45, "y": 0.46}, "label": "Tenor Double-Time Run"},
    {"id": "kf-17", "time": 153.5, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.5}, "label": "Altissimo Caustic Hit"},
    {"id": "kf-18", "time": 158.5, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.4}, "label": "Wax Strata Pulse"},
    {"id": "kf-19", "time": 168.5, "kind": "color", "target": "customColors", "value": ["#0d0618", "#ffbe0b", "#fb5607", "#8338ec"], "label": "Droste Molten Spiral"},
    {"id": "kf-20", "time": 178.0, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.48}, "label": "Kaleido IFS Peak"},
    {"id": "kf-21", "time": 184.0, "kind": "click", "target": "stageClick", "value": {"x": 0.36, "y": 0.5}, "label": "Soli Accent Left"},
    {"id": "kf-22", "time": 194.5, "kind": "color", "target": "customColors", "value": ["#0c0f16", "#ff595e", "#ffca3a", "#1982c4"], "label": "Monotile Bauhaus Primary"},
    {"id": "kf-23", "time": 205.0, "kind": "click", "target": "stageClick", "value": {"x": 0.64, "y": 0.48}, "label": "Morphing Hex Hit"},
    {"id": "kf-24", "time": 215.5, "kind": "toggle", "target": "custom.illusionType", "value": "riley-waves", "label": "Flip to Riley Waves"},
    {"id": "kf-25", "time": 235.0, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.45}, "label": "'Yeah!' Shout Cue"},
    {"id": "kf-26", "time": 241.5, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.36}, "label": "Shout Chorus I Peak"},
    {"id": "kf-27", "time": 251.5, "kind": "color", "target": "customColors", "value": ["#120506", "#ffbe3b", "#ff4d2e", "#fff4c2"], "label": "Mandelbulb Molten Gold/Crimson"},
    {"id": "kf-28", "time": 254.2, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.42}, "label": "Lead Trumpet Screamer"},
    {"id": "kf-29", "time": 260.0, "kind": "click", "target": "stageClick", "value": {"x": 0.32, "y": 0.5}, "label": "Buddy Rich Snare Crack"},
    {"id": "kf-30", "time": 262.0, "kind": "click", "target": "stageClick", "value": {"x": 0.68, "y": 0.44}, "label": "Buddy Rich Tom Hit"},
    {"id": "kf-31", "time": 264.8, "kind": "click", "target": "stageClick", "value": {"x": 0.45, "y": 0.35}, "label": "Buddy Rich Rimshot"},
    {"id": "kf-32", "time": 266.2, "kind": "click", "target": "stageClick", "value": {"x": 0.6, "y": 0.58}, "label": "Buddy Rich Crash Accent"},
    {"id": "kf-33", "time": 269.5, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.44}, "label": "Ripping Drum Roll"},
    {"id": "kf-34", "time": 273.5, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.4}, "label": "Allegretto Starburst Hit"},
    {"id": "kf-35", "time": 284.0, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.48}, "label": "Menger Sponge Brass Hit"},
    {"id": "kf-36", "time": 299.0, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.42}, "label": "Finale Brass Stab"},
    {"id": "kf-37", "time": 303.5, "kind": "color", "target": "customColors", "value": ["#090512", "#ffd166", "#ff2a6d", "#ffffff"], "label": "Whitney Finale Gold/Magenta/White"},
    {"id": "kf-38", "time": 304.8, "kind": "toggle", "target": "custom.railMode", "value": "spiral", "label": "Finale Spiral Rail Mode"},
    {"id": "kf-39", "time": 308.5, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.38}, "label": "Final Screamer Hit"},
    {"id": "kf-40", "time": 310.8, "kind": "click", "target": "stageClick", "value": {"x": 0.5, "y": 0.5}, "label": "Grand Finale Crash"},
]

show_public = {
    "version": "1.0",
    "meta": {
        "title": "Groovin' Hard — 65-Scene Rapid Art Showcase",
        "artist": "Buddy Rich Big Band (Comp. Don Menza)",
        "duration": 325,
        "bpm": 136,
        "timeSignature": "4/4",
        "moodArc": "Rapid-fire 5-second visual experiment showcasing 65 unique environments across Escher, Fischinger, McLaren, Whitney, Art Deco, Flat Infinite Math, PBR 3D, Sacred Geometry, Op-Art & 3D Fractals.",
        "globalPalette": "golden-brass",
        "audioUrl": "/audio/groovin-hard.mp3",
    },
    "cues": cues,
    "keyframes": keyframes,
}

show_example = json.loads(json.dumps(show_public))
show_example["meta"].pop("audioUrl", None)

OUT_PUBLIC.write_text(json.dumps(show_public, indent=2), encoding="utf-8")
OUT_EXAMPLE.write_text(json.dumps(show_example, indent=2), encoding="utf-8")
print(f"Wrote {len(cues)} unique cues and {len(keyframes)} keyframes to:")
print(f"  {OUT_PUBLIC}")
print(f"  {OUT_EXAMPLE}")
