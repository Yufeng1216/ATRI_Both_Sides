# Setup

[中文](SETUP.zh-CN.md) · [Back to README](../README.md)

Windows only; the menus are in Chinese. After the first three steps she chats with you in writing, the fourth gives her a voice, the rest is optional.

## 1. Install the programs

Leave out what you will not use. Open a new terminal afterwards.

| Program | For | Command |
|---|---|---|
| [Git](https://git-scm.com/) | getting the project | `winget install Git.Git` |
| [Python 3.9](https://www.python.org/downloads/release/python-3913/) | everything | `winget install Python.Python.3.9` |
| [Ollama](https://ollama.com/) | local models; not needed with an API key | `winget install Ollama.Ollama` |
| [Node.js 22+](https://nodejs.org/) | Home | `winget install OpenJS.NodeJS.LTS` |
| [Java 17+](https://adoptium.net/) | Home | `winget install EclipseAdoptium.Temurin.17.JRE` |
| [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) | phone calls | `winget install Cloudflare.cloudflared` |

## 2. Get the project and its packages

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat
```

`setup.bat` makes `venv`, installs the packages (about 1 GB), fetches the voice data (about 1 GB) and writes a `config.yaml` of your own. If it is interrupted, run it again and it goes on.

To have a look at her first, run `./preview.bat`: it needs neither model nor voice.

## 3. Give her a mind

Choose one of three; the right-click menu changes it at any time (设置 → 模式).

- **Local**: `ollama create ATRI -f ollama/ATRI.Modelfile` downloads about 6 GB, for a card with 8 GB. For a smaller card, `ollama create ATRI-lite -f ollama/ATRI-lite.Modelfile`, about 3 GB, and `mode: low` in `config.yaml`.
- **API key**: `cloud_api_key` and `mode: cloud` in `config.yaml`. DeepSeek is the default; for another OpenAI-compatible service change `chat_url` and `chat_model` of `cloud` under `modes`.
- **Subscription**: with the command line of Claude Code, Codex or Antigravity installed and signed in, `mode: opus`, `astra` or `helium`.

Then run `./gui.bat`. Click her or right-click her to find everything she does.

## 4. Give her a voice

Without a voice model she only writes. None comes with the project: bring a GPT-SoVITS model (v2 or v2ProPlus) and convert it once:

```powershell
venv\Scripts\python -m pip install torch==2.0.0
venv\Scripts\python app\convert_voice.py GPT.ckpt SoVITS.pth onnx_model/my-voice
```

Put a reference clip of 3 to 10 seconds into `ref/`, fill in these four in `config.yaml`, and start her again:

| Setting | What |
|---|---|
| `character_name` | any name |
| `onnx_model_dir` | the folder you just converted into |
| `ref_audio_path` | the path of the clip |
| `ref_prompt_text` | what is said in the clip, word for word |

## 5. Optional

- **Speaking to her**: unpack [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) into `models/asr/`.
- **Home**: with Node.js and Java installed, run `./setup_home.bat` once. It fetches the official Minecraft server and asks you to agree to the Minecraft EULA. Then right-click her → 进入 Home.
- **Residents with minds of their own**: `agy` signed in (Google Helium) or a DeepSeek API key. Without either they keep to their daily schedule and cannot talk.
- **Voices for the residents**: download `s1v3.ckpt` and `v2Pro/s2Gv2ProPlus.pth` from [GPT-SoVITS](https://huggingface.co/lj1995/GPT-SoVITS) and run `venv\Scripts\python app\resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth` once (this needs `torch` too). Simpler and plainer: unpack [Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2) into `models/voices/`. Without either there are only bubbles.
- **A 3D model of your own**: right-click ATRI → 样子 to see her in 3D, by default as a hand-made doll. To put in your own model, look [here](../home/page/her/说明.md).
- **Chiffon and Eku**: bought models, not part of the project: [シフォン -Chiffon-](https://booth.pm/ja/items/5354471) and [エク - Eku](https://booth.pm/ja/items/7328764). `home/pack_chiffon.js` turns a wardrobe prepared from them into residents; preparing that wardrobe is not part of the project yet, so a bought pack does not work as it is. Mind their makers' terms.
- **Phone calls**: a [Cloudflare](https://www.cloudflare.com/) account, a domain on Cloudflare, and cloudflared. How to make the tunnel is written above the `phone_` settings in `config.yaml`.

Everything else one can change is in `config.yaml`, each with a note beside it; here is the [example](../config.example.yaml).

## When something is wrong

Look into `data/gui.log` first: all she prints after starting is there.

| What happens | What to do |
|---|---|
| `setup.bat` says Python is another version | It has to be 3.9, first in PATH |
| pip reports a conflict of versions | Do not run a plain `pip install -r`; use `setup.bat`, or add `--no-deps` |
| Nothing appears | See `data/gui.log`; if it may be the graphics driver, try whether `preview.bat` shows her |
| She is there but does not answer | Local: Ollama has to be running and `ollama list` to show ATRI. API key: `mode` has to be `cloud` |
| Only text, no voice | Check the four settings of step 4; if `GenieData` is missing, run `setup.bat` again |
| 进入 Home does not work | She says what is missing: Node.js, Java, or `setup_home.bat` |

## Privacy

What you say and what she remembers stays in `data/` on this computer, and the API key only in `config.yaml` or a file you name; none of it goes into git. With a local model the conversation never leaves the computer; with a cloud or subscription model it goes to that service.

Pictures she sees go to the model with that one request and are never saved; with `vision: false` she looks at none. The residents see only their own world, never your computer. Password and payment windows are skipped.
