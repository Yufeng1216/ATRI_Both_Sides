# 代码结构

[English](ARCHITECTURE.md) · [返回 README](../README.zh-CN.md)

## 整体怎么运行

项目分两半，共用同一个 ATRI、同一份聊天记录和记忆：

- **桌面**：一个 Python 程序（`app/`），用 PyQt5 和 Live2D 把她画在桌面上。
- **Home**：一个 3D 世界（`home/`），由 Node.js、一个只在本机的 Minecraft 服务器和一个 Edge 窗口组成。你或她进去时才启动。

**你说一句话，会发生什么**

1. 打字直接送出；说话先由 SenseVoice 在本机转成文字，再由 `dictation.py` 按读音把听错的名字、地名和你常用的词改对（本机、约一毫秒，把握大才改）。
2. `brain.py` 把人设、她记得的事、最近的对话和这句话拼在一起，交给选中的模型：本地 Ollama、云端 API 或订阅的命令行。
3. 模型需要时会调用工具，比如查天气、看屏幕、打开程序，拿到结果再继续回答。模型把调用写成文字发来时，也当成调用去做，不显示、不念（`spoken_calls.py`）。
4. 回答边生成边切成句子：Genie-TTS 一句句合成语音，句子里的标签变成表情和动作。
5. 这一轮存进聊天记录；每隔几轮，值得记的事整理进长期记忆。

**你进入 Home，会发生什么**

1. 桌面程序启动 `home/main.js`，它再启动 Minecraft 服务器，并打开窗口。桌面上的她随后走进去。
2. 服务器只管地面和碰撞；你看到的星球、城市和人，都是网页用 three.js 画的。
3. 她和居民下一步做什么，由模型从“现在真的能做的事”里挑；怎么一步步走过去，由程序算。
4. 关掉窗口，她可以继续待在里面；退出程序，世界就停下。

**文件都在哪**

| 位置 | 内容 |
|---|---|
| `app/` | 桌面程序。`gui.py` 是入口，`features/` 是她主动做的事 |
| `home/` | Home 这个 3D 世界。`*.js` 是世界里的规则，`page/` 是窗口里的画面，`residents/` 是居民 |
| `personas/` | 她的人设，改完重启就生效 |
| `ollama/` | 本地模型的配方 |
| `assets/` | Live2D 模型和图标 |
| `tests/` | 测试：`venv\Scripts\python -m unittest discover tests` |
| `config.yaml` | 你的设置，从 `config.example.yaml` 复制而来 |
| `data/` | 运行时产生的一切：聊天记录、记忆、日志，还有 Home 的服务器 |
| `onnx_model/`、`ref/`、`models/`、`GenieData/` | 声音和语音识别的模型，自己准备或由安装脚本下载 |

最后三行都不在仓库里。下面是每一块的细节，按需要看。

## 桌面

```mermaid
flowchart TD
    subgraph In["你"]
        P["手机网页<br/>phone_web/"]
        M["麦克风<br/>ears.py"]
        T["输入框<br/>widgets.py"]
    end
    P -- "Cloudflare 隧道<br/>tunnel.py" --> PS["phone.py<br/>配对、传声音"]
    PS --> PC["phone_call.py<br/>保持、恢复、提示词、<br/>拍照分享 phone_photo.py<br/>你在 Home 里时停用"]
    PC --> C["call.py<br/>收音、断句、识别"]
    M -- "语音聊天" --> C
    C --> VC["voice_chat.py<br/>通话时她在桌面上的样子"]
    M -- "说一句" --> G
    T --> G
    VC --> G(("gui.py<br/>Atri"))
    F["features/<br/>主动聊天、窥屏、摄像头、<br/>逛网页、玩游戏、<br/>回自己的家（见下）"] -- "Floor：现在能开口吗" --> G
    G --- MN["menus.py"]
    MN -- "记忆 → 她的记忆" --> TV["memory_view.py<br/>关于你、经历、约定和心事：<br/>查看、改正、删除"]
    TV --- HM["her_memory.py、memories.py<br/>data/memory.db，可读的一份：data/memory.md"]
    HM --- B
    TV --- I["intentions.py<br/>data/intentions.json"]
    F -- "记下、到时提起" --- I
    MN -- "设置 → 模式" --> MO["modes.py<br/>换模型：等她说完再换，<br/>换不了就退回"]
    PC -- "手机上选" --> MO
    B -- "switch_model" --> MO
    G --> B["brain.py<br/>大模型、记忆、tools.py<br/>用不用工具只看你说的话<br/>reply_length.py：这次说多长"]
    B -- "选了订阅模式：<br/>全部功能都走这里" --> CM["cli_mode.py<br/>聊天一路，记忆一路；<br/>出错就先用 DeepSeek 10 分钟"]
    CM --> CB["cli_backend.py<br/>Claude Code、Codex、agy，<br/>自带的工具关掉"]
    CB -- "要用工具<br/>atri_mcp.py" --> B
    CB -- "agy 遇到图片时<br/>（你发的，或工具截的）" --> AP["agy_pictures.py、agy_acp.py<br/>图片走 ACP，只能用她自己的工具"]
    AP -- "要用工具" --> B
    AP -- "回答完：留一小段文字描述，<br/>再删掉图片" --> PN["picture_notes.py"]
    PN --> H
    F -- "窥屏、偷看<br/>（打电话时不窥屏）" --> SC["screen.py、camera.py<br/>窗口文字、摄像头"]
    SC -- "截图、画面" --> VI["vision.py<br/>缩小、编码"]
    PC -- "手机照片" --> VI
    VI -- "图片，只随这一次请求" --> B
    B -- "use_computer<br/>（只在你要求时）" --> HA["hands.py<br/>看一眼、做一步、再看；<br/>危险的步骤先问你"]
    HA --> DT["desktop.py<br/>程序、标编号的截图、<br/>鼠标键盘"]
    ST["status.py<br/>她现在的状态：在哪、在干什么、穿什么；<br/>程序记，不用模型写"] -- "跟在你的话后面" --> B
    AD["at_desk.py<br/>窥屏、摄像头、玩游戏这些只在桌面上有，<br/>回了 Home 就没有"] --- B
    B -- "你的话一发出就存，<br/>她的回答说完再存；图片只留文字" --> H["data/history.json"]
    B -- "退出时先清空，再整理记忆；<br/>没做完的下次启动补上" --> LS["last_session.py<br/>data/last_session.json"]
    B -- "一句一句" --> V["voice.py · voice_steps.py<br/>Genie-TTS"]
    B -- "表情和动作标签" --> L["Live2D<br/>motions.py、reactions.py"]
    L -- "换衣服" --> SM["smoke.py<br/>卡通烟雾，藏在烟里换"]
    V --> PB["playback.py"]
    PB --> SUB["subtitles.py"]
    PB --> S["音箱"]
    PB -- "手机通话时" --> PH["手机<br/>经 phone.py"]
```

