// SKÅDIS-compatible pegboard geometry: layout, tiling, dovetails, mesh, STL.
// Holes sit on a 20 mm grid where (i+j) is even → 40 mm apart in a row, rows staggered.
const G = (() => {
  const P = 20, VT = { a: 4, b: 6, d: 7 }, HT = { a: 3.5, b: 5.5, d: 6 };

  function split1D(L, seams, maxLen, tab, minSeg) {
    const pos = [0, ...seams, L], n = pos.length - 1, dp = [[0, 0, -1]];
    for (let j = 1; j <= n; j++) {
      let best = null;
      for (let i = 0; i < j; i++) {
        if (!dp[i]) continue;
        const len = pos[j] - pos[i], box = len + (j < n ? tab : 0);
        if (box > maxLen || len < minSeg) continue;
        const c = [dp[i][0] + 1, Math.max(dp[i][1], box), i];
        if (!best || c[0] < best[0] || (c[0] === best[0] && c[1] < best[1])) best = c;
      }
      dp[j] = best;
    }
    if (!dp[n]) return null;
    const cuts = [];
    for (let j = n; j > 0; j = dp[j][2]) cuts.unshift(pos[j]);
    return { cuts: [0, ...cuts], maxBox: dp[n][1] };
  }

  function pick(c, s0, s1, every) {
    if (!c.length) return [];
    const n = Math.max(1, Math.round((s1 - s0) / every)), out = [];
    for (let k = 0; k < n; k++) {
      const t = s0 + (s1 - s0) * (k + 0.5) / n;
      let best = null;
      for (const v of c) if (!out.includes(v) && (best === null || Math.abs(v - t) < Math.abs(best - t))) best = v;
      if (best !== null && out.every(o => Math.abs(o - best) >= 15)) out.push(best);
    }
    return out.sort((a, b) => a - b);
  }

  // p: {W,H,bedW,bedD,thick,slotW,slotH,margin,cornerR,clr}
  function layout(p) {
    const N = Math.floor((p.W - 2 * p.margin - p.slotW) / P) + 1;
    const M = Math.floor((p.H - 2 * p.margin - p.slotH) / P) + 1;
    if (N < 2 || M < 2) return { error: 'Board is too small for the hole pattern. Make it at least about 60 × 60 mm.' };
    const x0 = (p.W - P * (N - 1)) / 2, y0 = (p.H - P * (M - 1)) / 2;
    const sx = [...Array(N - 1)].map((_, i) => x0 + P * i + P / 2);
    const sy = [...Array(M - 1)].map((_, j) => y0 + P * j + P / 2);
    const safe = 0; // user enters the printable area, so use all of it
    let best = null;
    for (const [bw, bd, rot] of [[p.bedW, p.bedD, false], [p.bedD, p.bedW, true]]) {
      const X = split1D(p.W, sx, bw - safe, VT.d, 30), Y = split1D(p.H, sy, bd - safe, HT.d, 30);
      if (!X || !Y) continue;
      const n = (X.cuts.length - 1) * (Y.cuts.length - 1);
      if (!best || n < best.n || (n === best.n && Math.max(X.maxBox, Y.maxBox) < best.m)) best = { X: X.cuts, Y: Y.cuts, n, m: Math.max(X.maxBox, Y.maxBox), rot };
    }
    if (!best) return { error: 'The print bed is too small to fit even one 40 mm strip with its joints.' };
    const { X, Y } = best, nc = X.length - 1, nr = Y.length - 1;
    const col = x => Math.round((x - x0 - P / 2) / P), row = y => Math.round((y - y0 - P / 2) / P);
    const vT = [], hT = [];
    for (let c = 0; c < nc - 1; c++) {
      const i = col(X[c + 1]); vT[c] = [];
      for (let r = 0; r < nr; r++) {
        const cand = [];
        for (let j = 0; j < M; j++) { const y = y0 + P * j; if ((i + 1 + j) % 2 && y - Y[r] >= 14 && Y[r + 1] - y >= 14) cand.push(y); }
        vT[c][r] = pick(cand, Y[r], Y[r + 1], 70);
      }
    }
    for (let r = 0; r < nr - 1; r++) {
      const j = row(Y[r + 1]); hT[r] = [];
      for (let c = 0; c < nc; c++) {
        const cand = [];
        for (let i = 0; i < N - 1; i++) {
          const up = (i + j + 1) % 2 === 0 ? i : i + 1; // column whose slot sits just above the seam
          const x = x0 + P * i + P / 2 + (up === i ? 2 : -2);
          if (x - X[c] >= 12 && X[c + 1] - x >= 12) cand.push(x);
        }
        hT[r][c] = pick(cand, X[c], X[c + 1], 70);
      }
    }
    const holes = [], cands = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const x = x0 + P * i, y = y0 + P * j;
      if ((i + j) % 2 === 0) { holes.push([x, y]); continue; }
      const nearSeam = X.slice(1, -1).some(s => Math.abs(s - x) < 15) || Y.slice(1, -1).some(s => Math.abs(s - y) < 15);
      if (!nearSeam && x >= 15 && y >= 15 && p.W - x >= 15 && p.H - y >= 15) cands.push({ k: i + ',' + j, x, y });
    }
    const tiles = [];
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const t = { r, c, xa: X[c], xb: X[c + 1], ya: Y[r], yb: Y[r + 1], name: String.fromCharCode(65 + nr - 1 - r) + (c + 1) };
      t.outline = outline(p, t, nr, nc, vT, hT);
      t.holes = holes.filter(([x, y]) => x > t.xa && x < t.xb && y > t.ya && y < t.yb);
      const xs = t.outline.map(q => q[0]), ys = t.outline.map(q => q[1]);
      t.box = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
      tiles.push(t);
    }
    return { N, M, x0, y0, X, Y, nr, nc, tiles, cands, rot: best.rot };
  }

  function arc(cx, cy, R, a0, out) {
    if (R <= 0) { out.push([cx, cy]); return; }
    for (let k = 0; k <= 6; k++) { const a = (a0 + 90 * k / 6) * Math.PI / 180; out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
  }

  function outline(p, t, nr, nc, vT, hT) {
    const { xa, xb, ya, yb, r, c } = t, R = p.cornerR, e = p.clr, o = [];
    const S = (T) => ({ a: T.a + e, b: T.b + e, d: T.d + e });
    const corner = (outer, x, y, sx, sy, a0) => outer && R > 0 ? arc(x + sx * R, y + sy * R, R, a0, o) : o.push([x, y]);
    corner(r === 0 && c === 0, xa, ya, 1, 1, 180);
    if (r > 0) { const s = S(HT); for (const x of hT[r - 1][c]) o.push([x - s.a, ya], [x - s.b, ya + s.d], [x + s.b, ya + s.d], [x + s.a, ya]); }
    corner(r === 0 && c === nc - 1, xb, ya, -1, 1, 270);
    if (c < nc - 1) for (const y of vT[c][r]) o.push([xb, y - VT.a], [xb + VT.d, y - VT.b], [xb + VT.d, y + VT.b], [xb, y + VT.a]);
    corner(r === nr - 1 && c === nc - 1, xb, yb, -1, -1, 0);
    if (r < nr - 1) for (const x of [...hT[r][c]].reverse()) o.push([x + HT.a, yb], [x + HT.b, yb + HT.d], [x - HT.b, yb + HT.d], [x - HT.a, yb]);
    corner(r === nr - 1 && c === 0, xa, yb, 1, -1, 90);
    if (c > 0) { const s = S(VT); for (const y of [...vT[c - 1][r]].reverse()) o.push([xa, y + s.a], [xa + s.d, y + s.b], [xa + s.d, y - s.b], [xa, y - s.a]); }
    return o;
  }

  const area = r => r.reduce((s, q, i) => { const n = r[(i + 1) % r.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0) / 2;
  const circle = (cx, cy, rr, n) => [...Array(n)].map((_, k) => [cx + rr * Math.cos(-2 * Math.PI * k / n), cy + rr * Math.sin(-2 * Math.PI * k / n)]); // CW

  function slot(cx, cy, w, h) {
    const rr = w / 2, hh = (h - w) / 2, o = [];
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; o.push([cx + rr * Math.cos(a), cy + hh + rr * Math.sin(a)]); }
    for (let k = 0; k <= 8; k++) { const a = Math.PI + Math.PI * k / 8; o.push([cx + rr * Math.cos(a), cy - hh + rr * Math.sin(a)]); }
    return o.reverse(); // CW
  }

  // holes: [{bot, top, z1}] — rings CW; z1 < t means bottom ring up to z1 then a cone to top ring.
  function extrude(earcut, outer, holes, t, tris) {
    if (area(outer) < 0) outer = [...outer].reverse();
    const face = (rings, z, up) => {
      const flat = [], idx = [];
      for (const ring of rings) { idx.push(flat.length / 2); for (const q of ring) flat.push(q[0], q[1]); }
      const f = earcut(flat, idx.slice(1));
      for (let k = 0; k < f.length; k += 3) {
        const v = [f[k], f[k + 1], f[k + 2]].map(i => [flat[2 * i], flat[2 * i + 1], z]);
        const ccw = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[2][0] - v[0][0]) * (v[1][1] - v[0][1]) > 0;
        tris.push(ccw === up ? v : [v[0], v[2], v[1]]);
      }
    };
    face([outer, ...holes.map(h => h.top)], t, true);
    face([outer, ...holes.map(h => h.boss ? h.boss.ring : h.bot)], 0, false);
    const wall = (A, za, B, zb) => {
      for (let k = 0; k < A.length; k++) {
        const n = (k + 1) % A.length, p0 = [...A[k], za], q0 = [...A[n], za], q1 = [...B[n], zb], p1 = [...B[k], zb];
        tris.push([p0, q0, q1], [p0, q1, p1]);
      }
    };
    wall(outer, 0, outer, t);
    for (const h of holes) {
      const z0 = h.boss ? -h.boss.L : 0;
      if (h.z1 >= t) wall(h.bot, z0, h.bot, t);
      else { wall(h.bot, z0, h.bot, h.z1); wall(h.bot, h.z1, h.top, t); }
      if (h.boss) { const o = [...h.boss.ring].reverse(); wall(o, z0, o, 0); face([h.boss.ring, h.bot], z0, false); } // standoff tube under the board
    }
    return tris;
  }

  // screw: {d, D, head:'csk'|'pan'}; screws: [[x,y]]; gap: standoff length printed on the back.
  // Output is turned front-face-down (180° about X) so standoffs point up on the bed.
  function tileMesh(earcut, p, t, screws, screw, gap) {
    const holes = t.holes.map(([x, y]) => { const s = slot(x, y, p.slotW, p.slotH); return { bot: s, top: s, z1: p.thick }; });
    const r = (screw.d + 0.4) / 2;
    let R = screw.head === 'csk' ? (screw.D + 0.4) / 2 : r;
    const z1 = Math.max(1, p.thick - (R - r)); R = r + (p.thick - z1); // 90° countersink, keep ≥1 mm of floor
    const Ro = standoffR(screw.d);
    for (const [x, y] of screws) holes.push({ bot: circle(x, y, r, 32), top: circle(x, y, R, 32), z1: R > r ? z1 : p.thick, boss: gap > 0 ? { ring: circle(x, y, Ro, 32), L: gap } : null });
    const ymax = Math.max(...t.outline.map(q => q[1]));
    return extrude(earcut, t.outline, holes, p.thick, []).map(v => v.map(q => [q[0] - t.xa, ymax - q[1], p.thick - q[2]]));
  }

  const standoffR = d => Math.max(5, (d + 7) / 2);

  function stl(tris, name) {
    const buf = new ArrayBuffer(84 + 50 * tris.length), dv = new DataView(buf);
    const hdr = ('SKADIS-compatible ' + name).slice(0, 79);
    for (let i = 0; i < hdr.length; i++) dv.setUint8(i, hdr.charCodeAt(i) & 127);
    dv.setUint32(80, tris.length, true);
    let o = 84;
    for (const [a, b, c] of tris) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
      for (const q of [n, a, b, c]) for (const x of q) { dv.setFloat32(o, x, true); o += 4; }
      o += 2;
    }
    return buf;
  }

  // Auto screws: per tile, the widest rectangle of 4 solid spots (one near each corner).
  // Candidates are grid points with (i+j) odd, so all 4 corners share column parity and row parity.
  function autoScrews(L) {
    const set = new Set();
    for (const t of L.tiles) {
      const own = L.cands.filter(q => q.x > t.xa && q.x < t.xb && q.y > t.ya && q.y < t.yb);
      const has = new Set(own.map(q => q.k)), ij = own.map(q => q.k.split(',').map(Number));
      const cols = [...new Set(ij.map(v => v[0]))], rows = [...new Set(ij.map(v => v[1]))];
      let best = null;
      for (const i1 of cols) for (const i2 of cols) if (i2 > i1 && (i2 - i1) % 2 === 0)
        for (const j1 of rows) for (const j2 of rows) if (j2 > j1 && (j2 - j1) % 2 === 0) {
          const ks = [[i1, j1], [i2, j1], [i1, j2], [i2, j2]].map(v => v.join());
          if (ks.every(k => has.has(k)) && (!best || (i2 - i1) * (j2 - j1) > best.a)) best = { a: (i2 - i1) * (j2 - j1), ks };
        }
      // shortcut: tiles too small for a 4-hole rectangle get one central screw
      if (best) best.ks.forEach(k => set.add(k));
      else if (own.length) set.add(own.reduce((b, q) => Math.hypot(q.x - (t.xa + t.xb) / 2, q.y - (t.ya + t.yb) / 2) < Math.hypot(b.x - (t.xa + t.xb) / 2, b.y - (t.ya + t.yb) / 2) ? q : b).k);
    }
    return set;
  }

  return { layout, tileMesh, standoffR, stl, autoScrews, VT, HT };
})();
if (typeof module !== 'undefined') module.exports = G;
