# How the code fits together

[中文](ARCHITECTURE.zh-CN.md) · [Back to README](../README.md)

```mermaid
flowchart TD
    subgraph In["You"]
        P["iPhone page<br/>phone_web/"]
        M["microphone<br/>ears.py"]
        T["text box<br/>widgets.py"]
    end
    P -- "Cloudflare Tunnel<br/>tunnel.py" --> PS["phone.py<br/>pairing, audio"]
    PS --> PC["phone_call.py<br/>hold, resume, prompts,<br/>photos: phone_photo.py"]
    PC --> C["call.py<br/>listening: VAD + ASR"]
    M -- "voice chat" --> C
    C --> VC["voice_chat.py<br/>the call on the pet"]
    M -- "one sentence" --> G
    T --> G
    VC --> G(("gui.py<br/>AtriPet"))
    F["features/<br/>talks first, peeks, camera,<br/>browses, plays,<br/>goes home (see below)"] -- "Floor: may she speak?" --> G
    G --- MN["menus.py"]
    MN -- "记忆 → 她的心事" --> TV["thoughts_view.py<br/>see / delete her thoughts"]
    TV --- I["intentions.py<br/>data/intentions.json"]
    F -- "notes and brings up" --- I
    MN -- "设置 → 模式" --> MO["modes.py<br/>changes the model once she is done talking,<br/>goes back if it cannot"]
    PC -- "picked on the phone" --> MO
    B -- "switch_model" --> MO
    G --> B["brain.py<br/>LLM, memory, tools.py<br/>tools judged by your own words"]
    B -- "in a subscription mode:<br/>everything goes here" --> CM["cli_mode.py<br/>talk; diary and memory on the side;<br/>on failure DeepSeek for 10 minutes"]
    CM --> CB["cli_backend.py<br/>Claude Code, Codex, agy,<br/>their own tools off"]
    CB -- "tool calls<br/>pet_mcp.py" --> B
    F -- "peeking, camera<br/>(no peeking on phone calls)" --> SC["screen.py, camera.py<br/>window text, camera"]
    SC -- "screenshot, frame" --> VI["vision.py<br/>shrink, encode"]
    PC -- "phone photo" --> VI
    VI -- "pictures, this request only" --> B
    B -- "use_computer<br/>(only when you ask)" --> HA["hands.py<br/>look, act, look again;<br/>risky steps ask you"]
    HA --> DT["desktop.py<br/>programs, numbered screenshot,<br/>mouse and keys"]
    B -- "your words saved at once,<br/>her reply when done; no pictures" --> H["data/history.json"]
    B -- "cleared on quit, then diary and memory;<br/>the rest at the next start" --> LS["last_session.py<br/>data/last_session.json"]
    B -- "sentence by sentence" --> V["voice.py<br/>Genie-TTS"]
    B -- "expression and action tags" --> L["Live2D<br/>motions.py, reactions.py"]
    L -- "changing clothes" --> SM["smoke.py<br/>cartoon puff, changes while hidden"]
    V --> PB["playback.py"]
    PB --> S["speakers"]
    PB -- "on a phone call" --> PH["the phone<br/>via phone.py"]
```

`gui.py` only wires the parts together; each part above is its own module in `app/`. Every call turn's timing is logged to `data/latency_log.txt`.

## Home

After you have left her alone for long (`home_after_minutes`, 45 by default), or when you click 进入 Home:

```mermaid
flowchart TD
    Q["left alone for long"] --> H
    E["menu: 进入 Home,<br/>or tell her you want to visit"] --> H["features/home.py<br/>when she goes and comes back"]
    H -- "becomes a small icon" --> IC["home_icon.py<br/>click: she is back"]
    H <-- "lines of JSON" --> W["home_world.py<br/>starts the world and its window"]
    W --> N["home/main.js"]
    N --> SV["server.js<br/>Minecraft 1.19 server, this computer only"]
    N --> BD["body.js, life.js<br/>her body and what she can do"]
    N --> GU["guest.js<br/>you, walking in: no Minecraft player, only where you are"]
    N --> VW["view.js, page/<br/>the window: bends the flat world into six planets"]
    SV --- IS["island.js, planets.js<br/>the ground, and unseen barriers"]
    H -- "what next? letters, pictures,<br/>answers to neighbours" --> PL["home_plan.py<br/>the story, the choices, habits"]
    PL <-- "the chosen model" --> B["brain.py"]
    H --- LF["home_life.py<br/>dress, picture, letters, notebook"]
    VW -- "your typing, the microphone" --> H
    H -- "the same conversation as on the desktop" --> G["gui.py"]
    GU -- "they speak when you come close, fixed lines only" --> NP["npcs.json<br/>five neighbours"]
    GU -- "whale stop" --> BU["bus.js<br/>the one whale bus: she rides, you ride, or both"]
    BD --> BU
    H --- CO["home_company.py<br/>which planet you are on, whether she is beside you"]
    CO --> PL
```

While you have not walked in you only watch: there is no input bar, and she goes on talking to herself and visiting other planets. Once you are in, the bar is there; sometimes she follows you, sometimes not, and the two of you can be on different planets. What you say there goes into the same history as on the desktop.

The six planets: 萝卜星 (her home), B-612, 比奇堡, 双日星, 东京 and 和平谷. The names are written only in `home/page/planet.js`; her story (`home_plan.py`) reads them from there.

All one sees in the window is drawn by `home/page/`; the world itself has only the ground and unseen barriers:

```mermaid
flowchart LR
    SH["shapes.js<br/>the drawing kit, lays things on the ball"] --> HM["props.js<br/>home: home_house, garden, shore, meadow, kite"]
    SH --> ST["stories.js<br/>the other five: a front file and a _far file each"]
    TW["town.js<br/>lines the streets with houses, wall to wall"] --> TP["tokyo_plan, tokyo_sights, bamboo_town<br/>streets, sights and the temple of 东京 and 和平谷"] --> ST
    FR["far.js<br/>spreads things evenly over the rest"] --> ST
    FR --> HM
    GR["ground.js<br/>the ground"] --> ST
    SK["sky.js, heavens.js<br/>each planet's own sky: dawn, day, dusk and night by the computer's clock"] --> HJ["home.js<br/>camera, input"]
    DL["doll.js, doll_her.js<br/>her: a 3D doll"] --> PE["people.js<br/>stand, walk, sit, hold things"] --> HJ
    BL["blocky.js<br/>you: a block figure and its skin"] --> PE
    WK["walk.js<br/>walking, bumping, climbing, swimming on the ball"] --> SR["steer.js<br/>your keys; tells the world where you are"] --> HJ
    HM --> HJ
    ST --> HJ
    TB["tabby.js<br/>the tabby bus, a bus whose place depends on the time only"] --> ST
    HJ --> IN["ink.js<br/>the comic look: ink lines, flat light, dots; other planets only as shapes of one colour"]
    WH["whale.js<br/>the whale bus, round whatever is between"] --> HJ
    SO["solids.js, far.json<br/>where one cannot walk"] --> EY["eye.js<br/>keeps the camera out of walls"] --> HJ
    SO --> PLN["island.js, planets.js"]
    BK["bake.js, ground.bin<br/>how high each bit of a ball is, and whether one can stand there"] --> WK
    BK --> EY
```

After changing what stands on a planet: `cd home`, `npm run far` (works out the barriers and the ground, one thread per planet, about a minute and a half), `npm run check` (every planet can be walked all round), and raise `ISLAND` in `server.js`.

You and she hear each other at any distance; the neighbours never hear you. What they say is heard only close by, and she remembers it when she stands there too.
