"""The six clips of 雪纺's voice, out of the recordings beside this project (Chiffon/docs/voice.md):

    python make_chiffon.py [folder with the recordings]   ->  chiffon.<mood>.flac, chiffon.said.json

音声素材：あみたろの声素材工房（https://amitaro.net/）. The rules there allow giving an original character this voice, in programs too, and
forbid passing the recordings on: what is written here stays on this computer (.gitignore). They speak Japanese; she speaks Chinese."""
import json
import os
import sys

import soundfile

HERE = os.path.dirname(os.path.abspath(__file__))
FROM = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "..", "..", "..", "Chiffon", "voice")
NIGHT = "yofukashi_late_night/ITAcorpus_amitaro_yofukashi_1.1/44.1k/emo/EMOTION100_%03d.wav"
GLAD = "runrun_happy/ITAcorpus_amitaro_runrun/emotion/44.1k/EMOTION100_%03d.wav"
CLIPS = {
    "calm": ("normal/44.1k/emotion/EMOTION100_027.wav", "彼女はハンドバッグを開けて家の鍵を探してみたが、見つからなかった。"),
    "happy": (GLAD % 49, "ウッド夫人が作ってくれるおいしい田舎風の料理を食べたし、ミルクをたくさん飲みました。"),
    "lively": (GLAD % 15, "どーすんの、このお店。完ッ全に閑古鳥が鳴いちゃってるじゃない。"),
    "soft": (NIGHT % 29, "牛乳はあなたの体に良いだろう、毎日飲んだほうがいい。"),
    "sad": (NIGHT % 74, "太陽も花も楽しめないし、私たちの子供時代も楽しめないのよ。"),
    "shy": ("sasayaki_whisper/44.1k/emotion/whisper_084.wav", "概してわれわれ日本人は、外国語を話すのに少し臆病すぎる。"),
}
for mood, (file, _) in CLIPS.items():
    x, rate = soundfile.read(os.path.join(FROM, file))
    soundfile.write(os.path.join(HERE, f"chiffon.{mood}.flac"), x if x.ndim == 1 else x.mean(axis=1), rate)
    print(mood, round(len(x) / rate, 1), "s")
with open(os.path.join(HERE, "chiffon.said.json"), "w", encoding="utf-8") as f:
    json.dump({"language": "japanese", **{mood: words for mood, (_, words) in CLIPS.items()}}, f, ensure_ascii=False, indent=1)
