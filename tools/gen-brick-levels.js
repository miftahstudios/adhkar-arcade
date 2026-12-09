/* Dev-only: builds js/games/brick-levels.js for Brick Escape (not shipped or cached).
   Run:  node tools/gen-brick-levels.js
   Every board is a 6x6 bench. Piece 'A' is the seed-cart (2 long, row 2, sliding
   sideways) and is free once it reaches the right edge (x = 4). A move slides one
   crate any distance. For each random board we explore every reachable position,
   measure each position's distance to the nearest solved one (slides are
   reversible, so one multi-source search does it), and keep positions at the
   distance a tier needs. The output records that optimal move count, so every
   board is solvable by construction; the script re-checks each one at the end. */
'use strict';
var fs = require('fs');
var path = require('path');

var N = 6, EXIT_ROW = 2;
var TIERS = [
  { name: 'Seedling', min: 2, max: 4, want: 15 },
  { name: 'Sprout', min: 5, max: 8, want: 15 },
  { name: 'Gardener', min: 9, max: 14, want: 15 },
  { name: 'Master', min: 15, max: 60, want: 15 }
];

var seed = 20261209;
function rnd() { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 2147483648; }
function ri(n) { return Math.floor(rnd() * n); }

/* pieces: [{h:bool, len, fixed (row for h / col for v)}], state: Int8Array of positions */
function occupied(pieces, st) {
  var g = new Int8Array(36).fill(-1);
  for (var i = 0; i < pieces.length; i++) {
    var p = pieces[i];
    for (var k = 0; k < p.len; k++) {
      var x = p.h ? st[i] + k : p.fixed, y = p.h ? p.fixed : st[i] + k;
      g[y * N + x] = i;
    }
  }
  return g;
}
function neighbours(pieces, st) {
  var g = occupied(pieces, st), out = [];
  for (var i = 0; i < pieces.length; i++) {
    var p = pieces[i], pos = st[i], d, np;
    for (d = -1; d <= 1; d += 2) {
      np = pos;
      while (true) {
        var cell = d < 0 ? np - 1 : np + p.len;
        if (cell < 0 || cell >= N) break;
        var idx = p.h ? p.fixed * N + cell : cell * N + p.fixed;
        if (g[idx] !== -1) break;
        np += d;
        var ns = st.slice(); ns[i] = np;
        out.push(ns);
      }
    }
  }
  return out;
}
function key(st) { return String.fromCharCode.apply(null, Array.prototype.map.call(st, function (v) { return 48 + v; })); }
function solved(st) { return st[0] === N - 2; }

function randomBoard() {
  var g = new Int8Array(36).fill(-1), pieces = [], st = [];
  var cx = ri(3); // cart starts in the left half
  pieces.push({ h: true, len: 2, fixed: EXIT_ROW }); st.push(cx);
  g[EXIT_ROW * N + cx] = g[EXIT_ROW * N + cx + 1] = 0;
  var target = 9 + ri(5), tries = 0;
  while (pieces.length < target && tries++ < 300) {
    var h = rnd() < 0.5, len = rnd() < 0.72 ? 2 : 3;
    var fixed = ri(N), pos = ri(N - len + 1);
    if (h && fixed === EXIT_ROW) continue; // a sideways crate in the cart's row could never clear
    var ok = true, k;
    for (k = 0; k < len; k++) {
      var x = h ? pos + k : fixed, y = h ? fixed : pos + k;
      if (g[y * N + x] !== -1) { ok = false; break; }
    }
    if (!ok) continue;
    for (k = 0; k < len; k++) { var x2 = h ? pos + k : fixed, y2 = h ? fixed : pos + k; g[y2 * N + x2] = pieces.length; }
    pieces.push({ h: h, len: len, fixed: fixed }); st.push(pos);
  }
  return { pieces: pieces, st: Int8Array.from(st) };
}

