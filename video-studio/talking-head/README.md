# Nova talking-head feasibility work

This folder contains the prepared closed-mouth Nova portrait, Kokoro voice generator, generated welcome narration and the licensing/feasibility assessment.

## Current result

Kokoro generated the welcome narration as a British English female voice (`bf_emma`). The Ampixa animation model could register the image, but its M1 Core ML decoder failed its built-in fidelity threshold and its PyTorch/MPS routes did not produce the first frame in a practical time. No talking-head MP4 was produced. Remotion has not been run: it would need the animated source clip first.

See [`ASSESSMENT.md`](./ASSESSMENT.md) for model licences, hardware results and commercial-service estimates. No paid account, API, cloud GPU or external portrait upload was used.

## Regenerate the voice

Use Python 3.11. The extra G2P packages include GPL-3.0-or-later components; read the licensing section in the assessment before distributing those packages with a product.

```sh
python3.11 -m venv .venv-kokoro
. .venv-kokoro/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements-kokoro.txt
python -m spacy download en_core_web_sm
python generate_kokoro_voice.py
```

Output: `output/nova-welcome.wav` (24 kHz). The script creates a short temporary eSpeak data-path symlink to work around a bundled macOS library path issue; it cleans it up on exit.

## Portrait

`nova-closed-mouth.png` is a prepared copy for facial animation. The source portrait in the application remains untouched. Use only with the required rights and consent; any hosted fallback would require an explicit decision to upload this image to that provider.
