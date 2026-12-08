"""Pictures for her to look at: a screenshot of the window you are using, or a camera frame.

Both chat backends can see images (the local Qwen3.5 models and DeepSeek's deepseek-flash),
so 看屏幕, 窥屏 and the camera hand her the picture itself, not only words about it.
A picture is made in memory, sent with that one request and then dropped: it is never
written to disk, and the chat history keeps only the words. In 云端 mode it does go to
the cloud model's server with that request.

Images travel as base64 JPEG strings in a message's "images" list (Ollama's own form);
brain.py turns them into OpenAI "image_url" parts for the cloud API.
Switched off with `vision: false` in config.yaml (for a model that cannot see)."""
import base64
import io

MAX_SIDE = 1024  # px: plenty to read a window, and a few hundred tokens for the model
QUALITY = 80


def enabled(config):
    return bool(config.get("vision", True))


def encode(image, max_side=MAX_SIDE):
    """A PIL image as a base64 JPEG string, shrunk to fit max_side."""
    image = image.convert("RGB")
    if max(image.size) > max_side:
        image.thumbnail((max_side, max_side))
        # thumbnail keeps the aspect ratio
    buf = io.BytesIO()
    image.save(buf, "JPEG", quality=QUALITY)
    return base64.b64encode(buf.getvalue()).decode("ascii")


def window_shot(rect):
    """The screen area rect = (left, top, right, bottom), as an encoded image (or None)."""
    from PIL import ImageGrab
    left, top, right, bottom = rect
    if right - left < 20 or bottom - top < 20:
        return None
    return encode(ImageGrab.grab(bbox=rect, all_screens=True))


def camera_frame(frame):
    """An OpenCV frame (BGR array) as an encoded image."""
    from PIL import Image
    return encode(Image.fromarray(frame[:, :, ::-1]))


def data_url(image):
    """For OpenAI-style APIs."""
    return f"data:image/jpeg;base64,{image}"
