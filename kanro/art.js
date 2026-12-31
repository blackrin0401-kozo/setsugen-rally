// お菓子・店主・夕暮れの横丁を描く
const COL = ['', '#f2557a', '#ffc93c', '#7cc653', '#4db4f0', '#b98af0', '#6b3f2a', '#fff3dc'];
const LITE = ['', '#ffa9ba', '#ffeba0', '#c3ec94', '#b5e6ff', '#e2ccff', '#a56b45', '#ffffff'];
const DARK = ['', '#b52a55', '#d18a12', '#3f8a35', '#1f74bd', '#7a49bd', '#3a1f1a', '#d3a06c'];
const TAU = Math.PI * 2;
function disc(x, X, Y, r, f) { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); }
function oval(x, X, Y, a, b, f, rot = 0) { x.fillStyle = f; x.beginPath(); x.ellipse(X, Y, a, b, rot, 0, TAU); x.fill(); }
function rr(x, X, Y, w, h, r, f) { x.beginPath(); x.roundRect(X, Y, w, h, r); if (f) { x.fillStyle = f; x.fill(); } }

function outline(x, k) {                      // 半径およそ1のお菓子の輪郭
  x.beginPath();
  if (k === 1) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; x.moveTo(0, 0); x.arc(Math.cos(a) * .48, Math.sin(a) * .48, .43, 0, TAU); }
  else if (k === 2) { for (let i = 0; i <= 80; i++) { const a = i / 80 * TAU, r = .78 + .11 * Math.cos(a * 8); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); }
  else if (k === 3) { x.moveTo(.8, -.8); x.bezierCurveTo(.95, .3, .35, .95, -.35, .8); x.lineTo(-.8, .85); x.lineTo(-.78, .4); x.bezierCurveTo(-.95, -.35, -.3, -.95, .8, -.8); x.closePath(); }
  else if (k === 4) x.roundRect(-.78, -.78, 1.56, 1.56, .3);
  else if (k === 5) for (const [a, b] of [[0, -.4], [-.42, .36], [.42, .36]]) { x.moveTo(a + .46, b); x.arc(a, b, .46, 0, TAU); }
  else x.arc(0, 0, .82, 0, TAU);
}
function sweet(x, k, X, Y, s, face = 0) {               // s = 半径
  x.save(); x.translate(X, Y); x.scale(s, s);
  if (k === TEA) {
    rr(x, -.62, -.42, 1.24, 1.22, .32, '#2f9d92'); rr(x, -.62, -.42, .34, 1.22, .3, '#6bd8ca');
    oval(x, 0, -.4, .62, .22, '#fff3dc'); oval(x, 0, -.38, .5, .15, '#8fbf3f'); rr(x, -.05, -.46, .08, .16, .03, '#5a3a20');
    x.strokeStyle = '#fff3dc'; x.lineWidth = .09; x.lineCap = 'round';
    for (const d of [-.25, .2]) { x.beginPath(); x.moveTo(d, -.62); x.quadraticCurveTo(d + .16, -.74, d, -.92); x.stroke(); }
    x.restore(); return;
  }
  // 太いふち → 透ける寒天の地 → 下からの照り返し → つや
  x.lineJoin = 'round'; x.lineCap = 'round';
  outline(x, k); x.strokeStyle = DARK[k]; x.lineWidth = .2; x.stroke();
  const gr = x.createLinearGradient(0, -.85, 0, .85); gr.addColorStop(0, COL[k]); gr.addColorStop(.5, COL[k]); gr.addColorStop(1, LITE[k]); outline(x, k); x.fillStyle = gr; x.fill();
  x.save(); outline(x, k); x.clip();
  oval(x, 0, -.15, .8, .72, DARK[k] + '38');
  if (k === 6) { rr(x, -.3, .1, .6, 1, .06, '#1d1518'); x.strokeStyle = '#d58d57'; x.lineWidth = .07; x.beginPath(); x.moveTo(-.6, -.2); x.lineTo(-.3, -.42); x.lineTo(-.1, -.3); x.lineTo(.25, -.58); x.stroke(); }
  else { const hi = x.createLinearGradient(0, -.85, 0, -.1); hi.addColorStop(0, '#ffffffe6'); hi.addColorStop(1, '#ffffff22'); oval(x, k === 3 ? .25 : -.1, -.52, .42, .24, hi, -.2); }
  x.restore();
  if (k < BURNT) mien(x, k, face);
  x.restore();
}
// 小さな点目とほっぺ。種類ごとに口もとが違う  face: 0ふつう 1びっくり 2まばたき
function mien(x, k, face) {
  const y = [0, .06, .04, .12, .1, .2][k], d = k === 5 ? .3 : .27, ink = '#3a1428';
  x.strokeStyle = ink; x.lineWidth = .085;
  for (const s of [-1, 1]) {
    oval(x, s * (d + .17), y + .18, .12, .075, '#ff5f7faa');
    if (face === 2 || (k === 2 && !face)) { x.beginPath(); x.arc(s * d, y + .03, .1, Math.PI, TAU); x.stroke(); }
    else { oval(x, s * d, y, face ? .11 : .085, face ? .14 : .115, ink); disc(x, s * d - .03, y - .05, .035, '#fff'); }
  }
  x.beginPath();
  if (face === 1) { oval(x, 0, y + .22, .09, .12, '#8c1d3c'); return; }
  if (k === 1 || k === 5) x.arc(0, y + .13, .1, .2, Math.PI - .2);
  if (k === 2) { x.arc(0, y + .12, .13, 0, Math.PI); x.closePath(); x.fillStyle = '#8c1d3c'; x.fill(); return; }
  if (k === 3) { x.moveTo(-.09, y + .19); x.lineTo(.09, y + .19); }
  if (k === 4) { x.arc(-.07, y + .13, .07, 0, Math.PI); x.moveTo(.14, y + .13); x.arc(.07, y + .13, .07, 0, Math.PI); }
  x.stroke();
}
const cache = new Map();
function sprite(k, px, face = 0) {
  px = Math.max(4, Math.round(px)); const id = (k * 3 + face) * 10000 + px;
  if (!cache.has(id)) { if (cache.size > 90) cache.clear(); const c = document.createElement('canvas'); c.width = c.height = px; sweet(c.getContext('2d'), k, px / 2, px / 2, px * .5, face); cache.set(id, c); }
  return cache.get(id);
}

