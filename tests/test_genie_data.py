"""What her voice needs is fetched, whole, and only once (app/genie_data.py). Nothing is really downloaded here."""
import contextlib
import hashlib
import io
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))
import genie_data

FILES = {"GenieData/speaker_encoder.onnx": b"ears", "GenieData(Optional)/RoBERTa/RoBERTa.onnx": b"tone", "CharacterModels/other.bin": b"no", "README.md": b"no"}


class Answer(contextlib.nullcontext):
    def __init__(self, body=b"", listing=None):
        super().__init__(self)
        self.body, self.json = body, lambda: listing

    def raise_for_status(self):
        pass

    def iter_content(self, _size):
        yield self.body


class GenieDataTest(unittest.TestCase):
    def setUp(self):
        d = tempfile.TemporaryDirectory()
        self.addCleanup(d.cleanup)
        self.root, self.asked, self.spoilt = d.name, [], False

    def get(self, address, **_):
        if "/api/" in address:
            return Answer(listing=[{"type": "file", "path": p, "size": len(b), "lfs": {"oid": hashlib.sha256(b).hexdigest()}} for p, b in FILES.items()])
        self.asked.append(address)
        body = next(b for p, b in FILES.items() if address.endswith(genie_data.quote(p)))
        return Answer(b"lost" if self.spoilt else body)

    def run_it(self):
        with contextlib.redirect_stdout(io.StringIO()):
            return genie_data.complete(self.root, self.get)

    def test_both_parts_come_and_only_once(self):
        self.assertEqual(self.run_it(), 2)
        with open(os.path.join(self.root, "GenieData", "RoBERTa", "RoBERTa.onnx"), "rb") as f:
            self.assertEqual(f.read(), b"tone")
        self.assertEqual((self.run_it(), len(self.asked)), (0, 2))

    def test_a_damaged_one_is_not_kept(self):
        self.spoilt = True
        self.assertRaises(OSError, self.run_it)
        self.assertEqual([n for _, _, ns in os.walk(self.root) for n in ns], [])
        self.assertFalse(genie_data.there(self.root))


if __name__ == "__main__":
    unittest.main()
