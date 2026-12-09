/* Adhkar Arcade — Bloom Tender, "Window-box Garden" (calm shelf).
   A rain cloud drifts over a cottage window-box; tap the falling drops to grow
   the player's own collected blooms seedling → bud → flower. 30 drops a round,
   100 points per finished bloom, misses just fade. Registers itself in the
   arcade; loop, pause, warm-up and results come from js/arcade-fx.js. */
'use strict';

var BLOOM_DROPS = 30;
var BLOOM_POTS = [
  { id: 'bp-terracotta', name: 'Terracotta', color: '#c8693f', at: 0 },
  { id: 'bp-sky', name: 'Sky Blue', color: '#5d9ad6', at: 300 },
  { id: 'bp-cream', name: 'Cream Paint', color: '#efe2c2', at: 600 },
  { id: 'bp-sage', name: 'Sage Green', color: '#7fae7a', at: 1000 },
  { id: 'bp-gold', name: 'Golden Box', color: '#e9b130', at: 2000 }
];
var BLOOM_PETALS = ['#f48fbd', '#e8618c', '#ffd75e', '#ff9f5a', '#b48be0', '#7fc6ff', '#ffffff', '#ff7a6b'];

/* the player's own collected blooms (up to 6), each with a petal colour from its name */
function bloomCollected() {
  var seen = {}, out = [], i, f, key, garden = S.garden || [];
  for (i = 0; i < garden.length; i++) {
    f = garden[i];
    key = (f.name || '') + '|' + (f.emoji || '');
    if (f.emoji && !seen[key]) { seen[key] = 1; out.push({ name: f.name || 'Bloom', emoji: f.emoji }); }
  }
  if (!out.length) {
    var thn = themeDef(currentTheme()), an = T('awardNoun', 'bloom');
    an = an.charAt(0).toUpperCase() + an.slice(1);
    out.push({ name: (thn.name || 'Garden') + ' ' + an, emoji: T('defaultEmoji', '🌸') });
  }
  out = out.slice(0, 6);
  for (i = 0; i < out.length; i++) {
    var h = 0, n = out[i].name;
    for (var k = 0; k < n.length; k++) h = (h * 31 + n.charCodeAt(k)) >>> 0;
    out[i].petal = BLOOM_PETALS[h % BLOOM_PETALS.length];
  }
  return out;
}

function bloomWorld(W, H) {
  return {
    scene: bakeLayer(W, H, function (x, w, h) {
      paintSky(x, w, h, [[0, '#9fd3f0'], [0.6, '#d8eef7'], [1, '#eef6e4']]);
      paintHills(x, w, h, h * 0.62, 30, '#a6d68c', 'rgba(255,255,255,0.4)', 61);
      paintTree(x, w * 0.18, h * 0.64, 0.8);
      paintTree(x, w * 0.86, h * 0.66, 0.65, { fruit: '#ff9f5a' });
      // the cottage wall and window behind the box
      var wy = h * 0.58;
      x.fillStyle = '#f2dcc0'; x.fillRect(0, wy, w, h - wy);
      x.fillStyle = 'rgba(160,110,70,0.12)';
      for (var by = wy + 10; by < h; by += 18) for (var bx = ((by / 18) % 2) * 20; bx < w; bx += 40) x.fillRect(bx, by, 36, 14);
      x.strokeStyle = ART.ink; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, wy); x.lineTo(w, wy); x.stroke();
      var winW = Math.min(220, w * 0.62), winX = (w - winW) / 2, winY = wy + 16, winH = h - winY - 70;
      inkRoundRect(x, winX - 8, winY - 8, winW + 16, winH + 16, 6, ART.wood, ART.ink, 2.5);
      x.fillStyle = '#3c4f6a'; x.fillRect(winX, winY, winW, winH);
      x.fillStyle = '#ffd98a'; x.globalAlpha = 0.25; x.fillRect(winX, winY, winW, winH); x.globalAlpha = 1;
      x.fillStyle = ART.wood; x.fillRect(winX + winW / 2 - 3, winY, 6, winH); x.fillRect(winX, winY + winH / 2 - 3, winW, 6);
      x.fillStyle = 'rgba(255,255,255,0.18)';
      x.beginPath(); x.moveTo(winX + 10, winY + winH / 2 - 8); x.lineTo(winX + 40, winY + 6); x.lineTo(winX + 56, winY + 6); x.lineTo(winX + 26, winY + winH / 2 - 8); x.fill();
      // curtains
      x.fillStyle = '#e8618c';
      x.beginPath(); x.moveTo(winX, winY); x.quadraticCurveTo(winX + 26, winY + winH * 0.4, winX + 6, winY + winH); x.lineTo(winX, winY + winH); x.fill();
      x.beginPath(); x.moveTo(winX + winW, winY); x.quadraticCurveTo(winX + winW - 26, winY + winH * 0.4, winX + winW - 6, winY + winH); x.lineTo(winX + winW, winY + winH); x.fill();
    }),
    vignette: bakeVignette(W, H, 0.28)
  };
}

