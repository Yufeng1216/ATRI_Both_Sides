"""The slow part of speaking, step by step: as in Genie, only that what the model remembers from one step to the next is
handed on instead of copied (a step takes 19 ms instead of 28). ATRI's voice and the residents' (resident_gsv.py) use it."""
import types

import numpy as np
import onnxruntime as ort


def t2s(self, ref_seq, ref_bert, text_seq, text_bert, ssl_content, encoder, first_stage_decoder, stage_decoder):
    x, prompts = encoder.run(None, {"ref_seq": ref_seq, "text_seq": text_seq, "ref_bert": ref_bert, "text_bert": text_bert, "ssl_content": ssl_content})
    give = [ort.OrtValue.ortvalue_from_numpy(v) for v in (x, prompts)]
    state = first_stage_decoder.run_with_ort_values(None, dict(zip(("x", "prompts"), give)))
    names, wanted, i = [v.name for v in stage_decoder.get_inputs()], [v.name for v in stage_decoder.get_outputs()], 0
    for i in range(500):
        if self.stop_event.is_set():
            return None
        y, emb, stop, *kept = stage_decoder.run_with_ort_values(wanted, dict(zip(names, state)))
        state = [y, emb, *kept]
        if stop.numpy():
            break
    y = state[0].numpy().copy()
    y[0, -1] = 0
    return np.expand_dims(y[:, -i:], axis=0)


def quicken(client):
    client.t2s_cpu = types.MethodType(t2s, client)
