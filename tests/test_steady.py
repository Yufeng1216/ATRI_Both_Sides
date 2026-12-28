"""What keeps her from standing still, what lets her stay silent, and how time goes by for her (pipe, heartbeat, speaker, silence, passing)."""
import io
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from unittest import mock

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app"), os.path.join(ROOT, "tests")]

import home_plan  # noqa: E402
import passing  # noqa: E402
import pipe  # noqa: E402
import silence  # noqa: E402
import speaker  # noqa: E402


class PipeTest(unittest.TestCase):
    def test_a_program_that_does_not_read_keeps_nobody_waiting(self):
        p = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(30)"], stdin=subprocess.PIPE)
        out = pipe.Pipe(p.stdin)
        try:
            start = time.time()
            sent = [out.send(b"x" * 5000 + b"\n") for _ in range(pipe.MOST + 50)]
            out.close()
            self.assertLess(time.time() - start, 1.5)
            self.assertFalse(sent[-1])  # and it is noticed
        finally:
            p.kill()
            p.wait()

    def test_all_arrives_in_order_and_then_it_is_closed(self):
        p = subprocess.Popen([sys.executable, "-c", "import sys; print(sys.stdin.read().split())"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        out = pipe.Pipe(p.stdin)
        for i in range(50):
            out.send(b"%d\n" % i)
        out.close()
        self.assertEqual(eval(p.stdout.read()), [str(i) for i in range(50)])
        p.stdout.close()
        p.wait()

    def test_the_world_goes_on_while_the_desktop_does_not_read(self):
        code = "const { tell } = require('./tell'); const fs = require('fs'); let n = 0; setInterval(() => { for (let i = 0; i < 20; i++) tell({ x: 'x'.repeat(2000) }); fs.writeFileSync(process.argv[1], String(++n)) }, 20)"
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, "n")
            p = subprocess.Popen(["node", "-e", code, path], cwd=os.path.join(ROOT, "home"), stdout=subprocess.PIPE)
            try:
                time.sleep(2.5)
                n = ""
                while not n:  # (it is being written again and again)
                    with open(path) as f:
                        n = f.read()
                self.assertGreater(int(n), 20)
            finally:
                p.kill()
                p.stdout.close()
                p.wait()


class SpeakerTest(unittest.TestCase):
    def test_a_device_that_hangs_does_not_hang_her(self):
        free = threading.Event()
        with mock.patch.object(speaker.pygame.mixer, "init", side_effect=lambda: free.wait(5)), mock.patch.object(speaker.pygame.mixer, "quit"):
            s, start = speaker.Speaker(), time.time()
            self.assertFalse(s.open())
            self.assertFalse(s.open())
            self.assertLess(time.time() - start, 0.5)
            free.set()
            while not s.open() and time.time() - start < 5:
                time.sleep(0.01)
            self.assertTrue(s.there)
            s.close()
            while s.there and time.time() - start < 5:
                time.sleep(0.01)
            self.assertFalse(s.there)

    def test_a_microphone_that_comes_too_late_is_closed_again(self):
        gone, free = [], threading.Event()
        with self.assertRaises(TimeoutError):
            speaker.bounded(lambda: free.wait(5) and "mic", gone.append, 0.1)
        free.set()
        time.sleep(0.3)
        self.assertEqual(gone, ["mic"])
        self.assertEqual(speaker.bounded(lambda: "mic", gone.append), "mic")
        with self.assertRaises(OSError):
            speaker.bounded(mock.Mock(side_effect=OSError), gone.append)


class SilenceTest(unittest.TestCase):
    def test_she_may_leave_it_at_a_gesture(self):
        p = silence.with_leave("（主人安静了。）")
        self.assertTrue(p.startswith("（") and p.endswith("）") and silence.MAY in p)
        self.assertEqual(silence.with_leave(p), p)
        self.assertFalse(silence.words("[微笑][点头]"))
        self.assertTrue(silence.words("[微笑]嗯"))

    def test_every_gesture_there_is_can_be_seen(self):
        out = subprocess.run(["node", "-e", "global.window = {}; require('./page/gestures.js'); console.log(JSON.stringify(window.Gestures.names))"],
                             cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        there = set(eval(out.stdout))
        self.assertLessEqual({*silence.HOME.values(), *silence.FACE.values()}, there)
        self.assertEqual(silence.gestures("开心", ["点头", "蹦跳", "挥手"]), ["nod", "hop"])
        self.assertEqual(silence.gestures("困倦", []), ["yawn"])


class PassingTest(unittest.TestCase):
    def test_she_knows_how_long_it_has_been(self):
        noon = time.mktime((2026, 12, 20, 15, 0, 0, 0, 0, -1))
        p = passing.Passing(noon - 2 * 86400)
        p.arrive(noon)
        self.assertIn("上次来是 2 天前", p.words(0, noon + 60))
        p.visit(noon + 3600)
        p.lies(True, noon + 4 * 3600)
        self.assertIn("主人躺下睡了 2 个小时", p.words(noon, noon + 6 * 3600))
        self.assertIn("那时还是下午，现在已经是晚上了", p.words(noon, noon + 6 * 3600))
        p.lies(False, noon + 6 * 3600)
        self.assertIn("主人刚睡醒，睡了 2 个小时", p.words(noon, noon + 6 * 3600 + 60))
        self.assertIn("你们已经 1 个半小时没说话了", p.words(noon + 6 * 3600, noon + 7.5 * 3600))
        p.done("弹了钢琴", noon)
        self.assertEqual(p.lately(now=noon + 2400), "40 分钟前弹了钢琴")


class VariedTest(unittest.TestCase):
    def test_she_does_not_only_eat(self):
        can = [w for w in home_plan.WHAT]
        eats = lambda some: [w for w in some if "eat" in home_plan.kinds(w)]  # noqa: E731
        self.assertGreater(len(eats(can)), 15)
        self.assertEqual(eats(home_plan.varied(can, ["sushi", "zoo"])), [])
        self.assertLessEqual(len(eats(home_plan.varied(can, ["zoo"], {"sushi": 0.1}))), 2)
        self.assertLessEqual(len(eats(home_plan.varied(can, [], {"sushi": 0.9}))), home_plan.FEW)
        self.assertEqual(home_plan.varied(["sushi"], ["ramen"]), ["sushi"])  # better that than nothing


class DrowseTest(unittest.TestCase):
    def test_fewer_pictures_only_while_nobody_touches_anything(self):
        code = """const heard = {}; let pads = []; global.window = { addEventListener: (e, f) => { heard[e] = f } }; Object.defineProperty(global, 'navigator', { value: { getGamepads: () => pads }, configurable: true }); global.setInterval = () => 0; let here = true; global.document = { hasFocus: () => here }
            require('./page/drowse.js'); const D = window.Drowse; const at = (min) => { D.tick(D.last + min * 60000); return D.least }; const o = [at(1), at(5), at(20)]
            heard.keydown(); o.push(D.least); at(20); D.calls = () => true; o.push(at(20)); D.calls = () => false; at(20)
            pads = [{ connected: true, buttons: [{ pressed: true }], axes: [0, 0] }]; D.tick(); o.push(D.least); D.moves = () => true; o.push(at(20)); D.moves = () => false; here = false; o.push(at(0.2), at(2), at(6)); console.log(JSON.stringify(o))"""
        out = subprocess.run(["node", "-e", code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        self.assertEqual(out.stdout.strip(), "[30,46,62,13,30,13,13,13,46,62]", out.stderr)  # sixty a second under your hands and on a ride, thirty when it is only worth looking at


class DeedsTest(unittest.TestCase):
    def test_what_you_do_is_put_into_words_for_who_sees_it(self):
        code = """require('./bake').load('ground.bin'); const { Deeds } = require('./deeds'); const Planet = require('./page/planet'); const o = Planet.get('home'); const at = { x: 8, y: 64, z: 4 }
            const d = new Deeds(); let t = 1e6; const guest = { pos: { ...at }, yaw: 0, planet: () => o }; let yaw = 0; const step = (more = {}) => { t += 50; const p = { ...at, yaw, pitch: 0, ...more }; guest.pos = p; guest.yaw = p.yaw; d.moved(p, t) }
            const wait = (n) => { for (let i = 0; i < n; i++) step() }; const her = { x: 8, y: 64, z: 0 }; const out = []; wait(4)
            d.add('wave', t); d.add('wave', t + 300); for (let i = 0; i <= 10; i++) step({ y: 64 + Math.sin(i / 10 * Math.PI) * 1.1 }); wait(3); out.push(d.seen(guest, her, t))
            t += 60000; d.last = null; wait(3); for (let i = 0; i < 42; i++) { yaw += 0.15; step() } yaw = 0; out.push(d.seen(guest, her, t))
            t += 60000; d.last = null; wait(3); for (let i = 0; i < 40; i++) step({ pitch: 0.12 * Math.sin(i * 0.9) }); out.push(d.seen(guest, her, t)); out.push(d.seen(guest, { x: 40, y: 64, z: 0 }, t))
            t += 60000; d.last = null; for (let i = 0; i < 60; i++) step({ x: 8 + i * 0.1, y: 64 + (i % 9 === 0 ? 0.25 : 0) }); out.push(d.seen(guest, her, t)); console.log(JSON.stringify(out)); process.exit()"""
        out = subprocess.run(["node", "-e", code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        import json
        waved, spun, nodded, far, walked = json.loads(out.stdout or "null") or [out.stderr] * 5
        self.assertEqual(waved, "刚刚朝着你挥了两次手，跳了一下")
        self.assertIn("原地转了一圈", spun)
        self.assertIn("点", nodded)
        self.assertEqual((far, walked), ("", ""), "nobody far off sees it, and walking is only walking")


class MotionTest(unittest.TestCase):
    def test_she_goes_over_softly_and_her_feet_stay_on_the_ground(self):
        code = """global.window = {}; global.Walk = {}; global.Planet = {}; require('./page/her_motion.js'); const M = window.HerMotion; const j = (y = 0) => ({ rotation: { x: 0, y: 0, z: 0, set (x, y, z) { Object.assign(this, { x, y, z }) } }, position: { x: 0, y, z: 0, set (x, y, z) { Object.assign(this, { x, y, z }) } } })
            const w = { speed: 0.4, size: 0.82, pose: '', shin: 0.3 }; for (const n of ['root', 'body', 'head', 'rarm', 'larm', 'relbow', 'lelbow', 'rleg', 'lleg']) w[n] = j(); w.rknee = j(-0.3); w.lknee = j(-0.3)
            let slip = 0; let still = 0; for (let i = 0; i < 200; i++) { w.root.position.y = 0; w.head.rotation.set(0, 0, 0); M.walk(w, 0.033, i * 0.033); const foot = (n) => w.root.position.y + 0.6 - 0.3 * Math.cos(w[n + 'leg'].rotation.x) - 0.3 * Math.cos(w[n + 'leg'].rotation.x + w[n + 'knee'].rotation.x); slip = Math.max(slip, Math.abs(Math.min(foot('r'), foot('l')))) }
            w.speed = 0; let jump = 0; let last = null; for (let i = 0; i < 60; i++) { const t = 10 + i * 0.033; w.pose = i > 20 ? 'sit' : ''; w.rleg.rotation.set(i > 20 ? 1.4 : 0, 0, 0); M.blend(w, t); if (last !== null) jump = Math.max(jump, Math.abs(w.rleg.rotation.x - last)); last = w.rleg.rotation.x } console.log(JSON.stringify([slip, jump, last]))"""
        import json
        out = subprocess.run(["node", "-e", code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        slip, jump, end = json.loads(out.stdout or "null") or self.fail(out.stderr)
        self.assertLess(slip, 0.02)
        self.assertLess(jump, 0.2, "no pose snaps into the next")
        self.assertAlmostEqual(end, 1.4, 3)


class ShadowTest(unittest.TestCase):
    def test_people_and_windows_keep_their_own_colours(self):
        """The two ways out of the shadow shader are still there once its comments are gone (a remark once swallowed them)."""
        with open(os.path.join(ROOT, "home", "page", "cast.js"), encoding="utf-8") as f:
            bare = "\n".join(line.split("//")[0] for line in f)
        self.assertIn("z > castHow.y * 2.4) return k;", bare)
        self.assertIn("a0 > .89 && a0 < .95 || a0 > .76 && a0 < .84) return k;", bare)


class WaitTest(unittest.TestCase):
    """The choice at the door and whatever has to be waited for."""
    def page(self, name):
        with open(os.path.join(ROOT, "home", "page", name), encoding="utf-8") as f:
            return f.read()

    def test_the_choice_is_there_before_the_world(self):
        html = self.page("index.html")
        self.assertLess(html.index("vr_choice.js"), html.index("planet.js"))
        self.assertIn("http://localhost:${location.port}/choice.html", self.page("vr_choice.js"))  # another site than 127.0.0.1: a process of its own
        self.assertIn("VrChoice.hold()", html)

    def test_nobody_waits_for_a_picture_in_vain(self):  # the loop of the game asks anew before anybody else does
        html = self.page("index.html")
        script = html[html.index("  { const raf = window.requestAnimationFrame.bind(window)"):].split("</script>")[0]
        code = """let queue = []; let t = 0; global.reportError = () => {}; const real = setTimeout; const late = []; global.setTimeout = (f, ms) => late.push([t + ms, f])
            global.window = { requestAnimationFrame: (f) => queue.push(f) }; const out = {}
            for (const least of [13, 30, 46]) { global.Drowse = { least }; queue = []; late.length = 0; (0, eval)(SCRIPT); const ask = window.requestAnimationFrame; let loops = 0; let at = null
              const frame = () => { t += 1000 / 60; for (const q of late.splice(0)) if (q[0] <= t) q[1](); else late.push(q); const now = queue; queue = []; for (const f of now) f(t) }
              const loop = () => { ask(loop); loops++; if (loops === 5) throw new Error('one bad picture') }; ask(loop); for (let i = 0; i < 30; i++) frame(); const from = loops; ask(() => { at = loops - from }); for (let i = 0; i < 60; i++) frame()
              out[least] = [at, loops > 15]; window.requestAnimationFrame = (f) => queue.push(f) }
            say(out)""".replace("SCRIPT", json.dumps(script))
        out = subprocess.run(["node", "-e", "const say = (o) => console.log(JSON.stringify(o));" + code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        for at, goes_on in json.loads(out.stdout).values():
            self.assertLessEqual(at if at is not None else 99, 1)
            self.assertTrue(goes_on)

    def test_waiting_is_grey_with_three_dots(self):
        html = self.page("index.html")
        self.assertIn('<div id="cover"><div class="dots"><i></i><i></i><i></i></div></div>', html)
        for cover in (html[html.index("  #cover {"):].split("}")[0], html[html.index("  html, body {"):].split("}")[0]):
            self.assertIn("background: var(--wait)", cover)
        self.assertNotIn("--wait", self.page("redress.js"))  # another festival covers nothing: the old picture melts into the new one
        self.assertIn("wait.css", html)
        self.assertIn("wait.css", self.page("choice.html"))

    def test_who_comes_later_is_asked_too(self):  # she went in alone; you come after her, with a headset there or without
        code = """const el = () => ({ classList: { contains: () => true }, style: {}, append () {}, remove () {} }); const kept = {}; let frames = 0; global.sessionStorage = { getItem: (k) => kept[k], setItem: (k, v) => { kept[k] = v }, removeItem: (k) => { delete kept[k] } }
            global.document = { body: el(), addEventListener () {}, createElement: () => { frames++; return el() } }; global.location = { search: '', port: 1 }; global.window = { addEventListener () {}, removeEventListener () {}, focus () {} }; global.setInterval = () => 0; global.setTimeout = () => 0; global.Vr = window.Vr = { can: false, on: false }
            require('./page/vr_choice.js'); const C = window.VrChoice; const o = [C.open]; C.door(true); o.push(C.open); C.door(false); Vr.can = true; C.door(true); o.push(C.open); C.door(false); o.push(C.open); C.door(true); o.push(C.open, frames); console.log(JSON.stringify(o))"""
        out = subprocess.run(["node", "-e", code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        self.assertEqual(out.stdout.strip(), "[false,false,true,false,true,2]", out.stderr)

    def test_everybody_has_a_face_on_the_map(self):
        here = os.path.join(ROOT, "home", "residents"); ids = sorted(f[:-5] for f in os.listdir(here) if f.endswith(".json") and f != "settings.json")
        out = subprocess.run(["node", "-e", "global.window = {}; require('./page/resident_faces.js'); console.log(JSON.stringify(window.ResidentFaces.KNOWN.sort()))"], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        self.assertEqual(json.loads(out.stdout), ids)


if __name__ == "__main__":
    unittest.main()
