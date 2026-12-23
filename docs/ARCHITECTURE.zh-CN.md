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
    F["features/<br/>主动聊天、窥屏、摄像头、<br/>逛网页、玩游戏、<br/>回自己的家（见下）"] -- "Floor：现在能开口吗" --> G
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

## Home

很久没人理她（`home_after_minutes`，默认 45 分钟）或者你点「进入 Home」时：

```mermaid
flowchart TD
    Q["很久没理她"] --> H
    E["菜单：进入 Home<br/>或者跟她说想去她家"] --> H["features/home.py<br/>什么时候去、什么时候回"]
    H -- "变成小图标" --> IC["home_icon.py<br/>点一下就回来"]
    H <-- "一行一条 JSON" --> W["home_world.py<br/>开关世界和窗口"]
    W --> N["home/main.js"]
    N --> SV["server.js<br/>Minecraft 1.19 服务器，只在本机"]
    N --> BD["body.js、life.js<br/>她的身体和会做的事"]
    N --> GU["guest.js<br/>你走进来：不占 Minecraft 玩家，只记你在哪"]
    N --> VW["view.js、page/<br/>窗口：把平的世界弯成六颗小星球"]
    SV --- IS["island.js、planets.js<br/>地形，和看不见的障碍"]
    H -- "下一步做什么？<br/>写信、画画、回答邻居" --> PL["home_plan.py<br/>设定、选项、习惯"]
    PL <-- "选中的模型" --> B["brain.py"]
    H --- LF["home_life.py<br/>衣服、画、信、小本子"]
    VW -- "你打的字、麦克风" --> H
    H -- "和桌面上同一个对话" --> G["gui.py"]
    GU -- "走近才会开口，只有固定台词" --> NP["npcs.json<br/>五位邻居"]
    GU -- "站牌" --> BU["bus.js<br/>鲸鱼巴士只有一辆：她坐、你坐、一起坐"]
    BD --> BU
    H --- CO["home_company.py<br/>你在哪颗星球，她在不在你旁边"]
    CO --> PL
```

你没进去的时候只能看，窗口里没有输入框；她照样自言自语、自己去别的星球。你进去以后才有输入框，她有时跟着你，有时不跟，你们可以在不同的星球上，说的话都进桌面上同一份聊天记录。

六颗星球：萝卜星（她家）、B-612、比奇堡、双日星、东京、和平谷。名字只写在 `home/page/planet.js` 里，她的设定（`home_plan.py`）从那里读。

窗口里看到的东西都是 `home/page/` 画的，世界里只有地面和看不见的障碍：

```mermaid
flowchart LR
    SH["shapes.js<br/>造型工具，把东西贴着球面放好"] --> HM["props.js<br/>家：home_house、garden、shore、meadow、kite"]
    SH --> ST["stories.js<br/>另外五颗：每颗一个正面文件、一个 _far 背面文件"]
    TW["town.js<br/>沿街一栋挨一栋排房子"] --> TP["tokyo_plan、tokyo_sights、bamboo_town<br/>东京和和平谷的街道、名胜、道观"] --> ST
    FR["far.js<br/>把背面和空处铺匀"] --> ST
    FR --> HM
    GR["ground.js<br/>地面"] --> ST
    SK["sky.js、heavens.js<br/>每颗星球自己的天空，按电脑时间过清晨、白天、黄昏、夜晚"] --> HJ["home.js<br/>镜头、输入"]
    DL["doll.js、doll_her.js<br/>她：3D 人偶"] --> PE["people.js<br/>站、走、坐、拿东西"] --> HJ
    BL["blocky.js<br/>你：方块人和皮肤"] --> PE
    WK["walk.js<br/>在球面上走、撞、爬、游"] --> SR["steer.js<br/>你的按键，把位置告诉世界"] --> HJ
    HM --> HJ
    ST --> HJ
    TB["tabby.js<br/>橘猫巴士，位置只由时间决定"] --> ST
    HJ --> IN["ink.js<br/>漫画画风：墨线、平涂、网点；别的星球只剩一个颜色的剪影"]
    WH["whale.js<br/>鲸鱼巴士，绕开中间的星球"] --> HJ
    SO["solids.js、far.json<br/>哪里走不过去"] --> EY["eye.js<br/>镜头不穿墙"] --> HJ
    SO --> PLN["island.js、planets.js"]
    BK["bake.js、ground.bin<br/>每颗球上每一小块有多高、能不能走"] --> WK
    BK --> EY
```

改了星球上的摆设以后：`cd home`，`npm run far`（重算障碍和地面，每颗星球一个线程，约一分半钟），`npm run check`（检查每颗星球都能走遍），再把 `server.js` 里的 `ISLAND` 加 1。

你和她说话不分远近，邻居听不见。邻居说的话走近才听得见；她也在旁边时，会记住听到的内容。
