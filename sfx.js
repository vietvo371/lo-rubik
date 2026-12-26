// Âm thanh tổng hợp bằng Web Audio, không dùng file ngoài
const Sfx = (() => {
  let ac = null, out, noise, on = true;
  const init = () => { if (ac) { if (ac.state === 'suspended') ac.resume(); return true; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; } out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .55; out.connect(g).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return true; };
  addEventListener('pointerdown', () => on && init(), { capture: true }); addEventListener('keydown', () => on && init(), { capture: true });
  const env = (t, a, v, d) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(out); return g; };
  const hiss = (t, f, q, v, a, d, to) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d); s.connect(b).connect(env(t, a, v, d)); s.start(t, Math.random() * .5); s.stop(t + a + d + .05); };
  const tone = (t, f, v, d, type = 'sine', to) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.connect(env(t, .004, v, d)); o.start(t); o.stop(t + d + .05); };
  const go = f => (...a) => { if (on && init() && ac.state !== 'closed') try { f(ac.currentTime + .005, ...a); } catch (e) { } };
  const r = k => 1 + (Math.random() - .5) * k;
  return {
    set on(v) { on = v; }, get on() { return on; }, get state() { return ac && ac.state; },
    // nhựa trượt trong lúc xoay rồi "cạch" khi lớp vào khớp
    turn: go((t, sec = .25) => { const s = Math.min(1.2, sec); hiss(t, 1500 * r(.2), 1.2, .07, s * .4, s * .55, 2600); clack(t + sec * .93, 1); }),
    clack: go(t => clack(t, .9)),
    face: go(t => { tone(t, 660, .16, .12, 'triangle'); tone(t + .08, 990, .18, .22, 'triangle'); }),
    step: go(t => { tone(t, 784, .13, .18, 'triangle'); tone(t + .1, 1047, .15, .35, 'triangle'); }),
    win: go(t => [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * .1, f, .17, i === 4 ? .9 : .3, 'triangle'); tone(t + i * .1, f * 2, .04, .3); })),
    ready: go(t => tone(t, 880, .14, .1, 'triangle')), stop: go(t => { tone(t, 1175, .16, .1, 'triangle'); tone(t + .07, 880, .14, .2, 'triangle'); }), tick: go(t => tone(t, 1000, .1, .05, 'square')),
    right: go(t => { tone(t, 880, .14, .1, 'triangle'); tone(t + .08, 1320, .14, .25, 'triangle'); }), wrong: go(t => tone(t, 220, .18, .28, 'triangle', 150))
  };
  function clack(t, v) { hiss(t, 3400 * r(.25), 2.5, .5 * v, .001, .028); hiss(t + .008, 1300 * r(.2), 1.8, .35 * v, .001, .045); tone(t, 190 * r(.2), .16 * v, .05, 'sine', 110); }
})();
