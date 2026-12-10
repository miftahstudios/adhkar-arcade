/* Adhkar Arcade — Brick Escape, "Potting Shed" (calm shelf).
   Slide the crates on a 6x6 potting bench so the companion's seed-cart can roll
   out through the garden gate. Boards come from js/games/brick-levels.js (each
   checked solvable by tools/gen-brick-levels.js); the same breadth-first
   solver runs here for hints. One attempt opens a session on the arcade clock:
   solve boards back to back; your place and stars are kept in S.brick. */
'use strict';

var BRICK_N = 6, BRICK_EXIT_ROW = 2;
var BRICK_CRATES = [
  { id: 'cr-pine', name: 'Pine Crates', color: '#d9ad6f', at: 0 },
  { id: 'cr-oak', name: 'Oak Crates', color: '#a8743f', at: 3 },
  { id: 'cr-sage', name: 'Sage Paint', color: '#8fbf86', at: 6 },
  { id: 'cr-sky', name: 'Sky Paint', color: '#79aee0', at: 10 },
  { id: 'cr-gold', name: 'Golden Crates', color: '#e9b130', at: 15 }
];
/* three gentle warm-up boards: 2, 3 and 3 moves */
var BRICK_TUTORIAL = [
  '.........B..AA.B....................',
  '..........C.AAB.C...B.C.............',
  '.........EE.AA.B.....B....DDD.......'
];

function brickState() {
  var b = S.brick;
  if (!b || typeof b !== 'object') b = S.brick = { next: 0, stars: {} };
  if (typeof b.next !== 'number' || b.next < 0) b.next = 0;
  if (!b.stars || typeof b.stars !== 'object') b.stars = {};
  return b;
}

/* ---------------- board model + solver ---------------- */
function brickParse(s) {
  var pieces = [], seen = {};
  for (var i = 0; i < 36; i++) {
    var c = s[i];
    if (c === '.' || seen[c]) continue;
    seen[c] = 1;
    var x = i % BRICK_N, y = Math.floor(i / BRICK_N), h = x + 1 < BRICK_N && s[i + 1] === c, len = 0;
    while (true) {
      var xx = h ? x + len : x, yy = h ? y : y + len;
      if (xx >= BRICK_N || yy >= BRICK_N || s[yy * BRICK_N + xx] !== c) break;
      len++;
    }
    pieces.push({ id: c, h: h, len: len, fixed: h ? y : x, pos: h ? x : y, shown: h ? x : y });
  }
  pieces.sort(function (a, b) { return a.id < b.id ? -1 : 1; }); // 'A' (the cart) first
  return pieces;
}
function brickGrid(pieces, st, skip) {
  var g = new Int8Array(36).fill(-1);
  for (var i = 0; i < pieces.length; i++) {
    if (i === skip) continue;
    var p = pieces[i], pos = st ? st[i] : p.pos;
    for (var k = 0; k < p.len; k++) g[(p.h ? p.fixed : pos + k) * BRICK_N + (p.h ? pos + k : p.fixed)] = i;
  }
  return g;
}
/* how far piece i can slide each way right now: [minPos, maxPos] */
function brickRange(pieces, i, st) {
  var g = brickGrid(pieces, st, i), p = pieces[i], pos = st ? st[i] : p.pos, lo = pos, hi = pos;
  function free(c) { return g[(p.h ? p.fixed : c) * BRICK_N + (p.h ? c : p.fixed)] === -1; }
  while (lo - 1 >= 0 && free(lo - 1)) lo--;
  while (hi + p.len < BRICK_N && free(hi + p.len)) hi++;
  return [lo, hi];
}
/* fewest-moves path from the current position: [{i, to}, ...] (null when stuck) */
function brickSolve(pieces) {
  var start = pieces.map(function (p) { return p.pos; });
  function key(st) { return st.join(','); }
  var seen = {}, q = [start], prev = [-1], mv = [null];
  seen[key(start)] = 1;
  for (var qi = 0; qi < q.length && q.length < 200000; qi++) {
    var st = q[qi];
    if (st[0] === BRICK_N - 2) {
      var path = [];
      for (var at = qi; prev[at] !== -1; at = prev[at]) path.unshift(mv[at]);
      return path;
    }
    for (var i = 0; i < pieces.length; i++) {
      var r = brickRange(pieces, i, st);
      for (var to = r[0]; to <= r[1]; to++) {
        if (to === st[i]) continue;
        var ns = st.slice(); ns[i] = to;
        var k = key(ns);
        if (seen[k]) continue;
        seen[k] = 1; q.push(ns); prev.push(qi); mv.push({ i: i, to: to });
      }
    }
  }
  return null;
}

