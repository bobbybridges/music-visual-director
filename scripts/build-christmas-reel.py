#!/usr/bin/env python3
"""Build the 4:04 Christmas Holiday Highlight Reel .show.json synced to the trimmed MP3 (-ss 260)."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_PUBLIC = ROOT / "public" / "shows" / "christmas-holiday-reel.show.json"
OUT_EXAMPLE = ROOT / ".agents" / "skills" / "jazz-visualizer-director" / "examples" / "christmas-holiday-reel.show.json"

# Exact heard musical sections after trimming first 4:20 (260s):
#   0-5s     Solo Jazz Piano Arpeggio Intro
#   5-18s    Warm French Horn / Trombone Chorale
#   18-31s   ABRUPT Majestic Big-Band Brass Fanfare (autoDice: true)
#   31-47s   Joyous Swinging Brass Holiday March
#   47-71s   SOARING Symphonic Brass Climax (autoDice: true)
#   71-84s   Warm Cathedral Brass Cadence & Peaceful Fade
#   84-130s  Sacred Midnight Brass Chorale (Silent Night / O Holy Night)
#   130-154s Rising Harmonic Cathedral Build
#   154-176s RADIANT Brass Gloria (autoDice: true)
#   176-211s COLOSSAL Symphonic Crescendo & Grand Chord Pyramids (autoDice: true)
#   211-231s CATHEDRAL TUBULAR BELLS & Low Brass Tolling
#   231-244s FINAL Triumphant Fortissimo Holiday Chord & Shimmering Resolve (autoDice: true)

RAW_CUES = [
    # (start, end, name, sceneId, palette, finish, trans, transDur, autoDice, focus, custom, autos)
    (0.0, 5.0, "Winter Piano Prelude", "holiday-snowflake-crystal", "winter-frost", "winter-snowfall", "crossfade", 0.5, False, "mid",
     {"branches": 4, "symmetryFold": "6", "frostDrift": 0.7, "crystalStyle": "dendritic"},
     [{"param": "scale", "from": 0.86, "to": 1.08, "curve": "easeOutQuad"}, {"param": "complexity", "from": 0.35, "to": 0.72, "curve": "easeInOutCubic"}]),

    (5.0, 11.5, "Warm Horn Snowglobe", "holiday-snowglobe-village", "holly-hearth", "studio", "curtain-iris", 0.85, False, "lowMid",
     {"snowSwirl": 0.55, "villageDensity": 7, "trainSpeed": 0.9, "showPedestal": True},
     [{"param": "scale", "from": 0.92, "to": 1.06, "curve": "easeInOutCubic"}, {"param": "custom.snowSwirl", "from": 0.4, "to": 0.85, "curve": "easeInOutCubic"}]),

    (11.5, 18.0, "Frozen Aqueduct Chorale", "escher-impossible-waterfall", "winter-frost", "winter-snowfall", "water-morph", 0.9, False, "lowMid",
     {},
     [{"param": "complexity", "from": 0.4, "to": 0.78, "curve": "easeInOutCubic"}, {"param": "rotation", "from": -0.25, "to": 0.35, "curve": "easeInOutCubic"}]),

    # 18-31s: ABRUPT MAJESTIC BIG-BAND BRASS FANFARE
    (18.0, 24.5, "Brass Fanfare Spire", "deco-chrysler-spire", "gilded-noel", "holiday-garland", "ziggurat-iris", 0.8, True, "full",
     {},
     [{"param": "intensity", "from": 0.95, "to": 1.38, "curve": "easeOutQuad"}, {"param": "scale", "from": 0.9, "to": 1.15, "curve": "easeInOutCubic"}]),

    (24.5, 31.0, "Ornament Orrery Fanfare", "holiday-ornament-orrery", "holly-hearth", "winter-snowfall", "deco-fan-unfold", 0.85, True, "bass",
     {"orbitSpeed": 0.8, "ornamentTiers": 5, "candleWarmth": 0.9, "treeForm": "spire"},
     [{"param": "custom.orbitSpeed", "from": 0.65, "to": 1.15, "curve": "easeInOutCubic"}, {"param": "scale", "from": 0.95, "to": 1.12, "curve": "sinePulse"}]),

    # 31-47s: Joyous Swinging Brass Holiday March
    (31.0, 36.5, "Holly Optical March", "fischinger-optical-poem", "holly-hearth", "holiday-garland", "diamond-tile-morph", 0.8, False, "beat",
     {},
     [{"param": "speed", "from": 0.9, "to": 1.35, "curve": "easeInOutCubic"}, {"param": "complexity", "from": 0.42, "to": 0.85, "curve": "easeInOutCubic"}]),

    (36.5, 42.0, "Noel Bouncer Swing", "math-shape-bouncer-lab", "gilded-noel", "holiday-garland", "shape-morph", 0.8, False, "mid",
     {},
     [{"param": "symmetry", "from": 0.3, "to": 0.88, "curve": "easeInOutCubic"}, {"param": "scale", "from": 0.9, "to": 1.16, "curve": "sinePulse"}]),

    (42.0, 47.0, "Painted Sleigh Ribbons", "mclaren-begone-dull-care", "holly-hearth", "winter-snowfall", "ribbon-weave-morph", 0.8, False, "highMid",
     {},
     [{"param": "speed", "from": 0.85, "to": 1.28, "curve": "easeInOutCubic"}, {"param": "hueShift", "from": -15, "to": 20, "curve": "easeInOutCubic"}]),

    # 47-71s: SOARING SYMPHONIC BRASS CLIMAX
    (47.0, 53.0, "Rose Window Explosion", "holiday-stained-glass-rose", "gilded-noel", "winter-snowfall", "kaleido-shard-morph", 0.85, True, "full",
     {"petals": 16, "leadWeight": 1.25, "cathedralRays": True, "glassMode": "nativity-gold"},
     [{"param": "scale", "from": 0.9, "to": 1.14, "curve": "easeOutQuad"}, {"param": "intensity", "from": 0.95, "to": 1.32, "curve": "easeInOutCubic"}]),

    (53.0, 59.0, "Prism Light Fanfare", "pbr-optical-prism-bench", "winter-frost", "winter-snowfall", "shape-morph", 0.85, True, "highMid",
     {},
     [{"param": "rotation", "from": -0.4, "to": 0.5, "curve": "easeInOutCubic"}, {"param": "bloom", "from": 0.25, "to": 0.55, "curve": "easeInOutCubic"}]),

    (59.0, 65.0, "Soaring Arabesque Brass", "whitney-arabesque", "gilded-noel", "holiday-garland", "ribbon-weave-morph", 0.85, True, "mid",
     {},
     [{"param": "symmetry", "from": 0.25, "to": 0.92, "curve": "easeInOutCubic"}, {"param": "speed", "from": 0.9, "to": 1.4, "curve": "easeInOutCubic"}]),

    (65.0, 71.0, "Grand Concrete Hall Peak", "pbr-brutalist-concert-hall", "gilded-noel", "winter-snowfall", "ziggurat-iris", 0.9, True, "bass",
     {},
     [{"param": "intensity", "from": 0.95, "to": 1.35, "curve": "easeOutQuad"}, {"param": "bloom", "from": 0.22, "to": 0.5, "curve": "easeInOutCubic"}]),

    # 71-84s: Warm Cathedral Brass Cadence & Peaceful Fade
    (71.0, 77.5, "Aurora Cadence Calm", "holiday-aurora-pines", "aurora-pine", "winter-snowfall", "water-morph", 1.0, False, "lowMid",
     {"curtains": 4, "starDensity": 0.8, "lakeReflect": 0.9, "pineLayers": 3},
     [{"param": "custom.curtains", "from": 3, "to": 5, "curve": "easeInOutCubic"}, {"param": "scale", "from": 1.02, "to": 0.96, "curve": "easeInOutCubic"}]),

    (77.5, 84.0, "Guilloche Frost Whisper", "math-guilloche-engraving", "winter-frost", "winter-snowfall", "crossfade", 1.0, False, "mid",
     {},
     [{"param": "speed", "from": 0.85, "to": 0.5, "curve": "easeOutQuad"}, {"param": "complexity", "from": 0.72, "to": 0.42, "curve": "easeInOutCubic"}]),

    # 84-130s: Sacred Midnight Brass Chorale (Silent Night / O Holy Night)
    (84.0, 90.0, "12-Fold Star Crystal", "holiday-snowflake-crystal", "winter-frost", "winter-snowfall", "curtain-iris", 0.95, False, "mid",
     {"branches": 5, "symmetryFold": "12", "frostDrift": 0.85, "crystalStyle": "stellar"},
     [{"param": "scale", "from": 0.88, "to": 1.08, "curve": "easeInOutCubic"}, {"param": "rotation", "from": -0.3, "to": 0.3, "curve": "easeInOutCubic"}]),

    (90.0, 96.0, "Kintsugi Winter Marble", "pbr-kintsugi-marble-gallery", "gilded-noel", "winter-snowfall", "pan-dolly", 0.95, False, "lowMid",
     {},
     [{"param": "bloom", "from": 0.25, "to": 0.45, "curve": "easeInOutCubic"}, {"param": "scale", "from": 0.95, "to": 1.08, "curve": "easeInOutCubic"}]),

    (96.0, 102.0, "Midnight Village Waltz", "holiday-snowglobe-village", "aurora-pine", "studio", "shape-morph", 0.95, False, "mid",
     {"snowSwirl": 0.75, "villageDensity": 9, "trainSpeed": 0.7, "showPedestal": True},
     [{"param": "custom.snowSwirl", "from": 0.45, "to": 0.95, "curve": "easeInOutCubic"}, {"param": "scale", "from": 0.96, "to": 1.06, "curve": "sinePulse"}]),

    (102.0, 108.0, "Poincare Ice Dome", "escher-poincare-disk", "winter-frost", "winter-snowfall", "kaleido-shard-morph", 0.9, False, "mid",
     {},
     [{"param": "rotation", "from": -0.35, "to": 0.45, "curve": "easeInOutCubic"}, {"param": "complexity", "from": 0.48, "to": 0.82, "curve": "easeInOutCubic"}]),

    (108.0, 114.0, "Stained Frost Voronoi", "geo-voronoi-stained", "holly-hearth", "winter-snowfall", "diamond-tile-morph", 0.9, False, "lowMid",
     {},
     [{"param": "scale", "from": 0.92, "to": 1.15, "curve": "easeInOutCubic"}, {"param": "hueShift", "from": -12, "to": 12, "curve": "sinePulse"}]),

    (114.0, 119.5, "Northern Lights Mirror", "holiday-aurora-pines", "aurora-pine", "winter-snowfall", "water-morph", 1.0, False, "full",
     {"curtains": 5, "starDensity": 0.95, "lakeReflect": 0.95, "pineLayers": 4},
     [{"param": "custom.lakeReflect", "from": 0.65, "to": 0.98, "curve": "easeInOutCubic"}, {"param": "intensity", "from": 0.88, "to": 1.18, "curve": "easeInOutCubic"}]),

    (119.5, 125.0, "Brass Music Box Noel", "pbr-brass-music-box", "gilded-noel", "winter-snowfall", "curtain-iris", 0.9, False, "treble",
     {},
     [{"param": "speed", "from": 0.72, "to": 1.08, "curve": "easeInOutCubic"}, {"param": "scale", "from": 0.95, "to": 1.08, "curve": "easeInOutCubic"}]),

    (125.0, 130.0, "Einstein Winter Tiles", "math-einstein-monotile", "winter-frost", "winter-snowfall", "diamond-tile-morph", 0.85, False, "mid",
     {},
     [{"param": "scale", "from": 0.9, "to": 1.12, "curve": "easeInOutCubic"}, {"param": "rotation", "from": -0.25, "to": 0.25, "curve": "easeInOutCubic"}]),

    # 130-154s: Rising Harmonic Cathedral Build
    (130.0, 136.0, "Harmonic Permutations", "whitney-permutations", "aurora-pine", "winter-snowfall", "shape-morph", 0.85, False, "mid",
     {},
     [{"param": "complexity", "from": 0.45, "to": 0.88, "curve": "easeInOutCubic"}, {"param": "speed", "from": 0.8, "to": 1.25, "curve": "easeInOutCubic"}]),

    (136.0, 142.0, "Penrose Cathedral Build", "escher-penrose-tiling", "gilded-noel", "holiday-garland", "deco-fan-unfold", 0.85, False, "lowMid",
     {},
     [{"param": "scale", "from": 0.88, "to": 1.16, "curve": "easeInOutCubic"}, {"param": "intensity", "from": 0.9, "to": 1.22, "curve": "easeInOutCubic"}]),

    (142.0, 148.0, "Origami Star Folding", "math-origami-miura-ori", "winter-frost", "winter-snowfall", "chevron-louver-wipe", 0.85, False, "highMid",
     {},
     [{"param": "complexity", "from": 0.42, "to": 0.86, "curve": "easeInOutCubic"}, {"param": "rotation", "from": -0.35, "to": 0.45, "curve": "easeInOutCubic"}]),

    (148.0, 154.0, "Allegretto Rising Swell", "fischinger-allegretto", "holly-hearth", "holiday-garland", "ribbon-weave-morph", 0.8, False, "full",
     {},
     [{"param": "speed", "from": 0.9, "to": 1.38, "curve": "easeInOutCubic"}, {"param": "intensity", "from": 0.92, "to": 1.28, "curve": "easeOutQuad"}]),

    # 154-176s: RADIANT BRASS GLORIA
    (154.0, 159.5, "Gloria Rose Window", "holiday-stained-glass-rose", "winter-frost", "winter-snowfall", "kaleido-shard-morph", 0.85, True, "full",
     {"petals": 20, "leadWeight": 1.15, "cathedralRays": True, "glassMode": "winter-sapphire"},
     [{"param": "scale", "from": 0.92, "to": 1.16, "curve": "easeOutQuad"}, {"param": "intensity", "from": 1.0, "to": 1.35, "curve": "easeInOutCubic"}]),

    (159.5, 165.0, "Golden Chandelier Gloria", "holiday-ornament-orrery", "gilded-noel", "holiday-garland", "deco-fan-unfold", 0.85, True, "mid",
     {"orbitSpeed": 0.95, "ornamentTiers": 6, "candleWarmth": 0.95, "treeForm": "chandelier"},
     [{"param": "custom.orbitSpeed", "from": 0.75, "to": 1.35, "curve": "easeInOutCubic"}, {"param": "bloom", "from": 0.28, "to": 0.52, "curve": "easeInOutCubic"}]),

    (165.0, 170.5, "Mandelbulb Ice Star", "frac3d-mandelbulb", "aurora-pine", "winter-snowfall", "shape-morph", 0.85, True, "bass",
     {},
     [{"param": "scale", "from": 0.9, "to": 1.14, "curve": "easeInOutCubic"}, {"param": "rotation", "from": -0.35, "to": 0.45, "curve": "easeInOutCubic"}]),

    (170.5, 176.0, "Chrysler Holiday Crown", "deco-chrysler-spire", "gilded-noel", "holiday-garland", "ziggurat-iris", 0.85, True, "full",
     {},
     [{"param": "intensity", "from": 0.98, "to": 1.38, "curve": "easeOutQuad"}, {"param": "complexity", "from": 0.55, "to": 0.92, "curve": "easeInOutCubic"}]),

    # 176-211s: COLOSSAL SYMPHONIC CRESCENDO & GRAND CHORD PYRAMIDS
    (176.0, 182.0, "Matrix III Brass Stream", "whitney-matrix-iii", "holly-hearth", "holiday-garland", "ribbon-weave-morph", 0.8, True, "full",
     {},
     [{"param": "speed", "from": 0.95, "to": 1.45, "curve": "easeInOutCubic"}, {"param": "intensity", "from": 1.0, "to": 1.32, "curve": "easeInOutCubic"}]),

    (182.0, 188.0, "Chladni Gold Resonance", "pbr-chladni-brass-plate", "gilded-noel", "winter-snowfall", "shape-morph", 0.85, True, "bass",
     {},
     [{"param": "complexity", "from": 0.5, "to": 0.95, "curve": "easeInOutCubic"}, {"param": "bloom", "from": 0.25, "to": 0.52, "curve": "easeInOutCubic"}]),

    (188.0, 194.0, "Chevron Cathedral Peak", "deco-stained-chevron-cathedral", "holly-hearth", "holiday-garland", "chevron-louver-wipe", 0.85, True, "full",
     {},
     [{"param": "scale", "from": 0.92, "to": 1.18, "curve": "easeOutQuad"}, {"param": "intensity", "from": 1.0, "to": 1.35, "curve": "easeInOutCubic"}]),

    (194.0, 199.5, "Aqueduct Crescendo", "escher-impossible-waterfall", "gilded-noel", "winter-snowfall", "water-morph", 0.85, True, "full",
     {},
     [{"param": "speed", "from": 0.95, "to": 1.4, "curve": "easeInOutCubic"}, {"param": "complexity", "from": 0.55, "to": 0.92, "curve": "easeInOutCubic"}]),

    (199.5, 205.5, "Royal Orrery Spire", "holiday-ornament-orrery", "holly-hearth", "winter-snowfall", "kaleido-shard-morph", 0.85, True, "full",
     {"orbitSpeed": 1.15, "ornamentTiers": 6, "candleWarmth": 1.0, "treeForm": "orrery"},
     [{"param": "custom.orbitSpeed", "from": 0.95, "to": 1.5, "curve": "easeInOutCubic"}, {"param": "intensity", "from": 1.0, "to": 1.38, "curve": "easeOutQuad"}]),

    (205.5, 211.0, "Holly Ruby Rose Peak", "holiday-stained-glass-rose", "holly-hearth", "holiday-garland", "deco-fan-unfold", 0.85, True, "full",
     {"petals": 24, "leadWeight": 1.1, "cathedralRays": True, "glassMode": "holly-ruby"},
     [{"param": "scale", "from": 0.95, "to": 1.16, "curve": "easeOutQuad"}, {"param": "intensity", "from": 1.02, "to": 1.4, "curve": "easeOutQuad"}]),

    # 211-231s: CATHEDRAL TUBULAR BELLS & LOW BRASS TOLLING
    (211.0, 218.0, "Golden Carillon Tolling", "holiday-cathedral-bells", "gilded-noel", "winter-snowfall", "curtain-iris", 0.95, False, "bass",
     {"bellCount": "5", "swingDepth": 0.95, "ringDecay": 0.82, "snowDensity": 0.65},
     [{"param": "custom.swingDepth", "from": 0.72, "to": 1.15, "curve": "easeInOutCubic"}, {"param": "scale", "from": 0.96, "to": 1.06, "curve": "sinePulse"}]),

    (218.0, 224.0, "Frost Cathedral Nave", "pbr-brutalist-concert-hall", "winter-frost", "winter-snowfall", "ziggurat-iris", 0.95, False, "lowMid",
     {},
     [{"param": "bloom", "from": 0.24, "to": 0.48, "curve": "easeInOutCubic"}, {"param": "intensity", "from": 0.9, "to": 1.22, "curve": "easeInOutCubic"}]),

    (224.0, 231.0, "Seven-Bell Midnight Peal", "holiday-cathedral-bells", "winter-frost", "winter-snowfall", "shape-morph", 0.9, False, "full",
     {"bellCount": "7", "swingDepth": 1.05, "ringDecay": 0.88, "snowDensity": 0.85},
     [{"param": "custom.swingDepth", "from": 0.85, "to": 1.25, "curve": "easeInOutCubic"}, {"param": "scale", "from": 0.94, "to": 1.08, "curve": "easeInOutCubic"}]),

    # 231-244s: FINAL TRIUMPHANT FORTISSIMO HOLIDAY CHORD & SHIMMERING RESOLVE
    (231.0, 237.5, "Grand Noel Snowglobe", "holiday-snowglobe-village", "gilded-noel", "holiday-garland", "deco-fan-unfold", 0.85, True, "full",
     {"snowSwirl": 1.1, "villageDensity": 9, "trainSpeed": 1.35, "showPedestal": True},
     [{"param": "scale", "from": 0.94, "to": 1.1, "curve": "easeOutQuad"}, {"param": "custom.snowSwirl", "from": 1.15, "to": 0.55, "curve": "easeInOutCubic"}]),

    (237.5, 244.0, "Final Winter Starlight", "holiday-snowflake-crystal", "winter-frost", "winter-snowfall", "crossfade", 1.0, False, "treble",
     {"branches": 5, "symmetryFold": "6", "frostDrift": 0.9, "crystalStyle": "fern"},
     [{"param": "scale", "from": 1.1, "to": 0.9, "curve": "easeOutQuad"}, {"param": "intensity", "from": 1.18, "to": 0.85, "curve": "easeOutQuad"}]),
]


def build_show(include_audio: bool) -> dict:
    cues = []
    for idx, (st, en, name, sid, pal, finish, trans, tdur, auto_dice, focus, custom, autos) in enumerate(RAW_CUES, 1):
        params = {
            "palette": pal,
            "audioFocus": focus,
            "surfaceFinish": finish,
            "autoDice": auto_dice,
            "intensity": 1.08 if auto_dice else 0.98,
            "speed": 1.0,
            "complexity": 0.65,
            "scale": 1.0,
            "symmetry": 0.55,
            "reactivity": 1.05,
            "bloom": 0.34,
            "trail": 0.14,
            "rotation": 0.18 if idx % 2 == 0 else -0.18,
            "hueShift": 0,
        }
        if custom:
            params["custom"] = custom
        cues.append({
            "id": f"xmas-{idx:02d}",
            "name": name,
            "startTime": st,
            "endTime": en,
            "sceneId": sid,
            "transition": {
                "type": trans,
                "duration": tdur,
                "easing": "easeInOutCubic",
            },
            "params": params,
            "automation": autos,
        })

    meta = {
        "title": "Christmas Holiday Highlight Reel",
        "artist": "Christmas Medley (Remastered · Cut at 4:20)",
        "bpm": 96,
        "duration": 244.0,
        "mood": "festive symphonic brass holiday",
        "notes": "Cut first 4:20 (260s) before choreography. Zero flashes/strobes/shakes. Auto-Dice enabled on abrupt brass entrances & climaxes.",
        "globalPalette": "holly-hearth",
    }
    if include_audio:
        meta["audioUrl"] = "/audio/christmas-medley-trimmed.mp3"

    return {
        "version": "1.0",
        "meta": meta,
        "cues": cues,
        "keyframes": [],
    }


def main() -> None:
    OUT_PUBLIC.parent.mkdir(parents=True, exist_ok=True)
    OUT_EXAMPLE.parent.mkdir(parents=True, exist_ok=True)
    OUT_PUBLIC.write_text(json.dumps(build_show(True), indent=2), encoding="utf-8")
    OUT_EXAMPLE.write_text(json.dumps(build_show(False), indent=2), encoding="utf-8")
    print(f"Wrote {len(RAW_CUES)} cues to {OUT_PUBLIC} and {OUT_EXAMPLE}")


if __name__ == "__main__":
    main()
