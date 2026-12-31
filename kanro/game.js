// 進行・操作・画面
const $ = id => document.getElementById(id), cv = $('cv'), ctx = cv.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const NAMES = ['豆吉', 'お千代', '鉄の丞', '小雪'], RANK = ['のんびり', 'なかなか', '手ごわい'];
const GAUGE = 45;                             // お茶が沸くまでの個数
const store = { get(k) { try { return localStorage.getItem('kanro.' + k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('kanro.' + k, v); } catch (e) {} } };
let W = 0, H = 0, dpr = 1, bg, time = 0, G = null, paused = false;

class Player {
  constructor(game, face, cpu) {
    Object.assign(this, { game, face, cpu, g: new Uint8Array(N), off: new Float32Array(N), sq: new Float32Array(N), st: 'wait', t: .6, v: 0, chain: 0, top: 0, score: 0, inc: 0, sold: 0, gauge: 0, at: 0, q: [], foe: null, pop: null, dropped: false, mood: 'calm', moodT: 0, parts: [], say: null, shake: 0, key: {}, rep: { L: 0, R: 0 } });
    while (this.q.length < 3) this.q.push(game.pair(this.at++));
  }
  feel(m, t = 1.2) { this.mood = m; this.moodT = t; }
  can(x, y, rot) {
    for (const [c, r] of [[x, y], [x + DX[rot], y + DY[rot]]]) {
      const k = Math.ceil(r - 1e-6);
      if (c < 0 || c >= COLS || k >= ROWS || (k >= 0 && this.g[k * COLS + c])) return false;
    }
    return true;
  }
  spawn() {
    if (this.g[HID * COLS + 2]) { this.st = 'dead'; this.feel('hurt', 99); this.game.over(this); return; }
    this.p = this.q.shift(); this.q.push(this.game.pair(this.at++));
    if (this.gauge >= GAUGE) { this.gauge = 0; this.q[0] = [TEA, this.q[0][1]]; }
    Object.assign(this, { x: 2, y: 1, rot: 0, ang: 0, lock: 0, st: 'play', dropped: false, plan: null, aiT: 0, flip: false });
    this.key.D = false;
    if (this.cpu !== null) this.plan = think(this.g, [this.p, this.q[0]], this.game.colors, this.cpu, this.inc > 5 || this.g.filter(Boolean).length > 48);
  }
  move(d) { if (this.st === 'play' && this.can(this.x + d, this.y, this.rot)) { this.x += d; if (this.cpu === null) Snd.fx('move'); return true; } return false; }
  turn(d) {
    if (this.st !== 'play') return;
    const go = (x, y, r) => { if (!this.can(x, y, r)) return false; this.ang = d * (r === (this.rot + 2) % 4 ? 2 : 1); this.x = x; this.y = y; this.rot = r; this.flip = false; if (this.cpu === null) Snd.fx('turn'); return true; };
    const r = (this.rot + d + 4) % 4, up = Math.ceil(this.y - 1e-6) - 1;
    if (go(this.x, this.y, r) || go(this.x - DX[r], this.y, r) || (r === 2 && go(this.x, up, r))) return;
    if (this.flip) { const f = (this.rot + 2) % 4; go(this.x, this.y, f) || go(this.x, up, f); } else this.flip = true;   // 狭い所は2回で上下反転
  }
  drop() { if (this.st !== 'play') return; while (this.can(this.x, this.y + 1, this.rot)) { this.y++; this.score++; } this.land(); }
  land() {
    const y = Math.ceil(this.y - 1e-6), cells = [[this.x, y, this.p[0]], [this.x + DX[this.rot], y + DY[this.rot], this.p[1]]];
    for (const [c, r, k] of cells) if (r >= 0) { this.g[r * COLS + c] = k; this.off[r * COLS + c] = this.y - y; }
    this.chain = 0; this.p = null; this.fall();
  }
  fall() { settle(this.g, this.off); this.v = 3; this.st = 'fall'; }
  update(dt) {
    if ((this.moodT -= dt) < 0 && this.mood !== 'calm') this.mood = 'calm';
    this.shake = Math.max(0, this.shake - dt); if (this.say && (this.say.t += dt) > 1.3) this.say = null;
    for (let i = 0; i < N; i++) if (this.sq[i] > 0) this.sq[i] -= dt;
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 22 * dt; }
    this.parts = this.parts.filter(p => p.t < .7);
    if (this.st === 'play') this.play(dt);
    else if (this.st === 'fall') {
      this.v += 75 * dt; let busy = false, hit = false;
      for (let i = 0; i < N; i++) if (this.off[i] < 0) { this.off[i] += this.v * dt; if (this.off[i] >= 0) { this.off[i] = 0; this.sq[i] = .55; hit = true; } else busy = true; }
      if (hit && !busy) Snd.fx('land');
      if (!busy) this.rest();
    } else if (this.st === 'pop') { if ((this.t -= dt) <= 0) this.sell(); }
    else if (this.st === 'wait') { if ((this.t -= dt) <= 0) this.spawn(); }
  }
  play(dt) {
    let soft = this.key.D;
    if (this.cpu !== null) {
      this.aiT -= dt; const pl = this.plan;
      if (this.aiT <= 0 && !(this.rot === pl.rot && this.x === pl.x)) {
        this.aiT = [.3, .17, .1][this.cpu];
        if (this.rot !== pl.rot) this.turn((pl.rot - this.rot + 4) % 4 === 3 ? -1 : 1); else this.move(Math.sign(pl.x - this.x));
      }
      soft = this.rot === pl.rot && this.x === pl.x && this.cpu > 0;
    } else for (const [k, d] of [['L', -1], ['R', 1]]) if (this.key[k]) { this.rep[k] += dt; while (this.rep[k] > .2) { this.rep[k] -= .045; if (!this.move(d)) { this.rep[k] = Math.min(this.rep[k], .2); break; } } }
    this.ang *= Math.pow(.0000001, dt);
    const sp = soft ? Math.max(this.cpu === null ? 20 : [6, 8, 12][this.cpu], this.game.speed(this)) : this.game.speed(this), ny = this.y + sp * dt;
    if (this.can(this.x, ny, this.rot)) { if (soft && Math.floor(ny) > Math.floor(this.y)) this.score++; this.y = ny; }
    else { this.y = Math.ceil(this.y - 1e-6); this.lock += dt * (soft ? 7 : 1); if (this.lock > .5) this.land(); }
  }
  rest() {                                    // 落ち着いたら判定
    const m = match(this.g);
    if (m) {
      this.chain++; this.top = Math.max(this.top, this.chain); this.pop = m; this.st = 'pop'; this.t = m.tea ? .65 : .5;
      Snd.fx(m.tea ? 'tea' : 'pop', this.chain); return;
    }
    if (this.chain && !this.g.some(Boolean)) { this.send(12); this.score += 2000; this.say = { s: '完売!', t: 0 }; this.feel('joy', 2); }
    if (this.chain >= 3 && this.foe) this.foe.feel('hurt');
    const had = this.chain; this.chain = 0;
    if (!had && this.inc && !this.dropped && !(this.foe && this.foe.chain)) { this.burnt(); return; }
    this.st = 'wait'; this.t = .12;
  }
  sell() {
    const m = this.pop; this.pop = null;
    for (const i of m.cells) {
      if (!calm) for (let k = 0; k < 5; k++) this.parts.push({ x: i % COLS + .5, y: (i / COLS | 0) - HID + .5, vx: (Math.random() - .5) * 9, vy: -Math.random() * 8, t: 0, c: this.g[i] });
      this.g[i] = 0;
    }
    const a = attack(this.chain, m); this.sold += m.n; if (!m.tea) this.gauge = Math.min(GAUGE, this.gauge + m.n);
    this.score += m.n * 10 * this.chain * this.chain + (m.colors - 1) * 50;
    if (this.chain > 1) this.say = { s: this.chain + '連鎖!', t: 0 }; else if (m.tea) this.say = { s: '一服!', t: 0 };
    if (this.chain > 1) this.feel('joy');
    if (a) this.send(a, m.cells[0]);
    this.fall();
  }
  send(n, i = 45) {                           // まず自分の予告を相殺し、残りを相手へ
    if (!this.foe) return;
    const c = Math.min(n, this.inc); this.inc -= c; n -= c; Snd.fx('send');
    this.game.flies.push({ from: this, to: n ? this.foe : this, i, n, t: 0 });
  }
  burnt() {
    let n = Math.min(this.inc, 18); this.inc -= n; this.dropped = true;
    const cols = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5), cnt = Array(COLS).fill(n / COLS | 0);
    for (let k = 0; k < n % COLS; k++) cnt[cols[k]]++;
    for (let c = 0; c < COLS; c++) for (let k = 0; k < cnt[c]; k++) { const r = topRow(this.g, c); if (r < 0) break; this.g[r * COLS + c] = BURNT; this.off[r * COLS + c] = -(r + 2 + k * .15); }
    if (n > 5) { this.shake = .5; this.feel('hurt'); }
    Snd.fx('burnt'); this.v = 6; this.st = 'fall';
  }
}