/* ---------------- drawing ---------------- */
function brickWorld(W, H) {
  return {
    shed: bakeLayer(W, H, function (x, w, h) {
      paintSky(x, w, h, [[0, '#5a3d2a'], [1, '#3e2a1d']]);
      for (var py = 0; py < h; py += 26) { // shed wall boards
        x.fillStyle = (py / 26) % 2 ? 'rgba(255,220,170,0.05)' : 'rgba(0,0,0,0.06)';
        x.fillRect(0, py, w, 26);
        x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, py + 25, w, 1);
      }
      // a little window of morning light, hanging tools, a shelf of pots
      paintGlow(x, w * 0.82, 30, 80, '#ffe9a8', 0.25);
      x.fillStyle = ART.wood; x.fillRect(10, h - 26, w - 20, 6);
      x.strokeStyle = ART.ink; x.lineWidth = 1.5; x.strokeRect(10, h - 26, w - 20, 6);
      for (var i = 0; i < 4; i++) {
        var px = 24 + i * ((w - 48) / 3);
        inkRoundRect(x, px - 8, h - 40, 16, 14, 3, '#c8693f', ART.ink, 1.4);
        x.fillStyle = ART.leaf; x.beginPath(); x.arc(px - 3, h - 42, 4, 0, Math.PI * 2); x.arc(px + 3, h - 43, 4, 0, Math.PI * 2); x.fill();
      }
    }),
    vignette: bakeVignette(W, H, 0.4)
  };
}
function brickBoardGeom(G) {
  var size = Math.min(G.W - 28, 372), cs = size / BRICK_N;
  G.cs = cs; G.bx = (G.W - size) / 2 - 8; G.by = 58; G.size = size;
}
function brickDrawCrate(ctx, x, y, w, h, color, sel) {
  var pad = 3;
  inkRoundRect(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, 7, color, ART.ink, 2.2);
  ctx.save();
  sproutRoundRect(ctx, x + pad, y + pad, w - pad * 2, h - pad * 2, 7); ctx.clip();
  ctx.strokeStyle = artRgba('#3a2414', 0.35); ctx.lineWidth = 1.5;
  var horiz = w >= h;
  for (var k = 1; k < 3; k++) { // plank seams
    ctx.beginPath();
    if (horiz) { ctx.moveTo(x, y + h * k / 3); ctx.lineTo(x + w, y + h * k / 3); }
    else { ctx.moveTo(x + w * k / 3, y); ctx.lineTo(x + w * k / 3, y + h); }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + pad, y + pad, w - pad * 2, 3);
  ctx.restore();
  // corner nails
  ctx.fillStyle = 'rgba(40,30,20,0.6)';
  [[x + 9, y + 9], [x + w - 9, y + 9], [x + 9, y + h - 9], [x + w - 9, y + h - 9]].forEach(function (n) { ctx.beginPath(); ctx.arc(n[0], n[1], 1.6, 0, Math.PI * 2); ctx.fill(); });
  if (sel) { ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3; sproutRoundRect(ctx, x + 1, y + 1, w - 2, h - 2, 9); ctx.stroke(); }
}
function brickDrawCart(G, x, y, w, h) {
  var ctx = G.ctx, r = h * 0.16;
  // seedlings and the companion riding along
  var img = G.hero, ih = h * 1.05;
  if (img && img.complete && img.naturalWidth) ctx.drawImage(img, x + w * 0.5 - ih * 0.4, y + h * 0.62 - ih, ih * 200 / 246, ih);
  for (var i = 0; i < 3; i++) {
    var sx = x + w * (0.16 + i * 0.1);
    ctx.strokeStyle = '#5aa845'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, y + h * 0.4); ctx.lineTo(sx, y + h * 0.18); ctx.stroke();
    ctx.fillStyle = ART.leaf; ctx.beginPath(); ctx.ellipse(sx - 3, y + h * 0.2, 4, 2.2, -0.5, 0, Math.PI * 2); ctx.ellipse(sx + 3, y + h * 0.2, 4, 2.2, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  inkRoundRect(ctx, x + 4, y + h * 0.38, w - 8, h * 0.4, 6, '#e0574f', ART.ink, 2.2);
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 8, y + h * 0.42, w - 16, 3);
  [x + w * 0.24, x + w * 0.76].forEach(function (cx) {
    inkBlobs(ctx, [[cx, y + h * 0.8, r]], '#6c4528', ART.ink, 2);
    ctx.fillStyle = ART.woodHi; ctx.beginPath(); ctx.arc(cx, y + h * 0.8, r * 0.35, 0, Math.PI * 2); ctx.fill();
  });
}
function brickDraw(G) {
  var ctx = G.ctx, W = G.W, H = G.H, cs = G.cs, bx = G.bx, by = G.by, size = G.size, i;
  drawLayer(ctx, G.world.shed, 0, 0);
  // the bench: thick wooden frame, dark soil cells
  inkRoundRect(ctx, bx - 12, by - 12, size + 24, size + 24, 12, ART.wood, ART.ink, 2.5);
  ctx.fillStyle = ART.woodHi; ctx.fillRect(bx - 6, by - 9, size + 12, 2.5);
  ctx.fillStyle = '#4a3020'; ctx.fillRect(bx, by, size, size);
  for (var gx = 0; gx < BRICK_N; gx++) for (var gy = 0; gy < BRICK_N; gy++) {
    ctx.fillStyle = (gx + gy) % 2 ? 'rgba(255,220,170,0.05)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(bx + gx * cs, by + gy * cs, cs, cs);
  }
  // the garden gate opening on the right of the cart's row
  var gy0 = by + BRICK_EXIT_ROW * cs;
  ctx.fillStyle = '#4a3020'; ctx.fillRect(bx + size - 1, gy0 + 3, 16, cs - 6);
  paintGlow(ctx, bx + size + 14, gy0 + cs / 2, cs * 0.9, '#ffe9a8', 0.4 + Math.sin(G.t * 2) * 0.1);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.moveTo(bx + size + 4, gy0 + cs / 2 - 7); ctx.lineTo(bx + size + 12, gy0 + cs / 2); ctx.lineTo(bx + size + 4, gy0 + cs / 2 + 7); ctx.closePath(); ctx.fill();
  // hint ghost
  if (G.hint && !G.exitT) {
    var hp = G.pieces[G.hint.i], hx = hp.h ? G.hint.to : hp.fixed, hy = hp.h ? hp.fixed : G.hint.to;
    ctx.save(); ctx.setLineDash([6, 5]); ctx.lineDashOffset = -G.t * 16;
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3;
    sproutRoundRect(ctx, bx + hx * cs + 3, by + hy * cs + 3, (hp.h ? hp.len : 1) * cs - 6, (hp.h ? 1 : hp.len) * cs - 6, 8); ctx.stroke();
    ctx.restore();
  }
  for (i = 0; i < G.pieces.length; i++) {
    var p = G.pieces[i], pos = p.shown;
    var x = bx + (p.h ? pos : p.fixed) * cs, y = by + (p.h ? p.fixed : pos) * cs;
    var w = (p.h ? p.len : 1) * cs, h = (p.h ? 1 : p.len) * cs;
    if (i === 0) {
      if (G.exitT) x += Math.pow(G.exitT / 0.7, 2) * cs * 2.5;
      brickDrawCart(G, x, y, w, h);
      if (G.sel === 0 && G.kbd) { ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3; sproutRoundRect(ctx, x + 1, y + 1, w - 2, h - 2, 9); ctx.stroke(); }
    } else {
      brickDrawCrate(ctx, x, y, w, h, G.crate, G.sel === i && G.kbd);
    }
  }
  drawLayer(ctx, G.world.vignette, 0, 0);
  // board label under the bench
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 13px Nunito,sans-serif';
  var lab = G.practice ? 'Warm-up board ' + (G.tut + 1) + ' of ' + BRICK_TUTORIAL.length
    : 'Board ' + (G.idx + 1) + ' · ' + BRICK_TIERS[G.level.t] + ' · best in ' + G.level.n;
  ctx.fillStyle = 'rgba(255,246,223,0.9)';
  ctx.fillText(lab + '   ·   moves ' + G.moves, W / 2, by + size + 30, W - 20);
  arcadeHud(G, '📦 ' + G.score + (G.score === 1 ? ' board' : ' boards'), fmtNum(Math.max(arcadeHigh('brick'), G.score)));
}

