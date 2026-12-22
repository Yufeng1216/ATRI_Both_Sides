# 代码结构

[English](ARCHITECTURE.md) · [返回 README](../README.zh-CN.md)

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
    MN -- "设置 → 模式" --> MO["modes.py<br/>换模型：等她说完再换，<br/>换不了就退回"]
    PC -- "手机上选" --> MO
    B -- "switch_model" --> MO
    G --> B["brain.py<br/>大模型、记忆、tools.py<br/>用不用工具只看你说的话"]
    B -- "选了订阅模式：<br/>全部功能都走这里" --> CM["cli_mode.py<br/>聊天一路，日记、记忆一路；<br/>出错就先用 DeepSeek 10 分钟"]
    CM --> CB["cli_backend.py<br/>Claude Code、Codex、agy，<br/>自带的工具关掉"]
    CB -- "要用工具<br/>pet_mcp.py" --> B
    F -- "窥屏、偷看<br/>（打电话时不窥屏）" --> SC["screen.py、camera.py<br/>窗口文字、摄像头"]
    SC -- "截图、画面" --> VI["vision.py<br/>缩小、编码"]
    PC -- "手机照片" --> VI
    VI -- "图片，只随这一次请求" --> B
    B -- "use_computer<br/>（只在你要求时）" --> HA["hands.py<br/>看一眼、做一步、再看；<br/>危险的步骤先问你"]
    HA --> DT["desktop.py<br/>程序、标编号的截图、<br/>鼠标键盘"]
    B -- "你的话一发出就存，<br/>她的回答说完再存；不存图片" --> H["data/history.json"]
    B -- "退出时先清空，再写日记、记忆；<br/>没写完的下次启动补上" --> LS["last_session.py<br/>data/last_session.json"]
    B -- "一句一句" --> V["voice.py<br/>Genie-TTS"]
    B -- "表情和动作标签" --> L["Live2D<br/>motions.py、reactions.py"]
    L -- "换衣服" --> SM["smoke.py<br/>卡通烟雾，藏在烟里换"]
    V --> PB["playback.py"]
    PB --> S["音箱"]
    PB -- "手机通话时" --> PH["手机<br/>经 phone.py"]
```

`gui.py` 只负责把各部分接起来，上面每一块都是 `app/` 里独立的模块。每轮通话的耗时记在 `data/latency_log.txt`。
