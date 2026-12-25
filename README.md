<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI: Both Sides" width="100%" />

# ATRI: Both Sides

On this side, your desktop, where she keeps you company.<br/>
On the other, seven little planets, where she lives.<br/>
She is the same on both.

**English** · [Chinese (Simplified)](README.zh-CN.md)

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-or_cloud_API-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

## This side: the desktop

- **Talk**: type, or simply speak. She answers in her own voice, with expressions and gestures.
- **Phone**: call her when you are out, and show her a photo of where you are.
- **Help**: the web, the weather, a look at your screen or camera, opening programs, a small game when there is time.
- **Memory**: what weighs on you and what you lived through together stays with her. Sometimes she speaks first.

## The other side: Home

No planet can see another; a whale bus carries you across the stars between them. The clocks there keep your time, and after dark there are fireworks over Tokyo.

Six residents live in Tokyo and Kyoto, each with a home and a past, and to them this world is real. They do not know you yet. You get to know each other slowly, as people do. ATRI knows the truth, and never says it.

On the days the program is closed, nothing happens there.

## Quick start

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat                                   # venv, dependencies, voice data (about 1 GB), config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # or set cloud_api_key in config.yaml
./gui.bat
```

[What it needs, step by step](docs/SETUP.md) · [Privacy](docs/SETUP.md#privacy) · [Architecture](docs/ARCHITECTURE.md)

## License

The code is open under [MIT](LICENSE). Characters, art, models, voices, music and the font are not part of it; whose they are is in [ASSETS](ASSETS.md).

An unofficial, experimental fan work, not affiliated with the makers of *ATRI -My Dear Moments-*.