class Game {
  constructor(mode, rival) {
    this.mode = mode; this.rival = rival; this.colors = 4; this.t = 0; this.seq = []; this.flies = []; this.end = null;
    if (mode === 'cpu') this.ps = [new Player(this, 3, null), new Player(this, rival, rival)];
    else if (mode === 'duo') this.ps = [new Player(this, 3, null), new Player(this, 1, null)];
    else this.ps = [new Player(this, 3, null)];
    if (this.ps[1]) { this.ps[0].foe = this.ps[1]; this.ps[1].foe = this.ps[0]; }
  }
  pair(i) { while (this.seq.length <= i) { const n = this.seq.length < 2 ? 3 : this.colors, r = () => 1 + Math.random() * n | 0; this.seq.push([r(), r()]); } return this.seq[i].slice(); }
  level(p) { return 1 + (p.sold / 40 | 0); }
  speed(p) { return this.mode === 'solo' ? Math.min(16, .9 + (this.level(p) - 1) * .5) : Math.min(8, 1.2 + this.t / 60 * .8); }
  update(dt) {
    this.t += dt;
    if (this.mode === 'solo' && this.level(this.ps[0]) >= 6) this.colors = 5;
    if (!this.end) for (const p of this.ps) p.update(dt);
    for (const f of this.flies) if ((f.t += dt * 2.2) >= 1 && f.n) f.to.inc += f.n;
    this.flies = this.flies.filter(f => f.t < 1);
    Snd.fast = this.ps.some(p => p.cpu === null && [1, 2, 3].some(c => topRow(p.g, c) < 5));
    if (this.end && !this.end.shown && (this.end.t += dt) > 1.1) { this.end.shown = true; result(this); }
  }
  over(loser) {
    if (this.end) return;
    this.end = { loser, t: 0 }; if (loser.foe) loser.foe.feel('joy', 99);
    Snd.playing = false; Snd.fx(loser.foe && (this.mode === 'duo' || loser.cpu !== null) ? 'win' : 'lose');
  }
}

