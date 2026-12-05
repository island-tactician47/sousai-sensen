'use strict';
/* 架空版ステージ（6面）。すべて架空の国・架空のファンド。
 * 数値は設計値。規模 k を掛けて、国の大きさを表す（比率はそろえてある）。 */
(function () {
  const base = (o) => Object.assign({ mode: 'fict', win: { type: 'allDead' }, vol: 0.5, depthK: 1, foreignRate: 3, neutral: 3, rateStep: 1.0, rateRange: [0, 20], meeting: { interval: 12, first: 3 }, events: [], extras: [] }, o);
  const cards = (o) => Object.assign({ stealth: false, coop: false, ban: false }, o);
  const F = (name, type, m, o) => Object.assign({ name, type, margin: m }, o || {});

  window.STAGES_FICT = [
    base({
      id: 'f1', no: 1, name: '第1面　アルカディア（チュートリアル）', country: 'アルカディア', cur: 'アルカ', days: 120,
      intro: 'ファンド1社が、自国通貨を狙っている。為替介入で押し返し、損切りの買い戻し（ショートスクイズ）を狙え。',
      disp: { base: 1.00, invert: false, dec: 3, label: 'アルカ/ドル' },
      start: { reserves: 500, cred: 70, eco: 55, rate: 3 }, unit: 20,
      cards: cards({}),
      funds: [F('モメンタム・キャピタル', 'momentum', 240, { last: '…こんなはずでは…' })],
      events: [
        { day: 20, text: '経済指標が予想を下回った。', fx: { price: -0.8, vol: 1.3, dur: 2 } },
        { day: 60, text: '輸出が好調。自国通貨に買いが入る。', fx: { fv: 0.8 } },
      ],
      epilogue: { win: '最初の戦いに勝った。', lose: '押し切られた。もう一度、タイミングを見直そう。' },
    }),
    base({
      fundScale: 1.35, id: 'f2', no: 2, name: '第2面　ミラノヴァ（小さな新興国）', country: 'ミラノヴァ', cur: 'ノヴァ', days: 130, vol: 0.6,
      intro: '外貨準備が少ない新興国。ファンドは2社で、1社が崩れると、もう1社も逃げる。口先介入と規制が頼りだ。',
      disp: { base: 24.0, invert: true, dec: 2, label: 'ノヴァ/ドル' },
      start: { reserves: 300, cred: 60, eco: 50, rate: 4 }, unit: 12, foreignRate: 3, neutral: 4, rateStep: 1.0, rateRange: [1, 25],
      cards: cards({ ban: true }),
      funds: [F('モメンタム・キャピタル', 'momentum', 150, { last: '…損切りが遅れた…' }), F('ハイエナ・ファンド', 'hyena', 130, { last: '…逃げ遅れた…' })],
      events: [
        { day: 25, text: '政治スキャンダルが報じられた。', fx: { price: -1.2, cred: -4, aggr: 1.3, dur: 5 } },
        { day: 70, text: '隣国が利上げ。資金が戻りはじめた。', fx: { fv: 1.0 } },
      ],
      epilogue: { win: '小さな国でも、守り抜けた。', lose: '準備が尽きた。規制と口先で、もっと粘れたかもしれない。' },
    }),
    base({
      id: 'f3', no: 3, name: '第3面　サンタ・ベラ（固定相場制）', country: 'サンタ・ベラ', cur: 'ベラ', days: 150, vol: 0.45,
      intro: '通貨を、ドルに固定している。下限を割ると、中銀が自動で買い支え、外貨準備が減っていく。尽きたらペッグが崩れ、負けだ。',
      disp: { base: 2.00, invert: false, dec: 3, label: 'ベラ/ドル' },
      peg: { floor: 97, center: 100 },
      start: { reserves: 700, cred: 70, eco: 55, rate: 4 }, unit: 25, neutral: 4,
      cards: cards({ ban: true, stealth: true }),
      funds: [F('リバーサル・パートナーズ', 'reversal', 260, { last: '…2段構えに踏まれた…' }), F('クオンツ・アルファ', 'quant', 240, { last: '…指標が裏目に…' }), F('モメンタム・キャピタル', 'momentum', 220, { start: 15, last: '…トレンドが折れた…' })],
      events: [
        { day: 30, text: '近隣国で通貨危機。投機筋が固定相場国を探している。', fx: { aggr: 1.3, dur: 8, vol: 1.3 } },
        { day: 80, text: '政府がペッグ維持を再確認。', fx: { cred: 3 } },
      ],
      epilogue: { win: 'ペッグを守り抜いた。', lose: 'ペッグが崩れた。通貨危機の典型的な終わり方だ。' },
    }),
    base({
      id: 'f4', no: 4, name: '第4面　ドラガ（資源国）', country: 'ドラガ', cur: 'ドラ', days: 150, vol: 0.55, depthK: 0.8,
      intro: '資源価格が為替に直結する国。価格が崩れると、ファンドが一斉に売ってくる。ショックの前後を読み切れ。',
      disp: { base: 15.0, invert: true, dec: 2, label: 'ドラ/ドル' },
      start: { reserves: 900, cred: 65, eco: 52, rate: 5 }, unit: 30, neutral: 4,
      cards: cards({ ban: true, stealth: true, coop: true }),
      funds: [F('クオンツ・アルファ', 'quant', 300, { last: '…モデルが外れた…' }), F('ハイエナ・ファンド', 'hyena', 260, { last: '…他社に置いていかれた…' }), F('モメンタム・キャピタル', 'momentum', 280, { last: '…下げ止まった…' }), F('リバーサル・パートナーズ', 'reversal', 240, { start: 25, last: '…逆張りが裏目に…' })],
      events: [
        { day: 20, text: '資源価格が急落。', fx: { fv: -3.5, price: -1.5, vol: 1.5, dur: 5, aggr: 1.3 }, alert: true },
        { day: 70, text: '資源価格が反発。', fx: { fv: 3.0 } },
        { day: 105, text: '大口の輸出契約が成立。', fx: { fv: 1.5 } },
      ],
      epilogue: { win: '資源ショックを乗り切った。', lose: '資源価格の変動に飲まれた。' },
    }),
    base({
      id: 'f5', no: 5, name: '第5面　ノルディア（先進国）', country: 'ノルディア', cur: 'クローナ', days: 160, vol: 0.4, depthK: 0.4,
      intro: '手札は多いが、景気と政治の制約が厳しい。利上げのたびに景気が削られる。景気が危険域に長くとどまると、負けだ。',
      disp: { base: 10.0, invert: true, dec: 3, label: 'クローナ/ドル' },
      start: { reserves: 1500, cred: 75, eco: 60, rate: 2 }, unit: 50, neutral: 2, foreignRate: 3, rateStep: 0.5, rateRange: [0, 10],
      meeting: { interval: 10, first: 3 },
      cards: cards({ ban: true, stealth: true, coop: true }),
      funds: [F('クオンツ・アルファ', 'quant', 600, { last: '…想定外の利上げだった…' }), F('モメンタム・キャピタル', 'momentum', 560, { last: '…流れが変わった…' }), F('ハイエナ・ファンド', 'hyena', 500, { last: '…誰も続かなかった…' }), F('リバーサル・パートナーズ', 'reversal', 520, { start: 20, last: '…介入を読み違えた…' })],
      events: [
        { day: 25, text: '総選挙で、財政拡張を掲げる党が躍進。', fx: { price: -1.5, cred: -5, aggr: 1.3, dur: 8 }, alert: true },
        { day: 90, text: '景気指標が、予想以上に悪化。', fx: { eco: -6 } },
      ],
      epilogue: { win: '先進国の信認を守り抜いた。', lose: '景気か、準備か、どこかが先に尽きた。' },
    }),
    base({
      id: 'f6', no: 6, name: '第6面　ユニオン（基軸通貨国）', country: 'ユニオン', cur: 'ユニオン・ドル', days: 180, vol: 0.4, depthK: 0.25,
      intro: 'ザ・ホエールが率いる連合との総力戦。ホエールは、他社を先に潰して孤立させ、協調介入で仕留めるしかない。',
      disp: { base: 1.00, invert: false, dec: 4, label: 'ユニオン・ドル指数' },
      start: { reserves: 2500, cred: 80, eco: 62, rate: 3, coop: 2 }, unit: 80, neutral: 3, foreignRate: 3, rateStep: 0.5, rateRange: [0, 10],
      meeting: { interval: 10, first: 3 },
      cards: cards({ ban: true, stealth: true, coop: true }),
      funds: [
        F('クオンツ・アルファ', 'quant', 800, { last: '…アルゴが止まった…' }), F('モメンタム・キャピタル', 'momentum', 760, { last: '…トレンドが…' }),
        F('ハイエナ・ファンド', 'hyena', 700, { last: '…逃げ道がない…' }), F('リバーサル・パートナーズ', 'reversal', 720, { last: '…反転しない…' }),
        F('ザ・ホエール', 'whale', 3400, { lev: 0.1, stopDist: 5.5, start: 10, aggr: 1.1, last: '…総裁を甘く見ていた…' }),
      ],
      events: [
        { day: 40, text: '連合が結束。複数のファンドが、同時に売りを仕掛けてくる。', fx: { aggr: 1.35, dur: 10, vol: 1.3 }, alert: true },
        { day: 100, text: '同盟国が、協調介入に前向きな姿勢を示した。', fx: { coop: 1 } },
      ],
      epilogue: { win: 'ホエールを仕留めた。通貨の守護者として名を残した。', lose: 'ホエールの前に、守りきれなかった。' },
    }),
  ];
})();