/* ---------------- play ---------------- */
function brickLoad(G) {
  var b;
  if (G.practice) b = BRICK_TUTORIAL[G.tut % BRICK_TUTORIAL.length];
  else { G.idx = brickState().next % BRICK_LEVELS.length; G.level = BRICK_LEVELS[G.idx]; b = G.level.b; }
  G.pieces = brickParse(b);
  G.moves = 0; G.hint = null; G.hintUsed = false; G.exitT = 0; G.sel = 0; G.drag = null; G.lastMoved = -1;
}
/* sliding the same crate again straight after counts as one move, like the solver */
function brickMoved(G, i, to) {
  var p = G.pieces[i];
  if (to === p.pos) { p.shown = p.pos; return; }
  p.pos = p.shown = to;
  if (G.lastMoved !== i) G.moves++;
  G.hint = null; G.lastMoved = i;
  try { sfx('tap'); haptic(6); } catch (e) {}
  if (G.pieces[0].pos === BRICK_N - 2) brickSolved(G);
}
function brickSolved(G) {
  G.exitT = 0.001;
  var stars = 1, n = G.practice ? 0 : G.level.n;
  if (!G.practice) {
    if (G.moves <= n) stars = 3; else if (G.moves <= n + Math.max(2, Math.ceil(n * 0.5))) stars = 2;
    if (G.hintUsed) stars = Math.min(stars, 2);
    var st = brickState();
    st.stars[G.idx] = Math.max(Number(st.stars[G.idx]) || 0, stars);
    st.next = G.idx + 1;
    saveState();
  }
  G.score++;
  var cx = G.bx + G.size, cy = G.by + BRICK_EXIT_ROW * G.cs + G.cs / 2;
  fxBurst(G, cx, cy, ['#ffd75e', '#9ee07f', '#ffffff'], 22, 160);
  fxFloat(G, G.W / 2, G.by + G.size / 2, G.practice ? 'Free!' : ['', '⭐', '⭐⭐', '⭐⭐⭐'][stars]);
  try { sfx('score'); haptic(20); } catch (e) {}
}
function brickStep(G, dt) {
  G.t += dt;
  var i;
  for (i = 0; i < G.pieces.length; i++) { // ease released crates onto their cell
    var p = G.pieces[i];
    if (G.drag && G.drag.i === i) continue;
    p.shown += (p.pos - p.shown) * Math.min(1, dt * 18);
  }
  if (G.exitT) {
    G.exitT += dt;
    if (G.exitT > 1.3) {
      if (G.practice) {
        G.tut++;
        if (G.tut >= BRICK_TUTORIAL.length) { G.finish(); return; }
      }
      brickLoad(G);
    }
  }
}
function brickHint(G) {
  if (!G || G.over || G.paused || G.countdown || G.exitT) return;
  var path = brickSolve(G.pieces);
  if (!path || !path.length) return;
  G.hint = path[0]; G.hintUsed = true; G.sel = G.hint.i;
}
function brickReset(G) {
  if (!G || G.over || G.paused || G.countdown || G.exitT) return;
  var keep = G.hintUsed, moves = G.moves;
  brickLoad(G);
  G.hintUsed = keep; G.moves = moves; // a reset doesn't wipe the move count
}
function brickPointer(G, canvas) {
  function cell(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (G.W / r.width), y: (e.clientY - r.top) * (G.H / r.height) };
  }
  canvas.onpointerdown = function (e) {
    if (e.preventDefault) e.preventDefault();
    if (G.countdown || G.paused || G.exitT || arcadeActive !== G) return;
    var c = cell(e), gx = Math.floor((c.x - G.bx) / G.cs), gy = Math.floor((c.y - G.by) / G.cs);
    if (gx < 0 || gy < 0 || gx >= BRICK_N || gy >= BRICK_N) return;
    var g = brickGrid(G.pieces), i = g[gy * BRICK_N + gx];
    if (i < 0) return;
    G.kbd = false; G.sel = i;
    var r = brickRange(G.pieces, i);
    G.drag = { i: i, start: G.pieces[i].pos, from: G.pieces[i].h ? c.x : c.y, lo: r[0], hi: r[1] };
    try { canvas.setPointerCapture(e.pointerId); } catch (e2) {}
  };
  canvas.onpointermove = function (e) {
    var d = G.drag;
    if (!d) return;
    var c = cell(e), p = G.pieces[d.i];
    var pos = d.start + ((p.h ? c.x : c.y) - d.from) / G.cs;
    p.shown = Math.max(d.lo, Math.min(d.hi, pos));
  };
  canvas.onpointerup = canvas.onpointercancel = function () {
    var d = G.drag;
    if (!d) return;
    G.drag = null;
    brickMoved(G, d.i, Math.round(G.pieces[d.i].shown));
  };
}
function startBrickRun(practice) {
  practice = practice === true;
  var attempt = practice ? 0 : arcadeStartDeduct('brick');
  if (!practice && !attempt) return;
  var wrap = el('brick-wrap');
  if (wrap) wrap.hidden = false;
  var setup = arcadeCanvas('brick-wrap', 'brick-canvas', function (sw) {
    var W0 = Math.max(300, Math.min(sw, 400)), size = Math.min(W0 - 28, 372);
    return { W: W0, H: size + 58 + 54 }; // scaled to fit the window
  });
  if (!setup) return;
  stopArcade();
  if (!practice) arcadeCommitStart('brick');
  arcadeShowRun('brick-wrap', 'brick-over', 'brick-start-card');
  var canvas = setup.canvas;
  var G = {
    ctx: setup.ctx, W: setup.W, H: setup.H, practice: practice, t: 0, tut: 0, score: 0,
    crate: colorOptById(BRICK_CRATES, S.brickCrate).color, hero: arcadeBuddyImage(),
    world: brickWorld(setup.W, setup.H), raf: 0, over: false, kbd: false
  };
  brickBoardGeom(G);
  brickLoad(G);
  arcadeActive = G;
  brickPointer(G, canvas);
  G.onKey = function (k, down) {
    if (!down || G.exitT) return;
    G.kbd = true;
    if (k === ' ') { G.sel = (G.sel + 1) % G.pieces.length; return; }
    var p = G.pieces[G.sel], d = 0;
    if (p.h && (k === 'ArrowLeft' || k === 'a' || k === 'A')) d = -1;
    if (p.h && (k === 'ArrowRight' || k === 'd' || k === 'D')) d = 1;
    if (!p.h && (k === 'ArrowUp' || k === 'w' || k === 'W')) d = -1;
    if (!p.h && (k === 'ArrowDown' || k === 's' || k === 'S')) d = 1;
    if (!d) return;
    var r = brickRange(G.pieces, G.sel), to = p.pos + d;
    if (to < r[0] || to > r[1]) return;
    brickMoved(G, G.sel, to);
  };
  var tools = el('brick-tools');
  if (tools) {
    tools.hidden = false;
    tools.querySelector('[data-brick-hint]').onclick = function () { brickHint(G); };
    tools.querySelector('[data-brick-reset]').onclick = function () { brickReset(G); };
    tools.querySelector('[data-brick-done]').onclick = function () { if (!G.over && !G.countdown) G.finish(); };
  }
  arcadeBoot(G, { gameId: 'brick', live: function () { return arcadeActive === G; },
    step: brickStep, draw: brickDraw, finish: function () {
      if (tools) tools.hidden = true;
      arcadeFinish(G, G.score === 1 ? 'board' : 'boards', [BRICK_CRATES],
        { emoji: '📦', title: 'New best session!', sub: G.score + ' boards cleared — alhamdulillah!' });
    } });
}
function brickThumb(x, w, h) {
  paintSky(x, w, h, [[0, '#5a3d2a'], [1, '#3e2a1d']]);
  paintGlow(x, w * 0.85, 20, 70, '#ffe9a8', 0.3);
  var cs = 30, bx = (w - cs * 6) / 2 - 6, by = (h - cs * 6) / 2 + 2;
  inkRoundRect(x, bx - 8, by - 8, cs * 6 + 16, cs * 6 + 16, 9, ART.wood, ART.ink, 2);
  x.fillStyle = '#4a3020'; x.fillRect(bx, by, cs * 6, cs * 6);
  paintGlow(x, bx + cs * 6 + 10, by + cs * 2.5, 30, '#ffe9a8', 0.5);
  var fake = { ctx: x, hero: null };
  brickDrawCart(fake, bx + cs, by + cs * 2, cs * 2, cs);
  brickDrawCrate(x, bx + cs * 3, by + cs, cs, cs * 2, '#d9ad6f');
  brickDrawCrate(x, bx + cs * 4, by + cs * 2, cs, cs * 3, '#a8743f');
  brickDrawCrate(x, bx, by, cs * 3, cs, '#8fbf86');
  brickDrawCrate(x, bx + cs, by + cs * 4, cs * 2, cs, '#d9ad6f');
  brickDrawCrate(x, bx + cs * 5, by, cs, cs * 2, '#79aee0');
}

