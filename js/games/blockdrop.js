/* Adhkar Arcade — Block Drop, "Terrace Garden" (action shelf).
   Seed packets of four squares fall into a 10x20 garden bed; fill a row to
   plant it and it bursts into blooms. Ghost piece, next preview, simple wall
   kicks, a lock delay and a slow start (speed rises only every 10 rows).
   Touch: drag sideways to move, drag down to sow faster, tap to turn, flick
   down to drop; plus a big on-screen pad. Keys: arrows, ↑ turns, Space drops. */
'use strict';

var BD_COLS = 10, BD_ROWS = 20;
var BD_SHAPES = [ // each: cells in a 4x4 box for the spawn orientation, plus a packet colour
  { cells: [[0, 1], [1, 1], [2, 1], [3, 1]], color: '#e8913a' },
  { cells: [[1, 0], [2, 0], [1, 1], [2, 1]], color: '#8fbf86' },
  { cells: [[1, 0], [0, 1], [1, 1], [2, 1]], color: '#f48fbd' },
  { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], color: '#ffd75e' },
  { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], color: '#79aee0' },
  { cells: [[0, 0], [0, 1], [1, 1], [2, 1]], color: '#b48be0' },
  { cells: [[2, 0], [0, 1], [1, 1], [2, 1]], color: '#e0574f' }
];
var BD_LINE_PTS = [0, 100, 300, 500, 800];
var BD_PACKETS = [
  { id: 'pk-plain', name: 'Plain Packets', emoji: '🟫', at: 0 },
  { id: 'pk-seeds', name: 'Seed Dots', emoji: '🌰', at: 2000 },
  { id: 'pk-stripes', name: 'Garden Stripes', emoji: '🎏', at: 5000 },
  { id: 'pk-flower', name: 'Flower Stamp', emoji: '🌼', at: 10000 },
  { id: 'pk-gold', name: 'Gold Foil', emoji: '✨', at: 20000 }
];

/* ---------------- rules (pure, testable) ---------------- */
function bdNewBoard() { var b = []; for (var y = 0; y < BD_ROWS; y++) b.push(new Array(BD_COLS).fill(null)); return b; }
function bdPieceCells(p) { // rotate the shape's cells r quarter turns inside its box
  var sh = BD_SHAPES[p.k], n = p.k === 0 ? 4 : 3, out = [];
  for (var i = 0; i < 4; i++) {
    var cx = sh.cells[i][0], cy = sh.cells[i][1];
    if (p.k === 1) { out.push([p.x + cx, p.y + cy]); continue; } // the square never turns
    for (var r = 0; r < p.r; r++) { var t = cx; cx = n - 1 - cy; cy = t; }
    out.push([p.x + cx, p.y + cy]);
  }
  return out;
}
function bdFits(board, p) {
  var c = bdPieceCells(p);
  for (var i = 0; i < 4; i++) {
    var x = c[i][0], y = c[i][1];
    if (x < 0 || x >= BD_COLS || y >= BD_ROWS) return false;
    if (y >= 0 && board[y][x]) return false;
  }
  return true;
}
function bdTry(board, p, dx, dy, dr) {
  var q = { k: p.k, x: p.x + dx, y: p.y + dy, r: (p.r + dr + 4) % 4 };
  return bdFits(board, q) ? q : null;
}
/* turning with simple kicks: in place, then nudged sideways, then up one */
function bdRotate(board, p, dir) {
  var kicks = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]];
  for (var i = 0; i < kicks.length; i++) { var q = bdTry(board, p, kicks[i][0], kicks[i][1], dir || 1); if (q) return q; }
  return null;
}
function bdDropY(board, p) { var q = p; while (true) { var n = bdTry(board, q, 0, 1, 0); if (!n) return q; q = n; } }
function bdLock(board, p) {
  var c = bdPieceCells(p), color = BD_SHAPES[p.k].color, above = false;
  for (var i = 0; i < 4; i++) { if (c[i][1] < 0) above = true; else board[c[i][1]][c[i][0]] = color; }
  return above;
}
function bdClearRows(board) {
  var rows = [];
  for (var y = BD_ROWS - 1; y >= 0; y--) if (board[y].every(function (v) { return v; })) rows.push(y);
  for (var i = 0; i < rows.length; i++) board.splice(rows[i], 1);
  for (i = 0; i < rows.length; i++) board.unshift(new Array(BD_COLS).fill(null));
  return rows;
}
function bdLevel(lines) { return 1 + Math.floor(lines / 10); }
function bdFallSecs(level) { return Math.max(0.1, 0.9 * Math.pow(0.85, level - 1)); }

