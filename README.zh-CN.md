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

## 她能做什么

- **聊天**：打字或语音，她用自己的声音回答，带表情和动作
- **手机通话**：在外面也能给她打电话、发照片
- **工具**：上网、查天气、看屏幕和摄像头、打开程序、陪你玩小游戏
- **陪伴**：主动找你说话，记着你的心事和一起经历的事，有心情和好感度
- **Home**：她住在七颗小星球上，你可以走进去陪她逛街、坐车、串门

## 快速开始

需要 Windows、Python 3.9、一个 Genie-TTS（GPT-SoVITS）声音模型，以及 [Ollama](https://ollama.com/) 或 OpenAI 兼容的 API key。

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                   # 创建 venv、装依赖、生成 config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # 或者在 config.yaml 填 cloud_api_key
./gui.bat
```

1. 声音模型放进 `onnx_model/`，参考音频放进 `ref/`，在 `config.yaml` 填好路径。
2. 语音输入（可选）：把 [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) 解压到 `models/asr/`。
3. Home（可选）：装好 Node.js 18+ 和 Java 17+，运行一次 `setup_home.bat`。
4. Home 居民的声音（可选）：从 [GPT-SoVITS](https://huggingface.co/lj1995/GPT-SoVITS) 下载 `s1v3.ckpt` 和 `v2Pro/s2Gv2ProPlus.pth`，运行一次 `venv\Scripts\python app\resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth`。想省事可以只把 [Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2) 解压到 `models/voices/`，声音会平淡一些；都没有就只显示气泡。

[所有配置项](config.example.yaml) · [代码结构和流程图](docs/ARCHITECTURE.zh-CN.md)

## 隐私

她看到的画面只随那一次请求发给模型，不保存；设 `vision: false` 就完全不发图。密码和付款窗口不看。

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI、星球上的邻居及相关角色素材归各自权利人所有，不授权再分发或商业使用。星球里的手写字体是[小赖字体](https://github.com/lxgw/kose-font)（SIL OFL 1.1）。
