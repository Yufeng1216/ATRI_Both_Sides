"""Her voice, clip by clip: the queue of synthesised clips and playing them, on this
computer's speakers (pygame) or on the phone during a phone call.

Clips arrive from voice.py as (gen_id, path, expression, actions); a clip without a
path only carries tags. Each clip plays with its expression and actions, her mouth
follows it, and its file is deleted afterwards. A newer reply (gen_id) drops older clips.

The host (the Atri controller) is used through: gen_id, generating, avatar, bubble,
call, phone, trace, animate(expression, actions)."""
import os
import time

import pygame
from PyQt5.QtCore import QObject, QTimer, pyqtSignal

from speaker import Speaker

SPEAKER_RELEASE = 3.0  # seconds of quiet before the audio device is let go
NO_SPEAKER = 8.0  # s one waits for the device before the clip is let go
MIC_SETTLE = 1.5  # s after the mic closes: Bluetooth headsets leave call mode, output is lost meanwhile


def remove(path):
    try:
        os.remove(path)
    except OSError:
        pass


class Playback(QObject):
    began = pyqtSignal(str)  # a clip is heard now (subtitles.py)

    def __init__(self, host):
        super().__init__()
        self.host = host
        self.queue = []
        self.playing = None  # (gen_id, path, on the phone)
        self.quiet_since = time.time()  # the speaker is opened only while she talks
        self.mic_closed_at = 0.0  # when voice input last closed the mic (see pump)
        self.speaker = Speaker()  # opened and closed in a thread of its own
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.pump)
        self.timer.start(50)

    def busy(self):
        """A clip is playing or waiting."""
        return self.playing is not None or bool(self.queue)

    def add(self, gen, path, expression, actions):
        if gen != self.host.gen_id:
            if path:
                remove(path)
            return
        if path:
            self.host.trace.mark("voice")
        self.queue.append((gen, path, expression, actions))

    def clear(self):
        """Drop everything: what is waiting and what is playing."""
        for _, path, _, _ in self.queue:
            if path:
                remove(path)
        self.queue.clear()
        self.stop()

    def _still_playing(self):
        if self.playing and self.playing[2]:  # on the phone
            return self.host.phone.still_playing()
        return self.speaker.there and pygame.mixer.get_init() and pygame.mixer.music.get_busy()

    def pump(self):
        h = self.host
        if self.playing and self._still_playing():
            return
        if not (h.generating or self.busy()):
            # Let the audio device go when she is quiet, so Bluetooth headphones can
            # switch to another device instead of staying held by an idle stream.
            if self.speaker.want and time.time() - self.quiet_since > SPEAKER_RELEASE:
                self.speaker.close()
        else:
            self.quiet_since = time.time()
        if self.playing:
            self.stop()
        # Tag-only items carry no audio: animate and move straight on.
        while self.queue and not self.queue[0][1]:
            _, _, expression, actions = self.queue.pop(0)
            h.animate(expression, actions)
        if self.queue:
            # Right after voice input a Bluetooth headset is still switching back from its
            # hands-free mode: wait, then open the output afresh, or the line is not heard.
            if not h.call.active and time.time() - self.mic_closed_at < MIC_SETTLE:
                return
            if h.phone.takes_audio():
                self._play_on_phone(*self.queue.pop(0))
                return
            if self.speaker.there and self.speaker.opened_at < self.mic_closed_at:
                self.speaker.close()
                return
            if not self.speaker.open():
                if self.speaker.problem or self.speaker.waiting() > NO_SPEAKER:
                    _, path, expression, actions = self.queue.pop(0)
                    print("[audio] no speaker: not heard")
                    h.animate(expression, actions)
                    remove(path)
                    if not self.queue:
                        self.speaker.close()
                        self.speaker.problem = ""
                return
            gen, path, expression, actions = self.queue.pop(0)
            try:
                pygame.mixer.music.load(path)
                pygame.mixer.music.play()
            except pygame.error as e:
                print(f"Playback failed: {e}")
                remove(path)
                return
            print(f"[audio] playing {os.path.basename(path)}")
            self._started(gen, path, expression, actions, on_phone=False)
        elif not h.generating and h.bubble.isVisible() and not h.bubble.hide_timer.isActive():
            h.bubble.hide_later(6000)

    def _play_on_phone(self, gen, path, expression, actions):
        """手机通话: the clip goes to the phone; she moves and lip-syncs here as usual."""
        if not self.host.phone.play(path):
            remove(path)
            return
        self._started(gen, path, expression, actions, on_phone=True)

    def _started(self, gen, path, expression, actions, on_phone):
        h = self.host
        h.trace.mark("play")
        h.avatar.start_lipsync(path)
        h.animate(expression, actions)
        self.playing = (gen, path, on_phone)
        if h.call.active:
            h.call.play(path)  # so the call can tell her voice from yours
        h.bubble.hide_timer.stop()
        self.began.emit(path)

    def stop(self):
        self.host.call.play(None)
        if self.playing:
            if self.playing[2]:
                self.host.phone.stop_clip()
            elif self.speaker.there and pygame.mixer.get_init():
                pygame.mixer.music.stop()
                try:
                    pygame.mixer.music.unload()
                except (AttributeError, pygame.error):
                    pass
            remove(self.playing[1])
            self.playing = None
            self.quiet_since = time.time()
