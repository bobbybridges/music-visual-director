#!/usr/bin/env python3
"""Analyze an audio file (.wav natively, or other formats via ffmpeg) into an
LLM-friendly JSON summary of BPM, energy contour, frequency bands, and sections.
"""
from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np


def load_wav_mono(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as wf:
        sr = wf.getframerate()
        n_channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        frames = wf.readframes(wf.getnframes())

    if sampwidth == 1:
        data = (np.frombuffer(frames, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
    elif sampwidth == 2:
        data = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
    elif sampwidth == 4:
        data = np.frombuffer(frames, dtype=np.int32).astype(np.float32) / 2147483648.0
    else:
        raise ValueError(f"Unsupported WAV sample width: {sampwidth} bytes")

    if n_channels > 1:
        data = data.reshape(-1, n_channels).mean(axis=1)
    return data, sr


def load_audio(path: Path) -> tuple[np.ndarray, int]:
    if path.suffix.lower() == ".wav":
        return load_wav_mono(path)
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError(
            f"Non-WAV format '{path.suffix}' requires ffmpeg, which was not found on PATH. "
            "Convert the file to .wav or analyze it in-browser using the AI Director modal."
        )
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_path = Path(tmp.name)
    try:
        subprocess.run(
            [ffmpeg, "-y", "-i", str(path), "-ac", "1", "-ar", "22050", str(tmp_path)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return load_wav_mono(tmp_path)
    finally:
        tmp_path.unlink(missing_ok=True)


def analyze(samples: np.ndarray, sr: int, file_name: str) -> dict:
    duration = len(samples) / float(sr)
    sec_count = max(1, int(math.floor(duration)))
    timeline = []
    prev_spec = None

    for s in range(sec_count):
        seg = samples[s * sr : min(len(samples), (s + 1) * sr)]
        if len(seg) == 0:
            continue
        rms = float(np.sqrt(np.mean(seg * seg)))
        win = np.hanning(len(seg))
        spec = np.abs(np.fft.rfft(seg * win))
        freqs = np.fft.rfftfreq(len(seg), d=1.0 / sr)

        def band(lo: float, hi: float) -> float:
            mask = (freqs >= lo) & (freqs < hi)
            if not np.any(mask):
                return 0.0
            return float(np.mean(spec[mask]))

        b_sub = band(20, 60)
        b_bass = band(60, 250)
        b_lowmid = band(250, 600)
        b_mid = band(600, 2000)
        b_himid = band(2000, 6000)
        b_treble = band(6000, min(16000, sr / 2))

        mag_sum = float(np.sum(spec)) + 1e-8
        centroid = float(np.sum(freqs * spec) / mag_sum) / max(1.0, sr / 2.0)

        spec_norm = spec / (float(np.max(spec)) + 1e-8)
        if prev_spec is not None and len(prev_spec) == len(spec_norm):
            flux = float(np.mean(np.maximum(0.0, spec_norm - prev_spec)))
        else:
            flux = 0.0
        prev_spec = spec_norm

        timeline.append({
            "t": s,
            "rms": rms,
            "sub": b_sub,
            "bass": b_bass,
            "lowMid": b_lowmid,
            "mid": b_mid,
            "highMid": b_himid,
            "treble": b_treble,
            "brightness": centroid,
            "flux": flux,
        })

    max_rms = max((p["rms"] for p in timeline), default=1e-6) or 1e-6
    max_flux = max((p["flux"] for p in timeline), default=1e-6) or 1e-6
    max_band = max(
        (max(p["sub"], p["bass"], p["lowMid"], p["mid"], p["highMid"], p["treble"]) for p in timeline),
        default=1e-6,
    ) or 1e-6

    peak_time = 0
    best_rms = -1.0
    for p in timeline:
        if p["rms"] > best_rms:
            best_rms = p["rms"]
            peak_time = p["t"]
        p["rms"] = round(p["rms"] / max_rms, 3)
        for k in ("sub", "bass", "lowMid", "mid", "highMid", "treble"):
            p[k] = round(min(1.0, p[k] / max_band), 3)
        p["brightness"] = round(min(1.0, p["brightness"] * 2.4), 3)
        p["flux"] = round(min(1.0, p["flux"] / max_flux), 3)

    # Estimate BPM via onset envelope autocorrelation at 20 Hz
    hop = max(1, sr // 20)
    env = np.array([
        float(np.mean(np.abs(samples[i : i + hop])))
        for i in range(0, len(samples) - hop, hop)
    ])
    onset = np.maximum(0.0, np.diff(env, prepend=env[0] if len(env) else 0.0))
    best_bpm = 108
    best_corr = -1.0
    for bpm in range(60, 185):
        lag = int(round(60.0 * 20.0 / bpm))
        if lag <= 0 or lag >= len(onset):
            continue
        corr = float(np.dot(onset[lag:], onset[:-lag]))
        if corr > best_corr:
            best_corr = corr
            best_bpm = bpm

    # Structural section boundaries via spectral novelty peaks
    target_sections = max(3, min(10, int(round(duration / 28.0))))
    if sec_count <= 12:
        target_sections = max(2, min(4, sec_count // 4 or 1))
    min_gap = max(3 if sec_count < 24 else 10, sec_count // (target_sections + 3))

    novelty = []
    win_r = min(4, max(1, sec_count // 6))
    for i in range(sec_count):
        if i < win_r or i > sec_count - win_r:
            novelty.append((0.0, i))
            continue
        left_e = float(np.mean([p["rms"] for p in timeline[i - win_r : i]]))
        right_e = float(np.mean([p["rms"] for p in timeline[i : i + win_r]]))
        left_b = float(np.mean([p["brightness"] for p in timeline[i - win_r : i]]))
        right_b = float(np.mean([p["brightness"] for p in timeline[i : i + win_r]]))
        score = abs(right_e - left_e) * 1.4 + abs(right_b - left_b) * 0.8 + timeline[i]["flux"] * 0.35
        novelty.append((score, i))

    boundaries = [0]
    for _, idx in sorted(novelty, reverse=True):
        if len(boundaries) >= target_sections:
            break
        if all(abs(idx - b) >= min_gap for b in boundaries):
            boundaries.append(idx)
    boundaries.sort()
    boundaries.append(sec_count)

    sections = []
    for i in range(len(boundaries) - 1):
        a, b = boundaries[i], boundaries[i + 1]
        sl = timeline[a:b]
        if not sl:
            continue
        avg_e = float(np.mean([p["rms"] for p in sl]))
        bright = float(np.mean([p["brightness"] for p in sl]))
        bass_a = float(np.mean([p["sub"] + p["bass"] for p in sl]))
        mid_a = float(np.mean([p["lowMid"] + p["mid"] for p in sl]))
        treb_a = float(np.mean([p["highMid"] + p["treble"] for p in sl]))
        tot = max(1e-5, bass_a + mid_a + treb_a)
        flux_a = float(np.mean([p["flux"] for p in sl]))

        if avg_e < 0.22:
            e_label = "quiet"
        elif avg_e < 0.42:
            e_label = "low"
        elif avg_e < 0.62:
            e_label = "medium"
        elif avg_e < 0.80:
            e_label = "high"
        else:
            e_label = "peak"

        if bass_a / tot > 0.48:
            focus = "bass"
        elif treb_a / tot > 0.38:
            focus = "treble"
        elif flux_a > 0.45:
            focus = "beat"
        elif mid_a / tot > 0.42:
            focus = "mid"
        else:
            focus = "full"

        sections.append({
            "index": i,
            "startTime": a,
            "endTime": b,
            "duration": b - a,
            "avgEnergy": round(avg_e, 3),
            "energyLabel": e_label,
            "brightness": round(bright, 3),
            "bassRatio": round(bass_a / tot, 3),
            "midRatio": round(mid_a / tot, 3),
            "trebleRatio": round(treb_a / tot, 3),
            "onsetDensity": round(flux_a, 3),
            "suggestedFocus": focus,
        })

    return {
        "fileName": file_name,
        "duration": round(duration, 2),
        "sampleRate": sr,
        "estimatedBpm": best_bpm,
        "overallEnergy": round(float(np.mean([p["rms"] for p in timeline])), 3),
        "peakTime": peak_time,
        "sections": sections,
        "timeline": timeline,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Analyze song structure for Nocturne Viz AI Director.")
    parser.add_argument("audio", type=Path, help="Path to input audio file (.wav recommended)")
    parser.add_argument("--out", type=Path, default=None, help="Output JSON path (defaults to stdout)")
    args = parser.parse_args()

    if not args.audio.exists():
        print(f"Error: audio file not found: {args.audio}", file=sys.stderr)
        return 1

    try:
        samples, sr = load_audio(args.audio)
        result = analyze(samples, sr, args.audio.name)
    except Exception as exc:
        print(f"Error analyzing audio: {exc}", file=sys.stderr)
        return 1

    text = json.dumps(result, indent=2)
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(text, encoding="utf-8")
        print(
            f"Analyzed {args.audio.name}: {result['duration']}s, ~{result['estimatedBpm']} BPM, "
            f"{len(result['sections'])} sections -> {args.out}"
        )
    else:
        print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
