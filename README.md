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

## Quick start

Needs Windows, Python 3.9, a Genie-TTS (GPT-SoVITS) voice model with a reference `.wav`, and either [Ollama](https://ollama.com/) or an OpenAI-compatible API key (DeepSeek by default). The 模式 menu can also answer through a subscription CLI you are signed in to (Claude Code, Codex, Antigravity).

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                   # venv, dependencies, config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # or set cloud_api_key in config.yaml
./gui.bat
```

Put the voice model in `onnx_model/` and the reference clip in `ref/`, then point `config.yaml` at them. For voice input and voice chat, unpack [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) into `models/asr/`. All settings are explained in [`config.example.yaml`](config.example.yaml).

## What she does

- **Talk**: click her to type, or hold a voice chat; she answers sentence by sentence in her own voice, with 31 expressions and 42 actions.
- **Phone calls**: call her from your phone anywhere (Cloudflare Tunnel) and send her photos. Right-click → 设置 → 手机通话.
- **Tools**: web search, weather, looks at your screen (`Ctrl+Alt+S`) or through the camera, opens sites and the programs under `apps`, plays a pixel runner with you.
- **Companion**: talks first, remembers things to bring up later, browses on her own, peeks at your windows, plays when bored (right-click → 陪伴).
- **Memory**: long-term memory, a diary when you quit, a mood and an affection level.
- **Home**: left alone for long, she turns into a small icon and lives on her own little planets in a real, offline Minecraft world: plays the piano, writes you letters, rides the whale bus to her neighbours. Walk in and talk with her there, together or each on your own planet; only the conversation and her memory are shared with the desktop, a voice chat ends at the door (right-click → 进入 Home). Tokyo has twelve wards, each with its own houses and streets, trains, your flat and a theme hotel with a lift. Keys: `Shift` run, `E` use things and doors, `Q` pat her head, `F` hug, `M` map, `N` mute, `-` `=` volume. Run `setup_home.bat` once (Node.js 18+, Java 17+).
- **Outfits**: four outfits, changed in a puff of smoke.

Pictures she sees go only with that one request and are never saved; set `vision: false` to send text only. Password and payment windows are skipped. The menus are in Chinese.

[How the code fits together →](docs/ARCHITECTURE.md)

## Notice

Experimental, Windows-only fan project; model weights and voice clips are not included. ATRI, the neighbours on her planets and related character assets belong to their respective rights holders. Not licensed for redistribution or commercial use. The handwriting on the planets is [Xiaolai](https://github.com/lxgw/kose-font) (SIL OFL 1.1).
