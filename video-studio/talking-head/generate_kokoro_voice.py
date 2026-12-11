#!/usr/bin/env python3
"""Generate the Nova welcome narration locally with Kokoro's British Emma voice."""

from __future__ import annotations

import argparse
import atexit
import shutil
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper


ROOT = Path(__file__).resolve().parent
SCRIPT = (
    "Hello, and welcome to InterviewSpace.ai. I'm Nova, your AI interview coach. "
    "Today, we'll practise realistic technical interview questions to help you "
    "prepare for your next career opportunity."
)


def configure_short_espeak_data_path() -> None:
    """Avoid espeakng-loader's build path and eSpeak's 160-character path limit."""
    temp_root = Path(tempfile.mkdtemp(prefix="is-espeak-"))
    data_link = temp_root / "espeak-ng-data"
    data_link.symlink_to(espeakng_loader.get_data_path(), target_is_directory=True)
    EspeakWrapper.set_library(espeakng_loader.get_library_path())
    # eSpeak's API expects the parent directory that contains espeak-ng-data.
    EspeakWrapper.set_data_path(str(temp_root))
    atexit.register(shutil.rmtree, temp_root, ignore_errors=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "output" / "nova-welcome.wav",
        help="WAV output location (default: talking-head/output/nova-welcome.wav)",
    )
    args = parser.parse_args()
    args.output.parent.mkdir(parents=True, exist_ok=True)

    from kokoro import KPipeline

    # Importing Kokoro imports Misaki, which installs its default eSpeak paths.
    # Override those after the import, before the pipeline is constructed.
    configure_short_espeak_data_path()
    pipeline = KPipeline(lang_code="b", repo_id="hexgrad/Kokoro-82M")
    chunks = [audio for _, _, audio in pipeline(SCRIPT, voice="bf_emma", speed=0.96)]
    if not chunks:
        raise RuntimeError("Kokoro returned no audio chunks")
    audio = np.concatenate(chunks).astype(np.float32, copy=False)
    sf.write(args.output, audio, 24_000)
    print(f"Wrote {args.output} ({len(audio) / 24_000:.2f}s, 24 kHz, bf_emma)")


if __name__ == "__main__":
    main()
