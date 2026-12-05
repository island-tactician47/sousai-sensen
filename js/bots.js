'use strict';
/* 自動対戦 bot（検査用）。UI を持たず、エンジンだけを動かす。 */
const BOTS = {
  passive: () => () => {},
  spam: () => (G) => { if (G.S.tick === 0) G.C.intervene(3, false); },
  smart: (opt) => {
    opt = opt || {};
    let cd = 0;
    return (G) => {
      const S = G.S; if (S.tick !== 0) return;
      const st = G.st;
      const act = S.funds.filter(f => f.state === 'active');
      if (!act.length) return;
      if (cd > 0) cd--;
      const capSum = act.reduce((a, f) => a + f.cap0, 0);
      const estSum = act.reduce((a, f) => a + f.est.c, 0);
      const frac = estSum / capSum;
      if (frac > 0.25 && S.analysis >= 3 && S.day > S.researchUntil) G.C.research();
      if (S.eco < 38 && S.meetingOpen && S.rate > st.neutral) G.C.rate(-1);
      // 狙う損切り線：推定ポジションが大きいファンドのうち、最も近いもの
      const tgt = act.filter(f => f.est.c > f.cap0 * 0.25).map(f => f.estStop.c).sort((x, y) => x - y)[0];
      for (const ex of (st.extras || [])) if (ex.fx && ex.fx.reserves && !(S.extraUsed && S.extraUsed[ex.id]) && S.reserves - (st.fwdBook || 0) < S.maxR * 0.3) G.C.extra(ex.id);
      const lv = S.reserves > S.maxR * 0.5 ? 3 : 2;
      const eff = G.C.interveneCost(lv) * IMPACT * (st.depthK || 1);
      const decay = Math.pow(0.82, S.intervDays.filter(d => S.day - d <= 5).length);
      const nInt = 2;
      const push = nInt * eff * decay * 0.85 + (S.meetingOpen ? st.rateStep * 0.75 * 1.5 : 0) + (S.coop >= 1 && st.cards.coop && S.coopCd === 0 ? st.unit * 5 * IMPACT * (st.depthK || 1) : 0);
      const can = tgt !== undefined && S.price + push >= tgt - 0.3;
      if (can && frac > (opt.thr || 0.35) && cd === 0 && S.reserves - (st.fwdBook || 0) > G.C.interveneCost(lv) * 2.2 && S.reserves > (opt.minRes || 0) * S.maxR) {
        cd = 4;
        if (S.meetingOpen && S.eco > 40) G.C.rate(+1);
        G.C.verbal();
        for (const ex of (st.extras || [])) if (!(S.extraUsed && S.extraUsed[ex.id]) && frac > 0.45) G.C.extra(ex.id);
        for (let i = 0; i < nInt; i++) G.C.intervene(lv, false);
        if (S.coop >= 1 && st.cards.coop && S.coopCd === 0) G.C.coopCall();
      } else if (st.collapse && S.price < st.collapse.level + 4 && cd === 0 && S.reserves > G.C.interveneCost(2) * 2.2) {
        cd = 3; G.C.verbal(); G.C.intervene(lv, false); G.C.intervene(lv, false);
      } else if (st.peg && S.price < st.peg.floor + 0.8 && S.reserves > S.maxR * 0.6 && cd === 0) {
        G.C.verbal();
      } else if (S.pledge === null && frac > 0.6 && cd === 0) { G.C.verbal(); }
    };
  },
};
BOTS.saver = () => BOTS.smart({ minRes: 0.45, thr: 0.45 });
function runBot(stage, botName, seed, opt) {
  const G = createGame(stage, { seed });
  const bot = BOTS[botName](opt);
  let guard = 0;
  while (!G.S.ended && guard++ < 100000) { bot(G); G.step(); }
  return { win: !!(G.S.ended && G.S.ended.win), why: G.S.ended && G.S.ended.why, day: G.S.day, rs: G.S.reserves / G.S.maxR, eco: G.S.ecoMin, casc: G.S.stats.maxCascade, score: G.S.ended && G.S.ended.score };
}
