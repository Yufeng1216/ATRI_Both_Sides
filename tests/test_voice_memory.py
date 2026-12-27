"""What the voices keep in memory (app/voice_memory.py)."""
import os
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

import moved  # noqa: E402,F401  before Qt and numpy
import numpy as np  # noqa: E402
import voice_memory  # noqa: E402


class VoiceMemoryTest(unittest.TestCase):
    def test_a_clip_is_listened_to_once_and_the_listener_goes(self):
        made, model = [], mock.Mock()
        model.run.side_effect = lambda names, given: [given["x"] * 2]
        with tempfile.TemporaryDirectory() as d, mock.patch.object(voice_memory, "KEPT", d):
            r = voice_memory.Rare("ear", lambda: made.append(1) or model)
            clip = {"x": np.arange(4, dtype=np.float32)}
            self.assertEqual(r.run(None, clip)[0].tolist(), [0, 2, 4, 6])
            self.assertIsNotNone(r.part)
            r.timer.cancel()
            r.rest()
            self.assertIsNone(r.part)
            self.assertEqual(r.run(None, clip)[0].tolist(), [0, 2, 4, 6])  # from its file: nothing is loaded
            self.assertEqual((len(made), len(os.listdir(d))), (1, 1))
            r.run(None, {"x": np.arange(5, dtype=np.float32)})  # another clip
            r.timer.cancel()
            self.assertEqual(len(made), 2)
            for f in os.listdir(d):  # broken files are made anew
                open(os.path.join(d, f), "wb").close()
            self.assertEqual(r.run(None, clip)[0].tolist(), [0, 2, 4, 6])
            r.timer.cancel()

    def test_weights_from_their_file_are_the_same_weights(self):
        import onnx
        from onnx import TensorProto, helper
        w = np.linspace(-1, 1, 600, dtype=np.float16).reshape(20, 30)
        t = TensorProto(name="w", data_type=TensorProto.FLOAT, dims=[20, 30], data_location=TensorProto.EXTERNAL)
        for k, v in (("location", "w.bin"), ("offset", str(8 * 4)), ("length", str(600 * 4))):
            t.external_data.add(key=k, value=v)
        g = helper.make_graph([helper.make_node("MatMul", ["x", "w"], ["y"])], "g", [helper.make_tensor_value_info("x", TensorProto.FLOAT, [1, 20])],
                              [helper.make_tensor_value_info("y", TensorProto.FLOAT, [1, 30])], [t])
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "m.onnx")
            onnx.save(helper.make_model(g, opset_imports=[helper.make_opsetid("", 17)], ir_version=9), path)
            np.concatenate([np.zeros(8, np.float16), w.reshape(-1)]).tofile(os.path.join(d, "w16.bin"))
            x = np.random.default_rng(1).random((1, 20), np.float32)
            y = voice_memory.load(path, os.path.join(d, "w16.bin"), voice_memory.CPU).run(None, {"x": x})[0]
        np.testing.assert_allclose(y, x @ w.astype(np.float32), rtol=1e-4, atol=1e-5)


if __name__ == "__main__":
    unittest.main()
