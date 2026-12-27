"""What the residents do of their own accord (home/residents_will.js, app/resident_will.py). No model and no network runs here."""
import json
import os
import shutil
import subprocess
import threading
import unittest
from unittest import mock

from tests.test_home_residents import ROOT, MindTest as Minds, home_residents  # noqa: F401
import resident_voice
import resident_will

WORLD = """
require('./bake').load('ground.bin'); const { Residents } = require('./residents'); const Planet = require('./page/planet'); const Walk = require('./page/walk'); const Clock = require('./world_clock'); const { places } = require('./places')
const real = Date.now; let extra = 0; Date.now = () => real() + extra; const t0 = real(); Clock.real = () => 15.8 + (Date.now() - t0) / 36e5; const o = Planet.get('tokyo')
const told = []; const asked = []; const guest = { pos: null, planet: () => o }; const R = new Residents({ tell (k, d) { told.push([k, d]) } }, guest, (m) => asked.push(m)); let jumps = 0; const last = {}
const run = async (secs, each = () => {}) => { for (let i = 0; i < secs * 2; i++) { extra += 500; each(); R.tick(); if (i % 4 === 0) await new Promise((r) => setImmediate(r)); while (R.ways.busy) { const b = real(); await new Promise((r) => setTimeout(r, 2)); extra -= real() - b } for (const p of R.all) { const q = R.where(p); const l = last[p.id]; if (l && l.k !== 'in' && l.k !== 'ride' && p.state.kind !== 'ride' && l.key === p.key && Walk.apart(o, l, q) > 3.4) jumps++; last[p.id] = { x: q.x, z: q.z, k: p.state.kind, key: p.key } } } }
const near = (p, a, b) => { const q = Walk.open(o, { x: p.x + a, z: p.z + b }); return { x: q.x, y: Walk.high(Walk.at(o, Walk.way(o, q.x, q.z))), z: q.z } }
const free = () => R.all.find((p) => p.key === 'tokyo' && p.state.kind === 'at' && R.free(p) && !Home.inside(p.at) && p.at.y < 65); const Home = require('./residents_home')
const out = (d) => { process.stdout.write(JSON.stringify(d)); process.exit() }
"""


