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
git clone https://github.com/Edenmzpy/ATRI_Chatbot.git
cd ATRI_Chatbot
./setup.bat                                    # 创建 venv、安装依赖、生成 config.yaml

ollama create ATRI -f ollama/ATRI.Modelfile    # 会自动下载底模（约 5.5 GB）

./gui.bat                                      # 启动
```

启动前：把转换好的声音模型放进 `onnx_model/`，参考音频放进 `ref/`，并在 `config.yaml` 中填好路径。

## 怎么玩

- 亚托莉以透明窗口待在桌面上：**拖动**可以移动，**滚轮**可以缩放。
- **单击**她弹出对话框（输入框、聊天记录、快捷指令）；**双击**是摸摸头。
- **右键**她或托盘图标：换装、隐藏、让她安静、开关主动说话、查看或忘掉长期记忆、清空聊天记录、退出。
- 回复会流式显示在气泡里，并且一句一句地说出来。
- 她有 31 种表情、42 种动作（点头、蹦跳、晃腿、跺脚、踮脚、YES/NO 枕头、小鸟、打哈欠……），由模型按每句话用 `[标签]` 选择；空闲时也会自己做小动作。全部定义在 [`motions.py`](motions.py)。
- **鼠标就是你的手**：在她头上来回划 = 摸头；双击脸 = 戳脸；双击手 = 牵手；双击脚 = 挠脚心；拖着她走时小腿会晃。
- **13 套衣服**（[`outfits.py`](outfits.py)）：水手服、上学/樱花/海军/哥特/薄荷/薰衣草/奶茶/柠檬/酒红等配色、睡衣、粉色睡衣、泳装。对话框「换装」按钮或右键菜单切换，也可以直接让她换；晚上 23 点自动换睡衣，早上换回。
- 不想占用显卡时，双击 [`preview.bat`](preview.bat)：纯 CPU 渲染、不连接模型、不加载语音，可以试看所有表情、动作和衣服。
- 你一段时间没说话时，她会主动找你聊天（`idle_*` 配置项）。
- 性格写在 [`persona.md`](persona.md)，改完直接重启即可，不用重新 `ollama create`；聊天记录保存在 `data/`；每聊几句她会把“关于你的事”整理进 `data/memory.md`（长期记忆，可以直接打开修改）。

<img src="docs/assets/outfits.webp" alt="全部 13 套衣服" width="100%" />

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
| `persona_file` · `history_file` | 人设文件、聊天记录文件 |
| `idle_chat_enabled` · `idle_min_minutes` · `idle_max_minutes` | 主动说话的开关和间隔 |
| `tts_enabled` | 关闭语音以节省显存 |
| `live2d_model` | `assets/live2d/` 下的模型路径 |
| `character_name` · `onnx_model_dir` | Genie-TTS 说话人与模型目录 |
| `ref_audio_path` · `ref_prompt_text` | 参考音频及其准确文本 |

完整模板：[`config.example.yaml`](config.example.yaml)
</details>

## 项目结构

```text
gui.py                  桌宠窗口、对话框、气泡、语音队列
brain.py                Ollama 对话、聊天记录、情绪标签、分句
voice.py                Genie-TTS 语音合成线程
persona.md              角色设定
ollama/ATRI.Modelfile   底模与采样参数
assets/                 Live2D 模型、背景、图标
config.example.yaml     配置模板
setup.bat · gui.bat     安装 / 启动
```

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI 及相关角色素材归各自权利人所有，不授权再分发或商业使用。
