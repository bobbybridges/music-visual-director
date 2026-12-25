#!/usr/bin/env python3
"""Deterministic headless HD video + audio exporter for Nocturne Viz shows."""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import subprocess
import sys
import threading
import time
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from playwright.sync_api import sync_playwright

CHROME_CANDIDATES = [
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]


def find_browser() -> str:
    for p in CHROME_CANDIDATES:
        if os.path.exists(p):
            return p
    raise FileNotFoundError("Could not find Chrome or Edge executable.")


def build_audio_features_bin(ffmpeg_exe: str, audio_path: str, fps: int, duration: float, sample_rate: int = 44100) -> bytes:
    """Decode audio to mono float32 PCM and compute packed 2048-pt Hann FFT + waveform per video frame."""
    t0 = time.time()
    print(f"[Audio] Decoding {audio_path} to {sample_rate}Hz mono PCM...")
    cmd = [
        ffmpeg_exe, "-v", "error", "-i", audio_path,
        "-ac", "1", "-ar", str(sample_rate), "-f", "f32le", "-",
    ]
    raw = subprocess.check_output(cmd)
    samples = np.frombuffer(raw, dtype=np.float32)
    print(f"[Audio] Decoded {len(samples):,} samples ({len(samples)/sample_rate:.2f}s) in {time.time()-t0:.2f}s")

    total_frames = int(round(duration * fps))
    fft_size = 2048
    half_bins = 1024
    wave_size = 256
    window = np.hanning(fft_size).astype(np.float32)

    # Pad tail so every frame window stays in bounds
    padded = np.zeros(len(samples) + fft_size * 2, dtype=np.float32)
    padded[:len(samples)] = samples

    out = np.empty((total_frames, half_bins + wave_size), dtype=np.uint8)
    for i in range(total_frames):
        center = int(round((i / fps) * sample_rate))
        start = max(0, center - fft_size // 2)
        chunk = padded[start:start + fft_size]
        if len(chunk) < fft_size:
            tmp = np.zeros(fft_size, dtype=np.float32)
            tmp[:len(chunk)] = chunk
            chunk = tmp

        spec = np.abs(np.fft.rfft(chunk * window))[:half_bins]
        # Compensate Hann window coherent gain (~0.5) so offline dBFS matches live Web Audio
        db = 20.0 * np.log10(spec * 2.0 / 1024.0 + 1e-6)
        # Map [-100, 0] -> [0, 255]
        db_u8 = np.clip((db + 100.0) * (255.0 / 100.0), 0, 255).astype(np.uint8)
        out[i, :half_bins] = db_u8

        # Waveform slice (last 2048 centered -> downsample 8x to 256)
        w_start = max(0, center - wave_size * 4)
        w_chunk = padded[w_start:w_start + wave_size * 8:8]
        if len(w_chunk) < wave_size:
            tmpw = np.zeros(wave_size, dtype=np.float32)
            tmpw[:len(w_chunk)] = w_chunk
            w_chunk = tmpw
        w_u8 = np.clip((w_chunk + 1.0) * 127.5, 0, 255).astype(np.uint8)
        out[i, half_bins:] = w_u8

    print(f"[Audio] Precomputed {total_frames} FFT/waveform frames ({out.nbytes / (1024*1024):.1f} MB) in {time.time()-t0:.2f}s")
    return out.tobytes()


class ExportBridgeState:
    def __init__(self, audio_bin: bytes, ffmpeg_stdin, total_frames: int, fps: int):
        self.audio_bin = audio_bin
        self.ffmpeg_stdin = ffmpeg_stdin
        self.total_frames = total_frames
        self.fps = fps
        self.lock = threading.Lock()
        self.frames_written = 0
        self.start_time = time.time()
        self.last_log = self.start_time


def make_handler(state: ExportBridgeState):
    class BridgeHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            return

        def _cors(self):
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")

        def do_OPTIONS(self):
            self.send_response(204)
            self._cors()
            self.end_headers()

        def do_GET(self):
            if self.path == "/audio-frames.bin":
                self.send_response(200)
                self._cors()
                self.send_header("Content-Type", "application/octet-stream")
                self.send_header("Content-Length", str(len(state.audio_bin)))
                self.end_headers()
                self.wfile.write(state.audio_bin)
            else:
                self.send_response(404)
                self.end_headers()

        def do_POST(self):
            if self.path == "/frame":
                length = int(self.headers.get("Content-Length", "0"))
                chunks = []
                remaining = length
                while remaining > 0:
                    chunk = self.rfile.read(remaining)
                    if not chunk:
                        break
                    chunks.append(chunk)
                    remaining -= len(chunk)
                data = b"".join(chunks)
                with state.lock:
                    state.ffmpeg_stdin.write(data)
                    state.frames_written += 1
                    n = state.frames_written
                    now = time.time()
                    if n == 1 or n == state.total_frames or now - state.last_log >= 2.5:
                        elapsed = max(0.001, now - state.start_time)
                        rate = n / elapsed
                        eta = (state.total_frames - n) / max(0.01, rate)
                        pct = (n / state.total_frames) * 100.0
                        print(f"[Render] {n}/{state.total_frames} ({pct:5.1f}%) | {rate:5.1f} fps | ETA {eta:5.1f}s", flush=True)
                        state.last_log = now
                self.send_response(200)
                self._cors()
                self.send_header("Content-Length", "2")
                self.end_headers()
                self.wfile.write(b"ok")
            else:
                self.send_response(404)
                self.end_headers()

    return BridgeHandler


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--show", default="/shows/groovin-hard.show.json")
    parser.add_argument("--audio", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--url", default="http://localhost:5174")
    parser.add_argument("--width", type=int, default=1280)
    parser.add_argument("--height", type=int, default=720)
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--duration", type=float, default=325.0)
    parser.add_argument("--seconds", type=float, default=0.0, help="Override duration for smoke test")
    parser.add_argument("--quality", type=float, default=0.90)
    args = parser.parse_args()

    render_dur = args.seconds if args.seconds > 0 else args.duration
    total_frames = int(round(render_dur * args.fps))
    audio_path = str(Path(args.audio).resolve())
    out_path = Path(args.out).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)

    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    browser_exe = find_browser()
    print(f"[Export] Show: {args.show} | {args.width}x{args.height} @ {args.fps}fps | {render_dur:.1f}s ({total_frames} frames)")
    print(f"[Export] Output: {out_path}")
    print(f"[Export] Browser: {browser_exe}")
    print(f"[Export] FFmpeg: {ffmpeg_exe}")

    audio_bin = build_audio_features_bin(ffmpeg_exe, audio_path, args.fps, render_dur, 44100)

    ff_cmd = [
        ffmpeg_exe, "-y", "-v", "warning",
        "-thread_queue_size", "256",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(args.fps), "-i", "-",
        "-i", audio_path,
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k",
        "-t", str(render_dur),
        "-movflags", "+faststart",
        str(out_path),
    ]
    ff_proc = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    state = ExportBridgeState(audio_bin, ff_proc.stdin, total_frames, args.fps)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), make_handler(state))
    port = server.server_address[1]
    srv_thread = threading.Thread(target=server.serve_forever, daemon=True)
    srv_thread.start()
    bridge_url = f"http://127.0.0.1:{port}"

    target_url = f"{args.url.rstrip('/')}/?show={args.show}&concert=1&offline=1"
    console_errors: list[str] = []
    t_render_start = time.time()

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=browser_exe,
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--use-angle=d3d11",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--disable-gpu-vsync",
                ],
            )
            page = browser.new_page(viewport={"width": args.width, "height": args.height}, device_scale_factor=1)
            page.on("pageerror", lambda err: console_errors.append(f"PAGEERROR: {err}"))
            page.on("console", lambda msg: console_errors.append(f"CONSOLE_{msg.type.upper()}: {msg.text}") if msg.type == "error" else None)

            print(f"[Browser] Opening {target_url}")
            page.goto(target_url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_function("() => Boolean(window.__JAZZ_VIZ__?.engine?.director?.getTrack())", timeout=30000)
            page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")

            state.start_time = time.time()
            state.last_log = state.start_time
            result = page.evaluate(
                """async ({ bridgeUrl, width, height, fps, totalFrames, quality }) => {
                    const api = window.__JAZZ_VIZ__;
                    api.setFixedSize(width, height, 1);
                    const canvas = api.displayCanvas;
                    const resp = await fetch(`${bridgeUrl}/audio-frames.bin`);
                    const buf = new Uint8Array(await resp.arrayBuffer());
                    const stride = 1280;
                    const freqDb = new Float32Array(1024);
                    const timeSamples = new Float32Array(256);
                    const dt = 1 / fps;
                    for (let i = 0; i < totalFrames; i++) {
                        const off = i * stride;
                        for (let b = 0; b < 1024; b++) {
                            freqDb[b] = buf[off + b] * (100.0 / 255.0) - 100.0;
                        }
                        for (let w = 0; w < 256; w++) {
                            timeSamples[w] = (buf[off + 1024 + w] / 127.5) - 1.0;
                        }
                        api.stepOfflineFrame(i * dt, dt, freqDb, timeSamples, 44100);
                        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
                        if (!blob) throw new Error('canvas.toBlob returned null at frame ' + i);
                        const post = await fetch(`${bridgeUrl}/frame`, { method: 'POST', body: blob });
                        if (!post.ok) throw new Error('POST /frame failed at frame ' + i + ' status ' + post.status);
                    }
                    return { frames: totalFrames };
                }""",
                {
                    "bridgeUrl": bridge_url,
                    "width": args.width,
                    "height": args.height,
                    "fps": args.fps,
                    "totalFrames": total_frames,
                    "quality": args.quality,
                },
            )
            browser.close()
            print(f"[Browser] Finished {result['frames']} frames in {time.time() - t_render_start:.1f}s")
    finally:
        server.shutdown()
        if ff_proc.stdin and not ff_proc.stdin.closed:
            ff_proc.stdin.close()

    ff_stderr = ff_proc.stderr.read().decode("utf-8", errors="replace") if ff_proc.stderr else ""
    rc = ff_proc.wait()
    if ff_stderr.strip():
        print("[FFmpeg stderr]", ff_stderr.strip())
    if rc != 0:
        print(f"[ERROR] FFmpeg exited with code {rc}")
        return rc
    if console_errors:
        print(f"[WARN] {len(console_errors)} browser errors:")
        for e in console_errors[:10]:
            print("  ", e)

    size_mb = out_path.stat().st_size / (1024 * 1024)
    print(f"[DONE] Wrote {out_path} ({size_mb:.2f} MB)")

    # Print stream probe
    probe = subprocess.run([ffmpeg_exe, "-i", str(out_path)], capture_output=True, text=True)
    for line in probe.stderr.splitlines():
        if any(k in line for k in ("Duration:", "Stream #", "Input #")):
            print(" ", line.strip())
    return 0


if __name__ == "__main__":
    sys.exit(main())
