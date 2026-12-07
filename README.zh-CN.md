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

<img src="docs/assets/overview.webp" alt="通话中的亚托莉，旁边是工作流程" width="100%" />

## 快速开始

需要 Windows、Python 3.9、一个 Genie-TTS（GPT-SoVITS）声音模型和一段参考 `.wav`，以及 [Ollama](https://ollama.com/) 或一个 OpenAI 兼容接口的 API key（默认 DeepSeek）。

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                   # 创建 venv、装依赖、生成 config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # 或者在 config.yaml 填 cloud_api_key
./gui.bat
```

把声音模型放进 `onnx_model/`、参考音频放进 `ref/`，再在 `config.yaml` 里填好路径。要语音输入和语音聊天，把 [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) 解压到 `models/asr/`。所有配置项的说明都在 [`config.example.yaml`](config.example.yaml)。

## 怎么玩

| 操作 | 效果 |
| --- | --- |
| 单击她 | 脚下弹出输入框，旁边是麦克风（`Ctrl+Alt+V`） |
| 右键 → 语音聊天 | 麦克风一直开着来回说，你一开口她就停 |
| `Ctrl+Alt+S` 或说“帮我看看” | 她读你正在用的窗口并帮你看 |
| “打开B站” | 网站都能开，程序只能开 `apps` 里列的 |
| “你看得见我吗” | 用摄像头看一眼，在本机变成一句文字再告诉她（需要 `opencv-python`） |
| “我们玩个游戏吧” | 她旁边打开像素跑酷：她玩给你看，或者你来玩（空格跳，下键蹲） |
| 拖动 · 滚轮 · 双击 | 移动 · 缩放 · 摸她 |
| 很久不理她 | 她会在旁边自己玩跑酷；点“我也要玩！”可以接手 |
| 打开她 | 可选：她先考考你（`start_question`），打字或语音都行；答错三次她就走掉，答对之前不连接任何模型 |
| 右键 → 设置 → 手机通话 → 开启 | 用手机给她打电话：打开显示的地址、输入配对码。手机只负责听和说，她还是在电脑上想、在电脑上说话；切到别的 App 时电话保持 90 秒。可以走 Cloudflare 隧道在外面用，也可以只在家里 Wi-Fi 用 |
| 右键 | 让她安静、换装、陪伴、剪贴板助手、记忆，以及“设置”（模式、麦克风、手机通话） |

她会一句一句说话，配 31 种表情、42 种动作；能上网查资料，有心情和好感度，长期记忆存在 `data/memory.md`，退出时会在 `data/diary/` 写日记。右键“陪伴”里可以分别打开：主动找你聊天、记着心事到时候主动提起（存在 `data/intentions.json`）、自己上网逛逛再来分享、偷偷窥屏、偶尔用摄像头看你、无聊时自己玩小游戏，每个都是 `app/features/` 里独立的模块。屏幕文字和摄像头画面都在本机处理，只把文字发给模型，而且只在你要求或她过来搭话时才发；画面不保存，密码和付款类窗口不读。

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI 及相关角色素材归各自权利人所有，不授权再分发或商业使用。
