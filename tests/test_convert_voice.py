"""The converter says what is missing before it starts (app/convert_voice.py)."""
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))
import convert_voice


class ConvertVoiceTest(unittest.TestCase):
    def test_says_what_is_missing(self):
        here = os.path.abspath(__file__)
        self.assertIn("convert_voice.py", convert_voice.problem([]))
        self.assertIn("gone.ckpt", convert_voice.problem(["gone.ckpt", here, "out"]))
        with mock.patch.object(convert_voice.importlib.util, "find_spec", return_value=None):
            self.assertIn("pip install torch", convert_voice.problem([here, here, "out"]))
        with mock.patch.object(convert_voice.importlib.util, "find_spec", return_value=object()):
            with mock.patch.object(convert_voice.genie_data, "there", return_value=False):
                self.assertIn("setup.bat", convert_voice.problem([here, here, "out"]))
            with mock.patch.object(convert_voice.genie_data, "there", return_value=True):
                self.assertEqual(convert_voice.problem([here, here, "out"]), "")


if __name__ == "__main__":
    unittest.main()
