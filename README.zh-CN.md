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
| 拖动 · 滚轮 · 双击 | 移动 · 缩放 · 摸她 |
| 很久不理她 | 她会在旁边自己玩跑酷；右键 → 陪伴 → 和她比跑酷 |
| 右键 | 换装、陪伴、剪贴板助手、记忆、模式、退出 |

她会一句一句说话，配 31 种表情、42 种动作；能上网查资料，有心情和好感度，长期记忆存在 `data/memory.md`。屏幕文字在本机读取，只有你要求或她过来搭话时才发给模型，密码和付款类窗口不读。

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI 及相关角色素材归各自权利人所有，不授权再分发或商业使用。
