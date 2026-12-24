// The hour in the world. It is the computer's own until you turn it with the little sun in the corner of the window (page/dial.js);
// then it runs on from there, until you give it back or Home is closed. Only light, streets and shops go by it: what she does and
// what she knows of the time come from the desktop (app/features/home.py) and stay with the real clock.
const real = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 }
const C = { shift: 0, real, hour: (now = real()) => (now + C.shift) % 24 }
C.set = (h) => { C.shift = Number.isFinite(h) ? ((h - real()) % 24 + 24) % 24 : 0; if (C.shift < 0.02 || C.shift > 23.98) C.shift = 0 } // anything else than an hour: back to the real one
module.exports = C
