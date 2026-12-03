<div align="center">

<img src="docs/assets/hero.webp" alt="ATRI Chatbot" width="100%" />

# ATRI Chatbot

**完全在本机运行、会说话的 Live2D 桌面宠物。**

[English](README.md) · **简体中文**

![Python](https://img.shields.io/badge/Python-3.9-3776AB?style=flat-square&logo=python&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-local_LLM-111111?style=flat-square&logo=ollama&logoColor=white)
![Live2D](https://img.shields.io/badge/Live2D-avatar-00A4EF?style=flat-square)
![Genie-TTS](https://img.shields.io/badge/Genie--TTS-offline_voice-7B61FF?style=flat-square)
![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=windows&logoColor=white)

</div>

<img src="docs/assets/screenshot.webp" alt="透明桌宠形态的亚托莉，旁边打开了对话框" width="100%" />

<img src="docs/assets/how-it-works.webp" alt="流程：用户 → Ollama（流式回复，带表情标签）→ Genie-TTS 按句合成语音 → Live2D 表情、动作和口型 → 长期记忆" width="100%" />

## 快速开始

**需要：** Windows 10/11 · Python 3.9 · 较新版本的 [Ollama](https://ollama.com/) · Genie-TTS（GPT-SoVITS）声音模型 + 一段参考 `.wav`

```powershell
git clone https://github.com/Yufeng1216/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                    # 创建 venv、安装依赖、生成 config.yaml

ollama create ATRI -f ollama/ATRI.Modelfile    # 会自动下载底模（约 5.5 GB）
ollama create ATRI-lite -f ollama/ATRI-lite.Modelfile   # 可选：低性能模式（约 2.7 GB）

./gui.bat                                      # 启动
```

启动前：把转换好的声音模型放进 `onnx_model/`，参考音频放进 `ref/`，并在 `config.yaml` 中填好路径。

## 怎么玩

| 操作 | 效果 |
| --- | --- |
| **单击**她 | 脚下弹出半透明输入框（回车发送，Esc 收起） |
| **拖动** · **滚轮** | 移动 · 缩放 |
| **双击**头 · 脸 · 手 · 脚 | 摸头 · 戳脸 · 牵手 · 挠脚心 |
| **右键**她或托盘图标 | 换装、模式（高性能 / 低性能）、主动找我聊天（开关）、让她安静、工具（对话历史、表情动作预览、长期记忆、清空聊天记录）、退出 |

回复会一句一句说出来，同时配上 31 种表情、42 种动作。你安静一会儿她会主动找你聊天，关于你的事会记在 `data/memory.md`，还有 4 套衣服：水手服、上学水手服、睡衣、泳装（直接让她换，或右键 →「换装」）。她还能**上网查资料**：搜索、读网页、查天气，来源会列在对话历史里。性格写在 [`persona.md`](persona.md)。[`preview.bat`](preview.bat) 可以用纯 CPU 渲染试看全部表情、动作和衣服。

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
| `chat_model` | Ollama 模型名，需与 `ollama create` 一致 |
| `chat_url` | Ollama 对话接口地址 |
| `num_ctx` · `keep_alive` | 上下文长度、模型常驻显存的时间 |
| `modes` · `mode` | 高性能 / 低性能模式：各自的模型、人设和上下文长度 |
| `persona_file` · `history_file` | 人设文件、聊天记录文件 |
| `memory_file` · `memory_every` | 长期记忆文件、多久整理一次 |
| `idle_chat_enabled` · `idle_min_minutes` · `idle_max_minutes` | 主动说话的开关和间隔 |
| `tts_enabled` | 关闭语音（语音在 CPU 上运行） |
| `tone_strength` · `emotion_refs` | 语气随情绪变化的强度；每种情绪可选一段参考音频 |
| `tools_enabled` · `home_city` | 上网搜索和查天气的开关、没说城市时默认查的城市 |
| `live2d_model` | `assets/live2d/` 下的模型路径 |
| `character_name` · `onnx_model_dir` | Genie-TTS 说话人与模型目录 |
| `ref_audio_path` · `ref_prompt_text` | 参考音频及其准确文本 |

完整模板：[`config.example.yaml`](config.example.yaml)
</details>

## 项目结构

```text
gui.py                  桌宠窗口、输入框、气泡、对话历史、语音队列
brain.py                Ollama 对话、工具调用、聊天记录、长期记忆、标签解析
tools.py                上网搜索、读网页、查天气
voice.py                Genie-TTS 语音合成线程
motions.py              表情、动作、空闲小动作
outfits.py              四套衣服
persona.md              角色设定
ollama/ATRI.Modelfile   底模与采样参数
assets/                 Live2D 模型和图标
config.example.yaml     配置模板
setup.bat · gui.bat     安装 / 启动    ·    preview.bat  纯 CPU 预览
```

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI 及相关角色素材归各自权利人所有，不授权再分发或商业使用。
