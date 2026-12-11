# Nova talking-head POC: licensing and feasibility

Reviewed 10 December 2026. This is a technical and source review, not legal advice. A model is not cleared for production merely because its code license is permissive.

## Decision

No open model reviewed is cleared for commercial production today. Ampixa `talkinghead` is the strongest functional match, and its code and published weights declare Apache-2.0. Its training record says it used 2,495 Wikimedia Commons portrait images selected as Creative Commons, but the per-image list was not retained. That prevents independent verification of every portrait license and attribution. Keep it out of the product until the publisher supplies a verifiable manifest or counsel accepts the remaining provenance risk.

The requested facial-animation POC could not be rendered to review quality on this Mac. Kokoro narration was generated successfully. Ampixa Core ML rejected its decoder on all tested compute-unit configurations on this M1 (33.5 dB versus its own 40 dB minimum). Its PyTorch/MPS real-time fallback did not encode a first frame after more than three minutes; the higher-quality PyTorch path was also interrupted after more than three minutes in its first render batch. The Remotion composition was therefore not run, and no talking-head MP4 is claimed as complete.

## Candidate comparison

| Candidate | Functional fit | Source / weights / dependencies | Data, face models and output | M1 result / disposition |
|---|---|---|---|---|
| **Ampixa `talkinghead`** | One portrait plus any speech audio; lip motion, eyes and some head motion; English support. | Repository and Hugging Face card declare Apache-2.0. `NOTICE` identifies Ditto (Apache-2.0), LivePortrait and S2G-MDDiffusion (MIT), rotary-embedding-torch (MIT), ConvNeXt-V2 code (MIT), and MediaPipe (Apache-2.0). The non-commercial ConvNeXt-V2 ImageNet weights are not distributed. The shipped MediaPipe `face_landmarker.task` model is identified in the NOTICE. Keep the NOTICE and license when redistributing code/weights. | `TRAIN.md` lists LibriSpeech (CC BY 4.0), OpenSLR 54 (CC BY-SA 4.0), and FLEURS (CC BY 4.0); its 2,495 Wikimedia portrait images are described as Creative Commons but the individual list was not retained. MP4s produced by the library carry an AI-generated metadata comment; the README says disclose AI generation. No separate, explicit output license found. | Core ML passed face registration but failed its internal output-fidelity check on the M1. PyTorch/MPS did not produce an encoded frame in >3 minutes. **Best future candidate; not production-cleared; no usable POC video.** |
| **MuseTalk** | Strong audio-driven lip sync from a portrait/video; intended for GPU inference. | Code is MIT. Its README says trained models may be used commercially, but separately warns that weights trained on HDTF/private data require contacting the HDTF owner about commercialization. README names Whisper, Diffusers, SD VAE, DWpose, face-alignment, face-parsing and S3FD as separate open-source components whose licenses must be followed; no single blanket license clears them all. | HDTF is an upstream dataset dependency with unresolved commercial terms in the project guidance. No blanket generated-output grant was found. Face detection/parsing and the Stable Diffusion VAE have separate weights to clear. | Official setup is CUDA/NVIDIA oriented; not a practical native M1 route. **Exclude until dataset and each model/dependency license are documented.** |
| **LivePortrait** | Portrait reenactment driven by a motion video; not a standalone audio-to-lip-sync system. Would need another audio lip-sync model. | Code is MIT. Its official repo warns about separately licensed InsightFace detection assets; those model weights are restricted to non-commercial research. An official issue asking the authors to clarify commercial rights for the remaining pretrained weights is unresolved. | Landmark/detection assets and any added lip-sync model require their own license review. A paired model would inherit its own dataset and output questions. | Supports Apple Silicon paths, but the official docs report limitations and do not solve audio-driven animation by itself. **Exclude because pretrained-weight/InsightFace commercial status is unresolved.** |
| **EchoMimic V2** | Audio-driven portrait and semi-body animation. | Source repository is Apache-2.0; the official Hugging Face card has missing license metadata, so the checkpoint grant is not established. The official setup relies on multiple separately sourced model assets (including face/pose/audio pieces); no complete third-party license manifest was found. | Official model card does not establish a commercial output grant or complete dataset provenance. | Model files are about 11 GB and official instructions benchmark CUDA GPUs such as A100/RTX 4090; no practical M1 path. **Exclude due checkpoint-license gap and hardware mismatch.** |
| **SadTalker** | Audio-driven portrait animation. | Code alone is Apache-2.0, but the required Basel Face Model asset is restricted to non-commercial research/evaluation. | Required face-model asset blocks the intended commercial use. | Previously removed from the local project after this restriction was identified. **Excluded.** |

## Kokoro narration and its dependencies

