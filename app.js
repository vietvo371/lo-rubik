{
const $ = i => document.getElementById(i), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'lo-rubik-1'; let db = {};
try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { }
db = { done: {}, known: {}, solves: {}, wt: {}, speed: 's', stop: 1, foc: 1, voice: 0, sfx: 1, ...db }; if (!/^[rsvn]$/.test(db.speed)) db.speed = 's';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { } };
const RAW = Core.split, YUP = Core.apply(Core.solved(), 'z2'), F2L = Core.f2lCases();

// ---- Máy tìm lời giải ngắn chạy nền
let W, wid = 0; const wait = {};
const ask = s => new Promise((ok, no) => {
  try { if (!W) { W = new Worker('worker.js'); W.onmessage = e => { const w = wait[e.data.id]; delete wait[e.data.id]; w && w[0](e.data.r); }; W.onerror = () => { for (const k in wait) { wait[k][1](Error('worker')); delete wait[k]; } W = null; }; } } catch (e) { return no(e); }
  wait[++wid] = [ok, no]; W.postMessage({ id: wid, s });
});

// ---- Mô tả nước đi
const FN = { R: 'mặt phải', L: 'mặt trái', U: 'mặt trên', D: 'mặt dưới', F: 'mặt trước', B: 'mặt sau', M: 'lớp giữa dọc, hướng như L', E: 'lớp giữa ngang, hướng như D', S: 'lớp giữa đứng, hướng như F' };
function say(t) {
  const b = t.replace(/['2]+$/, ''), two = /2$/.test(t) && !/^2$/.test(t), pr = t.endsWith("'");
  if (/^[xyz]/.test(b)) return `Xoay cả khối theo hướng ${{ x: 'R', y: 'U', z: 'F' }[b]}${pr ? ', ngược chiều' : two ? ', 180°' : ''}`;
  const n = /^\d/.test(b) ? +b[0] : 0, w = /w/.test(b) || /[a-z]/.test(b[b.length - 1]), f = b.replace(/[\dw]/g, '').toUpperCase();
  return `${w ? `${n || 2} lớp ở ` : n ? `Lớp thứ ${n} tính từ ` : 'Xoay '}${FN[f]}, ${two ? '180°' : pr ? 'ngược chiều kim đồng hồ' : 'theo chiều kim đồng hồ'}`;
}

// Tốc độ: [thời gian xoay, thời gian nghỉ để đọc và làm theo] tính bằng ms
const SPD = { r: [1700, 3200], s: [1100, 1700], v: [650, 600], n: [300, 60] }, sleep = ms => new Promise(r => setTimeout(r, ms));
const sndUi = () => { Sfx.on = !!db.sfx; $('snd').setAttribute('aria-pressed', !!db.sfx); $('snd').setAttribute('aria-label', 'Âm thanh'); $('snd').querySelector('span').textContent = db.sfx ? 'Âm thanh bật' : 'Âm thanh tắt'; $('snd-x').style.display = db.sfx ? 'none' : ''; }; $('snd').onclick = () => { db.sfx = db.sfx ? 0 : 1; save(); sndUi(); Sfx.clack(); }; sndUi();
Stage.onStart = sec => Sfx.turn(sec); Stage.onSnap = () => Sfx.clack();
// ---- Trình phát dùng chung cho lời giải, bài học và công thức
const P = { n: 3, start: null, pre: [], mv: [], steps: [], i: 0, playing: false, tok: 0, cb: null };
const ICON = { play: '<path d="M7 4v16l13-8z"/>', stop: '<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>' };
function load(o) {
  stop(); Object.assign(P, { n: 3, start: null, pre: [], steps: [], cb: null, talk: null }, o); if (!P.talk) Stage.focus(null); P.mv = P.steps.flatMap((s, k) => s.alg.map(t => ({ t, k }))); P.i = 0;
  $('seek').max = P.mv.length; Stage.view(); jump(0); $('player').hidden = !P.mv.length;
}
function jump(i) { P.i = Math.max(0, Math.min(P.mv.length, i)); Stage.reset(P.n, P.start); Stage.now([...P.pre, ...P.mv.slice(0, P.i).map(m => m.t)]); show(); }
function show(cur) {
  const m = cur || P.mv[P.i]; $('seek').value = P.i;
  $('mv').textContent = m ? m.t : P.mv.length ? 'Xong' : ''; $('mvd').textContent = m ? say(m.t) : '';
  if (!cur) Stage.hint(m && m.t); P.cb && P.cb(cur ? cur.i : P.i);
}
async function step(d) {
  if (Stage.busy) { Stage.finish(); }
  const ms = SPD[$('speed').value][0];
  if (d > 0) { const m = P.mv[P.i]; if (!m) return false; show({ ...m, i: P.i }); P.i++; const tk = ++P.tok; await Stage.turn(m.t, ms); if (tk === P.tok) { show(); if (P.i >= P.mv.length) P.talk ? Sfx.win() : Sfx.step(); else if (P.mv[P.i].k !== m.k) Sfx.step(); } }
  else { const m = P.mv[P.i - 1]; if (!m) return false; P.i--; const tk = ++P.tok; await Stage.turn(Core.inv1(m.t), Math.min(500, ms)); if (tk === P.tok) show(); }
  return true;
}
const VI = () => { try { return speechSynthesis.getVoices().find(v => /^vi/i.test(v.lang)); } catch (e) { return null; } };
async function speak(t) { const v = db.voice && VI(); if (!v) return; await new Promise(ok => { const u = new SpeechSynthesisUtterance(say(t)); u.voice = v; u.lang = v.lang; u.onend = u.onerror = ok; setTimeout(ok, 7000); speechSynthesis.cancel(); speechSynthesis.speak(u); }); }
function stop() { try { speechSynthesis.cancel(); } catch (e) { } P.playing = false; P.run = 0; $('playb').firstElementChild.innerHTML = ICON.play; }
async function play() {
  if (P.playing) return stop(); if (P.i >= P.mv.length) jump(0);
  P.playing = true; const run = P.run = Math.random(); $('playb').firstElementChild.innerHTML = ICON.stop;
  while (P.run === run) { // đọc lý do trước, rồi mới xoay
    const m = P.mv[P.i]; if (!m) break; if (P.talk) { P.talk(P.i); await speak(m.t); if (P.run !== run) return; await sleep(SPD[$('speed').value][1]); if (P.run !== run) return; }
    await step(1); if (!P.talk) await sleep(SPD[$('speed').value][1] * .25);
    if (P.talk && db.stop && P.run === run && P.mv[P.i] && P.mv[P.i].k !== m.k) break;
  }
  if (P.run === run) stop();
}
$('player').addEventListener('click', e => {
  const a = e.target.closest('[data-p]')?.dataset.p; if (!a) return; if (a === 'play') return play(); stop(); if (a === 'next') return step(1); if (a === 'prev') return step(-1);
  const at = P.mv[P.i]?.k ?? P.steps.length, first = k => { const j = P.mv.findIndex(m => m.k === k); return j < 0 ? P.mv.length : j; };
  Stage.finish(); jump(a === 'nstep' ? first(at + 1) : first(at) < P.i ? first(at) : first(Math.max(0, at - 1)));
});
$('seek').oninput = e => { stop(); jump(+e.target.value); };
$('speed').value = db.speed; $('speed').onchange = e => { db.speed = e.target.value; save(); };
$('recam').onclick = () => Stage.view();

// ---- Điều hướng
const VIEWS = ['giai', 'hoc', 'cong-thuc', 'luyen-tap', 'choi']; let view = '';
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'giai'; if (v === view) return; view = v; document.body.dataset.view = v;
  if (!$('scan').hidden) endScan(); stop(); tStop();
  $$('[data-v]').forEach(s => s.hidden = s.dataset.v !== v); $$('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('panel').scrollTop = 0; Stage.free = false;
  ({ giai: () => sol ? showSol() : idle(), hoc: () => learn(), 'cong-thuc': () => algs(), 'luyen-tap': () => train(), choi: () => playView() })[v]();
}
addEventListener('hashchange', route);

// ---- Mục Giải
let cube = null, sol = null, mode = db.mode || 'basic', pick = 0;
const only = id => ['s-in', 's-scan', 's-edit', 's-sol'].forEach(i => $(i).hidden = i !== id);
function idle() { only('s-in'); load({ steps: [] }); Stage.now("R U R' U' F2 D"); }
const HEXC = HEX.slice(0, 6), fcol = c => c < 6 ? HEXC[c] : '#4a473d';
const NETPOS = { 0: '1/2', 4: '2/1', 2: '2/2', 1: '2/3', 5: '2/4', 3: '3/2' };
function edit(s, msg) { only('s-edit'); cube = Uint8Array.from(s); load({ steps: [], start: cube }); drawNet(msg); $('panel').scrollTop = 0; }
function drawNet(msg) {
  const er = cube.includes(6) ? { bad: [], msg: `Còn ${cube.filter(c => c > 5).length} ô chưa tô.` } : Core.check(cube);
  $('pal').innerHTML = HEXC.map((h, i) => `<button type="button" role="radio" data-c="${i}" aria-checked="${pick === i}" aria-label="${Core.COLOR[i]}" title="${Core.COLOR[i]}" style="background:${h}"></button>`).join('');
  $('net').innerHTML = [0, 1, 2, 3, 4, 5].map(f => `<div class="f9" style="grid-area:${NETPOS[f]}">${[...Array(9).keys()].map(i => { const k = f * 9 + i; return `<button type="button" data-i="${k}" ${i === 4 ? 'disabled style="opacity:1;' : 'style="'}background:${fcol(cube[k])}" class="${er && er.bad.includes(k) ? 'bad' : ''}" aria-label="Ô ${i + 1} mặt ${Core.COLOR[f]}, đang là ${Core.COLOR[cube[k]] || 'trống'}">${i === 4 ? '•' : ''}</button>`; }).join('')}</div>`).join('');
  $('ed-msg').textContent = [msg, er && er.msg].filter(Boolean).join(' '); $('b-ok').disabled = !!er;
}
$('pal').onclick = e => { const c = e.target.dataset.c; if (c) { pick = +c; drawNet(); } };
$('net').onclick = e => { const i = e.target.dataset.i; if (i === undefined || +i % 9 === 4) return; cube[i] = pick; Stage.reset(3, cube); drawNet(); };
$('b-clear').onclick = () => { cube = cube.map((_, i) => i % 9 === 4 ? i / 9 | 0 : 6); edit(cube); };
$('b-back').onclick = $('b-new').onclick = () => { sol = null; db.cube = null; save(); idle(); };
$('b-paint').onclick = () => edit(Core.solved().map((c, i) => i % 9 === 4 ? c : 6));
$('b-fix').onclick = () => { const s = cube; sol = null; edit(s); };
$('b-ok').onclick = () => solve();
$('b-rand').onclick = async () => { let a; $('in-msg').textContent = 'Đang xáo…'; try { a = await ask(''); } catch (e) { a = randMoves(3, 25).join(' '); } $('in-msg').textContent = ''; cube = Core.apply(Core.solved(), a); solve(); };
$('b-scr').onclick = () => { const a = RAW($('scr').value); try { if (!a.length) throw 0; let s = Core.apply(Core.solved(), a); if (![0, 1, 2, 3, 4, 5].every(f => s[f * 9 + 4] === f)) { for (const r of [[], ['x'], ['x2'], ["x'"], ['z'], ["z'"]]) for (const y of [[], ['y'], ['y2'], ["y'"]]) { const t = Core.apply(s, [...r, ...y]); if ([0, 1, 2, 3, 4, 5].every(f => t[f * 9 + 4] === f)) s = t; } } $('in-msg').textContent = ''; cube = s; solve(); } catch (e) { $('in-msg').textContent = a.length ? `Không đọc được công thức${e.message ? ': ' + e.message : ''}.` : 'Hãy nhập công thức xáo trước.'; } };
$('scr').onkeydown = e => { if (e.key === 'Enter') $('b-scr').click(); };
let retalk = () => { };
for (const [id, k] of [['o-stop', 'stop'], ['o-foc', 'foc'], ['o-voice', 'voice']]) { $(id).checked = !!db[k]; $(id).onchange = e => { db[k] = e.target.checked ? 1 : 0; save(); if (k === 'foc') retalk(); }; }
const voiceUi = () => { $('l-voice').hidden = !VI(); }; try { speechSynthesis.addEventListener('voiceschanged', voiceUi); } catch (e) { } voiceUi();
const MODES = [['basic', 'Cơ bản'], ['cfop', 'Nâng cao (CFOP)'], ['fast', 'Nhanh nhất']];
function solve() {
  if (Core.isSolved(cube)) { edit(cube); $('ed-msg').textContent = 'Khối này đã giải xong rồi.'; $('b-ok').disabled = true; return; }
  const my = sol = { basic: Core.solveBasic(cube), cfop: Core.solveCFOP(cube, Algs), fast: null };
  db.cube = Core.toStr(cube); save(); showSol(); $('panel').scrollTop = 0;
  ask(Core.toStr(cube)).then(r => { my.fast = [{ stage: 'Lời giải ngắn', title: 'Đưa thẳng về khối đã giải', why: 'Máy tìm một chuỗi rất ngắn, không theo lớp nào cả. Dùng khi chỉ cần giải xong nhanh, hoặc để so số nước.', alg: RAW(r), name: '' }]; }, () => { my.err = 1; }).then(() => { if (sol === my && view === 'giai' && !$('s-sol').hidden) mode === 'fast' ? showSol() : drawModes(); });
}
const nMoves = s => Core.count(s.flatMap(x => x.alg));
function drawModes() { $('modes').innerHTML = MODES.map(([k, n]) => `<button type="button" data-m="${k}" aria-pressed="${k === mode}">${n}${sol[k] ? ' · ' + nMoves(sol[k]) : ''}</button>`).join(''); }
const why3 = st => { const w = Coach.stage(st); return w ? `<div class="why">${[['Nhận biết', w[0]], ['Vì sao làm được', w[1]], ['Lỗi hay gặp', w[2]]].filter(x => x[1]).map(([a, b]) => `<p><b>${a}</b>${esc(b)}</p>`).join('')}</div>` : ''; };
function showSol() {
  only('s-sol'); drawModes(); const S = sol[mode]; $('so-msg').textContent = '';
  if (!S) { $('so-t').textContent = sol.err ? 'Không tính được lời giải ngắn' : 'Đang tìm lời giải ngắn…'; $('hold').textContent = sol.err ? 'Trình duyệt chặn phần tính toán nền. Hai cách giải còn lại vẫn dùng được.' : 'Lần đầu mất vài giây để chuẩn bị bảng tra.'; $('steps').innerHTML = ''; $('why').hidden = true; load({ start: cube, steps: [] }); return; }
  $('so-t').textContent = `Giải trong ${nMoves(S)} nước`; $('hold').textContent = 'Bắt đầu: cầm khối với mặt trắng ở trên, mặt xanh lá hướng về bạn. Mũi tên hồng chỉ nước kế tiếp.';
  let h = '', st = '', k0 = 0;
  S.forEach((s, k) => { if (s.stage !== st) { st = s.stage; const n = Core.count(S.filter(x => x.stage === st).flatMap(x => x.alg)); h += `<div class="st">${esc(st)}<small>${n ? n + ' nước' : ''}</small></div>`; } h += `<div class="step" data-k="${k}" data-f="${k0}" tabindex="0" role="button"><h3>${esc(s.title)}</h3><p>${esc(s.why)}${s.name && s.name !== s.alg.join(' ') ? ` Công thức: <code>${esc(s.name)}</code>` : ''}</p>${why3(s.stage)}<div class="mvs">${s.alg.map((t, i) => `<b data-j="${k0 + i}">${t}</b>`).join('')}</div></div>`; k0 += s.alg.length; });
  $('steps').innerHTML = h; const bs = $$('#steps b'), ds = $$('#steps .step');
  // Lý do từng nước, tính sẵn từ trạng thái thật
  let s0 = cube; const info = S.map(s => { const r = { why: Coach.moves(s, s0), tg: Coach.targets(s, s0) }; s0 = Core.apply(s0, s.alg); return r; }), first = S.map((_, k) => S.slice(0, k).reduce((a, x) => a + x.alg.length, 0)); let fk = -2;
  const talk = i => { const m = P.mv[i]; $('why').hidden = false; if (!m) { $('why-n').textContent = 'Xong'; $('why-t').textContent = 'Khối đã giải. Thử xáo lại và tự làm, chỉ mở lời giải khi bí.'; if (fk !== -1) { fk = -1; Stage.focus(null); } return; } const j = i - first[m.k]; $('why-n').textContent = `${m.t}, nước ${j + 1}/${S[m.k].alg.length} của bước này`; $('why-t').textContent = info[m.k].why[j]; if (fk !== m.k) { fk = m.k; Stage.focus(db.foc ? info[m.k].tg : null); } };
  retalk = () => { fk = -2; talk(P.i); };
  load({ start: cube, steps: S, talk, cb: i => { talk(i); bs.forEach((b, j) => b.className = j < i ? 'done' : j === i ? 'cur' : ''); const k = P.mv[i]?.k; ds.forEach((d, j) => { const on = j === k; if (on && !d.classList.contains('on')) { d.classList.add('on'); if (i) { const p = $('panel'), a = d.getBoundingClientRect(), b = p.getBoundingClientRect(); const off = $('why').offsetHeight + 14; if (a.top < b.top + off || a.bottom > b.bottom - 10) p.scrollBy({ top: a.top - b.top - off }); } } else if (!on) d.classList.remove('on'); }); } });
}
$('modes').onclick = e => { const m = e.target.dataset.m; if (m) { mode = db.mode = m; save(); showSol(); } };
$('steps').onclick = e => { const b = e.target.closest('[data-j]'), d = e.target.closest('.step'); if (b || d) { stop(); jump(+(b ? b.dataset.j : d.dataset.f)); } };
$('steps').onkeydown = e => { if (e.key === 'Enter') e.target.click(); };
$('b-copy').onclick = async () => { if (!sol[mode]) return; try { await navigator.clipboard.writeText(sol[mode].map(s => `${s.title}: ${s.alg.join(' ')}`).join('\n')); $('so-msg').textContent = 'Đã chép.'; } catch (e) { $('so-msg').textContent = 'Trình duyệt không cho chép.'; } };

// ---- Quét: tự tìm khối ở bất kỳ đâu trong hình, mặt nào trước cũng được
let stream = null, loop = 0, facing = 'environment', caps = {}, src = 'cam', at = -1, want = 2, run = [], seenAt = 0, manual = null, pend = [];
const work = document.createElement('canvas'), wx = work.getContext('2d', { willReadFrequently: true }), ov = $('ov'), ox = ov.getContext('2d');
const css = c => `rgb(${c.map(Math.round)})`;
function startScan(s) { caps = {}; crops = {}; hist0 = []; at = -1; want = 2; only('s-scan'); load({ steps: [] }); $('view3d').hidden = $('player').hidden = true; $('scan').hidden = false; $('panel').scrollTop = 0; setSrc(s); }
function endScan() { closeCam(); $('scan').hidden = true; $('view3d').hidden = false; pend = []; manual = null; }
function setSrc(s, msg) {
  src = s; const cam = s === 'cam'; $('cam-ctl').hidden = !cam; $('pic-ctl').hidden = cam; $('vid').hidden = !cam; $('pic').hidden = cam; $('fit').hidden = true; manual = null; $('sc-msg').textContent = msg || ''; clearOv();
  $('sc-d').textContent = cam ? 'Làm theo mũi tên trên hình. Nhận xong một mặt, trang tự chỉ hướng xoay tới mặt kế tiếp. Quét nhầm mặt nào thì bấm vào mặt đó bên dưới để quét lại.' : 'Chụp hoặc chọn ảnh sáu mặt, mỗi ảnh một mặt, thứ tự nào cũng được. Nhanh nhất là chụp sẵn sáu ảnh rồi chọn cùng lúc.';
  if (cam) openCam(); else { closeCam(); $('pic').width = 1; $('live').textContent = 'Chưa có ảnh'; } drawCaps();
}
// Đường quét: xanh lá, đỏ, xanh dương, cam (xoay ngang), rồi trắng, vàng (ngả dọc). Hướng tính theo hình camera thấy.
const PATH = [2, 1, 5, 4, 0, 3], MOVE = { '2>1': ['l', 1], '1>5': ['l', 1], '5>4': ['l', 1], '4>0': ['d', 1], '0>3': ['u', 2] }, nCap = () => Object.keys(caps).length;
const mir = () => $('finder').classList.contains('mir');
function guide() { // [chữ, hướng mũi tên]
  const n = Core.COLOR[want], m = MOVE[at + '>' + want]; if (!m) return [want === 0 || want === 3 ? `Đưa mặt ${n} vào camera` : `Đưa mặt ${n} vào camera, mặt trắng ở trên`, ''];
  const d = m[0] === 'l' ? (mir() ? 'sang phải' : 'sang trái') : m[0] === 'd' ? 'ngả xuống' : 'ngửa lên';
  return [m[0] === 'l' ? `Xoay khối ${d} một lần: mặt ${n}` : m[1] === 2 ? `Lật ngược lên hai lần: mặt ${n}` : `Ngả đỉnh khối về phía camera: mặt ${n}`, m[0]];
}
function drawCaps(flash) {
  const g = guide(), cam = src === 'cam'; $('sc-t').textContent = cam ? g[0] : nCap() ? `Đã nhận ${nCap()}/6 mặt` : 'Ảnh sáu mặt';
  $('arrow').hidden = !cam || !g[1]; $('arrow').dataset.d = g[1]; $('arrow').style.color = HEXC[want];
  $('faces').innerHTML = PATH.map(i => `<button type="button" data-g="${i}" class="${i === flash ? 'new' : ''}" ${cam && i === want ? 'aria-current="true"' : ''} aria-label="Mặt ${Core.COLOR[i]}${caps[i] ? ', đã quét, bấm để quét lại' : ', chưa quét'}"><span class="f9">${[...Array(9).keys()].map(k => `<i style="${caps[i] ? `background:${css(caps[i][k])}` : k === 4 ? `background:${HEXC[i]}` : ''}"></i>`).join('')}</span>${Core.COLOR[i]}</button>`).join('');
}
$('faces').onclick = e => { const b = e.target.closest('[data-g]'); if (b) { want = +b.dataset.g; delete caps[want]; at = -1; run = []; drawCaps(); } };
async function openCam() {
  closeCam(); $('live').textContent = 'Đang mở camera…'; const my = ++loop; try { sessionStorage.setItem('scan', '1'); } catch (e) { }
  try {
    if (!navigator.mediaDevices) throw Object.assign(Error(), { name: 'None' });
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }, audio: false });
    if (my !== loop) { st.getTracks().forEach(t => t.stop()); return; } stream = st; try { sessionStorage.removeItem('scan'); } catch (e) { }
    const v = $('vid'); v.srcObject = st; await v.play().catch(() => { }); const fm = st.getVideoTracks()[0].getSettings().facingMode; $('finder').classList.toggle('mir', fm ? fm === 'user' : !/Mobi|Android/i.test(navigator.userAgent)); drawCaps(); run = []; seenAt = performance.now(); tick(my, 0);
  } catch (e) {
    if (my !== loop) return; try { sessionStorage.removeItem('scan'); } catch (_) { }
    setSrc('photo', e.name === 'NotFoundError' ? 'Máy này không có camera, hãy quét bằng ảnh.' : 'Trang chưa được phép dùng camera. Hãy cho phép camera trong cài đặt trang của trình duyệt rồi bấm "Dùng camera", hoặc quét bằng ảnh.');
  }
}
function closeCam() { loop++; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; $('vid').srcObject = null; $('finder').classList.remove('mir'); clearOv(); }
function clearOv() { ov.width = ov.width; }
// Vẽ khung bám theo khối; w,h là cỡ ảnh phân tích, ảnh gốc hiển thị kiểu cover hoặc contain
function drawOv(g, c, w, h, good, contain) {
  const W = ov.clientWidth, H = ov.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (ov.width !== Math.round(W * d) || ov.height !== Math.round(H * d)) { ov.width = Math.round(W * d); ov.height = Math.round(H * d); } ox.setTransform(d, 0, 0, d, 0, 0); ox.clearRect(0, 0, W, H); if (!g) return;
  const k = (contain ? Math.min : Math.max)(W / w, H / h), X = (r, q) => [(W - w * k) / 2 + (g.o[0] + g.u[0] * q + g.v[0] * r) * k, (H - h * k) / 2 + (g.o[1] + g.u[1] * q + g.v[1] * r) * k];
  const poly = p => { ox.beginPath(); p.forEach((a, i) => i ? ox.lineTo(...a) : ox.moveTo(...a)); ox.closePath(); };
  ox.lineJoin = 'round'; poly([X(-1.5, -1.5), X(-1.5, 1.5), X(1.5, 1.5), X(1.5, -1.5)]); ox.lineWidth = 9; ox.strokeStyle = '#000a'; ox.stroke(); ox.lineWidth = 5; ox.strokeStyle = good ? '#3dff8b' : '#fff'; ox.stroke();
  c.forEach((x, i) => { const r = (i / 3 | 0) - 1, q = i % 3 - 1; poly([X(r - .2, q - .2), X(r - .2, q + .2), X(r + .2, q + .2), X(r + .2, q - .2)]); ox.fillStyle = css(x); ox.fill(); ox.lineWidth = 2; ox.strokeStyle = '#fff'; ox.stroke(); });
}
// Đỏ với cam, trắng với vàng dễ giống nhau dưới đèn: khi đó dựa vào hoa văn 9 ô và mặt đang được hướng dẫn, không ghi đè mặt cũ.
const twin = (a, b) => a + b === 5 && (a === 1 || a === 4) || a + b === 3 && (a === 0 || a === 3);
function slot(c, exp) { // trả về {same: mặt} hoặc {f: mặt mới}
  const cost = Scan.center(c), open = PATH.filter(f => !caps[f]);
  for (const k in caps) { const [p, m] = Scan.compare(caps[k], c); if (p < 9 && m < 14) return { same: +k }; if (m < 7 && !(p > 16 && open.some(f => twin(f, +k)))) return { same: +k }; }
  const best = [0, 1, 2, 3, 4, 5].reduce((a, f) => cost[f] < cost[a] ? f : a), ok = f => f === best || twin(f, best);
  if (exp !== undefined && !caps[exp] && ok(exp)) return { f: exp }; if (!caps[best]) return { f: best }; const t = open.find(f => twin(f, best)); if (t !== undefined) return { f: t };
  return exp === undefined ? { f: open.sort((a, b) => cost[a] - cost[b])[0] } : { same: best };
}
function add(c, f) { caps[f] = c; at = f; const i = PATH.indexOf(f); want = [...PATH.slice(i + 1), ...PATH].find(g => !caps[g]); if (want === undefined) want = f; drawCaps(f); Sfx.face(); try { navigator.vibrate && navigator.vibrate(50); } catch (e) { } if (nCap() === 6) { finishScan(); return true; } }
const mean = a => a[0].map((_, i) => [0, 1, 2].map(k => a.map(c => c[i][k]).sort((x, y) => x - y)[a.length >> 1]));
function tick(my, n) {
  if (my !== loop) return; const v = $('vid'), next = () => my === loop && setTimeout(() => tick(my, n + 1), 25); if (!v.videoWidth) return next();
  const L = n % 2 ? 480 : 320, k = L / Math.max(v.videoWidth, v.videoHeight), w = work.width = Math.round(v.videoWidth * k), h = work.height = Math.round(v.videoHeight * k); wx.drawImage(v, 0, 0, w, h);
  const px = wx.getImageData(0, 0, w, h).data, g = Scan.find(px, w, h), now = performance.now();
  if (!g) { if (now - seenAt > 350) { run = []; drawOv(null); $('live').textContent = now - seenAt > 5000 ? 'Chưa thấy khối. Đưa gần hơn, tránh chói đèn và ngón tay che ô.' : guide()[0]; } return next(); }
  const c = Scan.read(px, w, h, g); seenAt = now; const hot = c.filter(x => x[0] > 249 && x[1] > 249).length > 5;
  if (run.length && Scan.compare(run[run.length - 1], c)[0] > 9) run = []; run.push(c); if (run.length > 7) run.shift();
  const r = slot(c, want), same = r.same !== undefined; drawOv(g, c, w, h, same); $('arrow').classList.toggle('dim', !same);
  $('live').textContent = same ? guide()[0] : hot ? 'Ảnh quá sáng, nghiêng khối tránh đèn' : `Đang đọc mặt ${Core.COLOR[r.f]}…`;
  // Đúng mặt đang chờ: 3 khung hình giống nhau. Mặt khác hoặc còn ô chưa rõ: cần nhiều hơn cho chắc.
  if (!same && run.length >= (r.f === want && g.n > 7 ? 3 : 6)) { const m = mean(run), q = slot(m, want); run = []; if (q.f !== undefined) { crops[q.f] = crop(v, w, h, g, k); hist0.push(q.f); if (add(m, q.f)) return; } }
  next();
}
function finishScan() {
  // Quét theo mũi tên thì mặt trắng có cam ở dưới, mặt vàng có cam ở trên: xoay về chiều chuẩn
  const F = [0, 1, 2, 3, 4, 5].map(f => caps[f]); if (src === 'cam') { F[0] = Core.RF[1].map(i => F[0][i]); F[3] = Core.RF[3].map(i => F[3][i]); }
  const r = Scan.solveFaces(F, Core, src === 'cam' ? 250 : 0); shot = { at: new Date().toISOString(), src, mir: mir(), ua: navigator.userAgent.slice(0, 160), order: hist0.slice(), rgb: caps, pics: { ...crops }, got: Core.toStr(r.s), fixed: r.fixed, avg: Math.round(r.avg), margin: Math.round(r.margin), turned: r.turned }; for (const k in shot.rgb) shot.rgb[k] = shot.rgb[k].map(c => c.map(Math.round).join()).join(' ');
  endScan(); cube = Uint8Array.from(r.s); 
  if (r.fixed <= 4 && r.avg < 90 && r.margin > 300 && !Core.isSolved(cube)) { solve(); $('so-msg').textContent = 'Quét xong. Nếu khối 3D không giống khối của bạn, bấm "Sửa màu".'; return; }
  edit(cube, r.fixed > 4 ? `Đèn làm vài màu giống nhau nên tôi suy ra ${r.fixed} ô từ cách lắp của khối. So với khối thật rồi bấm Giải.` : 'So với khối thật rồi bấm Giải.');
}
let shot = null, crops = {}, hist0 = [];
// Ảnh nhỏ chỉ quanh khối, chỉ giữ trong trang cho tới khi người dùng bấm lưu
const crop = (el, W, H, g, k) => { try { const c = document.createElement('canvas'); c.width = c.height = 150; const r = Math.hypot(...g.u) / k * 2.1; c.getContext('2d').drawImage(el, g.o[0] / k - r, g.o[1] / k - r, r * 2, r * 2, 0, 0, 150, 150); return c.toDataURL('image/jpeg', .7); } catch (e) { return ''; } };
$('b-cam').onclick = () => startScan('cam'); $('b-photo').onclick = () => startScan('photo'); $('b-tophoto').onclick = () => setSrc('photo'); $('b-tocam').onclick = () => setSrc('cam');
$('b-flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; openCam(); }; $('b-x').onclick = () => { endScan(); idle(); };
// ---- Ảnh
$('f-shot').onchange = $('f-pick').onchange = async e => { pend.push(...e.target.files); e.target.value = ''; if (!manual && !pend.busy) { pend.busy = true; await eat(); pend.busy = false; } };
async function eat() {
  while (pend.length && !$('scan').hidden) {
    const f = pend.shift(); let im; $('live').textContent = 'Đang đọc ảnh…';
    try { im = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(f); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; }); } catch (e) { $('sc-msg').textContent = 'Có ảnh không đọc được. Hãy dùng JPG hoặc PNG.'; continue; }
    const k = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight)), p = $('pic'), pw = p.width = Math.round(im.naturalWidth * k), ph = p.height = Math.round(im.naturalHeight * k), pc = p.getContext('2d', { willReadFrequently: true }); pc.drawImage(im, 0, 0, pw, ph);
    let hit = null; for (const L of [320, 480, 200, 640]) { const q = Math.min(1, L / Math.max(pw, ph)), w = work.width = Math.round(pw * q), h = work.height = Math.round(ph * q); wx.imageSmoothingQuality = 'high'; wx.drawImage(p, 0, 0, w, h); const g = Scan.find(wx.getImageData(0, 0, w, h).data, w, h); if (g && (!hit || g.n > hit.n)) hit = { n: g.n, o: g.o.map(x => x / q), u: g.u.map(x => x / q), v: g.v.map(x => x / q) }; if (hit && hit.n >= 8) break; }
    const px = pc.getImageData(0, 0, pw, ph).data;
    if (hit && hit.n >= 7) { const c = Scan.read(px, pw, ph, hit); drawOv(hit, c, pw, ph, true, true); const sl = slot(c); if (sl.same !== undefined) { $('live').textContent = 'Mặt này đã có'; $('sc-msg').textContent = 'Có ảnh trùng mặt đã quét, tôi bỏ qua.'; } else { $('live').textContent = 'Đã nhận'; crops[sl.f] = crop(p, pw, ph, hit, 1); hist0.push(sl.f); if (add(c, sl.f)) return; } await new Promise(r => setTimeout(r, 180)); continue; }
    const q = 200 / Math.max(pw, ph); work.width = Math.round(pw * q); work.height = Math.round(ph * q); wx.drawImage(p, 0, 0, work.width, work.height); const d = Scan.detect(wx.getImageData(0, 0, work.width, work.height).data, work.width, work.height), s = d[3] / q;
    manual = { px, w: pw, h: ph, x: d[1] / q + s / 2, y: d[2] / q + s / 2, s }; $('fit').hidden = false; $('sc-msg').textContent = 'Ảnh này tôi chưa tự tìm được khối. Kéo khung cho khớp giúp tôi.'; fitDraw(); return;
  }
}
function fitDraw() { const m = manual, g = { o: [m.x, m.y], u: [m.s / 3, 0], v: [0, m.s / 3] }; m.c = Scan.read(m.px, m.w, m.h, g); $('zoom').value = m.s / Math.min(m.w, m.h) * 100; drawOv(g, m.c, m.w, m.h, false, true); $('live').textContent = 'Kéo khung cho khớp 9 ô'; }
$('zoom').oninput = e => { if (manual) { manual.s = +e.target.value / 100 * Math.min(manual.w, manual.h); fitDraw(); } };
$('b-use').onclick = async () => { if (!manual) return; const c = manual.c; manual = null; $('fit').hidden = true; $('sc-msg').textContent = ''; const sl = slot(c); if (sl.f === undefined) $('sc-msg').textContent = 'Mặt này đã có rồi.'; else if (add(c, sl.f)) return; await eat(); };
{ let d = null; const f = $('finder'); f.onpointerdown = e => { if (manual) { d = [e.clientX, e.clientY]; f.setPointerCapture(e.pointerId); } }; f.onpointermove = e => { if (!d || !manual) return; const k = Math.min(f.clientWidth / manual.w, f.clientHeight / manual.h); manual.x += (e.clientX - d[0]) / k; manual.y += (e.clientY - d[1]) / k; d = [e.clientX, e.clientY]; fitDraw(); }; f.onpointerup = f.onpointercancel = () => d = null; }

