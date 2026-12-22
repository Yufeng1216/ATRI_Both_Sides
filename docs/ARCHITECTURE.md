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
    F["features/<br/>talks first, peeks, camera,<br/>browses, plays"] -- "Floor: may she speak?" --> G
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
