<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI: Both Sides" width="100%" />

# ATRI: Both Sides

**表 里**

表，是你的桌面，她在这里陪你。<br/>
里，是七颗小星球，她在那里生活。<br/>
两边是同一个她。

[English](README.md) · **简体中文**

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-or_cloud_API-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

## 表 · 桌面

- **说话**：打字，或者开口。她用自己的声音回答，带着表情和动作。
- **电话**：人在外面，也能打给她，拍张照片给她看。
- **帮忙**：上网、查天气、看屏幕和摄像头、打开程序，闲下来陪你玩个小游戏。
- **记得**：你的心事，一起经历的事，她都放在心上；有时会先开口找你。

## 里 · Home

星球之间彼此看不见，要坐大肥鱼巴士，穿过一段星空才到。那里的钟和你的一样快，天黑了，东京就放花火。

东京和京都住着六位居民，各有各的家和过往，相信这就是真实的世界。他们还不认识你，得像现实里那样，一点点熟起来。ATRI 知道真相，只是从不说破。

你关掉程序的日子，那里无事发生。

## 快速开始

需要 Windows、Python 3.9、一个 Genie-TTS（GPT-SoVITS）声音模型，以及 [Ollama](https://ollama.com/) 或 OpenAI 兼容的 API key。

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat                                   # 创建 venv、装依赖、下载语音数据（约 1 GB）、生成 config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # 或者在 config.yaml 填 cloud_api_key
./gui.bat
```

1. 声音模型放进 `onnx_model/`，参考音频放进 `ref/`，在 `config.yaml` 填好路径。
2. 语音输入（可选）：把 [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) 解压到 `models/asr/`。
3. Home（可选）：装好 Node.js 18+ 和 Java 17+，运行一次 `setup_home.bat`。居民要自己拿主意，还需要登录好的 `agy`（Google Helium），或者 DeepSeek 的 API key；没有的话只按日程过日子。
4. Home 居民的声音（可选）：从 [GPT-SoVITS](https://huggingface.co/lj1995/GPT-SoVITS) 下载 `s1v3.ckpt` 和 `v2Pro/s2Gv2ProPlus.pth`，运行一次 `venv\Scripts\python app\resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth`。想省事可以只把 [Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2) 解压到 `models/voices/`，声音会平淡一些；都没有就只显示气泡。

[所有配置项](config.example.yaml) · [代码结构和流程图](docs/ARCHITECTURE.zh-CN.md)

## 隐私

她看到的画面只随那一次请求发给模型，不保存；设 `vision: false`，她就完全不看图。居民只看得到里世界，看不到你的电脑。密码和付款窗口不看。

## 许可

代码以 [MIT](LICENSE) 许可开放。角色、立绘、模型、声音、音乐和字体不在其中，各有归属，见 [ASSETS](ASSETS.md)。

非官方的实验性同人作品，与《ATRI -My Dear Moments-》的权利方无关。
