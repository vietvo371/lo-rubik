// Khối 3D (Three.js): hiển thị mọi cỡ N, xoay lớp có hoạt ảnh, mũi tên chỉ nước kế tiếp, vuốt để xoay.
const HEX = ['#f7f6f0', '#c41e2a', '#009b48', '#ffd500', '#ff6a13', '#0a50c8', '#4a473d'];
const Stage = (() => {
  const cv = document.getElementById('gl'), box = document.getElementById('view3d');
  let R, scene, cam, root, pivot, arrow, cubies = [], N = 3, dirty = true, anim = null, queue = [], yaw = -.6, pitch = .5, ok = true, onTurn = null, onStart = null, onSnap = null, free = false;
  const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { ok = false; }
  if (!ok) { box.insertAdjacentHTML('beforeend', '<p style="position:absolute;inset:40% 20px auto;text-align:center;max-width:none">Trình duyệt này không vẽ được khối 3D. Các bước giải vẫn hiện bên cạnh.</p>'); }
  const V = a => new THREE.Vector3(...a);
  const rr = (s, r) => { const h = s / 2, p = new THREE.Shape(); p.moveTo(-h + r, -h); p.lineTo(h - r, -h); p.quadraticCurveTo(h, -h, h, -h + r); p.lineTo(h, h - r); p.quadraticCurveTo(h, h, h - r, h); p.lineTo(-h + r, h); p.quadraticCurveTo(-h, h, -h, h - r); p.lineTo(-h, -h + r); p.quadraticCurveTo(-h, -h, -h + r, -h); return p; };
  let gBody, gSt, mBody, mats, dims, foc = null;
  if (ok) {
    R.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 1, .1, 100); root = new THREE.Group(); pivot = new THREE.Group(); root.add(pivot); scene.add(root);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c890, .8)); const l = new THREE.DirectionalLight(0xffffff, .5); l.position.set(-3, 6, 7); scene.add(l);
    gBody = new THREE.ExtrudeGeometry(rr(.86, .08), { depth: .86, bevelEnabled: true, bevelSize: .065, bevelThickness: .065, bevelSegments: 3, curveSegments: 5 }); gBody.translate(0, 0, -.43);
    gSt = new THREE.ExtrudeGeometry(rr(.8, .13), { depth: .012, bevelEnabled: true, bevelSize: .02, bevelThickness: .012, bevelSegments: 2, curveSegments: 6 });
    mBody = new THREE.MeshPhongMaterial({ color: 0x15140f, shininess: 40, specular: 0x333333 });
    mats = HEX.map(h => new THREE.MeshPhongMaterial({ color: new THREE.Color(h).convertSRGBToLinear(), shininess: 60, specular: 0x222222 }));
    dims = HEX.map(h => new THREE.MeshPhongMaterial({ color: new THREE.Color(h).lerp(new THREE.Color('#77705c'), .72).convertSRGBToLinear(), shininess: 20, specular: 0x111111 }));
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 8, 64, 64, 64); gr.addColorStop(0, 'rgba(60,40,0,.5)'); gr.addColorStop(1, 'rgba(60,40,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = -2.7; scene.add(sh);
    new ResizeObserver(size).observe(box);
  }
  function size() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; const d = Math.max(1, 1 / cam.aspect) * 10.6; cam.position.set(0, 0, d); cam.lookAt(0, -.12, 0); cam.updateProjectionMatrix(); dirty = true; }
  const h = () => (N - 1) / 2;
  function build(n) {
    N = n; if (!ok) return; for (const c of cubies) root.remove(c), pivot.remove(c); cubies = [];
    const k = h();
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
      if ([x, y, z].every(v => v > 0 && v < N - 1)) continue;
      const g = new THREE.Group(); g.add(new THREE.Mesh(gBody, mBody)); g.userData.home = [x - k, y - k, z - k];
      [[x === N - 1, [1, 0, 0], 1], [x === 0, [-1, 0, 0], 4], [y === N - 1, [0, 1, 0], 0], [y === 0, [0, -1, 0], 3], [z === N - 1, [0, 0, 1], 2], [z === 0, [0, 0, -1], 5]].forEach(([on, n, c]) => {
        if (!on) return; const m = new THREE.Mesh(gSt, mats[c]); m.quaternion.setFromUnitVectors(V([0, 0, 1]), V(n)); m.position.copy(V(n)).multiplyScalar(.49); m.userData = { n, c, st: 1 }; g.add(m);
      });
      cubies.push(g); root.add(g);
    }
    root.scale.setScalar(3 / N * (N === 2 ? .86 : 1));
  }
  const IDX = new Map(Core.POS.map((o, i) => [o.p.join() + '|' + o.n.join(), i]));
  function reset(n = 3, state) { // state: 54 màu (chỉ 3×3) hoặc bỏ trống = đã giải
    finish(true); if (n !== N || !cubies.length) build(n);
    if (!ok) return;
    for (const g of cubies) {
      g.position.set(...g.userData.home); g.quaternion.set(0, 0, 0, 1);
      for (const m of g.children) if (m.userData.st) { const i = N === 3 ? IDX.get(g.userData.home.join() + '|' + m.userData.n.join()) : -1; m.material = mats[state && i >= 0 ? state[i] : m.userData.c]; m.userData.col = state && i >= 0 ? state[i] : m.userData.c; }
    }
    hint(null); tint(); dirty = true;
  }
  // Làm nổi các mảnh có bộ màu trong ks, làm mờ phần còn lại (tâm luôn rõ)
  function tint() { if (!ok) return; for (const g of cubies) { const st = g.children.filter(m => m.userData.st), k = st.map(m => m.userData.col).sort().join(''), on = !foc || k.length < 2 || foc.includes(k); for (const m of st) m.material = (on ? mats : dims)[m.userData.col]; } dirty = true; }
  function focus(ks) { foc = ks && ks.length ? ks : null; tint(); }
  const snap = g => { const k = h(); ['x', 'y', 'z'].forEach(a => g.position[a] = Math.round((g.position[a] + k)) - k); const m = new THREE.Matrix4().makeRotationFromQuaternion(g.quaternion); m.elements.forEach((v, i) => m.elements[i] = Math.round(v)); g.quaternion.setFromRotationMatrix(m); };
  const pick = m => cubies.filter(g => { const l = Math.round(g.position.getComponent(m.axis) + h()); return l >= m.lo && l <= m.hi; });
  function bake(m, gs) { const q = new THREE.Quaternion().setFromAxisAngle(V(AX[m.axis]), m.q * Math.PI / 2); for (const g of gs) { root.add(g); g.position.applyQuaternion(q); g.quaternion.premultiply(q); snap(g); } pivot.rotation.set(0, 0, 0); }
  function now(alg) { if (!ok) return; for (const t of Array.isArray(alg) ? alg : Core.split(alg)) { const m = Core.parse(t, N); if (m) bake(m, pick(m)); } dirty = true; }
  function turn(t, ms = 260) { const m = Core.parse(t, N); if (!m) return Promise.resolve(); if (!ok) return Promise.resolve(); return new Promise(r => { queue.push({ m, ms: still ? 1 : ms * (Math.abs(m.q) === 2 ? 1.4 : 1), r }); dirty = true; }); }
  function begin(j) { hint(null); j.gs = pick(j.m); for (const g of j.gs) pivot.add(g); j.t0 = performance.now(); anim = j; onStart && onStart(j.ms / 1000); }
  function finish(all) { if (anim) { const a = anim; anim = null; bake(a.m, a.gs); a.r && a.r(); } if (all) { for (const j of queue) { bake(j.m, pick(j.m)); j.r && j.r(); } queue = []; } if (drag && drag.gs) { bake({ axis: drag.axis, q: 0 }, drag.gs); drag = null; } }
  function hint(t) { // mũi tên cong quanh lớp sắp xoay
    if (arrow) { root.remove(arrow); arrow = null; dirty = true; } if (!t || !ok) return; const m = Core.parse(t, N); if (!m) return;
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0xff2bd6 }), rad = N * .8, a = 1.35;
    g.add(new THREE.Mesh(new THREE.TorusGeometry(rad, .055 * N / 3, 8, 40, a), mat)); const s = Math.sign(m.q), c = new THREE.Mesh(new THREE.ConeGeometry(.17 * N / 3, .42 * N / 3, 16), mat), e = s > 0 ? a : 0; c.position.set(Math.cos(e) * rad, Math.sin(e) * rad, 0); c.rotation.z = e + (s > 0 ? 0 : Math.PI); g.add(c);
    const w = new THREE.Group(); g.rotation.z = -a / 2 + (m.axis === 2 ? Math.PI / 4 : m.axis === 0 ? Math.PI * .75 : -Math.PI / 4 - Math.PI / 12); w.add(g);
    if (m.axis === 0) w.rotation.y = Math.PI / 2; if (m.axis === 1) w.rotation.x = -Math.PI / 2;
    const L = (m.lo + m.hi) / 2 - h(); w.position.setComponent(m.axis, L); root.add(w); arrow = w; dirty = true;
  }
  function solved() { const f = {}; for (const g of cubies) for (const m of g.children) if (m.userData.st) { const n = V(m.userData.n).applyQuaternion(g.quaternion), k = [n.x, n.y, n.z].map(Math.round).join(); if (f[k] === undefined) f[k] = m.userData.col; else if (f[k] !== m.userData.col) return false; } return true; }
  // ---- vuốt
  let drag = null; const ray = ok && new THREE.Raycaster();
  const ndc = e => { const b = cv.getBoundingClientRect(); return new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
  cv.addEventListener('pointerdown', e => {
    if (!ok || drag) return; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (free && !anim && !queue.length) { ray.setFromCamera(ndc(e), cam); const hit = ray.intersectObjects(cubies, true)[0]; if (hit) { const p = root.worldToLocal(hit.point.clone()), a = [Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)], i = a.indexOf(Math.max(...a)), n = [0, 0, 0]; n[i] = Math.sign(p.getComponent(i)); drag.n = n; drag.i = i; const c = hit.object.parent.position; drag.c = c.clone(); drag.p = p; } }
  });
  const scr = v => { const p = root.localToWorld(v.clone()).project(cam), b = cv.getBoundingClientRect(); return [p.x * b.width / 2, -p.y * b.height / 2]; };
  cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.n) { yaw += dx * .008; pitch = Math.max(-1.35, Math.min(1.35, pitch + dy * .008)); drag.x = e.clientX; drag.y = e.clientY; dirty = true; return; }
    if (drag.axis === undefined) {
      if (Math.hypot(dx, dy) < 9) return; let best = 0;
      for (let a = 0; a < 3; a++) if (a !== drag.i) { // trục a: hướng tiếp tuyến = a × vị trí
        const t = V(AX[a]).cross(V(drag.n)), o = scr(drag.p), q = scr(drag.p.clone().add(t)), v = [q[0] - o[0], q[1] - o[1]], l = Math.hypot(...v), d = (dx * v[0] + dy * v[1]) / l;
        if (Math.abs(d) > Math.abs(best)) { best = d; drag.axis = a; drag.v = v.map(x => x / l); drag.l = l; }
      }
      const L = Math.round(drag.c.getComponent(drag.axis) + h()); drag.m = { axis: drag.axis, lo: L, hi: L }; drag.gs = pick(drag.m); for (const g of drag.gs) pivot.add(g);
    }
    drag.ang = (dx * drag.v[0] + dy * drag.v[1]) / drag.l / (N / 2) * 1.0; pivot.quaternion.setFromAxisAngle(V(AX[drag.axis]), drag.ang); dirty = true;
  });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.gs) return; let q = Math.round(d.ang / (Math.PI / 2)); if (!q && Math.abs(d.ang) > .3) q = Math.sign(d.ang); bake({ axis: d.axis, q }, d.gs); dirty = true; q = ((q % 4) + 4) % 4; if (q) { onSnap && onSnap(); const L = d.m.lo; onTurn && onTurn(token(d.axis, L, q)); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function token(axis, L, q) { const hiF = 'RUF'[axis], loF = 'LDB'[axis], top = N - 1 - L; const side = top <= L ? 1 : -1, near = side > 0 ? top : L; const cw = side > 0 ? q === 3 : q === 1; return (near ? near + 1 : '') + (side > 0 ? hiF : loF) + (q === 2 ? '2' : cw ? '' : "'"); }
  function frame(t) {
    if (!anim && queue.length) begin(queue.shift());
    if (anim) { const k = Math.min(1, (t - anim.t0) / anim.ms), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2; pivot.quaternion.setFromAxisAngle(V(AX[anim.m.axis]), Math.max(0, e) * anim.m.q * Math.PI / 2); dirty = true; if (k >= 1) finish(); }
    if (dirty && !box.hidden) { root.rotation.set(pitch, yaw, 0, 'XYZ'); R.render(scene, cam); dirty = false; }
    requestAnimationFrame(frame);
  }
  if (ok) { build(3); reset(3); size(); requestAnimationFrame(frame); }
  return { focus, reset, now, turn, hint, solved, finish: () => finish(true), view(y = -.6, p = .5) { yaw = y; pitch = p; dirty = true; }, set free(v) { free = v; }, set onTurn(f) { onTurn = f; }, set onStart(f) { onStart = f; }, set onSnap(f) { onSnap = f; }, get N() { return N; }, get busy() { return !!anim || queue.length > 0; }, get ok() { return ok; } };
})();
