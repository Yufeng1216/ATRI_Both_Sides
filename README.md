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
| Right-click → 设置 → 手机通话 → 开启 | call her from your phone: open the address shown, enter the 6-digit code. The phone is only mic and speaker; she still thinks and speaks on your PC. The 📷 button sends her a photo to look at (taken or picked; metadata dropped, not saved). Switching apps puts the call on hold for 90 s. Reached from anywhere through a Cloudflare Tunnel (`phone_tunnel_credentials` or `phone_tunnel_token_file`) |
| `Ctrl+Alt+S` or "take a look" | she looks at the window you are using (its text and a screenshot) and helps with it |
| "open Bilibili" | she opens websites, and programs listed under `apps` |
| "can you see me?" | she sees one camera frame (needs `opencv-python`) |
| "let's play a game" | the pixel runner opens beside her: she plays, or you do (Space jumps, Down ducks) |
| Drag · scroll · double-click | move · resize · touch her |
| Leave her alone a while | she plays a little pixel runner; click the button to take over |
| Start her up | optional: she quizzes you first (`start_question`), typed or spoken; three wrong answers and she leaves. No model is used until you pass |
| Right-click | outfits, companion settings, clipboard tools, memory, and 设置 (settings: mode, microphone, phone calls) |

She speaks sentence by sentence with 31 expressions and 42 actions, searches the web, has a mood and an affection level, keeps long-term memory in `data/memory.md`, and writes a diary in `data/diary/` when you quit. Under 陪伴 (companion) you can let her talk first, bring up things she noted to ask you later (`data/intentions.json`; see or delete them under 记忆 → 她的心事), browse the web on her own and share what she found, peek at your windows, glance through the camera now and then, or play when bored; each is its own module in `app/features/`. She can see: 看屏幕, peeking and the camera hand her the window's screenshot or the camera frame itself (the local Qwen3.5 models and DeepSeek's `deepseek-flash` both take images; `app/vision.py`). A picture is taken only when you ask or when she comes over to chat, goes with that one request and is never saved; the chat history keeps only the words. In 云端 (cloud) mode it is sent to the cloud model's server; set `vision: false` to send text only. Password and payment windows are skipped. With `computer_control: true` (off by default: a small model misclicks easily) she can also work your computer when you ask (`app/hands.py`, `app/desktop.py`): open any program from the Start menu, and do things in it ("play 晴天 in NetEase Music") by looking at a screenshot with the clickable things numbered, then clicking, typing or pressing keys one step at a time. Sending, deleting, paying, submitting or closing waits for your yes in a dialog (not done at all on a phone call); she stops when you speak again. Otherwise she only opens the programs listed under `apps:` in config.yaml, and web pages. The menus are in Chinese.

## How the code fits together

```mermaid
flowchart TD
    subgraph In["You"]
        P["iPhone page<br/>phone_web/"]
        M["microphone<br/>ears.py"]
        T["text box<br/>widgets.py"]
    end
    P -- "Cloudflare Tunnel<br/>tunnel.py" --> PS["phone.py<br/>pairing, audio"]
    PS --> PC["phone_call.py<br/>hold, resume, prompts,<br/>photos: phone_photo.py"]
    PC --> C["call.py<br/>listening: VAD + ASR"]
    M -- "voice chat" --> C
    C --> VC["voice_chat.py<br/>the call on the pet"]
    M -- "one sentence" --> G
    T --> G
    VC --> G(("gui.py<br/>AtriPet"))
    F["features/<br/>talks first, peeks, camera,<br/>browses, plays"] -- "Floor: may she speak?" --> G
    G --- MN["menus.py"]
    MN -- "记忆 → 她的心事" --> TV["thoughts_view.py<br/>see / delete her thoughts"]
    TV --- I["intentions.py<br/>data/intentions.json"]
    F -- "notes and brings up" --- I
    G --> B["brain.py<br/>LLM, memory, tools.py<br/>tools judged by your own words"]
    F -- "peeking, camera<br/>(no peeking on phone calls)" --> SC["screen.py, camera.py<br/>window text, camera"]
    SC -- "screenshot, frame" --> VI["vision.py<br/>shrink, encode"]
    PC -- "phone photo" --> VI
    VI -- "pictures, this request only" --> B
    B -- "use_computer<br/>(only when you ask)" --> HA["hands.py<br/>look, act, look again;<br/>risky steps ask you"]
    HA --> DT["desktop.py<br/>programs, numbered screenshot,<br/>mouse and keys"]
    B -- "your words saved at once,<br/>her reply when done; no pictures" --> H["data/history.json"]
    B -- "sentence by sentence" --> V["voice.py<br/>Genie-TTS"]
    B -- "expression and action tags" --> L["Live2D<br/>motions.py, reactions.py"]
    L -- "changing clothes" --> SM["smoke.py<br/>cartoon puff, changes while hidden"]
    G -- "start-up" --> AP["appear.py<br/>waits off screen until loaded<br/>and smooth, then steps in"]
    V --> PB["playback.py"]
    PB --> S["speakers"]
    PB -- "on a phone call" --> PH["the phone<br/>via phone.py"]
```

`gui.py` only wires the parts together; each part above is its own module in `app/`. Every call turn's timing is logged to `data/latency_log.txt`.

## Notice

Experimental, Windows-only fan project; model weights and voice clips are not included. ATRI and related character assets belong to their respective rights holders. Not licensed for redistribution or commercial use.