/* ---------- 画面 ---------- */
function size() {
  const r = $('stage').getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2.5); W = r.width; H = r.height;
  cv.width = W * dpr; cv.height = H * dpr; if (W && H) bg = street(W, H, dpr, !G);
}
const label = (s, x, y, px, c = '#43162f', al = 'center', font = '"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif') => { ctx.font = `900 ${px}px ${font}`; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s, x, y); };
const shout = (s, x, y, px) => { ctx.font = `400 ${px}px "Potta One","Zen Maru Gothic",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = px * .2; ctx.strokeStyle = '#43162f'; ctx.strokeText(s, x, y); ctx.fillStyle = '#ffe07a'; ctx.fillText(s, x, y); };

function layout() {                           // 盤の位置 {x,y,c}
  const wide = W > H * .95, two = G.ps.length > 1;
  if (wide) {
    const c = Math.floor(Math.min((H - 66) / 14.1, two ? (W - 40) / 18.4 : (W - 40) / 12)), w = c * 6, y = 56 + c * .95 + Math.max(0, (H - 66 - c * 14.1) / 2), mid = W / 2, gap = c * 2.8;
    if (!two) return { wide, c, b: [{ x: mid - w * .8, y, c }], nx: [{ x: mid + w * .2 + c * 1.9, y: y + c * 1.1 }], face: [{ x: mid + w * .2 + c * 2, y: y + c * 9.6, s: c * 1.25 }], info: { x: mid + w * .2 + c * .7, y: y + c * 5 } };
    return { wide, c, b: [{ x: mid - gap - w, y, c }, { x: mid + gap, y, c }], nx: [{ x: mid - gap + c * 1.25, y: y + c * 1.1 }, { x: mid + gap - c * 1.25, y: y + c * 1.1 }], face: [{ x: mid - c * 1.35, y: y + c * 6.9, s: c * .95 }, { x: mid + c * 1.35, y: y + c * 9.8, s: c * .95 }] };
  }
  const c = Math.floor(Math.min((H - 84) / 13.1, (W - 30) / 9.3)), w = c * 6, side = c * 2.7, x = Math.max(12, (W - w - side - 16) / 2), y = 56 + c * .95, sx = x + w + 14 + side / 2, m = side / 6;
  return { wide, c, b: [{ x, y, c }, { x: sx - side / 2 + 2, y: y + c * 12 - m * 12, c: m, mini: true }], nx: [{ x: sx, y: y + c * .7 }], face: two ? [null, { x: sx, y: y + c * 5.4, s: c * .8 }] : [{ x: sx, y: y + c * 10, s: c * .95 }], info: two ? null : { x: sx - side / 2 + 4, y: y + c * 5 } };
}

function piece(k, X, Y, c, sx = 1, sy = 1, face = 0) { const s = c * .98, im = sprite(k, s * dpr, face); ctx.drawImage(im, X + c / 2 - s * sx / 2, Y + c / 2 + s / 2 - s * sy, s * sx, s * sy); }

function board(p, b) {
  const { x, y, c } = b, w = c * 6, h = c * 12; ctx.save();
  if (p.shake && !calm) ctx.translate(0, Math.sin(p.shake * 60) * p.shake * c * .4);
  const f = Math.max(3, c * .22);
  rr(ctx, x - f, y - f, w + f * 2, h + f * 2.6, f * 1.4, '#a85a3a'); rr(ctx, x - f, y - f, w + f * 2, h + f * 2, f * 1.4, '#fff3dc');
  ctx.fillStyle = '#35122c'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#41183a'; for (let i = 0; i < 6; i += 2) ctx.fillRect(x + i * c, y, c, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = '#f2557a88'; ctx.lineWidth = c * .09; ctx.beginPath(); ctx.moveTo(x + c * 2.3, y + c * .3); ctx.lineTo(x + c * 2.7, y + c * .7); ctx.moveTo(x + c * 2.7, y + c * .3); ctx.lineTo(x + c * 2.3, y + c * .7); ctx.stroke();
  const pop = p.pop ? new Set(p.pop.cells) : null, Y = i => y + ((i / COLS | 0) - HID + p.off[i]) * c, X = i => x + (i % COLS) * c;
  for (let i = HID * COLS; i < N; i++) {      // つながりを示す蜜の糸
    const k = p.g[i]; if (!k || k >= BURNT || p.off[i] || (pop && pop.has(i))) continue;
    for (const j of [i % COLS < 5 ? i + 1 : -1, i + COLS]) if (j > 0 && j < N && p.g[j] === k && !p.off[j]) { ctx.strokeStyle = LITE[k]; ctx.lineWidth = c * .2; ctx.beginPath(); ctx.moveTo(X(i) + c / 2, Y(i) + c / 2); ctx.lineTo(X(j) + c / 2, Y(j) + c / 2); ctx.stroke(); }
  }
  for (let i = 0; i < N; i++) { const k = p.g[i]; if (!k) continue; let sx = 1, sy = 1;
    if (p.sq[i] > 0) { const u = .55 - p.sq[i], a = calm ? 0 : Math.sin(u * 23) * Math.exp(-u * 6) * .34; sx = 1 + a; sy = 1 - a; }
    if (pop && pop.has(i)) { const q = p.t; if (q > .15) { if (!calm && (q * 14 | 0) % 2) { ctx.globalAlpha = .45; } } else sx = sy = Math.max(.05, q / .15); }
    piece(k, X(i), Y(i), c, sx, sy, k >= BURNT ? 0 : pop && pop.has(i) ? 1 : Math.sin(time * 1.3 + i * 2.4) > .99 ? 2 : 0); ctx.globalAlpha = 1; }
  if (p.st === 'play') {
    const t = p.g.slice(), ord = p.rot === 2 ? [1, 0] : [0, 1];
    if (!b.mini) for (const n of ord) { const cc = p.x + (n ? DX[p.rot] : 0), r = topRow(t, cc); if (r < 0) continue; t[r * COLS + cc] = p.p[n]; ctx.globalAlpha = .38; piece(p.p[n], x + cc * c + c * .2, y + (r - HID) * c + c * .2, c * .6); ctx.globalAlpha = 1; }
    const a = (p.rot - 1 - p.ang) * Math.PI / 2, py = y + (p.y - HID) * c, px = x + p.x * c;
    piece(p.p[1], px + Math.cos(a) * c, py + Math.sin(a) * c, c); piece(p.p[0], px, py, c);
  }
  for (const q of p.parts) disc(ctx, x + q.x * c, y + q.y * c, c * .13 * (1 - q.t / .7), LITE[q.c]);
  if (p.st === 'dead') { ctx.fillStyle = '#43162fbb'; ctx.fillRect(x, y, w, h); shout('店じまい', x + w / 2, y + h * .45, c * 1.05); }
  else if (G.end) shout('大繁盛!', x + w / 2, y + h * .45, c * 1.15);
  ctx.restore();
  const n = 8, sw = (w + f * 2) / n, ah = c * .62;       // 日よけ
  for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#fff3dc' : '#2f9d92'; const ax = x - f + i * sw; ctx.beginPath(); ctx.moveTo(ax, y - f - ah); ctx.lineTo(ax + sw, y - f - ah); ctx.lineTo(ax + sw, y - f); ctx.arc(ax + sw / 2, y - f, sw / 2, 0, Math.PI); ctx.fill(); }
  let r = p.inc, k = 0;                       // 予告: 大きいせんべい=6個
  while (r > 0 && k < 5) { const big = r >= 6, s = big ? c * .9 : c * .55; ctx.drawImage(sprite(BURNT, s * dpr), x + k * c * .8, y - f - ah / 2 - s / 2, s, s); r -= big ? 6 : 1; k++; }
  if (p.inc) label('×' + p.inc, x + w, y - f - ah / 2, Math.max(13, c * .5), '#43162f', 'right');
  if (p.say) { const q = Math.min(1, p.say.t * 7), z = calm ? 1 : 1 + Math.sin(q * Math.PI) * .3; shout(p.say.s, x + w / 2, y + h * .35 - p.say.t * c * .5, c * (b.mini ? 1.5 : 1.2 + Math.min(p.chain, 6) * .08) * z); }
  ctx.restore();
}

function nextBox(p, n, c) {
  rr(ctx, n.x - c * .95, n.y - c * .75, c * 1.9, c * 3.6, c * .3, '#fff3dc'); label('つぎ', n.x, n.y - c * .35, Math.max(12, c * .42));
  p.q[0].forEach((k, i) => piece(k, n.x - c / 2, n.y + c * (.95 - i * .95), c)); 
  p.q[1].forEach((k, i) => piece(k, n.x + c * .4, n.y + c * (2.28 - i * .47), c * .47));
  const g = p.gauge / GAUGE, w = c * 1.9, y = n.y + c * 3.02;     // お茶の湯加減
  rr(ctx, n.x - w / 2, y, w, c * .5, c * .25, '#43162f'); if (g > .03) rr(ctx, n.x - w / 2 + 2, y + 2, Math.max(c * .4, (w - 4) * g), c * .5 - 4, c * .2, '#46c9b8'); ctx.drawImage(sprite(TEA, c * .8 * dpr), n.x - w / 2 - c * .2, y - c * .2, c * .8, c * .8);
}
const tally = (v, b, c, px) => { rr(ctx, b.x + c * 1.2, b.y + c * 12.32, c * 3.6, px * 1.45, px * .7, '#43162f'); label(v.toLocaleString() + ' 文', b.x + c * 3, b.y + c * 12.32 + px * .75, px, '#fff3dc'); };
const center = b => [b.x + b.c * 3, b.y];

function draw() {
  if (!bg) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.drawImage(bg, 0, 0, W, H);
  if (!G) {                                   // 表紙: 店主が並ぶ屋台
    const s = Math.min(W / 9, H * .105), top = H - s * 1.7;
    [0, 1, 3, 2].forEach((k, i) => keeper(ctx, k, W / 2 + (i - 1.5) * s * 2.15, top - s * .75, s, i === 2 ? 'joy' : 'calm', time));
    ctx.fillStyle = '#fff3dc'; ctx.fillRect(0, top, W, s * .28); ctx.fillStyle = '#a85a3a'; ctx.fillRect(0, top + s * .28, W, H); 
    const n = Math.ceil(W / (s * 1.25)) + 1, x0 = W / 2 - n * s * .625; for (let i = 0; i < n; i++) sweet(ctx, i % 5 + 1, x0 + (i + .5) * s * 1.25, top + s * 1, s * .5);
    return;
  }
  const L = layout();
  G.ps.forEach((p, i) => { const q = L.face[i]; if (q) keeper(ctx, p.face, q.x, q.y, q.s, p.mood, time); });
  G.ps.forEach((p, i) => { board(p, L.b[i]); if (L.nx[i]) nextBox(p, L.nx[i], L.c); });
  const c = L.c, px = Math.max(13, c * .5);
  if (L.wide && G.ps[1]) {
    G.ps.forEach((p, i) => { const f = L.face[i], y = f.y + f.s * 1.35; rr(ctx, f.x - c * 1.45, y - c * .4, c * 2.9, c * .8, c * .3, '#43162f'); label(NAMES[p.face], f.x, y, px, '#fff3dc'); tally(p.score, L.b[i], c, px); });
  } else {
    tally(G.ps[0].score, L.b[0], c, px);
    if (L.info) { const p = G.ps[0], o = L.info; rr(ctx, o.x - 6, o.y - c * .1, c * 2.75, c * 3.3, c * .3, '#fff3dc');
      [['段', G.level(p)], ['最大連鎖', p.top], ['売れた数', p.sold]].forEach(([a, v], i) => { label(a, o.x + 3, o.y + c * (.35 + i * 1.02), Math.max(11, c * .34), '#8a3f3c', 'left'); label(v, o.x + c * 2.75 - 14, o.y + c * (.75 + i * 1.02), c * .55, '#43162f', 'right'); }); }
  }
  for (const f of G.flies) { const a = L.b[G.ps.indexOf(f.from)], b = L.b[G.ps.indexOf(f.to)], [tx, ty] = center(b), sx = a.x + (f.i % COLS + .5) * a.c, sy = a.y + ((f.i / COLS | 0) - HID + .5) * a.c, t = f.t; disc(ctx, sx + (tx - sx) * t, sy + (ty - sy) * t - Math.sin(t * Math.PI) * c * 2, c * .5, '#ffe07a66'); disc(ctx, sx + (tx - sx) * t, sy + (ty - sy) * t - Math.sin(t * Math.PI) * c * 2, c * .28, '#fff3dc'); }
}

let last = 0, acc = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; time += dt;
  if (G && !paused) { acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; G && G.update(1 / 120); } }
  draw(); requestAnimationFrame(frame);
}

/* ---------- 進行と画面の部品 ---------- */
function dialog(title, body, acts, mid) {
  $('ttl').textContent = title; $('msg').textContent = body; $('msg').className = mid ? 'mid' : ''; $('act').replaceChildren(...acts.map(([s, fn]) => { const b = document.createElement('button'); b.textContent = s; b.onclick = () => { $('dlg').hidden = true; fn(); }; return b; }));
  $('dlg').hidden = false; $('act').firstChild.focus({ preventScroll: true });
}
function start(mode, rival) { Snd.wake(); G = new Game(mode, rival); window.kanro = G; paused = false; acc = 0; Snd.step = 0; Snd.playing = true; $('menu').hidden = true; $('dlg').hidden = true; $('pause').hidden = false; document.body.classList.add('playing'); document.activeElement.blur(); size(); }
function home() { G = null; paused = false; Snd.playing = false; $('menu').hidden = false; $('pause').hidden = true; document.body.classList.remove('playing'); best(); size(); }
function best() { const b = +store.get('best') || 0; if (b) $('best').textContent = '最高 ' + b.toLocaleString() + ' 文'; }
function pause() {
  if (!G || G.end || paused) return; paused = true; Snd.playing = false; G.ps.forEach(p => p.key = {});
  dialog('ひと休み', '', [['つづける', () => { paused = false; Snd.playing = true; }], ['はじめから', () => start(G.mode, G.rival)], ['横丁へもどる', home]]);
}
function result(g) {
  const p = g.ps[0], again = ['もう一度', () => start(g.mode, g.rival)], back = ['横丁へもどる', home], stat = `${p.score.toLocaleString()} 文 / 最大 ${p.top}連鎖`;
  if (g.mode === 'solo') { const b = +store.get('best') || 0; if (p.score > b) store.set('best', p.score); return dialog('店じまい', stat + (p.score > b ? '\n最高記録!' : `\n最高 ${b.toLocaleString()} 文`), [again, back], 1); }
  if (g.mode === 'duo') return dialog(NAMES[g.end.loser.foe.face] + 'の勝ち!', g.ps.map(q => `${NAMES[q.face]}: 最大 ${q.top}連鎖`).join('\n'), [again, back], 1);
  if (g.end.loser === p) return dialog('負け…', `${NAMES[g.rival]}の店が大繁盛。\n${stat}`, [again, back], 1);
  if (g.rival < 2) dialog('勝ち!', stat, [[`次は${NAMES[g.rival + 1]}と勝負`, () => start('cpu', g.rival + 1)], again, back], 1);
  else dialog('横丁いちばん!', '手ごわい鉄の丞に勝ちました。\n' + stat, [again, back], 1);
}
$('riv').innerHTML = [0, 1, 2].map(i => `<button id="r${i}">${NAMES[i]}と勝負<small>${RANK[i]}</small></button>`).join('');
[0, 1, 2].forEach(i => $('r' + i).onclick = () => start('cpu', i));
$('solo').onclick = () => start('solo'); $('duo').onclick = () => start('duo'); $('pause').onclick = pause;
$('help').onclick = () => dialog('遊び方', '2個1組で落ちてくるお菓子を積み、同じものが4つ以上つながると売れます。上が崩れてまた売れると連鎖。連鎖が長いほど、相手にこげせんべいをたくさん送れます。\n\nこげせんべいは、隣でお菓子が売れると一緒に消えます。送られる前に自分が連鎖すれば打ち消せます。×印のマスが埋まったら負け。\n\nたくさん売るとお茶が沸きます。お茶は、真下のお菓子と同じ種類を盤面から全部消します。\n\nキーボード: ←→ 移動、↓ 早く落とす、X・↑ 右回転、Z 左回転、スペース 一気に落とす、P 一時停止\n\nふたり用: 左は A・D・S と F・G、右は ←→↓ と「,」「.」\n\nスマホ: 下のボタン。盤面を横になぞって移動、タップで回転、下へはじくと一気に落ちます。', [['わかった', () => {}]]);
const toggle = (id, key, name) => { const set = v => { Snd[key] = v; $(id).textContent = `${name} ${v ? '入' : '切'}`; $(id).setAttribute('aria-pressed', v); }; set(store.get(key) !== '0'); $(id).onclick = () => { Snd.wake(); set(!Snd[key]); store.set(key, Snd[key] ? '1' : '0'); $(id).blur(); }; };
toggle('mus', 'music', '音楽'); toggle('snd', 'sfx', '効果音');

/* ---------- 操作 ---------- */
const live = () => G && !paused && !G.end;
function press(p, k) {
  if (!live() || !p || p.cpu !== null) return;
  if (k === 'A') p.turn(-1); else if (k === 'B') p.turn(1); else if (k === 'H') p.drop();
  else { p.key[k] = true; if (k !== 'D') { p.key[k === 'L' ? 'R' : 'L'] = false; p.rep[k] = 0; p.move(k === 'L' ? -1 : 1); } }
}
const release = (p, k) => { if (p) p.key[k] = false; };
const ONE = { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ArrowUp: 'B', KeyX: 'B', KeyZ: 'A', Space: 'H' };
const DUO = [{ KeyA: 'L', KeyD: 'R', KeyS: 'D', KeyF: 'A', KeyG: 'B' }, { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ArrowUp: 'B', Comma: 'A', Period: 'B' }];
const which = e => { if (!G) return null; const maps = G.mode === 'duo' ? DUO : [ONE]; for (let i = 0; i < maps.length; i++) if (maps[i][e.code]) return [G.ps[i], maps[i][e.code]]; return null; };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (G && !G.end) { e.preventDefault(); if (paused) $('act').firstChild.click(); else pause(); } return; }
  const w = which(e); if (w && live()) { e.preventDefault(); if (!e.repeat) press(...w); }
});
addEventListener('keyup', e => { const w = which(e); if (w) release(...w); });
addEventListener('pointerdown', () => Snd.wake(), true); addEventListener('keydown', () => Snd.wake(), true);
for (const b of document.querySelectorAll('#pad button')) {
  const k = b.dataset.k, up = () => { b.classList.remove('on'); if (G) release(G.ps[0], k); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('on'); press(G && G.ps[0], k); });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', e => e.preventDefault());
}
let sw = null;
cv.addEventListener('pointerdown', e => { if (live() && e.pointerType !== 'mouse') sw = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.timeStamp, m: false }; });
cv.addEventListener('pointermove', e => {
  if (!sw || !live()) return; const c = layout().c * .85, p = G.ps[0];
  while (Math.abs(e.clientX - sw.x) > c) { const d = Math.sign(e.clientX - sw.x); p.move(d); sw.x += d * c; sw.m = true; }
});
cv.addEventListener('pointerup', e => {
  if (!sw || !live()) { sw = null; return; } const dx = e.clientX - sw.sx, dy = e.clientY - sw.sy, p = G.ps[0];
  if (!sw.m && dy > 50 && dy > Math.abs(dx) * 1.5 && e.timeStamp - sw.t < 350) p.drop(); else if (!sw.m && Math.hypot(dx, dy) < 12) p.turn(1); sw = null;
});
cv.addEventListener('pointercancel', () => sw = null);
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
document.addEventListener('visibilitychange', () => document.hidden && pause()); addEventListener('blur', () => G && G.ps.forEach(p => p.key = {}));
new ResizeObserver(size).observe($('stage')); best(); size(); requestAnimationFrame(frame);
