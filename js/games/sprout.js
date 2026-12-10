/* Adhkar Arcade — Sprout Climb. Registers itself in the arcade (ARCADE_GAMES in app.js);
   the shared loop, pause, warm-ups and effects live in js/arcade-fx.js. */
'use strict';

/* ---------------- SPROUT CLIMB ----------------
   Your own companion bounces upward on its own. Press and slide to steer:
   the further you slide from where you pressed, the faster it moves.
   A quick tap = one bonus mid-air jump per bounce. The first 100 m are a
   gentle on-ramp; tiers every 100 m add moving and breakable platforms,
   springs and a 5-second jetpack. Shared loop/effects: js/arcade-fx.js */


var SPROUT_GROUND = 60; // world y of the meadow surface (just below the first leaf)
function sproutTier(G) { return Math.floor(Math.max(0, -G.minWy / 10) / 100); }

function sproutAddPlat(G) {
  var top = G.plats.length ? G.plats[G.plats.length - 1].wy : 30;
  var tier = sproutTier(G);
  /* on-ramp: the first 100 m use short, easy gaps; later gaps are always clearable (jump ~139px) */
  var gap = tier < 1 ? 50 + G.rng() * 30 : Math.min(118, 62 + G.rng() * 46 + tier * 5);
  var w = Math.max(42, G.PW - tier * 3); // platforms narrow with height — difficulty never plateaus
  var kind = 'normal';
  var rt = Math.min(4, tier), r = G.rng();
  var breakP = rt >= 1 ? 0.05 + rt * 0.045 : 0;
  var moveP = rt >= 1 ? 0.08 + rt * 0.05 : 0;
  if (r < breakP) kind = 'break';
  else if (r < breakP + moveP) kind = 'moving';
  var p = { x: G.rng() * (G.W - w), wy: top - gap, w: w, kind: kind, vx: 0,
            broken: false, breakT: 0, spring: false, jetpack: false };
  if (kind === 'moving') p.vx = (55 + tier * 22) * (G.rng() < 0.5 ? -1 : 1);
  if (kind === 'normal' && G.rng() < 0.08) p.spring = true;
  if (tier >= 1 && G.rng() < 0.03) p.jetpack = true;
  G.plats.push(p);
}

function sproutGen(G) {
  var highest = G.plats[G.plats.length - 1].wy;
  while (highest > G.camY - 80) { sproutAddPlat(G); highest = G.plats[G.plats.length - 1].wy; }
  var kept = [];
  for (var i = 0; i < G.plats.length; i++) {
    var p = G.plats[i];
    if (p.wy > G.camY + G.H + 80) continue;
    if (p.broken && p.breakT <= 0) continue;
    kept.push(p);
  }
  G.plats = kept;
}

function sproutJetpackOn(G) {
  G.jetpack = 5;
  fxBurst(G, G.x, G.wy - G.camY, ['#ffd94d', '#ff8a65', '#ffffff'], 14, 180);
  fxFloat(G, G.x, G.wy - G.camY - 40, 'Jetpack!');
  try { sfx('score'); haptic(20); } catch (e) {}
}
function collectJetpack(G) {
  for (var i = 0; i < G.plats.length; i++) {
    var p = G.plats[i];
    if (!p.jetpack || p.broken) continue;
    if (Math.abs(G.x - (p.x + p.w / 2)) < 30 && Math.abs(G.wy - (p.wy - 30)) < 36) {
      p.jetpack = false;
      sproutJetpackOn(G);
      break;
    }
  }
}
function sproutAirJump(G) {
  if (!G.airJump || G.over || G.dying || G.jetpack > 0) return;
  G.vy = -G.BOUNCE * 0.9;
  G.airJump = false;
  G.squash = -0.18;
  fxBurst(G, G.x, G.wy - G.camY + 16, [ART.leafHi, '#ffffff'], 7, 90);
  try { sfx('jump'); } catch (e) {}
}
function sproutMilestone(G) {
  var mark = Math.floor(G.score / 50);
  if (mark > G.lastMark) {
    G.lastMark = mark;
    fxFloat(G, G.W / 2, 104, fmtNum(mark * 50) + ' m!');
    try { sfx('score'); } catch (e) {}
  }
}

