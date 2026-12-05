'use strict';
/* 進行データ（localStorage）。使えないときは、メモリだけで動く。 */
const SAVE_KEY = 'sousai_save_v1';
const Save = {
  mem: { clear: {}, rep: 0 },
  load() {
    try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (s && s.clear) this.mem = Object.assign({ clear: {}, rep: 0 }, s); } catch (e) { /* 使えない */ }
    return this.mem;
  },
  write() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.mem)); } catch (e) { /* 使えない */ } },
  record(id, rank, score) {
    const old = this.mem.clear[id];
    const order = { 'S': 4, 'A': 3, 'B': 2, 'C': 1 };
    if (!old || order[rank] > order[old.rank] || (rank === old.rank && score > old.score)) this.mem.clear[id] = { rank, score };
    this.write();
  },
  addRep(d) { this.mem.rep = Math.max(-5, Math.min(3, this.mem.rep + d)); this.write(); },
};
Save.load();
