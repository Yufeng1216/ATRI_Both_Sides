"""What the voices keep in memory (ATRI's and the residents', both through Genie). As Genie loads a voice of 0.3 GB, 4 GB are taken:
the weights are copied several times on the way, and laid out a second time for the processor ("packed"), which makes no word faster here.
And two more models, needed only to listen to a clip once, stayed for ever. ease() puts that right; to be called before anything is loaded:
- weights go straight from their file into the model, once;
- what those two hear in a clip is kept as a file (data/voice_clips): they are loaded for a clip nobody has heard yet, and let go of again."""
import hashlib
import os
import threading

import numpy as np

CPU = ["CPUExecutionProvider"]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KEPT = os.path.join(ROOT, "data", "voice_clips")
REST = 60  # s after which a model nobody asks is let go of


def options(o=None):
    import onnxruntime as ort
    o = o or ort.SessionOptions()
    o.add_session_config_entry("session.disable_prepacking", "1")
    o.add_session_config_entry("session.use_device_allocator_for_initializers", "1")  # just as big as they are, not the next power of two
    return o


def load(onnx_path, fp16_bin_path, providers, sess_options=None):
    """In place of genie_tts.ModelManager.load_session_with_fp16_conversion."""
    import onnx
    import onnxruntime as ort
    model = onnx.load(onnx_path, load_external_data=False)
    whole = np.fromfile(fp16_bin_path, dtype=np.float16).astype(np.float32)
    names, parts = [], []
    for t in model.graph.initializer:
        if t.data_location == onnx.TensorProto.EXTERNAL:
            at = {e.key: e.value for e in t.external_data}
            first, long = int(at.get("offset", 0)) // 4, int(at["length"]) // 4
            names.append(t.name)
            parts.append(ort.OrtValue.ortvalue_from_numpy(whole[first:first + long].reshape(tuple(t.dims))))
    o = options(sess_options)
    o.add_external_initializers(names, parts)  # onnxruntime copies them into the model: ours go when this ends
    return ort.InferenceSession(model.SerializeToString(), o, providers=providers)


class Rare:
    """A model that is asked once for every clip. make() loads it."""
    def __init__(self, name, make):
        self.name, self.make, self.part, self.lock, self.timer = name, make, None, threading.Lock(), None

    def _file(self, given):
        h = hashlib.sha1(self.name.encode())
        for k in sorted(given):
            h.update(repr((k, given[k].shape, str(given[k].dtype))).encode())
            h.update(np.ascontiguousarray(given[k]).tobytes())
        return os.path.join(KEPT, f"{self.name}.{h.hexdigest()[:20]}.npy")

    def run(self, names, given):
        path = self._file(given)
        try:
            return [np.load(path, allow_pickle=False)]
        except (OSError, ValueError, EOFError):
            pass
        with self.lock:
            if self.timer:
                self.timer.cancel()
            self.part = self.part or self.make()
            heard = self.part.run(names, given)
            self.timer = threading.Timer(REST, self.rest)
            self.timer.daemon = True
            self.timer.start()
        try:
            os.makedirs(KEPT, exist_ok=True)
            part = f"{path}.{threading.get_ident()}.part"
            with open(part, "wb") as f:
                np.save(f, heard[0])
            os.replace(part, path)
        except OSError as e:
            print(f"[voice] clip not kept: {type(e).__name__}")
        return heard

    def rest(self):
        with self.lock:
            self.part = None


def ease():
    import onnxruntime as ort
    from genie_tts import ModelManager as G
    if G.load_session_with_fp16_conversion is load:
        return
    G.load_session_with_fp16_conversion = load
    F, m, lock = G.GSVModelFile, G.model_manager, threading.Lock()

    def plain(path):
        return ort.InferenceSession(path, options(), providers=CPU)

    def hubert():
        weights = F.HUBERT_MODEL_WEIGHT_FP16
        return load(F.HUBERT_MODEL, weights, CPU) if os.path.exists(weights) else plain(F.HUBERT_MODEL)

    def words():  # what a sentence means: asked for every one, so it stays
        with lock:
            if m.roberta_model is None and os.path.exists(F.ROBERTA_MODEL):
                m.roberta_tokenizer = G.Tokenizer.from_file(os.path.join(F.ROBERTA_TOKENIZER, "tokenizer.json"))
                m.roberta_model = plain(F.ROBERTA_MODEL)
        return m.roberta_model is not None

    m.load_roberta_model = words
    m.cn_hubert = Rare("hubert", hubert)
    if os.path.exists(G.SV_MODEL):
        m.speaker_verification_model = Rare("speaker", lambda: plain(G.SV_MODEL))