function sproutStep(G, dt) {
  var i, p;
  G.t += dt;
  G.squash += (0 - G.squash) * Math.min(1, dt * 12);
  for (i = 0; i < G.plats.length; i++) {
    p = G.plats[i];
    if (p.kind === 'moving' && !p.broken) {
      p.x += p.vx * dt;
      if (p.x <= 0) { p.x = 0; p.vx = Math.abs(p.vx); }
      else if (p.x + p.w >= G.W) { p.x = G.W - p.w; p.vx = -Math.abs(p.vx); }
    }
    if (p.broken) p.breakT -= dt;
  }
  if (G.keyDir) {
    G.vx = G.keyDir * 360;
  } else if (G.ptr) {
    /* joystick-style: speed follows how far the finger slid from where it pressed */
    var want = (G.ptrX - G.anchorX) * 8;
    if (want > 380) want = 380;
    if (want < -380) want = -380;
    G.vx = want;
  } else {
    G.vx *= Math.pow(0.0005, dt);
    if (Math.abs(G.vx) < 4) G.vx = 0;
  }
  // jetpack: 5 seconds of powered flight
  if (G.jetpack > 0) {
    G.jetpack -= dt;
    G.vy = -950;
    G.wy += G.vy * dt;
    G.x += G.vx * dt;
    if (G.x < -20) G.x += G.W + 40;
    if (G.x > G.W + 20) G.x -= G.W + 40;
    if (G.wy < G.camY + G.H * 0.42) G.camY = G.wy - G.H * 0.42;
    if (G.wy < G.minWy) { G.minWy = G.wy; G.score = Math.floor(-G.minWy / 10); }
    sproutGen(G);
    collectJetpack(G);
    sproutMilestone(G);
    if (G.jetpack <= 0) { G.vy = -200; G.airJump = true; }
    return;
  }
  var prevBottom = G.wy + 17;
  G.vy += G.GRAV * dt;
  if (G.vy > 1400) G.vy = 1400;
  G.wy += G.vy * dt;
  G.x += G.vx * dt;
  if (G.x < -20) G.x += G.W + 40;
  if (G.x > G.W + 20) G.x -= G.W + 40;
  if (G.vy > 0) {
    var nb = G.wy + 17;
    for (i = 0; i < G.plats.length; i++) {
      p = G.plats[i];
      if (p.broken) continue;
      if (prevBottom <= p.wy && nb >= p.wy && G.x + 18 > p.x && G.x - 18 < p.x + p.w) {
        G.wy = p.wy - 17;
        G.vy = p.spring ? -G.BOUNCE * 1.7 : -G.BOUNCE;
        G.airJump = true; // one bonus mid-air jump per platform contact
        G.squash = 0.22;
        fxBurst(G, G.x, p.wy - G.camY, [p.kind === 'break' ? '#c9a227' : ART.leafHi], p.spring ? 12 : 4, p.spring ? 160 : 60);
        if (p.spring) { try { sfx('jump'); } catch (e) {} }
        if (p.kind === 'break') { p.broken = true; p.breakT = 0.35; }
        if (p.jetpack) { p.jetpack = false; sproutJetpackOn(G); }
        break;
      }
    }
  }
  /* the meadow at the bottom is solid: a fall at the very start just bounces */
  if (G.vy > 0 && prevBottom <= SPROUT_GROUND && G.wy + 17 >= SPROUT_GROUND) {
    G.wy = SPROUT_GROUND - 17; G.vy = -G.BOUNCE; G.airJump = true; G.squash = 0.22;
  }
  collectJetpack(G);
  if (G.wy < G.camY + G.H * 0.42) G.camY = G.wy - G.H * 0.42;
  if (G.wy < G.minWy) { G.minWy = G.wy; G.score = Math.floor(-G.minWy / 10); }
  sproutMilestone(G);
  sproutGen(G);
  if (G.wy - G.camY > G.H + 60) arcadeDie(G, G.x, G.H - 16, [ART.leafHi, '#ffffff', '#ffd94d']);
}