arcadeRegister({
  id: 'brick', name: 'Brick Escape', emoji: '📦', group: 'calm',
  tag: 'Slide crates, free the seed-cart', unit: 'boards', practiceSecs: 150, bestLabel: 'Most boards in one sitting',
  lede: '<b>Drag the crates</b> along their length to clear a path, then roll the seed-cart out through the glowing gate. ' +
    'Each attempt opens a session — solve boards back to back while your time lasts. ' + BRICK_LEVELS.length +
    ' boards from Seedling to Master, a 💡 hint when you’re stuck, and stars for solving in few moves.',
  ready: function () {
    var st = brickState(), i = st.next % BRICK_LEVELS.length;
    return 'Next: board ' + (i + 1) + ' · ' + BRICK_TIERS[BRICK_LEVELS[i].t];
  },
  howto: { gesture: 'drag', line: 'Drag a crate along its length. Clear the row so the cart reaches the gate.', keys: 'Space picks a crate · arrows slide it' },
  extraHtml: function () {
    return '<div class="brick-tools" id="brick-tools" hidden>' +
      '<button class="btn-ghost" data-brick-hint>💡 Hint</button>' +
      '<button class="btn-ghost" data-brick-reset>↺ Reset</button>' +
      '<button class="btn-ghost" data-brick-done>Finish</button></div>';
  },
  wardrobe: [{ title: 'Crate finishes', list: BRICK_CRATES,
    get: function () { return S.brickCrate; }, set: function (id) { S.brickCrate = id; } }],
  thumb: brickThumb,
  start: startBrickRun
});
