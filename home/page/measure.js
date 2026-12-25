// How large people are. The rule is the passers-by: a grown-up of 1.67 m is 1.8 blocks, so a metre is 1.08 blocks (the
// residents, resident_body.js). She has the head of a doll, 4.9 of them to her height: with a face as large as the others'
// she is 1.4 m; your block head makes you 1.45 m. One number each for every planet; eyes, steps, a hug and the camera ask here.
'use strict'
const HEAD = { a: 1.17, b: 1.18, vivi: 1.05, shibu: 1.09, shino: 1.09, victoria: 1.04 } // by model: small heads a little larger, so that all faces are alike
const Measure = { YOU: 0.7, HER: 0.82, HEAD, fit (you, her) { for (const [who, size] of [[you, Measure.YOU], [her, Measure.HER]]) if (who.size !== size) who.group.scale.setScalar(who.size = size) } }
if (typeof module !== 'undefined') module.exports = Measure; else window.Measure = Measure
