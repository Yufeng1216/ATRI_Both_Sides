"""Which song plays when in Home (home/page/music.js): nothing is heard here."""
import json
import os
import re
import shutil
import subprocess
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUN = """
let now = 0; Math.random = () => 0; const made = []; const ramps = []; global.window = { addEventListener () {} }
const node = () => ({ gain: { value: 1, setValueAtTime () {}, linearRampToValueAtTime (v, t) { if (!v) ramps.push(t - now); this.value = v }, cancelScheduledValues () {}, setTargetAtTime () {} }, connect () {}, disconnect () {} })
global.Sound = { out: node(), hall: node(), ctx: { get currentTime () { return now }, createGain: node, createMediaElementSource: node } }; global.Instruments = {}; global.Songs = { base: (p) => p + '.base', at: (p, h) => p === 'space' ? p : p + (h < 11 ? '.am' : h < 17 ? '.day' : '.pm'), get: () => ({ bpm: 60, loud: 0, wet: 0, chords: [[60]], beats: 4, tune: [[]], lead: ['a', 1], back: [] }) }
const gone = process.argv[1].split(','); global.Audio = class { constructor (src) { this.id = src.slice(4); this.at = now; this.duration = 100; this.paused = false; made.push(this) } get currentTime () { return now - this.at } set currentTime (t) { this.at = now - t } play () { if (gone.some((g) => g && this.id.includes(g))) setTimeout(() => this.onerror && this.onerror()); return Promise.resolve() } pause () { this.paused = true } removeAttribute () {} load () {} }
const M = require('./page/music'); const scene = M.scene; M.scene = (p, h, s) => s.space ? scene(p, h, s) : p && (h >= 23 ? 'tokyo.late' : h >= 17 && h < 18 ? 'tokyo.dusk' : Songs.at(p, h))
const run = async (hour, secs) => { for (let i = 0; i < secs; i++) { now++; M.tick('tokyo', hour, true, {}); if (i % 20 < 4) await new Promise((r) => setImmediate(r)) } }
;(async () => { const out = {}; if (process.argv[2]) { const heard = []; const tune = (s) => { for (let i = 0; i < s; i++) { now += 0.1; M.tick('tokyo', 13, true, { space: i >= 100 && i < 340 }); heard.push(M.playing) } }; tune(500); const cut = ramps.filter((r) => r < 4); process.stdout.write(JSON.stringify([heard[50], heard[150], heard[330], heard[480], cut.length])); process.exit() } for (const h of [13, 8, 20, 23.5, 17.5]) { made.length = 0; await run(h, 1440); out[h] = made.map((a) => a.id.replace('tokyo.', '')) } process.stdout.write(JSON.stringify(out)); process.exit() })()
"""


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class MusicTest(unittest.TestCase):
    def songs(self, gone=""):
        done = subprocess.run(["node", "-e", RUN, gone or "-"], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8", timeout=60)
        self.assertTrue(done.stdout, done.stderr[-800:])
        return json.loads(done.stdout)

    def test_the_songs_take_turns(self):
        heard = self.songs()
        self.assertEqual(heard["13"][:5], ["day.local.m4a", "day.mp3", "day.2.mp3", "day.3.mp3", "day.local.m4a"])
        self.assertEqual(heard["20"][:5], ["pm.local.m4a", "pm.mp3", "pm.2.mp3", "pm.3.mp3", "pm.4.mp3"])

    def test_the_soft_piece_fills_the_time_between_the_songs(self):
        run = RUN[:RUN.index(";(async")] + ("const share = (planet) => { let quiet = 0; let soft = 0; let turns = 0; let was = ''; for (let i = 0; i < 1500; i++) { now++; M.tick(planet, 13, true, {}); if (!M.playing) quiet++; if (/base/.test(M.playing)) soft++; if (M.playing && M.playing !== was) { turns++; was = M.playing } } return [quiet, soft, turns] };"
                                            "console.log(JSON.stringify([share('tokyo'), share('kyoto')])); process.exit()")
        done = subprocess.run(["node", "-e", run, "-"], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8", timeout=60)
        for quiet, soft, turns in json.loads(done.stdout or "[]") or self.fail(done.stderr[-500:]):  # with recordings, and with nothing but the score
            self.assertLess(quiet, 25, "it is never silent")
            self.assertTrue(450 < soft < 1150, soft)
            self.assertGreater(turns, 5)

    def test_every_planet_has_its_soft_piece(self):
        done = subprocess.run(["node", "-e", """const S = require('./page/songs'); const P = require('./page/planet'); const I = Object.keys(require('./page/instruments')); console.log(JSON.stringify(P.LIST.map(({ key }) => { const s = S.get(S.base(key)); return [key, !!s, s && s.tune.every((v) => v.long === s.chords.length * s.beats), s && [s.lead[0], s.lead[2], ...s.back.map((b) => b[0])].filter((x) => x && !I.includes(x)), s && s.bpm < 70] })))"""],
                              cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        for key, there, fits, unknown, slow in json.loads(done.stdout or "[]") or self.fail(done.stderr[-500:]):
            self.assertEqual((there, fits, unknown, slow), (True, True, [], True), key)

    def test_without_the_private_recordings(self):
        heard = self.songs("local")
        self.assertEqual([s for s in heard["13"] if "local" not in s][:4], ["day.mp3", "day.2.mp3", "day.3.mp3", "day.mp3"])
        self.assertEqual([s for s in heard["23.5"] if "local" not in s][:3], ["late.2.mp3", "late.3.mp3", "late.2.mp3"])
        self.assertIn("dusk.2.mp3", heard["17.5"])

    def test_on_the_way_there_is_music_and_nothing_is_cut(self):
        done = subprocess.run(["node", "-e", RUN, "-", "way"], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8", timeout=60)
        self.assertTrue(done.stdout, done.stderr[-800:])
        self.assertEqual(json.loads(done.stdout), ["tokyo.day", "space", "space", "tokyo.day", 0])

    def test_every_file_is_there_and_named(self):
        folder = os.path.join(ROOT, "home", "page", "bgm")
        with open(os.path.join(ROOT, "home", "page", "music.js"), encoding="utf-8") as f:
            named = set(re.findall(r"^    '([\w.]+)': 0\.", f.read(), re.M))
        with open(os.path.join(folder, "SOURCES.txt"), encoding="utf-8") as f:
            sources = f.read()
        there = {n[:-4] for n in os.listdir(folder) if n.endswith(".mp3")}
        self.assertEqual(named, there)
        self.assertTrue(all(f"{n}.mp3 |" in sources for n in there))
