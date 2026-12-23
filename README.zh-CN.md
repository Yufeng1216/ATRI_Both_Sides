<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI Chatbot" width="100%" />

# ATRI Chatbot

**会说话的 Live2D 桌面宠物：能聊天、语音聊天、用工具，还会记住你。**

[English](README.md) · **简体中文**

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-or_cloud_API-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

## 快速开始

需要 Windows、Python 3.9、一个 Genie-TTS（GPT-SoVITS）声音模型和一段参考 `.wav`，以及 [Ollama](https://ollama.com/) 或一个 OpenAI 兼容接口的 API key（默认 DeepSeek）。“模式”菜单里还可以改用本机已登录的订阅命令行（Claude Code、Codex、Antigravity）来回答。

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                   # 创建 venv、装依赖、生成 config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # 或者在 config.yaml 填 cloud_api_key
./gui.bat
```

把声音模型放进 `onnx_model/`、参考音频放进 `ref/`，再在 `config.yaml` 里填好路径。要语音输入和语音聊天，把 [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) 解压到 `models/asr/`。所有配置项的说明都在 [`config.example.yaml`](config.example.yaml)。

## 她能做什么

- **聊天**：单击她打字，或者开语音聊天；她一句一句用自己的声音回答，配 31 种表情、42 种动作。
- **手机通话**：在外面也能用手机给她打电话（Cloudflare 隧道），还能拍照发给她看。右键 → 设置 → 手机通话。
- **工具**：上网查资料、查天气、看你的屏幕（`Ctrl+Alt+S`）或用摄像头看你、打开网站和 `apps` 里列的程序、陪你玩像素跑酷。
- **陪伴**：主动找你聊天、记着心事到时候提起、自己上网逛逛、偷偷窥屏、无聊时自己玩（右键 → 陪伴）。
- **记忆**：长期记忆，退出时写日记，有心情和好感度。
- **Home**：很久没人理她，她就变成小图标，回自己的六颗小星球待着（真的 Minecraft 世界，完全离线）：弹琴、写信、坐大肥鱼巴士串门。你也能走进去和她说话，或者各逛各的星球；里外只共享对话和记忆，通话不会带出来（右键 → 进入 Home）。东京有十二个区，楼和街道各不相同，有电车、公寓和能坐电梯上楼的主题酒店。按键：`Shift` 跑、`E` 互动和开关门、`Q` 摸头、`F` 拥抱、`M` 地图、`N` 静音、`-` `=` 音量。先运行一次 `setup_home.bat`（需要 Node.js 18+、Java 17+）。
- **换装**：四套衣服，换的时候冒一团烟。

她看到的画面只随那一次请求发出，不保存；设 `vision: false` 就只发文字。密码和付款类窗口不看。

[代码结构 →](docs/ARCHITECTURE.zh-CN.md)

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI、星球上的邻居及相关角色素材归各自权利人所有，不授权再分发或商业使用。星球里的手写字体是[小赖字体](https://github.com/lxgw/kose-font)（SIL OFL 1.1）。
