/* Adhkar Arcade — Flip Runner. Registers itself in the arcade (ARCADE_GAMES in app.js);
   the shared loop, pause, warm-ups and effects live in js/arcade-fx.js. */
'use strict';

/* ---------------- FLIP RUNNER ----------------
   The runner sprints right on its own; tap anywhere to flip gravity and run
   on the ceiling. Only one side ever has a gap at a time, so a flip always
   saves you. Starts slow and gap-friendly; spikes appear from 200 m. */
function flipGen(G, tier) {
  while (G.cursor < G.W + 200) {
    var easy = tier < 1;
    var solid = (easy ? 260 : 160) + G.rng() * (easy ? 200 : 170);
    var gap = easy ? 70 + G.rng() * 40 : 90 + G.rng() * 80 + Math.min(tier, 6) * 12;
    var floorGap = G.rng() < 0.5;
    var gx = G.cursor + solid, segStart = G.cursor;
    (floorGap ? G.floors : G.ceils).push({ x: segStart, w: gx - segStart });
    (floorGap ? G.ceils : G.floors).push({ x: segStart, w: gx + gap - segStart }); // the other side stays solid over the gap
    if (tier >= 2 && solid > 230 && G.rng() < 0.2 + tier * 0.04) {
      G.obs.push({ x: segStart + 60 + G.rng() * (solid - 150), side: floorGap ? 'floor' : 'ceil' });
    }
    G.cursor = gx + gap;
  }
}
function flipDoFlip(G) {
  if (G.over || G.dying) return;
  G.g *= -1; G.vy = 0; G.grounded = false;
  fxBurst(G, G.x, G.y, [G.custom.shirt.color || '#ffffff', '#ffd98a'], 6, 90);
  try { sfx('flip'); haptic(6); } catch (e) {}
}
function flipStep(G, dt) {
  var tier = Math.floor(G.score / 100);
  /* on-ramp: 180 px/s at the start, reaching the full curve by 200 m */
  var speed = G.score < 200 ? 180 + G.score / 200 * 115 : Math.min(560, 235 + tier * 30);
  var floorY = G.H - 46, ceilY = 46;
  G.vy += G.g * 2600 * dt;
  if (G.vy > 1500) G.vy = 1500;
  if (G.vy < -1500) G.vy = -1500;
  G.y += G.vy * dt;
  G.dist += speed * dt;
  G.score = Math.floor(G.dist / 40);
  var mark = Math.floor(G.score / 100);
  if (mark > G.lastMark) { G.lastMark = mark; fxFloat(G, G.W / 2, 96, fmtNum(mark * 100) + ' m!'); try { sfx('score'); } catch (e) {} }
  var i, sh = speed * dt;
  for (i = 0; i < G.floors.length; i++) G.floors[i].x -= sh;
  for (i = 0; i < G.ceils.length; i++) G.ceils[i].x -= sh;
  for (i = 0; i < G.obs.length; i++) G.obs[i].x -= sh;
  G.cursor -= sh; // scroll the spawn cursor so the run stays endless
  var px = G.x;
  function segAt(list) {
    for (var k = 0; k < list.length; k++) {
      var sg = list[k];
      if (px >= sg.x && px <= sg.x + sg.w) return sg;
    }
    return null;
  }
  if (G.g > 0) {
    var f = segAt(G.floors);
    if (f && G.vy >= 0 && G.y + G.h / 2 >= floorY && G.y + G.h / 2 <= floorY + 24) {
      if (!G.grounded) fxBurst(G, G.x, floorY, ['#ffd98a'], 4, 60);
      G.y = floorY - G.h / 2; G.vy = 0; G.grounded = true;
    } else if (G.grounded && !f) G.grounded = false;
    if (G.y - G.h / 2 > G.H) { arcadeDie(G, G.x, G.H - 12); return; }
  } else {
    var c = segAt(G.ceils);
    if (c && G.vy <= 0 && G.y - G.h / 2 <= ceilY && G.y - G.h / 2 >= ceilY - 24) {
      if (!G.grounded) fxBurst(G, G.x, ceilY, ['#ffd98a'], 4, 60);
      G.y = ceilY + G.h / 2; G.vy = 0; G.grounded = true;
    } else if (G.grounded && !c) G.grounded = false;
    if (G.y + G.h / 2 < 0) { arcadeDie(G, G.x, 12); return; }
  }
  for (i = 0; i < G.obs.length; i++) {
    var o = G.obs[i];
    /* hit box hugs the triangle: its middle, and its lower two-thirds */
    var top = o.side === 'floor' ? floorY - 16 : ceilY, bot = o.side === 'floor' ? floorY : ceilY + 16;
    if (G.x + G.w / 2 > o.x + 6 && G.x - G.w / 2 < o.x + 18 &&
        G.y + G.h / 2 > top && G.y - G.h / 2 < bot) {
      arcadeDie(G, G.x, G.y, ['#d9534f', '#ffffff', '#ffd94d']); return;
    }
  }
  flipGen(G, tier);
  G.floors = G.floors.filter(function (sg) { return sg.x + sg.w > -80; });
  G.ceils = G.ceils.filter(function (sg) { return sg.x + sg.w > -80; });
  G.obs = G.obs.filter(function (o) { return o.x > -80; });
}
/* ---- Lantern Orchard Path: dusk orchard, boardwalk floor, vine-trellis ceiling ---- */
function flipWorld(W, H) {
  var tint = artTint();
  return {
    sky: bakeLayer(W, H, function (x, w, h) {
      paintSky(x, w, h, [[0, '#2a2457'], [0.5, '#6b4f8f'], [0.85, '#f0a878'], [1, '#ffd59a']]);
      paintStars(x, w, h * 0.45, 26, 91);
      paintMoon(x, w * 0.78, h * 0.24, 17);
    }),
    far: bakeLayer(560, H, function (x, w, h) {
      paintHills(x, w, h, h * 0.74, 34, '#4b3f78', 'rgba(255,200,170,0.25)', 21);
      for (var i = 0; i < 8; i++) paintTree(x, 30 + i * 70, h * 0.74 + 4, 0.55, { crown: ['#3d4f6e', '#4a5f80', '#5d76a0'], trunk: '#3a3150', ink: '#251f3c' });
    }),
    near: bakeLayer(600, H, function (x, w, h) {
      paintHills(x, w, h, h * 0.84, 18, '#2f4a3c', 'rgba(255,220,160,0.3)', 33);
      for (var i = 0; i < 5; i++) paintTree(x, 60 + i * 120, h * 0.86, 0.9, { crown: ['#2f6b46', '#3c8256', '#58a06c'], fruit: '#ff9f5a', trunk: '#5a3d2a' });
    }),
    lanterns: tint.warm,
    motes: artMotes(14, W, H * 0.7, 3),
    vignette: bakeVignette(W, H, 0.4)
  };
}
function flipBoards(ctx, sg, y, h, top) { // a boardwalk / trellis segment
  var x0 = sg.x, x1 = sg.x + sg.w, edgeY = top ? y + h : y;
  ctx.fillStyle = top ? '#3a2a20' : '#4a3222';
  ctx.fillRect(x0, y, sg.w, h);
  // the plank surface strip
  var py = top ? edgeY - 12 : edgeY;
  ctx.fillStyle = ART.wood; ctx.fillRect(x0, py, sg.w, 12);
  ctx.fillStyle = ART.woodHi; ctx.fillRect(x0, top ? py + 9 : py, sg.w, 3);
  ctx.fillStyle = ART.woodDark;
  for (var px = Math.ceil(x0 / 24) * 24; px < x1; px += 24) ctx.fillRect(px, py, 2, 12);
  ctx.strokeStyle = ART.ink; ctx.lineWidth = 2;
  ctx.strokeRect(x0 + 1, py, sg.w - 2, 12);
  // posts below the boardwalk / hanging vines from the trellis
  for (px = Math.ceil((x0 + 10) / 72) * 72; px < x1 - 8; px += 72) {
    if (top) {
      ctx.strokeStyle = '#3f8a3a'; ctx.lineWidth = 2.5;
      var len = 10 + ((px * 13) % 14);
      ctx.beginPath(); ctx.moveTo(px, edgeY); ctx.quadraticCurveTo(px + 4, edgeY + len / 2, px, edgeY + len); ctx.stroke();
      ctx.fillStyle = ART.leaf;
      ctx.beginPath(); ctx.ellipse(px + 3, edgeY + len, 4, 2.5, 0.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = ART.woodDark; ctx.fillRect(px - 4, py + 12, 8, h - 12);
      ctx.strokeStyle = ART.ink; ctx.lineWidth = 1.5; ctx.strokeRect(px - 4, py + 12, 8, h - 12);
    }
  }
}
function flipBramble(ctx, o, oy, d) { // thorny bramble instead of a spike
  ctx.fillStyle = '#5a2f3a'; ctx.strokeStyle = ART.ink; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(o.x, oy);
  ctx.lineTo(o.x + 4, oy + d * 12); ctx.lineTo(o.x + 7, oy + d * 9);
  ctx.lineTo(o.x + 12, oy + d * 24); ctx.lineTo(o.x + 17, oy + d * 9);
  ctx.lineTo(o.x + 20, oy + d * 12); ctx.lineTo(o.x + 24, oy);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8618c';
  ctx.beginPath(); ctx.arc(o.x + 12, oy + d * 8, 3, 0, Math.PI * 2); ctx.fill();
}
function flipDraw(G) {
  var ctx = G.ctx, W = G.W, H = G.H, wd = G.world, i;
  var floorY = H - 46, ceilY = 46;
  drawLayer(ctx, wd.sky, 0, 0);
  drawLayerLoopX(ctx, wd.far, G.dist * 0.15, 0, W);
  drawLayerLoopX(ctx, wd.near, G.dist * 0.4, 0, W);
  // a string of lanterns under the trellis
  var lo = (G.dist * 0.7) % 90;
  ctx.strokeStyle = 'rgba(40,30,20,0.6)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, ceilY + 8);
  for (var lx = -lo; lx < W + 90; lx += 45) ctx.quadraticCurveTo(lx + 22, ceilY + 22, lx + 45, ceilY + 8);
  ctx.stroke();
  for (lx = -lo + 45; lx < W + 90; lx += 90) paintLantern(ctx, lx, ceilY + 24, 0.8, wd.lanterns, G.clock || 0);
  drawMotes(ctx, wd.motes, G.clock || 0, '#ffe9a8', W, H * 0.7, -1);
  for (i = 0; i < G.ceils.length; i++) flipBoards(ctx, G.ceils[i], 0, ceilY, true);
  for (i = 0; i < G.floors.length; i++) flipBoards(ctx, G.floors[i], floorY, H - floorY, false);
  for (i = 0; i < G.obs.length; i++) {
    var o = G.obs[i];
    flipBramble(ctx, o, o.side === 'floor' ? floorY : ceilY, o.side === 'floor' ? -1 : 1);
  }
  flipDrawKid(G);
  drawLayer(ctx, wd.vignette, 0, 0);
  arcadeHud(G, '➤ ' + G.score + ' m', fmtNum(Math.max(arcadeHigh('flip'), G.score)) + ' m');
}
/* the storybook runner: round head, rosy cheeks, scarf-tail, wardrobe colours */
function flipDrawKid(G) {
  var ctx = G.ctx, up = G.g < 0 ? -1 : 1, cx = G.x, cy = G.y, t = G.dist / 9;
  var stride = G.grounded ? Math.sin(t) : 0.6;
  var shirt = G.custom.shirt.color || '#f4efe3', shoes = G.custom.shoes.color || '#8a6a4a';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, up);
  softShadow(ctx, 0, 18, 12, 3, 0.25);
  ctx.lineCap = 'round';
  // legs
  [stride, -stride].forEach(function (s, k) {
    ctx.strokeStyle = ART.ink; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(s * 7, 14); ctx.stroke();
    ctx.strokeStyle = k ? '#4a5a8a' : '#56689c'; ctx.lineWidth = 4; ctx.stroke();
    inkRoundRect(ctx, s * 7 - 5, 12, 10, 5, 2.5, shoes, ART.ink, 1.5);
  });
  // body
  inkRoundRect(ctx, -9, -7, 18, 15, 6, shirt, ART.ink, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-8, 3, 16, 3);
  // arms swinging
  ctx.strokeStyle = ART.ink; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(-6 - stride * 6, 4); ctx.stroke();
  ctx.strokeStyle = shirt; ctx.lineWidth = 3; ctx.stroke();
  // scarf tail streaming behind
  ctx.strokeStyle = '#e8618c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-4, -7); ctx.quadraticCurveTo(-14, -9 + Math.sin(t * 1.3) * 2, -20, -5 + Math.sin(t * 1.3 + 1) * 3); ctx.stroke();
  // head
  inkBlobs(ctx, [[1, -16, 9]], '#f0c49a', ART.ink, 2);
  ctx.fillStyle = '#3a2618';
  ctx.beginPath(); ctx.arc(1, -18, 9, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = ART.ink;
  ctx.beginPath(); ctx.arc(5, -16, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(232,97,140,0.45)';
  ctx.beginPath(); ctx.arc(6, -12.5, 2.2, 0, Math.PI * 2); ctx.fill();
  if (G.custom.hat.color) {
    ctx.fillStyle = G.custom.hat.color; ctx.strokeStyle = ART.ink; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(1, -19, 9.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, -20); ctx.lineTo(13, -20); ctx.stroke();
  }
  ctx.restore();
}
function flipThumb(x, w, h) {
  paintSky(x, w, h, [[0, '#2a2457'], [0.55, '#6b4f8f'], [1, '#f0a878']]);
  paintStars(x, w, h * 0.5, 14, 91);
  paintMoon(x, w * 0.8, h * 0.28, 14);
  paintHills(x, w, h, h * 0.8, 20, '#2f4a3c', 'rgba(255,220,160,0.3)', 33);
  paintTree(x, 70, h * 0.82, 0.8, { crown: ['#2f6b46', '#3c8256', '#58a06c'], fruit: '#ff9f5a', trunk: '#5a3d2a' });
  paintTree(x, 230, h * 0.84, 0.7, { crown: ['#2f6b46', '#3c8256', '#58a06c'], fruit: '#ff9f5a', trunk: '#5a3d2a' });
  flipBoards(x, { x: -2, w: w + 4 }, h - 26, 26, false);
  flipBoards(x, { x: -2, w: w + 4 }, 0, 24, true);
  paintLantern(x, 120, 44, 0.8, '#ffd98a');
  paintLantern(x, 200, 44, 0.8, '#ffd98a');
  flipBramble(x, { x: 190 }, h - 26, -1);
}
function flipGameOver(G) {
  arcadeFinish(G, 'm', [FLIP_SHIRTS, FLIP_SHOES, FLIP_HATS],
    { emoji: '🌀', title: 'New best run!', sub: 'You ran ' + fmtNum(G.score) + ' m — alhamdulillah!' });
}
function startFlipRun(practice) {
  practice = practice === true;
  var attempt = practice ? 0 : arcadeStartDeduct('flip');
  if (!practice && !attempt) return;
  var wrap = el('flip-wrap');
  if (wrap) wrap.hidden = false;
  var setup = arcadeCanvas('flip-wrap', 'flip-canvas', 420);
  if (!setup) return;
  stopArcade();
  if (!practice) arcadeCommitStart('flip');
  arcadeShowRun('flip-wrap', 'flip-over', 'flip-start-card');
  var canvas = setup.canvas;
  var W = setup.W, H = setup.H;
  var G = {
    ctx: setup.ctx, W: W, H: H, practice: practice,
    rng: sproutRng(practice ? (Math.random() * 1e9) | 0 : attempt * 104729 + 7),
    x: Math.round(W * 0.32), y: H - 46 - 17, vy: 0, g: 1, w: 26, h: 34,
    dist: 0, score: 0, grounded: true, lastMark: 0,
    floors: [{ x: -60, w: W + 660 }], ceils: [{ x: -60, w: W + 660 }], // a long safe start
    cursor: W + 600, obs: [],
    world: flipWorld(W, H), raf: 0, over: false,
    custom: {
      shirt: flipOptById(FLIP_SHIRTS, S.flipCustom.shirt),
      shoes: flipOptById(FLIP_SHOES, S.flipCustom.shoes),
      hat: flipOptById(FLIP_HATS, S.flipCustom.hat)
    }
  };
  arcadeActive = G;
  canvas.onpointerdown = function (e) {
    if (e.preventDefault) e.preventDefault();
    if (G.countdown || G.paused) return;
    if (arcadeActive === G) flipDoFlip(G);
  };
  G.onKey = function (k, down, rep) {
    if (down && !rep && (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'w' || k === 'W' || k === 's' || k === 'S')) flipDoFlip(G);
  };
  arcadeBoot(G, { gameId: 'flip', live: function () { return arcadeActive === G; },
    step: flipStep, draw: flipDraw, finish: function () { flipGameOver(G); } });
}

function flipSlot(slot) {
  return { get: function () { return S.flipCustom[slot]; }, set: function (id) { S.flipCustom[slot] = id; } };
}
arcadeRegister({
  id: 'flip', name: 'Flip Runner', emoji: '🌀', img: 'char-flip.png', group: 'action',
  tag: 'Flip, dodge & unlock gear', unit: 'm', bestLabel: 'Best run',
  lede: 'Your runner sprints on their own — <b>tap anywhere to flip gravity</b> and run on the ceiling. ' +
    'Only one side has a gap at a time, so a flip always saves you. Spikes appear from 200 m. ' +
    'New shirt, shoe, and hat styles unlock every 1,000 m of best distance.',
  ready: function () { return 'Ready to run?'; },
  wardrobe: [
    { title: 'Shirts', list: FLIP_SHIRTS, get: flipSlot('shirt').get, set: flipSlot('shirt').set },
    { title: 'Shoes', list: FLIP_SHOES, get: flipSlot('shoes').get, set: flipSlot('shoes').set },
    { title: 'Hats', list: FLIP_HATS, get: flipSlot('hat').get, set: flipSlot('hat').set }
  ],
  thumb: flipThumb,
  start: startFlipRun
});
