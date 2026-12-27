"""录音错别字助手 (dictation.py): names heard by ear are spelt right, right sentences stay as they are, and nobody waits."""
import json
import os
import re
import sys
import tempfile
import time
import unittest
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app"), os.path.join(ROOT, "tests")]

import dictation  # noqa: E402

RIGHT = {"我们去秋叶园吧": "我们去秋叶原吧", "亚托利你在哪": "亚托莉你在哪", "罗伯子你好乖": "萝卜子你好乖", "带我去前草寺看看": "带我去浅草寺看看", "色谷的路口人好多": "涩谷的路口人好多",
         "想去向日葵装睡觉": "想去向日葵庄睡觉", "我们坐新干县去京都": "我们坐新干线去京都", "去台厂坐摩天轮": "去台场坐摩天轮", "在见，明天见": "再见，明天见", "我因该会去": "我应该会去", "去池带看企鹅": "去池袋看企鹅"}
KEPT = ["这个元素周期表很难", "今天的会议主任没来", "打开B站搜一下 atri 的视频", "我在 3 点 45 分到 https://example.com/a?b=1", "他心里有数", "明天要早起去上班", "这家店的银制餐具很好看", "把窗户关上再睡觉", "Python 3.9 装好了吗",
        "我先洗个澡", "你说得对", "这条路两国都在修", "外面下雨了记得带伞", "他在写作业", "嗯", "我想听一首安静的歌", "帮我把音量调小一点", "她原来住在这里"]


class DictationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = tempfile.mkdtemp()
        cls.d = dictation.Dictation({"apps": {"网易云": {"aliases": ["云音乐"]}}, "dictation_words": ["林小满"]}, path=os.path.join(cls.dir, "d.json"))
        cls.d.load()

    def test_what_sounds_the_same_is_spelt_right(self):
        for heard, meant in RIGHT.items():
            self.assertEqual(self.d.fix(heard), meant)
        self.assertEqual(self.d.fix("打开网一云"), "打开网易云")
        self.assertEqual(self.d.fix("我是林晓满"), "我是林小满")

    def test_what_is_right_stays(self):
        for s in [*KEPT, *RIGHT.values()]:
            self.assertEqual(self.d.fix(s), s)
        with open(os.path.join(ROOT, "home", "npcs.json"), encoding="utf-8") as f:
            lines = [x for n in json.load(f).values() for x in n["lines"]]
        with open(os.path.join(ROOT, "personas", "persona.md"), encoding="utf-8") as f:
            lines += [s for s in re.split(r"[。！？\n]", f.read()) if s]
        self.assertEqual([(s, self.d.fix(s)) for s in lines if self.d.fix(s) != s], [])

    def test_it_is_quick(self):
        start = time.perf_counter()
        for _ in range(5):
            for s in KEPT:
                self.d.fix(s)
        self.assertLess((time.perf_counter() - start) / 5 / len(KEPT), 0.02)

    def test_your_typing_teaches_it(self):
        d = dictation.Dictation({}, path=os.path.join(self.dir, "e.json"))
        d.load()
        with mock.patch.object(d, "jieba") as j:
            j.get_FREQ.return_value = 0
            j.cut.side_effect = lambda s, HMM=True: ["桃丸子", "在哪"] if "桃丸子" in s else [s]
            d.learn("桃丸子在哪")
            d.learn("桃丸子在哪")
            self.assertEqual(d.fix("陶丸子"), "桃丸子")
        again = dictation.Dictation({}, path=os.path.join(self.dir, "e.json"))
        self.assertEqual(again.fix("陶丸子"), "桃丸子")

    def test_the_model_may_only_spell(self):
        d = dictation.Dictation({"dictation_ai": True}, path=os.path.join(self.dir, "f.json"))
        d.load()
        with mock.patch.object(d, "odd", return_value=True):
            for answer, want in (("我想吃苹果派", "我想吃苹果派"), ("好的，我知道了", "我想吃平果派"), ("我想吃苹果派！你呢", "我想吃平果派"), ("", "我想吃平果派")):
                d.ask = lambda *a, answer=answer, **k: answer
                self.assertEqual(d.fix("我想吃平果派"), want)
            d.ask = mock.Mock(side_effect=OSError)
            self.assertEqual(d.fix("我想吃平果派"), "我想吃平果派")  # no network
            d.ask, start = lambda *a, **k: time.sleep(4) or "我想吃苹果派", time.time()
            self.assertEqual(d.fix("我想吃平果派"), "我想吃平果派")  # too late
            self.assertLess(time.time() - start, 1.6)

    def test_most_sentences_never_reach_the_model(self):
        self.assertLess(sum(self.d.odd(s) for s in KEPT), 3)
        self.assertFalse(dictation.Dictation({}).ai)
        self.assertEqual(dictation.Dictation({"dictation": False}).fix("亚托利"), "亚托利")


if __name__ == "__main__":
    unittest.main()
