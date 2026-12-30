# How the code fits together

[中文](ARCHITECTURE.zh-CN.md) · [Back to README](../README.md)

## How it runs

There are two halves, with one ATRI, one conversation and one memory between them:

- **This side, the desktop**: a Python program (`app/`) that draws her on your desktop with PyQt5 and Live2D.
- **The other side, Home**: a 3D world (`home/`) made of Node.js, a Minecraft server for this computer only, and an Edge window. It does not run until somebody goes there.

**When you say something**

1. Typed words go straight on; spoken ones are turned into text on this computer by SenseVoice.
2. `brain.py` puts together her persona, what she remembers, the latest conversation and your words, and hands them to the chosen model: local Ollama, a cloud API, or a subscription's command line.
3. The model may call tools, such as the weather, a look at the screen or opening a program, and goes on with what they bring. A call that the model writes as plain text is taken for a call as well, never shown or read aloud (`spoken_calls.py`).
4. The reply is cut into sentences while it is written: Genie-TTS speaks them one by one, and the tags in them become expressions and gestures.
5. The exchange is saved to the history; every few turns what is worth keeping goes into her long-term memory.

**When you enter Home**

1. The desktop program starts `home/main.js`, which starts the Minecraft server and opens the window. She walks in from the desktop.
2. The server only keeps the ground and what is in the way; the planets, cities and people you see are drawn by the page with three.js.
3. What she and the residents do next is picked by a model from what can really be done at that moment; how to walk there is worked out by the program.
4. Close the window and she may stay inside; quit the program and the world stops.

**Where things are**

| Place | What |
|---|---|
| `app/` | the desktop program. `gui.py` is the way in, `features/` what she does of her own accord |
| `home/` | the other side. `*.js` are the rules of the world, `page/` what the window shows, `residents/` the residents |
| `personas/` | who she is; edit and restart |
| `ollama/` | recipes for the local models |
| `assets/` | the Live2D model and icons |
| `tests/` | the tests: `venv\Scripts\python -m unittest discover tests` |
| `config.yaml` | your settings, copied from `config.example.yaml` |
| `data/` | all that comes with use: conversation, memory, logs, and the server of Home |
| `onnx_model/`, `ref/`, `models/`, `GenieData/` | models for her voice and hearing, yours or fetched by setup |

The last three rows are not in the repository. What follows is the detail of each part, to look up when needed.

## The desktop

```mermaid
flowchart TD
    subgraph In["You"]
        P["phone page<br/>phone_web/"]
        M["microphone<br/>ears.py"]
        T["text box<br/>widgets.py"]
    end
    P -- "Cloudflare Tunnel<br/>tunnel.py" --> PS["phone.py<br/>pairing, audio"]
    PS --> PC["phone_call.py<br/>hold, resume, prompts,<br/>photos: phone_photo.py<br/>off while you are in Home"]
    PC --> C["call.py<br/>listening: VAD + ASR"]
    M -- "voice chat" --> C
    C --> VC["voice_chat.py<br/>the call on the desktop"]
    M -- "one sentence" --> G
    T --> G
    VC --> G(("gui.py<br/>Atri"))
    F["features/<br/>talks first, peeks, camera,<br/>browses, plays,<br/>goes home (see below)"] -- "Floor: may she speak?" --> G
    G --- MN["menus.py"]
    MN -- "记忆 → 她的记忆" --> TV["memory_view.py<br/>about you, experiences, thoughts:<br/>see, correct, delete"]
    TV --- HM["her_memory.py, memories.py<br/>data/memory.db, readable: data/memory.md"]
    HM --- B
    TV --- I["intentions.py<br/>data/intentions.json"]
    F -- "notes and brings up" --- I
    MN -- "设置 → 模式" --> MO["modes.py<br/>changes the model once she is done talking,<br/>goes back if it cannot"]
    PC -- "picked on the phone" --> MO
    B -- "switch_model" --> MO
    G --> B["brain.py<br/>LLM, memory, tools.py<br/>tools judged by your own words<br/>reply_length.py: how long she talks this time"]
    B -- "in a subscription mode:<br/>everything goes here" --> CM["cli_mode.py<br/>talk; memory on the side;<br/>on failure DeepSeek for 10 minutes"]
    CM --> CB["cli_backend.py<br/>Claude Code, Codex, agy,<br/>their own tools off"]
    CB -- "tool calls<br/>atri_mcp.py" --> B
    CB -- "agy, once there is a picture<br/>(yours or a tool's)" --> AP["agy_pictures.py, agy_acp.py<br/>pictures over ACP, her own tools only"]
    AP -- "tool calls" --> B
    AP -- "after the reply: a few words of what was on it,<br/>then the picture is deleted" --> PN["picture_notes.py"]
    PN --> H
    F -- "peeking, camera<br/>(no peeking on phone calls)" --> SC["screen.py, camera.py<br/>window text, camera"]
    SC -- "screenshot, frame" --> VI["vision.py<br/>shrink, encode"]
    PC -- "phone photo" --> VI
    VI -- "pictures, this request only" --> B
    B -- "use_computer<br/>(only when you ask)" --> HA["hands.py<br/>look, act, look again;<br/>risky steps ask you"]
    HA --> DT["desktop.py<br/>programs, numbered screenshot,<br/>mouse and keys"]
    ST["status.py<br/>how it is with her now: where, doing what, wearing what;<br/>kept by the program, not by the model"] -- "goes right after your words" --> B
    AD["at_desk.py<br/>peeking, camera, games: only on the desktop,<br/>not while she is in Home"] --- B
    B -- "your words saved at once,<br/>her reply when done; of pictures only the words" --> H["data/history.json"]
    B -- "cleared on quit, then into her memory;<br/>the rest at the next start" --> LS["last_session.py<br/>data/last_session.json"]
    B -- "sentence by sentence" --> V["voice.py · voice_steps.py<br/>Genie-TTS"]
    B -- "expression and action tags" --> L["Live2D<br/>motions.py, reactions.py"]
    L -- "changing clothes" --> SM["smoke.py<br/>cartoon puff, changes while hidden"]
    V --> PB["playback.py"]
    PB --> SUB["subtitles.py"]
    PB --> S["speakers"]
    PB -- "on a phone call" --> PH["the phone<br/>via phone.py"]
```

