// How large you are: the block figure is 1.88 blocks tall by its pattern, the world's doors and storeys are built for less.
// One number for every planet; nobody else is changed by it. All that has to do with your size (eyes, steps, a hug) asks here.
'use strict'
const Measure = { YOU: 0.78, fit (you) { if (you.size !== Measure.YOU) you.group.scale.setScalar(you.size = Measure.YOU) } }
if (typeof module !== 'undefined') module.exports = Measure; else window.Measure = Measure
