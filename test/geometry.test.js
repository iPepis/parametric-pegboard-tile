const G = require('../src/geom.js'), earcut = require('earcut'), assert = require('assert');
const base = { thick: 5, slotW: 5, slotH: 15, margin: 10, cornerR: 4, clr: 0.2 };
const screw = { d: 4, D: 8, head: 'csk' };
const k = q => q.map(v => v.toFixed(4)).join(',');
function watertight(tris) {
  const m = new Map();
  for (const t of tris) for (let i = 0; i < 3; i++) { const e = k(t[i]) + '|' + k(t[(i + 1) % 3]); m.set(e, (m.get(e) || 0) + 1); }
  for (const [e, n] of m) { const [a, b] = e.split('|'); assert.strictEqual(n, 1, 'dup edge ' + e); assert.strictEqual(m.get(b + '|' + a), 1, 'open edge ' + e); }
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function ringGap(A, B) { let m = 1e9; for (const p of A) for (let i = 0; i < B.length; i++) m = Math.min(m, segDist(p, B[i], B[(i + 1) % B.length])); for (const p of B) for (let i = 0; i < A.length; i++) m = Math.min(m, segDist(p, A[i], A[(i + 1) % A.length])); return m; }
let minGap = 1e9, n = 0, labels = 0;
const cases = [[600, 400, 220, 220], [560, 560, 256, 256], [1000, 700, 180, 180], [300, 900, 250, 210], [120, 80, 220, 220], [800, 300, 350, 350], [433, 271, 200, 150]];
for (const [W, H, bedW, bedD] of cases) {
  const p = { ...base, W, H, bedW, bedD }, L = G.layout(p);
  assert(!L.error, L.error);
  const scr = G.autoScrews(L);
  for (const t of L.tiles) {
    const fits = (t.box[0] <= bedW - 4 && t.box[1] <= bedD - 4) || (t.box[0] <= bedD - 4 && t.box[1] <= bedW - 4);
    assert(fits, `tile ${t.name} ${t.box} doesn't fit ${bedW}x${bedD}`);
    const s = L.cands.filter(q => scr.has(q.k) && q.x > t.xa && q.x < t.xb && q.y > t.ya && q.y < t.yb).map(q => [q.x, q.y]);
    if (t.box[0] > 70 && t.box[1] > 70) assert.strictEqual(s.length, 4, 'tile '+t.name+' has '+s.length+' screws');
    const sp = G.labelSpot(L, t, s), m = G.tileMesh(earcut, p, t, s, screw, 15, sp && { text: t.name, x: sp.x, y: sp.y }); watertight(m); labels += !!sp; assert(Math.min(...m.flat().map(q => q[2])) === 0 && Math.abs(Math.max(...m.flat().map(q => q[2])) - (s.length ? 20 : sp ? 5.6 : 5)) < 1e-6, 'z range');
    // hole rings vs outline clearance (slots as bounding stadium approximated by center box)
    for (const [x, y] of t.holes) {
      const sl = [[x - 2.5, y - 7.5], [x + 2.5, y - 7.5], [x + 2.5, y + 7.5], [x - 2.5, y + 7.5]];
      minGap = Math.min(minGap, ringGap(sl, t.outline));
    }
    for (const [x, y] of s) { const c = [...Array(16)].map((_, i) => [x + 4.2 * Math.cos(i / 16 * 6.283), y + 4.2 * Math.sin(i / 16 * 6.283)]); minGap = Math.min(minGap, ringGap(c, t.outline)); for (const [hx, hy] of t.holes) minGap = Math.min(minGap, ringGap(c, [[hx - 2.5, hy - 7.5], [hx + 2.5, hy - 7.5], [hx + 2.5, hy + 7.5], [hx - 2.5, hy + 7.5]])); }
    n++;
  }
  console.log(`${W}x${H} on ${bedW}x${bedD}: ${L.nc}x${L.nr} tiles, screws ${scr.size}, rot ${L.rot}, boxes ${L.tiles.map(t => t.box.map(Math.round).join('x')).join(' ')}`);
}

console.log('tiles checked', n, 'labelled', labels, 'min clearance mm', minGap.toFixed(2), 'OK');
