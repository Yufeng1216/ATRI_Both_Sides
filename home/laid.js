// Where the shops and people of Tokyo have found room and how high Kyoto lies is the same every time, and takes seconds to work out: it is
// done here once and read by the page and by this program (page/laid.js).  node laid.js: again; far.js does it too, check.js says when it is due.
const fs = require('fs'); const path = require('path'); const crypto = require('crypto'); const { execFileSync } = require('child_process')
const FROM = ['planet', 'walk', 'town', 'spots', 'bamboo_yard', 'bamboo_town', 'tokyo_map', 'tokyo_inside', 'tokyo_rooms', 'tokyo_sites', 'kyoto_map', 'kyoto_land']; const FILE = path.join(__dirname, 'page', 'laid.js')
const made = () => { const h = crypto.createHash('sha1'); for (const n of FROM) h.update(fs.readFileSync(path.join(__dirname, 'page', n + '.js'), 'utf8').replace(/\r/g, '')); return h.digest('hex').slice(0, 12) }
const due = () => { try { return !fs.readFileSync(FILE, 'utf8').includes(`made: '${made()}'`) } catch { return true } }
function write () { // in a program of its own, which has not read the old one
  const all = execFileSync(process.execPath, [__filename, 'print'], { maxBuffer: 1e8, env: { ...process.env, LAID: 'no' } }).toString()
  fs.writeFileSync(FILE, `// Written by ../laid.js, not by hand.\n/* eslint-disable */\nconst Laid = { made: '${made()}', ...${all} }\nif (typeof module !== 'undefined') module.exports = Laid; else window.Laid = Laid\n`)
}
module.exports = { write, due }
if (require.main === module) {
  if (process.argv[2] === 'print') { const S = require('./page/tokyo_sites'); require('./far').scenes('window.BAMBOO = BambooTown.laid', 'none'); const bamboo = globalThis.BAMBOO; const K = require('./page/kyoto_land'); process.stdout.write(JSON.stringify({ bamboo, tokyo: Object.fromEntries(Object.entries(S.WARDS).map(([k, t]) => [k, [t.places, t.people]])), kyoto: Buffer.from(K.net().buffer).toString('base64') })) } else write()
}
