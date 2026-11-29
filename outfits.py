"""Outfits for ATRI: the model's own garments plus colour variants made at render time.

The model has three garments (sailor dress, camisole + pumpkin shorts, swimsuit), two
pairs of shoes, and a tie / shorts that are separate meshes. The garments are drawn in
the same mesh as her skin, so a plain mesh tint would dye her legs too. Instead each
frame is drawn twice: once normally, once with only the garment mesh lit (the mask).
A small shader then recolours pixels that are inside the mask *and* look like fabric
(not skin-coloured), keeping the original shading.
"""

import ctypes
from ctypes import c_float, c_int, c_uint

from PyQt5.QtGui import (QOpenGLContext, QOpenGLFramebufferObject, QOpenGLFramebufferObjectFormat,
                         QOpenGLShader, QOpenGLShaderProgram)

GL_COLOR_BUFFER_BIT = 0x4000
GL_BLEND, GL_DEPTH_TEST, GL_STENCIL_TEST, GL_SCISSOR_TEST, GL_CULL_FACE = 0x0BE2, 0x0B71, 0x0B90, 0x0C11, 0x0B44
GL_TEXTURE_2D, GL_TEXTURE0, GL_TEXTURE1 = 0x0DE1, 0x84C0, 0x84C1
GL_ARRAY_BUFFER, GL_FRAMEBUFFER, GL_TRIANGLE_STRIP = 0x8892, 0x8D40, 0x0005


class _GL:
    """GL entry points resolved through Qt, so they always match the context Qt created
    (PyOpenGL may load a different opengl32.dll than the one in use, e.g. in --cpu mode)."""

    SIGNATURES = {
        "glViewport": [c_int, c_int, c_int, c_int],
        "glClearColor": [c_float, c_float, c_float, c_float],
        "glClear": [c_uint],
        "glEnable": [c_uint],
        "glDisable": [c_uint],
        "glBindBuffer": [c_uint, c_uint],
        "glBindFramebuffer": [c_uint, c_uint],
        "glActiveTexture": [c_uint],
        "glBindTexture": [c_uint, c_uint],
        "glDrawArrays": [c_uint, c_int, c_int],
    }

    def __init__(self, ctx):
        module = ctypes.windll.kernel32.GetModuleHandleW("opengl32.dll")
        get_proc = ctypes.windll.kernel32.GetProcAddress
        get_proc.restype = ctypes.c_void_p
        get_proc.argtypes = [ctypes.c_void_p, ctypes.c_char_p]
        for name, args in self.SIGNATURES.items():
            addr = int(ctx.getProcAddress(name.encode()) or 0)
            if not addr and module:
                addr = get_proc(module, name.encode()) or 0
            if not addr:
                raise RuntimeError(f"OpenGL function {name} not available")
            setattr(self, name, ctypes.WINFUNCTYPE(None, *args)(addr))

GARMENT_MESH = {"sailor": "ArtMesh0", "camisole": "ArtMesh37", "swimsuit": "ArtMesh62"}
GARMENT_PARAMS = {
    "sailor": {},
    "camisole": {"Param18": 30},
    "swimsuit": {"Param17": 30},
}
SHOE_PARAMS = {None: {}, "sandals": {"Param19": 30}, "loafers": {"Param20": 30}}
TIE_MESH = "ArtMesh36"
SHORTS_MESH = "ArtMesh92"


def _rgb(hex_color):
    hex_color = hex_color.lstrip("#")
    return tuple(int(hex_color[i:i + 2], 16) / 255 for i in (0, 2, 4))


