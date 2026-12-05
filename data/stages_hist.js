'use strict';
/* 史実キャンペーン（5面）。国・中央銀行・日付は実在。ファンドは架空（実在のファンド・人物は出さない）。
 * facts の src：'調査'＝出典を確認した事実 / '記憶'＝記憶による（要確認）/ '設計値'＝ゲーム用の数字。
 * 勝利条件は、ステージごとに違う（ファンドの殲滅ではなく、史実の期日まで守り切る）。 */
(function () {
  const base = (o) => Object.assign({ mode: 'hist', vol: 0.5, depthK: 1, foreignRate: 3, neutral: 3, rateStep: 1.0, rateRange: [0, 20], meeting: { interval: 7, first: 2 }, events: [], extras: [] }, o);
  const cards = (o) => Object.assign({ stealth: false, coop: false, ban: false }, o);
  const F = (name, type, m, o) => Object.assign({ name, type, margin: m }, o || {});

  window.STAGES_HIST = [
    /* ---------- 1992 英国 ---------- */
    base({
      fundScale: 2.8, id: 'h1', no: 1, name: '1992　イギリス：ポンド危機', country: '英国', cur: 'ポンド', startDate: '1992-08-31', days: 31, vol: 0.45,
      intro: '欧州為替相場メカニズム（ERM）の下限を、守り抜け。ドイツの金利は高く、英国は景気が悪い。史実では 9月16日に、守りきれなかった。',
      disp: { base: 2.95, invert: false, dec: 4, label: 'マルク/ポンド' },
      peg: { floor: 94.2, center: 100 },
      start: { reserves: 500, cred: 62, eco: 38, rate: 10, price: 96.0, fv: 98.0 }, unit: 20, foreignRate: 9.0, neutral: 8, rateStep: 2.0, rateRange: [8, 15],
      meeting: { interval: 4, first: 1 },
      cards: cards({ stealth: true }),
      win: { type: 'survive', histDay: 16 },
      funds: [
        F('大手マクロ・ファンド', 'whale', 700, { lev: 0.1, stopDist: 3.0, start: 4, ramp: 9, aggr: 1.15, last: '…読みは正しかった（それでも今回は…）' }),
        F('モメンタム・キャピタル', 'momentum', 240, { last: '…流れが変わった…' }),
        F('クオンツ・アルファ', 'quant', 220, { last: '…シグナルが消えた…' }),
        F('ハイエナ・ファンド', 'hyena', 200, { start: 6, last: '…便乗しそこねた…' }),
      ],
      events: [
        { day: 8, date: '9/8', text: 'フィンランドが、マルカの対 ERM 連動を外した。', fx: { aggr: 1.2, dur: 4 } },
        { day: 13, date: '9/13', text: 'イタリアが、リラを切り下げた。次はポンドだと、市場は見ている。', fx: { aggr: 1.4, dur: 5, vol: 1.3 }, alert: true },
        { day: 15, date: '9/15', text: 'ドイツの連銀幹部の発言が報じられ、ポンドの切り下げをにおわせたと受け取られた。', fx: { price: -0.8, aggr: 1.4, dur: 3 }, alert: true },
        { day: 16, date: '9/16', text: '【史実の転機】ブラック・ウェンズデー。市場は、ポンドに総攻撃をかけてきた。', fx: { vol: 2.0, aggr: 1.8, dur: 2, price: -0.6 }, alert: true },
      ],
      facts: [
        { t: '9月16日の午前、政策金利を 10% から 12% に引き上げた。同日に 15% を発表したが、撤回した。', src: '調査' },
        { t: '9月16日の 19時40分、英国は ERM への参加を停止した。', src: '調査' },
        { t: '介入額の推定は、出典で大きく割れる（約 220 億ドル、270 億ポンドなど）。ゲームの外貨準備は設計値。', src: '調査' },
        { t: 'フィンランドの連動の停止（9/8）、イタリアのリラの切り下げ（9/13）の日付。', src: '記憶' },
      ],
      epilogue: { win: '史実では守れなかった下限を、守り抜いた。', lose: '史実と同じく、ポンドは ERM を離れた。', hist: '史実：9月16日に、金利を 12% へ上げ、15% を発表したが撤回。19時40分に ERM を離脱した。' },
    }),

    /* ---------- 1997 タイ ---------- */
    base({
      fundScale: 2.2, group: 'asia', id: 'h2', no: 2, name: '1997　タイ：バーツ危機', country: 'タイ', cur: 'バーツ', startDate: '1997-05-01', days: 63, vol: 0.5,
      intro: '公表されている外貨準備は多い。だが、その裏に、非公開の先物の売り約束が積み上がっている。実質の準備は、見た目より少ない。',
      disp: { base: 25.6, invert: true, dec: 2, label: 'バーツ/ドル' },
      peg: { floor: 97.5, center: 100 },
      start: { reserves: 700, cred: 60, eco: 45, rate: 10.5, price: 99.0, fv: 99.0 }, unit: 20, foreignRate: 5.5, neutral: 8, rateStep: 1.0, rateRange: [5, 25],
      meeting: { interval: 5, first: 2 }, fwdBook: 480,
      cards: cards({ ban: true, stealth: true }),
      win: { type: 'survive', histDay: 62 },
      funds: [
        F('大手マクロ・ファンド', 'whale', 700, { lev: 0.1, stopDist: 3.0, start: 8, ramp: 16, aggr: 1.15, last: '…勝負は付いた…' }),
        F('モメンタム・キャピタル', 'momentum', 260, { last: '…反転した…' }),
        F('クオンツ・アルファ', 'quant', 240, { last: '…金利差が…' }),
        F('ハイエナ・ファンド', 'hyena', 220, { start: 10, last: '…出遅れた…' }),
      ],
      events: [
        { day: 13, date: '5/14', text: '大規模な通貨の売りが始まった。中銀は、市場で買い支えている。', fx: { aggr: 1.4, dur: 4, vol: 1.4 }, alert: true },
        { day: 14, date: '5/15', text: '【史実】当局は、海外に出るバーツの貸し出しを規制した（資本規制）。', fx: { vol: 1.3, dur: 2 } },
        { day: 35, date: '6/5', text: '（想定の出来事）金融会社への不安が広がり、信認が揺れている。', fx: { cred: -4, aggr: 1.2, dur: 6 } },
        { day: 52, date: '6/22', text: '（想定の出来事）政府は、バーツ防衛を続けると発表。しかし、市場の疑念は消えない。', fx: { aggr: 1.3, dur: 6 } },
        { day: 62, date: '7/2', text: '【史実の転機】バーツは、管理フロート制へ移行した。', fx: { vol: 2.0, dur: 2 }, alert: true },
      ],
      facts: [
        { t: '1997年7月2日、バーツの連動は終わり、管理フロートへ移行した。', src: '調査' },
        { t: '公表の外貨準備は、1996年12月の 372 億ドルから、1997年6月に 309 億ドルへ減った。', src: '調査' },
        { t: '非公開の先物の売り約束は、約 234 億ドル。実質の準備は、見た目よりずっと少なかった。', src: '調査' },
        { t: '5月の資本規制（海外へのバーツ貸し出しの制限）。', src: '記憶' },
        { t: 'ゲームの外貨準備・先物の売り約束（480）は設計値。', src: '設計値' },
      ],
      epilogue: { win: '実質の準備を見抜き、史実の離脱日（7月2日）を越えた。', lose: '史実と同じく、見えない先物の売り約束に押しつぶされた。', hist: '史実：7月2日に、管理フロートへ移行。バーツは7月中に、約2割下落した。' },
    }),

    /* ---------- 1998 香港 ---------- */
    base({
      fundScale: 5.6, group: 'asia', id: 'h3', no: 3, name: '1998　香港：二重の防衛', country: '香港', cur: '香港ドル', startDate: '1998-08-01', days: 31, vol: 0.4,
      intro: '香港は、通貨の固定を守っている。ファンドは、為替と株の先物の両方で売り、金利の急騰を狙っている。株式市場への介入は、一度きりの切り札だ。',
      disp: { base: 7.80, invert: true, dec: 3, label: '香港ドル/米ドル' },
      peg: { floor: 99.6, center: 100 },
      start: { reserves: 1500, cred: 70, eco: 40, rate: 7, price: 99.9, fv: 100 }, unit: 40, foreignRate: 5.5, neutral: 6, rateStep: 1.0, rateRange: [3, 20],
      meeting: { interval: 6, first: 2 }, depthK: 0.9,
      cards: cards({}),
      win: { type: 'survive', histDay: 28 },
      extras: [{ id: 'stock', name: '株式・先物市場への介入', cost: 270, uses: 1, fx: { flow: 90, cred: 5, squeezeAll: 3.0 }, log: '株式・先物市場へ大規模介入：売り方の評価損が膨らむ', desc: '外貨準備の約18%で、株を買い上げる。ファンドの売りの損益ラインを押し上げる（一度きり）。' }],
      funds: [
        F('大手マクロ・ファンド', 'whale', 1200, { lev: 0.1, stopDist: 3.0, start: 3, ramp: 10, aggr: 1.1, last: '…二重の読みが外れた…' }),
        F('モメンタム・キャピタル', 'momentum', 420, { last: '…流れが止まった…' }),
        F('クオンツ・アルファ', 'quant', 400, { last: '…金利が跳ねた…' }),
        F('ハイエナ・ファンド', 'hyena', 360, { start: 5, last: '…逃げ遅れた…' }),
      ],
      events: [
        { day: 5, date: '8/6', text: '株価が急落。先物の売りが、現物の下げをあおっている。', fx: { aggr: 1.3, dur: 6, vol: 1.3 } },
        { day: 12, date: '8/13', text: '売り方が、さらに先物を積み上げている。', fx: { aggr: 1.3, dur: 4 }, alert: true },
        { day: 13, date: '8/14', text: '【史実】財政官は、為替基金を市場で使うよう、金融当局に指示した（株式・先物市場への介入の開始）。', fx: { cred: 2 } },
        { day: 27, date: '8/28', text: '【史実】先物の決済日。売り方との攻防が、頂点に達した。', fx: { vol: 1.8, aggr: 1.4, dur: 2 }, alert: true },
      ],
      facts: [
        { t: '1998年8月14日〜28日の10取引日に、1,180 億香港ドル（為替基金の約18%）で、ハンセン指数の構成 33 銘柄を買った。', src: '調査' },
        { t: '8月28日の終値は 7,830。売買代金は、795 億香港ドルを超えた。', src: '調査' },
        { t: '目的は、株価の下支えではなく、先物の大口の売り持ちによる、通貨の操作への対抗だった。', src: '調査' },
        { t: '固定レートは 1 米ドル＝7.80 香港ドル（ゲームの下限・数値は設計値）。', src: '設計値' },
      ],
      epilogue: { win: '株式・先物と為替の、二重の防衛を成功させた。', lose: '二重の売りに押し切られた。', hist: '史実：8月14日〜28日の介入で、売り方の損が膨らみ、香港は連動を守った。' },
    }),

    /* ---------- 2014 ロシア ---------- */
    base({
      fundScale: 7.0, id: 'h4', no: 4, name: '2014　ロシア：ルーブル危機', country: 'ロシア', cur: 'ルーブル', startDate: '2014-12-01', days: 31, vol: 0.6,
      intro: '原油安と制裁で、ルーブルが下がり続けている。変動相場だが、崩壊ラインを割ると、負けだ。深夜の大幅利上げは、効くのか。',
      disp: { base: 50, invert: true, dec: 1, label: 'ルーブル/ドル' },
      start: { reserves: 800, cred: 55, eco: 48, rate: 9.5, price: 100, fv: 95 }, unit: 30, foreignRate: 1.0, neutral: 6, rateStep: 3.0, rateRange: [5, 25],
      meeting: { interval: 12, first: 10 }, depthK: 0.9,
      collapse: { level: 70 },
      cards: cards({}),
      win: { type: 'survive', histDay: 15 },
      extras: [{ id: 'exp', name: '輸出企業へ外貨の売りを要請', cost: 0, uses: 1, fx: { flow: 60, cred: 2 }, log: '輸出企業に、外貨を売るよう要請した', desc: '大手の輸出企業に、手元の外貨を売るよう求める（一度きり）。' }],
      funds: [
        F('国際マクロ・ファンド', 'whale', 800, { lev: 0.1, stopDist: 3.5, start: 3, ramp: 8, aggr: 1.1, last: '…読みどおりだった…' }),
        F('モメンタム・キャピタル', 'momentum', 340, { last: '…ルーブルが戻った…' }),
        F('駆け込みの外貨買い', 'hyena', 300, { aggr: 1.2, start: 8, last: '…買い疲れた…' }),
        F('クオンツ・アルファ', 'quant', 300, { last: '…シグナルが反転…' }),
      ],
      events: [
        { day: 2, date: '12/3', text: '原油価格が下げ止まらない。ルーブルは、じわじわと下がる。', fx: { fv: -1.5 } },
        { day: 10, date: '12/11', text: '【史実】中銀は、政策金利を 9.5% から 10.5% へ引き上げた。', fx: { rateTo: 10.5, price: 0.4 } },
        { day: 14, date: '12/15', text: '【史実】ルーブルが、一日で約 10% 暴落した（1998年以来）。', fx: { price: -5.5, vol: 2.0, aggr: 1.7, dur: 3 }, alert: true },
        { day: 15, date: '12/16', text: '【史実】未明、政策金利が 17% に引き上げられた。しかし、ルーブルは、その日さらに下がった。', fx: { rateTo: 17, vol: 2.2, aggr: 1.4, dur: 2 }, alert: true },
      ],
      facts: [
        { t: '2014年12月16日の未明、政策金利を 10.5% から 17% に引き上げた（1998年以来最大の引き上げ）。', src: '調査' },
        { t: '直前の15日に、ルーブルは約 10% 暴落。16日には、利上げの後も、過去最安値を更新した。', src: '調査' },
        { t: '2014年を通じて、中銀は約 800 億ドルを為替の支えに使った（利上げの直前までの額）。', src: '調査' },
        { t: '1ドル 50 ルーブルから始まる設定、崩壊ライン 70、外貨準備は設計値。', src: '設計値' },
      ],
      epilogue: { win: '史実で崩れた12月16日を、持ちこたえた。', lose: '史実と同じく、ルーブルは崩れた。', hist: '史実：17% への利上げでも、ルーブルはその日さらに下がった（日中の下落は約2割とされる）。' },
    }),

    /* ---------- 2022 日本 ---------- */
    base({
      fundScale: 3.0, id: 'h5', no: 5, name: '2022　日本：円安防衛', country: '日本', cur: '円', startDate: '2022-09-01', days: 61, vol: 0.35,
      intro: '日米の金利差が広がり、円が売られ続けている。日銀は、金利を動かせない。介入はいつ、どれだけ使うべきか。',
      disp: { base: 139, invert: true, dec: 1, label: '円/ドル' },
      start: { reserves: 450, cred: 70, eco: 52, rate: -0.1, price: 100, fv: 98 }, unit: 12, foreignRate: 3.0, neutral: 0, rateStep: 0.25, rateRange: [-0.1, 3],
      meeting: { interval: 15, first: 14 }, depthK: 0.6,
      collapse: { level: 88 },
      cards: cards({ coop: false }),
      win: { type: 'survive', histDay: 60 },
      funds: [
        F('国際マクロ・ファンド', 'whale', 900, { lev: 0.1, stopDist: 3.0, start: 3, ramp: 25, aggr: 1.0, last: '…介入は想定外…' }),
        F('キャリー・トレーダー', 'quant', 360, { last: '…金利差が縮んだ…' }),
        F('モメンタム・キャピタル', 'momentum', 320, { last: '…トレンドが折れた…' }),
        F('ハイエナ・ファンド', 'hyena', 280, { start: 6, last: '…便乗しそこねた…' }),
      ],
      events: [
        { day: 12, date: '9/13', text: '米国の物価が予想を上回り、ドル買いが強まった。', fx: { price: -2.0, aggr: 1.3, dur: 5, vol: 1.3 } },
        { day: 20, date: '9/21', text: '【史実】米国は、0.75% の大幅利上げ。日銀は、緩和を維持した。', fx: { rateOther: 0.75, price: -0.8, aggr: 1.3, dur: 4 }, alert: true },
        { day: 21, date: '9/22', text: '【史実】日本は、約 2.8 兆円（約 190 億ドル）の円買い介入を実施した。', fx: {} },
        { day: 49, date: '10/20', text: '【史実】円は、152 円近くまで下落し、32年ぶりの安値になった。', fx: { price: -2.2, vol: 1.6, dur: 2, aggr: 1.3 }, alert: true },
        { day: 50, date: '10/21', text: '【史実】日本は、約 5.6 兆円の円買い介入を実施（過去最大）。', fx: {} },
      ],
      facts: [
        { t: '2022年9月22日、約 2.8 兆円（約 190 億ドル）の円買い介入。円は 146 円に近づいていた。', src: '調査' },
        { t: '10月21日に約 5.6 兆円、24日に約 0.7 兆円。9〜10月の合計は、約 9.2 兆円。', src: '調査' },
        { t: '介入の前、円は 152 円近くまで下がっていた。', src: '調査' },
        { t: 'ゲームの外貨準備・崩壊ライン（約 158 円）・ファンドの規模は設計値。', src: '設計値' },
      ],
      epilogue: { win: '介入のタイミングと量を見極め、10月末まで円を支えた。', lose: '円の下落に、歯止めをかけられなかった。', hist: '史実：9月と10月に、計 9.2 兆円の介入。その後、米国の利上げが落ち着き、円は戻った。' },
    }),

    /* ---------- 1997 インドネシア ---------- */
    base({
      group: 'asia', fundScale: 6.3, id: 'h6', no: 6, name: '1997　インドネシア：ルピア危機', country: 'インドネシア', cur: 'ルピア', startDate: '1997-07-01', days: 62, vol: 0.5,
      intro: 'タイの次は、インドネシア。ルピアは、狭いバンドの中で動いている。バンドが広がれば守りやすくなるが、広げた先で、攻めも強まる。史実では 8月14日に、バンドを廃止してフロートした。',
      disp: { base: 2450, invert: true, dec: 0, label: 'ルピア/ドル' },
      peg: { floor: 92, center: 100 },
      start: { reserves: 650, cred: 58, eco: 48, rate: 12, price: 97.0, fv: 98.0 }, unit: 20, foreignRate: 5.5, neutral: 10, rateStep: 1.0, rateRange: [8, 30],
      meeting: { interval: 6, first: 3 },
      cards: cards({ stealth: true }),
      win: { type: 'survive', histDay: 44 },
      funds: [
        F('大手マクロ・ファンド', 'whale', 700, { lev: 0.1, stopDist: 3.0, start: 5, ramp: 14, aggr: 1.1, last: '…東南アジアは、ドミノだった…' }),
        F('モメンタム・キャピタル', 'momentum', 260, { last: '…流れが変わった…' }),
        F('クオンツ・アルファ', 'quant', 240, { last: '…金利差が…' }),
        F('ハイエナ・ファンド', 'hyena', 220, { start: 8, last: '…出遅れた…' }),
      ],
      events: [
        { day: 2, date: '7/2', text: 'タイが管理フロートへ移行。ドミノの次を、市場が探している。', fx: { aggr: 1.4, dur: 6, vol: 1.3 }, alert: true },
        { day: 10, date: '7/11', text: '【史実】中銀は、介入バンドを 8% から 12% に広げた。', fx: { floorTo: 88, cred: -2 } },
        { day: 30, date: '7/31', text: '外貨準備は約 300 億ドルとされる。市場は、持久力を測っている。', fx: { aggr: 1.2, dur: 6 } },
        { day: 44, date: '8/14', text: '【史実の転機】中銀は、介入バンドを廃止し、ルピアをフロートさせた。', fx: { vol: 2.0, aggr: 1.6, dur: 3 }, alert: true },
      ],
      facts: [
        { t: '1997年7月11日、介入バンドを 8% から 12% に広げた。', src: '調査' },
        { t: '1997年8月14日、介入バンドを廃止し、ルピアをフロートさせた（介入は最小限）。', src: '調査' },
        { t: '1997年7月末の外貨準備は、約 304 億ドル（出典1つ）。', src: '調査' },
        { t: 'フロート後、ルピアは下がり続け、1998年1月22日に約 1 万 7 千ルピア/ドルの最安値。フロートから 8 割超の下落。', src: '調査' },
        { t: '10月8日に IMF へ支援を要請、10月31日に、約 400 億ドルの支援パッケージで合意（のち 450 億ドル超へ）。', src: '調査' },
        { t: 'フロート時の水準は、出典で 2,400〜2,700 ルピア/ドルと割れる。ゲームは 2,450 を基準に置いた（設計値）。準備・ファンドの規模も設計値。', src: '設計値' },
      ],
      epilogue: { win: '史実で外したバンドを、フロートの日（8月14日）を越えて守った。', lose: '史実と同じく、バンドは守りきれなかった。', hist: '史実：8月14日にフロート。その後、ルピアは年明けまでに 8 割超下がった。' },
    }),

    /* ---------- 1997 韓国 ---------- */
    base({
      group: 'asia', fundScale: 3.5, id: 'h7', no: 7, name: '1997　韓国：ウォン危機', country: '韓国', cur: 'ウォン', startDate: '1997-11-01', days: 33, vol: 0.5,
      intro: 'ウォンは、狭い値幅で守られている。外貨準備は、見た目より、使える額が少ない。史実では 11月17日に、防衛をやめた。IMFへの支援要請は、最後の切り札になる。',
      disp: { base: 890, invert: true, dec: 0, label: 'ウォン/ドル' },
      peg: { floor: 97.5, center: 100 },
      start: { reserves: 650, cred: 55, eco: 45, rate: 12, price: 99.0, fv: 98.5 }, unit: 20, foreignRate: 5.5, neutral: 8, rateStep: 1.0, rateRange: [8, 30],
      meeting: { interval: 5, first: 2 }, fwdBook: 320,
      cards: cards({ stealth: true }),
      win: { type: 'survive', histDay: 16 },
      extras: [{ id: 'imf', name: 'IMFへ支援を要請', cost: 0, uses: 1, fx: { reserves: 260, eco: -8, cred: -5, flow: 60 }, log: 'IMFへ支援を要請：準備は増えたが、緊縮と信認の代償を払う', desc: '準備が増える。景気と信認が下がる（一度きり）。' }],
      funds: [
        F('大手マクロ・ファンド', 'whale', 700, { lev: 0.1, stopDist: 3.0, start: 3, ramp: 10, aggr: 1.1, last: '…読みは当たった…' }),
        F('モメンタム・キャピタル', 'momentum', 260, { last: '…流れが…' }),
        F('クオンツ・アルファ', 'quant', 240, { last: '…金利差が…' }),
        F('駆け込みの外貨買い', 'hyena', 240, { start: 8, aggr: 1.2, last: '…買い疲れた…' }),
      ],
      events: [
        { day: 5, date: '11/6', text: '大手企業の資金繰り不安が広がり、外貨の需要が強まっている。', fx: { aggr: 1.3, dur: 6, vol: 1.3 } },
        { day: 16, date: '11/17', text: '【史実の転機】中銀は、ウォンの防衛をやめ、ウォンは 1,000 ウォン/ドルを割り込んだ。', fx: { vol: 2.0, aggr: 1.6, dur: 3 }, alert: true },
        { day: 18, date: '11/19', text: '【史実】ウォンの値幅が 10% に広げられた。財政の責任者が辞任した。', fx: { floorTo: 90 } },
        { day: 20, date: '11/21', text: '【史実】韓国は、IMF に支援を要請した。', fx: {} },
        { day: 32, date: '12/3', text: '【史実】IMF との合意（約 570 億ドル）。', fx: {} },
      ],
      facts: [
        { t: '1997年11月17日、中銀はウォンの防衛をやめ、ウォンは 1,000 ウォン/ドルを割り込んだ。', src: '調査' },
        { t: '11月19日に、ウォンの値幅を 10% に拡大。財政の責任者が辞任。11月21日に、IMF へ支援を要請。', src: '調査' },
        { t: '12月3日に IMF との合意。額は、570 億ドルとされることが多いが、当時の報道には 550 億ドルもある。', src: '調査' },
        { t: '公表の外貨準備のうち、実際に使える額は少なかった（海外の支店への預け金など）。実質の準備を示す先物の売り約束（320）は、その考えを表す設計値。', src: '記憶' },
        { t: 'ゲームの準備・ファンドの規模・IMF 札の効果は設計値。', src: '設計値' },
      ],
      epilogue: { win: '史実の防衛放棄の日（11月17日）を越え、IMF の合意の日（12月3日）まで持ちこたえた。', lose: '史実と同じく、ウォンの防衛は崩れた。', hist: '史実：11月17日に防衛をやめ、21日に IMF へ支援を要請。12月3日に約 570 億ドルで合意。' },
    }),

    /* ---------- 1998 マレーシア ---------- */
    base({
      group: 'asia', fundScale: 4.8, id: 'h8', no: 8, name: '1998　マレーシア：資本規制', country: 'マレーシア', cur: 'リンギット', startDate: '1998-08-01', days: 45, vol: 0.45,
      intro: 'シンガポールにある、オフショアのリンギット市場が、売りの拠点になっている。切り札は、資本規制。マレーシアは、IMFの処方に背を向けて、史実で、この札を切った。',
      disp: { base: 4.20, invert: true, dec: 3, label: 'リンギット/ドル' },
      start: { reserves: 700, cred: 58, eco: 40, rate: 9, price: 100, fv: 99 }, unit: 20, foreignRate: 5.5, neutral: 7, rateStep: 1.0, rateRange: [5, 20],
      meeting: { interval: 7, first: 3 }, depthK: 0.9,
      collapse: { level: 90 },
      banDays: 40, banCost: { cred: -4, eco: -3 },
      cards: cards({ ban: true }),
      win: { type: 'survive', histDay: 31 },
      funds: [
        F('国際マクロ・ファンド', 'whale', 700, { lev: 0.1, stopDist: 3.0, start: 3, ramp: 14, aggr: 1.1, last: '…オフショアの出口が閉じた…' }),
        F('モメンタム・キャピタル', 'momentum', 280, { last: '…動かなくなった…' }),
        F('クオンツ・アルファ', 'quant', 260, { last: '…金利差が…' }),
        F('ハイエナ・ファンド', 'hyena', 240, { start: 6, last: '…取り残された…' }),
      ],
      events: [
        { day: 3, date: '8/4', text: '【史実】中銀は、銀行に、投機目的のリンギット売りの取引に、上限を課した。', fx: { cred: 1 } },
        { day: 12, date: '8/13', text: 'オフショア市場で、リンギットの売りが続く。景気の悪化も重なる。', fx: { aggr: 1.3, dur: 6, fv: -1.0 } },
        { day: 31, date: '9/1', text: '【史実の転機】資本規制が導入された。オフショア市場の取引は、実質的に止まった。翌日、1ドル＝3.80リンギットに固定された。', fx: {}, alert: true },
      ],
      facts: [
        { t: '1998年9月1日に、幅広い資本規制を導入し、リンギットを 1 ドル＝3.80 リンギットに固定した（固定の日付は 9月2日とする出典もある）。', src: '調査' },
        { t: '8月4日、中銀は銀行に、非商業目的のリンギット売りに 200 万ドルの上限を課した。', src: '調査' },
        { t: '規制により、オフショア市場は事実上閉じた。研究では、規制は金利の低下と為替の安定につながったと評価される。', src: '調査' },
        { t: '3.80 の固定は、2005年7月まで続いた。', src: '調査' },
        { t: 'ゲームは固定ではなく、「規制で投機筋を締め出せるか」を問う設計。基準 4.20、崩壊ライン、準備、ファンドの規模は設計値。', src: '設計値' },
      ],
      epilogue: { win: '規制を切るタイミングを読み、通貨を守り切った。', lose: '規制の前に、通貨が崩れた。', hist: '史実：9月1日に資本規制を導入、固定。国際機関の処方とは違う道だったが、通貨は安定した。' },
    }),
  ];
  // 日付順（同じ日は書いた順）。面の選択と「次の面へ」は、この順に進む
  window.STAGES_HIST.sort((a, b) => a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0);
})();