// ---- Mục Học
let lesson = null;
const LS = LESSONS.flatMap(l => l.items);
function demo(d, el) {
  const a = RAW(d[1]), n = typeof d[2] === 'number' ? d[2] : 3; $$('.demo.on,.alg.on').forEach(x => x.classList.remove('on')); el && el.classList.add('on');
  load({ n, pre: d[2] === 's' ? [] : n === 3 ? ['z2', ...Core.invert(a)] : Core.invert(a), steps: [{ alg: a }] });
}
function learn() {
  const box = $('learn'); $('panel').scrollTop = 0; document.body.classList.toggle('lesson', !!lesson);
  if (!lesson) {
    const n = LS.filter(l => db.done[l.id]).length, nx = LS.find(l => !db.done[l.id]);
    box.innerHTML = `<h1>Từ con số không tới cao thủ</h1><p>${LS.length} bài, học theo thứ tự. ${n ? `Bạn đã xong ${n} bài.` : 'Mỗi bài có mẫu chạy ngay trên khối 3D.'}</p><div class="bar"><i style="width:${n / LS.length * 100}%"></i></div>${nx ? `<div class="big"><button class="pri" data-l="${nx.id}" type="button">${n ? 'Học tiếp' : 'Bắt đầu'}: ${nx.t}</button></div>` : ''}` +
      LESSONS.map(l => `<div class="lvh"><h2>${l.lv}</h2><span>${l.note}</span></div>${l.items.map(i => `<button class="les" type="button" data-l="${i.id}"><svg width="24" height="24" viewBox="0 0 24 24" role="img" aria-label="${db.done[i.id] ? 'Đã xong' : 'Chưa học'}"><rect x="2" y="2" width="20" height="20" rx="5" fill="${db.done[i.id] ? 'var(--ink)' : 'none'}" stroke="var(--ink)" stroke-width="2"/>${db.done[i.id] ? '<path d="M7 12l4 4 7-8" fill="none" stroke="var(--bg)" stroke-width="2.6"/>' : ''}</svg>${i.t}</button>`).join('')}`).join('');
    load({ steps: [] }); return;
  }
  const i = LS.findIndex(l => l.id === lesson), l = LS[i], nx = LS[i + 1];
  box.innerHTML = `<button type="button" data-l="">Tất cả bài học</button><h1 style="margin-top:18px">${l.t}</h1><div class="body">${l.b}</div>${l.d.length ? '<h2>Xem trên khối</h2>' : ''}${l.d.map((d, k) => `<button type="button" class="demo" data-d="${k}">${d[0]}<code>${d[1]}</code></button>`).join('')}<div class="big"><button class="pri" type="button" data-ok="${nx ? nx.id : ''}">${nx ? 'Đã hiểu, bài tiếp' : 'Hoàn thành'}</button>${/^b[1-7]$/.test(l.id) ? '<a class="btn" href="#giai" style="text-decoration:none;color:inherit">Áp dụng với khối của tôi</a>' : ''}</div>`;
  l.d.length ? demo(l.d[0], $$('.demo', box)[0]) : load({ steps: [] });
}
$('learn').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.l !== undefined) { lesson = d.l || null; learn(); } else if (d.ok !== undefined) { db.done[lesson] = 1; save(); lesson = d.ok || null; learn(); } else if (d.d) { demo(LS.find(l => l.id === lesson).d[+d.d], b); play(); } };

