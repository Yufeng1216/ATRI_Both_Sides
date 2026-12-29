"""Her picture: skinned on the graphics card, flat comic colours with one soft shadow (as home/page/ink.js paints people) and an ink line
round her. Everything here needs the window's own GL context to be current."""
import ctypes
import ctypes.util

import numpy as np
import OpenGL
OpenGL.ERROR_CHECKING = False  # a question to the card after every call: a third of her picture's time (what can fail is asked for below)
_find, ctypes.util.find_library = ctypes.util.find_library, lambda name: None  # the opengl32 that this program draws with already (gui.py --cpu), not the one in Windows' folder
try:
    from OpenGL import GL as gl  # noqa: E402
finally:
    ctypes.util.find_library = _find

HEAD = "#version 130\n"  # what the processor alone can draw as well (gui.py --cpu)
VERTEX = HEAD + """
in vec3 pos; in vec3 nor; in vec2 uv; in uvec4 bone; in vec4 much; in vec3 col;
uniform sampler2D bones; uniform mat4 look; uniform float line; uniform vec2 size; out vec2 at; out vec3 n; out vec3 dye;
mat3x4 b(uint i) { int y = int(i); return mat3x4(texelFetch(bones, ivec2(0, y), 0), texelFetch(bones, ivec2(1, y), 0), texelFetch(bones, ivec2(2, y), 0)); }
void main() {
  mat3x4 m = b(bone.x) * much.x + b(bone.y) * much.y + b(bone.z) * much.z + b(bone.w) * much.w; float all = max(much.x + much.y + much.z + much.w, .001);
  vec3 p = vec4(pos, 1.) * m / all; n = normalize(vec4(nor, 0.) * m); at = uv; dye = col; gl_Position = look * vec4(p, 1.);
  if (line > 0.) { vec2 way = (look * vec4(n, 0.)).xy * size; float far = length(way); if (far > 1e-5) gl_Position.xy += way / far * 2. * line / size * gl_Position.w; gl_Position.z += .0006 * gl_Position.w; }
}"""
FRAGMENT = HEAD + """
in vec2 at; in vec3 n; in vec3 dye; uniform sampler2D paint; uniform float line, face; out vec4 colour;
void main() {
  vec4 k = texture(paint, at); if (k.a < .5) discard; k.rgb *= dye; if (line > 0.) { colour = vec4(k.rgb * k.rgb * .22 + vec3(.05, .035, .06), 1.); return; }
  vec3 up = normalize(gl_FrontFacing ? n : -n); float tone = smoothstep(.0, .22, dot(up, normalize(vec3(-.42, .72, .56)))); tone = mix(.55 + .45 * (.3 + .7 * tone), 1., face);
  colour = vec4(k.rgb * mix(pow(k.rgb, vec3(.28, .5, .42)) * vec3(.93, .85, .9), vec3(1.), tone), 1.);
}"""


def _program():
    made = []
    for kind, text in ((gl.GL_VERTEX_SHADER, VERTEX), (gl.GL_FRAGMENT_SHADER, FRAGMENT)):
        s = gl.glCreateShader(kind)
        gl.glShaderSource(s, text)
        gl.glCompileShader(s)
        if not gl.glGetShaderiv(s, gl.GL_COMPILE_STATUS):
            raise RuntimeError(gl.glGetShaderInfoLog(s))
        made.append(s)
    p = gl.glCreateProgram()
    for s in made:
        gl.glAttachShader(p, s)
    for i, name in enumerate(("pos", "nor", "uv", "bone", "much", "col")):
        gl.glBindAttribLocation(p, i, name)
    gl.glLinkProgram(p)
    for s in made:
        gl.glDeleteShader(s)
    if not gl.glGetProgramiv(p, gl.GL_LINK_STATUS):
        raise RuntimeError(gl.glGetProgramInfoLog(p))
    return p


class Mesh:
    def __init__(self, part):
        self.name, self.count = part.name, len(part.tri)
        self.array = gl.glGenVertexArrays(1)
        self.kept = [int(b) for b in gl.glGenBuffers(7)]
        gl.glBindVertexArray(self.array)
        put = [(part.pos, 3, gl.GL_FLOAT, False), (part.nor, 3, gl.GL_BYTE, True), (part.uv, 2, gl.GL_UNSIGNED_SHORT, True),
               (part.bone, 4, gl.GL_UNSIGNED_SHORT, None), (part.much, 4, gl.GL_UNSIGNED_BYTE, True), (part.col, 3, gl.GL_UNSIGNED_BYTE, True)]
        for i, (data, n, kind, norm) in enumerate(put):
            data = np.ascontiguousarray(data)
            gl.glBindBuffer(gl.GL_ARRAY_BUFFER, self.kept[i])
            gl.glBufferData(gl.GL_ARRAY_BUFFER, data.nbytes, data, gl.GL_STATIC_DRAW if i else gl.GL_DYNAMIC_DRAW)
            gl.glEnableVertexAttribArray(i)
            wide = data.itemsize * n
            if norm is None:
                gl.glVertexAttribIPointer(i, n, kind, wide, ctypes.c_void_p(0))
            else:
                gl.glVertexAttribPointer(i, n, kind, norm, wide, ctypes.c_void_p(0))
        gl.glBindBuffer(gl.GL_ELEMENT_ARRAY_BUFFER, self.kept[6])
        gl.glBufferData(gl.GL_ELEMENT_ARRAY_BUFFER, part.tri.nbytes, part.tri, gl.GL_STATIC_DRAW)
        gl.glBindVertexArray(0)

    def shape(self, pos):
        gl.glBindBuffer(gl.GL_ARRAY_BUFFER, self.kept[0])
        gl.glBufferSubData(gl.GL_ARRAY_BUFFER, 0, pos.nbytes, pos)
        gl.glBindBuffer(gl.GL_ARRAY_BUFFER, 0)

    def close(self):
        gl.glDeleteVertexArrays(1, [self.array])
        gl.glDeleteBuffers(7, self.kept)


