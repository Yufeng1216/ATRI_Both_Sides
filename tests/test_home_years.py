# -*- coding: utf-8 -*-
"""Time goes by: the residents grow older by their birthdays and by what people wrote down for them (home/residents_years.js), nothing
a model says can change that, what is remembered keeps its year, and the examples in the prompts take turns (app/examples.py)."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import unittest

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app"), os.path.join(ROOT, "tests")]

import moved  # noqa: E402

import examples  # noqa: E402
import intentions  # noqa: E402
import motions  # noqa: E402
from memories import Memories, dated  # noqa: E402
from resident_memory import Mind  # noqa: E402

app = moved.application()
NODE = """
const Years = require('./residents_years'); const fs = require('fs'); const all = {}
for (const f of fs.readdirSync('residents').filter((f) => f.endsWith('.json') && f !== 'settings.json')) all[f.slice(0, -5)] = JSON.parse(fs.readFileSync('residents/' + f, 'utf8'))
const births = Object.fromEntries(Object.entries(all).map(([id, w]) => [id, w.birth])); const on = (id, day) => Years.on(all[id], day, births); const say = (x) => process.stdout.write(JSON.stringify(x))
"""


def node(code):
    out = subprocess.run(["node", "-e", NODE + code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
    assert out.returncode == 0, out.stderr
    return json.loads(out.stdout)


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class YearsTest(unittest.TestCase):
    def test_the_files_are_in_order(self):
        self.assertEqual(node("say(Years.wrong(all))"), [])
        bad = node("say(Years.wrong({ x: { birth: '2000-01-02', born: '2000 年 1 月 2 日', age: 3, about: '去年来的', years: [{ from: '2027-05-01', character: '变凶了' }, { from: '2027-04-01' }] } }))")
        for word in ("stands still", "goes out of date", '"character" does not change', "not in order"):
            self.assertTrue(any(word in b for b in bad), (word, bad))

    def test_a_birthday(self):
        self.assertEqual(node("say(['2027-05-30', '2027-05-31', '2027-06-01', '2030-01-01'].map((d) => on('chiffon', d).age))"), [13, 14, 14, 16])
        self.assertEqual(node("say(['2027-05-30', '2027-05-31'].map((d) => on('eku', d).knows.chiffon.match(/\\d+/)[0]))"), ["13", "14"])
        self.assertEqual(node("say(['2027-02-28', '2028-02-29'].map((d) => Years.age('2004-02-29', d)))"), [22, 24])

    def test_from_fifteen_on_she_may_ride_the_whale_alone(self):
        self.assertEqual(node("""const Fish = require('./residents_whale'); const may = (d, mate) => Fish.may({ key: 'tokyo', who: on('chiffon', d) }, mate && { who: on(mate, d) })
            say([may('2028-05-30'), may('2028-05-30', 'eku'), may('2028-05-31')])"""), [False, True, True])

    def test_school(self):
        self.assertEqual(node("say(['2026-12-29', '2027-03-31', '2027-04-01', '2029-04-01', '2032-04-01'].map((d) => Years.school('2013-05-31', d)))"),
                         ["初中一年级", "初中一年级", "初中二年级", "高中一年级", "高中已经毕业"])
        for who in ("chiffon", "shibu"):  # what is written and what is worked out say the same, till they leave school
            self.assertEqual(node(f"""const out = []; for (let y = 2026; y < 2033; y++) for (const d of ['-04-01', '-12-29']) {{ if (y + d < '2026-12') continue; const s = Years.school(births.{who}, y + d)
                const a = on('{who}', y + d).about; if (!a.includes('毕业') && !a.startsWith(s) && !a.startsWith(s.replace('中', '').replace('年级', '学生'))) out.push([y + d, s, a.slice(0, 12)]) }} say(out)"""), [])
        self.assertEqual(node("say(['a', 'chiffon', 'eku', 'maya', 'shibu', 'shino', 'victoria', 'vivi'].filter((i) => /学生|年级|上学|放学|写作业/.test(on(i, '2036-01-01').about + on(i, '2036-01-01').day.map((b) => b.name))))"), [])

    def test_the_calendar(self):
        self.assertIn("等爸爸的回信", node("say(on('victoria', '2027-09-30').worry)"))
        self.assertIn("答应她留在东京", node("say(on('victoria', '2027-10-01').worry)"))
        self.assertIn("留了下来", node("say(on('victoria', '2030-01-01').about)"))
        self.assertIn("还是去东京念建筑", node("say(on('shino', '2028-03-01').worry)"))
        self.assertIn("跟外婆学织腰带", node("say(on('shino', '2028-03-02').about)"))
        self.assertEqual(node("say(on('shino', '2028-03-02').day.filter((b) => /学|课|作业/.test(b.name)).map((b) => b.name))"), ["回家跟外婆学织布"])
        # who they are stays, whatever the day
        self.assertTrue(node("say(Object.keys(all).every((id) => ['born', 'why', 'character', 'speech', 'likes'].every((k) => on(id, '2040-01-01')[k] === all[id][k])))"))

    def test_how_long_it_is_still(self):
        self.assertEqual(node("say(['2025-09-01', '2026-08-01', '2026-12-29', '2027-09-20', '2027-10-01'].map((d) => Years.until('2027-10-01', d)))"), ["后年，还有两年多", "明年，还有一年多", "明年，还有 9 个月", "没几天了", "已经到了"])
        self.assertIn("还有 9 个月", node("say(on('victoria', '2026-12-29').worry)"))

    def test_nobody_hears_of_the_days_to_come(self):
        self.assertTrue(node("say(Object.keys(all).every((id) => !('years' in on(id, '2026-12-29')) && !JSON.stringify(on(id, '2026-12-29')).match(/\\{\\w+[:}]/)))"))

    def test_off_for_a_year_and_a_clock_set_back(self):
        self.assertTrue(node("""const a = JSON.stringify(all); const first = JSON.stringify(on('vivi', '2026-12-29')); const later = on('vivi', '2028-05-01')
            say(later.past.length === all.vivi.past.length + 3 && JSON.stringify(on('vivi', '2026-12-29')) === first && JSON.stringify(all) === a)"""))

    def test_home_notices_a_new_day(self):
        got = node("""const { Residents } = require('./residents'); const R = Object.getPrototypeOf ? Residents.prototype : 0; const told = []
            const r = Object.create(R); r.files = Object.fromEntries(Object.entries(all).map(([id, w]) => [id, { ...w, id }])); r.today = '2026-12-29'; r.tell = (m) => told.push(m)
            const now = r._years(); r.all = Object.values(now).map((who) => ({ id: who.id, who, day: who.day.map((b) => ({ ...b })) }))
            const day = Years.day; Years.day = () => '2026-12-30'; r._birthday(); const quiet = told.length; Years.day = () => '2028-03-02'; r._birthday(); r._birthday()
            const s = r.all.find((p) => p.id === 'shino'); say([quiet, told.length, told[0].event, s.who.age, s.day.some((b) => b.name === '早上绕去神社')])""")
        self.assertEqual(got, [0, 1, "residents_older", 18, True])


class RememberTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.dir, True)

    def test_what_is_remembered_keeps_its_year(self):
        now = time.mktime((2029, 12, 24, 12, 0, 0, 0, 0, -1))
        m = {"kind": "经历", "text": "看雪", "feeling": "", "source": "亲历", "times": "", "weight": 5, "at": time.mktime((2026, 12, 24, 12, 0, 0, 0, 0, -1)), "spoken": 0, "spoken_at": None}
        self.assertTrue(Memories.line(m, now).startswith("2026年12月"), Memories.line(m, now))
        self.assertIn("2026年12月24日，5 天前", Memories.line(m, m["at"] + 5 * 86400))
        self.assertTrue(intentions.when_label(m["at"]).startswith("2026年12月24日"))

    def test_tomorrow_becomes_a_date(self):  # what is written down still holds in years
        at = time.mktime((2026, 12, 29, 15, 0, 0, 0, 0, -1))  # a Tuesday
        for said, kept in (("明年毕业", "2027年毕业"), ("去年说过的看海", "2025年说过的看海"), ("昨天去看牙，下周五再去", "2026年12月28日去看牙，2027年1月8日再去"), ("后天考试", "2026年12月31日考试"),
                           ("下周五（2027年1月1日）复诊", "2027年1月8日复诊"), ("昨晚没睡", "2026年12月28日晚上没睡"), ("下个月搬家", "2027年1月搬家"), ("上个月来的", "2026年11月来的"), ("这周末看展", "2027年1月2日那个周末看展"),
                           ("聪明天真的人", "聪明天真的人"), ("以前天天来", "以前天天来"), ("过去年年如此", "过去年年如此"), ("这周一直下雨", "这周一直下雨"), ("2025年夏天看海", "2025年夏天看海")):
            self.assertEqual(dated(said, at), kept)

    def test_what_the_model_says_of_a_talk_is_kept_with_dates(self):
        at, mind = time.mktime((2026, 12, 29, 15, 0, 0, 0, 0, -1)), Mind(os.path.join(self.dir, "maya.db"), {"past": []})
        mind.learn({"summary": "他说明年毕业", "impression": "明年会更忙", "facts": ["他明年毕业"], "mine": ["我去年来的东京"]}, "t1", said="我明年毕业", own="我去年来的东京", at=at)
        kept = " ".join(m["text"] for k in ("经历", "认识") for m in mind.all(k)) + mind.note("impression")
        self.assertNotRegex(kept, "明年|去年")
        self.assertEqual([m["source"] for m in mind.all("认识", person="他")][:1], ["亲历"])  # still found in his own words
        self.assertRegex(mind.about_you(), r"他2027年毕业（\d{4}年\d+月）")

    def test_growing_older_leaves_what_they_lived_through(self):
        then, later = {"when": "六岁", "what": "看雪", "felt": "暖", "weight": 3, "trust": 1}, {"when": "二十岁", "what": "还清了烤箱", "felt": "轻", "weight": 3, "trust": 1}
        mind = Mind(os.path.join(self.dir, "vivi.db"), {"past": [then]})
        mind.add("经历", "和他一起吃了面包", at=time.time())
        for past in ([then, later], [then], [then, later]):  # a year on, the clock set back, and on again
            mind.grown({"past": past})
            self.assertEqual([m["text"] for m in mind.all("往事")], [p["what"] for p in past])
            self.assertEqual([m["text"] for m in mind.all("经历")], ["和他一起吃了面包"])


class ExamplesTest(unittest.TestCase):
    def test_they_take_turns(self):
        for name, n in (("persona.md", 6), ("persona_lite.md", 3)):
            with open(os.path.join(ROOT, "personas", name), encoding="utf-8") as f:
                text = f.read()
            days = [examples.persona(text, f"2027-01-{d:02d}") for d in range(1, 15)]
            self.assertEqual(days[0], examples.persona(text, "2027-01-01"))
            self.assertGreater(len(set(days)), 5)
            for t in days:
                self.assertEqual(t.count("”→“"), n)
                self.assertNotRegex(t, r"每次 \d 组")
        self.assertEqual(examples.persona("没有例子的人设"), "没有例子的人设")

    def test_faces_that_are_no_longer_hers(self):
        told = motions.prompt_section()
        self.assertNotIn("病娇", told)
        self.assertNotIn("黑化", told)
        self.assertIn("吃醋", told)


if __name__ == "__main__":
    unittest.main()
