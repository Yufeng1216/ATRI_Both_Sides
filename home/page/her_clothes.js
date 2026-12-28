// Which model she is, and what her clothes are called with each. The models stand in her/ (her/说明.md; ../her_models.js). Every model has clothes of its own; so that
// she can change from one to another, each says which of its own stands for which of the doll's (for_doll) and the other way round (as_doll).
// For home/her_wardrobe.js and her_body.js alike.
const HerClothes = {
  // the same thing in the cupboard of `to`, given its name in anybody's; '' when there is no such thing. all: every model there is
  named (id, to, all) {
    const has = (i) => to.wardrobe.some((o) => o.id === i); if (!id) return ''; if (has(id)) return id
    for (const m of all) { const d = m.wardrobe.some((o) => o.id === id) && (m.as_doll || {})[id] || ((to.for_doll || {})[id] ? id : ''); if (d && has((to.for_doll || {})[d])) return to.for_doll[d]; if (d && has(d)) return d } return ''
  }
}
if (typeof module !== 'undefined') module.exports = HerClothes; else window.HerClothes = HerClothes