class Clothes:
    """Somebody in her clothes, on the card."""

    def __init__(self, dress):
        self.meshes, self.bones, self.paint = [Mesh(p) for p in dress.parts], int(gl.glGenTextures(1)), int(gl.glGenTextures(1))
        gl.glBindTexture(gl.GL_TEXTURE_2D, self.paint)
        gl.glPixelStorei(gl.GL_UNPACK_ALIGNMENT, 1)
        h, w = dress.picture.shape[:2]
        gl.glTexImage2D(gl.GL_TEXTURE_2D, 0, gl.GL_RGBA8, w, h, 0, gl.GL_RGBA, gl.GL_UNSIGNED_BYTE, dress.picture)
        gl.glGenerateMipmap(gl.GL_TEXTURE_2D)
        gl.glTexParameteri(gl.GL_TEXTURE_2D, gl.GL_TEXTURE_MIN_FILTER, gl.GL_LINEAR_MIPMAP_LINEAR)
        gl.glTexParameteri(gl.GL_TEXTURE_2D, gl.GL_TEXTURE_MAG_FILTER, gl.GL_LINEAR)
        gl.glTexParameterf(gl.GL_TEXTURE_2D, gl.GL_TEXTURE_LOD_BIAS, -0.3)
        gl.glBindTexture(gl.GL_TEXTURE_2D, 0)
        dress.picture = None  # it lies on the card now

    def shape(self, shapes):
        """shapes: what of her has changed (body.py: shapes)"""
        for name, points in shapes:
            for m in self.meshes:
                if m.name == name:
                    m.shape(points)

    def pose(self, skin):
        """skin: Rig.skin()"""
        gl.glActiveTexture(gl.GL_TEXTURE1)
        gl.glBindTexture(gl.GL_TEXTURE_2D, self.bones)
        gl.glPixelStorei(gl.GL_UNPACK_ALIGNMENT, 4)
        gl.glTexImage2D(gl.GL_TEXTURE_2D, 0, gl.GL_RGBA32F, 3, len(skin), 0, gl.GL_RGBA, gl.GL_FLOAT, np.ascontiguousarray(skin))
        for f in (gl.GL_TEXTURE_MIN_FILTER, gl.GL_TEXTURE_MAG_FILTER):
            gl.glTexParameteri(gl.GL_TEXTURE_2D, f, gl.GL_NEAREST)
        gl.glActiveTexture(gl.GL_TEXTURE0)
        gl.glBindTexture(gl.GL_TEXTURE_2D, self.paint)

    def close(self):
        for m in self.meshes:
            m.close()
        gl.glDeleteTextures([self.bones, self.paint])
        self.meshes = []