/* one flower in the box; stage 0 seedling, 1 bud, 2 bloom; grow 0..1 eases each stage in */
function bloomDrawFlower(ctx, x, baseY, stage, grow, petal, s, t) {
  s = s || 1;
  var e = 1 - Math.pow(1 - Math.min(1, grow), 3);
  var hgt = (stage === 0 ? 26 : stage === 1 ? 62 : 86) * s;
  var prev = (stage === 0 ? 0 : stage === 1 ? 26 : 62) * s;
  var top = baseY - (prev + (hgt - prev) * e);
  var sway = Math.sin((t || 0) * 1.4 + x) * 2 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = ART.ink; ctx.lineWidth = 6 * s;
  ctx.beginPath(); ctx.moveTo(x, baseY); ctx.quadraticCurveTo(x - 6 * s, (baseY + top) / 2, x + sway, top); ctx.stroke();
  ctx.strokeStyle = '#5aa845'; ctx.lineWidth = 3.6 * s; ctx.stroke();
  function leaf(ly, side, size) {
    ctx.save(); ctx.translate(x - 3 * s, ly); ctx.rotate(side * 0.7);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * size * 0.5, -size * 0.5, side * size, -size * 0.2, side * size * 1.1, 0);
    ctx.bezierCurveTo(side * size * 0.8, size * 0.4, side * size * 0.3, size * 0.35, 0, 0);
    ctx.fillStyle = ART.leaf; ctx.fill(); ctx.strokeStyle = ART.ink; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
  leaf(baseY - (baseY - top) * 0.35, -1, 14 * s);
  leaf(baseY - (baseY - top) * 0.55, 1, 13 * s);
  if (stage === 0) { leaf(top + 2, 1, 9 * s * e + 2); leaf(top + 2, -1, 9 * s * e + 2); return; }
  if (stage === 1) { // a closed bud showing a hint of petal colour
    var br = 8 * s * (0.4 + 0.6 * e);
    ctx.fillStyle = petal; ctx.strokeStyle = ART.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + sway, top - br * 0.6, br * 0.75, br * 1.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ART.leafMid;
    ctx.beginPath(); ctx.moveTo(x + sway - br * 0.8, top); ctx.quadraticCurveTo(x + sway, top - br * 1.3, x + sway + br * 0.8, top); ctx.closePath(); ctx.fill(); ctx.stroke();
    return;
  }
  var pr = 11 * s * (0.3 + 0.7 * e), cx = x + sway, cy = top - pr * 0.6;
  paintGlow(ctx, cx, cy, pr * 3, petal, 0.25 * e);
  for (var i = 0; i < 6; i++) {
    var a = i * Math.PI / 3 + (t || 0) * 0.15;
    ctx.fillStyle = petal; ctx.strokeStyle = ART.ink; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr, pr * 0.7, pr * 0.48, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = '#ffd75e'; ctx.strokeStyle = ART.ink;
  ctx.beginPath(); ctx.arc(cx, cy, pr * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.arc(cx - pr * 0.15, cy - pr * 0.15, pr * 0.15, 0, Math.PI * 2); ctx.fill();
}
function bloomDrawBox(ctx, W, H, pot) {
  var bw = Math.min(280, W * 0.82), bx = (W - bw) / 2, by = H - 64;
  softShadow(ctx, W / 2, H - 8, bw * 0.55, 8, 0.25);
  ctx.fillStyle = '#4a3020';
  ctx.fillRect(bx + 6, by - 4, bw - 12, 8); // soil
  inkRoundRect(ctx, bx, by, bw, 50, 8, pot, ART.ink, 2.5);
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(bx + 8, by + 6, bw - 16, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(bx + 8, by + 38, bw - 16, 6);
  for (var i = 0; i < 3; i++) paintFlower(ctx, bx + bw * (0.25 + i * 0.25), by + 24, 4, 'rgba(255,255,255,0.75)', '#ffd75e');
  return { x: bx, y: by, w: bw };
}
function bloomCloudX(G) { return G.W / 2 + Math.sin(G.cloudT * 0.45) * (G.W / 2 - 70); }

function bloomStep(G, dt) {
  G.t += dt; G.cloudT += dt;
  G.grow = Math.min(1, G.grow + dt * 2.5);
  G.spawnT += dt;
  if (G.spawned < BLOOM_DROPS && G.spawnT >= 2.6) {
    G.spawnT = 0;
    var cx = bloomCloudX(G) + (G.rng() - 0.5) * 70;
    G.drops.push({ x: Math.max(30, Math.min(G.W - 30, cx)), y: 70, vy: 110 + G.rng() * 80, hit: 0, miss: 0 });
    G.spawned++;
  }
  for (var i = G.drops.length - 1; i >= 0; i--) {
    var d = G.drops[i];
    if (d.hit > 0) { d.hit += dt; if (d.hit > 0.4) G.drops.splice(i, 1); continue; }
    if (d.miss > 0) { d.miss += dt; if (d.miss > 0.6) G.drops.splice(i, 1); continue; }
    d.y += d.vy * dt;
    if (d.y > G.H - 70) d.miss = 0.001; // lands on the wall and soaks away
  }
  if (G.spawned >= BLOOM_DROPS && !G.drops.length) arcadeFinish(G, 'pts', [BLOOM_POTS],
    { emoji: '🌸', title: 'New best garden!', sub: G.finished + ' blooms — alhamdulillah!' });
}
function bloomCatch(G, d) {
  d.hit = 0.001;
  G.stage++; G.grow = 0;
  fxBurst(G, d.x, d.y, ['#bfe8ff', '#ffffff'], 8, 90);
  try { sfx('score'); haptic(8); } catch (e) {}
  if (G.stage >= 3) {
    var b = G.blooms[G.bi % G.blooms.length];
    G.stage = 0; G.finished++; G.score += 100;
    G.done.push(b.petal);
    fxFloat(G, G.W / 2, G.H - 200, '+100 ' + b.emoji);
    fxBurst(G, G.W / 2, G.H - 170, [b.petal, '#ffd75e', '#ffffff'], 18, 140);
    G.bi = (G.bi + 1) % G.blooms.length;
  }
}
function bloomTap(G, x, y) {
  var best = null, bd = 56 * 56;
  for (var i = 0; i < G.drops.length; i++) {
    var d = G.drops[i];
    if (d.hit > 0 || d.miss > 0) continue;
    var dd = (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y);
    if (dd < bd) { bd = dd; best = d; }
  }
  if (best) bloomCatch(G, best);
}
function bloomDraw(G) {
  var ctx = G.ctx, W = G.W, H = G.H, wd = G.world, i;
  drawLayer(ctx, wd.scene, 0, 0);
  var box = bloomDrawBox(ctx, W, H, G.pot);
  // finished blooms line the box (last four), the growing one in the middle
  var shown = G.done.slice(-4);
  var slots = [0.14, 0.3, 0.7, 0.86];
  for (i = 0; i < shown.length; i++) bloomDrawFlower(ctx, box.x + box.w * slots[i], box.y, 2, 1, shown[i], 0.62, G.t);
  var b = G.blooms[G.bi % G.blooms.length];
  bloomDrawFlower(ctx, W / 2, box.y, G.stage, G.grow, b.petal, 1, G.t);
  // the rain cloud
  var cx = bloomCloudX(G);
  paintCloud(ctx, cx, 54, 1.15, '#f4f7fb', '#b9c7d8');
  ctx.fillStyle = 'rgba(80,100,130,0.35)';
  for (i = 0; i < 4; i++) ctx.fillRect(cx - 24 + i * 16, 72 + ((G.t * 60 + i * 9) % 14), 1.5, 6);
  for (i = 0; i < G.drops.length; i++) {
    var d = G.drops[i];
    if (d.hit > 0) {
      ctx.strokeStyle = 'rgba(191,232,255,' + Math.max(0, 1 - d.hit * 2.5) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(d.x, d.y, 10 + d.hit * 60, 0, Math.PI * 2); ctx.stroke();
      continue;
    }
    ctx.globalAlpha = d.miss > 0 ? Math.max(0, 0.7 - d.miss) : 1;
    drawWaterDrop(ctx, d.x, d.y, 30, G.t);
    ctx.globalAlpha = 1;
  }
  drawLayer(ctx, wd.vignette, 0, 0);
  // name plate on the box
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 13px Nunito,sans-serif';
  var label = b.emoji + ' ' + b.name + (G.stage === 0 ? ' · seedling' : G.stage === 1 ? ' · budding' : ' · one more drop!');
  var lw = Math.min(W - 24, ctx.measureText(label).width + 20);
  inkRoundRect(ctx, W / 2 - lw / 2, H - 36, lw, 22, 11, ART.cream, ART.ink, 1.5);
  ctx.fillStyle = ART.ink; ctx.fillText(label, W / 2, H - 25, W - 34);
  arcadeHud(G, '🌸 ' + G.score + '  ·  💧 ' + Math.min(BLOOM_DROPS, G.spawned) + '/' + BLOOM_DROPS, fmtNum(Math.max(arcadeHigh('bloom'), G.score)));
}
function startBloomRun(practice) {
  practice = practice === true;
  var attempt = practice ? 0 : arcadeStartDeduct('bloom');
  if (!practice && !attempt) return;
  var wrap = el('bloom-wrap');
  if (wrap) wrap.hidden = false;
  var setup = arcadeCanvas('bloom-wrap', 'bloom-canvas', 460);
  if (!setup) return;
  stopArcade();
  if (!practice) arcadeCommitStart('bloom');
  arcadeShowRun('bloom-wrap', 'bloom-over', 'bloom-start-card');
  var canvas = setup.canvas, W = setup.W, H = setup.H;
  var G = {
    ctx: setup.ctx, W: W, H: H, practice: practice,
    rng: sproutRng(practice ? (Math.random() * 1e9) | 0 : attempt * 2654435 + 97),
    blooms: bloomCollected(), bi: 0, stage: 0, grow: 1, done: [],
    drops: [], spawned: 0, spawnT: 2.0, score: 0, finished: 0, t: 0, cloudT: 0,
    pot: colorOptById(BLOOM_POTS, S.bloomPot).color,
    world: bloomWorld(W, H), raf: 0, over: false
  };
  arcadeActive = G;
  canvas.onpointerdown = function (e) {
    if (e.preventDefault) e.preventDefault();
    if (G.countdown || G.paused || arcadeActive !== G) return;
    var r = canvas.getBoundingClientRect();
    bloomTap(G, (e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height));
  };
  G.onKey = function (k, down, rep) { // Space / Enter waters the lowest drop
    if (!down || rep || (k !== ' ' && k !== 'Enter')) return;
    var low = null;
    for (var i = 0; i < G.drops.length; i++) { var d = G.drops[i]; if (!d.hit && !d.miss && (!low || d.y > low.y)) low = d; }
    if (low) bloomCatch(G, low);
  };
  arcadeBoot(G, { gameId: 'bloom', live: function () { return arcadeActive === G; },
    step: bloomStep, draw: bloomDraw, finish: function () {
      arcadeFinish(G, 'pts', [BLOOM_POTS], { emoji: '🌸', title: 'New best garden!', sub: G.finished + ' blooms — alhamdulillah!' });
    } });
}
function bloomThumb(x, w, h) {
  paintSky(x, w, h, [[0, '#9fd3f0'], [1, '#eef6e4']]);
  paintHills(x, w, h, h * 0.6, 18, '#a6d68c', 'rgba(255,255,255,0.4)', 61);
  x.fillStyle = '#f2dcc0'; x.fillRect(0, h * 0.58, w, h);
  inkRoundRect(x, w / 2 - 70, h * 0.58 + 8, 140, 60, 5, ART.wood, ART.ink, 2);
  x.fillStyle = '#3c4f6a'; x.fillRect(w / 2 - 63, h * 0.58 + 14, 126, 48);
  paintCloud(x, w * 0.68, 34, 0.9, '#f4f7fb', '#b9c7d8');
  drawWaterDrop(x, w * 0.64, 78, 22, 0);
  var bx = w / 2 - 100, by = h - 34;
  x.fillStyle = '#4a3020'; x.fillRect(bx + 6, by - 4, 188, 8);
  bloomDrawFlower(x, w / 2 - 55, by, 2, 1, '#f48fbd', 0.6, 0);
  bloomDrawFlower(x, w / 2, by, 2, 1, '#ffd75e', 0.75, 0);
  bloomDrawFlower(x, w / 2 + 55, by, 1, 1, '#b48be0', 0.6, 0);
  inkRoundRect(x, bx, by, 200, 30, 6, '#c8693f', ART.ink, 2);
}

arcadeRegister({
  id: 'bloom', name: 'Bloom Tender', emoji: '🌸', group: 'calm',
  tag: 'Catch rain, grow your own blooms', unit: 'pts', bestLabel: 'Best garden',
  lede: '<b>Tap the falling raindrops</b> to grow <b>your own</b> collected blooms in the window-box — seedling → bud → flower. ' +
    BLOOM_DROPS + ' drops a round, 100 points per finished bloom, and a missed drop just soaks away. New window-boxes unlock as your best grows.',
  ready: function () { return 'Ready to tend?'; },
  howto: { gesture: 'tap', line: 'Tap the raindrops before they reach the wall. Three drops grow one flower.', keys: 'Space waters the lowest drop' },
  wardrobe: [{ title: 'Window-boxes', list: BLOOM_POTS,
    get: function () { return S.bloomPot; }, set: function (id) { S.bloomPot = id; } }],
  thumb: bloomThumb,
  start: startBloomRun
});