# name: description, garment, shoes, shorts, fabric colour, trim colour, tie (multiply, screen), shorts colour.
# Full fabric recolour is only used on the sailor dress: the camisole and swimsuit meshes share
# near-white highlights with her skin, so only pale tints are safe there.
OUTFITS = {
    "水手服": dict(hint="平时穿的白色水手服", garment="sailor"),
    "上学水手服": dict(hint="水手服配小皮鞋", garment="sailor", shoes="loafers"),
    "樱花水手服": dict(hint="淡粉色水手服、玫红领边", garment="sailor", shoes="sandals",
                   fabric="#ffd6e4", trim="#e0607e", tie=("#ffffff", "#3a1020")),
    "海军水手服": dict(hint="深蓝水手服、白领边", garment="sailor", shoes="loafers",
                   fabric="#34456e", trim="#e8eef8", tie=("#c02030", None)),
    "哥特黑裙": dict(hint="黑色裙子、暗红领边（病娇时很合适）", garment="sailor", shoes="loafers",
                 fabric="#2a2730", trim="#8c1c2c", tie=("#3a3a3a", None)),
    "薄荷夏装": dict(hint="薄荷绿裙子、凉鞋", garment="sailor", shoes="sandals",
                 fabric="#d4f2e4", trim="#3fa88a", tie=("#ffe08a", "#402000")),
    "薰衣草裙": dict(hint="淡紫色裙子", garment="sailor", shoes="sandals",
                 fabric="#e4dcf6", trim="#7c64c8", tie=("#b090ff", None)),
    "奶茶毛衣裙": dict(hint="奶茶色裙子、咖啡色领边", garment="sailor", shoes="loafers",
                  fabric="#e6d2bc", trim="#7a5238", tie=("#a06a40", None)),
    "睡衣": dict(hint="白色吊带睡裙和南瓜裤", garment="camisole", shorts=True),
    "柠檬水手服": dict(hint="柠檬黄裙子、橙色领边（元气）", garment="sailor", shoes="sandals",
                  fabric="#fff1b8", trim="#e89a20", tie=("#4a8cff", None)),
    "酒红学院风": dict(hint="酒红色裙子、米白领边", garment="sailor", shoes="loafers",
                  fabric="#7a2638", trim="#f2e8d6", tie=("#222222", None)),
    "粉色睡衣": dict(hint="淡粉色吊带睡裙", garment="camisole", shorts=True,
                 fabric="#ffe4ee", shorts_color="#ff9ab8"),
    "白色泳装": dict(hint="白色泳装、凉鞋（去海边）", garment="swimsuit", shoes="sandals"),
}
DEFAULT_OUTFIT = "水手服"
NIGHT_OUTFIT = "睡衣"


ALL_OUTFIT_PARAMS = ("Param17", "Param18", "Param9", "Param19", "Param20")


def outfit_params(name):
    """Absolute values for every garment/shoe parameter (others reset to 0)."""
    o = OUTFITS.get(name, OUTFITS[DEFAULT_OUTFIT])
    params = {pid: 0.0 for pid in ALL_OUTFIT_PARAMS}
    params.update(GARMENT_PARAMS[o["garment"]])
    params.update(SHOE_PARAMS[o.get("shoes")])
    if o.get("shorts"):
        params["Param9"] = 30
    return params


VERTEX = """
attribute vec2 pos;
varying vec2 uv;
void main() { uv = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }
"""

FRAGMENT = """
uniform sampler2D colorTex;
uniform sampler2D maskTex;
uniform vec3 fabric;
uniform vec3 trim;
uniform float useFabric;
uniform float useTrim;
varying vec2 uv;

vec3 rgb2hsv(vec3 c) {
    vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
    vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
    vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
    float d = q.x - min(q.w, q.y);
    return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}

void main() {
    vec4 c = texture2D(colorTex, uv);
    if (c.a < 0.004) { gl_FragColor = c; return; }
    vec4 m = texture2D(maskTex, uv);
    // Inside the garment mesh (and not covered by hair etc.) the mask pass matches the colour pass.
    float inside = 1.0 - clamp(length(c.rgb - m.rgb) * 6.0, 0.0, 1.0);
    vec3 rgb = c.rgb / c.a;
    vec3 hsv = rgb2hsv(rgb);
    float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
    float warm = step(hsv.x, 0.13) + step(0.93, hsv.x);
    // Measured on this model: fabric saturation ~0.03 (90% < 0.08), skin >= 0.145 even in highlights.
    float skin = warm * smoothstep(0.07, 0.12, hsv.y);              // skin, buttons: keep
    float white = (1.0 - smoothstep(0.07, 0.12, hsv.y)) * (1.0 - skin);  // fabric
    float blue = step(0.42, hsv.x) * step(hsv.x, 0.66) * smoothstep(0.18, 0.32, hsv.y);  // trim
    vec3 outc = rgb;
    outc = mix(outc, fabric * clamp(luma * 1.08, 0.0, 1.0), white * inside * useFabric);
    outc = mix(outc, trim * clamp(luma / 0.55, 0.0, 1.3), blue * inside * useTrim);
    gl_FragColor = vec4(clamp(outc, 0.0, 1.0) * c.a, c.a);
}
"""


