// Quét màu: lấy mẫu 9 ô, đoán màu trong không gian Lab, tự tìm mặt khối trong ảnh.
var Scan = (() => {
  const lab = ([r, g, b]) => { const f = v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, R = f(r), G = f(g), B = f(b), h = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; const x = h((.4124 * R + .3576 * G + .1805 * B) / .95047), y = h(.2126 * R + .7152 * G + .0722 * B), z = h((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const REF = [[215, 215, 210], [175, 30, 40], [20, 145, 75], [225, 205, 30], [240, 105, 25], [15, 75, 175]].map(lab);
  const dist = (a, b) => .35 * (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  // Đoán nhanh một ô khi đang ngắm
  function guess(rgb) { const c = lab(rgb), ch = Math.hypot(c[1], c[2]); if (ch < 17) return 0; const h = (Math.atan2(c[2], c[1]) * 180 / Math.PI + 360) % 360; if (h > 215 && h < 325) return 5; if (h >= 118 && h <= 215) return 2; if (h >= 78 && h < 118) return 3; return h >= 43 && h < 78 ? 4 : 1; }
  // Màu trung vị của từng ô trong ảnh vuông w×w, lưới chiếm từ x0 tới x0+s
  function sample(img, w, x0, y0, s) {
    const out = [], c = s / 3;
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) {
      const ch = [[], [], []], st = Math.max(1, Math.floor(c * .4 / 12));
      for (let y = Math.round(y0 + (r + .3) * c); y < y0 + (r + .7) * c; y += st) for (let x = Math.round(x0 + (k + .3) * c); x < x0 + (k + .7) * c; x += st) { if (x < 0 || y < 0 || x >= w || y * w + x >= img.length / 4) continue; const i = (y * w + x) * 4; ch[0].push(img[i]); ch[1].push(img[i + 1]); ch[2].push(img[i + 2]); }
      out.push(ch.map(a => a.length ? a.sort((p, q) => p - q)[a.length >> 1] : 0));
    }
    return out;
  }
  // Bù ánh sáng: chia cho độ sáng chung của ô (theo mắt), giữ một phần độ sáng để tách đỏ với cam
  const feats = faces => faces.map(f => { const l = f.map(lab); return f.map((c, i) => { const k = 200 / Math.max(40, ...c), n = lab(c.map(v => Math.min(255, v * k))); return [n[0] * .8 + l[i][0] * .2, n[1], n[2]]; }); }).flat();
  // 6 mặt × 9 màu RGB, tâm của mặt f mang màu f -> 54 chỉ số màu, mỗi màu đúng 9 ô, kèm danh sách cặp ô dễ lẫn
  function classify(faces) {
    const px = feats(faces); let C = [0, 1, 2, 3, 4, 5].map(f => px[f * 9 + 4].slice()), as = Array(54).fill(-1);
    for (let it = 0; it < 6; it++) {
      const left = Array(6).fill(8), prs = []; as.fill(-1); for (let f = 0; f < 6; f++) as[f * 9 + 4] = f;
      for (let i = 0; i < 54; i++) if (i % 9 !== 4) for (let f = 0; f < 6; f++) prs.push([dist(px[i], C[f]), i, f]);
      prs.sort((a, b) => a[0] - b[0]); for (const [, i, f] of prs) if (as[i] < 0 && left[f]) { as[i] = f; left[f]--; }
      for (let ch = true; ch;) { ch = false; for (let i = 0; i < 54; i++) if (i % 9 !== 4) for (let j = 0; j < i; j++) if (j % 9 !== 4 && as[i] !== as[j]) { const a = as[i], b = as[j]; if (dist(px[i], C[b]) + dist(px[j], C[a]) + 1e-6 < dist(px[i], C[a]) + dist(px[j], C[b])) { as[i] = b; as[j] = a; ch = true; } } }
      C = C.map((_, f) => { const m = px.filter((_, i) => as[i] === f); return [0, 1, 2].map(k => { const a = m.map(v => v[k]).sort((p, q) => p - q); return a.slice(2, -2).reduce((x, y) => x + y, 0) / (a.length - 4); }); });
    }
    const sw = []; let cost = 0;
    for (let i = 0; i < 54; i++) { cost += dist(px[i], C[as[i]]); if (i % 9 !== 4) for (let j = 0; j < i; j++) if (j % 9 !== 4 && as[i] !== as[j]) { const a = as[i], b = as[j]; sw.push([dist(px[i], C[b]) + dist(px[j], C[a]) - dist(px[i], C[a]) - dist(px[j], C[b]), i, j]); } }
    return { s: Uint8Array.from(as), sw: sw.sort((a, b) => a[0] - b[0]), cost };
  }
  const PERM = (function p(a) { return a.length ? a.flatMap((x, i) => p(a.filter((_, j) => j !== i)).map(r => [x, ...r])) : [[]]; })([0, 1, 2, 3, 4, 5]);
  // Ghép tối ưu (Hungarian): mỗi hàng một cột, tổng nhỏ nhất
  function assign(M) {
    const n = M.length, u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), p = Array(n + 1).fill(0), way = Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) { p[0] = i; let j0 = 0; const mn = Array(n + 1).fill(Infinity), us = Array(n + 1).fill(false);
      do { us[j0] = true; const i0 = p[j0]; let d = Infinity, j1 = 0; for (let j = 1; j <= n; j++) if (!us[j]) { const c = M[i0 - 1][j - 1] - u[i0] - v[j]; if (c < mn[j]) { mn[j] = c; way[j] = j0; } if (mn[j] < d) { d = mn[j]; j1 = j; } } for (let j = 0; j <= n; j++) if (us[j]) { u[p[j]] += d; v[j] -= d; } else mn[j] -= d; j0 = j1; } while (p[j0]);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0); }
    const r = Array(n); for (let j = 1; j <= n; j++) r[p[j] - 1] = j - 1; return r;
  }
  const par = p => { let r = 0; for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) if (p[j] > p[i]) r ^= 1; return r; };
  // Đọc cả khối cùng lúc: K[ô][màu] là độ lệch màu; tìm cách đặt 8 góc và 12 cạnh THẬT vào chỗ sao cho tổng lệch nhỏ nhất và khối giải được.
  function decode(K, Core) {
    const part = (T, k) => { const n = T.length, O = [], M = T.map((f, i) => T.map((g, j) => { let b = Infinity; const o = []; for (let q = 0; q < k; q++) { let c = 0; for (let x = 0; x < k; x++) c += K[f[(x + q) % k]][g[x] / 9 | 0]; o.push(c); b = Math.min(b, c); } (O[i] = O[i] || [])[j] = o; return b; })); return { n, k, O, M, p: assign(M) }; };
    const C = part(Core.CF, 3), E = part(Core.EF, 2); let extra = 0;
    const ori = X => X.p.map((j, i) => X.O[i][j].indexOf(X.M[i][j])), sum = X => X.p.reduce((a, j, i) => a + X.M[i][j], 0);
    if (par(C.p) !== par(E.p)) { let b = [Infinity]; for (const X of [C, E]) for (let i = 0; i < X.n; i++) for (let j = 0; j < i; j++) { const d = X.M[i][X.p[j]] + X.M[j][X.p[i]] - X.M[i][X.p[i]] - X.M[j][X.p[j]]; if (d < b[0]) b = [d, X, i, j]; } const [, X, i, j] = b;[X.p[i], X.p[j]] = [X.p[j], X.p[i]]; }
    const co = ori(C), eo = ori(E); let cost = sum(C) + sum(E);
    // xoắn góc và lật cạnh phải có tổng hợp lệ: đổi hướng ở nơi tốn ít nhất
    const fix = (X, o, k) => { let t = o.reduce((a, b) => a + b, 0) % k; if (!t) return; let b = [Infinity]; const d = (i, q) => X.O[i][X.p[i]][q] - X.O[i][X.p[i]][o[i]]; for (let i = 0; i < X.n; i++) { const q = (o[i] - t + k) % k; if (d(i, q) < b[0]) b = [d(i, q), [[i, q]]]; if (k === 3) for (let j = 0; j < i; j++) { const a = (o[i] + t) % 3, c = (o[j] + t) % 3, e = d(i, a) + d(j, c); if (e < b[0]) b = [e, [[i, a], [j, c]]]; } } b[1].forEach(([i, q]) => o[i] = q); cost += b[0]; };
    fix(C, co, 3); fix(E, eo, 2);
    const s = new Uint8Array(54); for (let f = 0; f < 6; f++) s[f * 9 + 4] = f;
    for (const [X, T, o] of [[C, Core.CF, co], [E, Core.EF, eo]]) X.p.forEach((j, i) => { for (let x = 0; x < X.k; x++) s[T[i][(x + o[i]) % X.k]] = T[j][x] / 9 | 0; });
    return { s, cost };
  }
  // 6 mặt (thứ tự gợi ý URFDLB) -> khối hợp lệ. Thử các cách gán màu tâm và chiều cầm, lấy cách khớp nhất.
  const RS = []; for (let m = 0; m < 4096; m++) RS.push([0, 1, 2, 3, 4, 5].map(f => m >> 2 * f & 3));
  function solveFaces(faces, Core, hint = 0) {
    const cen = feats(faces).filter((_, i) => i % 9 === 4), CAP = 900, HARD = 260;
    const ord = PERM.map(p => [p.reduce((a, f, i) => a + dist(cen[i], REF[f]) + (f === i ? 0 : hint * 4), 0), p]).sort((a, b) => a[0] - b[0]).slice(0, hint ? 6 : 24);
    const all = [];
    for (const [c, p] of ord) {
      const o = []; p.forEach((f, i) => o[f] = faces[i]); const px = feats(o); let G = classify(o).s, best = null;
      for (let it = 0; it < 3; it++) { // cụm màu <-> cách ghép, làm mịn qua lại
        const mu = [0, 1, 2, 3, 4, 5].map(f => { const m = px.filter((_, i) => G[i] === f); return [0, 1, 2].map(k => { const a = m.map(v => v[k]).sort((x, y) => x - y).slice(2, -2); return a.reduce((x, y) => x + y, 0) / a.length; }); });
        const K0 = px.map(x => mu.map(m => Math.min(CAP, dist(x, m))));
        const turn = r => { const K = Array(54); for (let f = 0; f < 6; f++) for (let i = 0; i < 9; i++) K[f * 9 + i] = K0[f * 9 + Core.RF[r[f]][i]]; return K; };
        const low = r => { const at = (f) => K0[(f / 9 | 0) * 9 + Core.RF[r[f / 9 | 0]][f % 9]]; let t = 0; for (const T of [Core.CF, Core.EF]) for (const f of T) { const k = f.length, a = f.map(at); let b = Infinity; for (const g of T) for (let q = 0; q < k; q++) { let c = 0; for (let x = 0; x < k; x++) c += a[(x + q) % k][g[x] / 9 | 0]; if (c < b) b = c; } t += b; } return t; };
        const pr = r => r.reduce((a, q, f) => a + (q ? f % 3 ? 2 : 1 : 0), 0) * HARD, L = (best ? [best.r] : RS).map(r => [low(r) + pr(r), r]).sort((a, b) => a[0] - b[0]).slice(0, 40); let nb = null;
        for (const [l, r] of L) { if (nb && l >= nb.e) break; const d = decode(turn(r), Core), e = d.cost + pr(r); if (!nb || e < nb.e) nb = { e, r, s: d.s }; else if (e < (nb.e2 || Infinity)) nb.e2 = e; }
        best = nb; G = new Uint8Array(54); for (let f = 0; f < 6; f++) for (let i = 0; i < 9; i++) G[f * 9 + Core.RF[nb.r[f]][i]] = nb.s[f * 9 + i];
      }
      const d0 = classify(o).s; let diff = 0; for (let i = 0; i < 54; i++) if (d0[i] !== G[i]) diff++;
      all.push({ e: best.e + c * .25, s: best.s, raw: G, turned: [0, 1, 2, 3, 4, 5].filter(f => best.r[f]), fixed: diff, p, avg: best.e / 48 });
    }
    all.sort((a, b) => a.e - b.e); const w = all[0], n = all.find(x => x !== w && x.s.join() !== w.s.join()); w.margin = n ? n.e - w.e : 1e9; w.tie = 0; return w;
  }
  // Độ lệch của tâm mặt so với 6 màu chuẩn
  const center = c => { const x = feats([c])[4]; return REF.map(r => dist(x, r)); };
  // Hai lần chụp có phải cùng một mặt (kể cả khi khối bị nghiêng 90°)? Trả về độ lệch trung bình và độ lệch của tâm
  const TURN = [6, 3, 0, 7, 4, 1, 8, 5, 2];
  function compare(a, b) { const f = feats([a, b]), A = f.slice(0, 9); let B = f.slice(9), best = 1e9; for (let r = 0; r < 4; r++) { best = Math.min(best, A.reduce((s, c, i) => s + Math.min(60, Math.sqrt(dist(c, B[i]))), 0) / 9); B = TURN.map(i => B[i]); } return [best, Math.sqrt(dist(A[4], f[13]))]; }

  // ---- Tự tìm mặt khối ở bất kỳ đâu trong khung hình
  // 1) tách các mảng màu phẳng gần vuông  2) tìm lưới 3×3 khớp nhiều mảng nhất  3) nắn lưới theo độ nghiêng
  function blobs(px, w, h, T, out) {
    const n = w * h, seen = new Uint8Array(n), st = new Int32Array(n), lo = (w * h) * .0004, hi = (w * h) * .06;
    const near = (a, b) => { a *= 4; b *= 4; return Math.abs(px[a] - px[b]) + Math.abs(px[a + 1] - px[b + 1]) + Math.abs(px[a + 2] - px[b + 2]) < T; };
    const flat = new Uint8Array(n); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (near(i - 1, i + 1) && near(i - w, i + w)) flat[i] = 1; }
    for (let i0 = 0; i0 < n; i0++) {
      if (!flat[i0] || seen[i0]) continue; let sp = 0, c = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0; st[sp++] = i0; seen[i0] = 1;
      while (sp) { const i = st[--sp], x = i % w, y = i / w | 0; c++; sx += x; sy += y; xx += x * x; yy += y * y; xy += x * y; for (const j of [i - 1, i + 1, i - w, i + w]) if (flat[j] && !seen[j]) { seen[j] = 1; st[sp++] = j; } }
      if (c < lo || c > hi) continue; const mx = sx / c, my = sy / c, a = xx / c - mx * mx, b = yy / c - my * my, d = xy / c - mx * my, det = a * b - d * d; if (det <= 0) continue;
      const sq = c / (12 * Math.sqrt(det)), tr = (a + b) / 2, dl = Math.sqrt(Math.max(0, tr * tr - det)), el = (tr + dl) / Math.max(1e-6, tr - dl); // vuông đặc: sq≈1, tròn≈1.05
      if (sq < .8 || el > 3.4) continue; const s = Math.sqrt(c) + 2.5;
      if (!out.some(o => Math.hypot(o.x - mx, o.y - my) < s * .3 && Math.abs(o.s - s) < s * .35)) out.push({ x: mx, y: my, s });
    }
  }
  function find(px, w, h) {
    const B = []; for (const T of [22, 40, 75]) blobs(px, w, h, T, B); if (B.length < 5) return null;
    B.sort((a, b) => b.s - a.s); if (B.length > 140) B.length = 140; let best = null;
    const cell = (o, u, v, r, k) => [o[0] + u[0] * (k - 1) + v[0] * (r - 1), o[1] + u[1] * (k - 1) + v[1] * (r - 1)];
    const match = (o, u, v, s, tol) => { const P = Math.hypot(...u), m = []; let err = 0; for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const [x, y] = cell(o, u, v, r, k); let g = null, gd = tol * P; for (const b of B) { const d = Math.hypot(b.x - x, b.y - y); if (d < gd && b.s > s * .62 && b.s < s * 1.55) { gd = d; g = b; } } if (g) { m.push([r - 1, k - 1, g]); err += gd / P; } } return { m, err }; };
    const fit = m => { // bình phương tối thiểu: x = o + u·k + v·r
      const S = Array.from({ length: 3 }, () => [0, 0, 0, 0, 0]); for (const [r, k, b] of m) { const f = [1, k, r]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) S[i][j] += f[i] * f[j]; S[i][3] += f[i] * b.x; S[i][4] += f[i] * b.y; } }
      for (let i = 0; i < 3; i++) { if (Math.abs(S[i][i]) < 1e-6) return null; for (let j = 0; j < 3; j++) if (j !== i) { const q = S[j][i] / S[i][i]; for (let c = 0; c < 5; c++) S[j][c] -= q * S[i][c]; } } return S.map((r, i) => [r[3] / r[i], r[4] / r[i]]); };
    for (const a of B) for (const b of B) {
      if (a === b) continue; const u = [b.x - a.x, b.y - a.y], L = Math.hypot(...u), s = (a.s + b.s) / 2; if (u[0] <= 0 || Math.abs(u[1]) > u[0] * .75 || L < s * .95 || L > s * 1.6 || Math.abs(a.s - b.s) > s * .35) continue;
      for (const c of B) { // ô bên dưới a để có trục thứ hai
        const v = [c.x - a.x, c.y - a.y], M = Math.hypot(...v); if (v[1] <= 0 || M < L * .7 || M > L * 1.4 || Math.abs(u[0] * v[0] + u[1] * v[1]) > L * M * .35 || Math.abs(c.s - a.s) > s * .4) continue;
        for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) {
          let o = [a.x + u[0] * (1 - k) + v[0] * (1 - r), a.y + u[1] * (1 - k) + v[1] * (1 - r)]; let q = match(o, u, v, s, .3); if (q.m.length < 6 || (best && q.m.length < best.n - 1)) continue;
          const f = fit(q.m); if (!f) continue; q = match(f[0], f[1], f[2], s, .22); const sc = q.m.length - q.err * .6 + 8 * Math.hypot(...f[1]) / w;
          if (q.m.length >= 6 && (!best || sc > best.sc)) best = { sc, n: q.m.length, o: f[0], u: f[1], v: f[2] };
        }
      }
    }
    if (!best) return null; const E = [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]].map(([k, r]) => [best.o[0] + best.u[0] * k + best.v[0] * r, best.o[1] + best.u[1] * k + best.v[1] * r]);
    if (E.some(([x, y]) => x < -w * .04 || y < -h * .04 || x > w * 1.04 || y > h * 1.04)) return null; best.box = E; return best;
  }
  // Màu trung vị của 9 ô theo lưới đã tìm
  function read(px, w, h, g) {
    const out = []; for (let r = -1; r < 2; r++) for (let k = -1; k < 2; k++) { const ch = [[], [], []]; for (let a = -.24; a <= .25; a += .06) for (let b = -.24; b <= .25; b += .06) { const x = Math.round(g.o[0] + g.u[0] * (k + a) + g.v[0] * (r + b)), y = Math.round(g.o[1] + g.u[1] * (k + a) + g.v[1] * (r + b)); if (x < 0 || y < 0 || x >= w || y >= h) continue; const i = (y * w + x) * 4; for (let c = 0; c < 3; c++) ch[c].push(px[i + c]); } out.push(ch.map(a => a.length ? a.sort((p, q) => p - q)[a.length >> 1] : 0)); }
    return out;
  }
  // Tìm lưới 3×3: cạnh mạnh nằm trên 8 đường kẻ, lòng ô phẳng. Trả về [x, y, cỡ] theo tỉ lệ điểm ảnh
  function detect(img, w, h) {
    const I = new Float64Array((w + 1) * (h + 1)); let g;
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { g = 0; if (x && y) { const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) g += Math.abs(img[i + k] - img[i + k - 4]) + Math.abs(img[i + k] - img[i + k - w * 4]); } row += Math.min(g, 160); I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } }
    const S = (x0, y0, x1, y1) => { x0 = Math.max(0, x0 | 0); y0 = Math.max(0, y0 | 0); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); return x1 > x0 && y1 > y0 ? (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0)) : 0; };
    let best = [-1e9]; const m = Math.min(w, h);
    const score = (x, y, s) => { const c = s / 3, t = c * .09; let e = [], n = 0; for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { e.push(S(x + k * c - t, y + (j + .15) * c, x + k * c + t, y + (j + .85) * c), S(x + (j + .15) * c, y + k * c - t, x + (j + .85) * c, y + k * c + t)); } for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) n += S(x + (k + .13) * c, y + (r + .13) * c, x + (k + .87) * c, y + (r + .87) * c); e = e.reduce((p, q) => p + Math.min(q, 60), 0) / 24; return e - 1.3 * n / 9 + 6 * s / m; };
    for (let s = m * .3; s <= m; s *= 1.06) { const st = s * .04; for (let y = 0; y + s <= h + 1; y += st) for (let x = 0; x + s <= w + 1; x += st) { const v = score(x, y, s); if (v > best[0]) best = [v, x, y, s]; } }
    for (let d = best[3] * .03; d > .3; d /= 2) for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [-.5, -.5, 1], [.5, .5, -1]]) { const p = [best[1] + a * d, best[2] + b * d, best[3] + c * d], v = score(...p); if (v > best[0]) best = [v, ...p]; }
    return best;
  }
  return { decode, sample, classify, solveFaces, compare, center, find, read, guess, detect, lab };
})();
if (typeof module !== 'undefined') module.exports = Scan;
