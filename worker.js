// Tìm lời giải ngắn (thuật toán hai pha Kociemba, thư viện cubejs, giấy phép MIT)
importScripts('vendor/cube.js', 'vendor/solve.js');
let ready = false;
onmessage = e => {
  if (!ready) { Cube.initSolver(); ready = true; }
  const { id, s } = e.data;
  postMessage({ id, r: s === 'init' ? 'ok' : s ? Cube.fromString(s).solve() : Cube.scramble() });
};
