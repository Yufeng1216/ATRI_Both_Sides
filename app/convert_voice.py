"""Turns a GPT-SoVITS voice (v2 or v2ProPlus) into the form Genie-TTS speaks with, once per voice:
    venv\\Scripts\\python app\\convert_voice.py <GPT model.ckpt> <SoVITS model.pth> onnx_model/<name>
It needs PyTorch, which she herself does not: venv\\Scripts\\python -m pip install torch==2.0.0"""
import importlib.util
import os
import sys

import genie_data


def problem(args):
    """Why it cannot be done, or ""."""
    if len(args) != 3:
        return __doc__
    lost = [p for p in args[:2] if not os.path.isfile(p)]
    if lost:
        return "Not found: " + ", ".join(lost)
    if importlib.util.find_spec("torch") is None:
        return "PyTorch is missing. Run:  venv\\Scripts\\python -m pip install torch==2.0.0"
    if not genie_data.there():
        return "GenieData is missing. Run setup.bat first."
    return ""


def convert(ckpt, pth, folder):
    genie_data.words()
    import genie_tts
    os.makedirs(folder, exist_ok=True)
    genie_tts.convert_to_onnx(ckpt, pth, folder)


if __name__ == "__main__":
    wrong = problem(sys.argv[1:])
    if wrong:
        sys.exit(wrong)
    convert(*sys.argv[1:])