/* ---------------- run ---------------- */
function bdBag(G) {
  if (!G.bag.length) { G.bag = [0, 1, 2, 3, 4, 5, 6]; for (var i = 6; i > 0; i--) { var j = Math.floor(G.rng() * (i + 1)), t = G.bag[i]; G.bag[i] = G.bag[j]; G.bag[j] = t; } }
  return G.bag.pop();
}
function bdSpawn(G) {
  var k = G.next; G.next = bdBag(G);
  G.cur = { k: k, x: k === 0 ? 3 : 3, y: k === 0 ? -1 : 0, r: 0 };
  G.fallT = 0; G.lockT = 0; G.lockMoves = 0;
  if (!bdFits(G.board, G.cur)) { bdTopOut(G); return false; }
  return true;
}
function bdTopOut(G) {
  var mx = G.bx + G.cs * BD_COLS / 2, my = G.by + G.cs * 2;
  arcadeDie(G, mx, my, ['#f48fbd', '#ffd75e', '#9ee07f']);
}
function bdLockPiece(G) {
  var above = bdLock(G.board, G.cur);
  var rows = bdClearRows(G.board);
  if (rows.length) {
    var lv = bdLevel(G.lines);
    G.score += BD_LINE_PTS[rows.length] * lv;
    G.lines += rows.length;
    for (var i = 0; i < rows.length; i++) {
      var ry = G.by + (rows[i] + 0.5) * G.cs;
      for (var x = 0; x < BD_COLS; x += 2) fxBurst(G, G.bx + (x + 0.5) * G.cs, ry, ['#f48fbd', '#ffd75e', '#ffffff', '#9ee07f'], 3, 120);
    }
    G.bloomRows = { ys: rows.slice(), t: 0.45 };
    fxFloat(G, G.bx + G.cs * BD_COLS / 2, G.by + rows[0] * G.cs, ['', 'Planted!', 'Double row!', 'Triple row!', 'Full terrace!'][rows.length] + ' +' + BD_LINE_PTS[rows.length] * lv);
    try { sfx('score'); haptic(rows.length * 10); } catch (e) {}
    if (bdLevel(G.lines) > lv) { fxFloat(G, G.bx + G.cs * BD_COLS / 2, G.by + G.cs * 8, 'Level ' + bdLevel(G.lines) + '!', '#9fe0b8'); }
  } else {
    try { sfx('tap'); } catch (e) {}
  }
  if (above) { bdTopOut(G); return; }
  bdSpawn(G);
}
function bdMove(G, dx) {
  var q = bdTry(G.board, G.cur, dx, 0, 0);
  if (!q) return false;
  G.cur = q; bdTouchLock(G); return true;
}
function bdTouchLock(G) { if (G.lockT > 0 && G.lockMoves < 15) { G.lockT = 0; G.lockMoves++; } }
function bdTurn(G) {
  var q = bdRotate(G.board, G.cur, 1);
  if (q) { G.cur = q; bdTouchLock(G); try { sfx('flip'); } catch (e) {} }
}
function bdSoft(G) {
  var q = bdTry(G.board, G.cur, 0, 1, 0);
  if (q) { G.cur = q; G.score += 1; G.fallT = 0; return true; }
  return false;
}
function bdHard(G) {
  var land = bdDropY(G.board, G.cur);
  G.score += 2 * (land.y - G.cur.y);
  G.cur = land;
  fxShake(G, 3);
  bdLockPiece(G);
}
function bdStep(G, dt) {
  G.t += dt;
  if (G.bloomRows) { G.bloomRows.t -= dt; if (G.bloomRows.t <= 0) G.bloomRows = null; }
  if (G.held) { // on-screen pad auto-repeat
    G.held.t -= dt;
    if (G.held.t <= 0) { G.held.t = 0.07; if (G.held.k === 'L') bdMove(G, -1); else if (G.held.k === 'R') bdMove(G, 1); else if (G.held.k === 'D') bdSoft(G); }
  }
  var grounded = !bdTry(G.board, G.cur, 0, 1, 0);
  if (grounded) {
    G.lockT += dt;
    if (G.lockT >= 0.5) bdLockPiece(G);
    return;
  }
  G.lockT = 0;
  G.fallT += dt;
  var f = bdFallSecs(bdLevel(G.lines));
  while (G.fallT >= f && !G.dying) {
    G.fallT -= f;
    var q = bdTry(G.board, G.cur, 0, 1, 0);
    if (q) G.cur = q; else break;
  }
}

