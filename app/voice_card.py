"""The last step of speaking, from signs to sound, on the graphics card: it was more than half of the work and takes a third of a second there
(a sentence is ready in 4 s instead of 11 while the computer is busy). ATRI's voice (voice.py) and the residents' (resident_gsv.py) use it.
Only this step: all of it on the card would be 3 GB, which the city needs. It takes about 0.3 GB, 0.8 GB while it works, and gives the rest back.
Without a card of NVIDIA's, with too little room on it, or should it fail, the processor does it as before.
The card's own programs (CUDA 11, cuDNN) are those of torch in the venv, if it is installed there; nothing is taken from outside it."""
import os
import subprocess
import sys

CPU = ["CPUExecutionProvider"]
ROOM = 1500  # MB that must be free when a voice is loaded: its own and some for the city


def free():
    """MB of the card's memory nobody uses, 0 without such a card."""
    try:
        r = subprocess.run(["nvidia-smi", "--query-gpu=memory.free", "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=8,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        return int(r.stdout.split()[0])
    except (OSError, ValueError, IndexError, subprocess.SubprocessError):
        return 0


def _programs():
    """onnxruntime finds the card's programs only once Windows knows their folder."""
    folder = os.path.join(sys.prefix, "Lib", "site-packages", "torch", "lib")
    if not os.path.isfile(os.path.join(folder, "cudnn64_8.dll")):
        return False
    if folder not in os.environ["PATH"].split(os.pathsep):
        os.environ["PATH"] = folder + os.pathsep + os.environ["PATH"]
        os.add_dll_directory(folder)
    return True


def there():
    import onnxruntime as ort
    return "CUDAExecutionProvider" in ort.get_available_providers() and free() >= ROOM and _programs()


class Sound:
    """Stands where the engine expects that part of the model. make(providers) loads it."""
    def __init__(self, make):
        self.make, self.options = make, None
        if there():
            import onnxruntime as ort
            try:
                self.part = make([("CUDAExecutionProvider", {"cudnn_conv_algo_search": "HEURISTIC"}), *CPU])
                if self.part.get_providers()[0] == "CUDAExecutionProvider":
                    self.options = ort.RunOptions()
                    self.options.add_run_config_entry("memory.enable_memory_arena_shrinkage", "gpu:0")
                return
            except Exception as e:  # noqa: BLE001
                print(f"[voice] not on the card: {type(e).__name__}")
        self.part = make(CPU)

    def run(self, names, given):
        if self.options is None:
            return self.part.run(names, given)
        try:
            return self.part.run(names, given, self.options)
        except Exception as e:  # noqa: BLE001  no room left, or the card was lost: from now on without it
            print(f"[voice] the card gave up: {type(e).__name__}")
            self.part, self.options = self.make(CPU), None
            return self.part.run(names, given)


def hers(name, folder):
    """ATRI's voice is loaded by Genie, all of it for the processor: this part is put in place of its own."""
    from genie_tts.ModelManager import GSVModelFile as F, load_session_with_fp16_conversion, model_manager
    weights = os.path.join(folder, F.VITS_WEIGHT_FP16)
    if there() and os.path.isfile(weights):
        parts = model_manager.character_to_model[name.lower()]
        parts[F.VITS_FP32] = Sound(lambda p: load_session_with_fp16_conversion(os.path.join(folder, F.VITS_FP32), weights, p))
