// What she wears has two names: the doll's (doll_her.js) and the model's (her_closet.json). Which of one stands for which of the other,
// for home/her_wardrobe.js and her_body.js alike.
const HerClothes = {
  FIRST: 'sailor',
  OLD: { sundress: 'lemon_dress', yukata: 'frill_top', swimsuit: 'lemon_dress', pajamas: 'hand_me_down_pajamas', spring: 'lemon_cardigan', summer: 'frill_top', autumn: 'pinafore_dress', winter: 'pinafore_cardigan' },
  BACK: { sailor_shoes: 'sailor', lemon_dress: 'sundress', lemon_cardigan: 'spring', frill_top: 'summer', pinafore_dress: 'autumn', pinafore_cardigan: 'winter', night_cozy: 'pajamas', hand_me_down_pajamas: 'pajamas' }
}
if (typeof module !== 'undefined') module.exports = HerClothes; else window.HerClothes = HerClothes
