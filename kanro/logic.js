// かんろ横丁: 盤面のルールとCPUの思考(描画なし・Nodeでもテスト可)
const COLS = 6, ROWS = 14, HID = 2, N = COLS * ROWS;   // 上2段は見えない段
const BURNT = 6, TEA = 7;                              // こげせんべい / 熱いお茶
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];          // 子の位置: 上 右 下 左
const CHAIN_ATK = [0, 0, 5, 12, 20, 30, 40, 50, 60, 70, 80];

function around(i) {
  const c = i % COLS, a = [];
  if (c > 0) a.push(i - 1);
  if (c < COLS - 1) a.push(i + 1);
  if (i >= COLS) a.push(i - COLS);
  if (i < N - COLS) a.push(i + COLS);
  return a;
}
const NEAR = Array.from({ length: N }, (_, i) => around(i));

// 下に詰める。off があれば見た目のずれ(負=上)を足す
function settle(g, off) {
  let moved = false;
  for (let c = 0; c < COLS; c++) {
    let w = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = r * COLS + c;
      if (!g[i]) continue;
      const j = w * COLS + c;
      if (i !== j) {
        g[j] = g[i]; g[i] = 0; moved = true;
        if (off) { off[j] = off[i] - (w - r); off[i] = 0; }
      }
      w--;
    }
  }
  return moved;
}

// 今消えるもの。なければ null
function match(g) {
  const kill = new Set(), colors = new Set();
  let n = 0, tea = false;
  for (let i = 0; i < N; i++) if (g[i] === TEA) {
    tea = true; kill.add(i);
    const under = i + COLS < N ? g[i + COLS] : 0;
    if (under && under !== TEA) for (let k = 0; k < N; k++) if (g[k] === under) { kill.add(k); n++; }
  }
  if (tea) return { cells: [...kill], n, colors: 1, tea };
  const seen = new Uint8Array(N);
  for (let s = HID * COLS; s < N; s++) {
    const col = g[s];
    if (seen[s] || !col || col >= BURNT) continue;
    const q = [s]; seen[s] = 1;
    for (let h = 0; h < q.length; h++) for (const j of NEAR[q[h]])
      if (j >= HID * COLS && !seen[j] && g[j] === col) { seen[j] = 1; q.push(j); }
    if (q.length >= 4) { n += q.length; colors.add(col); q.forEach(i => kill.add(i)); }
  }
  if (!n) return null;
  for (const i of [...kill]) for (const j of NEAR[i]) if (g[j] === BURNT && j >= HID * COLS) kill.add(j);
  return { cells: [...kill], n, colors: colors.size, tea };
}

function attack(chain, m) {
  if (m.tea) return 0;
  const k = Math.min(chain, CHAIN_ATK.length - 1);
  return CHAIN_ATK[k] + Math.max(0, m.n - 4) + (m.colors - 1) * 2;
}

function simulate(g) {
  let chain = 0, atk = 0, m;
  settle(g);
  while ((m = match(g))) {
    chain++; atk += attack(chain, m);
    for (const i of m.cells) g[i] = 0;
    settle(g);
  }
  return { chain, atk };
}

function topRow(g, c) { let r = ROWS - 1; while (r >= 0 && g[r * COLS + c]) r--; return r; }  // 次に積まれる段

function place(g, x, rot, a, b) {
  const order = rot === 2 ? [[x, b], [x, a]] : [[x, a], [x + DX[rot], b]];
  for (const [c, col] of order) {
    const r = topRow(g, c);
    if (r < 0) return false;
    g[r * COLS + c] = col;
  }
  return true;
}

function placements(g, pair) {
  const out = [];
  for (let rot = 0; rot < 4; rot++) {
    if (rot > 1 && pair[0] === pair[1]) continue;
    for (let x = 0; x < COLS; x++) {
      const x2 = x + DX[rot];
      if (x2 < 0 || x2 >= COLS) continue;
      let ok = true;                                   // 高い壁は越えられない
      for (let c = Math.min(2, x, x2); c <= Math.max(2, x, x2); c++) if (c !== 2 && topRow(g, c) < 1) ok = false;
      if (ok) out.push([x, rot]);
    }
  }
  return out;
}

function shape(g) {
  let s = 0, sum = 0; const h = [];
  for (let c = 0; c < COLS; c++) { h[c] = ROWS - 1 - topRow(g, c); sum += h[c]; }
  const avg = sum / COLS;
  for (let c = 0; c < COLS; c++) s -= Math.abs(h[c] - avg) * 1.6;
  if (h[2] > 8) s -= (h[2] - 8) * 60;
  if (h[2] >= ROWS - HID) s -= 9999;
  if (avg > 8) s -= (avg - 8) * 40;
  for (let i = HID * COLS; i < N; i++) {
    const v = g[i];
    if (!v || v >= BURNT) continue;
    if (i % COLS < COLS - 1 && g[i + 1] === v) s += 3;
    if (i + COLS < N && g[i + COLS] === v) s += 3;
  }
  return s;
}

// あと2個あれば何連鎖するか
function potential(g, colors) {
  let best = 0;
  for (let c = 0; c < COLS; c++) {
    const r = topRow(g, c);
    if (r < HID + 1) continue;
    for (let k = 1; k <= colors; k++) {
      const i = r * COLS + c;
      if (!NEAR[i].some(j => g[j] === k)) continue;
      const t = g.slice(); t[i] = k; t[i - COLS] = k;
      const s = simulate(t);
      best = Math.max(best, s.atk + s.chain * 2);
    }
  }
  return best;
}

// level 0:のんびり 1:ふつう 2:強い
function think(g, queue, colors, level, danger, rnd = Math.random) {
  const want = [0, 5, 37][level], leaves = [];
  const score = (t, s) => shape(t) + (s.atk >= want || danger ? s.atk * 9 : s.atk) - (s.chain && s.atk < want && !danger ? 12 : 0);
  for (const [x, rot] of placements(g, queue[0])) {
    const t = g.slice();
    if (!place(t, x, rot, ...queue[0])) continue;
    const s1 = simulate(t), v1 = score(t, s1);
    if (level === 0) { leaves.push({ x, rot, t, v: v1 + rnd() * 16 }); continue; }
    if (t[HID * COLS + 2]) { leaves.push({ x, rot, t, v: v1 - 9999 }); continue; }
    for (const [x2, r2] of placements(t, queue[1])) {
      const u = t.slice();
      if (!place(u, x2, r2, ...queue[1])) continue;
      const s2 = simulate(u);
      leaves.push({ x, rot, t: u, v: score(u, s2) + v1 * .3 + (s1.atk >= want || danger ? s1.atk * 9 : 0) });
    }
  }
  if (!leaves.length) return { x: 2, rot: 0 };
  leaves.sort((a, b) => b.v - a.v);
  if (level === 2) {
    const top = leaves.slice(0, 48);
    for (const l of top) l.v += potential(l.t, colors) * 3;
    top.sort((a, b) => b.v - a.v);
    return top[0];
  }
  return leaves[0];
}

if (typeof module !== 'undefined') module.exports = { COLS, ROWS, HID, N, BURNT, TEA, settle, match, attack, simulate, place, think, topRow };