/* ---- Beanstalk to the Stars: the world ---- */
var SPROUT_SKY = [ // metres climbed → sky top / bottom
  [0, '#8fd0f5', '#e9f7d4'],
  [150, '#78bbef', '#d6edff'],
  [400, '#6b5aa8', '#ffb38a'],
  [700, '#1b2552', '#5a4a8a'],
  [1000, '#0b1030', '#1e2756']
];
function sproutSkyAt(m) {
  for (var i = 1; i < SPROUT_SKY.length; i++) {
    var a = SPROUT_SKY[i - 1], b = SPROUT_SKY[i];
    if (m <= b[0]) { var t = (m - a[0]) / (b[0] - a[0]); return [artMix(a[1], b[1], t), artMix(a[2], b[2], t)]; }
  }
  var l = SPROUT_SKY[SPROUT_SKY.length - 1];
  return [l[1], l[2]];
}
function sproutWorld(W, H) {
  var tint = artTint();
  return {
    tint: tint,
    stalk: bakeLayer(W, 640, function (x, w, h) {
      /* the giant beanstalk winding up the left side, a thinner vine on the right */
      function stalk(cx, amp, width, phase, col, dark, leafEvery, leafSize) {
        var y;
        x.lineCap = 'round';
        x.strokeStyle = ART.ink; x.lineWidth = width + 4;
        x.beginPath();
        for (y = -10; y <= h + 10; y += 8) { var px = cx + Math.sin(y / h * Math.PI * 4 + phase) * amp; if (y < 0) x.moveTo(px, y); else x.lineTo(px, y); }
        x.stroke();
        x.strokeStyle = col; x.lineWidth = width; x.stroke();
        x.strokeStyle = dark; x.lineWidth = width * 0.25;
        x.beginPath();
        for (y = -10; y <= h + 10; y += 8) { var qx = cx + width * 0.22 + Math.sin(y / h * Math.PI * 4 + phase) * amp; if (y < 0) x.moveTo(qx, y); else x.lineTo(qx, y); }
        x.stroke();
        for (y = leafEvery / 2; y < h; y += leafEvery) {
          var lx = cx + Math.sin(y / h * Math.PI * 4 + phase) * amp, side = (Math.round(y / leafEvery) % 2) ? 1 : -1;
          x.save(); x.translate(lx, y); x.rotate(side * 0.9);
          x.beginPath();
          x.moveTo(0, 0);
          x.bezierCurveTo(side * leafSize * 0.6, -leafSize * 0.55, side * leafSize * 1.2, -leafSize * 0.2, side * leafSize * 1.3, 0);
          x.bezierCurveTo(side * leafSize * 1.0, leafSize * 0.45, side * leafSize * 0.4, leafSize * 0.4, 0, 0);
          x.fillStyle = ART.leafMid; x.fill();
          x.strokeStyle = ART.ink; x.lineWidth = 2; x.stroke();
          x.strokeStyle = ART.leafDark; x.lineWidth = 1.4;
          x.beginPath(); x.moveTo(0, 0); x.lineTo(side * leafSize * 1.1, 0); x.stroke();
          x.restore();
        }
      }
      x.globalAlpha = 0.85;
      stalk(30, 10, 18, 0, '#6cbf55', '#4f9a40', 110, 26);
      x.globalAlpha = 0.55;
      stalk(w - 18, 7, 9, 2.2, '#5fb24d', '#3f8a3a', 90, 16);
      x.globalAlpha = 1;
    }),
    clouds: bakeLayer(W, 720, function (x, w) {
      var r = sproutRng(77);
      for (var i = 0; i < 5; i++) paintCloud(x, 40 + r() * (w - 80), 60 + i * 140 + r() * 40, 0.8 + r() * 0.6, '#ffffff', '#dbe8f5');
    }),
    stars: bakeLayer(W, 600, function (x, w, h) { paintStars(x, w, h, 46, 31); }),
    ground: bakeLayer(W, 200, function (x, w, h) {
      paintHills(x, w, h, 70, 40, '#8fcf72', 'rgba(255,255,255,0.45)', 5);
      paintHills(x, w, h, 96, 26, '#6fb85a', 'rgba(255,255,255,0.35)', 9);
      var r = sproutRng(12);
      for (var i = 0; i < 9; i++) paintFlower(x, 14 + r() * (w - 28), 110 + r() * 60, 3 + r() * 2, r() < 0.5 ? '#ffd3e6' : '#fff6c8', '#f6b93b');
      x.fillStyle = 'rgba(40,80,30,0.25)';
      x.fillRect(0, 150, w, h - 150);
    }),
    vignette: bakeVignette(W, H, 0.3)
  };
}
function sproutDrawSpring(ctx, x, y) { // a curled fern
  ctx.lineCap = 'round';
  ctx.strokeStyle = ART.ink; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 8); ctx.arc(x + 5, y - 8, 5, Math.PI, Math.PI * 2.6); ctx.stroke();
  ctx.strokeStyle = '#8ee06a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 8); ctx.arc(x + 5, y - 8, 5, Math.PI, Math.PI * 2.6); ctx.stroke();
}
function sproutDrawPod(ctx, x, y, t, glow) { // the seed-pod balloon (jetpack)
  y += Math.sin(t * 3) * 3;
  if (glow) paintGlow(ctx, x, y, 26, '#ffe9a8', 0.35);
  ctx.strokeStyle = ART.ink; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y + 22); ctx.stroke();
  inkBlobs(ctx, [[x - 8, y - 2, 6], [x + 8, y - 2, 6]], '#9be07f', ART.ink, 1.6); // leaf wings
  ctx.fillStyle = '#c98a4b'; ctx.strokeStyle = ART.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x, y, 7, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.stroke();
}
function sproutDrawPlat(G, p, sy, drop) {
  var ctx = G.ctx, X = p.x, Y = sy + drop, w = p.w, h = G.PH;
  var v = ((Math.abs(Math.round(p.wy)) * 2654435761) >>> 0) % 10;
  if (p.kind === 'moving') { // a drifting dandelion puff
    var bob = Math.sin(G.t * 2 + p.wy) * 2;
    inkBlobs(ctx, [[X + w * 0.2, Y + 7 + bob, 8], [X + w * 0.45, Y + 4 + bob, 10], [X + w * 0.72, Y + 6 + bob, 9], [X + w * 0.88, Y + 8 + bob, 6]], '#ffffff', ART.ink, 1.8);
    ctx.strokeStyle = 'rgba(160,170,190,0.9)'; ctx.lineWidth = 1;
    for (var k = 0; k < 5; k++) { var sx = X + w * (0.2 + k * 0.15); ctx.beginPath(); ctx.moveTo(sx, Y + 4 + bob); ctx.lineTo(sx + 2, Y + 10 + bob); ctx.stroke(); }
    return;
  }
  if (p.kind === 'break') { // a dry autumn leaf
    ctx.save();
    if (p.broken) { ctx.translate(X + w / 2, Y + h / 2); ctx.rotate(drop * 0.03); ctx.translate(-X - w / 2, -Y - h / 2); }
    paintFlatLeaf(ctx, X - 2, Y, w + 4, h, '#e8913a', '#a8541f');
    if (!p.broken) {
      ctx.strokeStyle = 'rgba(90,40,10,0.7)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(X + w * 0.45, Y + 2); ctx.lineTo(X + w * 0.5, Y + h * 0.6); ctx.lineTo(X + w * 0.44, Y + h); ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (v < 3) { // a red mushroom cap
    ctx.fillStyle = ART.cream; ctx.strokeStyle = ART.ink; ctx.lineWidth = 2;
    sproutRoundRect(ctx, X + w / 2 - 6, Y + 6, 12, 14, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(X - 2, Y + 10);
    ctx.quadraticCurveTo(X + w / 2, Y - 14, X + w + 2, Y + 10);
    ctx.closePath();
    ctx.fillStyle = '#e0574f'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff6ea';
    ctx.beginPath(); ctx.arc(X + w * 0.3, Y + 3, 3, 0, Math.PI * 2); ctx.arc(X + w * 0.62, Y, 3.6, 0, Math.PI * 2); ctx.arc(X + w * 0.82, Y + 6, 2.4, 0, Math.PI * 2); ctx.fill();
  } else {
    paintFlatLeaf(ctx, X - 4, Y - 1, w + 8, h + 2, v < 7 ? ART.leaf : '#9ad86f', ART.leafDark);
  }
  if (p.spring) sproutDrawSpring(ctx, X + w / 2, Y + 1);
}
function sproutDraw(G) {
  var ctx = G.ctx, W = G.W, H = G.H, i, wd = G.world;
  var m = Math.max(0, -G.camY / 10), sky = sproutSkyAt(m);
  var bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, sky[0]); bg.addColorStop(1, sky[1]);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  var starA = Math.max(0, Math.min(1, (m - 450) / 300));
  if (starA > 0) { ctx.globalAlpha = starA; drawLayerLoopY(ctx, wd.stars, -G.camY * 0.1, 0, H); ctx.globalAlpha = 1; }
  var cloudA = Math.max(0, Math.min(1, (m - 40) / 120)) * (1 - starA * 0.6);
  if (cloudA > 0) { ctx.globalAlpha = cloudA; drawLayerLoopY(ctx, wd.clouds, -G.camY * 0.25, 0, H); ctx.globalAlpha = 1; }
  drawLayerLoopY(ctx, wd.stalk, -G.camY * 0.6, 0, H);
  var gy = SPROUT_GROUND - 30 - G.camY;
  if (gy < H) drawLayer(ctx, wd.ground, 0, gy - 40);
  for (i = 0; i < G.plats.length; i++) {
    var p = G.plats[i], sy = p.wy - G.camY;
    if (sy < -40 || sy > H + 40) continue;
    ctx.globalAlpha = (p.broken && p.breakT > 0) ? Math.max(0.15, p.breakT / 0.35) : 1;
    var drop = p.broken ? (0.35 - p.breakT) * 60 : 0;
    sproutDrawPlat(G, p, sy, drop);
    if (p.jetpack) sproutDrawPod(ctx, p.x + p.w / 2, sy - 24, G.t, true);
    ctx.globalAlpha = 1;
  }
  var sxy = G.wy - G.camY;
  var img = G.hero, hh = 82, ww = hh * 200 / 246;
  if (G.jetpack > 0) { // the pod carries the climber up
    var top = sxy + 17 - hh * 0.62;
    ctx.strokeStyle = ART.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(G.x, top); ctx.lineTo(G.x, top - 18); ctx.stroke();
    sproutDrawPod(ctx, G.x, top - 32, G.t, true);
    fxBurst(G, G.x + (Math.random() - 0.5) * 16, sxy + 18, ['#b6ec8f', '#ffffff'], 1, 40);
  }
  if (img && img.complete && img.naturalWidth) {
    var sq = G.squash;
    ctx.save();
    ctx.translate(G.x, sxy + 17);
    ctx.scale(1 + sq * 0.8, 1 - sq);
    ctx.drawImage(img, -ww / 2, -hh * 0.976, ww, hh);
    ctx.restore();
  } else {
    inkBlobs(ctx, [[G.x, sxy, 15]], '#78c75e', ART.ink, 2);
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (G.costume && G.costume.id !== 'sproutling') { // the chosen costume, worn as a badge
    ctx.font = '17px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';
    ctx.fillText(G.costume.emoji, G.x + 15, sxy + 6);
  }
  if (G.airJump && G.jetpack <= 0) { ctx.font = '700 13px Nunito,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText('✦', G.x - 20, sxy - 6); }
  drawLayer(ctx, wd.vignette, 0, 0);
  arcadeHud(G, '▲ ' + G.score + ' m', fmtNum(Math.max(arcadeHigh('sprout'), G.score)) + ' m');
  if (G.jetpack > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = '800 14px Nunito,sans-serif';
    ctx.fillText('Seed pod · ' + G.jetpack.toFixed(1) + 's', W / 2, 96);
  }
}
/* the menu card: a slice of the climb */
function sproutThumb(x, w, h) {
  paintSky(x, w, h, [[0, '#78bbef'], [1, '#e9f7d4']]);
  paintCloud(x, w * 0.75, h * 0.22, 0.9);
  paintCloud(x, w * 0.3, h * 0.12, 0.6);
  paintHills(x, w, h, h * 0.86, 26, '#8fcf72', 'rgba(255,255,255,0.45)', 5);
  x.lineCap = 'round'; x.strokeStyle = ART.ink; x.lineWidth = 20;
  x.beginPath(); x.moveTo(40, h); x.bezierCurveTo(70, h * 0.6, 10, h * 0.4, 48, -10); x.stroke();
  x.strokeStyle = '#6cbf55'; x.lineWidth = 16; x.stroke();
  paintFlatLeaf(x, 120, h * 0.62, 70, 14, ART.leaf, ART.leafDark);
  paintFlatLeaf(x, 200, h * 0.36, 64, 14, '#9ad86f', ART.leafDark);
  paintFlatLeaf(x, 96, h * 0.2, 58, 14, '#e8913a', '#a8541f');
  inkBlobs(x, [[230, h * 0.27, 13]], '#78c75e', ART.ink, 2.4);
  x.fillStyle = ART.ink;
  x.beginPath(); x.arc(225, h * 0.26, 2, 0, Math.PI * 2); x.arc(235, h * 0.26, 2, 0, Math.PI * 2); x.fill();
}

function sproutGameOver(G) {
  arcadeFinish(G, 'm', [SPROUT_COSTUMES],
    { emoji: '🧗', title: 'New best climb!', sub: 'You reached ' + fmtNum(G.score) + ' m — alhamdulillah!' });
}

/* practice === true: a free 30-second warm-up (no coins, no clock, no best) */
function startSproutRun(practice) {
  practice = practice === true;
  var attempt = practice ? 0 : arcadeStartDeduct('sprout');
  if (!practice && !attempt) return;
  var wrap = el('sprout-wrap');
  if (wrap) wrap.hidden = false;
  var setup = arcadeCanvas('sprout-wrap', 'sprout-canvas', 480);
  if (!setup) return;
  stopArcade();
  if (!practice) arcadeCommitStart('sprout');
  arcadeShowRun('sprout-wrap', 'sprout-over', 'sprout-start-card');
  var canvas = setup.canvas;
  var W = setup.W, H = setup.H;
  var G = {
    ctx: setup.ctx, W: W, H: H, practice: practice,
    rng: sproutRng(practice ? (Math.random() * 1e9) | 0 : attempt * 7919 + 13),
    x: W / 2, wy: 0, vy: 0, vx: 0, t: 0, squash: 0, lastMark: 0,
    camY: 0, minWy: 0, score: 0,
    plats: [], raf: 0, over: false,
    ptr: false, ptrX: W / 2, anchorX: W / 2, downT: 0, downX: 0, downY: 0, keyDir: 0,
    airJump: false, jetpack: 0,
    hero: arcadeBuddyImage(), world: sproutWorld(W, H),
    costume: sproutCostumeById(S.sproutEquipped),
    GRAV: 2300, BOUNCE: 800, PW: 66, PH: 14
  };
  G.plats.push({ x: W / 2 - G.PW / 2, wy: 30, w: G.PW, kind: 'normal', vx: 0, broken: false, breakT: 0, spring: false, jetpack: false });
  for (var i = 0; i < 14; i++) sproutAddPlat(G);
  G.vy = -G.BOUNCE; // launch immediately — the first jump starts with the run
  arcadeActive = G;
  function toX(e) {
    try { var r = canvas.getBoundingClientRect(); return (e.clientX - r.left) * (G.W / r.width); } catch (err) { return G.x; }
  }
  canvas.onpointerdown = function (e) {
    if (e.preventDefault) e.preventDefault();
    if (G.countdown || G.paused || G.dying) return;
    G.ptr = true; G.ptrX = G.anchorX = toX(e);
    G.downT = nowMs(); G.downX = e.clientX; G.downY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  };
  canvas.onpointermove = function (e) { if (G.ptr) G.ptrX = toX(e); };
  canvas.onpointerup = function (e) {
    // quick tap (not a steering slide) = the bonus mid-air jump
    if (G.ptr && e && typeof e.clientX === 'number') {
      var dtms = nowMs() - G.downT;
      var moved = Math.hypot(e.clientX - G.downX, e.clientY - G.downY);
      if (dtms < 260 && moved < 16) sproutAirJump(G);
    }
    G.ptr = false;
  };
  canvas.onpointercancel = function () { G.ptr = false; };
  G.onKey = function (k, down, rep) {
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') G.keyL = down;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') G.keyR = down;
    else if (down && !rep && (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W')) sproutAirJump(G);
    G.keyDir = (G.keyR ? 1 : 0) - (G.keyL ? 1 : 0);
  };
  arcadeBoot(G, { gameId: 'sprout', live: function () { return arcadeActive === G; },
    step: sproutStep, draw: sproutDraw, finish: function () { sproutGameOver(G); } });
}

arcadeRegister({
  id: 'sprout', name: 'Sprout Climb', emoji: '🌱', img: 'char-sprout.png', group: 'action',
  tag: 'Climb, double-jump & power up', unit: 'm', bestLabel: 'Best climb',
  lede: 'Your companion bounces on its own — press and slide left or right to steer. ' +
    'Quick-tap for one bonus jump per bounce. Watch for moving and breakable platforms, springs, and jetpacks!',
  ready: function () { return 'Ready, ' + esc(sproutCostumeById(S.sproutEquipped).name) + '?'; },
  wardrobe: [{ title: 'Sprout’s wardrobe', list: SPROUT_COSTUMES,
    get: function () { return S.sproutEquipped; }, set: function (id) { S.sproutEquipped = id; } }],
  thumb: sproutThumb,
  start: startSproutRun
});
