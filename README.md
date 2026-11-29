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
git clone https://github.com/Edenmzpy/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                    # venv + dependencies + config.yaml

ollama create ATRI -f ollama/ATRI.Modelfile    # downloads the base model (~5.5 GB)

./gui.bat                                      # launch
```

Before launching: put the converted voice model in `onnx_model/`, the reference clip in `ref/`, and point `config.yaml` at them.

## Using it

- ATRI sits on your desktop in a transparent window. **Drag** her anywhere; **scroll** to resize.
- **Click** her to open the chat panel (text box, history, quick commands). **Double-click** to pat her head.
- **Right-click** her or the tray icon for more: outfits, hide, mute her, toggle idle chat, view or forget long-term memory, clear chat history, quit.
- Replies stream into a speech bubble and are spoken sentence by sentence.
- She has 31 expressions and 42 actions (nod, hop, leg swings, stomping, tiptoe, YES/NO pillow, bird, yawn…) that the model picks per sentence with `[tags]`, plus idle moves of her own ([`motions.py`](motions.py)).
- **Your mouse is your hand**: rub over her head to pat it; double-click her cheek, hand or feet to poke, hold hands or tickle; her legs dangle while you carry her.
- **13 outfits** ([`outfits.py`](outfits.py)): the sailor dress in 9 colourways, pajamas (2), swimsuit. Switch from the panel's 换装 button or the right-click menu, or just ask her; pajamas switch on automatically at 23:00.
- [`preview.bat`](preview.bat) previews every expression, action and outfit with CPU-only rendering, no model and no voice.
- If you stay quiet, she starts a conversation on her own now and then (`idle_*` settings).
- Edit her personality in [`persona.md`](persona.md) — no need to re-run `ollama create`. Chat history is kept in `data/`, and every few messages she folds what she learned about you into `data/memory.md` (long-term memory you can read and edit).

<img src="docs/assets/outfits.webp" alt="All 13 outfits" width="100%" />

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
| `persona_file` · `history_file` | Persona text and saved chat history |
| `idle_chat_enabled` · `idle_min_minutes` · `idle_max_minutes` | When she talks on her own |
| `tts_enabled` | Turn the voice off to save VRAM |
| `live2d_model` | Path under `assets/live2d/` |
| `character_name` · `onnx_model_dir` | Genie-TTS speaker and model folder |
| `ref_audio_path` · `ref_prompt_text` | Reference clip and its exact transcript |

Full template: [`config.example.yaml`](config.example.yaml)
</details>

## Project layout

```text
gui.py                  desktop pet window, chat panel, speech bubble, audio queue
brain.py                Ollama chat client, history, emotion tags, sentence splitting
voice.py                Genie-TTS worker
persona.md              character persona
ollama/ATRI.Modelfile   base model and sampling settings
assets/                 Live2D model, backgrounds, icons
config.example.yaml     settings template
setup.bat · gui.bat     install / launch
```

## Notice

Experimental, Windows-only fan project; model weights and voice clips are not included. ATRI and related character assets belong to their respective rights holders — not licensed for redistribution or commercial use.
