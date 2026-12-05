'use strict';
/* 総裁戦線 シミュレーション・コア（DOM を使わない）
 * 内部の価格は「自国通貨の強さ」1本。高いほど強い。ファンドの売りで下がり、買い戻しで上がる。
 * 1 ポイント ≒ 1%。表示用の為替レートは、ステージごとに disp で変換する。
 */
function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.gauss = () => { let u = 0; while (!u) u = f(); const v = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.chance = (p) => f() < p;
  f.pick = (a) => a[Math.floor(f() * a.length)];
  return f;
}

const TPD = 6;                                  // 1日のティック数（東京2・ロンドン2・NY2）
const LIQ = [0.8, 1.0, 1.3, 1.4, 1.2, 0.7];     // ティックごとの流動性（薄いほど動く）
const SESSION = ['東京', '東京', 'ロンドン', 'ロンドン', 'NY', 'NY'];
const IMPACT = 0.04;                            // 売買1単位あたりの価格影響（流動性1のとき）
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* 為替表示：内部の強さ p → 表示レート */
function dispRate(stage, p) {
  const d = stage.disp;
  const v = d.invert ? d.base * 100 / p : d.base * p / 100;
  return v;
}
function fmtRate(stage, p) {
  const d = stage.disp;
  return dispRate(stage, p).toFixed(d.dec);
}