/* ---------------- drawing ---------------- */
function bdWorld(W, H) {
  return {
    hill: bakeLayer(W, H, function (x, w, h) {
      paintSky(x, w, h, [[0, '#8fd0f5'], [0.55, '#ffe3b0'], [1, '#f6c987']]);
      paintGlow(x, w * 0.8, h * 0.18, 90, '#fff2c4', 0.6);
      var steps = 6;
      for (var i = 0; i < steps; i++) { // stepped terraces climbing the hillside
        var ty = h * 0.3 + i * h * 0.12, shade = artMix('#9ccf7c', '#4f8a43', i / steps);
        x.fillStyle = shade;
        x.beginPath(); x.moveTo(0, ty + 12); x.quadraticCurveTo(w * 0.5, ty - 10, w, ty + 6); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill();
        x.strokeStyle = 'rgba(90,60,30,0.45)'; x.lineWidth = 3;
        x.beginPath(); x.moveTo(0, ty + 14); x.quadraticCurveTo(w * 0.5, ty - 8, w, ty + 8); x.stroke();
        x.fillStyle = artRgba('#2f6b46', 0.35);
        for (var px = 8 + (i % 2) * 10; px < w; px += 20) { x.beginPath(); x.arc(px, ty + 20 + Math.sin(px) * 2, 4, 0, Math.PI * 2); x.fill(); }
      }
    }),
    vignette: bakeVignette(W, H, 0.3)
  };
}
function bdTile(ctx, x, y, s, color, style, alpha) {
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  inkRoundRect(ctx, x + 1, y + 1, s - 2, s - 2, s * 0.18, color, ART.ink, 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 3, y + 3, s - 6, s * 0.18); // the packet's folded top
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + 3, y + s - 6, s - 6, 3);
  if (style === 'pk-seeds') {
    ctx.fillStyle = 'rgba(80,50,20,0.55)';
    ctx.beginPath(); ctx.arc(x + s * 0.35, y + s * 0.55, 1.6, 0, Math.PI * 2); ctx.arc(x + s * 0.62, y + s * 0.48, 1.6, 0, Math.PI * 2); ctx.arc(x + s * 0.5, y + s * 0.72, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (style === 'pk-stripes') {
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(x + 3, y + s * 0.45, s - 6, 2.5); ctx.fillRect(x + 3, y + s * 0.65, s - 6, 2.5);
  } else if (style === 'pk-flower') {
    paintFlower(ctx, x + s / 2, y + s * 0.58, s * 0.12, 'rgba(255,255,255,0.85)', '#ffd75e');
  } else if (style === 'pk-gold') {
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 2; ctx.strokeRect(x + 4, y + 4, s - 8, s - 8);
  }
  ctx.globalAlpha = 1;
}
function bdLayout(G) {
  var cs = Math.floor(Math.min((G.W - 112) / BD_COLS, (G.H - 70) / BD_ROWS, 24));
  G.cs = cs; G.bx = 14; G.by = 56; G.px = G.bx + cs * BD_COLS + 16;
}
function bdDraw(G) {
  var ctx = G.ctx, W = G.W, H = G.H, cs = G.cs, bx = G.bx, by = G.by, x, y, i;
  drawLayer(ctx, G.world.hill, 0, 0);
  // the wooden garden bed
  inkRoundRect(ctx, bx - 8, by - 6, cs * BD_COLS + 16, cs * BD_ROWS + 14, 8, ART.wood, ART.ink, 2.5);
  ctx.fillStyle = '#4a3020'; ctx.fillRect(bx, by, cs * BD_COLS, cs * BD_ROWS);
  ctx.fillStyle = 'rgba(255,220,170,0.05)';
  for (x = 0; x < BD_COLS; x += 2) ctx.fillRect(bx + x * cs, by, cs, cs * BD_ROWS);
  for (y = 0; y < BD_ROWS; y++) for (x = 0; x < BD_COLS; x++) if (G.board[y][x]) bdTile(ctx, bx + x * cs, by + y * cs, cs, G.board[y][x], G.style);
  if (G.bloomRows) { // a flash of blossom where rows were planted
    ctx.fillStyle = 'rgba(255,240,200,' + (G.bloomRows.t * 1.4) + ')';
    for (i = 0; i < G.bloomRows.ys.length; i++) ctx.fillRect(bx, by + (G.bloomRows.ys[i] - i) * cs, cs * BD_COLS, cs);
  }
  if (G.cur && !G.dying) {
    var ghost = bdDropY(G.board, G.cur), gc = bdPieceCells(ghost), c = bdPieceCells(G.cur), col = BD_SHAPES[G.cur.k].color;
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = artRgba(col, 0.9); ctx.lineWidth = 2;
    for (i = 0; i < 4; i++) if (gc[i][1] >= 0) { sproutRoundRect(ctx, bx + gc[i][0] * cs + 3, by + gc[i][1] * cs + 3, cs - 6, cs - 6, 4); ctx.stroke(); }
    ctx.restore();
    for (i = 0; i < 4; i++) if (c[i][1] >= 0) bdTile(ctx, bx + c[i][0] * cs, by + c[i][1] * cs, cs, col, G.style);
  }
  // side panel: a little chalk sign
  var px = G.px, pw = W - px - 10;
  inkRoundRect(ctx, px, by, pw, 96, 8, '#33453a', ART.ink, 2);
  ctx.fillStyle = '#eaf2dc'; ctx.font = '800 12px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText('Next', px + pw / 2, by + 8);
  var ns = Math.min(16, (pw - 16) / 4), nc = bdPieceCells({ k: G.next, x: 0, y: 0, r: 0 });
  var minX = 9, maxX = 0, minY = 9, maxY = 0;
  nc.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
  var ox = px + pw / 2 - (maxX - minX + 1) * ns / 2, oy = by + 56 - (maxY - minY + 1) * ns / 2;
  nc.forEach(function (p) { bdTile(ctx, ox + (p[0] - minX) * ns, oy + (p[1] - minY) * ns, ns, BD_SHAPES[G.next].color, G.style); });
  inkRoundRect(ctx, px, by + 106, pw, 74, 8, '#33453a', ART.ink, 2);
  ctx.fillStyle = '#eaf2dc'; ctx.font = '700 11px Nunito,sans-serif';
  ctx.fillText('Rows', px + pw / 2, by + 114); ctx.fillText('Level', px + pw / 2, by + 146);
  ctx.font = '900 15px Nunito,sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(String(G.lines), px + pw / 2, by + 127); ctx.fillText(String(bdLevel(G.lines)), px + pw / 2, by + 159);
  // a potted sunflower keeping watch beside the bed
  bloomDrawFlowerSafe(ctx, px + pw / 2, by + cs * BD_ROWS - 14, G.t);
  drawLayer(ctx, G.world.vignette, 0, 0);
  arcadeHud(G, '🌼 ' + fmtNum(G.score), fmtNum(Math.max(arcadeHigh('blockdrop'), G.score)));
}
function bloomDrawFlowerSafe(ctx, x, y, t) {
  if (typeof bloomDrawFlower === 'function') bloomDrawFlower(ctx, x, y - 18, 2, 1, '#ffd75e', 0.6, t);
  inkRoundRect(ctx, x - 14, y - 20, 28, 22, 4, '#c8693f', ART.ink, 2);
}

/* ---------------- input ---------------- */
function bdPointer(G, canvas) {
  var d = null;
  function pt(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (G.W / r.width), y: (e.clientY - r.top) * (G.H / r.height) }; }
  canvas.onpointerdown = function (e) {
    if (e.preventDefault) e.preventDefault();
    if (G.countdown || G.paused || G.dying || arcadeActive !== G) return;
    var p = pt(e);
    d = { x0: p.x, y0: p.y, ax: p.x, ay: p.y, t0: nowMs(), moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch (e2) {}
  };
  canvas.onpointermove = function (e) {
    if (!d || G.paused || G.dying) return;
    var p = pt(e);
    while (p.x - d.ax > G.cs) { bdMove(G, 1); d.ax += G.cs; d.moved = true; }
    while (d.ax - p.x > G.cs) { bdMove(G, -1); d.ax -= G.cs; d.moved = true; }
    while (p.y - d.ay > G.cs) { bdSoft(G); d.ay += G.cs; d.moved = true; }
  };
  canvas.onpointerup = function (e) {
    if (!d) return;
    var p = pt(e), dt = nowMs() - d.t0, dy = p.y - d.y0, dx = p.x - d.x0;
    var dd = d; d = null;
    if (G.paused || G.dying || G.countdown) return;
    if (dy > G.cs * 2 && dt < 220 && Math.abs(dy) > Math.abs(dx) * 1.5) { bdHard(G); return; } // flick down
    if (!dd.moved && Math.abs(dx) < 10 && Math.abs(dy) < 10) bdTurn(G);
  };
  canvas.onpointercancel = function () { d = null; };
}
function bdPad(G) {
  var pad = el('blockdrop-pad');
  if (!pad) return;
  pad.hidden = false;
  var btns = pad.querySelectorAll('[data-bd]');
  for (var i = 0; i < btns.length; i++) {
    (function (b) {
      var k = b.getAttribute('data-bd');
      b.onpointerdown = function (e) {
        if (e.preventDefault) e.preventDefault();
        if (G.countdown || G.paused || G.dying || arcadeActive !== G) return;
        if (k === 'L') bdMove(G, -1); else if (k === 'R') bdMove(G, 1);
        else if (k === 'D') bdSoft(G); else if (k === 'T') bdTurn(G); else if (k === 'H') { bdHard(G); return; }
        if (k === 'L' || k === 'R' || k === 'D') G.held = { k: k, t: 0.22 };
      };
      b.onpointerup = b.onpointerleave = b.onpointercancel = function () { G.held = null; };
      b.onclick = function (e) { if (e.detail === 0 && !G.countdown && !G.paused) { // keyboard activation of a pad button
        if (k === 'L') bdMove(G, -1); else if (k === 'R') bdMove(G, 1); else if (k === 'D') bdSoft(G); else if (k === 'T') bdTurn(G); else if (k === 'H') bdHard(G); } };
    })(btns[i]);
  }
}
function startBlockDropRun(practice) {
  practice = practice === true;
  var attempt = practice ? 0 : arcadeStartDeduct('blockdrop');
  if (!practice && !attempt) return;
  var wrap = el('blockdrop-wrap');
  if (wrap) wrap.hidden = false;
  var W0 = (wrap && wrap.clientWidth) || 340;
  var cs = Math.floor(Math.min((W0 - 112) / BD_COLS, 24));
  var setup = arcadeCanvas('blockdrop-wrap', 'blockdrop-canvas', cs * BD_ROWS + 76);
  if (!setup) return;
  stopArcade();
  if (!practice) arcadeCommitStart('blockdrop');
  arcadeShowRun('blockdrop-wrap', 'blockdrop-over', 'blockdrop-start-card');
  var G = {
    ctx: setup.ctx, W: setup.W, H: setup.H, practice: practice, t: 0,
    rng: sproutRng(practice ? (Math.random() * 1e9) | 0 : attempt * 7919 + 31),
    board: bdNewBoard(), bag: [], next: 0, cur: null, score: 0, lines: 0,
    fallT: 0, lockT: 0, lockMoves: 0, held: null, bloomRows: null,
    style: (colorOptById(BD_PACKETS, S.bdPacket) || BD_PACKETS[0]).id,
    world: bdWorld(setup.W, setup.H), raf: 0, over: false
  };
  bdLayout(G);
  G.next = bdBag(G);
  bdSpawn(G);
  arcadeActive = G;
  bdPointer(G, setup.canvas);
  bdPad(G);
  G.onKey = function (k, down, rep) {
    if (!down) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') bdMove(G, -1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') bdMove(G, 1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') bdSoft(G);
    else if (!rep && (k === 'ArrowUp' || k === 'w' || k === 'W')) bdTurn(G);
    else if (!rep && k === ' ') bdHard(G);
  };
  arcadeBoot(G, { gameId: 'blockdrop', live: function () { return arcadeActive === G; },
    step: bdStep, draw: bdDraw, finish: function () {
      var pad = el('blockdrop-pad'); if (pad) pad.hidden = true;
      arcadeFinish(G, 'pts', [BD_PACKETS], { emoji: '🌼', title: 'New best terrace!', sub: fmtNum(G.score) + ' points · ' + G.lines + ' rows planted — alhamdulillah!' });
    } });
}
function bdThumb(x, w, h) {
  paintSky(x, w, h, [[0, '#8fd0f5'], [0.6, '#ffe3b0'], [1, '#f6c987']]);
  for (var i = 0; i < 4; i++) {
    var ty = h * 0.3 + i * h * 0.18;
    x.fillStyle = artMix('#9ccf7c', '#4f8a43', i / 4);
    x.beginPath(); x.moveTo(0, ty + 10); x.quadraticCurveTo(w * 0.5, ty - 8, w, ty + 4); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  }
  var cs = 15, bx = w / 2 - cs * 5, by = 14;
  inkRoundRect(x, bx - 6, by - 4, cs * 10 + 12, cs * 10 + 10, 6, ART.wood, ART.ink, 2);
  x.fillStyle = '#4a3020'; x.fillRect(bx, by, cs * 10, cs * 10);
  var rows = ['..........', '..........', '....22....', '....22....', '..........', '.........0', '6......3.0', '66.4433330', '56644.1100', '55664411.0'];
  for (var y = 0; y < 10; y++) for (var c = 0; c < 10; c++) { var ch = rows[y][c]; if (ch !== '.') bdTile(x, bx + c * cs, by + y * cs, cs, BD_SHAPES[Number(ch)].color, 'pk-plain'); }
  paintFlower(x, bx - 26, h - 30, 7, '#f48fbd');
  paintFlower(x, bx + cs * 10 + 30, h - 40, 8, '#ffd75e');
}

arcadeRegister({
  id: 'blockdrop', name: 'Block Drop', emoji: '🌼', group: 'action',
  tag: 'Sow packets, plant full rows', unit: 'pts', bestLabel: 'Best terrace',
  lede: 'Seed packets fall into the garden bed. <b>Drag sideways to move, tap to turn, flick down to drop</b> — or use the big buttons. ' +
    'Fill a whole row to plant it and watch it bloom. It starts slow and speeds up only every 10 rows. New packet designs unlock as your best grows.',
  ready: function () { return 'Ready to plant?'; },
  howto: { gesture: 'drag', line: 'Drag to move, tap to turn, flick down to drop. Fill rows to plant them!', keys: '← → move · ↑ turns · ↓ faster · Space drops' },
  extraHtml: function () {
    return '<div class="bd-pad" id="blockdrop-pad" hidden>' +
      '<button class="btn-ghost" data-bd="L" aria-label="Move left">←</button>' +
      '<button class="btn-ghost" data-bd="T" aria-label="Turn">↻</button>' +
      '<button class="btn-ghost" data-bd="D" aria-label="Move down faster">↓</button>' +
      '<button class="btn-ghost" data-bd="R" aria-label="Move right">→</button>' +
      '<button class="btn-ghost" data-bd="H" aria-label="Drop">⤓</button></div>';
  },
  wardrobe: [{ title: 'Packet designs', list: BD_PACKETS,
    get: function () { return S.bdPacket; }, set: function (id) { S.bdPacket = id; } }],
  thumb: bdThumb,
  start: startBlockDropRun
});
