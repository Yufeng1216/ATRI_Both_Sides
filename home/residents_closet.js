// What somebody has to wear, as they see it when they open the cupboard. Nobody writes that down for them: whoever has a cupboard of files
// (page/residents/<model>.closet.json, measured by pack_chiffon.js) sees what is in there now; the others what stands in their own file.
// What of it they put on they decide themselves (app/resident_choice.py); residents_wardrobe.js chooses when no model answers.
'use strict'
const fs = require('fs'); const path = require('path')
const AT = path.join(__dirname, 'page'); const kept = {}; const at = (who) => `${who.folder || 'residents'}/${who.model}`
const DAYS = { 睡衣居家: ['睡觉', '居家'], 日常: ['日常', '上学', '跑步'], 裙子礼服: ['周末', '跳舞', '祭典', '圣诞', '万圣节'], 女仆和工作: ['烘焙'], 冬天和节日: ['保暖', '圣诞'], 运动: ['跑步'] }

const warm = (o) => 0.45 * o.sleeve + 0.35 * o.leg + (o.group === '冬天和节日' ? 0.4 : 0)
function words (o) { // the label as one reads it
  const hem = o.leg > 0.85 ? '长到脚踝' : o.leg > o.knee + 0.12 ? '到小腿' : o.leg > o.knee - 0.12 ? '到膝盖' : '膝盖以上'; const w = warm(o)
  return [o.colours.join('和') + (o.colours.length ? '色' : ''), o.sleeve > 0.75 ? '长袖' : o.sleeve > 0.4 ? '半袖' : o.sleeve > 0.12 ? '短袖' : '无袖', hem, w > 0.75 ? '暖和' : w < 0.4 ? '轻薄' : ''].filter(Boolean).join('，')
}
function labels (model) { // read again when it has changed: things come and go
  const file = path.join(AT, model + '.closet.json'); let at; try { at = fs.statSync(file).mtimeMs } catch { return null }
  if (!kept[model] || kept[model].at !== at) { try { kept[model] = { at, all: JSON.parse(fs.readFileSync(file, 'utf8')) } } catch { return kept[model] ? kept[model].all : null } } return kept[model].all
}
const there = (model, id) => fs.existsSync(path.join(AT, `${model}${id === 'original' ? '' : '.' + id}.bin`))

// → [{ id, name, looks, when }]
function list (who) {
  const all = labels(at(who)); const mine = who.wardrobe || []; if (!all) return mine.filter((w) => w.name)
  return mine.filter((w) => all[w.id] && there(at(who), w.id)).map((w) => { const o = all[w.id]; const name = w.name || o.name; return { id: w.id, name, group: o.group, looks: `${name}（${words(o)}）`, when: w.when || [...(DAYS[o.group] || ['日常']), ...(o.group !== '睡衣居家' && warm(o) > 0.75 ? ['保暖'] : []), ...(o.group !== '睡衣居家' && warm(o) < 0.4 ? ['轻装'] : [])] } })
}
const sleeps = (o) => !!o && (o.when || []).includes('睡觉')
// for the model: [[id, what one sees]]
const shown = (who) => list(who).map((o) => [o.id, (o.group ? `${o.group}：` : '') + (o.name && !String(o.looks).startsWith(o.name) ? `${o.name}，${o.looks}` : o.looks)])
module.exports = { list, shown, sleeps, words }