function createGame(stage, opts) {
  opts = opts || {};
  const st = stage;
  const R = makeRng(opts.seed || 1);
  const S = {
    stage: st, day: 0, tick: 0,
    price: st.start.price || 100, fv: st.start.fv || st.start.price || 100,
    rate: st.start.rate, rate0: st.start.rate,
    reserves: st.start.reserves, maxR: st.start.reserves,
    cred: clamp(st.start.cred + (opts.repBonus || 0), 5, 100),
    eco: st.start.eco, ecoMin: st.start.eco, ecoLow: 0,
    analysis: 3, coop: st.start.coop || 0, coopCd: 0,
    banLeft: st.cards.ban ? 1 : 0, banUntil: -1,
    fr: st.foreignRate, nextMeeting: st.meeting.first, meetingOpen: false,
    volMult: 1, volUntil: -1, aggrMult: 1, aggrUntil: -1,
    alert: 0, alertUntil: -1, verbalDays: [],
    pledge: null, researchUntil: -1,
    lastVisIntervDay: -99, intervDays: [],
    slices: [], news: [], fx: [], marks: [], hist: [],
    ended: null, speedHint: 1,
    stats: { spent: 0, covers: [], maxCascade: 0, emergencies: 0, banUsed: 0, leaks: 0, intervs: 0 },
    oi: null, priceDay: [], rumorHist: [],
  };
  S.price0 = S.price;
  S.floor = st.peg ? st.peg.floor : null;

  const fs = st.fundScale || 1;
  S.funds = st.funds.map((f0, i) => {
    const f = Object.assign({}, f0, { margin: f0.margin * fs });
    const cap0 = f.margin * (f.lev || 0.2);
    return {
      id: i, name: f.name, type: f.type, short: f.short || f.name.slice(0, 3),
      cash: f.margin, start: f.margin, pos: 0, avg: S.price, lev: f.lev || 0.2,
      stopDist: f.stopDist || 3, aggr: f.aggr || 1, startDay: f.start || 0, ramp: f.ramp || 18,
      state: f.start ? 'waiting' : 'active', last: f.last || '…総裁を甘く見ていた…',
      cap0, est: { c: cap0 * 0.3, h: cap0 * 0.6 },
      estStop: { c: S.price + (f.stopDist || 3), h: 3.0 }, stopBias: R.gauss() * 1.2,
      posHist: [], noise: 0.85 + R() * 0.3, stopHit: -99,
    };
  });

  function log(text, type) { S.news.unshift({ day: S.day, text, type: type || 'n' }); if (S.news.length > 60) S.news.pop(); }
  function pushFlow(amt, ticks) { S.slices.push({ per: amt / ticks, left: ticks }); }
  const equity = (f) => f.cash + f.pos * (f.avg - S.price);
  const alive = (f) => f.state === 'active';
  S.equity = equity;

  /* ---------- 為替介入・規制などの効果 ---------- */
  function intervDecay() {
    // 直近5日の介入が多いほど効きが落ちる（連打は逓減）
    const n = S.intervDays.filter(d => S.day - d <= 5).length;
    return Math.pow(0.82, n);
  }

  /* ---------- ファンドの行動 ---------- */
  function fundDecide(f) {
    const hist = S.priceDay;
    const trend5 = S.price - (hist.length >= 5 ? hist[hist.length - 5] : hist[0] || S.price);
    const others = S.funds.filter(o => o !== f && alive(o));
    const oPos = others.reduce((a, o) => a + o.pos, 0);
    const oCap = others.reduce((a, o) => a + o.cap0, 0) || 1;
    const capNow = Math.max(0, Math.min(equity(f), f.start * 1.25)) * f.lev;
    let T = 0, speed = 0.25;
    const credK = 1.25 - S.cred / 200;
    let aggr = f.aggr * credK * (S.day <= S.aggrUntil ? S.aggrMult : 1);
    if (S.day <= S.alertUntil) aggr *= (1 - 0.55 * S.alert);
    switch (f.type) {
      case 'momentum': T = capNow * clamp(0.65 + (-trend5) / 4, 0, 1) * aggr; break;
      case 'reversal': {
        const hit = S.day - S.lastVisIntervDay <= 2;
        T = capNow * (hit ? 1.0 : 0.45) * aggr; speed = hit ? 0.6 : 0.2; break;
      }
      case 'hyena': T = capNow * clamp(0.2 + 1.0 * (oPos / oCap), 0, 1) * aggr; speed = 0.35; break;
      case 'quant': {
        const diff = S.rate - S.fr;
        T = capNow * clamp(0.75 - diff * 0.09 + (S.fv - S.price) * 0.03, 0, 1) * aggr; speed = 0.6; break;
      }
      case 'whale': {
        const s0 = f.startDay || 0;
        const ramp = clamp((S.day - s0) / f.ramp, 0, 1);
        T = capNow * (0.1 + 0.9 * ramp) * aggr; speed = 0.15; break;
      }
    }
    if (equity(f) < f.start * 0.5) T *= 0.5;
    if (S.day <= S.banUntil && T > f.pos) T = f.pos;           // 空売り規制：積み増しできない
    T *= f.noise;
    // 奇襲：薄い時間帯に倍の売り
    let ambush = 1;
    if ((f.type === 'momentum' || f.type === 'quant') && R.chance(0.05)) ambush = 1.8;
    let d = (T - f.pos) * speed;
    if (d > 0) d *= ambush;
    if (d > 0) {
      d = Math.min(d, capNow - f.pos);
      if (d <= 0.01) return;
      f.avg = (f.avg * f.pos + S.price * d) / (f.pos + d);
      f.pos += d;
      pushFlow(-d, TPD);          // 売り
    } else if (d < -0.01) {
      const c = Math.min(f.pos, -d);
      f.cash += c * (f.avg - S.price);
      f.pos -= c;
      pushFlow(c, TPD);           // 買い戻し
    }
  }

  function forceCover(f, why) {
    const amt = f.pos;
    f.cash += amt * (f.avg - S.price);
    f.pos = 0;
    if (amt > 0.5) pushFlow(amt, 2);
    if (why === 'stop') {
      f.stopHit = S.day;
      S.stats.covers.push({ day: S.day, id: f.id });
      S.fx.push({ type: 'margin', name: f.name });
      log('損切りの買い戻し：' + f.name + '（' + amt.toFixed(0) + '）', 'sq');
      const recent = S.stats.covers.filter(c => S.day - c.day <= 3).length;
      if (recent > S.stats.maxCascade) S.stats.maxCascade = recent;
      if (recent >= 2) { log('連鎖スクイズ！ 3日で ' + recent + ' 社が買い戻し', 'sq'); S.fx.push({ type: 'cascade', n: recent }); }
    }
    if (equity(f) <= 0.5) kill(f, 'bust');
  }
  function kill(f, how) {
    if (!alive(f)) return;
    f.state = how === 'bust' ? 'dead' : 'out';
    f.pos = 0;
    log((how === 'bust' ? '破綻：' : '撤退：') + f.name + '「' + f.last + '」', 'kill');
    S.fx.push({ type: 'kill', name: f.name, last: f.last, how });
    // カウンターパーティリスク
    S.funds.forEach(o => { if (alive(o)) o.cash -= o.start * 0.03; });
  }
  function checkFunds() {
    for (const f of S.funds) {
      if (!alive(f)) continue;
      if (f.pos > 0 && S.price >= f.avg + f.stopDist) forceCover(f, 'stop');
      if (alive(f) && equity(f) <= 0.5) { forceCover(f, 'bust'); kill(f, 'bust'); }
      if (alive(f) && f.type === 'hyena' && equity(f) < f.start * 0.55) { forceCover(f, 'out'); kill(f, 'out'); }
      if (alive(f) && f.pos < 0.5 && equity(f) < f.start * 0.35) { kill(f, 'out'); }
    }
  }

  /* ---------- 推定（推理要素） ---------- */
  function updateEstimates() {
    const research = S.day <= S.researchUntil;
    const actives = S.funds.filter(alive);
    for (const f of actives) {
      const prev = f.posHist.length ? f.posHist[f.posHist.length - 1] : 0;
      const dpos = Math.abs(f.pos - prev);
      f.posHist.push(f.pos);
      f.est.c += (f.pos - f.est.c) * 0.1 + R.gauss() * f.est.h * 0.12;
      f.est.h = Math.max(f.cap0 * 0.2, f.est.h * 0.985 + dpos * 0.4);
      if (research) {
        f.est.c += (f.pos - f.est.c) * 0.75;
        f.est.h = Math.min(f.est.h, f.cap0 * 0.1 + f.pos * 0.08);
        f.stopBias *= 0.5; f.estStop.h = Math.min(f.estStop.h, 0.7);
      } else {
        f.stopBias += R.gauss() * 0.25;
        f.estStop.h = Math.min(3.0, f.estStop.h * 1.02 + 0.02);
      }
      f.est.c = Math.max(0, f.est.c);
      f.estStop.c = f.avg + f.stopDist + f.stopBias;
    }
    // 先物建玉（5日遅れ）
    if (S.day > 0 && S.day % 5 === 0) {
      const tot = S.funds.reduce((a, f) => a + (f.posHist.length >= 5 ? f.posHist[f.posHist.length - 5] : 0), 0);
      const rep = tot * (1 + R.gauss() * 0.04);
      S.oi = { day: S.day, total: rep };
      const estTot = actives.reduce((a, f) => a + f.est.c, 0);
      if (estTot > 0.5) { const k = clamp(rep / estTot, 0.5, 1.6); actives.forEach(f => { f.est.c = f.est.c * (0.55 + 0.45 * k); f.est.h *= 0.88; }); }
      log('先物建玉（5日前）：売り越し計 約 ' + rep.toFixed(0), 'oi');
    }
    // ブローカーの噂（ときどきガセ）
    if (actives.length && R.chance(0.2)) {
      let target;
      const grow = actives.slice().sort((a, b) => (b.pos - (b.posHist[b.posHist.length - 4] || 0)) - (a.pos - (a.posHist[a.posHist.length - 4] || 0)));
      target = R.chance(0.7) ? grow[0] : R.pick(actives);
      const up = R.chance(0.7);
      log('ブローカー筋：' + target.name + 'が売りを' + (up ? '積み増している' : '減らしている') + '模様', 'rumor');
      target.est.c = Math.max(0, target.est.c + (up ? 1 : -1) * target.cap0 * 0.08);
    }
  }

  /* ---------- 1日の開始処理 ---------- */
  function dayStart() {
    S.priceDay.push(S.price);
    if (S.day > S.volUntil) S.volMult = 1;
    // 登場するファンド
    for (const f of S.funds) if (f.state === 'waiting' && S.day >= f.startDay) { f.state = 'active'; log('新たな売り手が市場に現れた：' + f.name, 'warn'); }
    // 史実・イベント
    for (const e of (st.events || [])) if (e.day === S.day) applyEvent(e);
    // 会合
    if (S.day >= S.nextMeeting && !S.meetingOpen) { S.meetingOpen = true; log('政策決定会合が開ける', 'meet'); }
    // ファンド
    for (const f of S.funds) if (alive(f)) fundDecide(f);
    // 公約の判定
    if (S.pledge && S.day >= S.pledge.until) { S.pledge = null; S.cred = clamp(S.cred + 2, 0, 100); log('公約を守り通した（信認 +2）', 'good'); }
    // 分析ポイント
    S.analysis = Math.min(10, S.analysis + 0.5);
    if (S.coopCd > 0) S.coopCd--;
    if (S.day > 0 && S.day % 30 === 0 && st.cards.coop) S.coop = Math.min(3, S.coop + 1);
    // 景気（遅効）
    const neutral = st.neutral;
    let target = 50 - 3.0 * (S.rate - neutral);
    target -= Math.max(0, S.price0 - S.price) * 0.9;
    S.eco += (target - S.eco) * 0.04;
    S.eco = clamp(S.eco, 0, 100);
    S.ecoMin = Math.min(S.ecoMin, S.eco);
    if (S.eco < 25) S.ecoLow++; else S.ecoLow = Math.max(0, S.ecoLow - 1);
    // 信認の自然変動
    if (S.reserves < S.maxR * 0.25) S.cred = clamp(S.cred - 0.4, 0, 100);
    // ファンドの持ち高コスト（キャリー）
    for (const f of S.funds) if (alive(f) && f.pos > 0) f.cash -= f.pos * (S.rate - S.fr) * 0.025;
    // ゆるやかなファンダメンタル
    S.fv += (R.gauss() * 0.15);
    updateEstimates();
  }

  function applyEvent(e) {
    log(e.text, e.type || 'event');
    const fx = e.fx || {};
    if (fx.price) { S.price += fx.price; }
    if (fx.fv) S.fv += fx.fv;
    if (fx.eco) S.eco = clamp(S.eco + fx.eco, 0, 100);
    if (fx.cred) S.cred = clamp(S.cred + fx.cred, 0, 100);
    if (fx.reserves) S.reserves = Math.max(0, S.reserves + fx.reserves);
    if (fx.vol) { S.volMult = fx.vol; S.volUntil = S.day + (fx.dur || 3); }
    if (fx.aggr) { S.aggrMult = fx.aggr; S.aggrUntil = S.day + (fx.dur || 5); }
    if (fx.rateOther) { S.fr += fx.rateOther; }
    if (fx.floorTo !== undefined && S.floor !== null) S.floor = fx.floorTo;
    if (fx.rateTo !== undefined) { S.rate = fx.rateTo; }
    if (fx.flow) pushFlow(fx.flow, 3);
    if (fx.coop) S.coop = Math.min(3, S.coop + fx.coop);
    if (e.alert) S.fx.push({ type: 'alert', text: e.text });
  }

  /* ---------- 1ティック ---------- */
  function step() {
    if (S.ended) return;
    if (S.tick === 0) { dayStart(); if (S.ended) return; }
    const liq = LIQ[S.tick];
    let flow = 0;
    for (const s of S.slices) { flow += s.per; s.left--; }
    S.slices = S.slices.filter(s => s.left > 0);
    const vol = st.vol * S.volMult;
    let dp = vol / Math.sqrt(TPD) * R.gauss() / Math.sqrt(liq)
      + flow * IMPACT * (st.depthK || 1) / liq
      + 0.04 / TPD * (S.fv - S.price);
    S.price = clamp(S.price + dp, 20, 220);
    // ペッグ：下限では中銀が自動で買い支える（準備が尽きたら崩壊）
    if (S.floor !== null && S.price < S.floor) {
      const need = (S.floor - S.price) / (IMPACT * (st.depthK || 1) / liq);
      const use = Math.min(need, Math.max(0, S.reserves));
      S.reserves -= use; S.stats.spent += use;
      S.price = S.price + use * IMPACT * (st.depthK || 1) / liq;
      S.marks.push({ day: S.day, tick: S.tick, kind: 'auto' });
      if (S.reserves <= 0.5) { S.price = Math.min(S.price, S.floor - 0.5); }
    }
    checkFunds();
    S.hist.push(S.price);
    // 公約違反
    if (S.pledge && S.price < S.pledge.level) { S.cred = clamp(S.cred - 6, 0, 100); log('公約が破られた（信認 −6）', 'bad'); S.pledge = null; }
    S.tick++;
    if (S.tick >= TPD) {
      S.tick = 0; S.day++;
      endCheck();
    }
    if (S.reserves <= 0.5 && !S.ended) endGame(false, 'reserve');
    if (st.fwdBook && S.reserves - st.fwdBook <= 0.5 && !S.ended) endGame(false, 'fwd');
  }

  /* ---------- 勝敗 ---------- */
  function endCheck() {
    const w = st.win;
    const any = S.funds.some(f => f.state === 'active' || f.state === 'waiting');
    if (w.type === 'allDead' && !any) return endGame(true, 'allDead');
    if (S.reserves <= 0.5) return endGame(false, 'reserve');
    if (st.fwdBook && S.reserves - st.fwdBook <= 0.5) return endGame(false, 'fwd');
    if (st.collapse) { if (S.price < st.collapse.level) S.collapseDays = (S.collapseDays || 0) + 1; else S.collapseDays = 0; if (S.collapseDays >= 2) return endGame(false, 'collapse'); }
    if (S.ecoLow >= 30) return endGame(false, 'eco');
    if (S.cred <= 0.5) return endGame(false, 'cred');
    if (S.day >= st.days) {
      if (w.type === 'survive') return endGame(true, 'survive');
      return endGame(false, 'timeout');
    }
  }
  function endGame(win, why) {
    if (S.ended) return;
    const rs = S.reserves / S.maxR;
    const timeBonus = st.win.type === 'allDead' ? 40 * (1 - S.day / st.days) : 20;
    const score = Math.round(timeBonus + 30 * clamp(rs, 0, 1) + 30 * clamp(S.ecoMin / 50, 0, 1));
    let rank = 'C';
    if (win) rank = score >= 80 ? 'S' : score >= 65 ? 'A' : score >= 50 ? 'B' : 'C'; else rank = '—';
    S.ended = { win, why, day: S.day, score, rank, reservesLeft: rs, ecoMin: S.ecoMin, cascade: S.stats.maxCascade };
    log(win ? '勝利' : '敗北：' + why, win ? 'good' : 'bad');
  }

  /* ---------- 総裁の手札 ---------- */
  const C = {};
  C.canRate = () => S.meetingOpen;
  C.rate = (dir, emergency) => {
    if (S.ended) return { ok: false, msg: '終了しています' };
    const step = st.rateStep;
    const nr = clamp(S.rate + dir * step, st.rateRange[0], st.rateRange[1]);
    if (nr === S.rate) return { ok: false, msg: '政策金利の限度' };
    if (!S.meetingOpen) {
      if (!emergency) return { ok: false, msg: '政策決定会合まで待つ必要がある（緊急会合は信認を消費）' };
      if (S.cred < 12) return { ok: false, msg: '信認が足りず、緊急会合を開けない' };
      S.cred -= 8; S.stats.emergencies++; log('緊急会合を開いた（信認 −8）', 'warn');
    }
    const surprise = (S.verbalDays.filter(d => S.day - d <= 5).length === 0) ? 1.5 : 1.0;
    const d = nr - S.rate;
    S.rate = nr;
    S.price += d * 0.75 * surprise;
    S.fv += d * 1.25;
    S.meetingOpen = false; S.nextMeeting = S.day + st.meeting.interval;
    S.marks.push({ day: S.day, tick: S.tick, kind: d > 0 ? 'up' : 'down', i: S.hist.length });
    log('政策金利を ' + (d > 0 ? '引き上げ' : '引き下げ') + '：' + nr.toFixed(2) + '%' + (surprise > 1 && d > 0 ? '（サプライズ）' : ''), 'act');
    return { ok: true };
  };
  C.interveneCost = (lv) => st.unit * [1, 2, 4][lv - 1];
  C.intervene = (lv, stealth) => {
    if (S.ended) return { ok: false };
    if (stealth && !st.cards.stealth) return { ok: false, msg: 'このステージでは使えない' };
    const amt = C.interveneCost(lv);
    if (S.reserves < amt) return { ok: false, msg: '外貨準備が足りない' };
    const dec = intervDecay();
    const eff = amt * dec * (stealth ? 0.6 : 1);
    S.reserves -= amt; S.stats.spent += amt; S.stats.intervs++;
    pushFlow(eff, 3);
    S.intervDays.push(S.day);
    if (!stealth) S.lastVisIntervDay = S.day;
    S.marks.push({ day: S.day, tick: S.tick, kind: stealth ? 'stealth' : 'int', i: S.hist.length });
    if (stealth && R.chance(0.08)) { S.cred = clamp(S.cred - 6, 0, 100); S.stats.leaks++; S.lastVisIntervDay = S.day; log('ステルス介入が発覚した（信認 −6）', 'bad'); }
    else log((stealth ? 'ステルス介入' : '為替介入') + '：' + amt.toFixed(0) + '（効き ' + Math.round(dec * 100) + '%）', 'act');
    return { ok: true };
  };
  C.verbal = () => {
    if (S.ended) return { ok: false };
    const recent = S.verbalDays.filter(d => S.day - d <= 6).length;
    const k = Math.pow(0.5, recent) * (S.cred / 100);
    S.verbalDays.push(S.day);
    S.alert = (S.day <= S.alertUntil) ? Math.max(S.alert, k) : k; S.alertUntil = S.day + 3;
    S.price += 0.4 * k;
    if (!S.pledge) S.pledge = { until: S.day + 10, level: S.price - 2.2 };
    log('総裁会見：断固たる措置をとる（警戒効果 ' + Math.round(k * 100) + '%）', 'act');
    return { ok: true };
  };
  C.coopCall = () => {
    if (S.ended) return { ok: false };
    if (!st.cards.coop) return { ok: false, msg: 'このステージでは使えない' };
    if (S.coop < 1) return { ok: false, msg: '外交ポイントが足りない' };
    if (S.coopCd > 0) return { ok: false, msg: '協調介入は間をあける必要がある' };
    S.coop--; S.coopCd = 20;
    const amt = st.unit * 5;
    pushFlow(amt, 4);
    S.cred = clamp(S.cred + 3, 0, 100);
    S.lastVisIntervDay = S.day;
    S.marks.push({ day: S.day, tick: S.tick, kind: 'coop', i: S.hist.length });
    log('協調介入：他国の中銀が自国通貨を買い支えた', 'act');
    return { ok: true };
  };
  C.ban = () => {
    if (S.ended) return { ok: false };
    if (!st.cards.ban) return { ok: false, msg: 'このステージでは使えない' };
    if (S.banLeft < 1) return { ok: false, msg: '空売り規制は 1 ステージ 1 回' };
    const bd = st.banDays || 12, bc = st.banCost || { cred: -10, eco: -5 };
    S.banLeft--; S.banUntil = S.day + bd; S.stats.banUsed++;
    S.eco = clamp(S.eco + bc.eco, 0, 100); S.cred = clamp(S.cred + bc.cred, 0, 100);
    log('空売り・資本規制を発動（' + bd + '日間）。国際評判が低下', 'warn');
    return { ok: true };
  };
  C.research = () => {
    if (S.ended) return { ok: false };
    if (S.analysis < 3) return { ok: false, msg: '分析ポイントが足りない（3 必要）' };
    S.analysis -= 3; S.researchUntil = S.day + 6; if (st.fwdBook && !S.fwdRevealed) { S.fwdRevealed = true; log('調査で判明：公表の外貨準備のうち、先物の売り約束が約 ' + st.fwdBook + ' ある（実質の準備は ' + Math.max(0, S.reserves - st.fwdBook).toFixed(0) + '）', 'warn'); }
    log('調査：ファンドの推定精度が上がった（6日間）', 'act');
    // 即時反映
    updateEstimatesNow();
    return { ok: true };
  };
  function updateEstimatesNow() {
    for (const f of S.funds) if (alive(f)) {
      f.est.c += (f.pos - f.est.c) * 0.8;
      f.est.h = Math.min(f.est.h, f.cap0 * 0.1 + f.pos * 0.08);
      f.stopBias *= 0.4; f.estStop.h = Math.min(f.estStop.h, 0.7);
      f.estStop.c = f.avg + f.stopDist + f.stopBias;
    }
  }
  C.extra = (id) => {
    const ex = (st.extras || []).find(x => x.id === id);
    if (!ex) return { ok: false };
    S.extraUsed = S.extraUsed || {};
    if (S.extraUsed[id] >= (ex.uses || 1)) return { ok: false, msg: '使い切った' };
    if (ex.cost && S.reserves < ex.cost) return { ok: false, msg: '外貨準備が足りない' };
    S.extraUsed[id] = (S.extraUsed[id] || 0) + 1;
    if (ex.cost) { S.reserves -= ex.cost; S.stats.spent += ex.cost; }
    const fx = ex.fx || {};
    if (fx.flow) pushFlow(fx.flow, 3);
    if (fx.reserves) { S.reserves += fx.reserves; S.maxR = Math.max(S.maxR, S.reserves); }
    if (fx.cred) S.cred = clamp(S.cred + fx.cred, 0, 100);
    if (fx.eco) S.eco = clamp(S.eco + fx.eco, 0, 100);
    if (fx.squeezeAll) S.funds.forEach(f => { if (alive(f) && f.pos > 0) f.avg -= fx.squeezeAll; });
    log(ex.log || ex.name, 'act');
    S.marks.push({ day: S.day, tick: S.tick, kind: 'int', i: S.hist.length });
    return { ok: true };
  };

  // 初期の記録
  S.priceDay.push(S.price);
  return { S, step, C, st, equity, alive, TPD, log };
}
if (typeof window !== 'undefined') { window.createGame = createGame; window.fmtRate = fmtRate; window.dispRate = dispRate; window.SESSION = SESSION; window.TPD = TPD; window.makeRng = makeRng; }
