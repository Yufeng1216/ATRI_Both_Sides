"""A renamed or copied folder starts all the same (app/moved.py)."""
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))
import moved

OLD = "home = Z:\\old\\venv\\Scripts\nversion = 3.9.13\nbase-prefix = Z:\\old\\venv\nbase-executable = Z:\\old\\venv\\Scripts\\python.exe\n"


class MovedTest(unittest.TestCase):
    def venv(self, *parts):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        venv = os.path.join(d.name, "搬 家", "venv")
        os.makedirs(os.path.join(venv, "Scripts"))
        for p in parts:
            open(os.path.join(venv, "Scripts", p), "w").close()
        self.cfg = os.path.join(venv, "pyvenv.cfg")
        with open(self.cfg, "w", encoding="utf-8") as f:
            f.write(OLD)
        return venv

    def text(self):
        with open(self.cfg, encoding="utf-8") as f:
            return f.read()

    def test_one_that_carries_all_of_python_finds_itself(self):
        venv = self.venv("_ssl.pyd", "python39.zip")
        self.assertTrue(moved.settle(venv))
        self.assertEqual(self.text(), OLD.replace("Z:\\old\\venv", venv))
        self.assertFalse(moved.settle(venv))  # once is enough

    def test_an_ordinary_one_is_left_alone(self):
        self.assertFalse(moved.settle(self.venv()))
        self.assertEqual(self.text(), OLD)
        self.assertFalse(moved.settle(os.path.join(os.path.dirname(self.cfg), "none")))


if __name__ == "__main__":
    unittest.main()
