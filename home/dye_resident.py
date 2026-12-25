"""Another set of cloths for a resident whose model stays exactly as it is: only its pictures are changed.

    python -I dye_resident.py some.vrm shibu welcome PICTURES   ->  page/residents/shibu.welcome.webp (and a .bin that says so)

PICTURES holds vest.png, ribbon.png, skirt.png and legs.png (of the last one only the socks are taken). Of 小涩 they are VRoid's own
"Welcome School Uniform 2019", made for this very cut: https://vroid.booth.pm/items/1305126 (free, may be changed, no credit asked)."""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image, ImageFilter

HOME = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HOME)
import pack_resident  # noqa: E402

GOES = {"Tops": "vest", "Accessory": "ribbon", "Bottoms": "skirt", "Body": "legs"}  # which picture belongs to which part


def light(im, much=0.8):
    """The page paints without the last curve of the screen, so a picture looks darker there: most of it is given back."""
    k = np.asarray(im.convert("RGB")).astype(float) / 255
    k = (1 - much) * k + much * pack_resident.screen(k)
    out = Image.fromarray((k.clip(0, 1) * 255 + 0.5).astype(np.uint8)).convert("RGBA")
    out.putalpha(im.getchannel("A") if im.mode == "RGBA" else 255)
    return out


def dye(path, name, style, pictures, out):
    def cloth(mat, im):
        for part, file in GOES.items():
            if part in mat:
                new = light(Image.open(os.path.join(pictures, file + ".png")))
                if file == "legs":  # her own skin stays; where the dark stockings were, there are the white socks
                    dark = np.asarray(im.convert("L")) < 110
                    dark[:im.height * 55 // 100] = False
                    where = Image.fromarray((dark * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(49)).filter(ImageFilter.GaussianBlur(5))  # with the soft edge they had
                    plain = Image.open(os.path.join(pictures, file + ".png")).convert("RGBA").resize(im.size)
                    return Image.composite(plain, im, where)
                new.putalpha(im.getchannel("A").resize(new.size))
                return new
        return im
    pack_resident.pack(path, name, out, cloth, f"{name}.{style}")
    head = json.dumps({"only": "picture"}).encode()
    head += b" " * (-len(head) % 4)
    with open(os.path.join(out, f"{name}.{style}.bin"), "wb") as f:
        f.write(struct.pack("<I", len(head)) + head)


if __name__ == "__main__":
    dye(*sys.argv[1:5], os.path.join(HOME, "page", "residents"))
