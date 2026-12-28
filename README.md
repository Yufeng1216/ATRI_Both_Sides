<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI: Both Sides" width="100%" />

# ATRI: Both Sides

On this side, your desktop, where she keeps you company.<br/>
On the other, seven little planets, where she lives.

**English** · [Chinese (Simplified)](README.zh-CN.md)

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-or_cloud_API-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

## Thanks and disclaimer

This is the first thing I have ever made. It is not as polished as it should be, and I keep working on it. It stands on the work of others. Thank you:

| Where | What (license) |
|---|---|
| The world behind the screen | [three.js](https://github.com/mrdoob/three.js) (MIT) · [mineflayer](https://github.com/PrismarineJS/mineflayer), [prismarine-viewer](https://github.com/PrismarineJS/prismarine-viewer) (MIT) · [Socket.IO](https://github.com/socketio/socket.io) (MIT) |
| The desktop | [PyQt5](https://www.riverbankcomputing.com/software/pyqt/) (GPL v3) · [live2d-py](https://github.com/Arkueid/live2d-py) (MIT; the Live2D Cubism SDK in it is under Live2D's own terms) |
| Speaking and listening | [Genie-TTS](https://github.com/High-Logic/Genie-TTS), [GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS) (MIT) · [SenseVoice](https://github.com/FunAudioLLM/SenseVoice) (its own model license) · [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) |
| A mind on your own computer | [Ollama](https://github.com/ollama/ollama) (MIT) |
| Music, lettering, residents | [FreePD](https://github.com/0lhi/FreePD) (CC0) · [Xiaolai](https://github.com/lxgw/kose-font) (SIL OFL 1.1) · VRoid's sample models (CC0; AvatarSample A and B under their own terms) · Chiffon's and Eku's models by こまど / komado and sep-neko-ya ([where to get them](#models)) |
| AI that helped write the code | Claude Opus 5.6 · Codex Astra 6.3 |

**Disclaimer**: an unofficial, non-commercial fan work by one person. It is not affiliated with, authorized or endorsed by the makers of *ATRI -My Dear Moments-*. ATRI, and the characters, places and names from other works that appear here, belong to their respective owners; the license of the code does not cover them. If something here is yours and should not be, please [open an issue](https://github.com/Yufeng1216/ATRI_Both_Sides/issues) and I will change it or take it down. Provided as is, without warranty of any kind. Item by item: [ASSETS](ASSETS.md).

## This side: the desktop

ATRI stands on your desktop. Type to her or just talk; she answers in her own voice, and you can see on her face when she is happy or shy.

Ask her about the weather, to look something up or to open a program. When you are out, you can still call her, or send her a photo.

She remembers what you tell her, even if the network or the power goes out. And if you have been quiet for too long, she comes to you first.

She does not have a word for everything, though. While you are asleep she keeps quiet, and sometimes a nod is enough.

## The other side: Home

<img src="docs/assets/home.webp" alt="Leaving Radish Star on the whale bus, a walk in Bikini Bottom, a drive through Tokyo, the Shinkansen, Kyoto in the snow" width="100%" />

ATRI has a home of her own, on a little planet called Radish Star. When nothing is going on she goes back there to play the piano, water the flowers and feed the rabbits. You can walk in and find her at any time.

Take the whale bus to another planet together. Have ramen in Tokyo and wait for the fireworks after dark, go for a drive, or ride the Shinkansen to Kyoto to see the red leaves.

Tokyo's streets are always busy. Passers-by step aside for you, hurry along under umbrellas when it rains, and stop to watch the fireworks at night.

The city changes with the calendar, too. For Obon, for Christmas and for every other festival the whole of Tokyo dresses up, from the shop fronts to the flower beds, and once a month fireworks fill the sky over every ward. On any other evening, pull up a stool at one of the little bars under the expressway in Ueno, or buy a croquette in the old covered market street in Kyoto.

You will meet six residents along the way. Nobody knows anybody at first, but a few talks later that begins to change. Their glances and small gestures change with their mood, how tired they are and how well they know you. The flat in the tower by the bay has a computer that works: its screen is your own desktop. With a headset and a pad you can choose VR at the door and stand in that world yourself.

## Quick start

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat                                   # venv, dependencies, voice data (about 1 GB), config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # or an API key, see Setup
./gui.bat
```

[What it needs, step by step](docs/SETUP.md) · [Privacy](docs/SETUP.md#privacy) · [Architecture](docs/ARCHITECTURE.md)

## Models

| Who | Model | In this repository |
|---|---|---|
| ATRI | Live2D, fan-made | yes |
| Six residents | VRoid's sample models | yes |
| Chiffon | [シフォン -Chiffon-](https://booth.pm/ja/items/5354471) by こまど / komado | no, sold on BOOTH |
| Eku | [エク - Eku](https://booth.pm/ja/items/7328764) by sep-neko-ya | no, sold on BOOTH |

The two sisters may not be passed on, so they are only linked here. Without them they simply do not live there, and everything else works. [More](docs/SETUP.md#5-optional)

## License

The code is open under [MIT](LICENSE). Characters, art, models, voices, music and the font are not part of it; whose they are is in [ASSETS](ASSETS.md).

An unofficial, experimental fan work, not affiliated with the makers of *ATRI -My Dear Moments-*.
