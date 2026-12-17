#!/usr/bin/env python3
"""Reproducible Planesbound domain soundtrack.

Reads audio/domain-manifest.json (prompts, seeds, calendar notes).

ACE Music v1 Flash (https://github.com/ACE-Music/ACE-Music-V1-Flash):
  code Apache-2.0; weights under the ACE Music v1 Flash Community License
  (TimeDomain, Inc.). The license claims no rights in Outputs and names a
  game as a product that may play generated music without a separate
  music-service license.

  python3 tools/generate-ace-soundtrack.py --ace
      requires `acemusic` on PATH and a GPU. Writes whatever the model emits.

  python3 tools/generate-ace-soundtrack.py
      default. If `nvidia-smi` is missing, or `acemusic` is missing, writes
      short seeded loops with numpy + ffmpeg and records that ACE did not run.
      Same seeds and prompts either way.

Outputs (git paths, compressed):
  audio/loops/<domain>.ogg
  audio/loops/cross.ogg
  audio/stingers/<id>.ogg
  audio/loops/SHA256SUMS
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "audio" / "domain-manifest.json"
LOOP_DIR = ROOT / "audio" / "loops"
STING_DIR = ROOT / "audio" / "stingers"
RATE = 22050


def load_manifest() -> dict:
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def gpu_present() -> bool:
    if not shutil.which("nvidia-smi"):
        return False
    try:
        out = subprocess.run(
            ["nvidia-smi", "-L"],
            check=False,
            capture_output=True,
            text=True,
            timeout=8,
        )
    except (OSError, subprocess.TimeoutExpired):
        return False
    return out.returncode == 0 and "GPU" in out.stdout


def write_ogg(path: Path, samples: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(samples, -1.0, 1.0).astype(np.float32)
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "f32le",
        "-ar",
        str(RATE),
        "-ac",
        "1",
        "-i",
        "pipe:0",
        "-c:a",
        "libvorbis",
        "-b:a",
        "28k",
        str(path),
    ]
    subprocess.run(cmd, input=pcm.tobytes(), check=True, stdout=subprocess.PIPE)


def env_of(n: int, attack: float, release: float) -> np.ndarray:
    a = max(1, int(RATE * attack))
    r = max(1, int(RATE * release))
    env = np.ones(n, dtype=np.float64)
    env[:a] = np.linspace(0.0, 1.0, a)
    env[-r:] = np.linspace(1.0, 0.0, r)
    return env


def tone(freq: float, n: int, phase: float = 0.0) -> np.ndarray:
    t = np.arange(n, dtype=np.float64) / RATE
    return np.sin(2 * np.pi * freq * t + phase)


def loop_tones(freqs_amps: list[tuple[float, float]], seconds: float) -> np.ndarray:
    """Integer-cycle sines so the buffer itself loops."""
    n = int(RATE * seconds)
    t = np.arange(n, dtype=np.float64) / RATE
    out = np.zeros(n, dtype=np.float64)
    for freq, amp in freqs_amps:
        cycles = max(1, int(round(freq * seconds)))
        f = cycles / seconds
        out += amp * np.sin(2 * np.pi * f * t)
    peak = np.max(np.abs(out)) or 1.0
    return out / peak


def noise(rng: np.random.Generator, n: int) -> np.ndarray:
    return rng.standard_normal(n)


def lowpass_noise(rng: np.random.Generator, n: int, mix: float) -> np.ndarray:
    raw = noise(rng, n)
    kernel = np.hanning(257)
    kernel /= kernel.sum()
    return np.convolve(raw, kernel, mode="same") * mix


def heartbeat(seconds: float, bpm: float = 60.0) -> np.ndarray:
    n = int(RATE * seconds)
    out = np.zeros(n, dtype=np.float64)
    interval = 60.0 / bpm
    t = 0.0
    while t < seconds - 0.05:
        start = int(t * RATE)
        thump_n = int(0.18 * RATE)
        click_n = int(0.02 * RATE)
        if start + thump_n < n:
            env = np.exp(-np.linspace(0, 7, thump_n))
            out[start : start + thump_n] += 0.9 * env * tone(48.0, thump_n)
            out[start : start + thump_n] += 0.35 * env * tone(72.0, thump_n)
        if start + click_n < n:
            cenv = np.linspace(1, 0, click_n)
            out[start : start + click_n] += 0.22 * cenv * tone(180.0, click_n)
        t += interval
    peak = np.max(np.abs(out)) or 1.0
    return 0.95 * out / peak


def render_voice(voice: str, seed: int, seconds: float) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(RATE * seconds)
    if voice == "heartbeat":
        return heartbeat(seconds, 60.0)
    if voice == "silence":
        air = lowpass_noise(rng, n, 0.02)
        return 0.015 * air * env_of(n, 0.4, 0.4)
    if voice == "dream":
        bed = loop_tones([(392.0, 0.25), (493.88, 0.18), (587.33, 0.12), (740.0, 0.05)], seconds)
        slip = 0.04 * np.sin(2 * np.pi * (3 / seconds) * np.arange(n) / RATE)
        return np.tanh(1.4 * bed * (1 + slip)) * 0.7
    if voice == "contract":
        bed = loop_tones([(55.0, 0.5), (82.5, 0.28), (116.54, 0.16)], seconds)
        tick = heartbeat(seconds, 120.0) * 0.18
        return np.tanh(bed + tick) * 0.8
    if voice == "oath":
        return loop_tones([(523.25, 0.22), (784.0, 0.16), (1046.5, 0.08)], seconds) * 0.65
    if voice == "grave":
        bed = loop_tones([(110.0, 0.4), (164.81, 0.22), (207.65, 0.12)], seconds)
        air = lowpass_noise(rng, n, 0.08)
        return np.tanh(bed * 1.2 + air) * 0.55
    if voice == "cyst":
        bed = loop_tones([(140.0, 0.3), (222.0, 0.22), (317.0, 0.16), (409.0, 0.1)], seconds)
        wob = 1 + 0.08 * np.sin(2 * np.pi * (5 / seconds) * np.arange(n) / RATE)
        return np.tanh(bed * wob) * 0.6
    if voice == "tithe":
        bed = loop_tones([(98.0, 0.35), (196.0, 0.22), (392.0, 0.12)], seconds)
        crackle = np.abs(noise(rng, n))
        crackle = np.convolve(crackle, np.hanning(64), mode="same")
        return np.tanh(bed + 0.15 * crackle) * 0.7
    if voice == "machine":
        bed = loop_tones([(220.0, 0.2), (440.0, 0.12), (110.0, 0.3)], seconds)
        ticks = heartbeat(seconds, 60.0)
        # Keep only the click edge so the ticks stay on the grid.
        return np.tanh(bed * 0.7 + ticks * 0.45) * 0.75
    if voice == "height":
        return loop_tones([(55.0, 0.45), (220.0, 0.12), (27.5, 0.2)], seconds) * 0.8
    if voice == "depth":
        bed = loop_tones([(41.2, 0.5), (61.74, 0.25), (82.41, 0.12)], seconds)
        pulse = heartbeat(seconds, 30.0) * 0.35
        return np.tanh(bed + pulse) * 0.8
    if voice == "spare":
        return loop_tones([(311.13, 0.4), (329.63, 0.22)], seconds) * 0.55
    if voice == "declared":
        return loop_tones([(880.0, 0.2), (1174.0, 0.14), (1480.0, 0.08), (196.0, 0.1)], seconds) * 0.6
    if voice == "singularity":
        t = np.arange(n, dtype=np.float64) / RATE
        rise = 196.0 * (2 ** (t / (seconds * 2.2)))
        # Force an integer number of cycles of the drone so the seam is quiet-ish.
        drone = loop_tones([(98.0, 0.45)], seconds)
        chirp = 0.22 * np.sin(2 * np.pi * np.cumsum(rise) / RATE)
        env = env_of(n, 0.3, 0.5)
        return np.tanh(drone + chirp) * env * 0.7
    raise SystemExit(f"unknown voice {voice}")


def render_stinger(stinger_id: str, seconds: float) -> np.ndarray:
    n = int(RATE * seconds)
    out = np.zeros(n, dtype=np.float64)
    if stinger_id == "shift":
        notes = [311.13, 369.99]
    elif stinger_id == "discover":
        notes = [440.0, 554.37]
    elif stinger_id == "ascend":
        notes = [392.0, 493.88, 587.33]
    else:
        raise SystemExit(f"unknown stinger {stinger_id}")
    step = n // (len(notes) + 1)
    for i, freq in enumerate(notes):
        start = int(i * step * 0.85)
        length = int(step * 1.1)
        end = min(n, start + length)
        seg = end - start
        if seg <= 0:
            continue
        env = np.exp(-np.linspace(0, 3.2, seg))
        out[start:end] += 0.7 * env * tone(freq, seg)
    peak = np.max(np.abs(out)) or 1.0
    return 0.85 * out / peak


def run_ace(prompt: str, seed: int, dest: Path, seconds: float) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "acemusic",
        "run",
        prompt,
        "--seed",
        str(seed),
        "--duration",
        str(int(max(4, round(seconds)))),
        "-o",
        str(dest),
    ]
    subprocess.run(cmd, check=True)


def write_sums(paths: list[Path]) -> None:
    lines = []
    for path in sorted(paths, key=lambda p: str(p.relative_to(ROOT))):
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        lines.append(f"{digest}  {path.relative_to(ROOT).as_posix()}")
    (LOOP_DIR / "SHA256SUMS").write_text("\n".join(lines) + "\n", encoding="utf-8")


def fallback(manifest: dict) -> list[Path]:
    written: list[Path] = []
    seconds = float(manifest["loopSeconds"])
    for domain in manifest["domains"]:
        samples = render_voice(domain["voice"], int(domain["seed"]), seconds)
        dest = LOOP_DIR / f"{domain['id']}.ogg"
        write_ogg(dest, samples)
        written.append(dest)
        print(f"fallback {dest.relative_to(ROOT)} {dest.stat().st_size} bytes seed {domain['seed']}")
    cross = manifest["cross"]
    samples = render_voice(cross["voice"], int(cross["seed"]), seconds)
    dest = LOOP_DIR / "cross.ogg"
    write_ogg(dest, samples)
    written.append(dest)
    print(f"fallback {dest.relative_to(ROOT)} {dest.stat().st_size} bytes")
    for stinger in manifest["stingers"]:
        samples = render_stinger(stinger["id"], float(stinger["seconds"]))
        dest = STING_DIR / f"{stinger['id']}.ogg"
        write_ogg(dest, samples)
        written.append(dest)
        print(f"fallback {dest.relative_to(ROOT)} {dest.stat().st_size} bytes seed {stinger['seed']}")
    return written


def ace_all(manifest: dict) -> list[Path]:
    written: list[Path] = []
    for domain in manifest["domains"]:
        dest = LOOP_DIR / f"{domain['id']}.ogg"
        run_ace(domain["prompt"], int(domain["seed"]), dest, float(manifest["loopSeconds"]))
        written.append(dest)
    cross = manifest["cross"]
    dest = LOOP_DIR / "cross.ogg"
    run_ace(cross["prompt"], int(cross["seed"]), dest, float(manifest["loopSeconds"]))
    written.append(dest)
    for stinger in manifest["stingers"]:
        dest = STING_DIR / f"{stinger['id']}.ogg"
        run_ace(stinger["prompt"], int(stinger["seed"]), dest, float(stinger["seconds"]))
        written.append(dest)
    return written


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate the Planesbound domain soundtrack")
    parser.add_argument(
        "--ace",
        action="store_true",
        help="Call acemusic. Refuses when the CLI or a GPU is missing.",
    )
    args = parser.parse_args()
    manifest = load_manifest()
    if args.ace:
        if not shutil.which("acemusic"):
            print("acemusic is not on PATH. Install ACE Music v1 Flash, then retry --ace.", file=sys.stderr)
            print("Falling back was not requested. Nothing was written.", file=sys.stderr)
            return 2
        if not gpu_present():
            print("No NVIDIA GPU visible to nvidia-smi. Refusing --ace on CPU.", file=sys.stderr)
            print("Run without --ace to write the seeded fallback loops.", file=sys.stderr)
            return 3
        written = ace_all(manifest)
        print("ACE Music generated", len(written), "files")
    else:
        if gpu_present() and shutil.which("acemusic"):
            print("GPU and acemusic are both present. Pass --ace to use the model.")
        else:
            print("ACE Music not run: gpu=", gpu_present(), "acemusic=", bool(shutil.which("acemusic")))
        written = fallback(manifest)
    write_sums(written)
    total = sum(p.stat().st_size for p in written)
    print(f"files {len(written)} total_bytes {total}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