**她的 3D 模型有自己的位置：`home/page/her/`。** 桌面和 Home 读的是同一份文件。`which.json` 按顺序写着模型名，第一个文件齐全的就是她：作者自己的 `atri`（不在仓库里，见 [ASSETS.md](../ASSETS.md)），没有就是随仓库提供的手工小人 `doll`。想换别的模型：打包好，把名字写到 `which.json` 最前面就行，做法见[那个文件夹里的说明](../home/page/her/说明.md)。`<id>.json` 列出这个模型有哪些衣服、动作、角度和表情；告诉她的内容都跟着这份清单走，代码里不认具体是哪个模型。

右键菜单（`menus.py`）分三段：现在就做的事；换装、样子、陪伴、记忆、剪贴板助手和设置；隐藏和退出。衣服多时，换装按场合分组（`outfits.shelves`）。两种样子都会自己按时间换：23 点换睡衣，7 点换回白天穿的；那时没开着，启动后补上；中间你换的会保留（`form.py`）。

桌面上右键 → 样子（`form.py`），在 Live2D（没选过就是它）和 3D 之间换，会记住。其它都一样：声音、表情、触摸反应、换衣服、小游戏。`motions.py` 和 `outfits.py` 按她现在的样子回答；只有另一种样子才有的动作，换成这边最接近的。`body3d/` 只在选了 3D 时才读：`pack.py` 找到并读取模型，`rig.py` 骨骼和头发、衣摆的弹簧，`body.py` 做哪个动作、朝哪边、脸上什么表情，`acts.py` 动作（自带的小动作，加上模型清单里的片段和角度），`draw.py` 画，`arms.py` 让手臂绕开身体，`stance.py` 把录得岔开、外弯的腿收拢理直，`stroll.py` 在桌面上活动（走遍各块屏幕、跳到窗口上沿坐着、去看鼠标、戳戳窗口侧边；把她放到窗口上沿她就坐下，窗口移动时跟着走），`ledges.py` 查窗口在哪里（只看位置，不看内容，也不动你的窗口），`avatar.py` 把它们接到窗口上。什么时候走去哪、坐哪扇窗口、叫不叫朋友，还有平时站着时做哪些小动作、隔多久一个，都由她自己决定，程序只负责执行：`desk_life.py` 把现在的时间、心情、主人在忙什么、刚做过什么、眼下做得到什么告诉她的模型，由她一次想好自己这会儿的状态、合这个状态的几个小动作，以及接下来最多六件事和各隔几分钟（也可以什么都不做）；最多约 25 分钟问一次，主人不在电脑前时不问，没有回答就照旧，做不成的会告诉她原因。她在 Home 时这些全部停下，那边由 `home_plan.py` 和工具决定；桌面专用的动作和衣柜不会告诉她，写了也不会留到回来再做；回到桌面再重新想。第一次想好之前，小动作是习惯（`motions.py`）；呼吸、眨眼和被摸时的第一反应一直归程序。Live2D 时，或“自己在屏幕上走动”关着时，她不走动也不叫朋友，其它一样。主人开口要她去哪或叫谁来时，她在回复里写了标签才会发生。Home 里的好朋友（雪纺或库库，本机有她们的文件才行）被她叫来时待十秒左右，和别的动作一个性质：拉手跳一小段舞、摸摸头、击个掌，做完就走。`duet.py` 管两个人站哪里、手做什么，`friends.py` 管谁能来、按季节每次随机换一套，`reach.py` 让手够到指定的位置；两个人画在同一个画面里，这段时间窗口临时变大；窗口变大变小的那一瞬间由一张静止画面顶替（`stand_in.py`），人不会错位。两种样子的动作都直接接到下一个：从此刻的姿势和速度出发（`motions.py` 的 `Glide`），一般半秒左右过渡完，中间不站直；后面没有动作时才回到待机。3D 里前一个至少做 1.6 秒，才轮到下一个；手臂会穿过身体时，`arms.py` 让它往外绕开；坐着、蹲着时要蹦跳或走路，会先起身。模型读不了或画不出来时自动换回 Live2D，历史窗口里会写原因。Home 里由 `her_models.js` 找模型，`her_wardrobe.js` 决定穿什么，`page/her_body.js` 画出来；小人在那里仍由原来的代码（`doll.js`）直接画，`pack_doll.js` 把这些代码变成桌面能读的文件。

`gui.py` 只负责把各部分接起来，上面每一块都是 `app/` 里独立的模块。每轮通话的耗时记在 `data/latency_log.txt`。`genie_data.py` 在安装时下载语音要用的数据；`convert_voice.py` 把 GPT-SoVITS 的声音模型转换成她用的格式；`moved.py` 让整个文件夹换了位置也能启动。

界面线程从不等别人：往 Home 写消息（`pipe.py`、`home/tell.js`）、打开和关闭音箱与麦克风（`speaker.py`）都在自己的线程里，一边卡住不会拖住另一边。万一还是停住了，`heartbeat.py` 把当时每个线程停在哪写进 `data/hang.log`；点了退出，最迟一分多钟一定会结束。

## Home

很久没人理她（`home_after_minutes`，默认 45 分钟）或者你点「进入 Home」时：

```mermaid
flowchart TD
    Q["很久没理她"] --> H
    E["菜单：进入 Home<br/>或者跟她说想去她家"] --> H["features/home.py<br/>什么时候去、什么时候回"]
    H -- "你关了窗口，她还在里面" --> IC["home_icon.py<br/>桌面上的小图标：点一下就回来；<br/>右键：进入世界、退出"]
    H <-- "一行一条 JSON" --> W["home_world.py<br/>开关世界和窗口<br/>（browser.py：Edge 自己换了进程也认得这个窗口；<br/>quiet_window.py：不显示浏览器的 Esc 提示；<br/>taskbar.py：任务栏里从头到尾只有她一个图标）"]
    W --> N["home/main.js"]
    N --> SV["server.js<br/>Minecraft 1.19 服务器，只在本机"]
    N --> BD["body.js、life.js<br/>她的身体和会做的事"]
    N --> GU["guest.js<br/>你走进来：不占 Minecraft 玩家，只记你在哪"]
    N --> VW["view.js、page/<br/>窗口：把平的世界弯成七颗小星球"]
    SV --- IS["island.js、planets.js<br/>地形，和看不见的障碍"]
    H -- "下一步做什么？<br/>写信、画画、回答邻居" --> PL["home_plan.py<br/>设定、选项、习惯"]
    PL <-- "选中的模型" --> B["brain.py"]
    H --- PA["home_pace.py<br/>做完一件事歇多久再做下一件"]
    H --- LF["home_life.py<br/>衣服、画、信、小本子"]
    VW -- "你打的字、麦克风" --> H
    H -- "只有对话和记忆是同一份；<br/>通话、麦克风进出门时都关掉" --> G["gui.py"]
    GU -- "走近才会开口，只有固定台词" --> NP["npcs.json<br/>各星球的邻居"]
    GU -- "候车亭" --> BU["bus.js<br/>大肥鱼巴士只有一辆：她坐、你坐、一起坐"]
    BD --> BU
    H --- CO["home_company.py<br/>你在哪颗星球，她在不在你旁边"]
    CO --> PL
    VW -- "她想看看眼前有什么" --> EY["home_eyes.py、her_eyes.js<br/>从她站的地方画一张图给模型看，不保存"]
    EY --> B
    H --> SA["status.py<br/>她现在的状态"]
```

