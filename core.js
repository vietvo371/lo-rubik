// Lõi khối Rubik: mô hình 54 ô, phân tích nước đi, kiểm tra hợp lệ, bộ giải Cơ bản (từng lớp) và CFOP.
// Thứ tự ô: U R F D L B, mỗi mặt đọc trái sang phải, trên xuống dưới. Màu: 0 trắng, 1 đỏ, 2 xanh lá, 3 vàng, 4 cam, 5 xanh dương.
(function (root) {
  const FACES = 'URFDLB', COLOR = ['trắng', 'đỏ', 'xanh lá', 'vàng', 'cam', 'xanh dương'];
  const POS = [];
  for (let f = 0; f < 6; f++) for (let r = -1; r < 2; r++) for (let c = -1; c < 2; c++)
    POS.push([{ p: [c, 1, r], n: [0, 1, 0] }, { p: [1, -r, -c], n: [1, 0, 0] }, { p: [c, -r, 1], n: [0, 0, 1] },
      { p: [c, -1, -r], n: [0, -1, 0] }, { p: [-1, -r, c], n: [-1, 0, 0] }, { p: [-c, -r, -1], n: [0, 0, -1] }][f]);
  // quay q lần 90° ngược chiều kim đồng hồ quanh trục dương
  function rot(v, axis, q) {
    let [x, y, z] = v;
    for (q = ((q % 4) + 4) % 4; q--;) [x, y, z] = axis === 0 ? [x, -z, y] : axis === 1 ? [z, y, -x] : [-y, x, z];
    return [x, y, z];
  }
  const DEF = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1], M: [0, 0, 1], E: [1, 0, 1], S: [2, 0, -1], x: [0, 9, -1], y: [1, 9, -1], z: [2, 9, -1] };
  // -> {axis, lo, hi, q}: lớp lo..hi (0..N-1 theo trục dương) quay q phần tư vòng
  function parse(t, N = 3) {
    const m = /^(\d?)([URFDLBMESxyzurfdlb])(w?)(['’]?)(2?)(['’]?)$/.exec(t);
    if (!m) return null;
    let [, num, ch, w] = m, wide = !!w;
    if (/[urfdlb]/.test(ch)) { ch = ch.toUpperCase(); wide = true; }
    const [axis, side, dir] = DEF[ch];
    let lo, hi;
    if (side === 9) { lo = 0; hi = N - 1; }
    else if (side === 0) { if (N < 3) return null; lo = 1; hi = N - 2; }
    else {
      const d = +num || (wide ? 2 : 1), a = !wide && num ? d - 1 : 0, b = d - 1;
      if (b >= N) return null;
      [lo, hi] = side > 0 ? [N - 1 - b, N - 1 - a] : [a, b];
    }
    const q = m[5] ? 2 * dir : (m[4] || m[6]) ? -dir : dir;
    return { axis, lo, hi, q, t };
  }
  const split = s => String(s).replace(/[()\[\],]/g, ' ').replace(/[’`]/g, "'").trim().split(/\s+/).filter(Boolean);
  const inv1 = t => t.endsWith('2') ? t : t.endsWith("'") ? t.slice(0, -1) : t + "'";
  const invert = a => (Array.isArray(a) ? a : split(a)).slice().reverse().map(inv1);
  const key = o => o.p.join() + '|' + o.n.join(), IDX = new Map(POS.map((o, i) => [key(o), i])), CACHE = {};
  function perm(t) { // dst[i]: ô i đi tới đâu
    if (CACHE[t]) return CACHE[t];
    const m = parse(t);
    if (!m) throw Error('Nước đi không hợp lệ: ' + t);
    return CACHE[t] = Uint8Array.from(POS.map((o, i) => {
      const l = o.p[m.axis] + 1;
      return l < m.lo || l > m.hi ? i : IDX.get(key({ p: rot(o.p, m.axis, m.q), n: rot(o.n, m.axis, m.q) }));
    }));
  }
  const solved = () => Uint8Array.from({ length: 54 }, (_, i) => i / 9 | 0);
  function apply(s, alg) {
    for (const t of Array.isArray(alg) ? alg : split(alg)) { const d = perm(t), n = new Uint8Array(54); for (let i = 0; i < 54; i++) n[d[i]] = s[i]; s = n; }
    return s;
  }
  const isSolved = s => { for (let i = 0; i < 54; i++) if (s[i] !== s[(i / 9 | 0) * 9 + 4]) return false; return true; };
  const toStr = s => Array.from(s, c => FACES[c]).join(''), fromStr = t => Uint8Array.from(t, c => FACES.indexOf(c));
  // Gộp các nước liền nhau cùng mặt
  function tidy(a) {
    const o = [], n = t => t.endsWith('2') ? 2 : t.endsWith("'") ? 3 : 1;
    for (const t of a) {
      const b = t.replace(/['2]/g, ''), l = o[o.length - 1];
      if (l && l.replace(/['2]/g, '') === b) { o.pop(); const k = (n(l) + n(t)) % 4; if (k) o.push(b + ['', '', '2', "'"][k]); }
      else o.push(t);
    }
    return o;
  }
  const count = a => a.filter(t => !/^[xyz]/.test(t)).length;

  // ---- Kiểm tra hợp lệ
  const fl = s => s.split(' ').map(t => FACES.indexOf(t[0]) * 9 + +t[1] - 1);
  const CF = ['U9 R1 F3', 'U7 F1 L3', 'U1 L1 B3', 'U3 B1 R3', 'D3 F9 R7', 'D1 L9 F7', 'D7 B9 L7', 'D9 R9 B7'].map(fl);
  const EF = ['U6 R2', 'U8 F2', 'U4 L2', 'U2 B2', 'D6 R8', 'D2 F8', 'D4 L8', 'D8 B8', 'F6 R4', 'F4 L6', 'B6 L4', 'B4 R6'].map(fl);
  const col = i => i / 9 | 0;
  const CK = new Map(), EK = new Map();
  CF.forEach((f, i) => { for (let o = 0; o < 3; o++) CK.set(col(f[o]) * 36 + col(f[(o + 1) % 3]) * 6 + col(f[(o + 2) % 3]), [i, (3 - o) % 3]); });
  EF.forEach((f, i) => { EK.set(col(f[0]) * 6 + col(f[1]), [i, 0]); EK.set(col(f[1]) * 6 + col(f[0]), [i, 1]); });
  const parity = p => { let r = 0; for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) if (p[j] > p[i]) r ^= 1; return r; };
  // Trả về null nếu giải được, nếu không trả {code, msg, bad:[ô nghi ngờ]}
  function check(s) {
    const n = [0, 0, 0, 0, 0, 0], cp = [], ep = []; let tw = 0, fp = 0;
    for (const c of s) n[c]++;
    const w = n.map((k, i) => k === 9 ? 0 : `${COLOR[i]} ${k}/9`).filter(Boolean);
    if (w.length) return { code: 'count', bad: [], msg: `Mỗi màu phải có đúng 9 ô. Đang lệch: ${w.join(', ')}.` };
    const bad = [];
    for (const f of CF) { const k = CK.get(s[f[0]] * 36 + s[f[1]] * 6 + s[f[2]]); if (!k || cp.includes(k[0])) bad.push(...f); else { cp.push(k[0]); tw += k[1]; } }
    for (const f of EF) { const k = EK.get(s[f[0]] * 6 + s[f[1]]); if (!k || ep.includes(k[0])) bad.push(...f); else { ep.push(k[0]); fp += k[1]; } }
    if (bad.length) return { code: 'piece', bad, msg: `Có ${bad.length} ô thuộc những mảnh không tồn tại hoặc bị trùng (đang được khoanh). Sửa lại màu ở đó.` };
    if (tw % 3) return { code: 'twist', bad: [], msg: 'Có một góc bị xoắn. Nếu màu đã nhập đúng thì khối từng bị vặn góc: tháo góc đó ra lắp lại.' };
    if (fp % 2) return { code: 'flip', bad: [], msg: 'Có một cạnh bị lật. Nếu màu đã nhập đúng thì khối từng bị lắp sai: tháo cạnh đó ra lật lại.' };
    if (parity(cp) !== parity(ep)) return { code: 'parity', bad: [], msg: 'Có hai mảnh bị đổi chỗ. Kiểm tra lại màu; nếu đúng cả thì khối từng bị tháo và lắp sai.' };
    return null;
  }
  // Người quét hay cầm lệch một mặt: thử xoay từng mặt để tìm khối hợp lệ
  const RF = [[0, 1, 2, 3, 4, 5, 6, 7, 8]]; for (let k = 1; k < 4; k++) RF.push([6, 3, 0, 7, 4, 1, 8, 5, 2].map(i => RF[k - 1][i]));
  const TW = []; for (let m = 1; m < 4096; m++) { const r = [0, 1, 2, 3, 4, 5].map(f => m >> 2 * f & 3); TW.push([r.reduce((a, q, f) => a + (q ? f % 3 ? 2 : 1 : 0), 0), r]); } TW.sort((a, b) => a[0] - b[0]);
  function repair(s) {
    if (!check(s)) return { s, turned: [], k: 0 };
    let best = null, tie = 0;
    for (const [k, r] of TW) { // ưu tiên ít mặt lệch; mặt trên và dưới hay bị cầm lệch hơn bốn mặt bên
      if (best && k > best.k) break;
      const t = new Uint8Array(54);
      for (let f = 0; f < 6; f++) for (let i = 0; i < 9; i++) t[f * 9 + i] = s[f * 9 + RF[r[f]][i]];
      if (check(t)) continue;
      if (best) { tie++; continue; }
      best = { k, s: t, turned: [0, 1, 2, 3, 4, 5].filter(f => r[f]) };
    }
    if (best) best.tie = tie;
    return best;
  }

  // ---- Tiện ích cho bộ giải (khối đang được cầm với tâm bất kỳ)
  const cen = (s, f) => s[FACES.indexOf(f) * 9 + 4];
  const E = {}, C = {};
  EF.forEach(f => { E[FACES[col(f[0])] + FACES[col(f[1])]] = f; E[FACES[col(f[1])] + FACES[col(f[0])]] = [f[1], f[0]]; });
  CF.forEach(f => { for (const [a, b, c] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) C[[a, b, c].map(i => FACES[col(f[i])]).join('')] = [f[a], f[b], f[c]]; });
  const at = (s, piece) => { const f = piece.length === 2 ? E[piece] : C[piece]; return f.every((i, k) => s[i] === cen(s, piece[k])); };
  const find = (s, cs) => { for (const o of [E, C]) for (const n in o) if (n.length === cs.length && o[n].every((i, k) => s[i] === cs[k])) return n; };
  const U4 = [[], ['U'], ['U2'], ["U'"]], Y4 = [[], ['y'], ['y2'], ["y'"]];
  const TURNS = []; for (const f of FACES) for (const k of ['', '2', "'"]) TURNS.push(f + k);

  // Bảng khoảng cách tới đích cho một nhóm cạnh trắng (đáy)
  const XT = {};
  function crossTable(ids) {
    const k = ids.join(''); if (XT[k]) return XT[k];
    const goal = ids.map(f => E['D' + f][0]), n = ids.length, T = new Int8Array(54 ** n).fill(-1);
    const enc = a => a.reduce((x, y) => x * 54 + y, 0), P = TURNS.map(perm);
    let cur = [enc(goal)]; T[cur[0]] = 0;
    for (let d = 1; cur.length; d++) {
      const nx = [];
      for (const c of cur) for (const p of P) {
        let r = 0, m = 1, x = c; for (let i = 0; i < n; i++) { r += p[x % 54] * m; m *= 54; x = x / 54 | 0; }
        if (T[r] < 0) { T[r] = d; nx.push(r); }
      }
      cur = nx;
    }
    return XT[k] = T;
  }
  function crossPath(s, ids) {
    const T = crossTable(ids), w = cen(s, 'D');
    let a = ids.map(f => E[find(s, [w, cen(s, f)])][0]); const enc = a => a.reduce((x, y) => x * 54 + y, 0), out = [];
    while (T[enc(a)] > 0) { const d = T[enc(a)]; for (const t of TURNS) { const b = a.map(i => perm(t)[i]); if (T[enc(b)] === d - 1) { a = b; out.push(t); break; } } }
    return out;
  }

  function Run(s) {
    const steps = []; let stage = '';
    return {
      steps, get s() { return s; },
      stage(t) { stage = t; },
      go(title, why, alg, name, t) { const a = tidy(Array.isArray(alg) ? alg : split(alg)); s = apply(s, a); if (a.length) steps.push({ stage, title, why, alg: a, name: name || '', t }); }
    };
  }
  const nm = c => COLOR[c];
  const flDone = s => ['DF', 'DR', 'DB', 'DL', 'FR', 'FL', 'BR', 'BL'].every(p => at(s, p)) && ['DFR', 'DFL', 'DBR', 'DBL'].every(p => at(s, p));
  const topAll = s => { for (let i = 0; i < 9; i++) if (s[i] !== s[4]) return false; return true; };
  const topEdges = s => [1, 3, 5, 7].every(i => s[i] === s[4]);
  const START = ['z2', 'Lật khối để mặt trắng xuống dưới', 'Mặt xanh lá vẫn quay về phía bạn, mặt vàng giờ ở trên. Từ đây luôn giữ trắng ở dưới.'];

  function solveBasic(s0) {
    const R = Run(s0); if (isSolved(s0)) return [];
    R.stage('Chuẩn bị'); R.go(START[1], START[2], 'z2');
    R.stage('Dấu cộng trắng');
    const done = [];
    while (done.length < 4) {
      let best = null;
      for (const f of 'FRBL') if (!done.includes(f)) { const p = crossPath(R.s, [...done, f]); if (!best || p.length < best.p.length) best = { f, p }; }
      done.push(best.f); const c = nm(cen(R.s, best.f));
      R.go(`Cạnh trắng–${c}`, `Đưa cạnh trắng–${c} xuống đáy, cạnh màu ${c} trùng với tâm ${c}.${done.length > 1 ? ' Những cạnh đã xong vẫn trở về chỗ cũ.' : ''}`, best.p, '', [[cen(R.s, 'D'), cen(R.s, best.f)]]);
    }
    R.stage('Bốn góc trắng');
    const DC = ['DFR', 'DRB', 'DBL', 'DLF'];
    for (let g = 0; g < 20 && !DC.every(p => at(R.s, p)); g++) {
      let best = null;
      for (let y = 0; y < 4; y++) {
        const sy = apply(R.s, Y4[y]); if (at(sy, 'DFR')) continue;
        for (let u = 0; u < 4; u++) {
          const su = apply(sy, U4[u]);
          for (const [a, w] of [["R U R'", 'Ô trắng của góc quay sang phải: dùng công thức chèn bên phải.'], ["F' U' F", 'Ô trắng của góc quay về phía bạn: dùng công thức chèn phía trước.'], ["R U2 R' U' R U R'", 'Ô trắng của góc hướng lên trời: lật nó sang bên trước rồi chèn.']]) {
            const c = split(a).length + (u ? 1 : 0) + (y ? .5 : 0); if (best && best.c <= c) continue;
            const e = apply(su, a); if (at(e, 'DFR') && DC.slice(1).every(p => !at(sy, p) || at(e, p))) best = { c, y, u, a, w, sy };
          }
        }
      }
      if (best) {
        const n = `${nm(cen(best.sy, 'F'))}–${nm(cen(best.sy, 'R'))}`;
        R.go(`Góc trắng–${n}`, `${best.u ? 'Xoay tầng trên cho góc nằm ngay trên chỗ của nó (góc trước bên phải). ' : ''}${best.w}`, [...Y4[best.y], ...U4[best.u], ...split(best.a)], best.a, [[cen(best.sy, 'D'), cen(best.sy, 'F'), cen(best.sy, 'R')]]);
      } else {
        const y = [0, 1, 2, 3].find(y => { const t = apply(R.s, Y4[y]); return !at(t, 'DFR') && C.DFR.some(i => t[i] === cen(t, 'D')); });
        R.go('Đẩy góc bị kẹt lên tầng trên', 'Góc trắng này đang nằm dưới đáy nhưng sai chỗ hoặc sai hướng. Đưa nó lên trên rồi chèn lại.', [...Y4[y], 'R', 'U', "R'"], "R U R'", [C.DFR.map(i => apply(R.s, Y4[y])[i])]);
      }
    }
    R.stage('Tầng giữa');
    const RI = "U R U' R' U' F' U F", LI = "U' L' U L U F U' F'", ME = ['FR', 'FL', 'BR', 'BL'];
    for (let g = 0; g < 20 && !ME.every(p => at(R.s, p)); g++) {
      let best = null;
      for (let y = 0; y < 4; y++) for (let u = 0; u < 4; u++) {
        const t = apply(R.s, [...Y4[y], ...U4[u]]), [a, b] = E.UF;
        if (t[b] !== cen(t, 'F')) continue;
        const r = t[a] === cen(t, 'R'), l = t[a] === cen(t, 'L'), c = (y ? 1 : 0) + (u ? 1 : 0);
        if ((r || l) && (!best || c < best.c)) best = { c, y, u, r, n: `${nm(t[b])}–${nm(t[a])}`, k: [t[a], t[b]] };
      }
      if (best) R.go(`Cạnh ${best.n}`, `Xếp cạnh thẳng với tâm phía trước, tạo thành vệt chữ T. Màu ở trên của nó thuộc mặt ${best.r ? 'phải' : 'trái'}, nên chèn sang ${best.r ? 'phải' : 'trái'}.`, [...Y4[best.y], ...U4[best.u], ...split(best.r ? RI : LI)], best.r ? RI : LI, [best.k]);
      else {
        const y = [0, 1, 2, 3].find(y => { const t = apply(R.s, Y4[y]); return !at(t, 'FR') && E.FR.every(i => t[i] !== cen(t, 'U')); });
        R.go('Đẩy cạnh bị kẹt lên tầng trên', 'Cạnh ở vị trí trước bên phải đang sai. Làm công thức chèn phải một lần để đẩy nó lên.', [...Y4[y], ...split(RI)], RI, [E.FR.map(i => apply(R.s, Y4[y])[i])]);
      }
    }
    R.stage('Dấu cộng vàng');
    for (let g = 0; g < 4 && !topEdges(R.s); g++) {
      let hit = null;
      for (const [a, w] of [["F R U R' U' F'", 'Mặt trên có một vạch vàng. Đặt vạch nằm ngang rồi làm công thức.'], ["F U R U' R' F'", 'Mặt trên có hình chữ L vàng. Đặt chữ L ở góc sau bên trái rồi làm công thức.']])
        for (let u = 0; u < 4 && !hit; u++) if (topEdges(apply(R.s, [...U4[u], ...split(a)]))) hit = { a, w, u };
      if (hit) R.go('Tạo dấu cộng vàng', hit.w, [...U4[hit.u], ...split(hit.a)], hit.a);
      else R.go('Từ một chấm vàng', 'Mặt trên chỉ có tâm là vàng. Làm công thức một lần để có chữ L hoặc vạch ngang.', "F R U R' U' F'", "F R U R' U' F'");
    }
    R.stage('Khớp cạnh vàng');
    const eOK = s => ['UF', 'UR', 'UB', 'UL'].every(p => at(s, p)), auf = (s, ok) => U4.find(u => ok(apply(s, u)));
    const SU = "R U R' U R U2 R'";
    for (let g = 0; g < 4 && !auf(R.s, eOK); g++) {
      const y = [0, 1, 2, 3].find(y => auf(apply(R.s, [...Y4[y], ...split(SU)]), eOK));
      if (y !== undefined) R.go('Đổi chỗ các cạnh vàng', 'Hai cạnh kề nhau đã đúng thứ tự. Cầm khối như hình rồi làm công thức Sune.', [...Y4[y], ...split(SU)], SU);
      else R.go('Hai cạnh đối diện đúng', 'Chưa có hai cạnh kề nào đúng thứ tự. Làm công thức một lần để tạo ra.', SU, SU);
    }
    R.go('Xoay tầng trên cho khớp', 'Xoay tới khi bốn cạnh vàng trùng màu với tâm các mặt bên.', auf(R.s, eOK));
    R.stage('Đặt góc vàng đúng chỗ');
    const UC = ['UFR', 'URB', 'UBL', 'ULF'], pOK = s => UC.every(p => C[p].map(i => s[i]).sort().join() === [...p].map(f => cen(s, f)).sort().join());
    const NI = "U R U' L' U R' U' L";
    for (let g = 0; g < 4 && !pOK(R.s); g++) {
      let hit = null;
      for (let k = 1; k < 3 && !hit; k++) for (let y = 0; y < 4 && !hit; y++) { const a = [...Y4[y], ...Array(k).fill(split(NI)).flat()]; if (pOK(apply(R.s, a))) hit = { a, k }; }
      if (hit) R.go('Hoán vị ba góc', `Góc trước bên phải phía trên đã đúng chỗ (có thể chưa đúng hướng). Giữ nó ở đó và làm công thức${hit.k > 1 ? ' hai lần' : ''}.`, hit.a, NI);
      else R.go('Tạo một góc đúng chỗ', 'Chưa có góc nào đúng chỗ. Làm công thức một lần, sẽ có một góc đúng.', NI, NI);
    }
    R.stage('Lật góc vàng');
    const SX = "R' D' R D";
    for (let i = 0; i < 4 && !isSolved(R.s); i++) {
      const u = U4.map((a, i) => [a, apply(R.s, a), i]).filter(([, t]) => t[8] !== t[4]).sort((a, b) => (a[2] ? 1 : 0) - (b[2] ? 1 : 0))[0];
      if (!u) break;
      let t = u[1], k = 0; while (t[8] !== t[4]) { t = apply(t, SX); t = apply(t, SX); k += 2; }
      R.go('Lật góc trước bên phải', `Lặp lại công thức ${k} lần tới khi ô vàng quay lên. Hai tầng dưới sẽ trông như bị rối, đó là bình thường: đừng xoay cả khối, chỉ xoay tầng trên để tới góc kế tiếp.`, [...u[0], ...Array(k).fill(split(SX)).flat()], SX);
    }
    if (!isSolved(R.s)) R.go('Xoay tầng trên lần cuối', 'Đưa tầng vàng về đúng vị trí. Xong!', U4.find(u => isSolved(apply(R.s, u))));
    if (!isSolved(R.s)) throw Error('basic');
    return R.steps;
  }

  // ---- F2L: ghép cặp bằng các bộ ba nước "nhấc – xoay – hạ"
  const SLOT = { FR: ["R @ R'", "F' @ F", "~R' F R F'", "~F R' F' R"], FL: ["L' @ L", "F @ F'", "~L F' L' F", "~F' L F L'"], BR: ["R' @ R", "B @ B'"], BL: ["L @ L'", "B' @ B"] };
  const MACRO = {};
  for (const k in SLOT) MACRO[k] = SLOT[k].flatMap(m => m[0] === '~' ? [split(m.slice(1))] : ['U', 'U2', "U'"].map(u => split(m.replace('@', u))));
  const mp = new Map();
  const comp = a => { const k = a.join(' '); if (!mp.has(k)) mp.set(k, POS.map((_, i) => a.reduce((x, t) => perm(t)[x], i))); return mp.get(k); };
  function pairPath(s, slot, open) {
    const D = 'D' + slot, cf = cen(s, slot[0]), cr = cen(s, slot[1]);
    const c0 = C[find(s, [cen(s, 'D'), cf, cr])][0], e0 = E[find(s, [cf, cr])][0], goal = C[D][0] * 54 + E[slot][0];
    const mv = [['U'], ['U2'], ["U'"], ...open.flatMap(o => MACRO[o])].map(a => [a, comp(a), a.length]);
    const dist = new Map([[c0 * 54 + e0, 0]]), from = new Map(), Q = [[c0 * 54 + e0]];
    for (let d = 0; d < Q.length; d++) for (const k of Q[d] || []) {
      if (dist.get(k) !== d) continue;
      if (k === goal) { const o = []; let x = k; while (from.has(x)) { const [p, a] = from.get(x); o.unshift(...a); x = p; } return tidy(o); }
      const c = k / 54 | 0, e = k % 54;
      for (const [a, p, w] of mv) { const n = p[c] * 54 + p[e], nd = d + w; if (!(dist.get(n) <= nd)) { dist.set(n, nd); from.set(n, [k, a]); (Q[nd] = Q[nd] || []).push(n); } }
    }
    return null;
  }

  function solveCFOP(s0, algs) {
    const R = Run(s0); if (isSolved(s0)) return [];
    R.stage('Chuẩn bị'); R.go(START[1], START[2], 'z2');
    R.stage('Cross'); const x = crossPath(R.s, [...'FRBL']);
    R.go('Cross tối ưu', `Dấu cộng trắng trong ${x.length} nước, ít nhất có thể. Hãy tập nhìn trước cả chuỗi này trong 15 giây quan sát.`, x);
    R.stage('F2L');
    for (let g = 0; g < 4; g++) {
      const open = Object.keys(SLOT).filter(k => !(at(R.s, k) && at(R.s, 'D' + k))); if (!open.length) break;
      let b = null; for (const k of open) { const p = pairPath(R.s, k, open); if (p && (!b || p.length < b.p.length)) b = { k, p }; }
      const n = `${nm(cen(R.s, b.k[0]))}–${nm(cen(R.s, b.k[1]))}`;
      R.go(`Cặp ${n}`, `Ghép góc và cạnh ${n} ở tầng trên rồi chèn vào khe ${{ FR: 'trước bên phải', FL: 'trước bên trái', BR: 'sau bên phải', BL: 'sau bên trái' }[b.k]}. Đây là cặp tốn ít nước nhất lúc này.`, b.p, '', [[cen(R.s, 'D'), cen(R.s, b.k[0]), cen(R.s, b.k[1])], [cen(R.s, b.k[0]), cen(R.s, b.k[1])]]);
    }
    R.stage('OLL');
    if (!topAll(R.s)) {
      let b = null;
      for (const c of algs.OLL) U4.forEach(u => { const a = [...u, ...split(c.alg)]; if (b && b.a.length <= a.length) return; const t = apply(R.s, a); if (topAll(t) && flDone(t)) b = { a, c }; });
      R.go(`OLL ${b.c.id}`, `Nhóm ${b.c.group.toLowerCase()}. Một công thức để cả mặt trên thành màu vàng.`, b.a, b.c.alg);
    }
    R.stage('PLL');
    if (!U4.some(u => isSolved(apply(R.s, u)))) {
      let b = null;
      for (const c of algs.PLL) for (const u of U4) for (const v of U4) { const a = tidy([...u, ...split(c.alg), ...v]); if ((!b || a.length < b.a.length) && isSolved(apply(R.s, a))) b = { a, c }; }
      R.go(`PLL ${b.c.id}`, `Hoán vị ${b.c.group.toLowerCase()}. Tầng cuối về đúng chỗ.`, b.a, b.c.alg);
    }
    if (!isSolved(R.s)) R.go('Xoay tầng trên lần cuối', 'Bỏ qua được PLL, chỉ cần khớp tầng trên.', U4.find(u => isSolved(apply(R.s, u))));
    if (!isSolved(R.s)) throw Error('cfop');
    return R.steps;
  }
  // 41 thế F2L cho khe trước bên phải, công thức do máy tìm
  function f2lCases() {
    const out = [], a = apply(solved(), 'z2'); const w = 3;
    const PC = [['U', 'UFR'], ['D', 'DFR']], seen = new Set();
    const goalC = C.DFR, goalE = E.FR;
    const cps = [...['UFR', 'RUF', 'FRU'].map(n => ['U', n]), ...['DFR', 'RDF', 'FRD'].map(n => ['D', n])];
    const eps = ['UF', 'UR', 'UB', 'UL', 'FU', 'RU', 'BU', 'LU', 'FR', 'RF'];
    for (const [l, c] of cps) for (const e of eps) {
      if (l === 'D' && !e.includes('FR') && !e.includes('RF') && !(e === 'UF' || e === 'FU')) continue;
      if (c === 'DFR' && e === 'FR') continue;
      out.push({ c, e, cl: l, group: l === 'U' ? (e.length && e !== 'FR' && e !== 'RF' ? 'Góc và cạnh ở tầng trên' : 'Góc ở trên, cạnh trong khe') : (e === 'FR' || e === 'RF' ? 'Cả hai trong khe' : 'Góc trong khe, cạnh ở trên') });
    }
    const mv = [['U'], ['U2'], ["U'"], ...MACRO.FR].map(m => [m, comp(m), m.length]);
    const cc = n => { // ô đáy của góc nằm ở mặt n[0]
      return C[n][0]; };
    for (const o of out) {
      const st = cc(o.c) * 54 + E[o.e][0], goal = goalC[0] * 54 + goalE[0], dist = new Map([[st, 0]]), from = new Map(), Q = [[st]];
      fin: for (let d = 0; d < Q.length; d++) for (const k of Q[d] || []) {
        if (dist.get(k) !== d) continue;
        if (k === goal) { const r = []; let x = k; while (from.has(x)) { const [p, m] = from.get(x); r.unshift(...m); x = p; } o.alg = tidy(r).join(' '); break fin; }
        for (const [m, p, wt] of mv) { const n = p[k / 54 | 0] * 54 + p[k % 54], nd = d + wt; if (!(dist.get(n) <= nd)) { dist.set(n, nd); from.set(n, [k, m]); (Q[nd] = Q[nd] || []).push(n); } }
      }
    }
    return out.map((o, i) => ({ id: String(i + 1), group: o.group, alg: o.alg }));
  }
  const api = { FACES, COLOR, POS, rot, parse, split, invert, inv1, tidy, count, perm, solved, apply, isSolved, toStr, fromStr, check, repair, solveBasic, solveCFOP, f2lCases, topAll, flDone, CF, EF, RF };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