// 店主たち kind: 0豆吉(たぬき) 1お千代(きつね) 2鉄の丞(からくり) 3小雪(うさぎ)
function keeper(x, kind, X, Y, s, mood, t) {
  x.save(); x.translate(X, Y + Math.sin(t * (mood === 'joy' ? 9 : 2.2) + kind) * s * (mood === 'joy' ? .08 : .025)); x.scale(s, s);
  if (mood === 'hurt') x.rotate(Math.sin(t * 28) * .04);
  const skin = ['#a8673f', '#f6a04d', '#d9b07a', '#fff8f2'][kind], coat = ['#2f9d92', '#b52a55', '#45619b', '#f2557a'][kind], ink = '#3a1428';
  rr(x, -.72, .55, 1.44, 1.2, .45, coat); x.fillStyle = '#fff3dc'; x.beginPath(); x.moveTo(-.25, .5); x.lineTo(.25, .5); x.lineTo(0, 1.05); x.fill();
  if (kind === 0) { for (const d of [-1, 1]) { disc(x, d * .55, -.55, .24, '#6d3c2a'); disc(x, d * .55, -.53, .12, '#e3a878'); } }
  if (kind === 1) { for (const d of [-1, 1]) { x.fillStyle = skin; x.beginPath(); x.moveTo(d * .72, -.1); x.lineTo(d * .66, -1.15); x.lineTo(d * .08, -.55); x.fill(); x.fillStyle = '#7d2440'; x.beginPath(); x.moveTo(d * .6, -.5); x.lineTo(d * .6, -.95); x.lineTo(d * .32, -.62); x.fill(); } }
  if (kind === 3) { for (const d of [-1, 1]) { oval(x, d * .32, -1.05, .17, .55, skin, d * .18); oval(x, d * .32, -1.02, .08, .4, '#ffb3c0', d * .18); } }
  if (kind === 2) {
    rr(x, -.68, -.62, 1.36, 1.25, .22, '#a87745'); rr(x, -.62, -.62, 1.18, 1.17, .2, skin);
    x.fillStyle = '#5c6b85'; x.beginPath(); x.moveTo(-.9, -.5); x.lineTo(0, -1.15); x.lineTo(.9, -.5); x.fill(); disc(x, 0, -1.12, .11, '#ffc93c');
    x.strokeStyle = '#a87745'; x.lineWidth = .04; x.beginPath(); x.moveTo(-.28, .2); x.lineTo(-.28, .55); x.moveTo(.28, .2); x.lineTo(.28, .55); x.stroke();
  } else { oval(x, 0, 0, .8, .68, skin); }
  if (kind === 0) { oval(x, -.33, -.02, .27, .2, '#5b3024', -.4); oval(x, .33, -.02, .27, .2, '#5b3024', .4); oval(x, 0, .27, .32, .24, '#f0c9a0'); }
  if (kind === 1) { oval(x, 0, .3, .5, .32, '#fff3dc'); for (let i = 0; i < 5; i++) disc(x, .5 + Math.cos(i * TAU / 5) * .11, -.5 + Math.sin(i * TAU / 5) * .11, .1, '#f2557a'); disc(x, .5, -.5, .07, '#ffe07a'); }
  if (kind === 3) { x.fillStyle = '#4db4f0'; x.beginPath(); x.ellipse(0, -.3, .76, .42, 0, Math.PI, TAU); x.fill(); rr(x, -.78, -.36, 1.56, .14, .07, '#1f74bd'); }
  const ec = kind === 0 ? '#fff' : ink;
  for (const d of [-1, 1]) {
    x.strokeStyle = ec; x.lineWidth = .08; x.lineCap = 'round'; x.beginPath();
    if (mood === 'joy') { x.arc(d * .3, .04, .12, Math.PI, TAU); x.stroke(); }
    else if (mood === 'hurt') { x.moveTo(d * .4, -.1); x.lineTo(d * .22, 0); x.lineTo(d * .4, .1); x.stroke(); }
    else if (kind === 2) { disc(x, d * .3, 0, .15, '#fff3dc'); disc(x, d * .3, 0, .08, ink); }
    else if (Math.sin(t * .9 + kind * 2) > .985) { x.moveTo(d * .3 - .1, 0); x.lineTo(d * .3 + .1, 0); x.stroke(); }
    else oval(x, d * .3, 0, .075, .11, ec);
    if (kind !== 2) oval(x, d * .52, .2, .11, .07, '#f2557a77');
  }
  if (kind !== 2) oval(x, 0, .17, .08, .055, ink);
  x.strokeStyle = ink; x.lineWidth = .055; x.beginPath();
  if (mood === 'joy') { x.fillStyle = '#b52a55'; x.arc(0, .29, .15, 0, Math.PI); x.closePath(); x.fill(); }
  else if (mood === 'hurt') { x.arc(0, .46, .11, Math.PI, TAU); x.stroke(); }
  else { x.arc(0, .27, .12, .3, Math.PI - .3); x.stroke(); }
  x.restore();
}

