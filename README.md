<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI Chatbot" width="100%" />

# ATRI Chatbot

**A Live2D desktop pet with a voice. She chats, calls, looks things up, reads your screen and remembers you.**

**English** · [Chinese (Simplified)](README.zh-CN.md)

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-local_LLM-111111?style=flat-square&logo=ollama&logoColor=white)
![Cloud](https://img.shields.io/badge/or-OpenAI--compatible_API-4D6BFE?style=flat-square)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Genie-TTS](https://img.shields.io/badge/Genie--TTS-offline_voice-7B61FF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

<img src="docs/assets/screenshot.webp" alt="ATRI on the desktop with a speech bubble, the input bar and the voice button at her feet" width="100%" />

<img src="docs/assets/how-it-works.webp" alt="Pipeline: you type, talk or call → the LLM (local Ollama or a cloud API) decides on tools such as web search, reading the screen or opening a site → Genie-TTS speaks sentence by sentence → Live2D expressions, actions and lip sync → memory" width="100%" />

## Quick start

**Needs:** Windows 10/11 · Python 3.9 · a Genie-TTS (GPT-SoVITS) voice model + a short reference `.wav` · either a recent [Ollama](https://ollama.com/) or an API key for an OpenAI-compatible service (DeepSeek by default)

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                    # venv + dependencies + config.yaml

ollama create ATRI -f ollama/ATRI.Modelfile    # downloads the base model (~5.5 GB)
ollama create ATRI-lite -f ollama/ATRI-lite.Modelfile   # optional: low-performance mode (~2.7 GB)
# or skip Ollama and use the cloud mode: set cloud_api_key in config.yaml,
# or point cloud_api_key_file at a text file holding the key

# optional: voice input and calls (SenseVoice, ~160 MB, runs on the CPU)
curl -L -o sv.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2
mkdir models/asr; tar -xjf sv.tar.bz2 -C models/asr; del sv.tar.bz2

./gui.bat                                      # launch
```

Before launching: put the converted voice model in `onnx_model/`, the reference clip in `ref/`, and point `config.yaml` at them.

## Using it

The menus are in Chinese; the English names below follow their order.

| Do | What happens |
| --- | --- |
| **Click** her | a text box at her feet (Enter sends, Esc hides), with a microphone button beside it |
| **Click the microphone** · `Ctrl+Alt+V` | talk to her: it shows a waveform while listening and sends when you pause |
| **Right-click → Call** | a phone call: the mic stays open, every sentence is sent when you pause, and talking cuts her off. A green phone sits under her; click it to hang up. Headphones work best |
| **Drag** · **scroll** | move · resize (shaking her makes her dizzy) |
| **Double-click** head · cheek · hand · legs · feet | pat · poke · hold hands · … · tickle; some places she would rather you didn't touch |
| **Rub** her head | head pat |
| `Ctrl+Alt+S` or "take a look at this" | she reads the window you are using and comments on it, explains the code or the error, or sums it up |
| "open Bilibili" · "open zhihu.com" | she opens any website; programs only from the `apps` list in `config.yaml` |
| `Ctrl+Alt+T` · `Ctrl+Alt+E` | translate · explain what is on the clipboard (more under right-click → Clipboard) |
| **Right-click** her or the tray icon | input box · call · outfits (+ preview) · companion (affection & mood, anniversaries, proactive chat, watch what I'm doing, hush) · clipboard · memory · mode (high / low performance / cloud) · quit |

**What she can do on her own**

- **Speaks while she acts:** replies are voiced sentence by sentence, with 31 expressions and 42 actions; her tone follows her mood.
- **Uses tools:** web search, reading pages, weather, reading your screen and opening websites. She plans which tools to call before answering, and lists sources in the chat history.
- **Remembers you:** long-term memory in `data/memory.md`. Quitting folds the conversation into it and clears the chat. She knows how long it has been since you last talked.
- **Has feelings:** an affection level and a mood that your words, touches and absences change. She celebrates anniversaries.
- **Keeps you company:** she talks on her own when you go quiet. With "watch what I'm doing" on, she notices which app you are in, sometimes peeks at what is in it to chat about it, and tells you to go to bed when it is late.

**Privacy and safety:** screen text is read locally (Windows UI Automation, or a screenshot read by the OCR built into Windows) and sent to the model only when you ask or when she comes over to chat. Password and payment windows are skipped (`screen_skip`). Opening sites and reading the screen run only when your own message asks for it, so text on a page cannot make her open things. Only `http`/`https` addresses are opened. In cloud mode the chat, her memory and any screen text go to the provider.

Her personality lives in [`persona.md`](persona.md). [`preview.bat`](preview.bat) shows every expression and action with CPU-only rendering.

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
| `chat_model` · `chat_url` | Ollama model name (must match `ollama create`) and endpoint |
| `num_ctx` · `keep_alive` | Context size and how long the model stays loaded |
| `modes` · `mode` | High / low performance / cloud: model, persona and context per mode. The cloud mode (`api: openai`, DeepSeek by default) uses no GPU memory |
| `cloud_api_key` · `cloud_api_key_file` | Key for the cloud mode, or a text file whose first line is the key (also read from `ATRI_API_KEY`) |
| `persona_file` · `history_file` | Persona text and saved chat history |
| `memory_file` · `memory_every` | Long-term memory and how often it is updated |
| `idle_chat_enabled` · `idle_min_minutes` · `idle_max_minutes` | When she talks on her own |
| `tts_enabled` · `tts_check` · `speech_speed` | Voice on/off (CPU), checking each take by ear, overall pace |
| `tone_strength` · `emotion_refs` · `same_timbre` · `timbre_blend` | How her tone follows her mood, a reference clip per mood, and how close the moods stay to her main voice |
| `tools_enabled` · `home_city` | Tools on/off, and the city used for weather when you don't name one |
| `apps` · `screen_skip` | Programs she may open (websites need no list), and windows she never reads |
| `anniversaries` · `watch_windows` · `hotkeys` | Days she celebrates, "watch what I'm doing", global shortcuts |
| `asr_model_dir` · `asr_threshold` · `asr_language` | Voice input / call model folder, loudness threshold, language |
| `live2d_model` | Path under `assets/live2d/` |
| `character_name` · `onnx_model_dir` | Genie-TTS speaker and model folder |
| `ref_audio_path` · `ref_prompt_text` | Reference clip and its exact transcript |

Full template: [`config.example.yaml`](config.example.yaml)
</details>

## Project layout

```text
gui.py                  the pet window and controller: touches, menus, chat flow, audio queue
widgets.py              speech bubble, input bar, floating text, voice button, history, hotkeys
brain.py                LLM client (Ollama or OpenAI-compatible), tool loop, history, memory, tags
tools.py                tools: web search, page reading, weather, the screen, opening sites
screen.py               reading a window (UI Automation, OCR fallback) and opening sites and apps
voice.py                Genie-TTS worker
ears.py                 voice input: microphone + SenseVoice (sherpa-onnx)
call.py                 call mode: open microphone, telling your voice from her echo
companion.py            affection & mood, anniversaries, which app is in front
motions.py              expressions, actions and idle moves
outfits.py              the four outfits
persona.md              character persona
ollama/ATRI.Modelfile   base model and sampling settings
assets/                 Live2D model and icon
docs/src/               sources of the README images
config.example.yaml     settings template
setup.bat · gui.bat     install / launch    ·    preview.bat  CPU-only preview
```

## Notice

Experimental, Windows-only fan project; model weights and voice clips are not included. ATRI and related character assets belong to their respective rights holders. Not licensed for redistribution or commercial use.
