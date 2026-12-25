<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI Chatbot" width="100%" />

# ATRI Chatbot

**A Live2D desktop pet with a voice. She chats, talks out loud, uses tools and remembers you.**

**English** · [Chinese (Simplified)](README.zh-CN.md)

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-or_cloud_API-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

## What she does

- **Talk**: type or speak; she answers in her own voice, with expressions and gestures
- **Phone calls**: call her from anywhere and send her photos
- **Tools**: web, weather, your screen or camera, opening programs, a small game to play together
- **Companion**: talks first, remembers what is on your mind and what you lived through together, has moods and affection
- **Home**: she lives on seven little planets; walk in to stroll, ride and visit the neighbours with her

## Quick start

Needs Windows, Python 3.9, a Genie-TTS (GPT-SoVITS) voice model, and [Ollama](https://ollama.com/) or an OpenAI-compatible API key. The menus are in Chinese.

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                   # venv, dependencies, config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # or set cloud_api_key in config.yaml
./gui.bat
```

1. Put the voice model in `onnx_model/` and a reference clip in `ref/`, then set their paths in `config.yaml`.
2. Voice input (optional): unpack [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) into `models/asr/`.
3. Home (optional): install Node.js 18+ and Java 17+, then run `setup_home.bat` once.
4. Voices for the residents of Home (optional): download `s1v3.ckpt` and `v2Pro/s2Gv2ProPlus.pth` from [GPT-SoVITS](https://huggingface.co/lj1995/GPT-SoVITS) and run `venv\Scripts\python app\resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth` once. A lighter, plainer voice is [Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2), unpacked into `models/voices/`; without either they are read, not heard.

[All settings](config.example.yaml) · [Architecture and flowcharts](docs/ARCHITECTURE.md)

## Privacy

Pictures she sees go to the model with that one request and are never saved; `vision: false` sends none. Password and payment windows are skipped.

## Notice

Experimental, Windows-only fan project; model weights and voice clips are not included. ATRI, the neighbours on her planets and related character assets belong to their respective rights holders. Not licensed for redistribution or commercial use. The handwriting on the planets is [Xiaolai](https://github.com/lxgw/kose-font) (SIL OFL 1.1).