- The Kokoro code repository and `Kokoro-82M` weights declare Apache-2.0. Its model card says commercial deployment is allowed and describes permissive/non-copyrighted training audio, including identified CC BY sources.
- The selected voice is `bf_emma`, listed by the official voice catalog as British English. Voice samples/embeddings ship inside the Apache-licensed model repository; the catalog gives a B- overall grade, so listen and approve the final voice before product use.
- Misaki is Apache-2.0; spaCy and `en_core_web_sm` are MIT.
- The English phoneme fallback installed for the local run used `phonemizer-fork` (GPL-3.0-or-later) and eSpeak NG (GPL-3.0-or-later). Commercial use is permitted by those licenses, but redistributing/linking them into a closed-source application may create copyleft and corresponding-source obligations. The local-only voice generation script does not bundle these packages into the website. Have counsel approve a production deployment or replace/isolate that GPL path before shipping it.
- The selected Kokoro voice produced a 24 kHz WAV locally. Re-run with `python generate_kokoro_voice.py` after installing `requirements-kokoro.txt` plus the English G2P dependencies required by Kokoro/Misaki.

## Mac and Remotion findings

Machine observed: Apple M1, 8 GB unified memory, macOS 27.2.1, integrated Apple GPU/Metal, no NVIDIA CUDA. Ampixa documents M3/M4 measurements and explicitly says M1 was unavailable for its install test. This machine is below the vendor’s validated Apple configurations.

Attempt summary:

1. Ampixa Core ML face registration succeeded. Its decoder reported 33.5 dB against its stored reference for CPU+Neural Engine, all compute units, and CPU+GPU; it requires at least 40 dB and refused to render.
2. The documented PyTorch real-time renderer was then forced on MPS. First render batch did not complete within three minutes; stopped it without delivering an incomplete/empty MP4.
3. The full-quality PyTorch/MPS renderer also did not complete the first batch in over three minutes. No external GPU or paid compute was used.
4. The model's macOS hardware video encoder failed in the sandbox. A local software H.264 fallback was tried; inference, rather than encoding, remained the bottleneck.
5. Remotion was not run because it needs a real talking-head source clip. Running it on a still image and narration would be a poster-with-audio, which is not the requested facial-animation POC.

## Fallback: commercial hosted generation

These options require sending Nova's portrait and narration to the provider. No account was created, file uploaded, payment made, or API activated.

| Service | Current public entry plan | 10–15 clip estimate | Commercial/output terms | Notes |
|---|---:|---:|---|---|
| **HeyGen Creator** | US$29/month; 600 credits; 1080p; paid-plan output rights permit commercial use. | If each clip is 15 seconds, 15 clips = 3.75 minutes. At the listed Avatar IV Photo Look rate of 16 credits/minute, that is about 60 credits (allow a larger budget for retries or custom motion). | HeyGen Terms assign paid-plan users rights in outputs; still requires rights/consent for any recognizable face and voice. | **Recommended hosted test** because rights and per-minute credit use are stated in official terms/docs. Generate from Nova's still plus the Kokoro WAV; use no API. |
| **D-ID Studio Pro** | Publicly listed at about US$29/month for 15 minutes (price and credit options can vary at checkout). | 3.75 minutes for fifteen 15-second clips, within the stated Pro allowance. | D-ID says Pro/Advanced/Enterprise allow commercial use; Lite and trial are personal-only. | Good simple still-plus-audio fit. Verify current plan terms and per-video details at checkout. |
| **D-ID Lite** | About US$5.90/month for 10 minutes. | Enough duration on paper. | D-ID states Lite is non-commercial. | **Not eligible** for this product despite low price. |

Prices are in USD before tax and may change. They are monthly subscriptions, not one-time licenses; cancelling after one billing period would avoid recurring use only if the provider's account terms allow cancellation as expected. Confirm final price, usage quota, cancellation timing, output rights, retention/deletion, and AI disclosures in the checkout/terms before purchase.

## Official references

- [Ampixa code, installation, benchmarks, responsible-use statement and license](https://github.com/Ampixa/talkinghead)
- [Ampixa model card and declared Apache-2.0 weights](https://huggingface.co/ampixa/talkinghead)
- [Ampixa training data record](https://github.com/Ampixa/talkinghead/blob/main/TRAIN.md)
- [Ampixa third-party NOTICE](https://github.com/Ampixa/talkinghead/blob/main/NOTICE)
- [MuseTalk repository, commercial-use caveat and dependency notes](https://github.com/TMElyralab/MuseTalk)
- [LivePortrait license](https://github.com/KlingAIResearch/LivePortrait/blob/main/LICENSE) and [unresolved weights question](https://github.com/KlingAIResearch/LivePortrait/issues/548)
- [EchoMimic V2 source](https://github.com/antgroup/echomimic_v2) and [model card with missing license metadata](https://huggingface.co/BadToBest/EchoMimicV2)
- [SadTalker Basel Face Model license](https://faces.dmi.unibas.ch/bfm/main.php?nav=1-2&id=downloads)
- [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M), [British voice catalog](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md), [Misaki](https://github.com/hexgrad/misaki), [eSpeak NG license](https://github.com/espeak-ng/espeak-ng), [phonemizer-fork license](https://pypi.org/project/phonemizer-fork/)
- [HeyGen pricing](https://www.heygen.com/pricing), [credits and Avatar IV rates](https://help.heygen.com/en/articles/15125761-heygen-credit-based-pricing-plans-subscriptions-explained), [terms](https://www.heygen.com/terms)
- [D-ID Studio pricing](https://www.d-id.com/pricing/studio/), [D-ID commercial-use rights](https://help.d-id.com/hc/en-us/articles/31350883819537-What-are-the-copyright-and-commercial-use-rights-for-my-videos)