按键都写在 Home 右上角齿轮里的手册上（`/` 或手柄 `Menu`，`page/manual.js` + `page/manual.css`；聊天框同一画风，见 `page/talk.css`），按当前用的设备显示。原则：只用手柄就能完成所有操作；和居民聊天时 `LB` 直接说话，`B` 离开。

按键：`Shift` 跑、`E` 互动和开关门、`Q` 摸头、`F` 拥抱、`H` 收起地图（按 `Esc` 放出鼠标后，点小地图上的地点就给你带路，拖动可以转到背面）、`N` 静音、`-` `=` 音量。Xbox 手柄（`gamepad.js`）：左摇杆走、推到底再按下跑，右摇杆看，A 跳，X 互动，Y 摸头，B 拥抱，View 键地图，菜单键看全部按键；屏幕上的提示会跟着换。

你没进去的时候只能看，窗口里没有输入框；她照样自言自语、自己去别的星球。`hush.js`：你们说话时和说完后的一阵子她不自己开口，你安静久了才恢复；自言自语之间至少隔几分钟，你躺下睡着时她不出声。没有人逼她说话：`silence.py` 让她和居民都可以只用动作或表情回应，在 Home 里由 `page/gestures.js` 演出来。`passing.py` 把时间的流逝告诉她：来了多久、多久没说话、你睡了多久。你进去以后才有输入框和字幕，她有时跟着你，有时不跟，你们可以在不同的星球上，说的话都进桌面上同一份聊天记录。除了对话和记忆，里外互不影响：语音聊天和麦克风在哪边开的就只在哪边，进门、出门都会关掉，她没说完的话也停在里面。

七颗星球：萝卜星（她家）、B-612、比奇堡、双日星、东京（你的公寓在这里）、旁边的京都、和平谷。名字只写在 `home/page/planet.js` 里，她的设定（`home_plan.py`）从那里读。

### 她和你能做什么

```mermaid
flowchart LR
    BD["body.js<br/>她的身体：只能一步一步走"] --> RT["route.js<br/>绕开东西找路"]
    BD --> LI["life.js、outings.js<br/>模型选的每一件事怎么做"]
    BD --> ID["idle.js<br/>两件事之间：待一会、四处看看"]
    GU["guest.js<br/>你：走、跑、坐、用、坐车"]
    SE["seats.js<br/>哪里能坐能躺"] --> LI
    US["uses.js<br/>几秒钟的小互动：买吃的、扭蛋、抓娃娃……"] --> LI
    SE --> GU
    US --> GU
    GU --> TO["touch.js、page/embrace.js<br/>摸头（Q）、拥抱（F），坐着躺着也可以，她也会主动来抱<br/>那时脱口而出的话：桌面端用她的声音说（voice.murmur），文字同时出现"]
    BD --> TO
    GU --> DO["page/doors.js<br/>两个家的门，关着就真的挡路"]
    BD --> DO
    GU --> LO["page/lookout.js<br/>SHIBUYA SKY 的玻璃电梯和天台"]
    BD --> RO["roof.js<br/>她怎么上去、怎么下来"] --> LO
    BD --> PR["private.js<br/>主题酒店和酒吧只有你能进，她在门口等"]
    BD --> LF["page/storeys.js、page/cellars.js、levels.js<br/>电梯（page/lift_ride.js：开关门和升降）和楼上各层、街面下的房间，以及她怎么一步步走过去"]
    BD --> NE["nearby.js<br/>她在哪、旁边有谁，用地名说"]
    SP["page/spots.js、tokyo_sites.js<br/>东西摆在哪"] --> SE
    SP --> US
```

按钟点走的东西（橘猫巴士 `tabby.js`、东京的火车 `train.js`、台场摩天轮 `wheel.js`、天台的电梯 `lookout.js`）位置只由时间决定，世界和窗口各算各的，结果一样，所以不用互相通知。

你自己能带的东西在 `page/carry.js`：1 是伞（下雨下雪会自动撑开），2 是滑板车；尺寸按方块人的身材做，跟着 `measure.js` 一起缩放。

你自己的车（东京）由几个小模块组成。`home/car.js` 记着它停在哪：每次打开 Home 都在向日葵庄旁边的路上，之后你停哪它就在哪，直到关掉 Home；对走路的人来说它是障碍物（`Walk.block`）。窗口里 `car_drive.js` 是驾驶本身（油门和刹车都是线性的；按地面图挡住车身；在 `tokyo_roads.js` 的街道图上找路；自动驾驶靠左走，会给路人和别的车让路、等电车，掉头时搜索前进后退的组合），踩油门和刹车的分寸在 `car_ease.js`：看得远、早早轻踩、快停稳时松一点，跟车按前车的速度留距离；卡在路边时 `Drive.freed` 找最近的空处慢慢挪出来，手动自动都一样，车的样子在 `car_model.js`，立柱、窗沿和小尾翼在 `car_frame.js`，车内在 `car_cabin.js`（车顶下的小鲸鱼挂件是真算出来的摆：`car_charm.js`），漫画画法的车漆在 `car_paint.js`，灯光在 `car_lamps.js`，声音在 `car_sound.js`，喇叭在 `car_horn.js`（按多久响多久，正在车前过马路的人会加快脚步），`car_rear.js` 是挂 R 挡时屏幕上的倒车小画面，`car_mirrors.js` 是两侧的后视镜（另拍一张车后画面，一秒约十次，只在驾驶座上才拍；这两种小画面都拆成几份、每帧画一份，见 `piecemeal.js`，倒车才不卡），`page/car.js` 管方向盘、镜头、车内屏幕、声音和地图标记。开车由窗口算，服务端逐步核对并告诉别的窗口。`Q` 自动开到地图上选的点，`3` 把车叫过来。会碰到它的车流会淡出，和车流彼此之间一样。请 ATRI 上车由 `passenger.js` 负责，她真的坐下了才算成功；`app/home_truth.py` 每次都把她此刻真实的状态告诉模型，话和动作对不上就改正。