def world(js):
    done = subprocess.run(["node", "-e", WORLD + ";(async () => {" + js + "})()"], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8", timeout=90)
    return json.loads(done.stdout or "null"), done.stderr[-1500:]


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class WillTest(unittest.TestCase):
    def test_they_come_to_you_and_follow_a_little(self):
        got, err = world("""
            await run(400); let p = free(); for (let i = 0; i < 30 && !p; i++) { await run(20); p = free() }
            const to = async (from, far) => { for (let i = 0; i < 24; i++) { const q = near(from, far * Math.cos(i * 0.8), far * Math.sin(i * 0.8)); const w = q.y < 65 && Walk.apart(o, from, q) > far * 0.6 && await R.ways.find('tokyo', p.at, q); if (w && w.length < far * 4) return q } }
            guest.pos = await to(p.at, 9); const p1 = await to(guest.pos, 5); p.sawYou = 0; p.asked = 0; asked.length = 0; R.will.sawAt = 0; await run(3)
            const look = asked.find((a) => a.kind === 'decide' && a.id === p.id); const sees = look && look.others.some((q) => q.id === 'you'); const before = p.state.t0
            R.decided({ id: p.id, n: p.ask, place: null, find: null }); const stayed = p.state.kind === 'at' && p.state.t0 === before // only a look
            p.asked = 0; p.wait = Date.now() + 9e4; p.until = 0; asked.length = 0; R.decided({ id: p.id, n: p.ask, find: 'you', why: '想给他看样东西' }); let n = 0
            let d = 99; await run(40, () => { if (++n === 6) guest.pos = p1; if (d === 99 && asked.some((a) => a.kind === 'notice')) d = Walk.apart(o, R.where(p), guest.pos) }); const came = asked.find((a) => a.kind === 'notice');
            out({ sees, stayed, came: came && came.came, close: d < 3, again: !!R.will.you(p), jumps })""")
        self.assertEqual(got, {"sees": True, "stayed": True, "came": "想给他看样东西", "close": True, "again": False, "jumps": 0}, err)

    def test_they_lead_the_way_and_wait(self):
        got, err = world("""
            await run(400); let p = free(); for (let i = 0; i < 30 && !p; i++) { await run(20); p = free() }
            const q = places('tokyo').filter((q) => !q.home && R._open(q, Clock.real(), p)).map((q) => [Math.min(...q.spots.map((s) => Walk.apart(o, p.at, s))), q]).filter(([d]) => d > 24 && d < 40).sort((a, b) => a[0] - b[0])[0][1]
            guest.pos = near(p.at, 1.5, 0); R.talk(p); R.answer({ id: p.id, kind: 'talk', text: '走，去看看', lead: q.id }); asked.length = 0
            await run(24); const waits = !!p.held && Walk.apart(o, R.where(p), guest.pos) < 11 // you stand still: they stop and look round
            await run(150, () => { const at = R.where(p); if (Walk.apart(o, at, guest.pos) > 2.5) guest.pos = near(at, 1, 1) }); const there = asked.find((a) => a.kind === 'notice' && a.came)
            out({ waits, there: !!there && there.came.includes(q.does), done: !R.will.leading, jumps })""")
        self.assertEqual(got, {"waits": True, "there": True, "done": True, "jumps": 0}, err)

    def test_you_stand_by_somebody_and_speak(self):  # no key first; X is for doors and seats
        got, err = world("""
            await run(400); let p = free(); for (let i = 0; i < 30 && !p; i++) { await run(20); p = free() }
            const by = () => { const l = told.filter(([k]) => k === 'resident_beside').pop(); return l && l[1] ? l[1].id : null }; const look = (d) => { guest.yaw = Walk.toward(o, guest.pos, R.where(p)) + d }
            guest.pos = near(p.at, 1.5, 0); look(3); await run(1); const away = by(); look(0.3); await run(1); const at = by() === p.id; const free0 = !p.held && !R.talking
            asked.length = 0; R.begin({ id: p.id }); R.said({ text: '你好呀' }); const first = asked.map((a) => a.kind + a.text).join(); const holds = R.talking && R.talking.p === p
            guest.pos = near(p.at, 12, 0); await run(1); const parted = asked.filter((a) => a.kind === 'part').length; const none = by()
            guest.pos = near(R.where(p), 1.5, 0); look(0); await run(1); asked.length = 0; if (by()) { R.begin({ id: by() }); R.bye() } const silent = asked.filter((a) => a.kind === 'part').length
            R.begin({ id: 'nobody' }); const no = told[told.length - 1]; out({ away, at, free0, first, holds, parted, silent, no: no[0] + no[1], offers: /residents.offer/.test(require('fs').readFileSync('guest.js', 'utf8')) })""")
        self.assertEqual(got, {"away": None, "at": True, "free0": True, "first": "talk你好呀", "holds": True, "parted": 1, "silent": 0, "no": "resident_talknull", "offers": False}, err)

    def test_a_word_more_when_you_are_silent_but_only_twice(self):
        got, err = world("""
            await run(400); let p = free(); for (let i = 0; i < 30 && !p; i++) { await run(20); p = free() }
            guest.pos = near(p.at, 1.5, 0); R.talk(p); R.answer({ id: p.id, kind: 'open', text: '你好' }); asked.length = 0; const quiet = () => asked.filter((a) => a.kind === 'quiet').length
            await run(10, () => R.will.types()); const typing = quiet(); await run(20); const one = quiet(); for (let i = 0; i < 4; i++) { R.answer({ id: p.id, kind: 'quiet', text: i ? '' : '雪停了' }); await run(25) }
            out({ typing, one, all: quiet(), still: !!R.talking })""")
        self.assertEqual(got, {"typing": 0, "one": 1, "all": 2, "still": True}, err)


class VoiceTest(unittest.TestCase):
    def setUp(self):  # as on a computer without the residents' own voices
        off = mock.patch.object(resident_voice.resident_gsv.Gsv, "ready", return_value=False)
        off.start()
        self.addCleanup(off.stop)

    def test_in_parts_and_only_the_newest(self):
        self.assertEqual(resident_voice.pieces("嗯，这个很好吃的呀，你尝尝嘛！（笑）真的。"), ["嗯，这个很好吃的呀，", "你尝尝嘛！真的。"])
        self.assertEqual(resident_voice.pieces("<点头>……"), [])
        got, done = [], threading.Event()
        v = resident_voice.Voices(lambda **d: (got.append(d), d["last"] and done.set()))
        v.folder, v.tts = "x", True

        def spoken(text, voice):
            if text.startswith("旧的"):
                v.say("maya", "新的这一句话。", {})  # answered again meanwhile
            return b"wav"
        v.spoken = spoken
        v.say("vivi", "旧的一句说到这里，后面的不要了。", {})
        self.assertTrue(done.wait(5))
        self.assertEqual([d["id"] for d in got], ["maya"])

    def test_without_the_model_nothing_is_said(self):
        got = []
        v = resident_voice.Voices(lambda **d: got.append(d))
        v.folder = ""
        v.say("vivi", "你好", {})
        self.assertEqual((got, v.at_work), ([], None))


class WantTest(Minds):
    """Their own plans."""
    def test_wants_grow_and_end(self):
        m = self.r.mind["vivi"]
        self.answer = '{"place": null, "want": "集齐三种草莓"}'
        ask = {"id": "vivi", "n": 1, "ward": "银座", "doing": "歇着", "open": [7], "others": [{"id": "you", "doing": "坐着", "ward": "银座"}]}
        self.r._decide(ask)
        want = m.all("打算")[0]
        self.answer = json.dumps({"find": "他", "steps": [{"id": want["id"], "now": "找到第二种", "over": False}, {"id": 999, "now": "x"}]})
        self.assertEqual(self.r._decide(ask)["find"], "you")
        self.assertIn("找到第二种", resident_will.told(m))
        self.assertIsNone(self.r._decide({**ask, "others": []})["find"])  # you are not there: nobody goes to you
        self.answer = json.dumps({"steps": [{"id": want["id"], "now": "三种都有了", "over": True}]})
        self.r._decide(ask)
        self.assertEqual(m.all("打算"), [])
        self.assertTrue(any("三种都有了" in e["text"] for e in m.all("经历")))


for name in [n for n in dir(Minds) if n.startswith("test_")]:  # only its set-up is wanted here
    setattr(WantTest, name, None)
del Minds