class Painter:
    SAMPLES = 4
    TWICE = 2  # painted so many times as large and made small again: thin lines, hair and the edges of what is cut out of her picture stay smooth

    def __init__(self):
        self.program = _program()
        if b"llvmpipe" in (gl.glGetString(gl.GL_RENDERER) or b"").lower():
            self.TWICE = 1  # the processor alone (gui.py --cpu) has enough to do
        self.at = {n: gl.glGetUniformLocation(self.program, n) for n in ("bones", "look", "line", "size", "paint", "face")}
        self.clothes, self.sheet = None, None

    def wear(self, dress):
        """These clothes from now on (pack.Dress)."""
        if self.clothes:
            self.clothes.close()
        self.clothes = Clothes(dress)

    def _sheets(self, w, h):
        if self.sheet and self.sheet[0] == (w, h):
            return self.sheet[1]
        self._tear()
        frame, (colour, deep) = int(gl.glGenFramebuffers(1)), gl.glGenRenderbuffers(2)
        gl.glBindFramebuffer(gl.GL_FRAMEBUFFER, frame)
        for spot, kind, what in ((gl.GL_COLOR_ATTACHMENT0, gl.GL_RGBA8, colour), (gl.GL_DEPTH_ATTACHMENT, gl.GL_DEPTH_COMPONENT24, deep)):
            gl.glBindRenderbuffer(gl.GL_RENDERBUFFER, what)
            gl.glRenderbufferStorageMultisample(gl.GL_RENDERBUFFER, min(self.SAMPLES, int(gl.glGetIntegerv(gl.GL_MAX_SAMPLES))), kind, w, h)
            gl.glFramebufferRenderbuffer(gl.GL_FRAMEBUFFER, spot, gl.GL_RENDERBUFFER, what)
        if gl.glCheckFramebufferStatus(gl.GL_FRAMEBUFFER) != gl.GL_FRAMEBUFFER_COMPLETE:
            raise RuntimeError("no picture to paint on")
        small, flat = int(gl.glGenFramebuffers(1)), int(gl.glGenRenderbuffers(1))  # where the samples are put together, still as large
        gl.glBindFramebuffer(gl.GL_FRAMEBUFFER, small)
        gl.glBindRenderbuffer(gl.GL_RENDERBUFFER, flat)
        gl.glRenderbufferStorage(gl.GL_RENDERBUFFER, gl.GL_RGBA8, w, h)
        gl.glFramebufferRenderbuffer(gl.GL_FRAMEBUFFER, gl.GL_COLOR_ATTACHMENT0, gl.GL_RENDERBUFFER, flat)
        self.sheet = ((w, h), frame, [int(colour), int(deep), flat], small)
        return frame

    def _tear(self):
        if self.sheet:
            gl.glDeleteFramebuffers(2, [self.sheet[1], self.sheet[3]])
            gl.glDeleteRenderbuffers(3, self.sheet[2])
            self.sheet = None

    def draw(self, them, w, h, onto, line=1.0):
        """them: [(Clothes, Rig.skin(), look)] of all who are to be seen, look: 4x4, from metres to the picture; w, h: pixels; onto: the frame it belongs in."""
        small, (w, h), line = (w, h), (w * self.TWICE, h * self.TWICE), line * self.TWICE
        gl.glBindFramebuffer(gl.GL_FRAMEBUFFER, self._sheets(w, h))
        gl.glViewport(0, 0, w, h)
        gl.glClearColor(0, 0, 0, 0)
        gl.glClear(gl.GL_COLOR_BUFFER_BIT | gl.GL_DEPTH_BUFFER_BIT)
        gl.glDisable(gl.GL_BLEND)
        gl.glEnable(gl.GL_DEPTH_TEST)
        gl.glDepthMask(True)
        gl.glUseProgram(self.program)
        gl.glUniform1i(self.at["bones"], 1)
        gl.glUniform1i(self.at["paint"], 0)
        gl.glUniform2f(self.at["size"], w, h)
        for clothes, skin, look in them:
            clothes.pose(skin)
            gl.glUniformMatrix4fv(self.at["look"], 1, True, look.astype(np.float32))
            for inked in (False, True):
                gl.glUniform1f(self.at["line"], line if inked else 0.0)
                if inked:
                    gl.glEnable(gl.GL_CULL_FACE)
                    gl.glCullFace(gl.GL_FRONT)
                for m in clothes.meshes:
                    if inked and m.name == "face":
                        continue
                    gl.glUniform1f(self.at["face"], 1.0 if m.name == "face" else 0.0)
                    gl.glBindVertexArray(m.array)
                    gl.glDrawElements(gl.GL_TRIANGLES, m.count, gl.GL_UNSIGNED_INT, None)
            gl.glDisable(gl.GL_CULL_FACE)
        gl.glBindVertexArray(0)
        gl.glDisable(gl.GL_CULL_FACE)
        gl.glDisable(gl.GL_DEPTH_TEST)
        gl.glUseProgram(0)
        gl.glActiveTexture(gl.GL_TEXTURE1)
        gl.glBindTexture(gl.GL_TEXTURE_2D, 0)
        gl.glActiveTexture(gl.GL_TEXTURE0)
        gl.glBindTexture(gl.GL_TEXTURE_2D, 0)
        gl.glBindFramebuffer(gl.GL_READ_FRAMEBUFFER, self.sheet[1])
        gl.glBindFramebuffer(gl.GL_DRAW_FRAMEBUFFER, self.sheet[3])
        gl.glBlitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.GL_COLOR_BUFFER_BIT, gl.GL_NEAREST)
        gl.glBindFramebuffer(gl.GL_READ_FRAMEBUFFER, self.sheet[3])
        gl.glBindFramebuffer(gl.GL_DRAW_FRAMEBUFFER, onto)
        gl.glBlitFramebuffer(0, 0, w, h, 0, 0, *small, gl.GL_COLOR_BUFFER_BIT, gl.GL_LINEAR)
        gl.glBindFramebuffer(gl.GL_FRAMEBUFFER, onto)

    def close(self):
        if self.clothes:
            self.clothes.close()
        self._tear()
        gl.glDeleteProgram(self.program)