`rumble.js` 是手柄的全部震动：碰撞、路沿和落地、起步加速时轻轻几下、车和滑板车的路感（越快越密，柏油、石板、草地各不同）、铁轨接缝、近处驶过的电车、开门。每一下都很短，重的会盖过轻的；`0` 或 LT + B 开关。

### 住在这里的人

```mermaid
flowchart LR
    J["home/residents/*.json<br/>身世、性格、一天的安排，可以改"] --> RS["residents.js<br/>按日程过日子，一步一步走，远了坐电车"]
    PL["places.js<br/>真的能做的事，编好号"] --> RS
    RS --> RH["residents_home.js、homes.js<br/>自己的家：只有主人能用的东西，<br/>人来了门才开"]
    RS --> ME["meetings.js<br/>路上遇见：停下、转身、说几句"]
    RS --> DA["dates.js<br/>和你约好的时间地点"]
    HE["her_meets.js<br/>ATRI 什么时候能被叫住"] --> ME
    RS <-- "要想一想的时候才问" --> HR["app/home_residents.py<br/>决定、聊天、相遇"]
    HR --> RM["resident_model.py<br/>DeepSeek（modes 里的 cloud，或她正在用的云端模型）；<br/>没回答就先用 Gemini Helium，照样看得见"]
    HR --> MEM["resident_memory.py<br/>每人一个文件：data/home/residents/"]
    HR --> HP["happenings.py<br/>真的发生过的事，由程序记"]
    HP --> MEM
    HR --> NB["home_neighbours.py<br/>ATRI 那一边：三个人聊天、<br/>她记得遇见过谁"]
    EY["page/her_eyes.js<br/>从他们眼睛的位置画一张小图"] --> HR
    RS --> PA["page/residents.js、resident_body.js、resident_skin.js<br/>模型（绘制时把肤色统一到 ATRI 的色调）、气泡、聊天框"]
    PA --> CL["resident_cloth.js、resident_sway.js<br/>裙子和头发按布料的规律动"]
```

