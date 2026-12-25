# Setup

[中文](SETUP.zh-CN.md) · [Back to README](../README.md)

Windows only; the menus are in Chinese. Install these first, leaving out what you will not use:

| Program | For | Command |
|---|---|---|
| [Git](https://git-scm.com/) | getting the project | `winget install Git.Git` |
| [Python 3.9](https://www.python.org/downloads/release/python-3913/) | everything | `winget install Python.Python.3.9` |
| [Ollama](https://ollama.com/) | local models; not needed with a cloud API key | `winget install Ollama.Ollama` |
| [Node.js 18+](https://nodejs.org/) | Home | `winget install OpenJS.NodeJS.LTS` |
| [Java 17+](https://adoptium.net/) | Home | `winget install EclipseAdoptium.Temurin.17.JRE` |
| [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) | phone calls | `winget install Cloudflare.cloudflared` |

You also bring a Genie-TTS (GPT-SoVITS) voice model and, without Ollama, an OpenAI-compatible API key.

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat                                   # venv, dependencies, voice data (about 1 GB), config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # or set cloud_api_key in config.yaml
./gui.bat
```

1. Put the voice model in `onnx_model/` and a reference clip in `ref/`, then set their paths in `config.yaml`.
2. Voice input (optional): unpack [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) into `models/asr/`.
3. Home (optional): with Node.js and Java installed, run `setup_home.bat` once. To make up their own minds the residents also need `agy` signed in (Google Helium) or a DeepSeek API key; without either they keep to their daily schedule.
4. Voices for the residents of Home (optional): download `s1v3.ckpt` and `v2Pro/s2Gv2ProPlus.pth` from [GPT-SoVITS](https://huggingface.co/lj1995/GPT-SoVITS) and run `venv\Scripts\python app\resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth` once. A lighter, plainer voice is [Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2), unpacked into `models/voices/`; without either they are read, not heard.
5. Phone calls (optional): a [Cloudflare](https://www.cloudflare.com/) account, a domain on Cloudflare, and cloudflared. How to make the tunnel is written above the `phone_` settings in `config.example.yaml`; everything else works without it.

[All settings](../config.example.yaml)

## Privacy

Pictures she sees go to the model with that one request and are never saved; with `vision: false` she looks at none. The residents see only their own world, never your computer. Password and payment windows are skipped.
