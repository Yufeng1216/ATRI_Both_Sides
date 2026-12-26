"""How they are, what they notice, what they remember and how long a talk may get: the same for her and for the residents
(home/residents_feel.js, residents_senses.js, her_senses.js; app/memory_care.py, resident_talks.py, resident_manner.py, context_fold.py)."""
import json
import os
import random
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app")]

import context_fold  # noqa: E402
import home_residents  # noqa: E402
import home_plan  # noqa: E402
import memory_care  # noqa: E402
import resident_manner  # noqa: E402
import resident_talks  # noqa: E402
from her_memory import HerMemory  # noqa: E402
from resident_memory import HIM, Mind  # noqa: E402

WHO = {"past": [], "speech": "软软的。", "character": "爱撒娇。", "manner": {"length": "两三句", "tired": "声音变黏", "never": "不讲大道理"}}


class RemembersTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.dir, True)
        self.path = os.path.join(self.dir, "a.db")

    def test_a_broken_file_comes_back_and_a_deleted_one_does_not(self):
        Mind(self.path, WHO).add("认识", "他养了一只猫", people=HIM)
        Mind(self.path, WHO)  # another day: the copy is made
        self.assertTrue(os.path.exists(self.path + ".bak"))
        with open(self.path, "wb") as f:
            f.write(b"no database " * 900)
        self.assertEqual([m["text"] for m in Mind(self.path, WHO).all("认识")], ["他养了一只猫"])
        os.remove(self.path)
        self.assertEqual(Mind(self.path, WHO).all("认识"), [])

    def test_only_what_was_said_counts_as_known(self):
        m = Mind(self.path, WHO)
        m.learn({"summary": "聊了猫", "facts": ["他养了一只橘猫", "他在银行上班"], "mine": ["她昨天烤坏了一炉饼干", "她会开飞机"]}, "t1", said="我家里养了只橘猫", own="昨天烤坏了一炉饼干呀")
        self.assertEqual({f["text"]: f["source"] for f in m.all("认识", person=HIM)}, {"他养了一只橘猫": "亲历", "他在银行上班": "推测"})
        self.assertIn("烤坏了一炉饼干", m.about_you())
        self.assertNotIn("飞机", m.about_you())
        a, b = m.fact("他喜欢下雨天"), m.fact("他喜欢吃橘子")
        m.merge([{"ids": [a, b], "text": "他喜欢下雨天和吃橘子"}, {"ids": [a, 999], "text": "他是船长"}])
        self.assertIn("他喜欢下雨天和吃橘子", [f["text"] for f in m.all("认识", person=HIM)])
        self.assertNotIn("他喜欢下雨天", [f["text"] for f in m.all("认识", person=HIM)])

    def test_a_talk_is_kept_until_it_is_thought_over(self):
        m = Mind(self.path, WHO)
        resident_talks.keep(m, {"id": "t1", "said": [["他", "我明天考试"], ["薇薇", "加油呀"]], "msg": {"ward": "银座"}})
        m = Mind(self.path, WHO)  # Home was closed in between
        self.assertIn("我明天考试", m.about_you())
        self.assertEqual([resident_talks.failed(m, "t1") for _ in range(resident_talks.TRIES)][-2:], [False, True])
        resident_talks.done(m, "t1")
        self.assertEqual(resident_talks.waiting(m), [])


class CutOffTest(unittest.TestCase):
    """The power, the network or the model goes away in the middle of it."""
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.dir, True)

    def test_her_memory_file_full_of_zeros_is_no_wish_to_forget(self):
        view = os.path.join(self.dir, "memory.md")
        HerMemory(view).save("## 喜好\n- 喜欢下雨天")
        size = os.path.getsize(view)
        with open(view, "wb") as f:
            f.write(b"\0" * size)
        self.assertIn("喜欢下雨天", HerMemory(view).facts())
        with open(view, encoding="utf-8") as f:
            self.assertIn("喜欢下雨天", f.read())

    def test_killed_while_writing_the_old_or_the_new_is_there(self):
        path = os.path.join(self.dir, "history.json")
        for wait in (0.25, 0.4, 0.6):
            p = subprocess.Popen([sys.executable, "-c", "import sys, safe_file\nn = 0\nwhile True:\n    n += 1\n    safe_file.write_json(sys.argv[1], [n] * 60000)", path], cwd=os.path.join(ROOT, "app"))
            time.sleep(wait)
            p.kill()
            p.wait()
            if os.path.exists(path):
                with open(path, encoding="utf-8") as f:
                    self.assertEqual(len(json.load(f)), 60000)
        self.assertTrue(os.path.exists(path))

    def test_offline_for_long_no_talk_is_lost(self):
        r = home_residents.Residents({}, mock.Mock(), self.dir)
        m = Mind(os.path.join(self.dir, "v.db"), WHO)
        r.who, r.mind = {"vivi": {**WHO, "id": "vivi", "name": "薇薇", "age": 19, "about": "", "likes": ""}}, {"vivi": m}
        for n in range(6):
            resident_talks.keep(m, {"id": f"t{n}", "said": [["他", f"第{n}次"], ["薇薇", "嗯"]], "msg": {}})
        r.model.once = mock.Mock(side_effect=OSError("offline"))
        for _ in range(9):
            for t in resident_talks.waiting(m):
                self.assertIsNone(r._think_over("vivi", t))
        self.assertEqual(len(resident_talks.waiting(m)), 6)
        r.model.once = lambda *a: '{"summary": "聊了聊", "closer": 1}'
        for t in resident_talks.waiting(m):
            r._think_over("vivi", t)
        self.assertEqual((resident_talks.waiting(m), m.number("talks")), ([], 6))


