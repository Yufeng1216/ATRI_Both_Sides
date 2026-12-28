// The models ATRI can be (page/her/说明.md): page/her/which.json names them in the order they are asked for, page/her/<id>.json says what one
// brings along. The first whose files are there it is; app/body3d/pack.py chooses the same way for the desktop.
'use strict'
const fs = require('fs'); const path = require('path')
const HER = path.join(__dirname, 'page', 'her')
const read = (name) => { try { return JSON.parse(fs.readFileSync(path.join(HER, name), 'utf8')) } catch { return null } }
const known = (read('which.json') || []).map((id) => ({ ...read(id + '.json'), id })).filter((m) => m.wardrobe) // also those whose files are elsewhere: she may have put something of theirs on once
for (const m of known) { const there = m.wardrobe.filter((o) => fs.existsSync(path.join(HER, `${m.id}.${o.id}.bin`))); m.here = there.length > 0; if (m.here) m.wardrobe = there }
const she = known.find((m) => m.here) || known[known.length - 1] || { id: '', wardrobe: [] }
// for her window: what page/her_body.js has to know of them
const told = () => known.map(({ id, called, drawn, tall, here, wardrobe, for_doll, as_doll, looks }) => ({ id, called, drawn, tall, here, wardrobe: wardrobe.map((o) => ({ id: o.id })), for_doll, as_doll, looks }))
module.exports = { known, she, told }
