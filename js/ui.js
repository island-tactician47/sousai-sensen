'use strict';
/* 画面：チャート描画・ファンド一覧・手札ボタン・ゲームループ・結果画面 */
(function () {
  const $ = (id) => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const all = STAGES_FICT.concat(STAGES_HIST);
  const stage = all.find(s => s.id === q.get('stage')) || STAGES_FICT[0];
  const seed = +(q.get('seed') || (Math.random() * 1e9 | 0));
  const rep = Save.load().rep;
  const G = createGame(stage, { seed, repBonus: rep * 3 });
  const S = G.S;
  const TYPE = { momentum: '順張り', reversal: '逆張り', hyena: '群れ型', quant: 'アルゴ型', whale: '大物' };
  let speed = 1, acc = 0, last = performance.now(), shownEnd = false;

  $('nm').textContent = stage.name;

  /* ---- 日付表示 ---- */
  function dateStr() {
    if (stage.startDate) {
      const d = new Date(stage.startDate + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + S.day);
      return d.getUTCFullYear() + '/' + (d.getUTCMonth() + 1) + '/' + d.getUTCDate();
    }
    return 'Day ' + S.day + ' / ' + stage.days;
  }

  /* ---- 音（使えないときは無音） ---- */
  let ac = null;
  function beep(f, d, type) {
    if (!$('snd').checked) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'square'; o.frequency.value = f; g.gain.value = 0.05;
      o.connect(g); g.connect(ac.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.stop(ac.currentTime + d);
    } catch (e) { /* 無音 */ }
  }

  /* ---- 手札ボタン ---- */
  const cardsEl = $('cards');
  const defs = [];
  function addCard(id, label, sub, fn, cls) { defs.push({ id, label, sub, fn, cls }); }
  const stepTxt = (stage.rateStep).toFixed(stage.rateStep < 1 ? 2 : 1);
  addCard('up', '利上げ', '', () => doRate(+1));
  addCard('down', '利下げ', '', () => doRate(-1));
  [1, 2, 3].forEach(lv => addCard('i' + lv, '介入' + ['小', '中', '大'][lv - 1], '準備 −' + G.C.interveneCost(lv), () => doInt(lv)));
  addCard('verbal', '会見', '口先介入（ほぼ無料）', () => run(G.C.verbal()));
  addCard('research', '調査', '分析 3 を使う', () => run(G.C.research()));
  if (stage.cards.coop) addCard('coop', '協調介入', '', () => run(G.C.coopCall()));
  if (stage.cards.ban) addCard('ban', '空売り規制', '1回だけ・信認 −10', () => { if (confirm('空売り規制は、1ステージに1回だけ。信認と景気が下がり、国際評判も下がる。発動する？')) run(G.C.ban()); });
  (stage.extras || []).forEach(ex => addCard('x_' + ex.id, ex.name, ex.cost ? '準備 −' + ex.cost : '一度きり', () => run(G.C.extra(ex.id)), 'hot'));
  defs.forEach(d => {
    const b = document.createElement('button'); b.id = 'c_' + d.id; if (d.cls) b.className = d.cls;
    b.onclick = () => { d.fn(); render(); }; cardsEl.appendChild(b);
  });
  function run(r) { if (r && !r.ok && r.msg) toast('a', r.msg); }
  function doRate(dir) {
    const emer = !S.meetingOpen;
    if (emer && !confirm('政策決定会合の外で、緊急に金利を動かす。信認が 8 下がる。いい？')) return;
    run(G.C.rate(dir, emer));
  }
  function doInt(lv) { run(G.C.intervene(lv, $('stealth').checked && !!stage.cards.stealth)); }
  if (!stage.cards.stealth) $('stealth').parentNode.style.display = 'none';

  function updateCards() {
    const mo = S.meetingOpen;
    const set = (id, label, sub, dis) => { const b = $('c_' + id); if (!b) return; b.innerHTML = label + '<small>' + sub + '</small>'; b.disabled = !!dis || !!S.ended; };
    const nextIn = Math.max(0, S.nextMeeting - S.day);
    set('up', mo ? '利上げ' : '緊急利上げ', mo ? '+' + stepTxt + '%（会合中）' : '会合まで' + nextIn + '日・信認−8', S.rate >= stage.rateRange[1]);
    set('down', mo ? '利下げ' : '緊急利下げ', mo ? '−' + stepTxt + '%（会合中）' : '会合まで' + nextIn + '日・信認−8', S.rate <= stage.rateRange[0]);
    for (let lv = 1; lv <= 3; lv++) set('i' + lv, '介入' + ['小', '中', '大'][lv - 1], '準備 −' + G.C.interveneCost(lv), S.reserves < G.C.interveneCost(lv));
    set('verbal', '会見', '口先介入（ほぼ無料）', false);
    set('research', '調査', '分析 3 を使う', S.analysis < 3);
    set('coop', '協調介入', '外交 ' + S.coop + (S.coopCd > 0 ? '・待機' + S.coopCd : ''), S.coop < 1 || S.coopCd > 0);
    set('ban', '空売り規制', S.banLeft ? '1回だけ・信認 −10' : '使用済み', S.banLeft < 1);
    (stage.extras || []).forEach(ex => set('x_' + ex.id, ex.name, (S.extraUsed && S.extraUsed[ex.id]) ? '使用済み' : (ex.cost ? '準備 −' + ex.cost : '一度きり'), (S.extraUsed && S.extraUsed[ex.id] >= (ex.uses || 1)) || (ex.cost && S.reserves < ex.cost)));
  }

  /* ---- 状態バー ---- */
  function bar(label, val, max, extra, low) {
    return '<div class="bar' + (low ? ' low' : '') + '">' + label + '<b>' + val + '</b><div class="g"><i style="width:' + Math.max(0, Math.min(100, val / max * 100)) + '%"></i></div>' + (extra || '') + '</div>';
  }
  function updateBars() {
    const net = stage.fwdBook ? (S.fwdRevealed ? '　実質 ' + Math.max(0, S.reserves - stage.fwdBook).toFixed(0) : '　実質は不明') : '';
    $('bars').innerHTML =
      bar('外貨準備' + net, S.reserves.toFixed(0), S.maxR, '', S.reserves < S.maxR * 0.25) +
      bar('信認', S.cred.toFixed(0), 100, '', S.cred < 25) +
      bar('景気', S.eco.toFixed(0), 100, '', S.eco < 28) +
      '<div class="bar">政策金利<b>' + S.rate.toFixed(2) + '%</b>' + (S.meetingOpen ? '会合：開催中' : '次の会合：' + Math.max(0, S.nextMeeting - S.day) + '日後') + '</div>' +
      bar('分析ポイント', S.analysis.toFixed(1), 10, '', false) +
      '<div class="bar">状況<b>' + (S.day <= S.banUntil ? '規制中' : S.researchUntil >= S.day ? '調査中' : '通常') + '</b>' + (S.pledge ? '公約：' + fmtRate(stage, S.pledge.level) + (stage.disp.invert ? ' 以下' : ' 以上') + 'を守る' : '') + '</div>';
    const w = [];
    if (S.ecoLow > 0) w.push('景気が危険域：あと ' + (30 - S.ecoLow) + ' 日で解任の危険');
    if (stage.collapse && S.price < stage.collapse.level + 3) w.push('崩壊ライン（' + fmtRate(stage, stage.collapse.level) + '）が近い');
    if (S.reserves < S.maxR * 0.2) w.push('外貨準備が残りわずか');
    const wb = $('warn'); wb.style.display = w.length ? 'block' : 'none'; wb.textContent = w.join('　／　');
  }

  /* ---- ファンド一覧 ---- */
  function updateFunds() {
    const el = $('funds'); let h = '';
    for (const f of S.funds) {
      const dead = f.state === 'dead' || f.state === 'out';
      const waiting = f.state === 'waiting';
      const eq = G.equity(f);
      const scale = f.cap0 * 1.4;
      const lo = Math.max(0, f.est.c - f.est.h), hi = Math.min(scale, f.est.c + f.est.h);
      let body;
      if (dead) body = '<div class="t">' + (f.state === 'dead' ? '破綻' : '撤退') + '　「' + f.last + '」</div>';
      else if (waiting) body = '<div class="t">未登場（' + f.startDay + '日目ごろ参入）</div>';
      else body = '<div class="pb"><div class="band" style="left:' + (lo / scale * 100) + '%;width:' + Math.max(1, (hi - lo) / scale * 100) + '%"></div><div class="mid" style="left:' + (Math.min(scale, f.est.c) / scale * 100) + '%"></div></div>' +
        '<div class="t">売り持ち（推定）' + f.est.c.toFixed(0) + ' ±' + f.est.h.toFixed(0) + '　損切り線（推定）' + fmtRate(stage, f.estStop.c) + ' ±' + f.estStop.h.toFixed(1) + 'pt</div>';
      h += '<div class="fund' + (dead || waiting ? ' dead' : '') + '"><div class="h"><b>' + f.name + '</b><span class="t">' + TYPE[f.type] + '</span></div>' + body +
        (dead || waiting ? '' : '<div class="mb"><i style="width:' + Math.max(0, Math.min(100, eq / f.start * 100)) + '%;background:' + (eq < f.start * 0.5 ? 'var(--bad)' : 'var(--good)') + '"></i></div><div class="t">証拠金 ' + Math.max(0, eq / f.start * 100).toFixed(0) + '%</div>') + '</div>';
    }
    el.innerHTML = h;
  }

  function updateNews() {
    const el = $('news');
    el.innerHTML = S.news.slice(0, 14).map(n => '<div class="' + n.type + '">' + (stage.startDate ? '' : 'D' + n.day + '　') + n.text + '</div>').join('');
  }

  /* ---- チャート ---- */
  const cv = $('cv'); const ctx = cv.getContext('2d');
  function fit() {
    const dpr = window.devicePixelRatio || 1; const r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', () => { fit(); drawChart(); });
  function drawChart() {
    const W = cv.getBoundingClientRect().width, H = cv.getBoundingClientRect().height;
    ctx.clearRect(0, 0, W, H);
    const N = 6 * 50; const start = Math.max(0, S.hist.length - N); const pts = S.hist.slice(start);
    if (pts.length < 2) { return; }
    const lines = [];
    if (S.floor !== null) lines.push({ y: S.floor, c: '#f85149', t: '下限 ' + fmtRate(stage, S.floor) });
    if (stage.collapse) lines.push({ y: stage.collapse.level, c: '#f85149', t: '崩壊 ' + fmtRate(stage, stage.collapse.level) });
    const stops = S.funds.filter(f => f.state === 'active' && f.est.c > f.cap0 * 0.2).map(f => ({ y: f.estStop.c, h: f.estStop.h, n: f.short }));
    let lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts);
    lines.forEach(l => { lo = Math.min(lo, l.y); hi = Math.max(hi, l.y); });
    const pHi = hi;
    stops.forEach(s => { if (s.y < pHi + 3) hi = Math.max(hi, s.y); });
    lo -= 0.6; hi += 0.6; const padL = 8, padR = 52, padT = 34, padB = 10;
    const X = (i) => padL + (W - padL - padR) * (i / Math.max(1, N - 1));
    const Y = (v) => padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo));
    ctx.font = '10px sans-serif'; ctx.textBaseline = 'middle';
    // 目盛り
    ctx.strokeStyle = 'rgba(139,148,158,.15)'; ctx.fillStyle = '#8b949e'; ctx.setLineDash([]);
    for (let k = 0; k <= 3; k++) { const v = lo + (hi - lo) * k / 3; ctx.beginPath(); ctx.moveTo(padL, Y(v)); ctx.lineTo(W - padR, Y(v)); ctx.stroke(); ctx.textAlign = 'left'; ctx.fillText(fmtRate(stage, v), W - padR + 4, Y(v)); }
    // 推定の損切り線（帯）
    ctx.save(); ctx.beginPath(); ctx.rect(padL, padT - 6, W - padL - padR, H - padT - padB + 6); ctx.clip();
    stops.forEach(s => { if (s.y < lo || s.y > hi) return; ctx.fillStyle = 'rgba(210,153,34,.08)'; ctx.fillRect(padL, Y(s.y + s.h), W - padL - padR, Math.max(2, Y(s.y - s.h) - Y(s.y + s.h))); ctx.strokeStyle = 'rgba(210,153,34,.8)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(padL, Y(s.y)); ctx.lineTo(W - padR, Y(s.y)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#d29922'; ctx.textAlign = 'right'; ctx.fillText(s.n, W - padR - 3, Y(s.y) - 6); });
    ctx.restore();
    lines.forEach(l => { ctx.strokeStyle = l.c; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(padL, Y(l.y)); ctx.lineTo(W - padR, Y(l.y)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = l.c; ctx.textAlign = 'left'; ctx.fillText(l.t, padL + 2, Y(l.y) - 7); });
    // 価格
    const up = pts[pts.length - 1] >= pts[0];
    ctx.strokeStyle = up ? '#3fb950' : '#f85149'; ctx.lineWidth = 1.8; ctx.beginPath();
    pts.forEach((v, i) => { const x = X(i + (N - pts.length)); if (i) ctx.lineTo(x, Y(v)); else ctx.moveTo(x, Y(v)); }); ctx.stroke(); ctx.lineWidth = 1;
    // 介入マーカー
    S.marks.forEach(m => {
      if (m.i === undefined || m.i < start) return;
      const idx = m.i - start - 1; if (idx < 0 || idx >= pts.length) return;
      const x = X(idx + (N - pts.length)), y = Y(pts[idx]);
      const col = { up: '#58a6ff', down: '#a371f7', int: '#3fb950', stealth: '#8b949e', coop: '#d29922' }[m.kind] || '#fff';
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x - 4, y + 11); ctx.lineTo(x + 4, y + 11); ctx.closePath(); ctx.fill();
    });
    // 現在の点
    const lx = W - padR, ly = Y(pts[pts.length - 1]); ctx.fillStyle = '#e6edf3'; ctx.beginPath(); ctx.arc(lx, ly, 3, 0, 7); ctx.fill();
    // 日付ラベル
    ctx.fillStyle = '#8b949e'; ctx.textAlign = 'left'; ctx.fillText('直近 ' + Math.min(50, S.day) + ' 日', padL + 2, H - 6);
  }

  /* ---- 演出 ---- */
  function toast(kind, text, sub) {
    const d = document.createElement('div'); d.className = kind; d.innerHTML = text + (sub ? '<small>' + sub + '</small>' : '');
    $('toast').appendChild(d); setTimeout(() => d.remove(), 2300);
  }
  function flash() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  function consumeFx() {
    while (S.fx.length) {
      const e = S.fx.shift();
      if (e.type === 'margin') { toast('', 'MARGIN CALL', e.name); flash(); beep(180, 0.35, 'sawtooth'); }
      else if (e.type === 'cascade') { toast('', '連鎖スクイズ ×' + e.n); flash(); beep(120, 0.5, 'sawtooth'); }
      else if (e.type === 'kill') { toast('k', e.name + (e.how === 'bust' ? ' 破綻' : ' 撤退'), '「' + e.last + '」'); beep(520, 0.25, 'triangle'); }
      else if (e.type === 'alert') { toast('a', e.text); beep(660, 0.12, 'square'); if ($('apause').checked && speed > 0) setSpeed(0); }
    }
  }

  /* ---- 結果画面 ---- */
  function showEnd() {
    const e = S.ended; if (!e || shownEnd) return; shownEnd = true;
    const why = { allDead: '全ファンドを撃破', survive: '期限まで守り切った', reserve: '外貨準備が尽きた', fwd: '見えない先物の売り約束に、実質の準備が尽きた', eco: '景気が危険域に居続け、解任された', cred: '信認が尽き、解任された', timeout: '制限日数内に撃破できなかった', collapse: '通貨が崩壊ラインを割り込んだ' }[e.why] || e.why;
    const ep = stage.epilogue || {};
    let histLine = '';
    if (stage.win.histDay !== undefined) {
      if (e.win) histLine = '<p><b>史実との比較</b>　史実の転機の日（' + stage.win.histDay + '日目）を越えて、守り切った。</p>';
      else histLine = '<p><b>史実との比較</b>　' + (e.day < stage.win.histDay ? '史実の転機（' + stage.win.histDay + '日目）より前に崩れた。' : '史実の転機（' + stage.win.histDay + '日目）の後に崩れた。') + '</p>';
    }
    const pool = all.filter(s => s.mode === stage.mode && (!stage.group || s.group === stage.group)); const next = pool[pool.indexOf(stage) + 1] || null;
    if (e.win) Save.record(stage.id, e.rank, e.score);
    if (S.stats.banUsed) Save.addRep(-1); else if (e.win) Save.addRep(1);
    const srcCls = { '調査': 's', '記憶': 'm', '設計値': 'd' };
    const facts = (stage.facts || []).map(f => '<div class="fact"><i class="' + srcCls[f.src] + '">' + f.src + '</i>' + f.t + '</div>').join('');
    $('box').innerHTML = '<h2>' + (e.win ? '勝利' : '敗北') + '</h2>' + (e.win ? '<div class="rk">' + e.rank + '　<span style="font-size:18px">' + e.score + '点</span></div>' : '') +
      '<p>' + why + '（' + e.day + '日目）</p><p>' + (e.win ? ep.win : ep.lose) + '</p>' +
      '<p class="fact">最大連鎖 ' + e.cascade + ' 社／残った準備 ' + Math.round(e.reservesLeft * 100) + '%／景気の最低 ' + Math.round(e.ecoMin) + '／介入 ' + S.stats.intervs + ' 回' + (S.stats.banUsed ? '／空売り規制を使用（次の面の信認が下がる）' : '') + '</p>' +
      histLine + (ep.hist ? '<p class="fact">' + ep.hist + '</p>' : '') +
      (facts ? '<p style="margin-top:10px"><b>史実メモ</b></p>' + facts : '') +
      '<div class="btns"><a href="play.html?stage=' + stage.id + '">もう一度</a>' + (e.win && next ? '<a class="p" href="play.html?stage=' + next.id + '">次の面へ</a>' : '') + '<a href="index.html">面の選択</a></div>';
    $('ov').classList.add('on');
  }

  /* ---- 速度・ループ ---- */
  function setSpeed(s) {
    speed = s; document.querySelectorAll('#spd button').forEach(b => b.classList.toggle('on', +b.dataset.s === s));
  }
  document.querySelectorAll('#spd button').forEach(b => b.onclick = () => setSpeed(+b.dataset.s));
  document.addEventListener('keydown', (ev) => { if (ev.code === 'Space') { if ($('ov').classList.contains('on')) return; ev.preventDefault(); setSpeed(speed ? 0 : 1); } });

  const TICK_MS = 500;          // 1x：0.5秒で1ティック（1日 = 3秒）
  function render() {
    $('date').textContent = dateStr();
    $('rate').innerHTML = fmtRate(stage, S.price) + '<small>' + stage.disp.label + '</small>';
    $('cap').textContent = '上＝自国通貨が強い';
    const sess = $('sess').querySelectorAll('i'); const si = SESSION[S.tick] === '東京' ? 0 : SESSION[S.tick] === 'ロンドン' ? 1 : 2;
    sess.forEach((x, i) => x.classList.toggle('on', i === si));
    updateBars(); updateFunds(); updateNews(); updateCards(); drawChart(); consumeFx();
    if (S.ended) showEnd();
  }
  function loop(now) {
    const dt = Math.min(250, now - last); last = now;
    if (speed > 0 && !S.ended) {
      acc += dt * speed;
      let n = 0;
      while (acc >= TICK_MS && n < 24 && !S.ended) { acc -= TICK_MS; G.step(); n++; if (S.fx.length && S.fx.some(f => f.type === 'alert') && $('apause').checked) break; }
      if (n) render();
    }
    requestAnimationFrame(loop);
  }
  fit(); render(); setSpeed(0);
  // 導入メッセージ
  $('box').innerHTML = '<h2>' + stage.name + '</h2><p>' + stage.intro + '</p>' +
    '<p class="fact">' + (stage.win.type === 'allDead' ? '勝利：全ファンドの証拠金を尽きさせる（制限 ' + stage.days + ' 日）' : '勝利：' + stage.days + ' 日目まで通貨を守り切る') + '</p>' +
    '<p class="fact">敗北：外貨準備が尽きる／景気が危険域に30日／信認が尽きる' + (stage.peg ? '／ペッグが崩れる（下限では、準備を消費して自動で買い支える）' : '') + (stage.collapse ? '／通貨が崩壊ラインを割り込む' : '') + '</p>' +
    '<p class="fact">ファンドの売り持ちは見えない。推定の帯（青）と、推定の損切り線（黄の点線）を頼りに、損切り線を超える強さで一気に押し上げると、連鎖スクイズになる。</p>' +
    '<div class="btns"><button class="p" id="go">始める</button></div>';
  $('ov').classList.add('on');
  $('go').onclick = () => { $('ov').classList.remove('on'); setSpeed(1); last = performance.now(); };
  // 検査用：?demo=ティック数 で、bot が進めた状態から始める（?bot=passive|smart）
  if (q.get('demo')) {
    const nT = +q.get('demo'); const bot = BOTS[q.get('bot') || 'smart']();
    for (let i = 0; i < nT && !S.ended; i++) { bot(G); G.step(); }
    $('ov').classList.remove('on'); setSpeed(0); shownEnd = false; render();
    if (q.get('end') && !S.ended) { S.reserves = 0; G.step(); render(); }
  }
  requestAnimationFrame(loop);
  window.__G = G; window.__setSpeed = setSpeed; window.__render = render;
})();
