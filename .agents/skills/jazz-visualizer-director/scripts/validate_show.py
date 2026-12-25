#!/usr/bin/env python3
"""Validate a Nocturne Viz .show.json track against the exported scene catalog."""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


def validate_show(show: dict, catalog: dict) -> list[str]:
    errors: list[str] = []

    if show.get("version") != "1.0":
        errors.append(f"Expected version '1.0', got {show.get('version')!r}")

    meta = show.get("meta")
    if not isinstance(meta, dict):
        errors.append("Missing or invalid 'meta' object")
        return errors

    if not meta.get("title"):
        errors.append("meta.title is required")
    duration = meta.get("duration")
    if not isinstance(duration, (int, float)) or duration <= 0:
        errors.append(f"meta.duration must be > 0, got {duration!r}")

    cues = show.get("cues")
    if not isinstance(cues, list) or len(cues) == 0:
        errors.append("cues must be a non-empty array")
        return errors

    scenes_by_id = {s["id"]: s for s in catalog.get("scenes", [])}
    scene_ids = set(scenes_by_id.keys())
    palette_ids = {p["id"] for p in catalog.get("palettes", [])}
    param_ranges = catalog.get("paramRanges", {})
    focus_opts = set(catalog.get("audioFocusOptions", []))
    deco_frame_opts = set(catalog.get("decoFrameOptions", []))
    deco_motif_opts = set(catalog.get("decoMotifOptions", []))
    finish_opts = set(catalog.get("surfaceFinishOptions", []))
    cam_opts = set(catalog.get("cameraMotionOptions", []))
    trans_types = set(catalog.get("transitionTypes", []))
    easing_types = set(catalog.get("easingTypes", []))

    prev_end = 0.0
    seen_ids = set()

    for idx, cue in enumerate(cues):
        label = f"cues[{idx}] ({cue.get('id', '?')})"
        if not isinstance(cue, dict):
            errors.append(f"{label}: cue must be an object")
            continue

        cid = cue.get("id")
        if not cid or cid in seen_ids:
            errors.append(f"{label}: missing or duplicate cue id")
        else:
            seen_ids.add(cid)

        if not cue.get("name"):
            errors.append(f"{label}: missing name")

        st = cue.get("startTime")
        en = cue.get("endTime")
        if not isinstance(st, (int, float)) or not isinstance(en, (int, float)):
            errors.append(f"{label}: startTime and endTime must be numbers")
            continue
        if st < 0 or en <= st:
            errors.append(f"{label}: invalid interval [{st}, {en}]")
        if idx > 0 and st < prev_end - 0.05:
            errors.append(f"{label}: startTime {st} overlaps previous cue end {prev_end}")
        prev_end = en

        scene_id = cue.get("sceneId")
        if scene_id not in scene_ids:
            errors.append(f"{label}: unknown sceneId {scene_id!r}")

        trans = cue.get("transition")
        if trans is not None:
            if not isinstance(trans, dict):
                errors.append(f"{label}: transition must be an object")
            else:
                tt = trans.get("type")
                td = trans.get("duration")
                te = trans.get("easing")
                if tt not in trans_types:
                    errors.append(f"{label}: invalid transition type {tt!r}")
                if not isinstance(td, (int, float)) or td < 0 or td > (en - st):
                    errors.append(f"{label}: transition duration {td!r} exceeds cue length {en - st}")
                if te is not None and te not in easing_types:
                    errors.append(f"{label}: invalid transition easing {te!r}")

        params = cue.get("params", {})
        if not isinstance(params, dict):
            errors.append(f"{label}: params must be an object")
        else:
            pal = params.get("palette")
            if pal is not None and pal not in palette_ids:
                errors.append(f"{label}: unknown palette {pal!r}")
            custom = params.get("customColors")
            if custom is not None:
                if not isinstance(custom, list) or len(custom) != 4 or not all(isinstance(c, str) and HEX_RE.match(c) for c in custom):
                    errors.append(f"{label}: customColors must be 4 hex strings (#RRGGBB)")
            focus = params.get("audioFocus")
            if focus is not None and focus not in focus_opts:
                errors.append(f"{label}: invalid audioFocus {focus!r}")
            deco_frame = params.get("decoFrame")
            if deco_frame is not None and deco_frame_opts and deco_frame not in deco_frame_opts:
                errors.append(f"{label}: invalid decoFrame {deco_frame!r}")
            deco_motif = params.get("decoMotif")
            if deco_motif is not None and deco_motif_opts and deco_motif not in deco_motif_opts:
                errors.append(f"{label}: invalid decoMotif {deco_motif!r}")
            deco_accent = params.get("decoAccent")
            if deco_accent is not None and (not isinstance(deco_accent, (int, float)) or deco_accent < 0 or deco_accent > 1):
                errors.append(f"{label}: decoAccent={deco_accent!r} out of range [0, 1]")
            deco_lw = params.get("decoLineWeight")
            if deco_lw is not None and (not isinstance(deco_lw, (int, float)) or deco_lw < 0.5 or deco_lw > 3):
                errors.append(f"{label}: decoLineWeight={deco_lw!r} out of range [0.5, 3]")
            sf = params.get("surfaceFinish")
            if sf is not None and finish_opts and sf not in finish_opts:
                errors.append(f"{label}: invalid surfaceFinish {sf!r}")
            ad = params.get("autoDice")
            if ad is not None and not isinstance(ad, bool):
                errors.append(f"{label}: autoDice={ad!r} must be a boolean")
            cm = params.get("cameraMotion")
            if cm is not None and cam_opts and cm not in cam_opts:
                errors.append(f"{label}: invalid cameraMotion {cm!r}")
            for pk, pv in params.items():
                if pk in param_ranges:
                    lo, hi = param_ranges[pk]
                    if not isinstance(pv, (int, float)) or pv < lo or pv > hi:
                        errors.append(f"{label}: param {pk}={pv!r} out of range [{lo}, {hi}]")

            custom_vals = params.get("custom")
            if custom_vals is not None:
                if not isinstance(custom_vals, dict):
                    errors.append(f"{label}: params.custom must be an object")
                elif scene_id in scenes_by_id:
                    cdefs = {cd["key"]: cd for cd in scenes_by_id[scene_id].get("customParams", [])}
                    for ck, cv in custom_vals.items():
                        if ck not in cdefs:
                            errors.append(f"{label}: unknown custom param {ck!r} for scene {scene_id!r}")
                            continue
                        cd = cdefs[ck]
                        if cd["type"] == "range":
                            if not isinstance(cv, (int, float)) or cv < cd["min"] or cv > cd["max"]:
                                errors.append(f"{label}: custom.{ck}={cv!r} out of range [{cd['min']}, {cd['max']}]")
                        elif cd["type"] == "toggle":
                            if not isinstance(cv, bool):
                                errors.append(f"{label}: custom.{ck}={cv!r} must be a boolean")
                        elif cd["type"] == "select":
                            valid_opts = {o["value"] for o in cd.get("options", [])}
                            if cv not in valid_opts:
                                errors.append(f"{label}: custom.{ck}={cv!r} not in {sorted(valid_opts)}")

        autos = cue.get("automation", [])
        if autos is not None:
            if not isinstance(autos, list):
                errors.append(f"{label}: automation must be an array")
            else:
                cdefs = {cd["key"]: cd for cd in scenes_by_id.get(scene_id, {}).get("customParams", [])}
                for ai, auto in enumerate(autos):
                    ap = auto.get("param")
                    if isinstance(ap, str) and ap.startswith("custom."):
                        ck = ap[7:]
                        cd = cdefs.get(ck)
                        if not cd or cd["type"] != "range":
                            errors.append(f"{label}.automation[{ai}]: unknown or non-range custom param {ap!r}")
                            continue
                        lo, hi = cd["min"], cd["max"]
                    elif ap in param_ranges:
                        lo, hi = param_ranges[ap]
                    else:
                        errors.append(f"{label}.automation[{ai}]: unknown numeric param {ap!r}")
                        continue
                    for bound in ("from", "to"):
                        val = auto.get(bound)
                        if not isinstance(val, (int, float)) or val < lo or val > hi:
                            errors.append(f"{label}.automation[{ai}]: {bound}={val!r} out of range [{lo}, {hi}]")
                    curve = auto.get("curve")
                    if curve is not None and curve not in easing_types:
                        errors.append(f"{label}.automation[{ai}]: invalid easing curve {curve!r}")

    if isinstance(duration, (int, float)) and prev_end > duration + 1.0:
        errors.append(f"Last cue ends at {prev_end}s, exceeding meta.duration {duration}s")

    keyframes = show.get("keyframes")
    if keyframes is not None:
        if not isinstance(keyframes, list):
            errors.append("keyframes must be an array")
        else:
            valid_kf_kinds = {"param", "color", "toggle", "scene", "click"}
            seen_kf_ids = set()
            for ki, kf in enumerate(keyframes):
                klabel = f"keyframes[{ki}]"
                if not isinstance(kf, dict):
                    errors.append(f"{klabel}: must be an object")
                    continue
                kid = kf.get("id")
                if not kid or kid in seen_kf_ids:
                    errors.append(f"{klabel}: missing or duplicate keyframe id")
                else:
                    seen_kf_ids.add(kid)
                kt = kf.get("time")
                if not isinstance(kt, (int, float)) or kt < 0:
                    errors.append(f"{klabel}: time must be >= 0, got {kt!r}")
                kk = kf.get("kind")
                if kk not in valid_kf_kinds:
                    errors.append(f"{klabel}: invalid kind {kk!r}")
                if not kf.get("target"):
                    errors.append(f"{klabel}: missing target")
                ke = kf.get("easing")
                if ke is not None and ke not in easing_types:
                    errors.append(f"{klabel}: invalid easing {ke!r}")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a Nocturne Viz .show.json track.")
    parser.add_argument("show", type=Path, help="Path to .show.json file")
    parser.add_argument("--catalog", type=Path, required=True, help="Path to scene-catalog.json")
    args = parser.parse_args()

    try:
        show = json.loads(args.show.read_text(encoding="utf-8"))
        catalog = json.loads(args.catalog.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"Error reading JSON: {exc}", file=sys.stderr)
        return 1

    errors = validate_show(show, catalog)
    if errors:
        print(f"VALIDATION FAILED ({len(errors)} error(s)):", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    meta = show["meta"]
    print(f"VALID SHOW: '{meta['title']}' ({meta['duration']}s, {len(show['cues'])} cues)")
    for i, c in enumerate(show["cues"], 1):
        pal = c.get("params", {}).get("palette", meta.get("globalPalette", "default"))
        print(f"  {i:02d}. [{c['startTime']:>5.1f}s - {c['endTime']:>5.1f}s] {c['name']:<26} -> {c['sceneId']:<28} ({pal})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
