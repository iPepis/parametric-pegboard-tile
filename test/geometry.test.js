const G = require('../src/geom.js'), earcut = require('earcut'), assert = require('assert');
const base = { thick: 5, slotW: 5, slotH: 15, margin: 10, cornerR: 4, clr: 0.2 };
const rectDist = (x, y, r) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.y0 - y, 0, y - r.y1));
const screw = { d: 4, D: 8, head: 'csk' };
const k = q => q.map(v => v.toFixed(4)).join(',');
function watertight(tris) {
  const m = new Map();
  for (const t of tris) for (let i = 0; i < 3; i++) { const e = k(t[i]) + '|' + k(t[(i + 1) % 3]); m.set(e, (m.get(e) || 0) + 1); }
  for (const [e, n] of m) { const [a, b] = e.split('|'); assert.strictEqual(n, 1, 'dup edge ' + e); assert.strictEqual(m.get(b + '|' + a), 1, 'open edge ' + e); }
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function ringGap(A, B) { let m = 1e9; for (const p of A) for (let i = 0; i < B.length; i++) m = Math.min(m, segDist(p, B[i], B[(i + 1) % B.length])); for (const p of B) for (let i = 0; i < A.length; i++) m = Math.min(m, segDist(p, A[i], A[(i + 1) % A.length])); return m; }
// a body outline must not cross itself (the carved slot/recess merge could in theory)
const simple = o => { const e = o.map((q, i) => [q, o[(i + 1) % o.length]]), ccw = (a, b, c) => (c[1] - a[1]) * (b[0] - a[0]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < e.length; i++) for (let j = i + 2; j < e.length; j++) { if (i === 0 && j === e.length - 1) continue; const [a, b] = e[i], [c, d] = e[j]; if (ccw(a, c, d) * ccw(b, c, d) < -1e-9 && ccw(a, b, c) * ccw(a, b, d) < -1e-9) return false; } return true; };
let minGap = 1e9, n = 0, labels = 0, slotsUnderPads = 0, carved = 0;
const cases = [[600, 400, 220, 220], [560, 560, 256, 256], [1000, 700, 180, 180], [300, 900, 250, 210], [120, 80, 220, 220], [800, 300, 350, 350], [433, 271, 200, 150], [60, 60, 100, 100]];
for (const [W, H, bedW, bedD] of cases) {
  const p = { ...base, W, H, bedW, bedD }, L = G.layout(p);
  assert(!L.error, L.error);
  assert.strictEqual(L.seams, (L.nc - 1) * L.nr + (L.nr - 1) * L.nc);
  const scr = G.autoScrews(L);
  for (const t of L.tiles) {
    const fits = (t.box[0] <= bedW - 4 && t.box[1] <= bedD - 4) || (t.box[0] <= bedD - 4 && t.box[1] <= bedW - 4) || (t.box[0] <= bedW && t.box[1] <= bedD) || (t.box[0] <= bedD && t.box[1] <= bedW);
    assert(fits, `tile ${t.name} ${t.box} doesn't fit ${bedW}x${bedD}`);
    assert(Math.min(t.box[0], t.box[1]) >= 50 || L.tiles.length === 1, 'tile too small for its connectors');
    // each connector sits exactly in the middle of its side
    const [l, r, tp, bt] = t.sites;
    assert(l.x === t.xa && r.x === t.xb && l.y === (t.ya + t.yb) / 2 && r.y === l.y && tp.y === t.ya && bt.y === t.yb && tp.x === (t.xa + t.xb) / 2 && bt.x === tp.x, 'site not centred');
    // neighbours meet at the same point
    const right = L.tiles.find(u => u.r === t.r && u.c === t.c + 1), below = L.tiles.find(u => u.c === t.c && u.r === t.r + 1);
    if (right) assert.deepStrictEqual([t.sites[1].x, t.sites[1].y], [right.sites[0].x, right.sites[0].y]);
    if (below) assert.deepStrictEqual([t.sites[3].x, t.sites[3].y], [below.sites[2].x, below.sites[2].y]);
    // every slot of the grid is kept, even under a pad; screw spots stay clear of the pads
    for (const [x, y] of t.holes) for (const r of t.pads) if (x + 2.5 > r.x0 && x - 2.5 < r.x1 && y + 7.5 > r.y0 && y - 7.5 < r.y1) slotsUnderPads++;
    const s = L.cands.filter(q => scr.has(q.k) && q.x > t.xa && q.x < t.xb && q.y > t.ya && q.y < t.yb).map(q => [q.x, q.y]);
    for (const [x, y] of s) { for (const r of t.pads) assert(rectDist(x, y, r) >= 3.7 - 1e-9, 'screw bore hits a pad'); for (const r of t.pockets) assert(rectDist(x, y, r) >= 6.5 - 1e-9, 'spacer tube fills a recess'); }
    if (t.box[0] > 100 && t.box[1] > 100) assert.strictEqual(s.length, 4, 'tile '+t.name+' has '+s.length+' screws');
    assert(!t.bad, 'slot/recess merge failed');
    assert(simple(t.outline), 'body outline crosses itself on tile ' + t.name);
    const sp = G.labelSpot(L, t, s), m = G.tileMesh(earcut, p, t, s, screw, 15, sp && { text: t.name, x: sp.x, y: sp.y }); watertight(m); labels += !!sp;
    const zs = m.flat().map(q => q[2]), zmin = zs.reduce((a, b) => Math.min(a, b)), zmax = zs.reduce((a, b) => Math.max(a, b));
    assert(zmin === 0 && Math.abs(zmax - (s.length ? 20 : 5 + G.PAD.h)) < 1e-6, 'z range ' + zmin + ' ' + zmax);
    t.holes.forEach(([x, y], k) => {
      if (t.carved.has(k)) { carved++; return; } // merged into a recess on purpose
      minGap = Math.min(minGap, ringGap(G.slot(x, y, 5, 15), t.outline));
    });
    for (const [x, y] of s) { const c = [...Array(16)].map((_, i) => [x + 4.2 * Math.cos(i / 16 * 6.283), y + 4.2 * Math.sin(i / 16 * 6.283)]); minGap = Math.min(minGap, ringGap(c, t.outline)); for (const [hx, hy] of t.holes) minGap = Math.min(minGap, ringGap(c, [[hx - 2.5, hy - 7.5], [hx + 2.5, hy - 7.5], [hx + 2.5, hy + 7.5], [hx - 2.5, hy + 7.5]])); }
    n++;
  }
  console.log(`${W}x${H} on ${bedW}x${bedD}: ${L.nc}x${L.nr} tiles, ${L.seams} keys, ${L.tiles.reduce((a, t) => a + t.holes.length, 0)} slots, screws ${scr.size}, rot ${L.rot}`);
}
// the key is a closed solid of the expected thickness
const zr = tris => { const z = tris.flat().map(q => q[2]); return [z.reduce((a, b) => Math.min(a, b)), z.reduce((a, b) => Math.max(a, b))]; };
const key = G.keyMesh(earcut, { ...base });
watertight(key);
assert(Math.abs(zr(key)[1] - (G.PAD.h + base.thick - 1.6 - base.clr)) < 1e-9, 'key thickness');
console.log('key', zr(key)[1].toFixed(1), 'mm thick');
// slot count must equal the plain grid: nothing is left out for connectors
const Lc = G.layout({ ...base, W: 600, H: 400, bedW: 220, bedD: 220 });
let grid = 0; for (let i = 0; i < Lc.N; i++) for (let j = 0; j < Lc.M; j++) if ((i + j) % 2 === 0) grid++;
assert.strictEqual(Lc.tiles.reduce((a, t) => a + t.holes.length, 0), grid, 'a slot was dropped');
assert(slotsUnderPads > 0, 'expected some slots under pads');
assert(minGap > 1.15, 'clearance ' + minGap);

assert(carved > 0, 'expected slots merged into recesses');
console.log('slots merged into recesses', carved);
console.log('tiles checked', n, 'labelled', labels, 'slots under pads', slotsUnderPads, 'min clearance mm', minGap.toFixed(2), 'OK');

// ---- seams through slots (p.cutSlots): fewer tiles, each cut slot becomes a half-slot notch in both tiles
const polyArea = r => Math.abs(r.reduce((s, q, i) => { const n = r[(i + 1) % r.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0) / 2);
let thruCases = 0, sharedTotal = 0;
for (const [W, H, bedW, bedD] of [[440, 200, 220, 220], [660, 220, 220, 220], [400, 400, 200, 200], [440, 440, 220, 220], [501, 333, 250, 180], [1000, 700, 180, 180], [333, 777, 256, 256]]) {
  const p = { ...base, W, H, bedW, bedD, cutSlots: true }, L = G.layout(p), L0 = G.layout({ ...p, cutSlots: false });
  assert(!L.error, L.error);
  assert(L.tiles.length <= L0.tiles.length, 'cutSlots must never need more tiles');
  const cornerLoss = 4 * (1 - Math.PI / 4) * base.cornerR ** 2, sl = polyArea(G.slot(0, 0, 5, 15));
  const total = L.tiles.reduce((a, t) => a + polyArea(t.face), 0), expect = W * H - cornerLoss - L.shared * sl;
  assert(Math.abs(total - expect) < 2, `area ${total.toFixed(1)} vs ${expect.toFixed(1)}`); // every shared slot is removed exactly once across its tiles
  const scr = G.autoScrews(L);
  for (const t of L.tiles) {
    assert(!t.bad, 'bad merge ' + t.name); assert(simple(t.face) && simple(t.outline), 'outline crosses itself ' + t.name);
    assert((t.box[0] <= bedW && t.box[1] <= bedD) || (t.box[0] <= bedD && t.box[1] <= bedW), 'tile exceeds bed');
    const s = L.cands.filter(q => scr.has(q.k) && q.x > t.xa && q.x < t.xb && q.y > t.ya && q.y < t.yb).map(q => [q.x, q.y]);
    watertight(G.tileMesh(earcut, p, t, s, screw, 15, null));
  }
  thruCases++; sharedTotal += L.shared;
  console.log(`cutSlots ${W}x${H} on ${bedW}x${bedD}: ${L0.tiles.length} -> ${L.tiles.length} tiles, ${L.shared} slots shared across seams`);
}
assert(sharedTotal > 0);
// the checkbox is off by default: with it off no seam ever touches a slot
for (const [W, H] of [[440, 200], [600, 400], [1000, 700]]) assert.strictEqual(G.layout({ ...base, W, H, bedW: 220, bedD: 220 }).shared, 0);
// the exact case from the question: a board 2x the bed
assert.strictEqual(G.layout({ ...base, W: 440, H: 200, bedW: 220, bedD: 220 }).tiles.length, 3);
assert.strictEqual(G.layout({ ...base, W: 440, H: 200, bedW: 220, bedD: 220, cutSlots: true }).tiles.length, 2);
console.log('cutSlots cases', thruCases, 'OK');