// ---- Hình vẽ các thế
const VB = 'viewBox="0 0 100 100" aria-hidden="true"', GR = 'light-dark(#c9c4b4,#575244)';
function topSvg(s, oll) {
  const c = k => oll ? (s[k] === 3 ? HEXC[3] : GR) : HEXC[s[k]]; let h = '';
  const r = (x, y, w, k, H = w) => h += `<rect x="${x}" y="${y}" width="${w}" height="${H}" rx="${Math.min(w, H) > 10 ? 3 : 2}" fill="${c(k)}" stroke="#14130f" stroke-width="1.5"/>`;
  for (let i = 0; i < 9; i++) r(16 + (i % 3) * 23, 16 + (i / 3 | 0) * 23, 22, i);
  for (let i = 0; i < 3; i++) { r(16 + i * 23, 87, 22, 18 + i, 7); r(16 + i * 23, 6, 22, 47 - i, 7); r(6, 16 + i * 23, 7, 36 + i, 22); r(87, 16 + i * 23, 7, 11 - i, 22); }
  return `<svg ${VB}>${h}</svg>`;
}
function isoSvg(s) { // ba mặt U F R; chỉ tô màu cặp F2L và hai tầng dưới
  const pc = [...Core.CF.filter(f => f.map(i => s[i]).sort().join() === '0,2,4'), ...Core.EF.filter(f => f.map(i => s[i]).sort().join() === '2,4')].flat(), slot = [...Core.CF[4], ...Core.EF[8]];
  const c = i => pc.includes(i) ? HEXC[s[i]] : i < 9 || i === 9 || i === 10 || i === 11 || (i > 17 && i < 21) || slot.includes(i) ? GR : HEXC[s[i]]; let h = '';
  const q = (o, u, v, f) => { for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) { const p = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => [0, 1].map(d => (o[d] + u[d] * (k + a) + v[d] * (r + b)).toFixed(1)).join()).join(' '); h += `<polygon points="${p}" fill="${c(f * 9 + r * 3 + k)}" stroke="#14130f" stroke-width="2" stroke-linejoin="round"/>`; } };
  q([50, 4], [14, 7.5], [-14, 7.5], 0); q([8, 26.5], [14, 7.5], [0, 15.5], 2); q([50, 49], [14, -7.5], [0, 15.5], 1); return `<svg ${VB}>${h}</svg>`;
}
const stateOf = alg => Core.apply(YUP, Core.invert(alg));
const svgOf = (set, c) => { const s = stateOf(c.alg); return set === 'F2L' ? isoSvg(s) : topSvg(s, set === 'OLL'); };