class SpeaksTest(unittest.TestCase):
    def test_the_moment_changes_how_they_talk(self):
        self.assertIn("两三句", resident_manner.speech(WHO))
        self.assertIn("声音变黏", resident_manner.moment(WHO, "有点累"))
        self.assertEqual(resident_manner.moment(WHO, ""), "")
        self.assertIn("开头", resident_manner.remind(WHO, "薇薇", [["薇薇", "欸，你来了"], ["薇薇", "欸，今天好冷"]]))

    def test_a_long_talk_is_folded_and_nothing_falls_out(self):
        fold = context_fold.Fold(lambda ms: "\n".join(m["content"] for m in ms))
        talk = [{"role": "user", "content": f"第{i}句"} for i in range(31)]
        asked = []
        self.assertTrue(fold.fold(talk, 30, lambda s, u: asked.append(u) or "聊过前面的事"))
        text, last = fold.window(talk, 30)
        self.assertEqual((text, last[0]["content"], len(last)), ("聊过前面的事", "第11句", 20))
        self.assertIn("第10句", asked[0])
        self.assertFalse(fold.due(talk, 30))
        self.assertEqual(fold.window([{"role": "user", "content": "新的"}], 30)[0], "")  # another conversation


class LivesTest(unittest.TestCase):
    def test_her_habits_follow_how_she_is(self):
        random.seed(1)
        picks = [home_plan.habit(["tea", "dance", "sea", "piano"], 15, [], (), {"dance": 1.5, "tea": 0, "sea": 0, "piano": 0})[0] for _ in range(200)]
        self.assertGreater(picks.count("dance"), 90)

    def test_a_week_of_work_wants_out_and_what_is_new_strikes(self):
        out = subprocess.run(["node", "-e", """
            const { Residents } = require('./residents'); const told = []; const r = new Residents({ tell () {} }, { pos: null }, (e) => told.push(e)); const { Senses } = require('./residents_senses'); const { Feel } = require('./residents_feel')
            const fri = new Date(2026, 11, 25, 17).getTime(); const p = r.get('vivi'); r.feel.start(p, fri); const strain = p.feel.strain; r.feel.start(p, new Date(2026, 11, 27, 21).getTime()); const after = p.feel.strain
            const b = p.day.find((b) => b.name === '下午的班'); r.feel.off = () => true; const w = r.feel.next(p, b, 14); r.feel.off = () => false; const none = r.feel.next(p, b, 14)
            for (let i = 0; i < 20; i++) { for (const q of r.all) if (q.senses) q.senses.next = 0; r.senses.tick(Date.now() + i * 1500) }
            const { HerSenses } = require('./her_senses'); const Planet = require('./page/planet'); const [x, z] = Planet.get('home').mid; const said = []; const h = new HerSenses({ at: {}, what: '', place: () => ({ x: x + 2.5, y: 64, z: z + 19 }), look: async () => {} }, { pos: null }, r, (e) => said.push(e)); h.tick(Date.now() + 20000)
            console.log(JSON.stringify([strain, after, w && Feel.kinds(w.place), w && w.why, none, Senses.fresh(null, 0), Senses.fresh({ at: 0, n: 5 }, 60000), r.feel.fits(p).length, said[0]])); process.exit()"""],
                             cwd=os.path.join(ROOT, "home"), capture_output=True, text=True, encoding="utf-8", timeout=90)
        self.assertTrue(out.stdout, out.stderr[-1500:])
        strain, after, kinds, why, none, new, old, fits, said = json.loads(out.stdout.strip().splitlines()[-1])
        self.assertGreater(strain, after + 0.1)
        self.assertTrue(kinds and why)
        self.assertIsNone(none)  # at work they work
        self.assertGreater(new, 0.99)
        self.assertLess(old, 0.05)
        self.assertEqual(fits, 8)
        self.assertEqual(said["event"], "sensed")
        self.assertTrue(said["text"] and said["pulls"]["dance"] >= 0)


if __name__ == "__main__":
    unittest.main()