**Her 3D model has a place of its own: `home/page/her/`.** The desktop and Home read the same files from there. `which.json` names the models in order, and the first whose files are there it is: the author's own (`atri`, not included, see [ASSETS.md](../ASSETS.md)), else the doll (`doll`), which is part of this repository. To put in another, pack it, write its name first in `which.json`, and that is all; [the notes in that folder](../home/page/her/说明.md) say how. `<id>.json` lists the clothes, actions, angles and faces a model has; what she is told follows that list, and nothing in the code knows which model it is.

The right-click menu (`menus.py`) has three parts: what you do with her now; clothes, looks, company, memory, the clipboard and the settings; hiding and leaving. A full cupboard is sorted by occasion (`outfits.shelves`). In either form she changes by the clock: something for the night at 23, what she wears by day at 7; if she was off then, she makes up for it at the next start, and what you choose in between stays (`form.py`).

On the desktop, right-click → 样子 (`form.py`) changes between Live2D (as long as nothing else is chosen) and 3D; it is remembered. Everything else is the same for either: voice, faces, touches, clothes, games. `motions.py` and `outfits.py` answer for the body she has now; a name only the other body knows becomes the nearest thing here. `body3d/` is read only when 3D is chosen: `pack.py` finds and reads the model, `rig.py` bones and springs of hair and hems, `body.py` which motion, where she faces and what her face does, `acts.py` the actions (small moves of its own, clips and angles from the model's list), `draw.py` the picture, `arms.py` the way of her arms round her body, `stance.py` her legs together and straight where a motion was recorded with them apart, `stroll.py` her ways about the desktop (across the screens, up onto the edge of a window to sit there, to the mouse, to poke the side of a window; set down on an edge she sits, and she goes along when the window is moved), `ledges.py` where the windows are (only that: not what is in them, and none is ever moved), `avatar.py` ties them to the window. When she goes where, on which window she sits, whether a friend comes, and which small movements she makes in between and how often, is up to her; the program only carries it out. `desk_life.py` tells her model the time, her mood, what you are at, what she did last and what is possible just now, and she thinks out how she feels, a few small movements that go with it, and up to six things with the minutes between them (or nothing at all): one question in 25 minutes at most, none while you are away from the computer, and without an answer she goes on as she was. While she is in Home all of this rests: there `home_plan.py` and her tool decide, what only the desktop has (walks on the screen, friends, that wardrobe) is not offered to her and nothing of it waits for her return, and back on the desktop she thinks anew. Until her first one the small movements are habits (`motions.py`); breathing, blinking and the first start when she is touched always belong to the program. As Live2D, or with 自己在屏幕上走动 switched off, she keeps her place and nobody comes; the rest is the same. What did not work out she is told, and why. Ask her to go somewhere or to call somebody, and it happens if she writes the tag in her answer. A friend from Home (Chiffon or Eku, if their files are here) then drops in for five to fifteen seconds as an action like any other: hand in hand for a little dance, a pat on her head, a high five. `duet.py` says where both are and what their hands do, `friends.py` who there is and what she wears, another thing for the season each time, `reach.py` brings a hand to a spot; both are painted in one picture, and her window has room for two meanwhile. While that window changes its size a still picture of her stands in (`stand_in.py`), so that nobody leaps aside. In either form one action goes straight over into the next: it begins from the pose she has at that moment and the speed she has in it (`Glide` in `motions.py`), usually within about half a second and without standing straight in between; only when nothing follows does she go back to rest. In 3D the next one begins once the one before has been seen for 1.6 seconds, `arms.py` holds an arm out on the way where it would go through her, and from the ground she gets up first for a hop or a walk. If the model cannot be read or drawn, she is Live2D again and the history window says why. In Home, `her_models.js` finds the model, `her_wardrobe.js` chooses what she wears, `page/her_body.js` draws it; the doll is drawn there by the code it comes from (`doll.js`), and `pack_doll.js` turns that code into files for the desktop.

`gui.py` only wires the parts together; each part above is its own module in `app/`. Every call turn's timing is logged to `data/latency_log.txt`. `genie_data.py` fetches what the voice needs during setup; `convert_voice.py` turns a GPT-SoVITS voice into the form she speaks with; `moved.py` keeps everything starting after the folder has been moved.

The window's thread never waits for anybody: writing to Home (`pipe.py`, `home/tell.js`) and opening or closing the speaker and the microphone (`speaker.py`) happen in threads of their own, so one side that hangs does not hold up the other. Should she stand still all the same, `heartbeat.py` writes to `data/hang.log` where every thread was; and once 退出 is chosen the program ends within a good minute, whatever hangs.

## Home

After you have left her alone for long (`home_after_minutes`, 45 by default), or when you click 进入 Home:

```mermaid
flowchart TD
    Q["left alone for long"] --> H
    E["menu: 进入 Home,<br/>or tell her you want to visit"] --> H["features/home.py<br/>when she goes and comes back"]
    H -- "you closed the window, she is still in there" --> IC["home_icon.py<br/>a small icon on the desktop; click: she is back,<br/>right-click: 进入世界, 退出"]
    H <-- "lines of JSON" --> W["home_world.py<br/>starts the world and its window<br/>(browser.py: the same window, also when Edge starts itself anew;<br/>quiet_window.py: without the browser's Esc note;<br/>taskbar.py: one icon of hers in the taskbar, from start to end)"]
    W --> N["home/main.js"]
    N --> SV["server.js<br/>Minecraft 1.19 server, this computer only"]
    N --> BD["body.js, life.js<br/>her body and what she can do"]
    N --> GU["guest.js<br/>you, walking in: no Minecraft player, only where you are"]
    N --> VW["view.js, page/<br/>the window: bends the flat world into seven planets"]
    SV --- IS["island.js, planets.js<br/>the ground, and unseen barriers"]
    H -- "what next? letters, pictures,<br/>answers to neighbours" --> PL["home_plan.py<br/>the story, the choices, habits"]
    PL <-- "the chosen model" --> B["brain.py"]
    H --- PA["home_pace.py<br/>how long she rests between two things"]
    H --- LF["home_life.py<br/>dress, picture, letters, notebook"]
    VW -- "your typing, the microphone" --> H
    H -- "only the conversation and memory are shared,<br/>voice chat and microphone end at the door" --> G["gui.py"]
    GU -- "they speak when you come close, fixed lines only" --> NP["npcs.json<br/>the neighbours of every planet"]
    GU -- "bus shelter" --> BU["bus.js<br/>the one whale bus: she rides, you ride, or both"]
    BD --> BU
    H --- CO["home_company.py<br/>which planet you are on, whether she is beside you"]
    CO --> PL
    VW -- "she wants to see what is before her" --> EY["home_eyes.py, her_eyes.js<br/>one picture from where she stands, for the model; not kept"]
    EY --> B
    H --> SA["status.py<br/>how it is with her now"]
```

All keys are in the book under the gear, top right in Home (`/`, or `Menu` on a pad; `page/manual.js` + `page/manual.css`; the line one types in wears the same look, `page/talk.css`), for the device in your hands. The rule: a pad alone does for everything; with a resident `LB` speaks and `B` leaves.

Keys: `Shift` run, `E` use things and doors, `Q` pat her head, `F` hug, `H` puts the map away (with the mouse freed by `Esc`, a click on a place of the little map shows the way there, dragging turns it), `N` mute, `-` `=` volume. Xbox controller (`gamepad.js`): left stick walks, pressed runs, right stick looks, A jump, X use, Y pat, B hug, View map, Menu all buttons; the hints on screen follow.

While you have not walked in you only watch: there is no input bar, and she goes on talking to herself and visiting other planets. `hush.js`: while you two talk, and for a while after, she does not start by herself; between two words to herself lie some minutes, and while you lie asleep she makes no sound. Nobody makes her talk: with `silence.py` she and the residents may answer with a gesture or a face alone, which `page/gestures.js` shows in Home. `passing.py` tells her how time goes by: since when she is there, how long you two have been silent, how long you slept. Once you are in, the bar and the subtitles are there; sometimes she follows you, sometimes not, and the two of you can be on different planets. What you say there goes into the same history as on the desktop. Beyond the conversation and her memory the two sides leave each other alone: a voice chat or the microphone stays where it was opened and ends when you walk in or out, and so does what she was just saying.

The seven planets: 萝卜星 (her home), B-612, 比奇堡, 双日星, 东京 (with your flat), 京都 beside it and 和平谷. The names are written only in `home/page/planet.js`; her story (`home_plan.py`) reads them from there.

### What she and you can do

```mermaid
flowchart LR
    BD["body.js<br/>her body: she gets about on foot only"] --> RT["route.js<br/>finds the way round things"]
    BD --> LI["life.js, outings.js<br/>how each thing the model chose is done"]
    BD --> ID["idle.js<br/>between two things: stays, looks round"]
    GU["guest.js<br/>you: walk, run, sit, use, ride"]
    SE["seats.js<br/>where one can sit or lie"] --> LI
    US["uses.js<br/>small things of a few seconds: snacks, capsules, claw machine..."] --> LI
    SE --> GU
    US --> GU
    GU --> TO["touch.js, page/embrace.js<br/>pat her head (Q), hug her (F), sitting or lying too; she comes for a hug too<br/>the small words then: the desktop says them in her voice (voice.murmur) as they are shown"]
    BD --> TO
    GU --> DO["page/doors.js<br/>the doors of both homes; a shut one is really in the way"]
    BD --> DO
    GU --> LO["page/lookout.js<br/>glass lift and roof of SHIBUYA SKY"]
    BD --> RO["roof.js<br/>how she gets up there and down"] --> LO
    BD --> PR["private.js<br/>the theme hotel and the bar are for you only, she waits at the door"]
    BD --> LF["page/storeys.js, page/cellars.js, levels.js<br/>lifts (page/lift_ride.js: their doors and the ride) and upper storeys, rooms under the streets, and how she gets there on foot"]
    BD --> NE["nearby.js<br/>where she is and who is about, in names"]
    SP["page/spots.js, tokyo_sites.js<br/>where things stand"] --> SE
    SP --> US
```

What runs by the clock (the tabby bus `tabby.js`, Tokyo's trains `train.js`, the big wheel `wheel.js`, the lift `lookout.js`) has a place that depends on the time only. The world and the window work it out alike, so nobody has to tell the other.

What you can take along is in `page/carry.js`: 1 an umbrella (it opens by itself in rain and snow), 2 a kick scooter; both are made to the block figure and shrink with it (`measure.js`).

Your own car (Tokyo) is a handful of small modules. `car.js` in `home/` keeps where it stands: in the street by 向日葵庄 whenever Home opens, after that wherever you left it, until Home closes; it is an obstacle for whoever walks (`Walk.block`). In the window `car_drive.js` is the driving itself (both pedals linear, a body stopped by the ground picture, a way through the street graph of `tokyo_roads.js`, a pilot that keeps left, gives way to people and cars, waits for trains, and turns round by searching forward and back moves), `car_model.js` the car, `car_frame.js` its posts, window sills and small wing, `car_cabin.js` its inside, `car_paint.js` its lacquer, drawn as in a comic, `car_lamps.js` its light, `car_sound.js` its sound, `car_horn.js` the horn (as long as you hold it; whoever is crossing before you hurries), `car_rear.js` the small picture of what is behind on the screen while it is in R, `car_mirrors.js` the two mirrors (one more picture of what is behind, some ten a second, only from the driver's seat); both pictures are drawn in pieces, one with each frame (`piecemeal.js`), so that driving backwards stays smooth, `car.js` the wheel, camera, screen, sound and map mark. The window drives; the server checks each step and tells the others. `Q` drives to the spot chosen on the map, `3` calls the car to you. Traffic that would touch it fades, as it does among itself. Asking ATRI in is the work of `passenger.js`: it counts only once she really sits there; `app/home_truth.py` tells the model each time what is really so with her, and puts right words that do not match deeds.

`rumble.js` is all the pad lets you feel: knocks, kerbs and landings, soft beats while the engine pulls, ticks of the road for car and scooter (closer together when faster, different on tar, slabs and grass), rail joints, a passing train, doors. Every pulse is short and a stronger one replaces a weaker; `0` or LT + B turns it off.

### The people who live here

```mermaid
flowchart LR
    J["home/residents/*.json<br/>past, character, the day; yours to edit"] --> RS["residents.js<br/>they live by their day, walk every step, take the train when it is far"]
    PL["places.js<br/>what can really be done, by number"] --> RS
    RS --> RH["residents_home.js, homes.js<br/>a home of their own: things only its owner uses,<br/>a door that opens for them"]
    RS --> ME["meetings.js<br/>two come by each other: they stop, turn, say a few words"]
    RS --> DA["dates.js<br/>a time and place agreed with you"]
    HE["her_meets.js<br/>when ATRI may be stopped"] --> ME
    RS <-- "asked only when there is something to think about" --> HR["app/home_residents.py<br/>deciding, talking, meeting"]
    HR --> RM["resident_model.py<br/>DeepSeek (modes: cloud, or the cloud model she runs on);<br/>Gemini Helium for a while when it does not answer,<br/>with the same pictures"]
    HR --> MEM["resident_memory.py<br/>a file each: data/home/residents/"]
    HR --> HP["happenings.py<br/>what really happened, written by the program"]
    HP --> MEM
    HR --> NB["home_neighbours.py<br/>ATRI's side: a talk of three,<br/>whom she remembers having met"]
    EY["page/her_eyes.js<br/>a small picture from where their eyes are"] --> HR
    RS --> PA["page/residents.js, resident_body.js, resident_skin.js<br/>models (all skins led to ATRI's tone as they are drawn), bubbles, the talk box"]
    PA --> CL["resident_cloth.js, resident_sway.js<br/>skirts and hair move as cloth does"]
```

- **Deciding**: the day in their file is the ground; weather, mood, fireworks or something just said can change their mind. The model may only pick one of the things in `places.js` that can really be done now, and they still walk there. How often is limited (`settings.json`), the use is counted in `data/home/residents/usage.json`. Without a network or a model they keep to their day and only cannot talk.
- **Getting away**: `residents_whale.js` takes residents on the whale bus to the small planets and back, two at most: whoever thinks of it may ask one they know along. Where each likes to go, and why, is `getaway` in their file; the model is told, and without one the wish comes when they are strained or bored. Whoever is under 15 rides only with an adult they know. You and ATRI go first when you wait at the stop.
- **Hands** (`acts.js`, `home_plan.py`), for ATRI and, as far as they need it, the residents, after [Mindcraft](https://github.com/mindcraft-bots/mindcraft): a few verbs (go, use, take, give, put, act, wear, ride, wait, say), each with a word for what is meant, found among the things of `places.js`; up to six steps in one call. One step at a time; what came of it, or why it did not work and what there is instead, goes back to the model. A failed step ends the plan. ATRI is told what is around her and what she holds. Residents name up to two more things to do after the first, and something to bring to whoever they visit. Nothing is hidden from the list any more, a hint ("you have just eaten") does it.
- **Always looking**: people do things unasked because something keeps coming in through their eyes and ears. `residents_senses.js` (the residents) and `her_senses.js` (ATRI) take in what is around every second or two, locally, without a model: what they pass, who is near, the light, their own body. What is always there is no longer noticed; what is new or just what they longed for stands out: a glance, then a stop on the way, and only when much has come together is the model asked. The last things noticed go along with every question.
- **Body and mood**: `residents_feel.js` keeps how tired, hungry, bored, lonely, wound up or fed up with noise each of them is (ATRI too), by what they really do. `temper` says what lets them breathe and which days are off, so after a full week one goes to the shops and another to a footbath, also without a model. ATRI's is in `home/her.json`.
- **How they talk**: `app/resident_manner.py` goes by `manner`: how long their sentences are, what being tired or glad does to them, what they never say. In a long talk it reminds them once in a while, and keeps them from opening every line the same way.
- **Speak and they listen**: as with ATRI, stand by somebody and look at them, and the line below bears their name (`beside` in `residents.js`): `LB` or `V` speaks, `T` or Enter types, walking away ends it. With ATRI there too, it is whom you face more. `E` (X on a pad) has nothing to do with talking, it is for doors, seats and things. Who leaves without a word has not talked.
- **Of their own accord**: `app/resident_will.py` keeps up to three wants of each (memories of the kind 打算) that they carry on with over the days; the same question that decides what comes next moves them on. `residents_will.js`: when you come into sight they may walk over and speak first, lead you somewhere and wait when you fall behind, or say one more thing when you are silent. All of it is limited, so nobody is pestered.
- **Crossing paths**: six people hardly ever meet you by chance in so large a town. `residents_paths.js`: when you have been out on foot for a while without seeing anybody, the nearest one takes a place a few houses from you as the next thing to do and walks there; they do not come to you and nothing says so (`cross_every_minutes`, 0: off).
- **What they saw**: they think and talk with the picture itself; with the same answer they write one line of what was on it (`app/resident_sight.py`, the last five stay with them), and the picture is deleted.
- **Between deeds**: `page/resident_alive.js`: small acts and glances. The model says in its own words what they do (`resident_choice.py`), and `page/motions.js` finds the motion that comes nearest, among what everybody can do and somebody's own recordings; no list of them stands in a prompt. `habits` in their file stand in for it; arms keep off by the thickness of what they wear.
- **Manner**: `page/manner.js`, shared with ATRI: which small act comes next (habits, mood, tiredness, how well they know you, where they are, not what they just did), eyes that look away while thinking, talking and listening for as long as people's do, blinks, looks that come and go softly, hands and face that go with the words, and doing after you what you did a second or three later. The studies it goes by are named at its top.
- **A bought body**: a resident file may name a file it `needs`; without it that resident is not there. Chiffon's and her elder sister Eku's are made by `pack_chiffon.js` (`--eku` for Eku) from the closet beside this project and stay on this computer (`.gitignore`), with their recorded motions (`page/resident_moves.js`: walking, sitting, talking, the small acts). Their clothes are the sets of the closet as their makers put them together, labelled by the packing itself (length, sleeves, colours: `chiffon.closet.json`, `eku.closet.json`). The two share flat 3605; who lives with whom is `WITH` in `page/tokyo_family.js`. At home a resident sees the whole cupboard as it is (`residents_closet.js`) and chooses, with the same question that asks what to do next; without a model `residents_wardrobe.js` chooses. ATRI's cupboard is read from `life.js` in the same way. Her voice was designed from a description like the others'; its clips stay on this computer with her. Without them, or without a `voice`, there are only words over the head.
- **Voice**: `app/resident_voice.py` speaks only what is said to you. The engine is the same as ATRI's (`resident_gsv.py`, an instance of its own; for both the last step, from signs to sound, is worked out on the graphics card if there is room, `voice_card.py`, all else on the processor; `voice_memory.py` loads the weights once instead of several times over and lets go of what is needed only to hear a clip once, less than half the memory); each voice comes from clips in `home/residents/voices/`, designed by an AI from a description, in six moods picked by the words of a line. Every sentence is listened to before it is played and made again if words are missing. All is loaded 25 s after they are there, a word said to nobody included; a clip made ready is kept in `models/voices/residents-gsv/ready`; a long first sentence begins at its comma. Without that model Kokoro speaks; `page/resident_voice.js` plays it, the same in both ears, softer further off.
- **Memory**: `memories.py` is one kind of memory for ATRI and every resident, each in a file of their own that nobody else reads. Only what is really over is written down (`happenings.py`), by the program; those who were there then keep their own view of it, the others can only hear of it. What comes to mind depends on the words, the person, the place and the weather, and is nothing when nothing fits. What has been put right is not used again.
- **Looking after memory**: `memory_care.py` keeps yesterday's good copy of each memory file and puts it back when the file is damaged (what you deleted stays deleted); a "memory" that cannot be found in what was said is only a guess, or not kept. `resident_talks.py` keeps a talk word for word until it has become memories, so a lost connection or closing Home loses nothing, however long it lasts. `safe_file.py`: chats, memories and state are on the disk itself before they replace the old file, so a power cut leaves the old one or the new one; a `memory.md` damaged that way is written anew from the database and not taken for your deleting it. At night several notes that say one thing become one.
- **Context**: a model takes in only so much at a time. `context_fold.py` layers it, for ATRI and the residents alike: who one is, how one is now, the memories that fit, a note of what was said earlier in this talk, the last words as they were. What no longer fits is folded into the note ten messages at a time instead of being dropped.
- **Getting to know you**: strangers at first, without a name. A day brings only a little; silence and short answers cost nothing.
- **Your computer**: the monitor on the desk of your flat in the tower shows this computer's own desktop while you sit there (`computer.js`, `page/computer.js`). `app/screen_feed.py`, a program of its own for that time, copies the screen Home is not on and sends only what changed, on 127.0.0.1, to the one page that knows its word. One click (`RT` on a pad) puts your real mouse and keyboard on that screen, and the window there gets the keys at once; a pad does for both, with the buttons it has in VR (`page/vr_desk.js`). Holding Esc, `Menu`, or Alt+Tab to Home brings you back. The pointer and Esc have a way of their own, and the page asks for the next pictures when it has drawn the last, so a busy page never keeps you there. Nothing is kept, and what ATRI and the residents see has a dark screen.
- **Homes**: a flat high in a tower (by lift), a trainees' dormitory, flats along an open corridor, a house shared with a father, a pink storey over your own flat (`page/tokyo_family*.js`, `tokyo_home_*.js`).
- **Clothes**: several outfits each; `residents_wardrobe.js` picks by season, weather, place and what they are at, never before your eyes. `dress_resident.py` and `clothes/` cut them (skirts: `clothes/skirt.py` measures waist and hips and lays the pleats, `skirt_art.py` weaves and embroiders the cloth and shades it by the same pleats; the page moves them with `resident_cloth.js`); the models themselves stay as they are; where only the pictures change (Shibu's official uniform) it is `dye_resident.py`, and the shape is the same to the byte.
- **Walking**: `page/resident_gait.js`: the knees bend, the heel lands first, steps grow with the pace.
- **Voices**: between residents, and between them and ATRI, there are only bubbles. ATRI's voice is for you.
- While Home is closed nothing happens. While you are on another planet they are only not drawn and live on. Their time is the computer's, whatever hour you turn the sky to.
- On the map every resident has a small comic panel with their head (`page/resident_faces.js`) at all times, wherever they are on that planet, at home and asleep too; round the back of the ball it sits at the rim. It hops while they walk and has three dots while they talk; a click leads you there, and the way follows when they have gone on. Beside the large map stands a list of all of them (`Residents.crew`): on what planet they are and what they are at. Whoever has not told you their name has none there, nor in the prompts.

### The window

All one sees in the window is drawn by `home/page/`; the world itself has only the ground and unseen barriers. Planets are put up when needed (`worlds.js`): only those she, you or the whale bus are on are really there, and they are taken down a few seconds after everybody has left; Tokyo and Kyoto are both kept for as long as one is on either, so that the way back needs no wait. No planet sees another, each has its sky to itself; only on the way, on the whale or the bullet train, the one behind you fades with the distance and the next one comes out of the dark (`apart.js`), so more planets take no more memory. At the start Tokyo goes up from where you stand (`near_first.js`): what is close by or looks over the horizon is there first, then the window opens, and the rest follows while you walk. Who gets which board was written down by `far.js`, so it ends up the same city.

```mermaid
flowchart LR
    SH["shapes.js<br/>the drawing kit, lays things on the ball"] --> CR["crafts, sculpt, signs, shelters<br/>bicycles and statues, figures, boards, bus shelters"]
    CR --> HM["props.js<br/>home: home_house, garden, swing_ride, shore, meadow, kite, mirror"]
    CR --> ST["stories.js<br/>the other six planets"]
    TW["town.js<br/>lines the streets with houses, wall to wall"] --> TK["东京 (see below)"] --> ST
    TW --> BA["和平谷<br/>bamboo_town, noodles (the goose's noodle house),<br/>bamboo_shops (kung fu hall and more), bamboo_yard"] --> ST
    SG["比奇堡<br/>sponge, bikini_city (downtown), boatcar"] --> ST
    FB["friends, neighbours, mascots, kungfu,<br/>seafolk, fishfolk<br/>the neighbours in 3D"] --> ST
    FR["far.js and the _far.js files<br/>spread things evenly over the rest"] --> ST
    FR --> HM
    GR["ground.js<br/>the ground"] --> ST
    HM --> WO["worlds.js<br/>which planets are really there"]
    ST --> WO
    WO --> HJ["home.js<br/>camera, input"]
    SK["sky.js, heavens.js, skyline.js<br/>sky, clouds and the grey city beyond Tokyo: dawn, day, dusk and night by the hour of world_clock.js"] --> HJ
    DL["doll.js, doll_her.js, doll_seasons.js<br/>her: a 3D doll and clothes for four seasons"] --> PE["people.js<br/>stand, walk, sit, hold things, hug"] --> HJ
    BL["blocky.js<br/>you: a block figure and its skin"] --> PE
    WK["walk.js<br/>walking, bumping, climbing, swimming on the ball"] --> SR["steer.js<br/>your keys; tells the world where you are"] --> HJ
    WH["whale.js<br/>the whale bus, round whatever is between"] --> HJ
    GL["globe.js, globe_art.js, globe_frame.js, globe_land.js, globe_flat.js, globe_signs.js<br/>the glass globe in the corner, with the real ground of each planet in flat areas like Tokyo's and a small picture for every place; M makes it large, a click on a place leads you there"] --> HJ
    GD["guide.js, guide_work.js, page/guide.js<br/>finds the way along the streets and draws it on the real ground as golden dust, gone when you arrive;<br/>names a ward as you enter it"] --> HJ
    GP["gamepad.js<br/>an Xbox controller"] --> SR
    MA["manual.js<br/>the gear, the keys under the tools, the book of keys"] --> SR
    ME["measure.js<br/>how large you and she are: one number each for every planet, by the rule of the passers-by, 1.08 blocks to a metre"] --> PE
    TA["talk.js<br/>input bar, subtitles"] --> HJ
    HJ --> IN["ink.js<br/>the comic look: ink lines, flat light, dots; cities that come and go"]
    LT["shine.js, cast.js<br/>a sun that goes by the hour: warm and cool sides, shafts of light,<br/>glow round lamps, flashes on glass and water;<br/>shadows round about you, their edges gone to dots"] --> IN
    BK["bake.js<br/>worked out from the shapes drawn:<br/>ground.bin where one can stand, how high<br/>sight.bin what the camera cannot see through"] --> WK
    BK --> EY["eye.js<br/>keeps the camera out of walls"] --> HJ
    SO["solids.js, far.json<br/>where one cannot walk"] --> PLN["island.js, planets.js"]
```

东京 is the largest planet. It has twelve wards, each planned on a flat sheet of its own:

```mermaid
flowchart LR
    MP["tokyo_map.js<br/>where the twelve wards lie on the ball, and the railway all the way round"] --> SI["tokyo_sites.js<br/>each ward's streets, squares, sights, shops and people"]
    SI --> PN["tokyo_plan.js<br/>fills the streets with houses (no two alike side by side), then lamps,<br/>trees, things on the pavement, stations"]
    SI --> TG["tokyo_ground.js<br/>the paving"]
    DR["drawings: tokyo (joinery), tokyo_flank (side walls of shops), tokyo_old, tokyo_sights,<br/>tokyo_icons, tokyo_extra, tokyo_ads (boards; deals out the names,<br/>none on more than three of them),<br/>tokyo_modern (towers, SHIBUYA SKY),<br/>tokyo_hills (Toranomon Hills), akihabara, tokyo_rail"] --> PN
    BL["tokyo_blocks_fine, _busy, _calm<br/>each ward's own houses: elegant, dense or quiet"] --> FC["tokyo_facades: which house wears what in which ward<br/>tokyo_tone: cold colours above the street, windows lit from within at night<br/>tokyo_depths: rooms seen through the glass in the busy wards<br/>tokyo_uppers: square storeys, flat roofs<br/>tokyo_trim: joints, vents, pipes, what stands on the roofs"] --> PN
    DS["tokyo_dress: measures each front and gives it<br/>tokyo_boards: great pictures and sleeves of signs in the busy streets, or<br/>tokyo_blend: colours that fade storey by storey up to the cold city"] --> PN
    LX["tokyo_dome: the Tokyo Dome, violet floodlights at night<br/>tokyo_luxe: the great names' houses, stone benches, gaslamps<br/>tokyo_park: walking up the open house in Ginza"] --> PN
    SHU["shuto: the expressway as a second floor to drive on, its ramps, ways over it (shuto_line: where it runs)<br/>tokyo_shuto: how it looks (shuto_walls: walls against the noise); shuto_cars: who else drives there<br/>gado: the bars built in under it, in Ueno"] --> PN
    HB["tokyo_hanabi_time, tokyo_hanabi<br/>fireworks over the Sumida, all night long"] --> PN
    SF["tokyo_street.js<br/>what stands and lies on the pavements"] --> PN
    WF["tokyo_wayfind.js<br/>blue street signs, station exit boards, maps of the neighbourhood (E to look)"] --> PN
    CN["tokyo_corners.js<br/>police boxes, coin parking, animal barriers, shrine seals, station lunches,<br/>what the season puts up, and street corners that change with the hour"] --> PN
    NK["tokyo_nooks.js, tokyo_nooks_art.js, tokyo_nooks_fine.js,<br/>tokyo_yongen.js, tokyo_stair.js<br/>hidden corners after famous stories, on no map and no sign:<br/>where they are and what one does there; how they look; walking up the red stair"] --> PN
    IN["to walk into: tokyo_homes (your flat, the detective's office),<br/>tokyo_bigrooms, tokyo_rooms with tokyo_shops_play, _food, _town (33 kinds of shop), tokyo_tanuki (the late-night discount store),<br/>tokyo_family (whose home is where, and what one does there), tokyo_family_homes with tokyo_home_shibu, _vivi, _victoria, _maya, _chiffon (the residents' homes),<br/>tokyo_mansion (tower of flats), tokyo_livehouse, tokyo_cellarbar and tokyo_foodhall (down the stairs of tokyo_cellarway), tokyo_todai (the campus), tokyo_hotel, tokyo_hotel_up (theme hotel, three storeys)"] --> PN
    PP["tokyo_people.js, folk/<br/>over a hundred flat drawings that always face you"] --> PN
    PP --> TR["train.js<br/>four trains that stop at every ward, with passengers"]
    MP --> TR
    TR --> STN["station.js<br/>calls in ATRI's voice, heard only near a station"]
```

By night `tokyo_glow.js` works out how much light falls where (street lamps, shops, squares); the paving and everything near the ground take it from there. `music.js` rests two to four minutes after each piece, then plays another (never on the way, at the fireworks or a concert). Passers-by, cars, staff and customers are only in the window and in nobody's way: `tokyo_bustle.js` puts them there. `tokyo_figures.js` cuts the dark figures, `tokyo_crowd.js` lets them walk (the graphics card moves them; too near, their grey only thins out, the outline first), `tokyo_roads.js` joins the streets into loops, `tokyo_autos.js` draws cabs, kei cars, saloons, post vans, trucks and buses after real ones, `tokyo_traffic.js` drives them round the loops and stops them at the level crossings; `tokyo_manners.js` settles beforehand who goes first, so that people and cars do not run into one another; on the pavement passers-by slow down or stop to let you by, hurry in the rain, and some stop for the fireworks. What takes long to work out is baked into `page/tokyo_plan.json`. `ink.js` lets the far side of the city grow paler instead of blurring it.

The railway winds between the wards and parts them into two rows; the tabby bus keeps to one row, so the two never meet. The flat drawings are fan art: keep the repository private.

### Kyoto and the bullet train

Kyoto is Tokyo's small neighbour: half as wide, and its four sides lie in four seasons at once.

```mermaid
flowchart LR
    KM["kyoto_map.js, kyoto_land.js<br/>where everything stands, hills, river, seasons"] --> KY["kyoto.js"]
    KK["kyoto_kit.js<br/>roofs, screens, lanterns, curtains"] --> KH["kyoto_houses, kyoto_sights, kyoto_inside, kyoto_station,<br/>kyoto_maple (the hall by the waterfall), kyoto_gion (the lantern street),<br/>kyoto_market (the covered market street)"] --> KY
    KG["kyoto_ground, kyoto_green, kyoto_air<br/>paving, trees, what falls from the sky"] --> KY
    KF["kyoto_folk.js, kyoto_fox.js<br/>a few grey passers-by, the fox of the shrine"] --> KY
    KS["kyoto_spots.js<br/>what one can do there, the two homes"] --> PLC["../seats.js, ../uses.js, ../kyoto_homes.js"]
    SK["shinkansen.js<br/>two trains, by the clock alone"] --> SC["shinkansen_car.js, bullet_model.js, shinkansen_station.js<br/>the train, the line, both platforms; bullet_folk.js: grey travellers"]
    SK --> BR["../bullet_ride.js<br/>you and ATRI: aboard and off again on foot"]
    SK --> RR["../residents_rail.js<br/>the residents: to the platform, wait, ride, look around, home"]
```

Two trains leave both ends at the same moment and pass half way. Each time the line goes once round the city it leaves, over the roofs and clear of the towers, and once round the other before it lands; the train goes faster, the ride still takes 64 seconds. On either planet the other one and the line are not to be seen; on the way the one left behind fades little by little with the distance and the other comes out of the dark the same way (`apart.js`). If the city ahead is not there yet, it is built during the ride, from the platform outwards. Near by, the camera sits in your seat; drawn back it flies beside the train. Curtains at the shops' doors must end higher than 1.6 above the floor, or nobody can walk in.

### Large, and still light

A whole city is heavy; a few rules keep it from choking the graphics card. Shadows (`cast.js`) are laid over the finished drawing, so no material knows of them, and only 24 to 70 blocks round about you: one picture of depth for the houses, renewed as you walk on, one for whoever moves. What is not to be darkened (rooms, whatever shines) is drawn with opacity .98. Streets, squares and crossings go to the paving's shader as a small picture of numbers (`sheet` in `tokyo_ground.js`), never as code: written out, Windows compiles them for minutes, Edge takes the card for dead and ends it, and the window is black. `sight.js` hands over only the houses, people and cars the camera can see, the nearest first and the paving last. What is near is worked out finely, what is far only roughly: every kind of car has a fine and a plain model over the same outlines, the fine one within 22 blocks, and passers-by behind the horizon are worked out about every 0.12 s until you come closer. Boards are spread over pictures no taller than 4096 and painted once, when the letters and pictures are there. Should the card start anew all the same, `revive.js` goes back to the white start screen and loads the page again. `drowse.js` sets the pace: sixty pictures a second under your hands (and for 20 s after) and on a ride, then thirty, and some twenty, then sixteen, once nobody has touched anything for minutes (three times as soon while you work in another window; memory nobody needs is cleared then too).

How far back the camera stands is up to `camera_ease.js`: only a real wall or house in between draws it in, softly, and once that has been gone for a moment it goes slowly back; small things and walls one walks along do not move it, and it holds still when nobody steers. On the way to Tokyo `worlds.js` hands houses, boards and shaders to the graphics card bit by bit during the flight; if something is missing the bus waits in the air for six seconds at most, so that the landing does not stutter.

### With a headset on

Whatever takes a while looks the same (`wait.css`, `wait.js`): three white dots on grey, never white; over the street a line at the top (`Wait.say`), in a bubble the dots alone (`Wait.think`). Before you walk in, `vr_choice.js` asks "flat / VR" with `choice.html`, a frame from `localhost`: for the browser another site than 127.0.0.1, so it has a process of its own, is there at once and stays smooth while the world is put up behind it; while a hand is on it the world makes way, 3.5 s at most (`VrChoice.hold`) (only when a headset and a pad are there is VR lit; without a headset it goes on flat by itself; if she went in alone and you come later you walk straight in, or with a headset there the question slides over the world; coming out and going in asks again, `VrChoice.door`). VR is the same world, the same people and the same pad; none of it runs, and no shader differs, as long as no headset is on. `vr.js` holds the session, your head and what keeps you well: only your own head moves the picture, the right stick turns by 30 degrees, the edge darkens while you walk (can be switched off in the settings), sitting down and being set down elsewhere happen in the dark, and until the city stands and the materials of the star you are on have been compiled you see one line of text; those of the other stars are compiled beside the pictures, so that landing does not stumble. You are 1.45 m tall in there, with your eyes at 1.34 m.

Smooth comes first. `vr_stereo.js` draws both eyes with one set of calls: while a headset is on, every draw call asks for two of everything and a few lines at the end of each shader put the second one where the right eye sees it, so the processor does the work once. Edges are smoothed by the card (4 samples). `vr_ink.js` lays ink, haze, dots and lamplight over it in one pass, reckoned from between the eyes and from directions in the world, so that both eyes see the same dot on the same thing and nothing swims when you turn your head; there are no misprinted colours, shafts of light or mirrored streets. Shadows are there: `vr_cast.js` reads the depth pictures of `cast.js` once for both eyes, and whoever walks is looked at less often when time is short. What is round is made rounder within some nine blocks (`vr_round.js`): a worker (`vr_round_work.js`) cuts the bent edges finer, boxes and flat things stay as they are, and all of it goes when you leave VR. Cars, bicycles and people are not touched. When pictures come late the sheet gets a little coarser by itself, down to 0.7.

`vr_hands.js` makes the Xbox pad or Quest's own two controllers into the one pad that `gamepad.js` knows. `vr_paint.js` and `vr_panels.js` draw what stands on the page (words over a head, hints, letters, the book of keys, the map with the list of residents beside it) into the world, straight onto the glass. `vr_safe.js` stops your feet before somebody and darkens the picture when your head goes into a wall. `vr_eyes.js`: whoever you look in the face looks back at your real eyes, and when somebody has just asked you something, a nod or a shake of the head is your reply; one module for ATRI and the residents. `vr_desk.js` works the computer in 3505 from the pad; its picture hangs before you only, is kept nowhere and goes to nobody.

### Hour, weather, season

The world's hour is the computer's own unless you turn it with the little sun in the top right corner (`dial.js`, or the [ ] keys); a click or \ brings the real one back. The shift lives in `world_clock.js` only and moves light, shops, fireworks and music. What she does and what she knows of the time come from the desktop and stay real; she is only told that it looks like another hour.

Tokyo has weather: `weather.js` works out three hours at a time, alike in the window and in node; `weather_show.js` lets it rain and snow, opens umbrellas and keeps the ground under eaves dry, and `weather_cars.js` the insides of the train, the tabby bus and the big wheel; `ink.js` draws the reflections of wet streets. `season.js` decides by the date about cherries, ginkgo, winter lights and what stands in the squares. The days are as long as they really are in Tokyo (`season.js`). For eleven festivals, six days each, the streets hang up what belongs to them (`tokyo_feast.js`); on the last Saturday of a month the great fireworks go up over every ward. The settings in the book of keys turn to another season or festival and back to the calendar; the weather goes along. A festival dresses the whole city: `tokyo_feast.js` between and under the lamps, `tokyo_feast_town.js` every house front (measured as it stands, `Dress.front`), named shops, stations, flower beds, the pavement, and one great piece over each ward. `hanabi_grand.js` is the monthly night of fireworks: one set of 1400 stars on the graphics card serves for every shell, a shell is only a few numbers; `hanabi_sound.js` lets one hear them, later the further off. `mist.js` lays coloured haze over the finished drawing, in layers with dots between them, and gives people a little of the light of the street.

### Sound

`street_sound.js` has the sounds of Tokyo's streets (crossings, pachinko, shop doors, crows, the bell, level crossings, rain), all reckoned out and heard only close by. `sound.js` is the switch and the volume (N mutes, − / = or the slider in the corner); it goes softer while she talks or the microphone is open. `songs.js` has the tunes: a soft one for the way between the planets (all of it, on the whale bus and the bullet train), one for morning, day and evening on each planet (B-612 has a single one). Every planet has its own instruments, scale and beat; the instruments are in `instruments.js`, made of plain waves, nothing to download, and `music.js` plays them. The train calls are in `voice/`, their sources in `voice/CREDITS.md`. Where a sound is, `sound_space.js` does for all of them: from its side, duller far off and behind you, muffled behind a house, with the street's echo out of four spots round you that do not turn with your head; whatever moves glides.

### After changing a planet

1. `cd home`, `npm run far`: works out barriers, ground and sight again, three minutes or so; `node far.js tokyo` does a single planet. Where shops and people find room and how high Kyoto lies is worked out along with it into `page/laid.js` (`laid.js`), so that neither the page nor the program does it at every start.
   Tokyo itself is put up beforehand by `city.js` into `data/home/built` (some 330 MB, and up to 280 MB for each season or festival); `city_store.js` makes what is missing on spare processor time and hands it to `page/built.js`, which passes it on to the graphics card, what one sees from the door first. Any change to the files it is made from makes it anew by itself. Another season or festival (`page/redress.js`) only changes that second file, in place: the old things nobody sees go before anything new comes, then what you can see from where you stand changes, then the rest. If something goes wrong in the window, `data/home/home.log` says so in a line with `[page]` (`home.1.log`: the time before). A page that goes without a word (`/bye`) has died, mostly for want of memory; `features/home.py` opens the window again.
2. `npm run check`: every planet can be walked all round and every place reached.
3. `node overlap.js tokyo`: finds things that stand inside one another.
4. `node rehearse.js`: she does everything she can do once; tells where she got anywhere otherwise than on foot.
5. If `far.json` has changed, raise `ISLAND` in `server.js`.

You and she hear each other at any distance; the neighbours never hear you. What they say is heard only close by, and she remembers it when she stands there too.

---

Conceived, directed and reviewed by Yufeng1216, built with the help of Claude Opus 5.6 and Codex Astra 6.3.