const SETS = { '2-look': () => [...Algs.OLL.filter(o => Algs.TWO.OLL.includes(o.id)).map(o => ({ ...o, set: 'OLL', group: 'OLL hai bước' })), ...Algs.PLL.filter(o => Algs.TWO.PLL.includes(o.id)).map(o => ({ ...o, set: 'PLL', group: 'PLL hai bước' }))], F2L: () => F2L.map(o => ({ ...o, set: 'F2L' })), OLL: () => Algs.OLL.map(o => ({ ...o, set: 'OLL' })), PLL: () => Algs.PLL.map(o => ({ ...o, set: 'PLL' })) };
const LBL = { '2-look': 'Nhập môn 16', F2L: 'F2L 41', OLL: 'OLL 57', PLL: 'PLL 21' };
const segs = (el, o, cur, at) => el.innerHTML = Object.keys(o).map(k => `<button type="button" data-${at}="${k}" aria-pressed="${k === cur}">${o[k]}</button>`).join('');
let set = '2-look', shown = [];
function algs() {
  segs($('sets'), LBL, set, 's'); const all = SETS[set](), q = $('q').value.trim().toLowerCase(), qa = q.replace(/\s+/g, ' ');
  shown = all.filter(c => !q || c.id.toLowerCase().startsWith(q) || c.group.toLowerCase().includes(q) || c.alg.toLowerCase().includes(qa));
  const kn = all.filter(c => db.known[c.set + c.id]).length; $('lrn').textContent = `Đã thuộc ${kn}/${all.length}`; let g = '', h = '', open = false;
  shown.forEach((c, i) => { if (c.group !== g) { g = c.group; h += `${open ? '</div>' : ''}<h2>${g}</h2><div class="grid">`; open = true; } h += `<button type="button" class="alg" data-i="${i}">${svgOf(c.set, c)}<span><b>${c.set} ${c.id}<span class="star" data-k="${c.set + c.id}">${db.known[c.set + c.id] ? 'Đã thuộc' : 'Đánh dấu'}</span></b><code>${esc(c.alg)}</code></span></button>`; });
  $('algs').innerHTML = shown.length ? h + '</div>' : '<p>Không có thế nào khớp.</p>'; if (shown.length) demo(['', shown[0].alg, 'i'], $$('.alg')[0]); else load({ steps: [] });
}
$('sets').onclick = e => { const s = e.target.dataset.s; if (s) { set = s; algs(); } }; $('q').oninput = () => algs();
$('algs').onclick = e => { const k = e.target.dataset.k, b = e.target.closest('.alg'); if (k) { db.known[k] ? delete db.known[k] : db.known[k] = 1; save(); e.target.textContent = db.known[k] ? 'Đã thuộc' : 'Đánh dấu'; const all = SETS[set](); $('lrn').textContent = `Đã thuộc ${all.filter(c => db.known[c.set + c.id]).length}/${all.length}`; return; } if (b) { demo(['', shown[+b.dataset.i].alg, 'i'], b); play(); } };