function street(W, H, dpr, cover) {                  // 動かない背景
  const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.scale(dpr, dpr);
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d9573f'); g.addColorStop(.55, '#f79a5e'); g.addColorStop(1, '#ffd08a'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const u = Math.max(W, H * .9) / 12;
  disc(x, W * .72, H * .4, u * 1.7, '#ffe3a6');
  const roof = (X, Y, w, col, wall) => {      // 反り屋根の店
    x.fillStyle = wall; x.fillRect(X + w * .12, Y, w * .76, H);
    x.fillStyle = col; x.beginPath(); x.moveTo(X - w * .06, Y + u * .3); x.quadraticCurveTo(X + w * .22, Y, X + w * .28, Y - u * .85); x.lineTo(X + w * .72, Y - u * .85); x.quadraticCurveTo(X + w * .78, Y, X + w * 1.06, Y + u * .3); x.closePath(); x.fill();
  };
  for (let i = -1; i < 7; i++) roof(i * u * 2.3, H * (.5 + .05 * (i * 7 % 3)), u * 2.2, '#c9584a', '#e2785a');
  for (let i = -1; i < 5; i++) { const X = i * u * 3.4 + u * .5, Y = H * (.66 + .04 * (i & 1)); roof(X, Y, u * 3.1, '#7d2440', '#9b3548');
    for (let k = 0; k < 3; k++) rr(x, X + u * (.65 + k * .65), Y + u * .6, u * .5, u * .7, 3, '#ffc76b'); }
  x.strokeStyle = '#7d2440'; x.lineWidth = 2;
  for (let row = 0; row < (cover ? 1 : 2); row++) {         // 提灯の列
    const y0 = H * (.03 + row * .1), sag = H * .07; x.beginPath(); x.moveTo(0, y0); x.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0); x.stroke();
    const n = Math.max(5, Math.round(W / 105));
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, X = W * t, Y = y0 + 4 * sag * t * (1 - t), r = row ? 11 : 16;
      if (cover && Math.abs(X - W / 2) < Math.min(W * .42, 300)) continue;   // 表紙では題名をよける
      disc(x, X, Y + r * 1.3, r * 1.9, '#ffe3a633'); oval(x, X, Y + r * 1.3, r * .85, r, i % 2 ? '#fff3dc' : '#f2557a'); rr(x, X - r * .4, Y + r * .2, r * .8, r * .25, 1, '#43162f'); rr(x, X - r * .4, Y + r * 2.15, r * .8, r * .25, 1, '#43162f'); }
  }
  return c;
}
