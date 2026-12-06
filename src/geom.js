// SKÅDIS-compatible pegboard geometry: layout, tiling, connector sites, mesh, STL.
// Holes sit on a 20 mm grid where (i+j) is even → 40 mm apart in a row, rows staggered.
const G = (() => {
  const P = 20, MINSEG = 50;
  // Connectors sit on the back, centred on every side of every tile. Local coords: u runs in from the tile edge, v along it.
  const KEY = { d: 12, a: 4, b: 7 };                                        // bow-tie half: length, neck and head half-widths
  const PAD = { h: 3, u: 16, v: 10.5 };                                     // raised pad on the back around each connector
  const FLOOR = 1.6;                                                        // front skin left over a recess
  const W = (s, [u, v]) => [s.x + s.dx * u - s.dy * v, s.y + s.dy * u + s.dx * v];
  // Bow-tie recess per tile side, listed v-descending so it follows the tile outline direction.
  const pocket = p => { const e = p.clr; return [[0, KEY.a + e], [KEY.d + e, KEY.b + e], [KEY.d + e, -KEY.b - e], [0, -KEY.a - e]]; };
  const padPoly = p => [[0, -PAD.v], [PAD.u, -PAD.v], [PAD.u, PAD.v], [0, PAD.v], ...pocket(p)];

  // Polygon helpers. Where a slot meets a recess or a seam, the tile outline is rebuilt as "tile minus slot" so the hole opens into the edge.
  const segHit = (a, b, c, d) => {
    const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) return null;
    const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
    return t >= 0 && t < 1 && u >= 0 && u < 1 ? { t, u } : null;
  };
  const inPoly = (q, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if ((poly[i][1] > q[1]) !== (poly[j][1] > q[1]) && q[0] < (poly[j][0] - poly[i][0]) * (q[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0]) c = !c; return c; };
  const overlap = (A, B) => A.some((q, i) => B.some((r, k) => segHit(q, A[(i + 1) % A.length], r, B[(k + 1) % B.length]))) || inPoly(A[0], B) || inPoly(B[0], A);
  // R minus convex S, R a closed simple polygon. state: 'none' (apart), 'hole' (S lies inside R: stays a separate hole),
  // 'cut' (S crosses R's outline: poly is the new outline), 'bad' (unexpected crossings: caller leaves the slot closed).
  // Walk R outside S; where R runs into S, follow S's outline inside R until it meets R again.
  function subtract(R, S) {
    const hits = [], mid = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    for (let i = 0; i < R.length; i++) for (let k = 0; k < S.length; k++) {
      const a = R[i], b = R[(i + 1) % R.length], h = segHit(a, b, S[k], S[(k + 1) % S.length]);
      if (h) hits.push({ i, k, t: h.t, u: h.u, pt: [a[0] + h.t * (b[0] - a[0]), a[1] + h.t * (b[1] - a[1])] });
    }
    if (!hits.length) return { poly: R, state: inPoly(S[0], R) ? 'hole' : 'none' };
    if (hits.length % 2) return { poly: R, state: 'bad' };
    const A = [], B = [];
    R.forEach((q, i) => { A.push({ pt: q }); hits.filter(h => h.i === i).sort((x, y) => x.t - y.t).forEach(h => A.push({ pt: h.pt, h })); });
    S.forEach((q, k) => { B.push({ pt: q }); hits.filter(h => h.k === k).sort((x, y) => x.u - y.u).forEach(h => B.push({ pt: h.pt, h })); });
    const s0 = A.findIndex(n => !n.h && !inPoly(n.pt, S));
    if (s0 < 0) return { poly: R, state: 'bad' };
    const out = [], bad = { poly: R, state: 'bad' };
    let ia = s0, guard = 4 * (A.length + B.length);
    do {
      if (--guard < 0) return bad;
      const nd = A[ia]; out.push(nd.pt);
      if (nd.h && inPoly(mid(nd.pt, A[(ia + 1) % A.length].pt), S)) {
        let jb = B.findIndex(x => x.h === nd.h);
        const nxt = d => (jb + d + B.length) % B.length, d = inPoly(mid(B[jb].pt, B[nxt(1)].pt), R) ? 1 : -1;
        for (jb = nxt(d); !B[jb].h; jb = nxt(d)) { if (--guard < 0) return bad; out.push(B[jb].pt); }
        out.push(B[jb].pt);
        ia = A.findIndex(x => x.h === B[jb].h);
      }
      ia = (ia + 1) % A.length;
    } while (ia !== s0);
    return { poly: out.filter((q, i) => !i || Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]) > 1e-9), state: 'cut' };
  }

  function split1D(L, seams, maxLen, minSeg) {
    const pos = [0, ...seams, L], n = pos.length - 1, dp = [[0, 0, -1]];
    for (let j = 1; j <= n; j++) {
      let best = null;
      for (let i = 0; i < j; i++) {
        if (!dp[i]) continue;
        const len = pos[j] - pos[i], box = len;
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

  // p: {W,H,bedW,bedD,thick,slotW,slotH,margin,cornerR,clr}
  function layout(p) {
    const N = Math.floor((p.W - 2 * p.margin - p.slotW) / P) + 1;
    const M = Math.floor((p.H - 2 * p.margin - p.slotH) / P) + 1;
    if (N < 2 || M < 2) return { error: 'Board is too small for the hole pattern. Make it at least about 60 × 60 mm.' };
    const x0 = (p.W - P * (N - 1)) / 2, y0 = (p.H - P * (M - 1)) / 2;
    const sx = [...Array(N - 1)].map((_, i) => x0 + P * i + P / 2);
    const sy = [...Array(M - 1)].map((_, j) => y0 + P * j + P / 2);
    const safe = 0; // user enters the printable area, so use all of it
    const hw = p.slotW / 2, hh = p.slotH / 2, M12 = 1.2; // M12: least wall (or notch) a seam may leave next to a slot
    // With p.cutSlots a seam may also sit on a 1 mm grid wherever it either clears every slot by 1.2 mm or cuts one cleanly in two.
    // That is tried per axis and only kept when it saves a tile.
    const lattice = (len, ok, norm) => { const a = [...norm]; for (let v = MINSEG; v <= len - MINSEG; v++) if (ok(v)) a.push(v); return [...new Set(a)].sort((u, v) => u - v); };
    const okX = v => { const d = Math.abs((((v - x0 + 10) % 20) + 20) % 20 - 10); return d <= hw - M12 || d >= hw + M12; };
    const okY = v => { const r = (((v - y0) % 20) + 20) % 20; return r <= hh - M12 || (r >= hh + M12 && r <= 20 - hh - M12) || r >= 20 - hh + M12; };
    const lx = p.cutSlots ? lattice(p.W, okX, sx) : null, ly = p.cutSlots ? lattice(p.H, okY, sy) : null;
    const axis = (len, norm, lat, maxLen) => { let r = split1D(len, norm, maxLen, MINSEG); if (lat) { const r2 = split1D(len, lat, maxLen, MINSEG); if (r2 && (!r || r2.cuts.length < r.cuts.length)) r = r2; } return r; };
    let best = null;
    for (const [bw, bd, rot] of [[p.bedW, p.bedD, false], [p.bedD, p.bedW, true]]) {
      const X = axis(p.W, sx, lx, bw - safe), Y = axis(p.H, sy, ly, bd - safe);
      if (!X || !Y) continue;
      const n = (X.cuts.length - 1) * (Y.cuts.length - 1);
      if (!best || n < best.n || (n === best.n && Math.max(X.maxBox, Y.maxBox) < best.m)) best = { X: X.cuts, Y: Y.cuts, n, m: Math.max(X.maxBox, Y.maxBox), rot };
    }
    if (!best) return { error: 'The print bed is too small to fit a tile at least ' + MINSEG + ' mm across.' };
    const { X, Y } = best, nc = X.length - 1, nr = Y.length - 1;
    // Every tile gets a connector site in the exact middle of each of its four sides, edge tiles included.
    const tiles = [];
    for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) {
      const t = { r, c, xa: X[c], xb: X[c + 1], ya: Y[r], yb: Y[r + 1], name: String.fromCharCode(65 + nr - 1 - r) + (c + 1) };
      const xm = (t.xa + t.xb) / 2, ym = (t.ya + t.yb) / 2;
      t.sites = [{ x: t.xa, y: ym, dx: 1, dy: 0 }, { x: t.xb, y: ym, dx: -1, dy: 0 }, { x: xm, y: t.ya, dx: 0, dy: 1 }, { x: xm, y: t.yb, dx: 0, dy: -1 }];
      t.pads = t.sites.map(s => { const [x0, y0] = W(s, [0, -PAD.v]), [x1, y1] = W(s, [PAD.u, PAD.v]); return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1) }; });
      t.pockets = t.sites.map(s => { const q = pocket(p).map(v => W(s, v)), xs = q.map(v => v[0]), ys = q.map(v => v[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; });
      tiles.push(t);
    }
    // A spacer tube (up to 6.5 mm out from the screw) must not fill a recess, and the screw bore (up to 3.2 mm) must not hit a pad.
    // shortcut: these two distances assume the page's 2.5-6 mm screw range
    const rd = (x, y, r) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.y0 - y, 0, y - r.y1));
    const nearPad = (x, y) => tiles.some(t => t.pads.some(r => rd(x, y, r) < 3.7) || t.pockets.some(r => rd(x, y, r) < 6.5));
    const holes = [], cands = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
      const x = x0 + P * i, y = y0 + P * j;
      if ((i + j) % 2 === 0) { holes.push([x, y]); continue; }
      const nearSeam = X.slice(1, -1).some(s => Math.abs(s - x) < 15) || Y.slice(1, -1).some(s => Math.abs(s - y) < 15);
      if (!nearSeam && x >= 15 && y >= 15 && p.W - x >= 15 && p.H - y >= 15 && !nearPad(x, y)) cands.push({ k: i + ',' + j, x, y });
    }
    // Slots wholly inside a tile are holes. A slot a seam crosses is cut in two: each tile gets a half-slot notch in its edge,
    // and the halves make the whole slot again once the tiles meet. Near a recess the body's void is widened by 1.2 mm on every side.
    const ext = st => { const e = p.clr, a = KEY.a + e, b = KEY.b + e, L = KEY.d + e, a2 = a - (b - a) / L; return [[-1, a2], [L, b], [L, -b], [-1, -a2]].map(q => W(st, q)); };
    const ring = (x, y, m) => slot(x, y, p.slotW + m, p.slotH + m);
    const flag = t => { t.bad = (t.bad || 0) + 1; };
    for (const t of tiles) {
      const T0 = baseOutline(p, t, nr, nc);
      const inside = ([x, y]) => x - hw > t.xa && x + hw < t.xb && y - hh > t.ya && y + hh < t.yb;
      const mine = holes.filter(([x, y]) => x + hw > t.xa && x - hw < t.xb && y + hh > t.ya && y - hh < t.yb);
      t.holes = mine.filter(inside); t.cross = mine.filter(q => !inside(q));
      t.face = T0; // front skin: straight edges, plus a half-slot notch wherever a seam cuts a slot
      for (const [x, y] of t.cross) { const r = subtract(t.face, ring(x, y, 0)); if (r.state === 'cut') t.face = r.poly; else flag(t); }
      let body = T0; // body: also the bow-tie recesses
      for (const st of t.sites) { const r = subtract(body, ext(st)); if (r.state === 'cut') body = r.poly; else flag(t); }
      const pk = t.sites.map(st => pocket(p).map(q => W(st, q))), near = ([x, y]) => pk.some(q => overlap(ring(x, y, 2.4), q));
      t.carved = new Set(); // interior slots the body folds into a recess (they stay open in the front skin)
      t.holes.forEach((h, k) => { if (!near(h)) return; t.carved.add(k); const r = subtract(body, ring(h[0], h[1], 2.4)); if (r.state === 'cut') body = r.poly; else if (r.state === 'bad') flag(t); });
      for (const h of t.cross) { const r = subtract(body, ring(h[0], h[1], near(h) ? 2.4 : 0)); if (r.state === 'cut') body = r.poly; else if (r.state === 'bad') flag(t); }
      t.outline = body;
      const xs = t.face.map(q => q[0]), ys = t.face.map(q => q[1]);
      t.box = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    }
    const shared = holes.filter(([x, y]) => X.slice(1, -1).some(v => Math.abs(v - x) < hw) || Y.slice(1, -1).some(v => Math.abs(v - y) < hh)).length;
    return { N, M, x0, y0, X, Y, nr, nc, tiles, cands, slots: holes, shared, rot: best.rot, seams: (nc - 1) * nr + (nr - 1) * nc };
  }

  function arc(cx, cy, R, a0, out) {
    if (R <= 0) { out.push([cx, cy]); return; }
    for (let k = 0; k <= 6; k++) { const a = (a0 + 90 * k / 6) * Math.PI / 180; out.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
  }

  // Plain tile outline: a rectangle, rounded only at the corners of the board.
  function baseOutline(p, t, nr, nc) {
    const { xa, xb, ya, yb, r, c } = t, R = p.cornerR, o = [];
    const corner = (outer, x, y, sx, sy, a0) => outer && R > 0 ? arc(x + sx * R, y + sy * R, R, a0, o) : o.push([x, y]);
    corner(r === 0 && c === 0, xa, ya, 1, 1, 180);
    corner(r === 0 && c === nc - 1, xb, ya, -1, 1, 270);
    corner(r === nr - 1 && c === nc - 1, xb, yb, -1, -1, 0);
    corner(r === nr - 1 && c === 0, xa, yb, 1, -1, 90);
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
  // label: {text, x, y} in board coords, raised on the back so tiles are easy to match after printing.
  function tileMesh(earcut, p, t, screws, screw, gap, label) {
    const slots = t.holes.map(([x, y]) => slot(x, y, p.slotW, p.slotH));
    const r = (screw.d + 0.4) / 2;
    let R = screw.head === 'csk' ? (screw.D + 0.4) / 2 : r;
    const z1 = Math.max(1, p.thick - (R - r)); R = r + (p.thick - z1); // 90° countersink, keep ≥1 mm of floor
    const Ro = standoffR(screw.d);
    // The tile is two shells that overlap by 0.3 mm so slicers merge them (same trick as the label):
    // a body (z 0..zc+ov) whose outline has the bow-tie recesses cut in, and a 1.6 mm front skin (zc..thick) with the straight outline.
    // Back is z < 0, front is z = thick. Every hole goes through both, so slots under a recess stay open on the front.
    const zc = p.thick - FLOOR, ov = 0.3, tris = [];
    const radius = z => r + Math.max(0, z - z1) * (R > r ? 1 : 0); // screw hole radius at height z (45° cone above z1)
    const shell = (outline, za, zb, boss) => {
      const h = slots.filter((_, k) => !boss || !t.carved.has(k)).map(s => ({ bot: s, top: s, z1: zb - za }));
      for (const [x, y] of screws) {
        const rb = radius(za), rt = radius(zb), straight = rb === rt; // skin cone start is shifted 1 µm so its ring never coincides with the body's in the overlap
        h.push({ bot: circle(x, y, rb, 32), top: circle(x, y, rt, 32), z1: straight ? zb - za : Math.min(Math.max(z1 - za + (boss ? 0 : 1e-3), 1e-3), zb - za - 1e-3), boss: boss && gap > 0 ? { ring: circle(x, y, Ro, 32), L: gap } : null });
      }
      for (const v of extrude(earcut, outline, h, zb - za, [])) tris.push(v.map(q => [q[0], q[1], q[2] + za]));
    };
    shell(t.outline, 0, zc + ov, true);
    shell(t.face, zc, p.thick, false);
    const ymax = Math.max(...t.face.map(q => q[1]));
    // Connector pads on the back rise 0.2 into the plate and cover whatever lies under them from behind.
    for (const s of t.sites) for (const v of extrude(earcut, padPoly(p).map(q => W(s, q)), [], PAD.h + 0.2, [])) tris.push(v.map(q => [q[0], q[1], q[2] - PAD.h]));
    for (let i = 0; i < tris.length; i++) tris[i] = tris[i].map(q => [q[0] - t.xa, ymax - q[1], p.thick - q[2]]);
    if (label) labelMesh(earcut, label.text, label.x - t.xa, ymax - label.y, p.thick - 0.2, p.thick + 0.6, tris);
    return tris;
  }

  // 5×7 block font, rows top to bottom.
  const FONT = {
    0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111',
    3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
    9: '01110 10001 10001 01111 00001 00010 01100', A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
    C: '01110 10001 10000 10000 10000 10001 01110', D: '11100 10010 10001 10001 10001 10010 11100', E: '11111 10000 10000 11110 10000 10000 11111',
    F: '11111 10000 10000 11110 10000 10000 10000', G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
    I: '01110 00100 00100 00100 00100 00100 01110', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001',
    L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001',
    O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101',
    R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
    U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 10101 01010',
    X: '10001 10001 01010 00100 01010 10001 10001', Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111'
  };
  // Each run of pixels is its own small box; boxes overlap 0.03 mm so slicers merge them with the tile.
  function labelMesh(earcut, text, x, y, z0, z1, tris) {
    const gl = [...text].map(c => FONT[c]).filter(Boolean), cols = gl.length * 6 - 1, px = Math.min(12 / 7, 28 / cols), w = cols * px, h = 7 * px, e = 0.03;
    gl.forEach((f, k) => f.split(' ').forEach((row, r) => {
      for (const m of row.matchAll(/1+/g)) {
        const xa = x - w / 2 + (k * 6 + m.index) * px - e, xb = x - w / 2 + (k * 6 + m.index + m[0].length) * px + e;
        const yb = y + h / 2 - r * px + e, ya = yb - px - 2 * e;
        for (const v of extrude(earcut, [[xa, ya], [xb, ya], [xb, yb], [xa, yb]], [], z1 - z0, [])) tris.push(v.map(q => [q[0], q[1], q[2] + z0]));
      }
    }));
    return tris;
  }

  // A solid spot near the tile centre, clear of edges, joints and spacers (label box is about 30 × 21 mm).
  function labelSpot(L, t, screws) {
    const cx = (t.xa + t.xb) / 2, cy = (t.ya + t.yb) / 2;
    for (const m of [26, 23]) {
      const c = L.cands.filter(q => q.x - t.xa >= m && t.xb - q.x >= m && q.y - t.ya >= m && t.yb - q.y >= m && screws.every(([x, y]) => Math.abs(x - q.x) > 22 || Math.abs(y - q.y) > 18)
        && t.pads.every(r => q.x + 16 < r.x0 - 2 || q.x - 16 > r.x1 + 2 || q.y + 9 < r.y0 - 2 || q.y - 9 > r.y1 + 2))
        .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
      if (c) return c;
    }
    return null;
  }

  const standoffR = d => Math.max(5, (d + 7) / 2);

  // Bow-tie key, printed flat. Thickness = recess depth less the clearance, so it finishes just below the pad.
  function keyMesh(earcut, p) {
    const { d, a, b } = KEY;
    return extrude(earcut, [[-d, -b], [0, -a], [d, -b], [d, b], [0, a], [-d, b]], [], keyThick(p), []);
  }
  const keyThick = p => PAD.h + p.thick - FLOOR - p.clr;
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

  // 3MF core model: one named object per tile (shared vertices), each placed by a build item.
  function model3mf(parts, title) {
    const o = ['<?xml version="1.0" encoding="UTF-8"?>', '<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
      `<metadata name="Title">${title}</metadata>`, '<metadata name="Application">Pegboard Tiler</metadata>', '<resources>'], items = [];
    parts.forEach((p, n) => {
      const idx = new Map(), vs = [], ts = [];
      const id = q => {
        const k = q[0].toFixed(4) + ' ' + q[1].toFixed(4) + ' ' + q[2].toFixed(4);
        let i = idx.get(k);
        if (i === undefined) { i = vs.length; idx.set(k, i); const [x, y, z] = k.split(' '); vs.push(`<vertex x="${x}" y="${y}" z="${z}"/>`); }
        return i;
      };
      for (const [a, b, c] of p.tris) { const i = id(a), j = id(b), k = id(c); if (i !== j && j !== k && i !== k) ts.push(`<triangle v1="${i}" v2="${j}" v3="${k}"/>`); }
      o.push(`<object id="${n + 1}" type="model" name="${p.name}"><mesh><vertices>${vs.join('')}</vertices><triangles>${ts.join('')}</triangles></mesh></object>`);
      items.push(`<item objectid="${n + 1}" transform="1 0 0 0 1 0 0 0 1 ${p.x.toFixed(3)} ${p.y.toFixed(3)} 0"/>`);
    });
    o.push('</resources>', `<build>${items.join('')}</build>`, '</model>');
    return o.join('\n');
  }
  const PKG3MF = {
    types: '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    rels: '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'
  };

  return { layout, tileMesh, keyMesh, keyThick, slot, labelSpot, standoffR, stl, model3mf, PKG3MF, autoScrews, KEY, PAD, W, pocket };
})();
if (typeof module !== 'undefined') module.exports = G;