/* explore the whole component; return [{st, dist}] or null when too big / unsolvable */
function analyse(b) {
  var seen = new Map(), order = [], q = [b.st], k0 = key(b.st);
  seen.set(k0, 0); order.push(b.st);
  for (var qi = 0; qi < q.length; qi++) {
    var nb = neighbours(b.pieces, q[qi]);
    for (var j = 0; j < nb.length; j++) {
      var k = key(nb[j]);
      if (!seen.has(k)) { seen.set(k, order.length); order.push(nb[j]); q.push(nb[j]); if (order.length > 60000) return null; }
    }
  }
  var dist = new Int32Array(order.length).fill(-1), bq = [];
  for (var i = 0; i < order.length; i++) if (solved(order[i])) { dist[i] = 0; bq.push(i); }
  if (!bq.length) return null;
  for (var bi = 0; bi < bq.length; bi++) {
    var cur = bq[bi], nn = neighbours(b.pieces, order[cur]);
    for (var m = 0; m < nn.length; m++) {
      var idx = seen.get(key(nn[m]));
      if (dist[idx] === -1) { dist[idx] = dist[cur] + 1; bq.push(idx); }
    }
  }
  return order.map(function (st, i2) { return { st: st, dist: dist[i2] }; });
}
function toBoard(pieces, st) {
  var g = occupied(pieces, st), s = '';
  for (var i = 0; i < 36; i++) s += g[i] === -1 ? '.' : String.fromCharCode(65 + g[i]);
  return s;
}

/* independent check: parse the 36-char board back and solve it with a plain BFS */
function parseBoard(s) {
  var pieces = [], st = [], seenL = {};
  for (var i = 0; i < 36; i++) {
    var c = s[i];
    if (c === '.' || seenL[c]) continue;
    seenL[c] = 1;
    var x = i % N, y = Math.floor(i / N), h = x + 1 < N && s[i + 1] === c, len = 0;
    while (true) { var xx = h ? x + len : x, yy = h ? y : y + len; if (xx >= N || yy >= N || s[yy * N + xx] !== c) break; len++; }
    pieces[c.charCodeAt(0) - 65] = { h: h, len: len, fixed: h ? y : x };
    st[c.charCodeAt(0) - 65] = h ? x : y;
  }
  return { pieces: pieces, st: Int8Array.from(st) };
}
function solveLen(b) {
  var seen = new Set([key(b.st)]), q = [b.st], d = [0];
  for (var i = 0; i < q.length; i++) {
    if (solved(q[i])) return d[i];
    var nb = neighbours(b.pieces, q[i]);
    for (var j = 0; j < nb.length; j++) { var k = key(nb[j]); if (!seen.has(k)) { seen.add(k); q.push(nb[j]); d.push(d[i] + 1); } }
  }
  return -1;
}

var picked = TIERS.map(function () { return []; }), used = new Set(), boards = 0;
var t0 = Date.now();
while (picked.some(function (p, i) { return p.length < TIERS[i].want; }) && Date.now() - t0 < 240000) {
  var b = randomBoard(); boards++;
  var comp = analyse(b);
  if (!comp) continue;
  for (var ti = 0; ti < TIERS.length; ti++) {
    var T = TIERS[ti];
    if (picked[ti].length >= T.want) continue;
    var cands = comp.filter(function (c) { return c.dist >= T.min && c.dist <= T.max; });
    if (!cands.length) continue;
    // prefer the hardest available in range for the top tier, any for the others
    cands.sort(function (a, c) { return c.dist - a.dist; });
    var c = ti === TIERS.length - 1 ? cands[0] : cands[ri(cands.length)];
    var s = toBoard(b.pieces, c.st);
    if (used.has(s)) continue;
    used.add(s);
    picked[ti].push({ b: s, n: c.dist });
    break; // one board per random layout keeps the set varied
  }
}
var levels = [];
picked.forEach(function (list, ti) {
  list.sort(function (a, c) { return a.n - c.n; });
  list.forEach(function (l) { levels.push({ b: l.b, n: l.n, t: ti }); });
});
// verify every board independently
levels.forEach(function (l, i) {
  var n = solveLen(parseBoard(l.b));
  if (n !== l.n) throw new Error('level ' + i + ' check failed: stored ' + l.n + ', solver ' + n);
});
var out = '/* Brick Escape boards: generated by tools/gen-brick-levels.js — do not edit by hand.\n' +
  '   b: 6x6 bench row by row (. empty, A the seed-cart, other letters crates);\n' +
  '   n: fewest moves to free the cart (checked by breadth-first search); t: tier. */\n' +
  "'use strict';\n" +
  'var BRICK_TIERS = ' + JSON.stringify(TIERS.map(function (t) { return t.name; })) + ';\n' +
  'var BRICK_LEVELS = [\n' + levels.map(function (l) { return '  { b: \'' + l.b + '\', n: ' + l.n + ', t: ' + l.t + ' }'; }).join(',\n') + '\n];\n';
fs.writeFileSync(path.join(__dirname, '..', 'js', 'games', 'brick-levels.js'), out);
console.log('boards tried', boards, 'levels', levels.length, 'per tier', picked.map(function (p) { return p.length; }).join('/'),
  'moves', levels.map(function (l) { return l.n; }).join(','), 'in', (Date.now() - t0) + 'ms');
