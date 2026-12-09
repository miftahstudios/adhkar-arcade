/* Adhkar Arcade — Firefly Flight. Registers itself in the arcade (ARCADE_GAMES in app.js);
   the shared loop, pause, warm-ups and effects live in js/arcade-fx.js. */
'use strict';

/* ---------------- FIREFLY FLIGHT ----------------
   Tap to flap through the arches. The firefly hovers until your first tap;
   the first arches are wide with gentle height changes, then they narrow
   and speed rises with score. One point per arch. */
function fireflyFlap(G) {
  if (G.over || G.dying) return;
  G.hover = false;
  G.vy = -400;
  G.flapT = 0.2;
}
function startFireflyRun(practice) {
  practice = practice === true;
  var attempt = practice ? 0 : arcadeStartDeduct('firefly');
  if (!practice && !attempt) return;
  var wrap = el('firefly-wrap');
  if (wrap) wrap.hidden = false;
  var setup = arcadeCanvas('firefly-wrap', 'firefly-canvas', 480);
  if (!setup) return;
  stopArcade();
  if (!practice) arcadeCommitStart('firefly');
  arcadeShowRun('firefly-wrap', 'firefly-over', 'firefly-start-card');
  var canvas = setup.canvas;
  var W = setup.W, H = setup.H;
  var G = {
    ctx: setup.ctx, W: W, H: H, practice: practice,
    rng: sproutRng(practice ? (Math.random() * 1e9) | 0 : attempt * 1299709 + 3),
    x: Math.round(W * 0.35), y: Math.round(H * 0.45), vy: 0, r: 12, t: 0, flapT: 0,
    hover: true, scroll: 0, archCount: 0, lastGy: Math.round(H * 0.45),
    arches: [], nextX: W + 120, score: 0, over: false, raf: 0, world: fireflyWorld(W, H),
    glow: colorOptById(FIREFLY_GLOWS, S.fireflyGlow).color || '#ffd94d'
  };
  arcadeActive = G;
  canvas.onpointerdown = function (e) {
    if (e.preventDefault) e.preventDefault();
    if (G.countdown || G.paused) return;
    if (arcadeActive === G) fireflyFlap(G);
  };
  G.onKey = function (k, down, rep) {
    if (down && !rep && (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W')) fireflyFlap(G);
  };
  arcadeBoot(G, { gameId: 'firefly', live: function () { return arcadeActive === G; },
    step: fireflyStep, draw: fireflyDraw, finish: function () { fireflyGameOver(G); } });
}
function fireflyStep(G, dt) {
  G.t += dt;
  G.flapT = Math.max(0, G.flapT - dt);
  if (G.hover) { G.y = G.H * 0.45 + Math.sin(G.t * 3) * 8; return; } // waits for the first tap
  var speed = Math.min(430, 195 + G.score * 2.4);
  G.vy += 1200 * dt;
  if (G.vy > 800) G.vy = 800;
  G.y += G.vy * dt;
  G.scroll += speed * dt;
  var i, a;
  for (i = 0; i < G.arches.length; i++) {
    a = G.arches[i];
    a.x -= speed * dt;
    if (!a.passed && a.x + a.w < G.x) {
      a.passed = true; G.score++;
      fxFloat(G, G.x, G.y - 30, '+1');
      fxBurst(G, G.x, G.y, [G.glow, '#ffffff'], 8, 110);
      try { sfx('score'); haptic(8); } catch (e) {}
    }
  }
  G.nextX -= speed * dt; // scroll the spawn cursor with the world so arches keep coming
  while (G.nextX < G.W + 160) {
    var gapH = Math.max(112, 200 - G.score * 2.2);
    var gy;
    if (G.archCount < 10) { // gentle start: small height changes between neighbours
      gy = G.lastGy + (G.rng() - 0.5) * 240;
      gy = Math.max(100, Math.min(G.H - 100, gy));
    } else {
      gy = 100 + G.rng() * (G.H - 200);
    }
    G.lastGy = gy; G.archCount++;
    G.arches.push({ x: G.nextX, gapY: gy, gapH: gapH, w: 56, passed: false });
    G.nextX += 235 + G.rng() * 60;
  }
  G.arches = G.arches.filter(function (x) { return x.x + x.w > -60; });
  if (G.y - G.r < 0 || G.y + G.r > G.H) { arcadeDie(G, G.x, Math.max(8, Math.min(G.H - 8, G.y)), [G.glow, '#ffffff']); return; }
  for (i = 0; i < G.arches.length; i++) {
    a = G.arches[i];
    if (G.x + G.r > a.x && G.x - G.r < a.x + a.w) {
      if (G.y - G.r < a.gapY - a.gapH / 2 || G.y + G.r > a.gapY + a.gapH / 2) {
        arcadeDie(G, G.x, G.y, [G.glow, '#ffffff']); return;
      }
    }
  }
}
/* ---- Moonlit Meadow: moon over a pond, reeds and rose trellises ---- */
function fireflyWorld(W, H) {
  return {
    sky: bakeLayer(W, H, function (x, w, h) {
      paintSky(x, w, h, [[0, '#0e1838'], [0.55, '#22305e'], [1, '#3b4a7a']]);
      paintStars(x, w, h * 0.6, 50, 17);
      paintMoon(x, w * 0.7, h * 0.2, 22);
    }),
    far: bakeLayer(640, H, function (x, w, h) {
      paintHills(x, w, h, h * 0.7, 40, '#1d2a4c', 'rgba(200,220,255,0.18)', 41);
      for (var i = 0; i < 6; i++) paintTree(x, 50 + i * 110, h * 0.72, 0.7, { crown: ['#1b3a3a', '#24504a', '#2f6458'], trunk: '#1e2a2a', ink: '#0d1622' });
    }),
    pond: bakeLayer(560, 70, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2b3f6e'); g.addColorStop(1, '#162447');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 7; i++) { // soft ripples of moonlight
        x.fillStyle = 'rgba(255,246,216,' + (0.22 - i * 0.025) + ')';
        x.beginPath(); x.ellipse(w * 0.5 + (i % 2) * 6, 12 + i * 7, 26 - i * 3, 1.6, 0, 0, Math.PI * 2); x.fill();
      }
      var r = sproutRng(8);
      for (i = 0; i < 7; i++) { // lily pads + reeds along the bank
        var lx = r() * w;
        x.fillStyle = '#2f6b46'; x.beginPath(); x.ellipse(lx, 20 + r() * 40, 12, 4, 0, 0.3, Math.PI * 2); x.fill();
      }
      x.strokeStyle = '#1d3a2a'; x.lineWidth = 2;
      for (i = 0; i < 26; i++) { var rx = r() * w, rh = 14 + r() * 22; x.beginPath(); x.moveTo(rx, 4); x.quadraticCurveTo(rx + 3, 4 - rh / 2, rx + 1, 4 - rh); x.stroke(); }
      x.fillStyle = '#5a3d2a';
      for (i = 0; i < 6; i++) { var cx = r() * w; x.beginPath(); x.ellipse(cx, -12 - r() * 10, 2.5, 6, 0, 0, Math.PI * 2); x.fill(); }
    }),
    motes: artMotes(18, W, H * 0.8, 5),
    vignette: bakeVignette(W, H, 0.45)
  };
}
/* one half of a rose trellis: wooden lattice column with climbing roses */
function fireflyTrellis(ctx, x, w, y0, y1, capY, capDown, seed) {
  var top = Math.min(y0, y1), bot = Math.max(y0, y1);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 4, top, w, bot - top);
  ctx.fillStyle = '#6c4528'; ctx.fillRect(x + 6, top, 7, bot - top); ctx.fillRect(x + w - 13, top, 7, bot - top);
  ctx.strokeStyle = '#8b5e3a'; ctx.lineWidth = 3;
  ctx.save(); ctx.beginPath(); ctx.rect(x + 6, top, w - 12, bot - top); ctx.clip();
  for (var yy = top - w; yy < bot + w; yy += 18) {
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy + w); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w, yy); ctx.lineTo(x, yy + w); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = ART.ink; ctx.lineWidth = 2;
  ctx.strokeRect(x + 6, top, 7, bot - top); ctx.strokeRect(x + w - 13, top, 7, bot - top);
  // climbing vine and roses
  var r = sproutRng(seed);
  ctx.strokeStyle = '#3f8a3a'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (yy = top; yy <= bot; yy += 10) { var vx = x + w / 2 + Math.sin(yy / 14 + seed) * (w / 3); if (yy === top) ctx.moveTo(vx, yy); else ctx.lineTo(vx, yy); }
  ctx.stroke();
  for (yy = top + 8; yy < bot; yy += 26) {
    var fx = x + w / 2 + Math.sin(yy / 14 + seed) * (w / 3);
    ctx.fillStyle = ART.leafMid; ctx.beginPath(); ctx.ellipse(fx + 6, yy + 4, 5, 3, 0.5, 0, Math.PI * 2); ctx.fill();
    if (r() < 0.6) paintFlower(ctx, fx, yy, 3.2, r() < 0.5 ? '#e8618c' : '#ffb3cf', '#ffd75e');
  }
  // cap beam at the gap edge
  inkRoundRect(ctx, x - 4, capDown ? capY : capY - 12, w + 8, 12, 4, ART.wood, ART.ink, 2);
  ctx.fillStyle = ART.woodHi; ctx.fillRect(x - 2, capDown ? capY + 2 : capY - 10, w + 4, 2);
  paintFlower(ctx, x + w / 2, capDown ? capY + 2 : capY - 10, 4, '#e8618c', '#ffd75e');
}
function fireflyDraw(G) {
  var ctx = G.ctx, W = G.W, H = G.H, wd = G.world, i, t = G.clock || G.t || 0;
  drawLayer(ctx, wd.sky, 0, 0);
  drawLayerLoopX(ctx, wd.far, G.scroll * 0.15, 0, W);
  drawLayerLoopX(ctx, wd.pond, G.scroll * 0.4, H - 70, W);
  drawMotes(ctx, wd.motes, t, '#d6ff9a', W, H * 0.8, -0.6);
  for (i = 0; i < G.arches.length; i++) {
    var a = G.arches[i];
    var topB = a.gapY - a.gapH / 2, botT = a.gapY + a.gapH / 2, seed = Math.round(a.gapY);
    fireflyTrellis(ctx, a.x, a.w, -12, topB, topB, false, seed);
    fireflyTrellis(ctx, a.x, a.w, botT, H + 12, botT, true, seed + 3);
  }
  var tilt = G.hover ? 0 : Math.max(-0.5, Math.min(0.6, G.vy / 1300));
  drawFirefly(ctx, G.x, G.y, G.r, G.glow, G.t, G.flapT, tilt);
  drawLayer(ctx, wd.vignette, 0, 0);
  if (G.hover && !G.countdown) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 16px Nunito,sans-serif'; ctx.fillStyle = '#f4efe3';
    ctx.globalAlpha = 0.6 + Math.sin(G.t * 4) * 0.3;
    ctx.fillText('Tap to fly!', W / 2, H * 0.45 + 60);
    ctx.globalAlpha = 1;
  }
  arcadeHud(G, '✨ ' + G.score, fmtNum(Math.max(arcadeHigh('firefly'), G.score)));
}
function fireflyThumb(x, w, h) {
  paintSky(x, w, h, [[0, '#0e1838'], [1, '#3b4a7a']]);
  paintStars(x, w, h * 0.6, 24, 17);
  paintMoon(x, w * 0.78, h * 0.25, 16);
  paintHills(x, w, h, h * 0.76, 22, '#1d2a4c', 'rgba(200,220,255,0.18)', 41);
  x.fillStyle = '#22355f'; x.fillRect(0, h * 0.84, w, h);
  fireflyTrellis(x, 110, 44, -10, 60, 60, false, 4);
  fireflyTrellis(x, 110, 44, 140, h + 10, 140, true, 7);
  drawFirefly(x, 60, 100, 10, '#ffe36b', 0, 0, 0);
  paintGlow(x, 230, 70, 8, '#d6ff9a', 0.8);
  paintGlow(x, 270, 120, 6, '#d6ff9a', 0.8);
}
function fireflyGameOver(G) {
  arcadeFinish(G, 'arches', [FIREFLY_GLOWS],
    { emoji: '✨', title: 'New best flight!', sub: fmtNum(G.score) + ' arches — alhamdulillah!' });
}

arcadeRegister({
  id: 'firefly', name: 'Firefly Flight', emoji: '✨', group: 'action',
  tag: 'Flap through narrowing arches', unit: 'arches', bestLabel: 'Best flight',
  lede: '<b>Tap anywhere to flap</b> through the garden arches — one point per arch. ' +
    'The firefly waits for your first tap, then the arches narrow and speed up as you score. New glow colors unlock at score milestones.',
  ready: function () { return 'Ready to fly?'; },
  wardrobe: [{ title: 'Glow colors', list: FIREFLY_GLOWS,
    get: function () { return S.fireflyGlow; }, set: function (id) { S.fireflyGlow = id; } }],
  thumb: fireflyThumb,
  start: startFireflyRun
});
