/* Adhkar Arcade — Vine Snake. Registers itself in the arcade (ARCADE_GAMES in app.js);
   the shared loop, pause, warm-ups and effects live in js/arcade-fx.js. */
'use strict';

/* ---------------- VINE SNAKE ----------------
   Swipe to steer, or tap left/right to turn. Guide the growing vine to the
   water drops without tangling. The walls are open (you wrap round) for the
   first 5 drops; speed rises with every drop. */
var VINE_OPEN_WALLS = 5;
function vineDrop(G) {
  var free = [];
  for (var x = 0; x < G.N; x++) {
    for (var y = 0; y < G.N; y++) {
      var on = false;
      for (var i = 0; i < G.snake.length; i++) {
        if (G.snake[i].x === x && G.snake[i].y === y) { on = true; break; }
      }
      if (!on) free.push({ x: x, y: y });
    }
  }
  if (!free.length) return { x: 0, y: 0 };
  return free[Math.floor(G.rng() * free.length)];
}
function vineQueueDir(G, nd) {
  var last = G.queue.length ? G.queue[G.queue.length - 1] : G.dir;
  if ((nd.x !== -last.x || nd.y !== -last.y) && (nd.x !== last.x || nd.y !== last.y)) {
    if (G.queue.length < 3) G.queue.push(nd);
  }
}
function vineTurn(G, side) {
  var d = G.queue.length ? G.queue[G.queue.length - 1] : G.dir;
  vineQueueDir(G, side < 0 ? { x: d.y, y: -d.x } : { x: -d.y, y: d.x });
}
function vineTick(G) {
  if (G.queue.length) G.dir = G.queue.shift();
  var head = { x: G.snake[0].x + G.dir.x, y: G.snake[0].y + G.dir.y };
  var cell = G.cell;
  if (head.x < 0 || head.y < 0 || head.x >= G.N || head.y >= G.N) {
    if (G.score < VINE_OPEN_WALLS) { head.x = (head.x + G.N) % G.N; head.y = (head.y + G.N) % G.N; }
    else { arcadeDie(G, (G.snake[0].x + 0.5) * cell, (G.snake[0].y + 0.5) * cell, [G.color, '#ffffff']); return; }
  }
  var grows = G.drop && head.x === G.drop.x && head.y === G.drop.y;
  var lim = G.snake.length - (grows ? 0 : 1);
  for (var i = 0; i < lim; i++) {
    if (G.snake[i].x === head.x && G.snake[i].y === head.y) {
      arcadeDie(G, (head.x + 0.5) * cell, (head.y + 0.5) * cell, [G.color, '#ffffff']); return;
    }
  }
  G.snake.unshift(head);
  if (grows) {
    G.score++;
    G.tick = Math.max(80, G.tick - 4);
    var dx = (G.drop.x + 0.5) * cell, dy = (G.drop.y + 0.5) * cell;
    fxBurst(G, dx, dy, ['#5ab8f0', '#bfe6ff', '#ffffff'], 12, 120);
    fxFloat(G, dx, dy - 16, '+1', '#bfe6ff');
    if (G.score === VINE_OPEN_WALLS) fxFloat(G, G.W / 2, G.H / 2, 'The walls are closed now!', '#ffb38a');
    try { sfx('score'); haptic(10); } catch (e) {}
    G.drop = vineDrop(G);
  } else {
    G.snake.pop();
  }
}
function vineStep(G, dt) {
  G.t += dt;
  G.acc += dt * 1000;
  while (G.acc >= G.tick && !G.over && !G.dying) { G.acc -= G.tick; vineTick(G); }
}
/* ---- Greenhouse Bed: a soil plot in a wooden planter under glass ---- */
function vineWorld(W, H, N) {
  var cell = W / N;
  return {
    bed: bakeLayer(W, H, function (x, w, h) {
      paintSky(x, w, h, [[0, '#6b4a33'], [1, '#55392a']]);
      for (var gx = 0; gx < N; gx++) for (var gy = 0; gy < N; gy++) { // furrows
        if ((gx + gy) % 2) continue;
        x.fillStyle = 'rgba(255,220,170,0.06)';
        x.fillRect(gx * cell, gy * cell, cell, cell);
      }
      var r = sproutRng(19), i;
      for (i = 0; i < 70; i++) { // crumbs and pebbles
        var px = r() * w, py = r() * h, pr = 1 + r() * 2.6;
        x.fillStyle = r() < 0.3 ? '#9a8a7a' : 'rgba(40,24,14,0.45)';
        x.beginPath(); x.ellipse(px, py, pr * 1.3, pr, r() * 3, 0, Math.PI * 2); x.fill();
      }
      for (i = 0; i < 12; i++) { // tiny seedlings poking out
        var sx = r() * w, sy = r() * h;
        x.strokeStyle = '#7fd062'; x.lineWidth = 1.4;
        x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx, sy - 5); x.stroke();
        x.fillStyle = '#9ee07f';
        x.beginPath(); x.ellipse(sx - 2.5, sy - 5, 2.5, 1.3, -0.5, 0, Math.PI * 2); x.ellipse(sx + 2.5, sy - 5, 2.5, 1.3, 0.5, 0, Math.PI * 2); x.fill();
      }
    }),
    glass: bakeLayer(W, H, function (x, w, h) { // greenhouse pane reflections
      x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 26;
      x.beginPath(); x.moveTo(w * 0.15, -10); x.lineTo(-10, h * 0.3); x.stroke();
      x.lineWidth = 10;
      x.beginPath(); x.moveTo(w * 0.3, -10); x.lineTo(-10, h * 0.5); x.stroke();
      x.beginPath(); x.moveTo(w + 10, h * 0.6); x.lineTo(w * 0.6, h + 10); x.stroke();
    }),
    vignette: bakeVignette(W, H, 0.35)
  };
}
function vineFrame(ctx, W, H, open, t) {
  var b = 6;
  ctx.fillStyle = ART.wood;
  if (!open) {
    ctx.fillRect(0, 0, W, b); ctx.fillRect(0, H - b, W, b); ctx.fillRect(0, 0, b, H); ctx.fillRect(W - b, 0, b, H);
    ctx.strokeStyle = ART.ink; ctx.lineWidth = 2; ctx.strokeRect(1, 1, W - 2, H - 2); ctx.strokeRect(b, b, W - b * 2, H - b * 2);
    ctx.fillStyle = ART.woodHi; ctx.fillRect(b, b, W - b * 2, 1.5);
    return;
  }
  // gates open: only the corner posts stand, with a soft glow along the edges
  ctx.save();
  ctx.setLineDash([5, 9]); ctx.lineDashOffset = -t * 18;
  ctx.strokeStyle = 'rgba(159,224,184,0.7)'; ctx.lineWidth = 2.5;
  ctx.strokeRect(3, 3, W - 6, H - 6);
  ctx.restore();
  var posts = [[0, 0], [W - 14, 0], [0, H - 14], [W - 14, H - 14]];
  for (var i = 0; i < posts.length; i++) inkRoundRect(ctx, posts[i][0] + 1, posts[i][1] + 1, 12, 12, 3, ART.wood, ART.ink, 1.8);
}
function vineDraw(G) {
  var ctx = G.ctx, W = G.W, H = G.H, cell = G.cell, wd = G.world;
  drawLayer(ctx, wd.bed, 0, 0);
  if (G.drop) {
    var dx = (G.drop.x + 0.5) * cell, dy = (G.drop.y + 0.5) * cell;
    softShadow(ctx, dx, dy + cell * 0.45, cell * 0.35, cell * 0.12, 0.3);
    paintGlow(ctx, dx, dy, cell * 1.1, '#bfe8ff', 0.3 + Math.sin(G.t * 4) * 0.1);
    drawWaterDrop(ctx, dx, dy, cell * 1.05, G.t);
  }
  drawVine(ctx, G, G.t);
  drawLayer(ctx, wd.glass, 0, 0);
  vineFrame(ctx, W, H, G.score < VINE_OPEN_WALLS, G.t);
  drawLayer(ctx, wd.vignette, 0, 0);
  arcadeHud(G, '💧 ' + G.score, fmtNum(Math.max(arcadeHigh('vine'), G.score)));
  if (G.score < VINE_OPEN_WALLS) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 12px Nunito,sans-serif'; ctx.fillStyle = 'rgba(255,246,223,0.85)';
    var left = VINE_OPEN_WALLS - G.score;
    ctx.fillText('Gates open for ' + left + ' more drop' + (left === 1 ? '' : 's'), W / 2, H - 16);
  }
}
function vineThumb(x, w, h) {
  var N = 12, cell = h / 8;
  paintSky(x, w, h, [[0, '#6b4a33'], [1, '#55392a']]);
  for (var gx = 0; gx < w / cell; gx++) for (var gy = 0; gy < 8; gy++) if (!((gx + gy) % 2)) { x.fillStyle = 'rgba(255,220,170,0.06)'; x.fillRect(gx * cell, gy * cell, cell, cell); }
  var fake = { cell: cell, color: '#4caf50', dir: { x: 1, y: 0 },
    snake: [{ x: 6, y: 3 }, { x: 5, y: 3 }, { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 3, y: 4 }, { x: 2, y: 4 }, { x: 2, y: 5 }] };
  drawWaterDrop(x, 9.5 * cell, 3.5 * cell, cell * 1.05, 0);
  drawVine(x, fake, 0);
  vineFrame(x, w, h, false, 0);
  x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 18;
  x.beginPath(); x.moveTo(w * 0.3, -10); x.lineTo(w * 0.05, h + 10); x.stroke();
}
function vineGameOver(G) {
  arcadeFinish(G, 'drops', [VINE_COLORS],
    { emoji: '🌿', title: 'New best vine!', sub: fmtNum(G.score) + ' drops — alhamdulillah!' });
}
function startVineRun(practice) {
  practice = practice === true;
  var attempt = practice ? 0 : arcadeStartDeduct('vine');
  if (!practice && !attempt) return;
  var wrap = el('vine-wrap');
  if (wrap) wrap.hidden = false;
  var setup = arcadeCanvas('vine-wrap', 'vine-canvas', function (sw, sh) {
    var side = Math.max(280, Math.min(sw, sh)); // square board as big as the window allows
    return { W: side, H: side };
  });
  if (!setup) return;
  stopArcade();
  if (!practice) arcadeCommitStart('vine');
  arcadeShowRun('vine-wrap', 'vine-over', 'vine-start-card');
  var canvas = setup.canvas;
  var N = 17, cell = setup.W / N;
  var G = {
    ctx: setup.ctx, W: setup.W, H: setup.W, N: N, cell: cell, practice: practice,
    rng: sproutRng(practice ? (Math.random() * 1e9) | 0 : attempt * 224737 + 11),
    snake: [{ x: 4, y: 8 }, { x: 3, y: 8 }, { x: 2, y: 8 }], // left-of-center, moving right: full runway before the far wall
    dir: { x: 1, y: 0 }, queue: [], drop: null, t: 0,
    score: 0, acc: 0, tick: 220, over: false, raf: 0, world: vineWorld(setup.W, setup.W, N),
    color: colorOptById(VINE_COLORS, S.vineColor).color || '#4caf50',
    pdown: null
  };
  G.drop = vineDrop(G);
  arcadeActive = G;
  canvas.onpointerdown = function (e) {
    if (e.preventDefault) e.preventDefault();
    if (G.countdown || G.paused) return;
    G.pdown = { x: e.clientX, y: e.clientY };
  };
  canvas.onpointerup = function (e) {
    if (!G.pdown || arcadeActive !== G || G.over || G.dying) { G.pdown = null; return; }
    var dx = e.clientX - G.pdown.x, dy = e.clientY - G.pdown.y;
    G.pdown = null;
    if (Math.hypot(dx, dy) < 24) {
      try {
        var r = canvas.getBoundingClientRect();
        var hx = (G.snake[0].x + 0.5) * G.cell;
        vineTurn(G, (e.clientX - r.left) * (G.W / r.width) < hx ? -1 : 1);
      } catch (err) {}
    } else if (Math.abs(dx) > Math.abs(dy)) {
      vineQueueDir(G, { x: dx > 0 ? 1 : -1, y: 0 });
    } else {
      vineQueueDir(G, { x: 0, y: dy > 0 ? 1 : -1 });
    }
    if (e.preventDefault) e.preventDefault();
  };
  G.onKey = function (k, down) {
    if (!down) return;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') vineQueueDir(G, { x: 0, y: -1 });
    else if (k === 'ArrowDown' || k === 's' || k === 'S') vineQueueDir(G, { x: 0, y: 1 });
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') vineQueueDir(G, { x: -1, y: 0 });
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') vineQueueDir(G, { x: 1, y: 0 });
  };
  arcadeBoot(G, { gameId: 'vine', live: function () { return arcadeActive === G; },
    step: vineStep, draw: vineDraw, finish: function () { vineGameOver(G); } });
}

arcadeRegister({
  id: 'vine', name: 'Vine Snake', emoji: '🌿', group: 'action',
  tag: 'Grow, turn & chase water', unit: 'drops', bestLabel: 'Best vine',
  lede: '<b>Swipe to steer</b>, or tap the left/right side to turn. Guide your growing vine to the water drops ' +
    'without tangling yourself — the walls stay open for your first 5 drops, and every drop speeds you up. ' +
    'New vine colors unlock at score milestones.',
  ready: function () { return 'Ready to grow?'; },
  wardrobe: [{ title: 'Vine colors', list: VINE_COLORS,
    get: function () { return S.vineColor; }, set: function (id) { S.vineColor = id; } }],
  thumb: vineThumb,
  start: startVineRun
});