- **决定**：日程是底子，天气、心情、烟花、刚聊过的话会让他们改主意。模型只能从 `places.js` 里现在真的能做的事里挑一件，挑完照样一步一步走过去。次数有上限（`settings.json`），用量记在 `data/home/residents/usage.json`。用哪个模型在右键菜单「设置 → 居民模型」里选，默认 DeepSeek。没有网络或模型时按日程过，只是不能聊天。
- **散心**：`residents_whale.js` 让居民坐大肥鱼去小星球玩再回来，最多两人一起，想去的人可以叫上一位熟人。每个人爱去哪、为什么，写在自己文件的 `getaway` 里，会告诉模型；没有模型时，绷着或闷了也会想去。未满 15 岁的要有认识的大人一起。你和亚托莉在站牌等车时先让你们。
- **动手**（`acts.js`、`home_plan.py`），亚托莉和居民共用，照 [Mindcraft](https://github.com/mindcraft-bots/mindcraft) 的做法：几个动词（走到、用、拿、给、放下、做动作、换衣服、坐车、等、说），后面用自己的话写对象，到 `places.js` 里真有的东西中去找；一次最多写六步。一步做完才做下一步，结果或做不成的原因、这里有什么可以代替，都会告诉模型；一步失败，后面的就停。亚托莉会知道身边有什么、手里拿着什么。居民可以接着想好两件事，去找人时还能带样小东西。选项不再偷偷藏起来，只给提示（“你刚吃过”）。
- **一直在看**：人会自发做事，是因为眼睛耳朵一直有输入。`residents_senses.js`（居民）和 `her_senses.js`（ATRI）每一两秒在本地看一遍周围：路过什么、谁在旁边、天色、自己的身体，不问模型。看惯的不再注意，新鲜的、正合心意的才显眼：先是看一眼，再是路过时拐进去，攒多了才去问一次模型。最近注意到的几件事会附在每次提问里。
- **身体和心情**：`residents_feel.js` 给每个人（也给 ATRI）记着累、饿、闷、孤单、吵、绷着多久，按真正做的事涨落。`temper` 写着什么能让这个人放松、哪天休息，所以忙了一周，有人去逛街，有人去泡脚，没有模型时也一样。ATRI 的在 `home/her.json`。
- **说话**：`app/resident_manner.py` 按 `manner` 写的句子长短、累了或高兴时怎么变、从来不说什么来说话；聊久了会提醒一次，也不让几句话用同一个开头。
- **开口就能聊**：和对 ATRI 一样，站到谁旁边、面向谁，底下那一栏就换成谁的名字（`residents.js` 的 `beside`）：`LB` 或 `V` 直接说，`T` 或回车直接打字，走开就算结束。ATRI 也在旁边时，更朝着谁就是对谁说。`E`（手柄 X）不管搭话，只管门、座位和东西。一句话没说就走开的，不算聊过。
- **主动**：`app/resident_will.py` 给每人记着最多三件“心里的打算”（记忆里的“打算”），几天里一步步做下去；决定下一步去哪的同一次提问会推进它。`residents_will.js`：看见你时可能走过来先开口，带你去一个地方、你落后了就停下等，你沉默时多说一句。都有次数限制，不会缠人。
- **擦肩而过**：六个人散在这么大的城里，光靠碰运气几乎遇不到。`residents_paths.js`：你在街上走了一阵还没见到任何人时，离你最近的一位会把下一件事选在你附近几栋楼远的地方，走路过去；不会来找你，也没有任何提示（`cross_every_minutes`，0 为关）。
- **看到的东西**：想事情和聊天时看的是图片本身；同一次回答里顺带写一句画面里有什么（`app/resident_sight.py`，每人留最近五条），图片随后删掉。
- **做事的间隙**：`page/resident_alive.js`：小动作和眼神。模型用自己的话说想怎么动（`resident_choice.py`），`page/motions.js` 从大家都会的动作和各人自己录好的动作里找最接近的，提示词里没有动作清单；没有模型时用文件里的 `habits`；手臂按衣服的厚度让开身体。
- **举止**：`page/manner.js`，和 ATRI 共用：下一个小动作看习惯、心情、累不累、和你熟不熟、在哪里，也避开刚做过的；想事情、说话、听人说话时移开视线的时长和真人一样；会眨眼，表情慢慢浮现和退去，手势和表情跟着话的内容走；你做了什么，隔一到三秒会跟着做。依据的研究写在文件开头。
- **买来的身体**：居民文件里可以写 `needs`，缺了那个文件，这位居民就不出现。雪纺和姐姐库库的身体由 `pack_chiffon.js`（库库加 `--eku`）从旁边的换衣间做出来，只留在这台电脑上（`.gitignore`），还带着录好的动作（`page/resident_moves.js`：走、坐、说话和小动作）。她们的衣服就是换衣间里作者配好的整套，标签由打包时自动量出来（长短、袖子、颜色：`chiffon.closet.json`、`eku.closet.json`）。两人同住 3605，谁和谁同住写在 `page/tokyo_family.js` 的 `WITH`。居民在家时能看到整个衣柜（`residents_closet.js`），和“接下来做什么”一起决定穿哪件；没有模型时由 `residents_wardrobe.js` 挑。ATRI 的衣柜同样从 `life.js` 里读。她的声音和其他居民一样是用文字描述设计的，片段和她一起只留在这台电脑上。没有这些片段或没有 `voice` 时只有头顶的字。
- **声音**：`app/resident_voice.py` 只说对你说的话。引擎和 ATRI 的一样（`resident_gsv.py`，各用各的；两边最后一步“从符号到声音”在显存够时用显卡算，见 `voice_card.py`，其余用处理器；`voice_memory.py` 让权重只装一份，只听一次参考音频的模型用完就放掉，内存不到原来一半），音色来自 `home/residents/voices/` 里由 AI 按描述设计的参考音频，每人六种心情，按这句话的内容挑；说完先听一遍，漏字就重来。居民到齐 25 秒后就在后台把引擎全部备好（包括默念一句）；备好的音色存在 `models/voices/residents-gsv/ready`；第一句太长就从逗号处先开口。没有这个模型时用 Kokoro。`page/resident_voice.js` 放出来：两只耳朵一样，不分方向，离远了变小声。
- **记忆**：`memories.py` 是 ATRI 和每个居民共用的一种记忆，各有各的文件，互相看不见。一件事只有真的发生完才由程序记进 `happenings.py`，在场的人再各自记住自己的那一份；不在场的人只能听说。想起什么看当时的话、人、地点和天气，没有合适的就什么也不想起。改正过的旧说法不再用。
- **记忆的保护**：`memory_care.py` 每天给每个记忆文件留一份好的副本，文件坏了就用它恢复（你删掉的不会回来）；对话里找不到根据的“记忆”只算猜测或不记。`resident_talks.py`：一次对话在消化成记忆以前逐句留着，断网或中途关掉都不会丢，断多久都会等到能用时再消化。`safe_file.py`：聊天、记忆和状态先真正写到硬盘再换掉旧文件，突然断电时留下的不是旧的就是新的；读到断电弄坏的 `memory.md` 会从数据库重写，不会当成你删了记忆。夜里把说同一件事的几条合成一条。
- **上下文**：模型一次能看的有限，`context_fold.py` 让 ATRI 和居民都分层带着：是谁、此刻怎样、想起的记忆、早些时候聊过的备忘、最近的原话。最近的装不下时，每十句折成备忘，不再直接丢掉。
- **熟起来**：一开始是陌生人，不知道名字。一天只能近一点点，沉默和话少不扣分。
- **你的电脑**：塔楼公寓书桌上的显示器，坐下时显示这台电脑真实的桌面（`computer.js`、`page/computer.js`）。`app/screen_feed.py` 只在这段时间运行，复制 Home 不在的那块屏幕，只把变化的部分在 127.0.0.1 上发给知道口令的那一个页面。点一下（手柄按 `RT`），真实的鼠标键盘就到那块屏幕上，那里的窗口马上能打字；只用手柄也行，按键和 VR 里一样（`page/vr_desk.js`）。长按 Esc、按 `Menu` 或 Alt+Tab 切回 Home 就回来。指针和 Esc 单独走一条路，画面则由页面画完一批再要一批，所以页面再忙也不会把你关在里面。画面不保存，ATRI 和居民看到的屏幕是黑的。
- **住处**：塔楼高层（坐电梯）、研修生宿舍、开放走廊的公寓、和爸爸同住的一户建、你那间公寓楼上的粉色一层，各不一样（`page/tokyo_family*.js`、`tokyo_home_*.js`）。
- **衣服**：每人几套，`residents_wardrobe.js` 按季节、天气、地点和当时在做的事挑，不当着你的面换。衣服由 `dress_resident.py` 和 `clothes/` 裁出来（裙子：`clothes/skirt.py` 按腰臀量体并排褶，`skirt_art.py` 画布料和刺绣，明暗按同一组褶来；走动由 `resident_cloth.js` 管），原来的模型不动；只换图案的（如小涩的官方校服）用 `dye_resident.py`，形状一点不变。
- **走路**：`page/resident_gait.js`，屈膝、脚跟先着地，步子随快慢变长。
- **声音**：居民和居民、居民和 ATRI 之间只有气泡。ATRI 的声音只对你。
- Home 关着时什么也不发生；你在别的星球上时只是不画他们，他们照常过。时间跟电脑走，和你把天空调到几点无关。
- 地图上每个居民一直都有一块 Q 版漫画头像（`page/resident_faces.js`），在这颗星球的哪里就标在哪里，在家、睡着也标；在球背面时贴在边上。走路时一跳一跳，说话时有三个点，点一下就带路，人走远了路线跟着换。大地图旁边有一列全员名单（`Residents.crew`），写着人在哪颗星球、在做什么。没告诉过你名字的人，名单和提示里都不写名字。

### 窗口

窗口里看到的东西都是 `home/page/` 画的，世界里只有地面和看不见的障碍。星球是按需要搭的（`worlds.js`）：只有她、你或大肥鱼巴士在的那几颗真的在，人走了几秒后就拆掉（东京和京都例外：人在其中一颗上时两颗都留着，回程不用等），星球之间互相看不见，各有各的天空；只有在路上（大肥鱼巴士或新干线），身后那颗随距离淡去，快到时下一颗从黑暗里浮现（`apart.js`），所以星球再多也不多占内存。刚进来时，东京从你站的地方往外搭（`near_first.js`）：近处的和高过地平线的先到齐就开门，剩下的边走边补；哪块招牌归谁，`far.js` 事先记好了，所以补完还是同一座城。

```mermaid
flowchart LR
    SH["shapes.js<br/>造型工具，把东西贴着球面放好"] --> CR["crafts、sculpt、signs、shelters<br/>单车和雕像、人物造型、招牌、候车亭"]
    CR --> HM["props.js<br/>家：home_house、garden、swing_ride、shore、meadow、kite、mirror"]
    CR --> ST["stories.js<br/>另外六颗星球"]
    TW["town.js<br/>沿街一栋挨一栋排房子"] --> TK["东京（见下）"] --> ST
    TW --> BA["和平谷<br/>bamboo_town、noodles（鹅面馆）、<br/>bamboo_shops（武馆等）、bamboo_yard"] --> ST
    SG["比奇堡<br/>sponge、bikini_city（市区）、boatcar"] --> ST
    FB["friends、neighbours、mascots、kungfu、<br/>seafolk、fishfolk<br/>立体的邻居"] --> ST
    FR["far.js、各个 _far.js<br/>把背面和空处铺匀"] --> ST
    FR --> HM
    GR["ground.js<br/>地面"] --> ST
    HM --> WO["worlds.js<br/>哪颗星球现在真的在"]
    ST --> WO
    WO --> HJ["home.js<br/>镜头、输入"]
    SK["sky.js、heavens.js、skyline.js<br/>天空、云和东京远处的灰色楼群，过清晨、白天、黄昏、夜晚；钟点来自 world_clock.js"] --> HJ
    DL["doll.js、doll_her.js、doll_seasons.js<br/>她：3D 人偶和四季衣服<br/>her_motion.js：像人一样走、姿势之间慢慢过渡、站着坐着的小动作、会看你"] --> PE["people.js<br/>站、走、坐、拿东西、拥抱"] --> HJ
    BL["blocky.js<br/>你：方块人和皮肤"] --> PE
    WK["walk.js<br/>在球面上走、撞、爬、游"] --> SR["steer.js<br/>你的按键，把位置告诉世界"] --> HJ
    WH["whale.js<br/>大肥鱼巴士，绕开中间的星球"] --> HJ
    GL["globe.js、globe_art.js、globe_frame.js、globe_land.js、globe_flat.js、globe_signs.js<br/>左上角的玻璃地球，各星球真实地形画成东京那样的平涂色块，每个地点一个小图标；M 放大，点哪里就带你去哪里"] --> HJ
    GD["guide.js、guide_work.js、page/guide.js<br/>算出沿街的路，在真实路面上画成一道金色的光尘，走到就消失；<br/>进一个区时显示区名"] --> HJ
    GP["gamepad.js<br/>Xbox 手柄"] --> SR
    MA["manual.js<br/>齿轮、小工具下的按键提示、按键手册"] --> SR
    ME["measure.js<br/>你和她有多大：各一个数，所有星球通用；以路人为尺，一米 1.08 格"] --> PE
    TA["talk.js<br/>输入框、字幕"] --> HJ
    HJ --> IN["ink.js<br/>漫画画风：墨线、平涂、网点；来去的星球渐显渐隐"]
    LT["shine.js、cast.js<br/>跟着钟点走的太阳：暖面和冷面、光柱、<br/>灯的辉光、玻璃和水面的反光；<br/>身边一圈的影子，边缘散成网点"] --> IN
    BK["bake.js<br/>按画出来的形状算出：<br/>ground.bin 哪里能走、多高<br/>sight.bin 镜头看不穿哪里"] --> WK
    BK --> EY["eye.js<br/>镜头不穿墙"] --> HJ
    SO["solids.js、far.json<br/>哪里走不过去"] --> PLN["island.js、planets.js"]
```

东京是最大的一颗，分成十二个区，每个区在自己的一张平面图上设计：

```mermaid
flowchart LR
    MP["tokyo_map.js<br/>十二个区在球上的位置，和绕全球一圈的铁路"] --> SI["tokyo_sites.js<br/>每个区的街道、广场、名胜、店铺、人站在哪"]
    SI --> PN["tokyo_plan.js<br/>沿街排满房子（相邻不重样），再放路灯、树、<br/>街边小物、车站"]
    SI --> TG["tokyo_ground.js<br/>路面"]
    DR["画法：tokyo（木作）、tokyo_flank（店铺侧墙）、tokyo_old、tokyo_sights、<br/>tokyo_icons、tokyo_extra、tokyo_ads（招牌；统一派发店名，<br/>同一内容最多三块）、<br/>tokyo_modern（现代高楼、SHIBUYA SKY）、<br/>tokyo_hills（虎之门之丘）、akihabara、tokyo_rail"] --> PN
    BL["tokyo_blocks_fine、_busy、_calm<br/>每个区自己的楼：雅致、热闹、安静"] --> FC["tokyo_facades：哪个区的哪栋楼穿什么<br/>tokyo_tone：街面以上转冷色，窗子夜里内透<br/>tokyo_depths：核心商业区隔着玻璃看得见的房间<br/>tokyo_uppers：方正的楼层和平屋顶<br/>tokyo_trim：瓷砖缝、排气罩、管线和屋顶小物"] --> PN
    DS["tokyo_dress：量出每面外墙，分给<br/>tokyo_boards：热闹街区的巨幅海报、袖看板<br/>tokyo_blend：从店面往上一层层变冷的过渡"] --> PN
    LX["tokyo_dome：东京巨蛋，夜里打紫光<br/>tokyo_luxe：富人区名店楼、石凳、煤气灯<br/>tokyo_park：能走上屋顶的银座公园"] --> PN
    SHU["shuto：首都高，街道上面的第二层路面、匝道、走高架的路线（shuto_line：走向数据）<br/>tokyo_shuto：高架的样子（shuto_walls：隔音墙）；shuto_cars：高架上的其他车<br/>gado：上野那段高架底下的居酒屋"] --> PN
    HB["tokyo_hanabi_time、tokyo_hanabi<br/>隅田川花火大会，天黑就一直放"] --> PN
    SF["tokyo_street.js<br/>人行道上立着和铺着的东西"] --> PN
    WF["tokyo_wayfind.js<br/>蓝色路牌、车站出口牌、周边地图牌（按 E 看）"] --> PN
    CN["tokyo_corners.js<br/>交番、停车场、动物围栏、御朱印、车站便当、应季布置，<br/>和随钟点换摊的街角"] --> PN
    NK["tokyo_nooks.js、tokyo_nooks_art.js、tokyo_nooks_fine.js、<br/>tokyo_yongen.js、tokyo_stair.js<br/>藏在街角的彩蛋，不上地图也不立路牌：<br/>位置和互动；画法；走上红扶手石阶"] --> PN
    IN["能走进去的：tokyo_homes（你的公寓、侦探事务所）、<br/>tokyo_bigrooms、tokyo_rooms 和 tokyo_shops_play、_food、_town（33 种店铺）、tokyo_tanuki（深夜大卖场）、<br/>tokyo_family（谁的家在哪、能做什么）、tokyo_family_homes 和 tokyo_home_shibu、_vivi、_victoria、_maya、_chiffon（五位居民的家）、<br/>tokyo_mansion（塔楼公寓）、tokyo_livehouse、tokyo_cellarbar 和 tokyo_foodhall（从 tokyo_cellarway 的楼梯下去）、tokyo_todai（东大校园）、tokyo_hotel、tokyo_hotel_up（主题酒店，三层）"] --> PN
    PP["tokyo_people.js、folk/<br/>一百多张 2D 立绘，永远朝着你"] --> PN
    PP --> TR["train.js<br/>四列车，每站都停，车上有乘客"]
    MP --> TR
    TR --> STN["station.js<br/>报站是 ATRI 的声音，在车站附近才听得见"]
```

夜里的路灯、店铺和广场的光由 `tokyo_glow.js` 算成一张光照图，路面和靠近地面的东西都从它取光。`music.js` 从不静音：放完一首当前时段的曲子，就过渡到这颗星球全天都有的轻柔常驻曲（`Songs.base`）三到六分钟，再过渡到下一首（坐车、花火、Live 时不插）。路人、车流、店员和客人只存在于窗口里，不挡路：`tokyo_bustle.js` 负责放进去，`tokyo_figures.js` 剪出剪影，`tokyo_crowd.js` 让他们走（动作由显卡算；太近时只是灰色变淡，描边先退掉），`tokyo_roads.js` 把街道连成环线，`tokyo_autos.js` 按真实车型画出出租车、轻自动车、轿车、邮政车、货车和公交，`tokyo_traffic.js` 让它们沿环线开、在道口停车，`tokyo_manners.js` 事先排好谁先过，车和人的路线不相撞；人行道上的路人会放慢或停下让你先过，下雨走得快，夜里有人停下看烟花。算得久的部分烘焙在 `page/tokyo_plan.json`。远处由 `ink.js` 逐渐变淡，不做模糊。

铁路从各区之间穿过，把它们分成两排；橘猫巴士只走其中一排，所以两者不会相撞。立绘是同人图，仓库要保持私有。

### 京都和新干线

京都是东京的小邻居，宽度大约一半，四面同时是四个季节。

```mermaid
flowchart LR
    KM["kyoto_map.js、kyoto_land.js<br/>东西摆在哪，山、河、季节"] --> KY["kyoto.js"]
    KK["kyoto_kit.js<br/>屋顶、纸门、灯笼、门帘"] --> KH["kyoto_houses、kyoto_sights、kyoto_inside、kyoto_station、<br/>kyoto_maple（红叶亭和瀑布）、kyoto_gion（花见小路）、<br/>kyoto_market（有顶棚的商店街）"] --> KY
    KG["kyoto_ground、kyoto_green、kyoto_air<br/>石板路、树、天上飘的东西"] --> KY
    KF["kyoto_folk.js、kyoto_fox.js<br/>几个灰色路人、守神社的白狐"] --> KY
    KS["kyoto_spots.js<br/>在那里能做什么，两个家"] --> PLC["../seats.js、../uses.js、../kyoto_homes.js"]
    SK["shinkansen.js<br/>两列车，只由时间决定"] --> SC["shinkansen_car.js、bullet_model.js、shinkansen_station.js<br/>车、铁路、两边的站台；bullet_folk.js 是乘车的路人"]
    SK --> BR["../bullet_ride.js<br/>你和 ATRI：走着上车、走着下车"]
    SK --> RR["../residents_rail.js<br/>居民：走去站台、等车、坐车、逛逛、回家"]
```

两列车同时从两头出发，半路交会。离站后先绕东京飞一整圈（从楼顶上方过，按实际楼高绕开高塔），穿过星海，再绕京都一圈才落站；路变长，车速加快，全程还是 64 秒。站在城里看不到它从头顶绕过。站在一颗上看不到另一颗，也看不到铁路；路上离开的那颗随距离一点点淡去，快到时另一颗同样慢慢浮现（`apart.js`）；前面那颗要是还没搭好，就在车开的时候从站台往外搭。镜头近的时候坐在你的座位上，拉远就在车外跟着飞。店门口的帘子下沿要高过地板 1.6，不然谁都走不进去。

### 又大又不卡

一整座城很重，几处约定让它不拖垮显卡。影子（`cast.js`）是盖在画好的画面上的，材质都不用知道它，只算你身边 24 到 70 格：楼房一张深度图，走远了才重画；会动的一张。不该变暗的（屋里、会发光的）用 0.98 的不透明度画。街道、广场、斑马线放在一张数据表里交给路面着色器（`tokyo_ground.js` 的 `sheet`），绝不写进着色器代码：写进去 Windows 要编译几分钟，Edge 会当显卡死机而关掉它，窗口就黑了。`sight.js` 只提交镜头里看得见的楼、人和车，近的先画，路面最后画。近处细算、远处粗算：每种车有精细和简化两个模型，外形取自同一组轮廓线，22 格以内才用精细的；地平线以下的路人每 0.12 秒左右才算一次，走近就恢复每帧计算。招牌分成几张不超过 4096 的图，字体和图片到齐后只画一遍。显卡万一重启，`revive.js` 让页面回到白色开始画面，自己重新装载。画面的快慢由 `drowse.js` 定：你动手时（和之后 20 秒）、坐车时每秒六十张，之后三十张；几分钟没碰键盘、鼠标和手柄，再降到二十张、十六张（你在别的窗口做事时快三倍降下来），顺便把没人用的内存清掉，画质不变，处理器占用约减半；一碰就恢复，她说话、走近或你在车上时也不降。

镜头的远近由 `camera_ease.js` 决定：只有真正的墙和楼挡在中间才柔和地拉近，空出一会儿再慢慢退回；小东西和贴着走的墙不影响它，没有人操作时镜头不动。去东京的路上，`worlds.js` 在巴士飞行时就把楼、招牌和着色器一点点送进显卡，没备齐就在空中最多等六秒，不在落地那一帧卡住。

### 戴上头显

凡是要等的地方都长一个样（`wait.css`、`wait.js`）：灰底上三个白点，不用白底；在街上时是顶上一行字（`Wait.say`），气泡里只有三个点（`Wait.think`）。进门前 `vr_choice.js` 用 `choice.html` 问一句“平面 / VR”，它是从 `localhost` 来的框，浏览器当它是另一个网站，所以有自己的进程：一打开就在，后面搭城市时也不卡；手在上面动时世界先让路，最多 3.5 秒（`VrChoice.hold`）。头显和手柄都在时 VR 才亮，没有头显过一会儿自己进平面。她先自己进了世界、你后来才进：没头显直接进，有头显时选择页从两边滑进来盖住世界再问；出来再进会重新问（`VrChoice.door`）。VR 里是同一个世界、同一批人、同一套手柄操作；没戴头显时这些代码都不跑，着色器也一个不变。`vr.js` 管会话、你的头和防晕：只有你自己的头能动画面，右摇杆一次转 30 度，走动时边缘变暗（设置里能关），坐下、起身和瞬移都在黑里完成；城市搭好、脚下这颗星的材质编译完之前只显示一行字；别的星球的材质在后台编译，落地时不卡。在里面你身高 1.45 米，眼睛在 1.34 米。

流畅第一。`vr_stereo.js` 一次提交画两只眼：戴着头显时每次绘制都要两份，着色器末尾加几行，把第二份放到右眼看到的位置，CPU 只干一遍活。边缘由显卡抗锯齿（4 次采样）。`vr_ink.js` 用一遍全屏处理画墨线、雾、网点和灯光，全部从两眼中间和世界里的方向算，两眼看到的是同一个点，转头时不闪；不做红蓝错位、光束和湿地倒影。影子有：`vr_cast.js` 读 `cast.js` 的两张深度图，两只眼只算一次；忙的时候，走动的人的影子更新得慢一点。九格左右以内，圆的东西会变得更圆（`vr_round.js`）：后台线程（`vr_round_work.js`）把弯的边切细，方的、平的不动，退出 VR 就全部还原。汽车、自行车和人物不处理。来不及时自动降一点分辨率，最低 0.7。

`vr_hands.js` 把 Xbox 手柄或 Quest 自带的两个手柄变成 `gamepad.js` 认识的那一个。`vr_paint.js` 和 `vr_panels.js` 把网页上的东西（头顶的话、提示、信、按键手册、地图和旁边的居民名单）画进世界，直接画在最终画面上。`vr_safe.js` 让你走到人面前就停，头伸进墙里就变暗。`vr_eyes.js`：你看着谁的脸，谁就看向你真正的眼睛；有人刚问了你话，点头或摇头就是回答；ATRI 和居民共用一个模块。`vr_desk.js` 用手柄操作 3505 的电脑，画面只挂在你面前，不保存，也不给任何人。

### 时间、天气、季节

世界里的钟点默认跟电脑走。右上角的小太阳（`dial.js`，或 [ ] 键）可以拨动它，点一下或按 \ 回到现在；偏移只存在 `world_clock.js` 里，影响天色、灯光、店铺、花火和音乐。她的作息和她知道的时间都来自桌面端，始终是现实时间，拨了多少只会作为“看上去如此”告诉她。

东京有天气：`weather.js` 每三小时算一段（窗口和 node 算出来一样），`weather_show.js` 下雨下雪、撑伞、留出屋檐下的干地，`weather_cars.js` 让电车、橘猫巴士和摩天轮的车厢里不进雨雪，`ink.js` 画湿路面的倒影。`season.js` 按日期决定樱花、银杏、冬灯和广场上摆什么。白天的长短也照东京的日出日落（夏天七点天黑，冬天四点半）。十一个节日前后共六天，街灯之间挂起各自的装饰（`tokyo_feast.js`）；每月最后一个周六是花火大会，当晚满城放烟花。夏天的大雨会打雷（`thunder.js`）。手册的「设置」页可以换季节、换节日，或一键回到电脑日历；换了别的季节，天气也跟着那个季节，窗口会告诉 node。节日会换掉整座城：`tokyo_feast.js` 管路灯之间和灯脚下，`tokyo_feast_town.js` 管每栋房子的门面（按实际外形量出来，`Dress.front`）、有名字的店、车站、花坛、地面，以及每个区上空的一件大主景。`hanabi_grand.js` 是每月一次的花火大会：显卡上只放一份 1400 颗星的模板，每一发只是几个数字；`hanabi_sound.js` 让声音按距离晚到。`mist.js` 在画好的画面上铺一层层彩色雾，层间用网点过渡，也给人物一点街上的光。

### 声音

`street_sound.js` 是东京街上的声音（每个声音都从它真正的位置传来：左右前后分得清，越远越闷、回声越多，`Sound.at`；`near_sounds.js` 是驶过的电车和汽车；ATRI 和居民对你说的话、音乐除外）（过街提示音、弹珠店、便利店门铃、乌鸦、钟、道口、雨），全部现算，走近才听得见。`sound.js` 是总开关和音量（N 静音，− / = 或角落的滑条调音量），她说话、你按着麦克风时自动变轻；用别的窗口时先静音，约一秒后连声音设备也放开，蓝牙耳机可以去服务别的设备，回来再接上（这时她主动说的话只写不念）。`songs.js` 是曲谱：星球之间的路上（大肥鱼巴士和新干线全程）有一首柔和的，每颗星球早、中、晚各一首（B-612 只有一首）；每颗星球有自己的乐器、音阶和节奏，乐器在 `instruments.js`，全部用波形合成，不用下载；`music.js` 负责演奏。火车报站的语音在 `voice/`，来源写在 `voice/CREDITS.md`。声音在哪由 `sound_space.js` 统一处理：分左右，越远和越靠背后越闷，隔着房子会被挡住，回声和城市底噪从你四周四个固定方位传来（转头不跟着转），移动的声音平滑地滑过去。

### 改了星球以后

1. `cd home`，`npm run far`：重算障碍、地面和视线，约三分钟；只改了一颗可以 `node far.js tokyo`。店铺和人站在哪、京都有多高也一起算好写进 `page/laid.js`（由 `laid.js` 写），网页和程序每次启动就不用再算。
   东京本身由 `city.js` 预先建好，存在 `data/home/built`（城约 330 MB，每个季节或节日最多 280 MB）；`city_store.js` 用处理器的空闲时间补上缺的，交给 `page/built.js` 直接送进显卡，站在门口看得见的先送。相关文件一改，它会自己重建。换季节、换节日（`page/redress.js`）只在原地换第二份文件：先拿掉看不见的旧布置，再换你站的地方看得见的，最后补远处。窗口里出了错，`data/home/home.log` 里会有一行 `[page]`（上一次的在 `home.1.log`）。网页没打招呼（`/bye`）就没了，多半是内存用光，`features/home.py` 会重新打开窗口。
2. `npm run check`：检查每颗星球都能走遍、每个地方都到得了。
3. `node overlap.js tokyo`：找出互相插在一起的东西。
4. `node rehearse.js`：让她把会做的事都走一遍，看有没有哪里不是走过去的。
5. `far.json` 变了，就把 `server.js` 里的 `ISLAND` 加 1。

你和她说话不分远近，邻居听不见。邻居说的话走近才听得见；她也在旁边时，会记住听到的内容。

---

由 Yufeng1216 构思、取舍和验收，在 Claude Opus 5.6 与 Codex Astra 6.3 的协助下完成。
