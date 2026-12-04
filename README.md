<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI Chatbot" width="100%" />

# ATRI Chatbot

**A Live2D desktop pet with a voice, running entirely on your PC.**

**English** · [简体中文](README.zh-CN.md)

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-local_LLM-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Genie-TTS](https://img.shields.io/badge/Genie--TTS-offline_voice-7B61FF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

<img src="docs/assets/screenshot.webp" alt="ATRI as a transparent desktop pet with the chat panel open" width="100%" />

<img src="docs/assets/how-it-works.webp" alt="Pipeline: you → Ollama (streamed reply with expression tags) → Genie-TTS sentence by sentence → Live2D expressions, actions and lip sync → long-term memory" width="100%" />

## Quick start

**Needs:** Windows 10/11 · Python 3.9 · a recent [Ollama](https://ollama.com/) · a Genie-TTS (GPT-SoVITS) voice model + a short reference `.wav`

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                    # venv + dependencies + config.yaml

ollama create ATRI -f ollama/ATRI.Modelfile    # downloads the base model (~5.5 GB)
ollama create ATRI-lite -f ollama/ATRI-lite.Modelfile   # optional: low-performance mode (~2.7 GB)
# or skip Ollama and use the cloud mode: put a DeepSeek (or other OpenAI-compatible) key in
# config.yaml as cloud_api_key, or point cloud_api_key_file at a text file holding it

# optional: voice input (SenseVoice, ~160 MB, runs on the CPU)
curl -L -o sv.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2
mkdir models/asr; tar -xjf sv.tar.bz2 -C models/asr; del sv.tar.bz2

./gui.bat                                      # launch
```

Before launching: put the converted voice model in `onnx_model/`, the reference clip in `ref/`, and point `config.yaml` at them.

## Using it

| Do | What happens |
| --- | --- |
| **Click** her | a translucent text box at her feet (Enter sends, Esc hides), with a little 🎙 island beside it |
| **Click the island** · `Ctrl+Alt+V` | talk to her — it stretches into a waveform while listening and sends when you pause |
| **Drag** · **scroll** | move · resize |
| **Double-click** head · cheek · hand · legs · feet | pat · poke · hold hands · … · tickle — some places she'd rather you didn't touch |
| **Rub** her head | head pat |
| `Ctrl+Alt+T` · `Ctrl+Alt+E` | translate · explain what's on the clipboard (more in 右键 → 剪贴板助手) |
| `Ctrl+Alt+S` | 看屏幕: she reads the window you are using (its text via UI Automation, or a screenshot read by Windows OCR) and comments, explains the code or the error, or sums it up. Also by asking "帮我看看这个". Password and payment windows are skipped (`screen_skip`); only text is sent to the model, and only when you ask |
| "打开B站" · "在B站搜…" · "打开知乎" | she opens any website (http/https only), and programs from the `apps` list in config.yaml |
| **Right-click** her or the tray icon | input box (with the voice island) · 打电话 (call mode: the mic stays open, talk back and forth, and talking cuts her off; a green phone under her, click it to hang up; headphones work best) · 换装 (+ preview) · 陪伴 (affection & mood, anniversaries, proactive chat, 让她看我在干嘛 (when she comes over to chat she also reads the window you are in), hush her) · 剪贴板助手 · 记忆 (history, long-term memory) · 模式 (high / low performance / cloud) · quit (the chat is folded into long-term memory, then cleared) |

Replies are spoken sentence by sentence while she acts them out with 31 expressions and 42 actions. She talks on her own when you go quiet, remembers you in `data/memory.md`, and has 4 outfits — 水手服, 上学水手服, 睡衣, 泳装 (ask her, or right-click → 换装). She can also **look things up online** — web search, reading pages, weather — and lists the sources in the chat history. She has an **affection level and a mood** that your words, touches and absences change, and they colour how she talks (陪伴 → 好感度与心情). She **remembers anniversaries** and celebrates them (陪伴 → 纪念日). With **让她看我在干嘛** on, she reads the title of the window in front (nothing leaves your PC) and chimes in now and then — or tells you to go to bed. Her personality lives in [`persona.md`](persona.md). [`preview.bat`](preview.bat) shows everything with CPU-only rendering.

<details>
<summary>Convert GPT-SoVITS weights to ONNX</summary>

```powershell
venv\Scripts\python -c "import genie_tts as genie; genie.convert_to_onnx('GPT_weights_v2/your_model.ckpt', 'SoVITS_weights_v2/your_model.pth', 'onnx_model/your-character')"
```
</details>

<details>
<summary>Configuration keys</summary>

| Key | Purpose |
| --- | --- |
| `chat_model` | Ollama model name — must match `ollama create` |
| `chat_url` | Ollama chat endpoint |
| `num_ctx` · `keep_alive` | Context size and how long the model stays loaded |
| `modes` · `mode` | High / low performance / cloud: model, persona and context per mode. The cloud mode (`api: openai`, DeepSeek by default) uses no GPU memory; it sends the chat, her memory and (if enabled) window titles to the provider |
| `cloud_api_key` · `cloud_api_key_file` | Key for the cloud mode, or a text file whose first line is the key (also read from `ATRI_API_KEY`) |
| `persona_file` · `history_file` | Persona text and saved chat history |
| `memory_file` · `memory_every` | Long-term memory and how often it is updated |
| `idle_chat_enabled` · `idle_min_minutes` · `idle_max_minutes` | When she talks on her own |
| `tts_enabled` | Turn the voice off (it runs on the CPU) |
| `tone_strength` · `emotion_refs` | How much her tone follows her mood; optional reference clip per mood |
| `tools_enabled` · `home_city` | Web search / weather, and the city used when you don't name one |
| `anniversaries` · `watch_windows` · `hotkeys` | Days she celebrates, window-title awareness, global shortcuts |
| `asr_model_dir` · `asr_threshold` | Voice-input model folder and how loud speech must be |
| `live2d_model` | Path under `assets/live2d/` |
| `character_name` · `onnx_model_dir` | Genie-TTS speaker and model folder |
| `ref_audio_path` · `ref_prompt_text` | Reference clip and its exact transcript |

Full template: [`config.example.yaml`](config.example.yaml)
</details>

## Project layout

```text
gui.py                  the pet window and controller: touches, menus, chat flow, audio queue
widgets.py              speech bubble, input bar, floating text, voice button, history, hotkeys
brain.py                Ollama chat client, tool calls, history, long-term memory, tag parsing
tools.py                web search, page reading, weather, looking at the screen, opening allowed apps
screen.py               reading a window (UI Automation, OCR fallback) and opening apps
voice.py                Genie-TTS worker
ears.py                 voice input: microphone + SenseVoice (sherpa-onnx)
companion.py            affection & mood, anniversaries, what's on screen
motions.py              expressions, actions and idle moves
outfits.py              the four outfits
persona.md              character persona
ollama/ATRI.Modelfile   base model and sampling settings
assets/                 Live2D model and icon
config.example.yaml     settings template
setup.bat · gui.bat     install / launch    ·    preview.bat  CPU-only preview
```

## Notice

Experimental, Windows-only fan project; model weights and voice clips are not included. ATRI and related character assets belong to their respective rights holders — not licensed for redistribution or commercial use.
