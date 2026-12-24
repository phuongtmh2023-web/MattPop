// Âm thanh: nhạc nền, tiếng môi trường lặp liền mạch và hiệu ứng. Bản thu CC0 nằm trong snd/, tiếng phím bấm tự tổng hợp.
export const sound = { on: () => true, tick() {}, scene() {} };
let ac, master, fx, bed, music;
const buf = {}, loops = {}, FILES = ['wind', 'birds', 'rain', 'fire', 'deep', 'bubbles', 'site', 'water', 'motor', 'thunder', 'gas', 'bell', 'pop', 'ok', 'drop', 'thud', 'whoosh', 'items'];
const SONG = { sky: 0.2, land: 0.15, sea: 0.42 }; // mỗi bài thu to nhỏ khác nhau nên phải cân lại

// Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm lần đầu
function wake() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 5; master.connect(ac.destination);
      const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(master); return g; }; fx = bus(0.9); bed = bus(1); music = bus(0);
      for (const n of FILES) fetch(`./snd/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => (buf[n] = b)).catch(() => {});
      song(want);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {}
}
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true });
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });

// ---------- nhạc nền: đổi bài thì mờ dần rồi mới sang bài mới ----------
let want = 'sky', now = null, tag = null;
function song(n) {
  want = n; if (!ac || now === n) return; now = n; const old = tag; music.gain.setTargetAtTime(0, ac.currentTime, 0.35);
  setTimeout(() => { old?.pause(); if (now !== n) return; const a = (tag = new Audio(`./snd/m-${n}.mp3`)); a.loop = true; ac.createMediaElementSource(a).connect(music); a.play().catch(() => {}); music.gain.cancelScheduledValues(ac.currentTime); music.gain.setTargetAtTime(SONG[n], ac.currentTime, 1.2); }, old ? 900 : 0);
}

// ---------- tiếng lặp: gọi mỗi khung hình với độ to, độ sáng (Hz) và cao độ mong muốn ----------
export function noise(n, g, f = 20000, _, rate = 1) {
  let o = loops[n]; if (!ac || (!o && g <= 0.001) || !buf[n]) return;
  if (!o) { o = loops[n] = { s: ac.createBufferSource(), f: ac.createBiquadFilter(), g: ac.createGain(), v: -1, c: 0, r: 0 }; o.s.buffer = buf[n]; o.s.loop = true; o.s.loopStart = 0.03; o.s.loopEnd = buf[n].duration - 0.03; o.f.type = 'lowpass'; o.g.gain.value = 0; o.s.connect(o.f).connect(o.g).connect(bed); o.s.start(); }
  const t = ac.currentTime; if (Math.abs(o.v - g) > 0.004 || (!g && o.v)) { o.v = g; o.g.gain.setTargetAtTime(g, t, 0.2); } if (Math.abs(o.c - f) > 40) { o.c = f; o.f.frequency.setTargetAtTime(Math.min(f, 20000), t, 0.2); } if (Math.abs(o.r - rate) > 0.01) { o.r = rate; o.s.playbackRate.setTargetAtTime(rate, t, 0.15); }
}
let lit = false;
export function burner(on) { // lửa đốt: tiếng phụt gas lúc đầu rồi tiếng lửa gầm
  on = !!on; if (on && !lit) play('gas', 0.35, 0.7); lit = on; noise('fire', on ? 0.95 : 0, 5200, 0, 0.62);
}
function play(n, g = 1, rate = 1, at = 0) {
  if (!buf[n]) return false; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate * (0.97 + Math.random() * 0.06); a.gain.value = g; s.connect(a).connect(fx); s.start(ac.currentTime + at); return true;
}
sound.scene = (n, home) => { song(n); sound.where = home ? 'home' : n; };
let was = null;
sound.tick = () => {
  if (!ac) return; const on = sound.on(); if (on !== was) { was = on; master.disconnect(); if (on) { master.connect(ac.destination); tag?.play().catch(() => {}); } else tag?.pause(); }
  const w = sound.where; noise('birds', w === 'home' ? 0.35 : w === 'land' ? 0.5 : w === 'sky' ? 0.22 * (sound.calm ?? 1) : 0); noise('site', w === 'land' ? 0.3 : 0); noise('deep', w === 'sea' ? 0.7 : 0); noise('bubbles', w === 'sea' ? 0.12 : 0); noise('water', w === 'land' ? 0.35 : w === 'home' ? 0.12 : 0);
};

export function sfx(kind, k = 1) {
  if (!sound.on()) return; wake(); if (!ac) return;
  try {
    const tone = (f, t, d, type = 'sine', g = 0.14, to = f) => { const o = ac.createOscillator(), a = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d); a.gain.setValueAtTime(0.0001, s); a.gain.linearRampToValueAtTime(g, s + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(a).connect(fx); o.start(s); o.stop(s + d + 0.02); };
    const R = 0.92 + Math.random() * 0.16;
    if (kind === 'tap') { tone(520 * R, 0, 0.09, 'triangle', 0.1, 700); play('pop', 0.3, 1.2); }
    if (kind === 'glass') { const g = Math.min(0.2, 0.03 + k * 0.022); tone(3900 * R, 0, 0.045, 'sine', g, 3700); tone(6300 * R, 0, 0.03, 'sine', g * 0.6); tone(2150 * R, 0, 0.07, 'triangle', g * 0.5, 2000); }
    if (kind === 'curb') { play('drop', Math.min(0.5, 0.08 + k * 0.05), 1.7); tone(900 * R, 0, 0.05, 'triangle', Math.min(0.12, 0.02 + k * 0.012), 500); }
    if (kind === 'off') tone(520 * R, 0, 0.09, 'triangle', 0.1, 360);
    if (kind === 'ring') { tone(988, 0, 0.12, 'triangle', 0.1); tone(1319, 0.08, 0.3, 'triangle', 0.1); play('bell', 0.35, 1.5); }
    if (kind === 'drop') { play('whoosh', 0.55) || tone(900, 0, 0.35, 'sine', 0.1, 300); }
    if (kind === 'gust') play('whoosh', 0.5, 0.55);
    if (kind === 'hop') { tone(300 * R, 0, 0.16, 'sine', 0.12, 620); play('items', 0.25); }
    if (kind === 'weigh') { play('thud', 0.6, 0.8); play('items', 0.5); tone(660, 0.35, 0.12, 'triangle', 0.08); }
    if (kind === 'land') { play('thud', 0.9, 0.75) || tone(180, 0, 0.16, 'sine', 0.25, 70); play('ok', 0.45, 1, 0.08); }
    if (kind === 'water') { tone(420 * R, 0, 0.16, 'sine', 0.06, 980); tone(260 * R, 0.03, 0.22, 'sine', 0.05, 520); play('pop', 0.4, 0.8); }
    if (kind === 'snap') { play('thud', 1, 0.6); tone(1400, 0, 0.12, 'square', 0.07, 120); tone(90, 0.02, 0.5, 'sawtooth', 0.12, 40); }
    if (kind === 'go') { play('ok', 0.6); tone(330, 0, 0.14, 'triangle', 0.1); tone(495, 0.1, 0.2, 'triangle', 0.1); }
    if (kind === 'thunder') play('thunder', 0.9, 0.95) || tone(70, 0, 1.6, 'sawtooth', 0.1, 30);
    if (kind === 'horn') { tone(392, 0, 0.35, 'square', 0.05); tone(494, 0, 0.35, 'square', 0.05); }
    if (kind === 'bad') { play('drop', 0.5, 0.6); tone(300, 0, 0.22, 'triangle', 0.13, 210); tone(220, 0.18, 0.3, 'triangle', 0.13, 150); }
    if (kind === 'win') { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(f, i * 0.1, 0.4, 'triangle', 0.12); tone(f * 2, i * 0.1, 0.25, 'sine', 0.04); }); play('bell', 0.6, 1, 0.45); }
  } catch {}
}
