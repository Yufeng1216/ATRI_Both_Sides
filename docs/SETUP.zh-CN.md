# 安装说明

[English](SETUP.md) · [返回 README](../README.zh-CN.md)

只支持 Windows。先装这些软件，用不到的可以不装：

| 软件 | 用来做什么 | 安装命令 |
|---|---|---|
| [Git](https://git-scm.com/) | 下载项目 | `winget install Git.Git` |
| [Python 3.9](https://www.python.org/downloads/release/python-3913/) | 必装 | `winget install Python.Python.3.9` |
| [Ollama](https://ollama.com/) | 本地模型；用云端 API key 就不用装 | `winget install Ollama.Ollama` |
| [Node.js 18+](https://nodejs.org/) | Home | `winget install OpenJS.NodeJS.LTS` |
| [Java 17+](https://adoptium.net/) | Home | `winget install EclipseAdoptium.Temurin.17.JRE` |
| [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) | 手机通话 | `winget install Cloudflare.cloudflared` |

另外要自己准备一个 Genie-TTS（GPT-SoVITS）声音模型；不装 Ollama 的话，还要一个 OpenAI 兼容的 API key。

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat                                   # 创建 venv、装依赖、下载语音数据（约 1 GB）、生成 config.yaml
ollama create ATRI -f ollama/ATRI.Modelfile   # 或者在 config.yaml 填 cloud_api_key
./gui.bat
```

1. 声音模型放进 `onnx_model/`，参考音频放进 `ref/`，在 `config.yaml` 填好路径。
2. 语音输入（可选）：把 [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) 解压到 `models/asr/`。
3. Home（可选）：装好 Node.js 和 Java，运行一次 `setup_home.bat`。居民要自己拿主意，还需要登录好的 `agy`（Google Helium），或者 DeepSeek 的 API key；没有的话只按日程过日子。
4. Home 居民的声音（可选）：从 [GPT-SoVITS](https://huggingface.co/lj1995/GPT-SoVITS) 下载 `s1v3.ckpt` 和 `v2Pro/s2Gv2ProPlus.pth`，运行一次 `venv\Scripts\python app\resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth`。想省事可以只把 [Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2) 解压到 `models/voices/`，声音会平淡一些；都没有就只显示气泡。
5. 手机通话（可选）：需要 [Cloudflare](https://www.cloudflare.com/) 账号、一个接入 Cloudflare 的域名，并装好 cloudflared。建隧道的步骤写在 `config.example.yaml` 的 `phone_` 几项上面；没有的话，其他功能照常用。

[所有配置项](../config.example.yaml)

## 隐私

她看到的画面只随那一次请求发给模型，不保存；设 `vision: false`，她就完全不看图。居民只看得到里世界，看不到你的电脑。密码和付款窗口不看。
