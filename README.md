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

<img src="docs/assets/overview.webp" alt="ATRI on the desktop in voice chat, next to how it works" width="100%" />

## Quick start

Needs Windows, Python 3.9, a Genie-TTS (GPT-SoVITS) voice model with a reference `.wav`, and either [Ollama](https://ollama.com/) or an OpenAI-compatible API key (DeepSeek by default).

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                   # venv, dependencies, config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # or set cloud_api_key in config.yaml
./gui.bat
```

Put the voice model in `onnx_model/` and the reference clip in `ref/`, then point `config.yaml` at them. For voice input and voice chat, unpack [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) into `models/asr/`. All settings are explained in [`config.example.yaml`](config.example.yaml).

## Using it

| Do | What happens |
| --- | --- |
| Click her | text box at her feet, with a microphone button (`Ctrl+Alt+V`) |
| Right-click → Voice chat | the mic stays open; talk over her to cut in |
| Right-click → 设置 → 手机通话 → 开启 | call her from your phone: open the address shown, enter the 6-digit code. The phone is only mic and speaker; she still thinks and speaks on your PC. Switching apps puts the call on hold for 90 s. Reach it from anywhere through a Cloudflare Tunnel (`phone_tunnel_credentials` or `phone_tunnel_token_file`), or on the home Wi-Fi with a Let's Encrypt certificate (`phone_dns_token_file`) |
| `Ctrl+Alt+S` or "take a look" | she reads the window you are using and helps with it |
| "open Bilibili" | she opens websites, and programs listed under `apps` |
| "can you see me?" | one camera frame, turned into a sentence on your PC (needs `opencv-python`) |
| "let's play a game" | the pixel runner opens beside her: she plays, or you do (Space jumps, Down ducks) |
| Drag · scroll · double-click | move · resize · touch her |
| Leave her alone a while | she plays a little pixel runner; click the button to take over |
| Start her up | optional: she quizzes you first (`start_question`), typed or spoken; three wrong answers and she leaves. No model is used until you pass |
| Right-click | hush her, outfits, companion settings, clipboard tools, memory, and 设置 (settings: mode, microphone, phone calls) |

She speaks sentence by sentence with 31 expressions and 42 actions, searches the web, has a mood and an affection level, keeps long-term memory in `data/memory.md`, and writes a diary in `data/diary/` when you quit. Under 陪伴 (companion) you can let her talk first, bring up things she noted to ask you later (`data/intentions.json`), browse the web on her own and share what she found, peek at your windows, glance through the camera now and then, or play when bored; each is its own module in `app/features/`. Screen text and camera frames are read locally: only text reaches the model, and only when you ask or when she comes over to chat. Frames are never saved, and password and payment windows are skipped. The menus are in Chinese.

## Notice

Experimental, Windows-only fan project; model weights and voice clips are not included. ATRI and related character assets belong to their respective rights holders. Not licensed for redistribution or commercial use.