// ---- Mục Luyện tập
let tm = 'time', tst = 'idle', t0 = 0, raf = 0, iv = 0, scr = '', hold = 0, ev = db.ev || '3', cset = 'PLL', qc = null; $('ev').value = ev; $('insp').checked = !!db.insp;
function randMoves(n, len) { const F = n === 2 ? 'RUF' : 'RUFLDB', o = []; let p = '', pp = ''; const ax = { R: 0, L: 0, U: 1, D: 1, F: 2, B: 2 }; while (o.length < len) { const f = F[Math.random() * F.length | 0]; if (f === p || (ax[f] === ax[p] && ax[f] === ax[pp])) continue; pp = p; p = f; o.push(f + (n > 3 && 'RUF'.includes(f) && Math.random() < .5 ? 'w' : '') + ['', "'", '2'][Math.random() * 3 | 0]); } return o; }
async function newScr() { const n = +ev; scr = '…'; $('scramble').textContent = n === 3 ? 'Đang xáo ngẫu nhiên…' : ''; const my = newScr.t = Math.random(); let a; if (n === 3) try { a = RAW(await ask('')); } catch (e) { } if (my !== newScr.t) return; a = a || randMoves(n, { 2: 9, 3: 22, 4: 42, 5: 60 }[n]); scr = a.join(' '); $('scramble').textContent = scr; if (view === 'luyen-tap' && tm === 'time') { load({ n, pre: a, steps: [] }); } }
const list = () => db.solves[ev] = db.solves[ev] || [], val = s => s.p === 'DNF' ? Infinity : s.t + (s.p === '+2' ? 2000 : 0);
const fmt = ms => ms === Infinity ? 'DNF' : ms == null ? '–' : ms < 60000 ? (Math.floor(ms / 10) / 100).toFixed(2) : `${ms / 60000 | 0}:${(Math.floor(ms / 10) % 6000 / 100).toFixed(2).padStart(5, '0')}`;
const avg = a => { const s = a.map(val).sort((x, y) => x - y).slice(1, -1); return s.reduce((x, y) => x + y, 0) / s.length; };
const ao = (l, n) => l.length < n ? null : avg(l.slice(-n)); const bestAo = (l, n) => { let b = null; for (let i = n; i <= l.length; i++) { const v = avg(l.slice(i - n, i)); if (b === null || v < b) b = v; } return b; };
function stats() {
  const l = list(), v = l.map(val), f = v.filter(x => x < Infinity);
  $('stats').innerHTML = [['Tốt nhất', v.length ? Math.min(...v) : null], ['TB 5 lượt', ao(l, 5)], ['TB 12 lượt', ao(l, 12)], ['TB 5 tốt nhất', bestAo(l, 5)]].map(([n, x]) => `<div><b>${fmt(x)}</b>${n}</div>`).join('');
  const w = $('chart').clientWidth || 300, d = l.slice(-50).map(val).filter(x => x < Infinity); $('chart').style.display = d.length > 1 ? '' : 'none';
  if (d.length > 1) { const mx = Math.max(...d), mn = Math.min(...d), X = i => 8 + i / (d.length - 1) * (w - 70), Y = x => 12 + (mx - x) / (mx - mn || 1) * 82; $('chart').innerHTML = `<polyline points="${d.map((x, i) => X(i) + ',' + Y(x)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2"/><circle cx="${X(d.length - 1)}" cy="${Y(d[d.length - 1])}" r="5" fill="var(--red)"/><text x="${w - 54}" y="${Y(d[d.length - 1]) + 5}" fill="var(--ink)" font-size="14" font-weight="600">${fmt(d[d.length - 1])}</text>`; }
  $('hist').innerHTML = l.length ? l.map((s, i) => [s, i]).slice(-30).reverse().map(([s, i]) => `<div class="sv"><b title="${esc(s.s)}">${i + 1}. ${fmt(val(s))}</b><button type="button" data-h="${i}" data-a="+2" aria-pressed="${s.p === '+2'}">+2</button><button type="button" data-h="${i}" data-a="DNF" aria-pressed="${s.p === 'DNF'}">DNF</button><button type="button" data-h="${i}" data-a="x">Xóa</button></div>`).join('') : '<p>Chưa có lượt nào. Kết quả được lưu trên máy này.</p>';
}
$('hist').onclick = e => { const d = e.target.dataset; if (d.h === undefined) return; const l = list(), s = l[+d.h]; if (d.a === 'x') l.splice(+d.h, 1); else s.p = s.p === d.a ? '' : d.a; save(); stats(); };
const HT = 'Giữ rồi thả để bắt đầu.<span class="kb"> Hoặc dùng phím cách.</span>';
function pcls(c) { $('pad').className = c; } function tStop() { cancelAnimationFrame(raf); clearInterval(iv); clearTimeout(hold); tst = 'idle'; pcls(''); $('padh').innerHTML = HT; }
let pen = '';
function down() {
  if (tst === 'run') { const t = performance.now() - t0; Sfx.stop(); tStop(); tst = 'cool'; setTimeout(() => { if (tst === 'cool') tst = 'idle'; }, 400); $('clock').textContent = fmt(t); list().push({ t: Math.round(t), s: scr, p: pen, d: Date.now() }); save(); stats(); newScr(); return; }
  if (tst === 'idle' && $('insp').checked) { tst = 'pre'; return; }
  if (tst === 'idle' || tst === 'insp') { const was = tst; tst = 'hold'; down.was = was; pcls('hold'); hold = setTimeout(() => { tst = 'rdy'; pcls('rdy'); Sfx.ready(); }, 300); }
}
function up() {
  if (tst === 'pre') { tst = 'insp'; pen = ''; const s = performance.now(); let lt = 99; const f = () => { const r = 15 - (performance.now() - s) / 1000; pen = r < -2 ? 'DNF' : r < 0 ? '+2' : ''; if ((r <= 7 && lt > 7) || (r <= 3 && lt > 3)) Sfx.tick(); lt = r; if (tst !== 'run') $('clock').textContent = r > 0 ? Math.ceil(r) : pen; }; f(); iv = setInterval(f, 100); $('padh').textContent = 'Đang quan sát. Giữ rồi thả để bắt đầu.'; return; }
  if (tst === 'hold') { clearTimeout(hold); tst = down.was; pcls(''); return; }
  if (tst === 'rdy') { clearInterval(iv); if (!$('insp').checked) pen = ''; tst = 'run'; t0 = performance.now(); pcls(''); $('padh').textContent = 'Chạm để dừng'; const f = () => { if (tst !== 'run') return; $('clock').textContent = fmt(performance.now() - t0); raf = requestAnimationFrame(f); }; f(); }
}
$('pad').addEventListener('pointerdown', e => { $('pad').setPointerCapture(e.pointerId); down(); }); $('pad').addEventListener('pointerup', up); $('pad').addEventListener('pointercancel', () => { if (tst === 'hold' || tst === 'rdy') { clearTimeout(hold); tst = down.was; pcls(''); } }); $('pad').oncontextmenu = e => e.preventDefault();
$('ev').onchange = e => { ev = db.ev = e.target.value; save(); tStop(); stats(); newScr(); }; $('insp').onchange = e => { db.insp = e.target.checked; save(); tStop(); $('clock').textContent = '0.00'; }; $('b-nscr').onclick = () => newScr();
function train() { segs($('tmode'), { time: 'Bấm giờ', case: 'Đố thế' }, tm, 't'); $('t-time').hidden = tm !== 'time'; $('t-case').hidden = tm === 'time'; if (tm === 'time') { stats(); newScr(); } else quiz(); }
$('tmode').onclick = e => { const t = e.target.dataset.t; if (t) { tm = t; tStop(); train(); } };
function quiz() {
  segs($('cset'), LBL, cset, 's'); const all = SETS[cset](), w = all.map(c => qc && c.id === qc.id && c.set === qc.set ? 0 : db.wt[c.set + c.id] || 2); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < all.length - 1) i++;
  qc = all[i]; const y = ['', 'y', 'y2', "y'"][Math.random() * 4 | 0]; load({ pre: ['z2', ...(qc.set === 'F2L' || !y ? [] : [y]), ...Core.invert(qc.alg)], steps: [] });
  let opt = ''; if (qc.set === 'PLL') { const o = Algs.PLL.filter(c => c.id !== qc.id).sort(() => Math.random() - .5).slice(0, 3).concat(qc).sort(() => Math.random() - .5); opt = `<h2>Đây là PLL nào?</h2><div class="big">${o.map(c => `<button type="button" data-o="${c.id}">${c.id}</button>`).join('')}</div>`; }
  $('qbox').innerHTML = `${opt}<div class="big"><button type="button" class="pri" data-o="?">Mở đáp án</button></div><div id="ans"></div>`;
}
$('cset').onclick = e => { const s = e.target.dataset.s; if (s) { cset = s; quiz(); } };
$('qbox').onclick = e => {
  const d = e.target.dataset; if (d.r) { const k = qc.set + qc.id, w = db.wt[k] || 2; db.wt[k] = d.r === '1' ? Math.max(.5, w / 2) : Math.min(12, w * 2); save(); return quiz(); }
  if (!d.o) return; $$('[data-o]').forEach(b => b.disabled = true); if (d.o !== '?') d.o === qc.id ? Sfx.right() : Sfx.wrong(); const say = d.o === '?' ? '' : d.o === qc.id ? 'Đúng rồi. ' : `Chưa đúng, bạn chọn ${esc(d.o)}. `;
  $('ans').innerHTML = `<h2>${say}${qc.set} ${qc.id}</h2><p>${esc(qc.group)}</p><p><code>${esc(qc.alg)}</code></p><div class="big"><button type="button" class="pri" data-r="1">Tôi nhớ</button><button type="button" data-r="0">Tôi quên</button></div>`; demoQ();
};
function demoQ() { load({ pre: [...P.pre], steps: [{ alg: RAW(qc.alg) }] }); }

