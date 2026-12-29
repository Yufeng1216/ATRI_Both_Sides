# 安装说明

[English](SETUP.md) · [返回 README](../README.zh-CN.md)

只支持 Windows。做完前三步她就能陪你打字聊天，第四步让她开口，后面的都可选。

## 1. 装软件

用不到的可以不装。装完重新打开终端。

| 软件 | 用来做什么 | 安装命令 |
|---|---|---|
| [Git](https://git-scm.com/) | 下载项目 | `winget install Git.Git` |
| [Python 3.9](https://www.python.org/downloads/release/python-3913/) | 必装 | `winget install Python.Python.3.9` |
| [Ollama](https://ollama.com/) | 本地模型；用 API key 就不用装 | `winget install Ollama.Ollama` |
| [Node.js 22+](https://nodejs.org/) | Home | `winget install OpenJS.NodeJS.LTS` |
| [Java 17+](https://adoptium.net/) | Home | `winget install EclipseAdoptium.Temurin.17.JRE` |
| [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) | 手机通话 | `winget install Cloudflare.cloudflared` |

## 2. 下载项目，装依赖

```powershell
git clone https://github.com/Yufeng1216/ATRI_Both_Sides.git
cd ATRI_Both_Sides
./setup.bat
```

`setup.bat` 会建好 `venv`、装依赖（约 1 GB）、下载语音数据（约 1 GB），并生成你自己的 `config.yaml`。中途断了，再运行一次就会接着来。

想先看看她，运行 `./preview.bat`：不需要模型和声音。

## 3. 给她一个大脑

三种选一种，以后在右键菜单的 设置 → 模式 里随时能换。

- **本地**：运行 `ollama create ATRI -f ollama/ATRI.Modelfile`，下载约 6 GB，适合 8 GB 显存。显存小就用 `ollama create ATRI-lite -f ollama/ATRI-lite.Modelfile`，约 3 GB，并在 `config.yaml` 把 `mode` 改成 `low`。
- **API key**：在 `config.yaml` 填 `cloud_api_key`，把 `mode` 改成 `cloud`。默认是 DeepSeek；换成别的 OpenAI 兼容服务，就改 `modes` 里 `cloud` 那一项的 `chat_url` 和 `chat_model`。
- **订阅**：本机装好并登录 Claude Code、Codex 或 Antigravity 的命令行，把 `mode` 改成 `opus`、`astra` 或 `helium`。

然后运行 `./gui.bat`。点她、右键她，就能找到所有功能。

## 4. 给她声音

没有声音模型时，她只显示文字。项目不附带声音，要自己准备一个 GPT-SoVITS（v2 或 v2ProPlus）模型，转换一次：

```powershell
venv\Scripts\python -m pip install torch==2.0.0
venv\Scripts\python app\convert_voice.py GPT.ckpt SoVITS.pth onnx_model/my-voice
```

再放一段 3～10 秒的参考音频到 `ref/`，在 `config.yaml` 里填好这四项，重新启动：

| 配置项 | 填什么 |
|---|---|
| `character_name` | 随便取个名字 |
| `onnx_model_dir` | 刚才转换出来的文件夹 |
| `ref_audio_path` | 参考音频的路径 |
| `ref_prompt_text` | 参考音频里说的话，一字不差 |

## 5. 可选

- **跟她说话**：把 [SenseVoice](https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2) 解压到 `models/asr/`。
- **Home**：装好 Node.js 和 Java，运行一次 `./setup_home.bat`，它会下载 Minecraft 官方服务器，并请你同意 Minecraft 的 EULA。之后右键 → 进入 Home。
- **会自己拿主意的居民**：需要登录好的 `agy`（Google Helium），或者 DeepSeek 的 API key。没有的话，他们只按日程过日子，不能聊天。
- **居民的声音**：从 [GPT-SoVITS](https://huggingface.co/lj1995/GPT-SoVITS) 下载 `s1v3.ckpt` 和 `v2Pro/s2Gv2ProPlus.pth`，运行一次 `venv\Scripts\python app\resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth`（同样要先装 `torch`）。想省事就把 [Kokoro](https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2) 解压到 `models/voices/`，声音会平淡一些。都没有就只显示气泡。
- **换成你自己的 3D 模型**：桌面右键 → 样子 可以把 ATRI 换成 3D，默认是手工小人。想用自己的模型，看[这里](../home/page/her/说明.md)。
- **雪纺和库库**：模型要自己买，不随项目提供：[シフォン -Chiffon-](https://booth.pm/ja/items/5354471)、[エク - Eku](https://booth.pm/ja/items/7328764)。`home/pack_chiffon.js` 会把整理好的衣柜做成居民；整理衣柜这一步还没放进项目，所以买来的原包不能直接用。请遵守作者的规约。
- **手机通话**：需要 [Cloudflare](https://www.cloudflare.com/) 账号、一个接入 Cloudflare 的域名，并装好 cloudflared。建隧道的步骤写在 `config.yaml` 的 `phone_` 几项上面。

其他能调的都在 `config.yaml` 里，每一项旁边有说明，也可以直接看[样例](../config.example.yaml)。

## 出了问题

先看 `data/gui.log`，她启动后的输出都在里面。

| 现象 | 怎么办 |
|---|---|
| `setup.bat` 说 Python 版本不对 | 需要 3.9。装好后让它排在 PATH 最前面 |
| 装依赖时报版本冲突 | 不要直接 `pip install -r`，用 `setup.bat`，或者加上 `--no-deps` |
| 双击后没有反应 | 看 `data/gui.log`；显卡驱动有问题时，先试 `preview.bat` 能不能看到她 |
| 能看到她，但不回答 | 用本地模型：确认 Ollama 开着，`ollama list` 里有 ATRI。用 API key：确认 `mode` 是 `cloud` |
| 只有文字，没有声音 | 第 4 步的四项有没有填对；缺 `GenieData` 就再运行一次 `setup.bat` |
| 右键「进入 Home」进不去 | 它会说缺什么：Node.js、Java，或者还没运行 `setup_home.bat` |

## 隐私

聊天记录和记忆只存在本机的 `data/`，API key 只写在 `config.yaml` 或你指定的文件里，这些都不会进 git。用本地模型时，对话不离开电脑；用云端或订阅时，会发给对应的服务。

她看到的画面只随那一次请求发给模型，不保存；设 `vision: false`，她就完全不看图。居民只看得到 Home，看不到你的电脑。密码和付款窗口不看。