class OutfitRenderer:
    """Draws the model with the current outfit. Call paint() from inside paintGL."""

    def __init__(self):
        self.name = DEFAULT_OUTFIT
        self.program = None
        self.fbo_color = None
        self.fbo_mask = None
        self.size = (0, 0)
        self.drawable_index = {}
        self.gl = None

    def set_outfit(self, name):
        if name in OUTFITS:
            self.name = name

    # --- GL setup ---
    def _ensure(self, w, h):
        if self.gl is None:
            self.gl = _GL(QOpenGLContext.currentContext())
        if self.program is None:
            self.program = QOpenGLShaderProgram()
            self.program.addShaderFromSourceCode(QOpenGLShader.Vertex, VERTEX)
            self.program.addShaderFromSourceCode(QOpenGLShader.Fragment, FRAGMENT)
            self.program.bindAttributeLocation("pos", 0)
            if not self.program.link():
                raise RuntimeError(self.program.log())
        if (w, h) != self.size:
            fmt = QOpenGLFramebufferObjectFormat()
            fmt.setAttachment(QOpenGLFramebufferObject.CombinedDepthStencil)
            self.fbo_color = QOpenGLFramebufferObject(w, h, fmt)
            self.fbo_mask = QOpenGLFramebufferObject(w, h, fmt)
            self.size = (w, h)

    # --- per frame ---
    def apply_params(self, model):
        """Garment / shoes parameters. Call after model.Update()."""
        for pid, value in outfit_params(self.name).items():
            model.SetParameterValue(pid, value)

    def touched_params(self):
        return set(ALL_OUTFIT_PARAMS)

    def _set_mesh_colors(self, model, outfit):
        if not self.drawable_index:
            self.drawable_index = {d: i for i, d in enumerate(model.GetDrawableIds())}
        idx = self.drawable_index
        for mesh in (TIE_MESH, SHORTS_MESH):
            model.SetDrawableMultiplyColor(idx[mesh], 1, 1, 1, 1)
            model.SetDrawableScreenColor(idx[mesh], 0, 0, 0, 1)
        tie = outfit.get("tie")
        if tie:
            model.SetDrawableMultiplyColor(idx[TIE_MESH], *_rgb(tie[0]), 1)
            if tie[1]:
                model.SetDrawableScreenColor(idx[TIE_MESH], *_rgb(tie[1]), 1)
        if outfit.get("shorts_color"):
            model.SetDrawableMultiplyColor(idx[SHORTS_MESH], *_rgb(outfit["shorts_color"]), 1)

    def paint(self, widget, model, clear):
        """Draw `model` into `widget`'s framebuffer with the current outfit."""
        outfit = OUTFITS.get(self.name, OUTFITS[DEFAULT_OUTFIT])
        self._set_mesh_colors(model, outfit)
        if not outfit.get("fabric") and not outfit.get("trim"):
            clear()
            model.Draw()
            return

        ratio = widget.devicePixelRatioF()
        w, h = max(1, int(widget.width() * ratio)), max(1, int(widget.height() * ratio))
        self._ensure(w, h)
        gl = self.gl

        self.fbo_color.bind()
        gl.glViewport(0, 0, w, h)
        clear()
        model.Draw()

        # Mask: only the garment mesh keeps its colour, everything else drawn black.
        self.fbo_mask.bind()
        gl.glViewport(0, 0, w, h)
        clear()
        garment = self.drawable_index[GARMENT_MESH[outfit["garment"]]]
        for i in range(len(self.drawable_index)):
            if i != garment:
                model.SetDrawableMultiplyColor(i, 0, 0, 0, 1)
        model.Draw()
        for i in range(len(self.drawable_index)):
            if i != garment:
                model.SetDrawableMultiplyColor(i, 1, 1, 1, 1)
        self._set_mesh_colors(model, outfit)

        gl.glBindFramebuffer(GL_FRAMEBUFFER, widget.defaultFramebufferObject())
        gl.glViewport(0, 0, w, h)
        gl.glClearColor(0, 0, 0, 0)
        gl.glClear(GL_COLOR_BUFFER_BIT)
        gl.glDisable(GL_BLEND)
        gl.glDisable(GL_DEPTH_TEST)
        gl.glDisable(GL_STENCIL_TEST)
        gl.glDisable(GL_SCISSOR_TEST)
        gl.glDisable(GL_CULL_FACE)
        gl.glBindBuffer(GL_ARRAY_BUFFER, 0)

        p = self.program
        p.bind()
        gl.glActiveTexture(GL_TEXTURE1)
        gl.glBindTexture(GL_TEXTURE_2D, self.fbo_mask.texture())
        gl.glActiveTexture(GL_TEXTURE0)
        gl.glBindTexture(GL_TEXTURE_2D, self.fbo_color.texture())
        p.setUniformValue("colorTex", 0)
        p.setUniformValue("maskTex", 1)
        fab = outfit.get("fabric")
        trim = outfit.get("trim")
        p.setUniformValue("fabric", *(_rgb(fab) if fab else (1.0, 1.0, 1.0)))
        p.setUniformValue("trim", *(_rgb(trim) if trim else (1.0, 1.0, 1.0)))
        p.setUniformValue("useFabric", 1.0 if fab else 0.0)
        p.setUniformValue("useTrim", 1.0 if trim else 0.0)
        quad = [(-1.0, -1.0), (1.0, -1.0), (-1.0, 1.0), (1.0, 1.0)]
        p.enableAttributeArray(0)
        p.setAttributeArray(0, quad)
        gl.glDrawArrays(GL_TRIANGLE_STRIP, 0, 4)
        p.disableAttributeArray(0)
        p.release()
        gl.glEnable(GL_BLEND)
