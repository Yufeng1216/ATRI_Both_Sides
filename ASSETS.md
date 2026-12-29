# What the MIT license does not cover

The [license](LICENSE) is for the source code and its documentation. These belong to others, or have terms of their own.
[许可](LICENSE)只管代码和文档；下面这些归别人所有，或者另有条款。

| Where | What | Terms |
|---|---|---|
| `assets/live2d/` | ATRI's Live2D model, by 天上_飞: [【爆肝制作】亚托莉-我挚爱的时光 live2d模型](https://www.acfun.cn/v/ac17680334) | its page states no terms of use, so no license is given here; the character belongs to the makers of *ATRI -My Dear Moments-* |
| `assets/icons/`, `docs/assets/`, `home/page/*.png` | icons, banner | the character belongs to the makers of *ATRI -My Dear Moments-*; no license is given |
| `home/page/voice/`, `home/residents/voices/` | voices made with AI models | no license is given; more in [CREDITS](home/page/voice/CREDITS.md) |
| `home/page/folk/` | pictures of people and characters | fan art; the characters belong to their owners; no license is given |
| `home/page/residents/` | the residents, after VRoid's sample models | Shibu, Shino, Victoria and Vivi CC0; AvatarSample A and B under VRoid's own terms; more in the [notes](home/residents/说明.md) |
| not in this repository: Chiffon and Eku, their clothes and voices | [シフォン -Chiffon-](https://booth.pm/ja/items/5354471) by こまど / komado, [エク - Eku](https://booth.pm/ja/items/7328764) by sep-neko-ya, clothes by their makers on BOOTH; the voices designed from a description with Qwen3-TTS VoiceDesign (Apache 2.0), nobody's real voice | only on the computer of whoever got them; not to be passed on |
| not in this repository: ATRI's 3D model, its clothes and motions | made by the author of this project out of [シフォン -Chiffon-](https://booth.pm/ja/items/5354471) by こまど / komado, with clothes by several makers on BOOTH and motions, as Chiffon's, from Quaternius' Universal Animation Library (CC0), [100STYLE](https://zenodo.org/record/8127870) (CC BY 4.0) and the Bandai-Namco-Research-Motiondataset (CC BY-NC 4.0), fitted to her bones; made ready with `home/pack_chiffon.js --atri` into `home/page/her/atri.*` | only on the author's computer; not to be passed on. In its place stands the doll (`home/page/her/doll.*`, made by this project's own code); [how to put in another model](home/page/her/说明.md) |
| `home/page/bgm/` | music from FreePD | CC0, [sources](home/page/bgm/SOURCES.txt) |
| `home/page/font/` | Xiaolai, the handwriting | [SIL OFL 1.1](home/page/font/OFL.txt) |

Characters, places and names from other works stay their owners', also where they are drawn by code.

## The programs and models it is built on / 用到的程序和模型

| Where | What (license) |
|---|---|
| Home | [three.js](https://github.com/mrdoob/three.js), [mineflayer](https://github.com/PrismarineJS/mineflayer), [prismarine-viewer](https://github.com/PrismarineJS/prismarine-viewer), [Socket.IO](https://github.com/socketio/socket.io) (MIT) |
| Desktop | [PyQt5](https://www.riverbankcomputing.com/software/pyqt/) (GPL v3), [live2d-py](https://github.com/Arkueid/live2d-py) (MIT; the Live2D Cubism SDK in it is under Live2D's own terms) |
| Speech | [Genie-TTS](https://github.com/High-Logic/Genie-TTS), [GPT-SoVITS](https://github.com/RVC-Boss/GPT-SoVITS) (MIT), [SenseVoice](https://github.com/FunAudioLLM/SenseVoice) (its own model license), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0) |
| Local mind | [Ollama](https://github.com/ollama/ollama) (MIT) |

They keep their own licenses. PyQt5 is GPL v3: whoever passes on a packaged version with it inside has to follow the GPL.
