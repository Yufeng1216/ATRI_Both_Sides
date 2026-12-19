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
| `Ctrl+Alt+S` 或说“帮我看看” | 她看你正在用的窗口（文字和截图）并帮你看 |
| “打开B站” | 网站都能开，程序只能开 `apps` 里列的 |
| “你看得见我吗” | 用摄像头看一眼，她看得到这张画面（需要 `opencv-python`） |
| “我们玩个游戏吧” | 她旁边打开像素跑酷：她玩给你看，或者你来玩（空格跳，下键蹲） |
| 拖动 · 滚轮 · 双击 | 移动 · 缩放 · 摸她 |
| 很久不理她 | 她会在旁边自己玩跑酷；点“我也要玩！”可以接手 |
| 打开她 | 可选：她先考考你（`start_question`），打字或语音都行；答错三次她就走掉，答对之前不连接任何模型 |
| 右键 → 设置 → 手机通话 → 开启 | 用手机给她打电话：打开显示的地址、输入配对码。手机只负责听和说，她还是在电脑上想、在电脑上说话；通话中点 📷 可以拍照（或选一张）发给她看，照片的位置等信息会去掉、不保存；切到别的 App 时电话保持 90 秒。走 Cloudflare 隧道，在外面也能用 |
| 右键 | 换装、陪伴、剪贴板助手、记忆，以及“设置”（模式、麦克风、手机通话） |

她会一句一句说话，配 31 种表情、42 种动作；能上网查资料，有心情和好感度，长期记忆存在 `data/memory.md`，退出时会在 `data/diary/` 写日记。右键“陪伴”里可以分别打开：主动找你聊天、记着心事到时候主动提起（存在 `data/intentions.json`，可在 记忆 → 她的心事 里查看和删除）、自己上网逛逛再来分享、偷偷窥屏、偶尔用摄像头看你、无聊时自己玩小游戏，每个都是 `app/features/` 里独立的模块。她看得见：看屏幕、窥屏和摄像头会把窗口截图或摄像头画面直接给她看（本地的 Qwen3.5 和 DeepSeek 的 `deepseek-flash` 都能看图，见 `app/vision.py`）。只在你要求或她过来搭话时才拍，随那一次请求发出，不保存，聊天记录里只留文字。云端模式下画面会发到云端模型的服务器；不想这样就在 config.yaml 里设 `vision: false`，只发文字。密码和付款类窗口不看。在 config.yaml 里设 `computer_control: true`（默认关：模型不够强时容易点错）后，你让她做事时她还能操作电脑（`app/hands.py`、`app/desktop.py`）：打开开始菜单里的任何程序，在程序里看着标好编号的截图一步步点、打字、按键（比如“在网易云放晴天”）。发消息、删除、付款、提交、关程序之前会弹窗问你，打电话时这类步骤不做；你再说话她就停下。关着时她只打开 config.yaml 里 `apps:` 列出的程序和网页。

## 代码结构

```mermaid
flowchart TD
    subgraph In["你"]
        P["手机网页<br/>phone_web/"]
        M["麦克风<br/>ears.py"]
        T["输入框<br/>widgets.py"]
    end
    P -- "Cloudflare 隧道<br/>tunnel.py" --> PS["phone.py<br/>配对、传声音"]
    PS --> PC["phone_call.py<br/>保持、恢复、提示词、<br/>拍照分享 phone_photo.py"]
    PC --> C["call.py<br/>收音、断句、识别"]
    M -- "语音聊天" --> C
    C --> VC["voice_chat.py<br/>通话时宠物的样子"]
    M -- "说一句" --> G
    T --> G
    VC --> G(("gui.py<br/>AtriPet"))
    F["features/<br/>主动聊天、窥屏、摄像头、<br/>逛网页、玩游戏"] -- "Floor：现在能开口吗" --> G
    G --- MN["menus.py"]
    MN -- "记忆 → 她的心事" --> TV["thoughts_view.py<br/>查看、删除心事"]
    TV --- I["intentions.py<br/>data/intentions.json"]
    F -- "记下、到时提起" --- I
    G --> B["brain.py<br/>大模型、记忆、tools.py<br/>用不用工具只看你说的话"]
    F -- "窥屏、偷看<br/>（打电话时不窥屏）" --> SC["screen.py、camera.py<br/>窗口文字、摄像头"]
    SC -- "截图、画面" --> VI["vision.py<br/>缩小、编码"]
    PC -- "手机照片" --> VI
    VI -- "图片，只随这一次请求" --> B
    B -- "use_computer<br/>（只在你要求时）" --> HA["hands.py<br/>看一眼、做一步、再看；<br/>危险的步骤先问你"]
    HA --> DT["desktop.py<br/>程序、标编号的截图、<br/>鼠标键盘"]
    B -- "你的话一发出就存，<br/>她的回答说完再存；不存图片" --> H["data/history.json"]
    B -- "一句一句" --> V["voice.py<br/>Genie-TTS"]
    B -- "表情和动作标签" --> L["Live2D<br/>motions.py、reactions.py"]
    L -- "换衣服" --> SM["smoke.py<br/>卡通烟雾，藏在烟里换"]
    G -- "启动" --> AP["appear.py<br/>在屏幕外等加载完、<br/>流畅了再出场"]
    V --> PB["playback.py"]
    PB --> S["音箱"]
    PB -- "手机通话时" --> PH["手机<br/>经 phone.py"]
```

`gui.py` 只负责把各部分接起来，上面每一块都是 `app/` 里独立的模块。每轮通话的耗时记在 `data/latency_log.txt`。

## 声明

实验性同人项目，仅支持 Windows；不包含模型权重和声音素材。ATRI 及相关角色素材归各自权利人所有，不授权再分发或商业使用。
