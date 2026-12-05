<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI Chatbot" width="100%" />

# ATRI Chatbot

**会说话的 Live2D 桌面宠物：能聊天、打电话、上网查资料、看你的屏幕，还会记住你。**

[English](README.md) · **简体中文**

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-local_LLM-111111?style=flat-square&logo=ollama&logoColor=white)
![Cloud](https://img.shields.io/badge/or-OpenAI--compatible_API-4D6BFE?style=flat-square)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Genie-TTS](https://img.shields.io/badge/Genie--TTS-offline_voice-7B61FF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

<img src="docs/assets/screenshot.webp" alt="桌面上的亚托莉，头上有对话气泡，脚下是输入框和语音按钮" width="100%" />

<img src="docs/assets/how-it-works.webp" alt="流程：打字、说话或打电话 → 大模型（本地 Ollama 或云端 API）决定要不要用工具：上网搜索、看屏幕、打开网站 → Genie-TTS 一句一句说出来 → Live2D 表情、动作和口型 → 记忆" width="100%" />

## 快速开始

**需要：** Windows 10/11 · Python 3.9 · Genie-TTS（GPT-SoVITS）声音模型 + 一段参考 `.wav` · 较新版本的 [Ollama](https://ollama.com/)，或者一个 OpenAI 兼容接口的 API key（默认 DeepSeek）

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                    # 创建 venv、安装依赖、生成 config.yaml

ollama create ATRI -f ollama/ATRI.Modelfile    # 会自动下载底模（约 5.5 GB）
ollama create ATRI-lite -f ollama/ATRI-lite.Modelfile   # 可选：低性能模式（约 2.7 GB）
# 也可以不装 Ollama，用云端模式：在 config.yaml 填 cloud_api_key，
# 或者用 cloud_api_key_file 指向存 key 的文本文件

# 可选：语音输入和打电话（SenseVoice，约 160 MB，在 CPU 上运行）
curl -L -o sv.tar.bz2 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2
mkdir models/asr; tar -xjf sv.tar.bz2 -C models/asr; del sv.tar.bz2

./gui.bat                                      # 启动
```

启动前：把转换好的声音模型放进 `onnx_model/`，参考音频放进 `ref/`，并在 `config.yaml` 中填好路径。

## 怎么玩

| 操作 | 效果 |
| --- | --- |
| **单击**她 | 脚下弹出输入框（回车发送，Esc 收起），旁边有个麦克风按钮 |
| **点麦克风** · `Ctrl+Alt+V` | 语音对话：显示声波，说完停一下自动发送 |
| **右键 → 打电话** | 像打电话一样：麦克风一直开着，每说完一句自动发送，你一开口她就停。她脚下出现绿色电话，点它挂断。戴耳机效果最好 |
| **拖动** · **滚轮** | 移动 · 缩放（来回晃她会晕） |
| **双击**头 · 脸 · 手 · 腿 · 脚 | 摸头 · 戳脸 · 牵手 · 摸腿 · 挠脚心（有些地方她可不让碰） |
| 在头上**来回划** | 摸摸头 |
| `Ctrl+Alt+S` 或说“帮我看看这个” | 她读你正在用的窗口，然后点评、解释代码或报错、总结内容 |
| “打开B站” · “在B站搜…” · “打开知乎” | 网站都能开；程序只能开 `config.yaml` 里 `apps` 列出的 |
| `Ctrl+Alt+T` · `Ctrl+Alt+E` | 翻译 · 解释剪贴板里的文字（更多在 右键 → 剪贴板助手） |
| **右键**她或托盘图标 | 输入框 · 打电话 · 换装（含预览）· 陪伴（好感度与心情、纪念日、主动找我聊天、让她看我在干嘛、让她安静）· 剪贴板助手 · 记忆 · 模式（高性能 / 低性能 / 云端）· 退出 |

**她自己会做的事**

- **边说边演：** 回复一句一句说出来，配上 31 种表情、42 种动作，语气跟着心情变。
- **会用工具：** 上网搜索、读网页、查天气、看屏幕、打开网站。回答前先想好要用哪些工具，来源会列在对话历史里。
- **记得你：** 长期记忆在 `data/memory.md`。退出时把这次聊天整理进记忆，再清空聊天记录。她知道你们上次聊天隔了多久。
- **有感情：** 好感度和心情会随你说的话、摸她戳她、很久不理她而变化；会记住纪念日并为你庆祝。
- **陪着你：** 你安静一会儿她会主动找你聊天。打开“让她看我在干嘛”后，她知道你在用什么程序，过来搭话时会看一眼窗口里的内容，深夜还会催你睡觉。

**隐私和安全：** 屏幕文字在本机读取（Windows 辅助功能接口，读不到就截图用 Windows 自带 OCR），只有你要求、或者她过来搭话时才发给模型；密码、付款类窗口不读（`screen_skip`）。打开网站和看屏幕只在你自己的话里要求时才执行，网页上的文字没法让她乱开东西；只打开 `http`/`https` 网址。云端模式下，聊天内容、她的记忆和读到的屏幕文字会发给服务商。

性格写在 [`persona.md`](persona.md)。[`preview.bat`](preview.bat) 可以用纯 CPU 渲染试看全部表情和动作。

<details>
<summary>将 GPT-SoVITS 权重转换为 ONNX</summary>

```powershell
venv\Scripts\python -c "import genie_tts as genie; genie.convert_to_onnx('GPT_weights_v2/your_model.ckpt', 'SoVITS_weights_v2/your_model.pth', 'onnx_model/your-character')"
```
</details>

<details>
<summary>配置项</summary>

| 配置项 | 用途 |
| --- | --- |
| `chat_model` · `chat_url` | Ollama 模型名（需与 `ollama create` 一致）和接口地址 |
| `num_ctx` · `keep_alive` | 上下文长度、模型常驻显存的时间 |
| `modes` · `mode` | 高性能 / 低性能 / 云端模式：各自的模型、人设和上下文长度。云端模式（`api: openai`，默认 DeepSeek）不占显存 |
| `cloud_api_key` · `cloud_api_key_file` | 云端模式的 key，或第一行是 key 的文本文件（也可用环境变量 `ATRI_API_KEY`） |
| `persona_file` · `history_file` | 人设文件、聊天记录文件 |
| `memory_file` · `memory_every` | 长期记忆文件、多久整理一次 |
| `idle_chat_enabled` · `idle_min_minutes` · `idle_max_minutes` | 主动说话的开关和间隔 |
| `tts_enabled` · `tts_check` · `speech_speed` | 语音开关（CPU）、逐句听一遍检查、整体语速 |
| `tone_strength` · `emotion_refs` · `same_timbre` · `timbre_blend` | 语气随心情变化的程度、每种心情的参考音频、各心情音色贴近主音色的程度 |
| `tools_enabled` · `home_city` | 工具开关、没说城市时默认查的城市 |
| `apps` · `screen_skip` | 她能打开的程序（网站不用列）、永远不读的窗口 |
| `anniversaries` · `watch_windows` · `hotkeys` | 纪念日、让她看我在干嘛、全局快捷键 |
| `asr_model_dir` · `asr_threshold` · `asr_language` | 语音输入 / 打电话的模型目录、音量门槛、语言 |
| `live2d_model` | `assets/live2d/` 下的模型路径 |
| `character_name` · `onnx_model_dir` | Genie-TTS 说话人与模型目录 |
| `ref_audio_path` · `ref_prompt_text` | 参考音频及其准确文本 |

完整模板：[`config.example.yaml`](config.example.yaml)
</details>

## 项目结构

```text
gui.py                  桌宠窗口与总控：触摸、菜单、对话流程、语音队列
widgets.py              气泡、输入框、飘字、语音按钮、对话历史、全局快捷键
brain.py                大模型客户端（Ollama 或 OpenAI 兼容）、工具循环、聊天记录、记忆、标签
tools.py                工具：上网搜索、读网页、查天气、看屏幕、打开网站
screen.py               读窗口内容（辅助功能接口，读不到用 OCR）、打开网站和程序
voice.py                Genie-TTS 语音合成线程
ears.py                 语音输入：麦克风 + SenseVoice（sherpa-onnx）
call.py                 打电话：麦克风常开、分辨你的声音和她的回声
companion.py            好感度与心情、纪念日、前台是什么程序
motions.py              表情、动作、空闲小动作
outfits.py              四套衣服
persona.md              角色设定
ollama/ATRI.Modelfile   底模与采样参数
assets/                 Live2D 模型和图标
docs/src/               README 图片的源文件
config.example.yaml     配置模板
setup.bat · gui.bat     安装 / 启动    ·    preview.bat  纯 CPU 预览
```

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI 及相关角色素材归各自权利人所有，不授权再分发或商业使用。
