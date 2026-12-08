"""拍照分享 on a phone call: a photo taken (or picked) on the phone, for her to see.

The phone page shrinks the photo and sends it as base64 JPEG ({"type": "photo"}); here it
is checked to really be a picture and encoded again (vision.py), which also drops its
metadata (where and when it was taken), before it goes to the model with that one turn.
Like every picture it is not saved: the chat history keeps only that you sent one."""
import base64
import binascii
import io

import vision

MAX_BYTES = 6 * 1024 * 1024  # what the phone sends is far smaller; anything bigger is refused

PROMPT = ("（主人在电话里用手机拍了张照片发给你看，照片附在后面。像打电话时收到照片那样，"
          "自然地说说你看到了什么，可以接着问问他；看不清的别编造。"
          "他只听得到你的声音，一两句话就好，动作和表情他看不到。）")
RECORD = "（主人在电话里给你发了一张照片）"


def picture(data):
    """The phone's base64 photo as an image for the model, or None if it is not one."""
    from PIL import Image, ImageOps, UnidentifiedImageError
    try:
        raw = base64.b64decode(str(data or ""), validate=True)
        if not raw or len(raw) > MAX_BYTES:
            return None
        image = Image.open(io.BytesIO(raw))
        image.load()
        return vision.encode(ImageOps.exif_transpose(image))
    except (binascii.Error, ValueError, OSError, UnidentifiedImageError, Image.DecompressionBombError):
        return None
