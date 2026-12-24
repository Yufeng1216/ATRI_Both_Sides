"""Each row is cut, upper fabric, lower fabric, trim, second trim and shoes."""
MODELS = dict(shibu='Sendagaya_Shibu', vivi='Vivi', victoria='Victoria_Rubin',
              b='AvatarSample_B', shino='Sendagaya_Shino', a='AvatarSample_A')
STYLES = {
    'shibu': {
        'relay': 'ff733b 203656 fff4da 1f3a58 f5f1dd',
        'weekend': 'a6e2dd 495e89 ff7648 fff4df e97a45',
        'track': '20395a 243555 ff7739 ffefcb f17139'},
    'vivi': {
        'oven': 'fff4d9 609876 e04a48 fff4d9 794339',
        'summer': 'fff2df ffe5dc d94150 608764 b84446',
        'knit': 'c94851 54354b ffe6c0 7b2639 623c38'},
    'victoria': {
        'linen': 'fff1db 478272 aa415d f5cba9 7c394b',
        'rose': '22534b 22534b e3b075 b75a70 4a292d'},
    'b': {
        'vinyl': '493768 575369 ffc436 f2e8d5 fbf1d6',
        'beats': '8662be 302a47 fbc638 33284d e4c253'},
    'shino': {
        'river': 'f5f5ea 486786 506780 c2dadc 573f40',
        'hanabi': '253666 253666 ffaa86 d85657 98423d',
        'plum': '963e50 383954 f8dfbc 593143 443239'},
    'a': {
        'tea': '687f77 374e53 d7ceaa 29464a 473630',
        'books': 'd59352 604436 fde5b6 833f32 5c3623',
        'cedar': '735044 493238 e7b574 a34838 422c2a'}
}
for name, color in zip(MODELS, 'ed9972 f1adad 91b7a3 9887c6 93b7d0 b0b599'.split()):
    STYLES[name]['sleep'] = f'{color} {color} fff2dc eee0c9 dcd1c3'

WINTER = {'track', 'knit', 'rose', 'beats', 'plum', 'cedar'}
SKIRTS = {  # hem in fractions of the knee-to-ankle distance, flare, number of folds
    'oven': (.31, .235, 12), 'summer': (-.04, .275, 14), 'knit': (.12, .24, 12),
    'linen': (.71, .342, 12), 'rose': (.32, .267, 10), 'river': (.55, .275, 16),
    'hanabi': (.87, .264, 8), 'plum': (.45, .25, 14), 'books': (.61, .287, 10)}
