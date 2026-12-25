// What Tokyo is papered with, as in the real one: every floor of a narrow house let to somebody else, each with a lit
// box on the fin at the corner and its name on a band, a list of the floors by the door, bargains, menus with prices,
// flags on poles, posters, billboards on the roof. All the names are made up. The boards themselves: signs.js.
// THE RULE: nothing is seen on more than three boards in the whole city. Whoever wants something written takes the next
// one from here; what has run out is null, and then there is no board. reset() before Tokyo is drawn, always in the same order.
'use strict'
const Ads = (() => {
  const H = Math.PI / 2; const INK = '#231c3a'; const W = '#ffffff'; const R = '#d8231c'; const Y = '#ffe14a'; const N = '#1f3f86'; const G = '#2f8a5a'; const P = '#e0508a'; const O = '#f08a2a'; const K = '#221c30'; const T = '#1f8f9a'; const V = '#6a4ab8'; const C = '#fff3d8'; const B = '#2f86c4'
  const DARK = 0x302f39; const STEEL = [0x7f8fa3, 0xd5dee8]
  const of = (list, n) => list[((n % list.length) + list.length) % list.length]
  // Ground and letters: one word for each pair
  const INKS = {
    red: [R, W], redy: [R, Y], white: [W, R], blue: [B, W], navy: [N, W], navyy: [N, Y], sky: ['#dfe8f0', N], wblue: [W, B], wnavy: [W, N], wgreen: [W, G], wteal: [W, T], teal: [T, W], tealy: [T, Y], green: [G, W], greenc: [G, C], yellow: [Y, INK], yred: [Y, R], ynavy: [Y, N], cream: [C, R], creamg: [C, G], creamn: [C, N], cink: [C, INK],
    pink: [P, W], rose: ['#ffe0ea', P], roseg: ['#ffe0ea', G], black: [K, W], blacky: [K, Y], blackp: [K, P], blackc: [K, '#6af0ff'], blacko: [K, O], blackg: [K, '#7dff8a'], violet: [V, W], violety: [V, Y], lilac: ['#d8c4f0', '#4a2a7a'], orange: [O, W], oink: [O, INK], wine: ['#7a1c3a', C], brown: ['#5a3a2c', C], coffee: ['#8a5a34', C], wood: ['#5a2a1c', '#ffe9ae'],
    night: ['#15204a', Y], dusk: ['#1b2a58', '#ffe9ae'], moss: ['#2f4a3a', C], mossy: ['#2f4a3a', Y], wheat: ['#e8b878', '#5a3414'], sand: ['#d8b878', INK], lime: ['#c8ecb0', G], mint: ['#9ad8c0', INK], slate: ['#46576b', W], eel: ['#3a2a24', '#ffb84a'], paper: ['#f4f1ea', INK], brick: ['#a8281c', C], plum: ['#6a3a4a', C], ice: ['#d8f0ff', B]
  }
  // who rents a floor: [name, what they say, picture, ground, letters]
  const TENANTS = `居酒屋 とり蔵|生ビール 290円|🍺|red;カラオケ 音の国|30分 100円〜|🎤|pink;ひかり歯科|夜8時まで診療|🦷|wblue;英会話ハロー|無料体験レッスン|💬|blue;麻雀 白龍|学生半額|🀄|green;まんが喫茶 巣ごもり|シャワー完備|📚|yellow
整体 ほぐし庵|60分 2,980円|💆|creamg;占いの館 月詠|手相・タロット|🔮|violety;個室焼肉 炎|食べ放題 3,480円|🔥|blacko;サウナ ゆらり|男女別・水風呂14度|♨️|teal;古着屋 時計うさぎ|1着 500円から|👗|rose;中古レコード 針音|高価買取中|🎵|blacky
進学塾 桜門|今年の合格 128名|🌸|white;レンタル会議室|1時間 800円|🪑|sky;ダーツバー BULL|投げ放題|🎯|wine;もんじゃ 下町亭|全42種|🍳|orange;沖縄料理 てぃだ|泡盛 80種類|🌺|blue;ギター教室 六弦|初心者歓迎|🎸|coffee
コンタクト屋さん|検査15分|👁️|wteal;脱毛サロン つる|初回 100円|✨|rose;チケット王|新幹線 格安|🎫|yred;法律事務所 天秤|相談無料|⚖️|navy;24時間ジム 鉄|月 2,980円|💪|blackg;猫カフェ ひなたぼっこ|保護猫 23匹|🐈|wheat
すっぽん料理 亀八|創業 大正三年|🐢|moss;パスタ ナポリ座|ランチ 850円|🍝|green;インドカレー ガネーシャ|ナンおかわり自由|🍛|oink;四川飯店 辣|麻婆豆腐 激辛|🌶️|redy;美容室 HANA|カット 3,300円|💇|paper;ネイル きらり|当日予約OK|💅|pink
貸衣装 はれの日|成人式・七五三|👘|brick;将棋道場 飛車|手ぶらでどうぞ|♟️|cink;パソコン修理の達人|即日お渡し|💻|blue;鍵の110番|年中無休|🔑|yellow;そろばん教室 玉算|幼児から|🧮|coffee;ボルダリング 岩山|見学自由|🧗|tealy
立ち飲み 八兵衛|全品 300円|🍶|wood;天ぷら 揚羽|昼天丼 980円|🍤|cream;韓国料理 ソウル亭|サムギョプサル|🥓|red;ゲームバー 8BIT|レトロ機 300本|🕹️|blackc;写真館 ひかり|証明写真 5分|📷|sky;旅のそら|温泉 1泊 9,800円|🧳|blue
質・買取 大黒|金 本日高値|💰|yred;内科 小児科 すみれ|土曜も診療|🏥|wgreen;ホットヨガ 蓮|体験 500円|🧘|lilac;メガネの眼鏡丸|一式 5,500円|👓|teal;バレエ教室 白鳥|3歳から|🩰|rose;ジャズ喫茶 ブルー|珈琲 600円|🎷|dusk
うなぎ 川ひろ|備長炭|🐟|eel;うどん 讃岐丸|かけ 390円|🍜|creamn;餃子の満点|一皿 6個 240円|🥟|yred;お好み焼き ぼん|鉄板席 36|🥞|redy;タイ古式 サワディー|足つぼ 30分|👣|sand;ペットホテル わん|一泊 3,000円|🐕|mint
司法書士 田所|相続・登記|📝|wnavy;劇団 雨やどり|公演中 前売2,500円|🎭|violet;ライブハウス 轟|開場 18:30|🥁|blacky;プラネタリウムバー|星空 21時から|🌌|night;手芸のいとや|ボタン 4,000種|🧵|cream;金魚すくいの店|1回 300円|🐠|ice
スパイス研究所|本日のカレー 3種|🧪|orange;ワイン食堂 樽|グラス 500円|🍷|wine;抹茶 茶々|濃い 抹茶パフェ|🍵|greenc;ドローン教室 とんぼ|免許 最短2日|🚁|sky;ロボット工房 歯車|見学できます|🤖|blue;相席ラウンジ 縁|女性無料|🥂|pink
かに道場|北海道直送|🦀|red;焼き鳥 とり平|1本 120円|🍗|blacko;寿司 海幸|おまかせ 6,000円|🍣|wnavy;ハンバーグ 石窯|200g 1,180円|🍔|wood;ピザ窯 マルコ|マルゲリータ 900円|🍕|green;タピオカ 珠々|黒糖ミルク 550円|🧋|wheat
とんかつ 豚珍|キャベツおかわり|🐖|cream;串カツ 二度漬|1本 100円|🍢|ynavy;しゃぶしゃぶ 湯気|食べ放題 2,980円|🍲|teal;蕎麦処 更月|十割 1,100円|🥢|moss;ドーナツ まる|揚げたて 160円|🍩|rose;パン工房 麦|焼き上がり 15時|🥐|wheat
たこ焼き 蛸次郎|8個 500円|🐙|redy;果実店 もぎたて|メロン 1,980円|🍈|lime;牡蠣小屋 波|1個 190円|🦪|blue;クラフトビール 泡|常時 20種|🍻|coffee;日本酒 蔵元|利き酒 3種 900円|🍶|navy;かき氷 雪うさぎ|天然氷|🍧|ice
皮膚科 アレルギー科|ネット予約|🩺|wteal;鍼灸 つぼ吉|肩こり 腰痛|📍|greenc;耳鼻咽喉科 みみ|花粉症|👂|oink;動物病院 肉球|夜間対応|🐾|wheat;薬局 くすりばこ|処方せん受付|💊|wgreen;献血ルーム しずく|お菓子あります|🩸|white
書道教室 墨|毎週水曜|🖌️|cink;ピアノ教室 ドレミ|発表会あり|🎹|black;料理教室 おたま|男性歓迎|🥘|orange;着付け教室 帯揚|全8回|👘|violet;囲碁サロン 天元|席料 1,000円|⚫|sand;マジックバー 種なし|ショー 20時|🎩|blackp
空手道場 正拳|子ども 月 5,000円|🥋|paper;社交ダンス 蘭|シニア歓迎|💃|wine;声優養成所 こだま|説明会 毎週土曜|🎙️|blue;プログラミング塾 改行|小学生から|👾|blackc;釣具 うきうき|生き餌あります|🎣|tealy;自転車 風車|パンク 800円|🚲|ynavy
カメラ買取 絞り|即現金|📸|red;楽器の弦楽堂|試奏できます|🎻|wood;模型と塗料 接着|1/144 入荷|✈️|sky;文具 インク沼|万年筆 300本|✒️|navy;帽子屋 つば広|小さめあります|👒|sand;時計修理 歯車堂|電池 1,100円|⌚|dusk
花束の店 芍薬|当日配達|💐|roseg;切手 コイン 古泉|記念硬貨|🪙|mossy;アロマ ねむり木|ラベンダー|🕯️|lilac;きのこの店 かさ|生しいたけ|🍄|cream;お香 白檀|体験 1,500円|🪷|plum;扇子と団扇 すずし|名入れします|🪭|white
引っ越しの蟻|単身 19,800円|🐜|oink;探偵社 影|秘密厳守|🕵️|black;結婚相談 赤い糸|成婚率 6割|💍|rose;税理士 数野|確定申告|🧮|wnavy;貸倉庫 とびら|1畳 5,000円|📦|yellow;カプセルホテル 繭|一泊 3,200円|🛌|dusk
シーシャ 雲の上|終電まで|☁️|violet;卓球酒場 スマッシュ|1時間 700円|🏓|green;ボウリング 倒|1ゲーム 580円|🎳|blue;脱出ゲーム 密室|制限時間 60分|🗝️|blacky;銭湯 富士の湯|大人 550円|🗻|blue;名曲喫茶 らいおん|私語はお静かに|🦁|wood;手相 夢見堂|10分 1,000円|🖐️|violety`
    .split(/[;\n]/).map((q) => { const [t, sub, icon, ink] = q.split('|'); return [t, sub, icon, ...INKS[ink]] })
  // More of them: a name and a trade, so no two are alike. A trade: what it is called | its colours | a picture and what they say; {700}: a price, never quite the same
  const NAMES = 'みなと こまどり 三日月 つばき 青葉 あさひ ことり 花見川 銀の匙 もくれん 北風 雨宿り くるみ 千歳 若竹 はやぶさ 夕凪 たんぽぽ 七福 小春 すみれ野 白波 鈴の音 松風 ゆず 朝顔 星の砂 桃源 青い鳥 ひまわり 木漏れ日 遠雷 うぐいす 十六夜 かえで 三毛猫 海鳴り 風鈴 つくし 麦わら 小梅 金木犀 ほたる 銀河 せせらぎ 雪割草 きつね坂 天の川 もみじ かもめ 八重桜 すずらん 花火 虹の橋 なのはな 渡り鳥 月見草 赤とんぼ 水琴 ふくろう 竹とんぼ 流れ星 あおぞら わかば いろは 千鳥 うさぎ坂 南風 つむぎ 結び 朝霧 ぽんぽこ'.split(' ')
  const TRADES = `食堂|cream redy creamn|🍚日替わり定食 {700}円|🐟焼き魚定食 {820}円|🍤ミックスフライ {900}円|🥘肉じゃが 小鉢つき|🍛カレー 大盛り無料|🥢朝定食 7時から
書店|navy cink moss|📖新刊 入荷しました|📚まんが 売場 2倍|🔖しおり さしあげます|📕文芸 辞書 地図|📗絵本の読み聞かせ|📘参考書 春の陣
珈琲店|brown dusk wheat|☕自家焙煎 {520}円|🍰ケーキセット {880}円|🥪厚切りトースト|🍮固めのプリン {450}円|🫘豆 100g {680}円|☕おかわり半額
クリニック|wteal wblue wgreen|🩺予約制 当日も可|💉予防接種 受付中|🌡️発熱外来 別入口|🩻健康診断 半日|🩺女性医師 在籍|😷花粉症 早めに
写真室|sky black rose|📷記念写真 家族で|👘七五三 前撮り|🎓卒業アルバム|📸証明写真 {900}円|🐕ペットと一緒に|🖼️焼き増し 1枚から
酒場|redy blacko navy|🍺生 {380}円 ずっと|🍶熱い酒 はじめました|🍢煮込み {420}円|🐙たこわさ {330}円|🍗唐揚げ 山盛り|🎏二階に大広間
ゼミナール|wnavy ynavy white|✏️無料体験 2週間|📐数学だけでもOK|🎯志望校 合格まで|📝定期テスト対策|🏫自習室 22時まで|🧠記憶術 公開中
旅行社|blue tealy orange|🧳春の宿 いちご狩り|🗻富士山 日帰り|🚢船の旅 三泊四日|♨️湯めぐり {9800}円〜|🦌奈良 京都 二日間|✈️離島 早割あり
ギャラリー|paper black sky|🖼️入場無料 今週まで|🎨若手作家 五人展|🏺うつわ展 即売あり|📷街角写真展|🗿木彫りの熊たち|🖌️日本画 小品展
バレエ団|rose pink violet|🩰生徒募集 大人も|🦢白鳥の湖 抜粋|🎀発表会 三月|🩰床は本物の木です|💫レッスン見学会|👯初心者クラス 火曜
印房|brick cink wine|🔖はんこ 30分|💮実印 桐箱つき|📛ゴム印 その日に|🐉落款 彫ります|✍️表札も うけます|🔏銀行印 {2800}円
鍼灸院|greenc creamg wteal|📍初回 半額|💪肩 腰 ひざ|🌿お灸 あたたか|😌眠れない方へ|🦶足のむくみに|🏃運動の後に
ビリヤード|blacky green dusk|🎱1時間 {600}円|🎱初心者台 あります|🏆毎月 大会|🎱キュー 貸出無料|🌙朝5時まで|🥤飲み物つき {900}円
製麺|yred cream navyy|🍜自家製 太麺|🥢ゆで時間 7分|🌾国産小麦だけ|📦おみやげ 3食入|🍜替玉 1回無料|🥚味玉 {120}円
設計事務所|sky wnavy slate|📐家づくり相談|🏠小さな家が得意|🪵木の家 三十年|🌳中庭のある暮らし|🪜耐震 お調べします|🏡模型 見られます
生花|roseg lime pink|💐お祝いに 当日OK|🌹バラ 1本 {300}円|🪴観葉植物 貸出|🌷球根 入りました|💒式場 飾ります|🌼小さな花束 {500}円
商事|slate navy sky|🏢本社 5F|🌏輸入 輸出|📦在庫 あります|🤝創業 五十年|🚚全国へ 翌日|🧾見積り 無料
音楽院|dusk black cream|🎼ピアノ 声楽|🎻弦楽 体験日|🎺吹奏楽 応援|🎹練習室 {800}円|🎶音大受験 科|🎤ボイトレ 30分
手芸店|cream rose lilac|🧶毛糸 200色|🧵刺しゅう糸 全色|🪡針供養 二月|🧸ぬいぐるみキット|👜持ち手 リボン|🪢組ひも教室
ベーカリー|wheat brown cream|🥖朝7時から|🥐クロワッサン {240}円|🍞食パン 予約制|🥯もちもちベーグル|🍛揚げたてカレーパン|🥪サンド 12時に
証券|navyy wnavy green|📈口座 無料|💹はじめの一歩 講座|🐂相談窓口 2F|📊積立 {1000}円から|🐖こつこつ貯める|🗞️朝の市況 配布
理容室|white navy sky|💈カット {1800}円|🪒顔そり 蒸しタオル|💈予約なしでどうぞ|👦こども {1200}円|💇白髪ぼかし|🧴頭皮 すっきり
温泉|teal blue wood|♨️露天あり|🛁大人 {900}円|🧖岩盤浴 二階|🥛湯上がりの一本|🌲ひのき風呂|🌙深夜も営業
語学学院|blue yellow wnavy|🌍8か国語|🗽英語 朝の部|🥐フランス語 入門|🏮中国語 週2回|💃スペイン語 会話|📖検定 対策
劇場|violet wine blacky|🎭本日 二回公演|🎟️当日券 {2500}円|🤹大道芸 特集|👻怪談の夜|🎬舞台あいさつ|🎪千秋楽まで あと少し
炉端焼|eel wood redy|🐟魚は朝どれ|🔥炭火 目の前で|🦑いか一夜干し|🌽とうもろこし {380}円|🦐車えび 塩焼き|🍶地酒 三十種
編集部|yellow black white|📰原稿 募集|🖋️持ち込み 歓迎|📅締切 金曜|☕徹夜 禁止|📚創刊 二十周年|📰号外 出ました
出版|moss wnavy brick|📚月刊 発売中|📖自費出版 相談|🗺️地図と時刻表|📕辞書 改訂しました|🐛図鑑 虫の巻|📒手帳 来年版
アニメ工房|orange blue pink|🎬見学 土日|✏️原画 募集|🎨背景美術 展|🎞️上映会 無料|👁️作画 がんばり中|🎙️声の収録 見学
ゲーム開発室|blackc violety blue|🎮求人あり|🕹️試遊 できます|👾新作 開発中|🎲卓上ゲーム部門|🧩謎とき 募集|🐛虫取り 手伝って
天文同好会|night dusk violety|🔭屋上 21時|🌠流星群 観測会|🪐土星の輪 見えます|🌙月面 案内|🛰️手作り衛星|✨星座早見 配布
甘味処|rose creamg brown|🍡あんみつ {680}円|🍵抹茶セット {850}円|🍧氷 はじめました|🥮どら焼き 焼きたて|🫘おしるこ {560}円|🍡三色だんご
鮮魚|blue wnavy redy|🐠本日 まぐろ|🐙活だこ 入荷|🦀毛がに あります|🐟三枚おろし 無料|🦪かき 生で|🎣朝の市場から
スタジオ|blackp black violety|🎧貸切 可|🥁ドラム 常設|🎸機材 無料|🎙️配信部屋 {1500}円|🎚️録音 一曲から|💃鏡 一面
眼科|wblue wteal sky|👁️コンタクト|👓めがね 処方|🔍視力 すぐ測定|👶こどもの目|💧ドライアイ|🩺白内障 日帰り
茶舗|greenc creamg moss|🍵新茶 入荷|🫖急須 いろいろ|🌿ほうじたて|🍃玉露 100g {1800}円|🍵試飲 どうぞ|📦贈り物に
洋裁店|wine sky rose|🧵お直し 即日|👖すそ上げ {700}円|👗一着から仕立て|👔ワイシャツ 仕立て|🪡ボタン付け 無料|🧥裏地 替えます
会計|wnavy slate cink|🧮決算 相談|🧾領収書 まとめて|📁会社 つくれます|💴給与 計算|📆期限 忘れずに|📊経理 代行
保育園|yellow lime rose|🧸空きあり|🐣ゼロ歳から|🖍️お絵かきの日|🌳屋上に園庭|🎵リズム遊び|🍙手作り給食
ホテル|dusk wine slate|🛎️一泊 朝食付|🛏️空室あり {6800}円〜|🌃最上階 展望風呂|🧳荷物 預かります|🥐朝食 焼きたて|🗝️連泊 割引
鉄板焼|blacko red wood|🥩和牛 {2900}円|🦐海老 貝 野菜|🔥目の前で焼きます|🧄にんにく 別皿|🍳締めは焼飯|🥂記念日 ケーキ
中華楼|redy yred black|🥟焼餃子 {390}円|🍜担々麺 {880}円|🍤海老チリ 辛さ三段|🍚半チャンセット|🐼飲茶 14時から|🥠点心 食べ放題
バル|green wine oink|🫒生ハムとオリーブ|🍷赤 白 泡 {480}円|🥘パエリア 二人前|🧀チーズ 十五種|🐟いわし 酢漬け|💃土曜 フラメンコ
スポーツ|blue redy ynavy|🏀ストリートの靴|⚽部活 応援割|🎾ガット 張替え|⛷️板と靴 {29800}円|🏃走り方 教室|⚾グラブ 型付け
楽器|wood black tealy|🎷管楽器 修理|🎸ギター 弦 全種|🥁スティック 一本から|🪗アコーディオン|🎹中古ピアノ|🪈笛 百本
不動産|orange green white|🏠空室 多数|🔑鍵 その日に|🐈猫と住める部屋|🚉駅から三分|🏢事務所 さがします|📦引越し 紹介
銀行|green navy sky|🏦窓口 15時まで|🐖つもり貯金|🏠住まいの資金|💳カード すぐ発行|💱両替 できます|🪙硬貨 数えます
体操教室|orange blue lime|🤸逆上がり 必勝|🏅選手コース|👶親子で ころころ|🧘やわらか体操|🏋️大人の跳び箱|🤸見学 自由
模型店|wnavy yred slate|🚂鉄道 Nゲージ|✈️飛行機 1/72|🏯お城シリーズ|🎨塗料 全色|🔧工作台 使えます|🚢艦船 予約中
古書店|cink brown moss|📜和本 古地図|📚三冊 {500}円|🔍探します あの本|🎬映画パンフ|📮絵はがき 明治|📖全集 ばら売り
電機|navyy yellow blue|💡電球 一個から|📻ラジオ 修理|🔋電池 引取り|🧊冷蔵庫 配送無料|🌀扇風機 早い者勝ち|🎧試聴 できます
着物店|plum violet brick|👘ゆかた {3900}円|🪭帯 小物|🧺洗い張り|👘仕立て 直し|🌸成人式 相談会|🧵反物 蔵出し
酒店|navy moss cream|🍶地酒 蔵から|🍷ワイン 箱売り|🍺樽生 貸出|🥃試飲 金曜|📦熨斗 承ります|🍾祝い酒 名入れ
家具|wood wheat sky|🪑椅子 張替え|🛋️ソファ 展示品|🛏️寝てみてください|🗄️桐たんす|🪵一枚板|💡照明 二割引
金物|slate yred cink|🔨釘 一本から|🔪包丁 研ぎます|🔩ねじ 三千種|🍳鉄のフライパン|🔑合鍵 {500}円|🪣ほうき ちりとり
鞄店|brown wine dusk|👜革 手縫い|🎒通学 六年保証|🧳車輪 直します|👝小銭入れ {2400}円|💼名入れ 無料|👜持ち手 交換
玩具|yred pink blue|🧸ぬいぐるみ 天国|🪁凧 こま めんこ|🚗ミニカー 新色|🧩1000ピース|🪀ヨーヨー 名人来店|🎲双六 復刻
水族室|teal ice night|🐠熱帯魚 80種|🪼くらげ 癒やし|🐢亀 甲羅干し|🌿水草 {380}円|🐟めだか 生まれた|🧽水槽 掃除します
弓道場|paper moss wnavy|🏹体験 {1500}円|🎯的中 三本で記念品|🥋袴 貸します|🏹朝稽古 6時|🧘静かに 入場|🏹段位 審査会
落語亭|wine yellow cink|🪭昼席 {1200}円|😄前座 無料|🏮夜席 18時半|🍵お茶つき|🎤飛び入り 大会|🦊怪談噺 特集
洋食|cream wine redy|🍳オムライス {980}円|🍛ハヤシ 三日煮込み|🥩ポークソテー|🦐海老フライ 二本|🍝ナポリタン {850}円|🥄お子様ランチ
おでん|eel navy cream|🍢大根 {150}円|🥚玉子 味しみ|🍢つゆ 継ぎ足し|🌶️からし 自家製|🏮屋台から三代|🍶コップ酒 {350}円
豆腐店|wnavy ice lime|🫘絹 もめん|🥛豆乳 しぼりたて|🍳厚揚げ 夕方4時|🥣おから 無料|💧地下水|🔔ラッパの音で
製菓|rose brown wheat|🍪缶入り 詰合せ|🍫板チョコ 手割り|🍬飴 十二色|🎂誕生日 前日まで|🍮焼き菓子 {180}円|🌰栗 季節限定
消防設備|red yred slate|🧯点検 まかせて|🚨警報器 交換|🧑‍🚒訓練 出張|🔦非常灯 {3800}円|🧯使い方 教えます|🚪避難口 確認
清掃社|teal lime wblue|🧹床 ぴかぴか|🪟窓 十階まで|🧽エアコン 分解|🫧浴室 {9800}円|🧺大そうじ 予約|🧼お試し 一時間
翻訳室|slate dusk paper|📝契約書 論文|🌐二十言語|🎧通訳 派遣|📜古文書 読みます|💌手紙 一通から|🎬字幕 つけます
気象|sky blue night|☔傘 必要な日 教えます|🌤️週末 予報|🌪️台風 速報|🌸開花 予想|❄️初雪 当てます|🌈虹 出やすい時刻
撮影所|black oink violet|🎬エキストラ 募集|🎥時代劇 セット|💡照明 助手 求む|🎞️短編 大会|📣監督 不在|👘衣装 貸出
植木店|green lime moss|🪴盆栽 手入れ|🌲剪定 一本から|🌱苗 {120}円|🍋実のなる木|🌵サボテン 三十種|🍁紅葉 予約`
    .split('\n').map((q) => { const [t, inks, ...say] = q.split('|'); return { t, inks: inks.split(' ').map((k) => INKS[k]), say: say.map((s) => /^([^\u3040-\u30ff\u4e00-\u9fff0-9A-Za-z]+)(.*)$/.exec(s).slice(1)) } })
  const price = (t, n) => t.replace(/\{(\d+)\}/g, (_, p) => { const v = Math.round(p * (1 + 0.06 * ((n * 3) % 5)) / 10) * 10; return v >= 1000 ? Math.floor(v / 1000) + ',' + String(v % 1000).padStart(3, '0') : v })
  const ALL = []; { const many = TRADES.length; let own = 0; for (let b = 0; b < NAMES.length; b++) for (let r = 0; r < many; r++) { if (own++ % 5 === 0 && TENANTS.length > own / 5) ALL.push(TENANTS[Math.floor(own / 5)]); const q = TRADES[r * 17 % many]; const [icon, say] = q.say[(b + r) % q.say.length]; ALL.push([NAMES[(r + NAMES.length * 2 - b) % NAMES.length] + q.t, price(say, b), icon, ...q.inks[(b * 2 + r) % q.inks.length]]) } }
  // ----- posters: a picture (or one of folk/) | its colours | a headline / three different small prints. A headline comes three times at most, each time with another line below -----
  const PAPER = { // ground, rays, band, letters
    sun: ['#ffb43a', '#ffd27a', R, R], gold: ['#ffd84a', '#ffe88a', P, INK], rose: ['#ffd3e0', '#ffe6ee', R, R], pink: ['#ff9ac4', '#ffc4dc', V, V], berry: ['#e8485a', '#ff7a84', N, W], red: [R, '#ee5a4a', Y, W], sky: ['#8fd4f0', '#b4e6f8', B, N], sea: ['#38b6e0', '#7ad4f0', R, N], ice: ['#d8f0ff', null, B, B], night: ['#1b2a68', '#2f4490', P, W], blue: ['#3a62c8', '#5f86e4', R, W], violet: ['#6a4ab8', '#8a6ad8', K, W],
    teal: ['#1f8a6a', '#3ab08c', K, W], jade: ['#2f8a7a', '#5ab8a4', INK, W], leaf: ['#c8ecb0', '#dcf6c8', G, G], moss: ['#dce8c8', null, G, G], paper: ['#fff6e0', null, INK, INK], old: ['#e8dcc0', '#f2e9d4', N, N], tan: ['#f0d8a8', '#f8e8c8', '#8a2a1c', '#8a2a1c'], fox: ['#ff9a3a', '#ffbe74', INK, INK], cocoa: ['#5a3a2c', '#6e4a3a', O, W], lilac: ['#d8c4f0', '#eadcf8', V, V], black: [K, '#3a3450', R, W], mint: ['#a8e8d0', '#c8f4e4', T, T]
  }
  const POSTERS = `🏮|sun red night|夏祭り/8月2日 雷門前/町内みんなで/雨なら体育館|提灯行列/日暮れ 橋の上から/子ども 先頭で/ろうそく 配ります|縁日/金魚 輪投げ 綿あめ/五の日 毎月/裏参道にて
🎆|night violet black|花火大会/隅田川 日没より/一万発 予定/橋の上は立ち止まらず|尺玉/職人 三代の技/今夜も 夜通し/耳せん あります
🧊|sky ice sea|冷たい麦茶/ごくごく/やかんで二杯目/夏の家族へ|氷 貸します/かち割り 一貫目/夜店の方へ/のこぎりで切ります
🚄|sky blue sea|旅に出よう。/北海道 往復 割引/窓ぎわ 空いてます/駅弁 三つ目から|始発/静かな海まで/4時51分/切符は一枚でいい|東北へ/りんごの花の頃/こけしと温泉/速い方で三時間
🍓|rose pink berry|いちごフェア/期間限定 パフェ/つみたて 直送/へたまで赤い|春いちばん/いちごのショート/栃木から来ました/練乳は別です
🐈|paper gold rose|迷子の猫/さがしています/鈴は青です/返事は「にゃ」だけ|猫の手/貸します 冗談です/求む 縁側/保護猫 譲渡会|昼寝の会/会員は猫だけ/日なたの石段/三時に起きます
🎒|sun leaf blue|地震に備えて/水と食料 3日分/家具を固定しよう/集合場所 決めた?|新一年生/六年間 よろしく/黄色い帽子/交通安全 教室|遠足/おやつは三百円まで/前の晩 眠れない/バナナは別です
🧼|ice mint sky|手洗い うがい/風邪に注意/三十秒 歌いながら/ひじまで しっかり|石けん/泡で出ます/一個 あれば足りる/昔ながらの四角
🎁|red berry gold|歳末大売出し/全品 2割引/福引 もう一回/大みそか 18時まで|福袋/中は見せません/元日 9時から/お一人 二つまで|贈りもの/包みます リボンも/母の日 すぐです/選べる三百種
🧘|moss lilac paper|お寺で座禅/毎週日曜 朝6時/足は くずしてよし/朝がゆ つき|息を吸う/そして吐く それだけ/体験 月曜の夜/無になる 四十分
🍉|leaf berry sea|スイカ/甘い! 熊本産/半分でも売ります/たたいて選べ|種とばし/全国大会 予選/記録 十二メートル/審判 募集中
🎐|sky tan mint|寄席/笑って帰ろう/昼席 夜席/座布団 あります|風鈴市/千の音色/ガラス 鉄 竹/風の強い日ほど
☕|cocoa tan paper|夜カフェ/深夜2時まで/静かな席 奥に/宿題 歓迎|もう一杯/深煎りの月/角砂糖 二つ/雨の日は半額|朝の一杯/五時半 開店/立ったまま どうぞ/新聞 五紙
🍢|tan sun paper|熱いおでん/寒い夜に 大根から/つゆは飲み干す/屋台 橋のたもと|ちくわぶ/関東の誇り/知らない人 一度だけ/汁を吸う者
🛏️|ice lilac sky|ふとん丸洗い/2枚で お得/ふかふか 保証/取りに伺います|よく寝る/眠りの講座/枕 合わせます/目覚まし 捨てよう
🙋|gold sun mint|スタッフ募集/週二日から/まかない 本気です/制服 かわいい|求む 店長/経験より笑顔/昇給 話し合い/朝に強い人
🗻|sky old sea|初日の出/一月一日 展望台/甘酒 ふるまい/雲がなければ|富士を見る/晴れた朝 西の窓/絵はがき 新柄/五合目まで直行
🦖|leaf fox teal|恐竜展/骨は本物です/化石さわれます/ほえる 一時間ごと|発掘体験/ハケは貸します/何か出るまで/長ぐつで集合
🚲|leaf sky gold|自転車で行こう/川ぞい 二十キロ/ヘルメット 忘れずに/坂は押しても可|止める場所/駅前 地下 三百台/歩道は押して/鍵は二つ
🎻|cocoa violet old|弦楽の夕べ/四重奏 と お茶/アンコール 約束/せき払いは今|第九/歌う人 五百人/年の瀬 一回きり/のど飴 進呈
🐟|sea blue ice|魚の日/毎月 五日/骨ごと 南蛮漬け/青い背中は元気|水族館 夜/くらげの広間/ペンギン 就寝中/水の音だけ
🍜|sun red cocoa|麺まつり/全国 三十杯/汁は残していい/会場 どんぶり形|替玉/硬め と叫ぶ/二回まで無料/涙が出る旨さ|冷し中華/今年も始めました/からし 多め/錦糸玉子 山盛り
🍛|gold fox red|カレーの街/百軒 食べ歩き/福神漬 か らっきょう か/月曜は中辛|隠し味/実はチョコ/母には内緒/林檎と蜂蜜
👟|sky mint berry|市民マラソン/完走で豚汁/応援 三万人/走る理由は後で|歩こう会/一日八千歩/途中で団子/雨天 地下街
🌸|rose pink paper|桜だより/満開は 来週/夜桜 ぼんぼり/場所取り 禁止|卒業/ありがとう 校舎/第二ボタン/坂の上で会おう|入学式/看板の前は順番に/母は着物で/靴が大きい
☔|blue sky lilac|傘の忘れ物/年に三十万本/引き取りは地下/名前を書こう|雨の日割/びしょぬれで さらに/水たまり 注意/長ぐつ 新色
🎬|black night berry|名画座/二本立て 千円/入れ替えなし/最後列は恋人たち|予告編/大作 近日/泣けます たぶん/監督の舞台挨拶|怪獣の休日/東京湾 昼寝編/踏まれた街 協力/大迫力 二時間
📻|tan old teal|深夜放送/はがき 待ってます/一時から三時/眠れぬ君へ|ラジオ体操/夏休み 朝六時半/はんこ 押します/第二は きつい
📚|old paper cocoa|読書週間/一日 十ページ/図書館 夜間も/返却は お早めに|古本市/境内にて 三日間/掘り出し 百円/晴れたら千冊|絵本の部屋/おはなし 三時から/声に出して読む/くつは脱いで
🚒|red sun berry|火の用心/寝る前に もう一度/マッチ一本/拍子木 回ります|出初式/はしご乗り/一月六日/放水 七色
👮|blue sky gold|戸じまり/窓も 小窓も/合言葉を家族で/知らない人には|飛び出すな/車は急に止まれない/ボールは後で/右左 もう一度右
🎹|violet black rose|連弾/親子で一台/発表会 春/間違えても続ける|夜想曲/月の光で/今夜限り/最前列 猫
♟️|old black teal|王手/名人戦 大盤解説/待ったなし/千日手 三回目|囲碁まつり/百面打ち/先生は十歳/石は清めてあります
🏸|leaf mint gold|羽根つき/負けたら墨/正月 広場で/羽子板 貸出
🥁|red black sun|太鼓/腹に響く/ばち 二本で参加/練習 隣に謝ってから|阿波おどり/踊る阿呆 募集/連の名は自由/足袋 三サイズ
🪁|sky gold mint|凧あげ/河原 一月/電線のない所で/糸 二百メートル|竹細工/とんぼ と 水鉄砲/小刀 気をつけて/おじいさん先生
🌙|night violet lilac|お月見/団子 十五個/すすき 自由に/うさぎ 見えますか|夜間学校/九月 入学/働きながら/六十歳の同級生|終電/あと十二分/走らないで/明日もあります
🦊|fox tan red|狐の嫁入り/晴れのち雨/行列 見物席/いなり寿司 つき|化かされ話/語り部 三人/帰り道 注意/しっぽ 隠せません
🐧|ice sky blue|氷の国/夏だけ営業/防寒着 貸します/ペンギン 先導|冬服/もこもこ 入荷/飛べなくても暖か/二枚目 半額
🌻|gold sun leaf|ひまわり畑/迷路 十五分/電車で一時間/背の高さ くらべ|夏休み/宿題は七月に/朝顔 つけた?/あと三日
🍁|fox berry tan|紅葉狩り/見るだけです/渋滞 覚悟/天ぷらにもなる|秋の味/栗 芋 南瓜/さんま 焼けた/食欲 全開
⛄|ice sky lilac|雪まつり/手袋 二枚/すべり台 五十m/溶ける前に|鍋の季節/今夜は寄せ鍋/春菊は最後/湯気も ごちそう
🪖|jade moss gold|工事中/もうすぐ新しい橋/ご迷惑を かけます/夜は静かに掘る|職人募集/まず挨拶から/足場 鳶 左官/弁当は大盛り
🧴|mint sky rose|日焼け止め/曇りでも/海まで あと二駅/塗り直し 三時間
🦷|mint ice sky|歯みがき/一本 二十回/むし歯の日 六月四日/甘いものの後|入れ歯/笑える固さ/せんべい 解禁/調整 無料
👓|lilac sky paper|老眼/まだ早い? 測ろう/新聞が遠い人へ/似合う丸めがね|星を見る眼/双眼鏡 入門/冬の空が一番/三脚 つけます
idol|pink gold violet|初ライブ!/武道館 完売御礼/夢まで三駅/うちわ 自作可|新曲/初回盤は歌詞カードつき/涙の二番/ふりつけ動画|握手会/手は二つまで/並んで二時間/ありがとう 五百回
singer|teal sea night|電子の歌姫/ニューアルバム/人には出せない高音/夜空ドーム|未来の音/電気で歌う/午前零時 配信/ねぎ味 新発売
moon|blue night violet|月の戦士/劇場版 公開中/変身 三十秒/許しません|月の姫/千年の約束/アンコール上映/ペンライト可
pirate|sea sun berry|海の冒険/最新刊 発売!/宝は まだ先/仲間 募集|大航海/実写 船を造りました/嵐の章/弁当は骨つき肉
fighter|sun fox sky|修行中/第2期 決定/重い胴着/腹が へった|天下一/武道大会 予選/場外で負け/髪が光る
slayer|teal jade black|呼吸/グッズ入荷/全集中 受験生/水の章|夜明けまで/刃こぼれ注意/妹は箱の中/列車編 再上映
sorcerer|violet black night|特級!/原作 大人気/目かくし 新色/領域 満室|呪いの品/見るだけなら無料/指は食べないで/真夜中 放送
foxboy|fox sun blue|忍/一挙放送/影分身で並ぶ/ラーメン付き前売|里の祭/手裏剣 投げ放題/額当て 作ろう/だってばの集い
pilot|berry black sky|新作ロボ/組み立て簡単/関節 百か所/接着剤 いらず|発進/搭乗員 十四歳から/基地は地下/取扱説明書 三百頁
detective|blue black gold|真相はひとつ/推理祭り/犯人は前の席/麻酔は禁止|密室の謎/解けたら半額/助手 求む/靴あとを追え
knight|jade blue black|星の剣/コラボ開催中/抜けたら王様/伝説 級の割引|騎士団/夜勤 あります/馬は貸与/盾みがき 初級
hokusai|old sky tan|浮世絵展/上野 12月まで/波の裏側/摺りの実演|大波/三十六景 全部/絵はがき 青/画狂老人
utamaro|tan rose old|美人画/江戸の流行/鏡の前で/前期 後期 入替|似顔絵/五分で 江戸顔/ほくろ 自由/紙は和紙
sumo|tan red gold|大相撲/五月場所/満員御礼/塩 三十キロ|ちゃんこ/横綱の味/鍋は二尺/おかわり 十杯
harajuku|gold pink mint|コスプレ祭/秋葉原 今週末/更衣室 二階/武器は やわらかく|かわいい/全部のせ/リボン 五本目/厚底 十五センチ
kabuki|red black fox|見得/花道 すぐ横/大向こう歓迎/隈取り体験|千両役者/襲名披露/五幕 六時間/弁当は幕の内
maid|rose lilac pink|おかえりなさい/お茶の時間/魔法 かけます/二階 猫も居ます|お給仕/募集 笑顔で/おじぎ 四十五度/銀のお盆
witch|violet lilac night|魔女の薬草/ほうき 試乗/黒猫 同伴可/効能は個人差|宅急便/空から三十分/雨の日は遅れます/荷物に焼印
runner|sky berry leaf|風になれ/都大路 駅伝/たすきは汗の味/沿道は旗で|スタート/位置について/初めての五キロ/靴ひも 二重に
chef|gold red mint|料理対決/冷蔵庫の中だけで/審査員 祖母/制限 三十分|まかない飯/本にしました/三日目のカレー/鍋一つ
surfer|sea sky sun|波を待つ/朝五時の海/板 貸します/砂は落として|海開き/七月一日/すいか割り場 あり/監視員 よく焼けてます
baseball|sky leaf red|夏の大会/白球 決勝/九回裏/応援団 声枯れ|草野球/あと一人 足りない/河川敷 四番/打てば麦酒
hoops|fox black blue|三対三/路上のかご/左手は そえる/ダンク 来年|退場五秒前/最終戦/逆転の雨/諦めたら終了
volley|sun blue gold|高く跳べ/春の体育館/回転レシーブ/繋ぐ 六人|ママさん杯/夜七時 集合/サーブは下から/打上げが本番
bocchi|pink gold blue|四人組/押入れで録音/友達 百人未満/初ステージ 地下|練習中/壁の薄い部屋/六弦が切れた/文化祭 三曲目
guitarist|black berry night|轟音/耳は二つしかない/客席 立ち見/アンプは十から|路上から/駅前 毎週金曜/投げ銭 箱/雨天 橋の下
dj|black violet teal|回す夜/針と皿/朝まで 一階/リクエストは紙で|低音/床が鳴る/地下二階/水は無料
magician|black red violet|消えた鳩/種は ありません/三回転 奇術団/鳩は無事です|帽子の中/何が出るかな/昼は子ども割/助手は兎
cowboy|tan fox sun|荒野の昼飯/西部劇 週間/豆の缶詰/拍車の音|決闘/正午 広場/酢だこを賭けて/先に笑った方が負け
kimono|rose lilac tan|晴れ着/成人式 早割/写真と着付け/帯は ふくら雀|きもの日和/着れば入館無料/草履で銀座/畳み方 教えます
yukata|sky rose night|ゆかたの夜/朝顔 金魚 縞/下駄 鳴らして/帯 五分で|盆踊り/輪に入るだけ/やぐら 三段/東京音頭 三回
miko|rose red old|初もうで/おみくじ 大吉多め/破魔矢 巫女から/甘酒の列は左|七五三/千歳飴 長い/泣いても写真/祝詞は十分
umbrella|blue lilac night|雨宿り/駅まで入りますか/純愛 映画/六月の新刊|梅雨前線/北上中/てるてる坊主 展/紫陽花 三千株
soseki|old cocoa paper|文豪の胃薬/坂の上の書斎/名前はまだない/千円札の頃|小説講座/書き出しで悩む/締切とは何か/原稿用紙 進呈
murasaki|lilac rose violet|源氏の恋/全五十四帖/香 合わせ/十二単 着られます|かな文字/筆で恋文/春は あけぼの/墨 すります
musashi|old black jade|二刀流/遅刻の極意/巌流島 船便/木刀 削ります|剣の道/素振り 千回/面 小手 貸出/礼に始まる
ryoma|sky old jade|日本の夜明け/船で会社を/革靴の志士/土佐 物産展|手紙展/姉に宛てて/くしゃみ注意/新婚旅行 第一号
nobunaga|red black sun|天下布武/城 模型展/是非もなし/鉄砲 三千 整列|敦盛/人間五十年/舞と鼓/鳴かぬ時鳥
patissier|rose mint pink|春のケーキ/いちご 十二個/予約 三日前/切り分け 正確|焼きたて/三時ちょうど/列は右回り/粉から毎朝
icecream|mint rose sky|二段重ね/落とさぬように/全三十色/冬も食べる|抹茶ソフト/濃さ 七段階/舌が緑/溶ける前に写真を
bubbletea|tan cocoa lilac|もちもち/太いストロー/黒糖 とろり/粒 増量|飲む団子/台湾から/氷 少なめ可/最後の一粒
shiba|sun tan leaf|柴犬展/全員 笑顔/抱っこ 二十秒/おすわり 完璧|しつけ教室/まず飼い主から/待て 三分/ごほうび 忘れず
skater|black gold sea|板に乗る/ひざ当て必須/坂は卒業後/広場 開放日|冬の氷上/スケート靴 込み/手すりは左/ころび方から
alchemist|gold red teal|等価交換/鎧の弟/実験は屋外で/金は作れません|化学部/ふしぎな泡/眼鏡 着用/爆発は年一回
elfmage|jade lilac sky|旅の魔法/花を咲かせる/千年 読書/仲間と十年|長生きの秘訣/時計を見ない/早寝遅起き/杖 修理中
spy|jade black berry|極秘/読んだら忘れる/家族には内緒/変装 半額|任務/ピーナツ 一袋/落とし物は爆弾?/合言葉 冷やし飴
cards|violet red blue|札の決闘/先攻 じゃんけん/箱買い 注意/伏せて終わり|珍しい一枚/光ります/傷 なし/祖父の引出しから
witch2|violet lilac black|占星術/今月の幸運は左/水星 逆行中/当たるも八卦
guitar2|cocoa tan sun|弾き語り/コード三つで/海の見える店/月末 二十時`
    .split('\n').flatMap((q) => { const [pic, papers, ...titles] = q.split('|'); const own = { witch2: '🔮', guitar2: '🎸' }[pic] || pic; const look = papers.split(' ').map((k) => PAPER[k]); return titles.flatMap((all, a) => { const [t, ...subs] = all.split('/'); return subs.map((sub, b) => { const [bg, rays, band, fg] = look[(a + b) % 3]; return { t, sub, bg, rays, band, fg, ...(/^[a-z]+$/.test(own) ? { img: own } : { icon: own }) } }) }) })
  // ----- the shops on the ground floor (Sights.ground, tokyo_sights.js), by kind: colours | ends of their names | what they call out | heads of the board on the pavement | what is on it | words for a flag -----
  const SHOPS = `blue|マート ストア 売店|24時間 ATMあり 揚げたて おにぎり百円 宅配うけます コピー機|タイムセール 今週の特価 本日のおすすめ レジ横 夕方の市|卵 98円;牛乳 158円;食パン 88円;おにぎり 108円;肉まん 130円;洗剤 198円;お茶 88円;電池 298円;納豆 78円;からあげ 220円|大安売り 本日特売 弁当あり 中華まん 半額 切手 野菜入荷 くじ引き
red|ラーメン 軒 らーめん食堂|替玉無料 行列中 味噌あり 餃子もどうぞ 深夜まで 太麺細麺|お品書き 麺類 今日の一杯 当店自慢 券売機あり|醤油 750円;味噌 820円;塩 750円;豚骨 880円;つけ麺 900円;餃子 380円;炒飯 650円;味玉 120円;半ライス 100円;坦々麺 920円|冷やし中華 つけ麺 餃子 味噌始めました 大盛無料 中華そば 炒飯 激辛
green|青果 くだもの店 フルーツ|本日入荷 産地直送 完熟です 贈答用 朝どれ 試食あり|本日の果物 旬のもの 八百屋の声 お買い得 甘い順|桃 2個 480円;りんご 150円;みかん 一山 380円;葡萄 680円;梨 220円;バナナ 158円;すいか 半玉 980円;柿 4個 400円;いちご 498円;トマト 298円|産地直送 焼きいも みかん 新米 すいか 桃 朝市 地場野菜
orange|喫茶 茶房 珈琲館|珈琲あり 席あります モーニング ケーキ各種 静かな店 電源あり|お飲みもの 喫茶室 軽いお食事 本日の豆 おやつ|ブレンド 420円;オレ 480円;プリン 380円;紅茶 450円;ナポリタン 780円;クリームソーダ 580円;トースト 320円;ホットケーキ 620円;ココア 500円;サンド 550円|コーヒー モーニング かき氷 自家焙煎 ケーキ 甘味 クリームソーダ お茶
violet|くすり店 薬房 ドラッグ|処方せん 相談できます 日用品も 漢方あり ポイント5倍 夜9時まで|くすり 今日の割引 日用品 季節の備え 薬剤師より|マスク 298円;目薬 398円;湿布 498円;のど飴 128円;風邪薬 980円;ばんそうこう 198円;歯ブラシ 158円;入浴剤 98円;胃薬 780円;日焼け止め 598円|処方せん 花粉対策 特価 漢方 化粧品 ポイント5倍 介護用品 健康相談
pink|ゲームセンター 遊戯場 あそび館|景品入荷 両替あり 新台あり 遊びほうだい 太鼓あり 写真機あり|本日の景品 遊び方 新しい台 大会の日 両替は奥|人形 1回 100円;お菓子 10円;太鼓 100円;写真 500円;もぐら 100円;五回で 400円;メダル 50枚;レース 200円;音ゲー 100円;特賞 くま|新台入替 景品入荷 大会 新機種 特賞あり 撮影機 遊技中 無料体験
teal|花店 フラワー 花苑|花束どうぞ 配達します 鉢植え お祝い花 仏花あり 一輪から|今日の花 季節の鉢 花言葉 贈る花 切り花|花束 500円〜;鉢植え 380円;仏花 450円;バラ 300円;チューリップ 180円;ガーベラ 160円;かすみ草 220円;百合 480円;ひまわり 250円;苔玉 700円|花 鉢植え 母の日 切り花 球根 盆栽 寄せ植え 仏花
sand|堂書房 文庫 ブックス|新刊あり まんがも 注文できます 立読み可 雑誌 文具も|今週の一位 新刊 店主の一冊 古本 三冊で 読書のすすめ|まんが 100円;文庫 80円;図鑑 300円;推理もの 720円;料理本 980円;絵本 1,200円;地図 650円;辞書 2,400円;雑誌 590円;詩集 880円|新刊 まんが 古本買取 雑誌 夏の文庫 図書券 全巻あり サイン会
wheat|パン ベーカリー工房 製パン|焼きたて 食パン 朝6時から 天然酵母 サンド各種 塩パン人気|焼き上がり 朝のパン 本日の棚 小麦の話 人気順|塩パン 130円;あんパン 160円;メロンパン 180円;カレーパン 200円;バゲット 280円;食パン 320円;クロワッサン 220円;ピザパン 240円;クリームパン 170円;ラスク 150円|焼きたて 食パン 塩パン カレーパン 揚げパン 朝食 サンド 米粉パン
rose|洋品店 ブティック 衣料|新柄入荷 試着どうぞ お直し無料 二着目半額 秋物あり 古着も|今週の服 お直し 掘り出し物 新しい色 着まわし|ワンピース 3,900円;シャツ 1,980円;帽子 1,500円;靴下 3足 500円;上着 6,800円;マフラー 2,200円;ジーンズ 2,980円;手袋 900円;裾上げ 500円;鞄 3,200円|新作 半額 冬物処分 古着 セール 靴 閉店しません 新柄
wood|酒蔵 屋台酒場 大衆酒房|生あります 焼鳥 お座敷 地酒 一人でも 煮込み|居酒屋 本日 今夜の肴 とりあえず 季節の一品 黒板から|刺身盛 980円;枝豆 280円;だし巻 420円;焼鳥 120円;もつ煮 380円;冷奴 250円;ポテサラ 320円;ほっけ 580円;熱い酒 400円;焼おにぎり 180円|生ビール 焼鳥 地酒 もつ鍋 宴会 おでん 刺身 飲み放題
sky|床屋 バーバー 理髪|予約不要 顔そり 白髪染 学割あり 丸刈り 早い|料金 髪のこと 今日の空き 髭のこと 初めての方|カット 1,600円;顔そり 800円;学生 1,300円;丸刈り 1,000円;白髪染 2,500円;洗髪 500円;パーマ 4,000円;眉 300円;子ども 1,100円;肩もみ 無料|カット 営業中です 学割 顔そり パーマ 丸刈り 白髪染 空いてます`
    .split('\n').map((q, k, all) => { const [ink, ends, says, heads, lines] = q.split('|'); const flags = q.split('|')[5].split(' ').filter((t) => !all.slice(0, k).some((o) => o.split('|')[5].split(' ').includes(t))).join(' '); return { ink: INKS[ink], ends: ends.split(' '), says: says.split(' '), heads: heads.split(' '), lines: lines.split(';'), flags: flags.split(' ') } })
  const board5 = (all) => all.split(/[;\n]/).map((q) => { const [t, sub, icon, ink] = q.split('|'); return [t, sub, icon, ...INKS[ink]] })
  // billboards on roofs, for things to buy and houses with a great name
  const ROOF = board5(`ネコヤマ印のミルク|朝いちばんの一杯|🥛|blue;星空ビール|うまいは、正義。|🍺|coffee;まるまる不動産|部屋さがしは丸のマーク|🏠|red;らくらく銀行|夢まで、あと少し。|🐖|green;つばめ交通|東京の足|🚕|yellow;ミライ電機|明日を家庭に|💡|navyy;元気ドリンク 虎|もうひと頑張り|🐅|yred;ほうじ茶 福々|日本の、ほっ。|🍵|coffee
くじら石けん|泡まで やさしい|🐳|sky;ペンギン冷蔵庫|氷のことなら|🐧|ice;ひつじ寝具|今夜は 早く寝よう|🐑|lilac;きりん胃腸薬|食べすぎた あなたへ|🦒|yellow;かめ生命|長い おつきあい|🐢|moss;らくだ運送|重くても 平気|🐪|sand;つる印 即席めん|三分間の希望|🍜|redy;たぬき信販|ご利用は 計画的に|🍃|greenc
アサガオ炭酸|はじける 夏|🥤|violet;ぞうさん印刷|名刺から 図鑑まで|🐘|slate;フクロウ学習塾|夜まで灯りが ついてます|🦉|night;いるか旅行|海の青さは 本当です|🐬|teal;てんとう虫自動車|小さく 遠くへ|🐞|red;はちみつ化粧水|朝の顔に|🐝|wheat;りす警備保障|隠した場所は 忘れません|🐿️|brown;おにぎり海苔 磯丸|ぱりっ。|🍙|creamg
かみなり電池|まだ動く|⚡|blacky;白くまアイス|冬こそ こたつで|🍦|blue;ことこと味噌|おかえりの味|🥣|cream;どんぐり保険|小さな備え|🌰|moss;さくら新聞|朝を 配っています|🗞️|rose;三輪自転車|坂の町の 味方|🚲|lime;まっちゃ製菓|包み紙も きれい|🍡|greenc;オリオン計算機|桁が 違います|🧮|dusk
うみねこ缶詰|開ければ 港|🐟|wblue;赤べこ牧場|首を振る うまさ|🐂|brick;ほたる照明|帰り道を 明るく|🔦|night;しゃぼん洗剤|白さに 自信|🫧|sky;あおい醤油|一滴で きまる|🍶|wood;カブトムシ工具|力持ちです|🪛|black;流星カメラ|一瞬は 逃げない|📷|blackc;ひよこ製粉|粉ひとすじ 八十年|🐣|yellow`)
  // enamelled tin plates on wooden walls
  const TIN = board5(`ネコ印カレー|三分でおいしい|🍛|oink;虎の軟膏|きず やけど|🐯|yred;富士ソース|家庭の味|🗻|navy;金魚蚊取線香|夏の夜に|🌀|green;月星学生服|丈夫で長持ち|🎓|blacky;牛乳は毎朝|まきば乳業|🐄|blue;だるま胃腸薬|飲みすぎに|💊|red;すずめ醤油|創業 明治八年|🍶|cream
鶴亀石鹸|肌に よし|🧼|wblue;軍配マッチ|一本で 点く|🔥|redy;日の丸学習帳|よく学べ|📓|white;ひょうたん正宗|清酒|🍶|navy;さくら足袋|歩く人に|👣|rose;蛙印 雨合羽|大雨 結構|🐸|greenc;朝日ラムネ|玉は 返却|🍾|teal;丸福 砂糖|料理のさしすせそ|🍬|wnavy
天狗ふりかけ|ご飯が 逃げない|🍚|redy;帆船 灯油|冬の 支度|⛵|navyy;猪印 農具|土に 強い|🐗|wood;三つ星 電球|百燭光|💡|blacky;鯛みそ 浜屋|朝の ひと匙|🐟|cream;孔雀 染粉|七色 そろう|🦚|violety;いろは鉛筆|折れにくい|✏️|yellow;狸の胃散|食後に|🍃|moss
鯨印 靴墨|顔が うつる|👞|black;朝顔 ちり紙|やわらか|🧻|ice;銀嶺 魔法瓶|朝の湯が 夜まで|🫖|teal;赤玉 肝油|こどもの 味方|🥄|orange;蜜蜂 飴|のどに|🐝|sand;旭 自転車|月賦 あり|🚲|navyy;山彦 ラヂオ|全国 聞こえる|📻|brick;ほまれ 味の粉|ひとふり|🧂|white`)
  // on poles: [name, where]
  const POLE = board5(`質 大黒屋|この先 50m|💰|yred;ひのき歯科|次の角 右|🦷|wblue;川村産婦人科|駅前|👶|rose;そろばん 一の珠|生徒募集|🧮|wnavy;松の湯|左 すぐ|♨️|teal;桜幼稚園|園児募集|🌸|rose;葬儀 静|24時間|🪷|paper;水漏れ急行|電話一本|🔧|blue;畳 田中|張替え|🟩|green;クリーニング白鷺|Yシャツ 150円|👔|wblue
小川眼科|橋の手前|👁️|wteal;書道 柳|土曜 午後|🖌️|cink;灯油 三河屋|配達|🛢️|red;梅の湯|煙突が目じるし|♨️|navy;鍵 とみた|出張 早い|🔑|yellow;接骨 山本|つき指も|🦴|wgreen;表具 竹内|ふすま 障子|🚪|cream;ピアノ 高見|月謝 相談|🎹|black;かわら 丸井|雨漏り|🏠|slate;米 まつもと|精米したて|🌾|creamg
獣医 三宅|鳥も 亀も|🐾|wheat;電気工事 光|球一つでも|💡|navyy;剣道 錬心館|朝稽古|🥋|white;氷 山口|かち割り|🧊|ice;植木 青山|消毒 剪定|🌳|green;自転車 ミヤタ屋|空気 無料|🚲|blue;茶道 一服庵|見学可|🍵|greenc;建具 大工町|戸車 直す|🔨|wood;写真 うつし堂|七五三|📷|sky;耳鼻科 はら|裏口 駐車場|👂|oink
牛乳 朝日軒|びん 回収|🥛|sky;算数 小松|分数から|📐|ynavy;仕出し 花むら|法事 お祝い|🍱|brick;金魚 弥富屋|角を 左|🐠|teal;貸本 ねずみ|一泊 十円|📚|plum;印刷 すみや|はがき|🖨️|slate;豆腐 井筒|朝 五時|🫘|wnavy;琴 三味線|出げいこ|🎼|violet;古紙 回収所|第二土曜|📦|lime;傘 直し 雨森|骨 一本|☂️|dusk`)
  // over the awnings of the old wooden shops
  const OLD = `もんじゃ 月|🍳;煎餅 手焼|🍘;駄菓子 梅屋|🍬;豆腐 白雪|🫘;天丼 大江戸|🍤;酒 升本|🍶;乾物 磯野|🐟;履物 鼻緒|👡;まんじゅう 福|🥮;洋食 赤いポスト|🍛;おにぎり 結|🍙;お茶 山園|🍵;畳表 藺草|🌾;そば 藪月|🥢;金物 釜浅|🔪;射的 的屋|🎯;団子 三色|🍡;漬物 樽喜|🥒;傘 雨月|☂️;ろうそく 灯心|🕯️;筆 墨 玄|🖌️;米 俵屋|🌾;佃煮 川海老|🦐;甘納豆 小豆|🫘;人形 雛屋|🎎;竹細工 笹本|🎋;提灯 大嶋|🏮;飴細工 兎|🐇;鰹節 本枯|🐟;扇 風月|🪭;桶 樽 杉村|🪣;櫛 つげ|💇;べっ甲 亀沢|🐢;佛具 蓮華|🪷;凧 江戸風|🪁;太鼓 宮|🥁;羊羹 夜半|🍵;人力 車宿|🛞;湯葉 京屋|🥛;最中 月代|🌕;鳥獣 剥製|🦉;古道具 時雨|🏺;三味線 猫柳|🎶;染物 紺屋|👘;将棋駒 天童|♟️;和紙 美濃|📜;ほうき 江戸|🧹;はさみ 刃物|✂️;瀬戸物 欠片|🍶;七味 唐辛子|🌶️;くず餅 船橋|🍮;どぜう 柳川|🐟;あられ 霰屋|🍘;だし 昆布|🌿;花火 玉鍵|🎇;煙管 雁首|🪈;焼芋 つぼ|🍠;切手 赤逓|📮;絵草紙 錦|📖;ところてん 磯|🍧`.split(';').map((q) => q.split('|'))
  const OLDSAY = '商店会加盟店 創業昭和四年 本日も営業中 いらっしゃいませ 全国発送 元祖 三代目がんこ 量り売り 祖母の味 売切御免 朝六時から 手仕事 江戸前 暖簾分け 御用達 看板娘不在 火曜定休 おまけします 包丁一本 値引なし 味見どうぞ 二階へどうぞ 本家 屋号百年 夕方から おつり無し歓迎'.split(' ')
  // on the side to the yard
  const TAIL = '防犯カメラ作動中|ゴミは朝8時まで|月極駐車場 空あり|猛犬注意|自転車 飛び出し注意|搬入は裏から|ねこに餌をやらない|花壇に入らないで|資源ごみ 水曜|頭上注意|エンジンを切って|静かに 夜勤の人が寝てます|鍵はかけましょう|段ボールは畳んで|落とし物は管理人へ|ボール遊び 禁止|足もと 段差あり|水道メーター ここ|洗車しないで|この木 切らないで|カラス対策 網をかけて|回覧板 ここへ|傘立て 持ち帰り|古新聞 こちら|受水槽 清掃済|消火器 二階|番犬 昼寝中|ペンキ塗りたて|私道につき通り抜けご遠慮|呼鈴は二回|牛乳箱 そのまま|管理人 巡回中|つばめの巣 あります|室外機の上に乗らない|非常階段 物を置かない|配達は 二階へ|自治会 会費 今月まで|ふとん落下 注意|空き缶 つぶして|散水栓|虫取り網 貸します|昼は不在です|除雪道具 置場|ここに停めた方へ 困ります|隣は裏の家です|雨水タンク 飲めません|旧館 入口は左|三階の方 足音を|蜂に注意|近道ではありません|裏の猫は白です|植木鉢 差しあげます'.split('|')
  const STREETS = ['仲通り', '桜並木', 'いちょう通', '駅前商店会', 'さんさん会', '柳小路', '一番街', '三日月横丁', '狸小路', '銭湯通り', 'すずらん会', '大黒天通', '坂下商栄会', 'ほたる横丁', '時計台前', '川端会']
  // the quiet names of the good addresses, on glass and stone
  const WORDS = ['AOI', 'Hoshino', 'YUKI', 'KIRI', 'Lumière', 'SHIRAKAWA', 'Perle', 'NAGI', 'Tsubame', 'OBORO', 'Mikazuki', 'FUJIWARA', 'Colombe', 'HANABUSA', 'Aube', 'KOHAKU', 'Rin', 'SEIUN', 'Papillon', 'TACHIBANA', 'Minamo', 'ORIHIME', 'Violette', 'KASUMI', 'Asagiri', 'MOKUREN', 'Étoile', 'SUZURAN', 'Yoake', 'TOKIWA', 'Verre', 'HISUI', 'Kinari', 'AKATSUKI', 'Noisette', 'SARASA', 'Clair', 'ICHINOSE', 'Soleil', 'WAKANA', 'Plume', 'HAZUKI']
  const MAISONS = [(w) => w, (w) => `MAISON ${w}`, (w) => `${w} & Co.`, (w, k) => `${w} ${1868 + k * 7 % 60}`, (w) => `ATELIER ${w}`].flatMap((fn, a) => WORDS.map((_, k) => fn(WORDS[(k * 11 + a * 5) % WORDS.length], k)))
  const FAMILIES = '佐藤 鈴木 高橋 田中 渡辺 伊藤 山本 中村 小林 加藤 吉田 山田 佐々木 山口 松本 井上 木村 林 清水 山崎 森 阿部 池田 橋本 石川 前田 藤田 岡田 後藤 長谷川 村上 近藤 石井 坂本 遠藤 青木 藤井 西村 福田 太田 三浦 岡本 松田 中野 原田 小川 竹内 金子 和田 中山 石田 上田 森田 原 柴田 酒井 工藤 横山 宮崎 宮本 内田 高木 安藤 谷口 大野 丸山 今井 河野 藤原 小野 田村 千葉 岩崎 桜井 野口 松尾 菊地 木下 野村 新井 杉山 大塚 平野 小島 久保 渡部 松井 菅原 市川 水野'.split(' ')
  const HOUSES = ['コーポ', 'メゾン', '荘', 'ハイツ', 'パレス', 'レジデンス', 'ハイム', 'テラス', 'マンション', 'ヴィラ']

  // ----- the dealer: a pile of each kind, each thing in it `most` times, then null -----
  let dealt = {}; let heard = null // heard: what one thing was dealt first of each kind (near_first.js)
  const deal = (kind, size, most, make) => { const n = dealt[kind] = (dealt[kind] === undefined ? -1 : dealt[kind]) + 1; if (heard && !(kind in heard)) heard[kind] = n - 1; return n < size * most ? make(n % size, n) : null }
  const lease = () => deal('tenant', ALL.length, 1, (k) => ALL[k]) // one tenant: enough for three boards and no more
  const board = (q) => q && { t: q[0], sub: q[1], icon: q[2], bg: q[3], fg: q[4] }
  const tenant = () => ({ kind: 'ad', ...board(lease()) })
  const maison = () => deal('maison', MAISONS.length, 1, (k) => MAISONS[k])
  const family = () => deal('family', FAMILIES.length, 3, (k) => FAMILIES[(k * 7) % FAMILIES.length])
  const estate = () => deal('estate', NAMES.length * HOUSES.length, 1, (k) => { const b = Math.floor(k / HOUSES.length); const h = HOUSES[k % HOUSES.length]; const n = NAMES[(b + (k % HOUSES.length) * 7) % NAMES.length]; return h === 'コーポ' || h === 'メゾン' || h === 'ヴィラ' ? `${h}${n}` : `${n}${h}` })
  const KEPT = 36; const many = POSTERS.length - KEPT; const sheet = (k) => POSTERS[k * 101 % POSTERS.length] // the last ones are kept for those who ask with a number
  const picture = () => deal('poster', many, 1, sheet)
  const poster = () => deal('kept', KEPT, 1, (k) => sheet(many + k)) || picture() || { t: '町内だより', sub: '今月のお知らせ', icon: '📌', bg: '#fff6e0', rays: null, band: G, fg: INK }
  // a shop by its kind → { t, sub, bg, fg }; the board and the flag that go with it
  const shop = (kind) => { const q = of(SHOPS, kind); return deal('shop' + kind % SHOPS.length, NAMES.length * q.ends.length, 1, (k) => ({ t: NAMES[(k * 5 + kind * 11 + Math.floor(k / NAMES.length)) % NAMES.length] + q.ends[k % q.ends.length], sub: deal('say' + kind % SHOPS.length, q.says.length, 3, (j) => q.says[j]) || '', bg: q.ink[0], fg: q.ink[1] })) }
  const menu = (kind) => { const q = of(SHOPS, kind); return deal('menu' + kind % SHOPS.length, 15, 1, (k) => { const l = q.lines; const a = k % 10; return { t: q.heads[k % 5], rows: [l[a], l[(a + 3 + Math.floor(k / 10)) % 10], l[(a + 7) % 10]] } }) }
  const word = (kind) => { const q = of(SHOPS, kind); return deal('flag' + kind % SHOPS.length, q.flags.length, 3, (k) => q.flags[k]) }
  const lodgers = () => { const all = []; return (k) => (all[k] = all[k] || lease() || of(TENANTS, k)) } // who lives on which floor of one house: asked again it is the same one

  // ----- what they are hung up with -----
  // a lit name on the wall, in its own frame; z: the wall
  function band (f, q, x, y, z, w, h, frame = DARK) { if (q) f.box(w + 0.08, h + 0.08, 0.09, frame, x, y, z + 0.045).sign({ kind: 'ad', t: q[0], sub: q[1], icon: q[2], bg: q[3], fg: q[4], at: [x, y, z + 0.104], w, h, dots: 100 }) }
  // a lit box standing out from the wall at x, seen from both sides, on two arms; z: the wall. one: { t, sub, icon, bg, fg, down, kind }
  function blade (f, one, x, y, z, w, h, frame = DARK) {
    for (const q of [-1, 1]) f.box(0.05, 0.05, 0.2, STEEL, x, y + q * h * 0.32, z + 0.1)
    f.box(0.15, h + 0.08, w + 0.08, frame, x, y, z + 0.2 + w / 2); for (const q of [-1, 1]) f.sign({ dots: 100, ...one, at: [x + q * 0.09, y, z + 0.2 + w / 2], w, h, ry: q * H })
  }
  // a big picture on a bare side wall: a frame on battens, two lamps bent over it
  function hoarding (f, x, y, z, w, h) {
    const p = picture(); if (!p) return false; for (const q of [-1, 1]) f.box(0.09, h + 0.3, 0.05, STEEL, x + q * w * 0.3, y, z + 0.025)
    f.box(w + 0.12, h + 0.12, 0.05, DARK, x, y, z + 0.075).sign({ kind: 'poster', ...p, at: [x, y, z + 0.113], w, h, dots: 80 }); for (const q of [-1, 1]) { f.box(0.03, 0.03, 0.2, DARK, x + q * w * 0.28, y + h / 2 + 0.13, z + 0.14); f.as('glow', () => f.box(0.16, 0.05, 0.07, 0xfff0c0, x + q * w * 0.28, y + h / 2 + 0.11, z + 0.25)) } return true
  }
  const plate = (f, i, x, z) => f.sign({ t: `${of(['浅草', '秋葉原', '神田', '上野', '渋谷', '神保町', '新宿', '池袋', '中野', '下北沢'], i)} ${i % 4 + 1}-${i % 9 + 2}-${i % 7 + 1}`, down: true, at: [x, 1.8, z], w: 0.13, h: 0.66, bg: '#1f7a4a', fg: W, dim: true, dots: 170 }) // the ward's own plate with the address
  // who is on which floor, by the door
  const directory = (f, who, n, x, y, z) => { const rows = []; for (let k = n - 1; k >= 0; k--) rows.push(`${k + 2}F ${who(k)[0].split(' ')[0]}`); f.box(0.44, 0.22 + n * 0.17, 0.05, DARK, x, y, z + 0.025).sign({ kind: 'list', t: `▲ 2F–${n + 1}F`, rows, at: [x, y, z + 0.062], w: 0.38, h: 0.16 + n * 0.17, bg: K, fg: C, dots: 200 }) }
  // the board with today's prices, both its sides; kind: of shop
  function easel (f, x, z, kind, ry = 0) {
    const m = menu(kind); if (!m) return; const dark = kind % 3; f.at(x, 0, z, ry, () => { for (const q of [1, -1]) f.turn(0, 0.43, q > 0 ? 0 : -0.15, q * -0.16, 0, 0, () => { f.box(0.56, 0.86, 0.04, 0x573734, 0, 0, 0); if (q > 0) f.sign({ kind: 'list', ...m, at: [0, 0.02, 0.026], w: 0.48, h: 0.74, bg: dark ? '#24443a' : C, fg: dark ? '#fff6dc' : INK, dim: true, dots: 200 }) }); f.box(0.3, 0.02, 0.2, 0x573734, 0, 0.3, -0.07) })
  }
  function flag (f, x, z, i, kind = i, way = 1) { // a flag on a pole in a tub of water; way: to which side it hangs
    const t = word(kind); if (!t) return
    const [bg, fg] = of([[R, W], [Y, R], [N, W], [W, R], [G, W], [O, W]], i * 5 + 1); f.rod(0.13, 0.15, 0.14, 0x46576b, x, 0.07, z).rod(0.016, 0.016, 2.2, 0xd5dee8, x, 1.15, z); f.box(0.42, 0.02, 0.02, 0xd5dee8, x + way * 0.2, 2.22, z); for (const q of [0, 1]) f.sign({ t, down: true, at: [x + way * 0.22, 1.45, z + (q ? -0.012 : 0.012)], ry: q * Math.PI, w: 0.38, h: 1.5, bg, fg, rim: fg, dim: true, dots: 120 })
  }
  // before the door of house i, w wide, its front at z: today's prices and a flag, in keeping with the shop. who: list the floors as well
  function street (f, i, w, z, { kind = i, who = null, n = 0, by } = {}) { // by: where the prices stand (null: no room for them)
    const s = i % 2 ? 1 : -1; if (who) directory(f, who, n, s * (w / 2 - 0.24), 1.5, z); if (by !== null) easel(f, by === undefined ? -s * (w / 2 - 0.42) : by, z + 0.62, kind, s * 0.2); if (i % 3 !== 1) flag(f, -s * (w / 2 - 0.02), z + 0.86, i, kind, s)
  }
  // all a house of offices hangs out: the fin at one corner, a floor each; the same tenants are then on the bands and by the door. → who
  function house (f, i, { w, d, n, F = 1.55, base = 2.75, who = lodgers() }) {
    const s = i % 2 ? 1 : -1; const x = s * (w / 2 - 0.1); for (let k = 0; k < n; k++) { const [t, , icon, bg, fg] = who(k); blade(f, { kind: 'box', t, sub: `${k + 2}F`, icon, bg, fg }, x, base + (k + 0.5) * F, d / 2, 0.58, Math.min(0.92, F - 0.4)) } return who
  }
  // ----- on the low wooden houses: a board over the awning, tin plates and bills on the planks; z: the front, side: how far the side wall is, there -----
  function old (f, i, { w, y = 3, z, side = 0, deep = 0 }) {
    const one = deal('old', OLD.length, 3, (k) => OLD[k * 7 % OLD.length]); const [bg, fg] = of([['#5a3a26', '#ffe9ae'], [C, '#8a2a1c'], ['#2f3f5a', W], ['#8a2a1c', C]], i)
    if (one) { const n = dealt.old; f.soft(w, 0.56, 0.1, 0.03, 0x4a3226, 0, y, z); f.box(w + 0.16, 0.06, 0.2, 0x46576b, 0, y + 0.3, z + 0.02); for (const q of [-1, 1]) f.box(0.07, 0.62, 0.05, 0xc98a2e, q * (w / 2 - 0.1), y, z + 0.045); f.sign({ kind: 'ad', t: one[0], sub: of(OLDSAY, n * 3), icon: one[1], at: [0, y, z + 0.057], w: w - 0.32, h: 0.46, bg, fg, dim: true, dots: 100 }) }
    if (side) for (const q of [-1, 1]) f.at(q * side, 0, deep, q * H, () => { const tin = deal('tin', TIN.length, 3, (k) => TIN[k]); if (tin) f.box(0.96, 0.64, 0.03, 0x7d6656, -0.86, 2.4, 0.02).sign({ kind: 'ad', ...board(tin), at: [-0.86, 2.4, 0.04], w: 0.9, h: 0.58, dim: true, dots: 130 }); bill(f, -1.12, 1.35, 0.02, 0.5, 0.72) })
  }
  const bill = (f, x, y, z, w, h) => { const p = picture(); if (p) f.sign({ kind: 'poster', ...p, at: [x, y, z], w, h, dim: true, dots: 130 }) }
  // on a pole of radius r: tied round it, and one stuck out higher up
  function pole (f, i, r) {
    const next = () => deal('pole', POLE.length, 3, (k) => POLE[k]); for (const q of [0, 1]) { const p = next(); if (p) f.sign({ kind: 'box', ...board(p), at: [0, 2.25, (q ? -1 : 1) * (r + 0.012)], ry: q * Math.PI, w: 0.34, h: 0.86, dim: true, dots: 150 }) }
    const p = next(); if (p) { f.box(0.62, 0.04, 0.04, 0x46576b, 0.3, 4.12, 0).box(0.5, 0.76, 0.05, 0x46576b, 0.4, 3.7, 0); for (const q of [0, 1]) f.sign({ kind: 'box', ...board(p), at: [0.4, 3.7, q ? -0.037 : 0.037], ry: q * Math.PI, w: 0.46, h: 0.72, dim: true, dots: 130 }) }
  }
  // bills on a garden wall, l long, with its face at z
  function bills (f, i, l, z) { for (const q of [-1, 0, 1]) bill(f, q * l * 0.3, 0.55, z, 0.5, 0.72); f.sign({ t: '止まれ', at: [l * 0.44, 0.72, z], w: 0.3, h: 0.16, bg: R, fg: W, dim: true, dots: 200 }) }
  const banner = (f, i, x, y, z, w, h) => { const t = deal('banner', STREETS.length, 3, (k) => STREETS[k]); if (t) for (const q of [-1, 1]) f.sign({ t, down: true, at: [x + q * 0.023, y, z], ry: q * H, w, h, bg: i % 2 ? P : G, fg: W, dim: true, dots: 130 }) }
  // on the roof, on a frame; both ways. → whether there is one
  function roof (f, i, w, h, z) {
    const q = deal('roof', ROOF.length, 3, (k) => ROOF[k * 7 % ROOF.length]); if (!q) return false
    f.box(w - 0.1, 1.9, 0.12, DARK, 0, h + 1.5, z); for (const s of [-1, 1]) f.box(w, 0.07, 0.24, STEEL, 0, h + 1.5 + s * 0.98, z); for (const s of [1, -1]) f.sign({ kind: 'ad', ...board(q), at: [0, h + 1.5, z + s * 0.075], ry: s > 0 ? 0 : Math.PI, w: w - 0.24, h: 1.78, dots: 80 })
    for (const s of [-1, 0, 1]) f.box(0.08, 0.6, 0.08, STEEL, s * (w / 2 - 0.4), h + 0.28, z); for (const s of [-1, 1]) { f.box(0.03, 0.03, 0.34, DARK, s * w * 0.24, h + 2.5, z + 0.24); f.as('glow', () => f.box(0.3, 0.05, 0.08, 0xfff0c0, s * w * 0.24, h + 2.47, z + 0.42)) } return true
  }
  // the side to the yard, its wall at z
  const yard = (f, i, z, x = -1.05, y = 1.65) => { const t = deal('tail', TAIL.length, 3, (k) => TAIL[k]); if (t) f.at(0, 0, 0, Math.PI, () => f.sign({ t, at: [x, y, z + 0.03], w: 0.8, h: 0.3, bg: i % 2 ? Y : W, fg: i % 2 ? INK : R, rim: i % 2 ? INK : R, dim: true, dots: 130 })) }
  const ad = tenant
  return { house, old, pole, bills, banner, roof, yard, poster, ad, flag, street, tenant, maison, family, estate, picture, shop, menu, word, lease, lodgers, band, blade, hoarding, plate, directory, easel, bill, KINDS: SHOPS.length, turn: (what) => deal('turn' + what, 1e6, 1, (k) => k), reset: () => { dealt = {} }, listen: (on = true) => (heard = on ? {} : null), state: (next) => { const was = dealt; if (next) dealt = { ...next }; return was } }
})()
if (typeof window !== 'undefined') window.Ads = Ads