// ---- Mục Chơi
let pn = 3, hist = [], mixed = false;
function playView() { segs($('sizes'), { 2: '2×2', 3: '3×3', 4: '4×4', 5: '5×5', 6: '6×6', 7: '7×7' }, String(pn), 'n'); $('keys').innerHTML = [...'RLUDFB'].flatMap(f => [f, f + "'"]).concat(pn > 3 ? [...'RLUDFB'].flatMap(f => ['2' + f, '2' + f + "'"]) : pn === 3 ? ['M', "M'", 'E', "E'", 'S', "S'"] : []).map(t => `<button type="button" data-t="${t}">${t}</button>`).join(''); load({ n: pn, pre: hist, steps: [] }); Stage.free = true; }
const did = t => { hist.push(t); if (mixed && Stage.solved()) Sfx.win(); $('pl-msg').textContent = mixed && Stage.solved() ? `Giải xong! Bạn dùng ${hist.length - mixed} nước.` : ''; if (mixed && Stage.solved()) mixed = false; };
const mvp = async t => { await Stage.turn(t, 180); did(t); };
Stage.onTurn = did; $('sizes').onclick = e => { const n = e.target.dataset.n; if (n) { pn = +n; hist = []; mixed = false; $('pl-msg').textContent = ''; playView(); } };
$('keys').onclick = e => { const t = e.target.dataset.t; if (t) mvp(t); };
$('b-mix').onclick = () => { hist = randMoves(pn, pn * 12 - 12); mixed = hist.length; $('pl-msg').textContent = ''; playView(); };
$('b-undo').onclick = () => { if (Stage.busy || !hist.length || (mixed && hist.length <= mixed)) return; Stage.turn(Core.inv1(hist.pop()), 150); };
$('b-reset').onclick = () => { hist = []; mixed = false; $('pl-msg').textContent = ''; playView(); };
addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'checkbox' && e.target.type !== 'range') return; if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (view === 'luyen-tap' && tm === 'time' && (e.code === 'Space' || tst === 'run')) { e.preventDefault(); if (!e.repeat) down(); return; }
  if (view === 'choi') { const k = e.key.toUpperCase(); if (/^[RLUDFBMES]$/.test(k) && (pn > 2 || !/[MES]/.test(k))) mvp(k + (e.shiftKey ? "'" : '')); return; }
  if (e.target.tagName === 'BUTTON' || !P.mv.length) return; if (e.key === 'ArrowRight') { stop(); step(1); } else if (e.key === 'ArrowLeft') { stop(); step(-1); } else if (e.code === 'Space') { e.preventDefault(); play(); }
});
addEventListener('keyup', e => { if (view === 'luyen-tap' && tm === 'time' && e.code === 'Space') { e.preventDefault(); up(); } });

// ---- Khởi động
if (db.cube) try { const s = Core.fromStr(db.cube); if (!Core.check(s) && !Core.isSolved(s)) { cube = s; route0(); } } catch (e) { }
function route0() { if (!location.hash || location.hash === '#giai') solve(); }
route();
try { if (sessionStorage.getItem('scan') && view === 'giai') { sessionStorage.removeItem('scan'); sol = null; idle(); $('in-msg').textContent = 'Nếu bạn vừa cho phép camera, bấm "Mở camera quét khối" lần nữa.'; } } catch (e) { }
setTimeout(() => { ask('init').catch(() => { }); }, 1200);
}
