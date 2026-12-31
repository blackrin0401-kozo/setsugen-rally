// 効果音と、このゲームのために書いた曲(ヨナ抜き音階)
const Snd = {
  ac: null, sfx: true, music: true, playing: false, step: 0, next: 0, fast: false,
  wake() {
    try {
      if (!this.ac) { this.ac = new (window.AudioContext || webkitAudioContext)(); this.out = this.ac.createDynamicsCompressor(); this.out.connect(this.ac.destination); setInterval(() => this.tick(), 60); }
      if (this.ac.state !== 'running') this.ac.resume().catch(() => {});
    } catch (e) {}
  },
  tone(f, t, d, v, type = 'triangle', to) {
    const o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .02);
  },
  fx(name, n = 0) {
    if (!this.ac || !this.sfx || this.ac.state !== 'running') return;
    const t = this.ac.currentTime, T = (...a) => this.tone(...a);
    if (name === 'move') T(420, t, .05, .05, 'square');
    if (name === 'turn') T(560, t, .08, .08, 'triangle', 760);
    if (name === 'land') T(170, t, .1, .22, 'sine', 80);
    if (name === 'pop') { const b = 392 * 2 ** (Math.min(n - 1, 10) * 2 / 12); [1, 1.25, 1.5, 2].forEach((m, i) => T(b * m, t + i * .055, .24, .16)); }
    if (name === 'send') T(300, t, .3, .1, 'sawtooth', 1200);
    if (name === 'burnt') for (let i = 0; i < 4; i++) T(130 - i * 12, t + i * .05, .14, .24, 'square', 55);
    if (name === 'tea') [880, 1108, 1318, 1760].forEach((f, i) => T(f, t + i * .07, .4, .1, 'sine'));
    if (name === 'win') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => T(f, t + i * .13, .3, .17));
    if (name === 'lose') [440, 392, 330, 262].forEach((f, i) => T(f, t + i * .2, .4, .15));
  },
  // 数字は音階の段(0=ニ 1=ホ 2=ト 3=イ 4=ロ, 5で1オクターブ上), -は休み
  mel: '7-56 5-3- 4-53 2--- 3-35 6-5- 78-6 5--- 9-87 6-7- 5-65 3-4- 2-34 5-73 4-32 0---'.replace(/ /g, ''),
  bas: '0303 2525 1414 0303 3636 2525 1414 0303'.replace(/ /g, ''),
  tick() {
    if (!this.playing || !this.music || this.ac.state !== 'running') { this.next = 0; return; }
    const N5 = [293.66, 329.63, 392, 440, 493.88], f = d => N5[d % 5] * 2 ** (d / 5 | 0), now = this.ac.currentTime;
    if (this.next < now) this.next = now + .05;
    while (this.next < now + .2) {
      const s = this.step++, m = this.mel[s % 64], e = this.fast ? .15 : .2;
      if (m !== '-') { this.tone(f(+m), this.next, e * 1.8, .075); this.tone(f(+m) * 2, this.next, e * .7, .02, 'square'); }
      if (s % 2 === 0) this.tone(f(+this.bas[(s >> 1) % 32]) / 4, this.next, e * 1.6, .13);
      if (s % 4 === 2) this.tone(1900, this.next, .03, .025, 'square');
      if (s % 8 === 0) this.tone(110, this.next, .12, .16, 'sine', 50);
      this.next += e;
    }
  }
};
