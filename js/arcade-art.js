/* Adhkar Arcade — storybook art kit shared by every arcade game: painted skies,
   rim-lit hills, trees, clouds, lanterns, ink-outlined shapes, soft shadows,
   vignette and grain. Static scenery is baked once per run into offscreen
   canvases (bakeLayer) and scrolled with drawImage; only small details are
   painted every frame. Colours follow the companion (BUDDY_ART) so the games
   and the companion look like one world. Loaded before the game files. */
'use strict';

var ART = {
  ink: '#2b3a26', inkSoft: 'rgba(30,38,24,0.55)',
  leaf: '#7fd062', leafMid: '#5fb24d', leafDark: '#3f8a3a', leafHi: '#b6ec8f',
  bark: '#8b5e3a', barkDark: '#6c4528', barkHi: '#b07c50',
  wood: '#b98552', woodDark: '#8a5c33', woodHi: '#dcae7a',
  petal: '#ffd3e6', bud: '#f48fbd', rose: '#e8618c', gold: '#ffd75e', cream: '#fff6df'
};

/* the theme only tints the accents: the worlds themselves stay the same */
function artTint() {
  var t = (typeof currentTheme === 'function') ? currentTheme() : 'garden';
  if (t === 'highway') return { theme: t, accent: '#ffd23f', glow: 'rgba(255,214,102,', warm: '#ffb36b' };
  if (t === 'mine') return { theme: t, accent: '#7fe0ff', glow: 'rgba(140,226,255,', warm: '#ffcf6e' };
  return { theme: 'garden', accent: '#9fe0b8', glow: 'rgba(255,236,160,', warm: '#ffd98a' };
}

function sproutRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---------------- baking ---------------- */
function bakeLayer(w, h, paint) {
  var dpr = Math.min(2, (typeof window.devicePixelRatio === 'number' && window.devicePixelRatio > 0) ? window.devicePixelRatio : 1);
  dpr = Math.min(3, dpr * (window.arcadeDrawScale > 0 ? window.arcadeDrawScale : 1)); // the game canvas may be scaled up to fit
  var c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * dpr));
  c.height = Math.max(1, Math.ceil(h * dpr));
  var x = c.getContext('2d');
  if (x) { x.scale(dpr, dpr); paint(x, w, h); }
  c.cssW = w; c.cssH = h;
  return c;
}
function drawLayer(ctx, layer, x, y) { ctx.drawImage(layer, x, y, layer.cssW, layer.cssH); }
/* a layer painted to repeat seamlessly sideways, scrolled by `offset` px */
function drawLayerLoopX(ctx, layer, offset, y, viewW) {
  var w = layer.cssW, off = ((offset % w) + w) % w;
  for (var x = -off; x < viewW; x += w) ctx.drawImage(layer, x, y, w, layer.cssH);
}
/* a layer repeating vertically; offset grows as the world scrolls down the screen */
function drawLayerLoopY(ctx, layer, offset, x, viewH) {
  var h = layer.cssH, off = ((offset % h) + h) % h;
  for (var y = off - h; y < viewH; y += h) ctx.drawImage(layer, x, y, layer.cssW, h);
}

/* ---------------- colour helpers ---------------- */
function artHex(hex) {
  var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return [128, 128, 128];
  var n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function artMix(a, b, t) {
  var A = artHex(a), B = artHex(b);
  t = Math.max(0, Math.min(1, t));
  function h(v) { var s = Math.round(v).toString(16); return s.length < 2 ? '0' + s : s; }
  return '#' + h(A[0] + (B[0] - A[0]) * t) + h(A[1] + (B[1] - A[1]) * t) + h(A[2] + (B[2] - A[2]) * t);
}
function artRgba(hex, a) { var c = artHex(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

/* ---------------- painting ---------------- */
function paintSky(x, w, h, stops) {
  var g = x.createLinearGradient(0, 0, 0, h);
  for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}
function paintGlow(x, cx, cy, r, color, alpha) {
  var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, artRgba(color, alpha));
  g.addColorStop(1, artRgba(color, 0));
  x.fillStyle = g;
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
}
function paintStars(x, w, h, n, seed, color) {
  var r = sproutRng(seed);
  for (var i = 0; i < n; i++) {
    var sx = r() * w, sy = r() * h, s = r() < 0.15 ? 1.8 : 1;
    x.globalAlpha = 0.35 + r() * 0.6;
    x.fillStyle = color || '#fff8e0';
    x.beginPath(); x.arc(sx, sy, s, 0, Math.PI * 2); x.fill();
    if (s > 1.5) { x.fillRect(sx - 4, sy - 0.4, 8, 0.8); x.fillRect(sx - 0.4, sy - 4, 0.8, 8); }
  }
  x.globalAlpha = 1;
}
function paintMoon(x, cx, cy, r, glowColor) {
  paintGlow(x, cx, cy, r * 3.2, glowColor || '#fff2c4', 0.35);
  x.fillStyle = '#fff6d8';
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(214,196,150,0.45)';
  x.beginPath(); x.arc(cx - r * 0.3, cy - r * 0.2, r * 0.2, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(cx + r * 0.25, cy + r * 0.3, r * 0.14, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(cx + r * 0.35, cy - r * 0.35, r * 0.09, 0, Math.PI * 2); x.fill();
}
/* rolling hills that repeat seamlessly across w; rim = a lighter top edge */
function hillY(w, baseY, amp, seed, px) {
  var r = sproutRng(seed), k1 = 1 + Math.floor(r() * 2), k2 = 2 + Math.floor(r() * 3), p1 = r() * 6.28, p2 = r() * 6.28;
  var t = px / w * Math.PI * 2;
  return baseY - amp * (0.55 + 0.3 * Math.sin(k1 * t + p1) + 0.15 * Math.sin(k2 * t + p2));
}
function paintHills(x, w, h, baseY, amp, fill, rim, seed) {
  x.beginPath();
  x.moveTo(0, h);
  for (var px = 0; px <= w; px += 6) x.lineTo(px, hillY(w, baseY, amp, seed, px));
  x.lineTo(w, h);
  x.closePath();
  x.fillStyle = fill; x.fill();
  if (rim) {
    x.beginPath();
    for (px = 0; px <= w; px += 6) { var y = hillY(w, baseY, amp, seed, px) + 1.5; if (px === 0) x.moveTo(px, y); else x.lineTo(px, y); }
    x.strokeStyle = rim; x.lineWidth = 3; x.lineJoin = 'round'; x.stroke();
  }
}
/* overlapping circles with one shared ink outline (draw the ink first, a little larger) */
function inkBlobs(x, blobs, fill, ink, lw) {
  var i;
  if (ink) {
    x.fillStyle = ink;
    for (i = 0; i < blobs.length; i++) { x.beginPath(); x.arc(blobs[i][0], blobs[i][1], blobs[i][2] + lw, 0, Math.PI * 2); x.fill(); }
  }
  x.fillStyle = fill;
  for (i = 0; i < blobs.length; i++) { x.beginPath(); x.arc(blobs[i][0], blobs[i][1], blobs[i][2], 0, Math.PI * 2); x.fill(); }
}
function inkRoundRect(x, X, Y, W, H, r, fill, ink, lw) {
  sproutRoundRect(x, X, Y, W, H, r);
  x.fillStyle = fill; x.fill();
  if (ink) { x.strokeStyle = ink; x.lineWidth = lw || 2.5; x.stroke(); }
}
function softShadow(x, cx, cy, rx, ry, alpha) {
  x.fillStyle = 'rgba(0,0,0,' + (alpha || 0.22) + ')';
  x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
}
/* a round storybook tree: trunk, three-tone crown, highlight, optional fruit */
function paintTree(x, tx, baseY, s, o) {
  o = o || {};
  var ink = o.ink === undefined ? ART.ink : o.ink;
  var crown = o.crown || [ART.leafMid, ART.leaf, ART.leafHi];
  x.fillStyle = ink || o.trunk || ART.bark;
  x.fillRect(tx - 5 * s - 1.5, baseY - 34 * s, 10 * s + 3, 34 * s + 2);
  x.fillStyle = o.trunk || ART.bark;
  x.fillRect(tx - 5 * s, baseY - 34 * s, 10 * s, 34 * s);
  var blobs = [[tx, baseY - 52 * s, 24 * s], [tx - 18 * s, baseY - 40 * s, 16 * s], [tx + 18 * s, baseY - 40 * s, 17 * s], [tx + 4 * s, baseY - 70 * s, 16 * s]];
  inkBlobs(x, blobs, crown[0], ink, 2.2);
  inkBlobs(x, [[tx - 4 * s, baseY - 56 * s, 18 * s], [tx + 8 * s, baseY - 66 * s, 11 * s]], crown[1], null, 0);
  x.fillStyle = crown[2];
  x.beginPath(); x.ellipse(tx - 9 * s, baseY - 66 * s, 7 * s, 4.5 * s, -0.6, 0, Math.PI * 2); x.fill();
  if (o.fruit) {
    var fr = sproutRng(Math.round(tx * 7));
    for (var i = 0; i < 5; i++) {
      x.fillStyle = o.fruit;
      x.beginPath(); x.arc(tx + (fr() - 0.5) * 40 * s, baseY - 40 * s - fr() * 34 * s, 3.2 * s, 0, Math.PI * 2); x.fill();
    }
  }
}
function paintCloud(x, cx, cy, s, fill, shade) {
  inkBlobs(x, [[cx - 22 * s, cy + 4 * s, 14 * s], [cx, cy - 6 * s, 20 * s], [cx + 22 * s, cy + 2 * s, 15 * s], [cx + 6 * s, cy + 8 * s, 16 * s]], shade || '#d9e6f2', null, 0);
  inkBlobs(x, [[cx - 20 * s, cy, 13 * s], [cx, cy - 9 * s, 18 * s], [cx + 20 * s, cy - 2 * s, 13 * s]], fill || '#ffffff', null, 0);
}
function paintLantern(x, cx, cy, s, glow, t) {
  var flick = t === undefined ? 1 : 0.85 + Math.sin(t * 7 + cx) * 0.15;
  paintGlow(x, cx, cy + 4 * s, 26 * s, glow || '#ffd98a', 0.45 * flick);
  x.strokeStyle = ART.ink; x.lineWidth = 1.5;
  x.beginPath(); x.moveTo(cx, cy - 12 * s); x.lineTo(cx, cy - 4 * s); x.stroke();
  inkRoundRect(x, cx - 6 * s, cy - 4 * s, 12 * s, 16 * s, 5 * s, '#ffcf6e', ART.ink, 1.8);
  x.fillStyle = 'rgba(255,255,255,0.55)';
  x.fillRect(cx - 3 * s, cy - 1 * s, 2 * s, 10 * s);
  x.fillStyle = '#8a4b2a';
  x.fillRect(cx - 7 * s, cy - 6 * s, 14 * s, 3 * s);
  x.fillRect(cx - 5 * s, cy + 12 * s, 10 * s, 2.5 * s);
}
function paintFlower(x, cx, cy, r, petal, mid) {
  for (var i = 0; i < 5; i++) {
    var a = i * 1.2566 - Math.PI / 2;
    x.fillStyle = petal;
    x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.8, 0, Math.PI * 2); x.fill();
  }
  x.fillStyle = mid || ART.gold;
  x.beginPath(); x.arc(cx, cy, r * 0.62, 0, Math.PI * 2); x.fill();
}
/* a broad leaf lying flat (used as a platform): tip to tip across w */
function paintFlatLeaf(x, X, Y, w, h, fill, dark) {
  x.beginPath();
  x.moveTo(X, Y + h * 0.45);
  x.bezierCurveTo(X + w * 0.25, Y - h * 0.35, X + w * 0.75, Y - h * 0.35, X + w, Y + h * 0.4);
  x.bezierCurveTo(X + w * 0.7, Y + h * 1.25, X + w * 0.3, Y + h * 1.25, X, Y + h * 0.45);
  x.closePath();
  x.fillStyle = fill; x.fill();
  x.strokeStyle = ART.ink; x.lineWidth = 2; x.stroke();
  x.strokeStyle = dark; x.lineWidth = 1.6;
  x.beginPath(); x.moveTo(X + w * 0.08, Y + h * 0.45); x.quadraticCurveTo(X + w * 0.5, Y + h * 0.2, X + w * 0.92, Y + h * 0.42); x.stroke();
  for (var i = 1; i < 4; i++) {
    var vx = X + w * i / 4;
    x.beginPath(); x.moveTo(vx, Y + h * 0.33); x.lineTo(vx + w * 0.07, Y + h * 0.75); x.stroke();
  }
}
/* soft dark edges, baked once per canvas size */
function bakeVignette(w, h, strength) {
  return bakeLayer(w, h, function (x) {
    var g = x.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.78);
    g.addColorStop(0, 'rgba(10,12,20,0)');
    g.addColorStop(1, 'rgba(10,12,20,' + (strength || 0.45) + ')');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
/* a faint paper grain so flat fills feel painted */
var artGrainCanvas = null;
function artGrain(ctx, w, h) {
  if (!artGrainCanvas) {
    artGrainCanvas = document.createElement('canvas');
    artGrainCanvas.width = artGrainCanvas.height = 96;
    var g = artGrainCanvas.getContext('2d'), r = sproutRng(4242);
    for (var i = 0; i < 900; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      g.fillRect(Math.floor(r() * 96), Math.floor(r() * 96), 1, 1);
    }
  }
  try {
    ctx.fillStyle = ctx.createPattern(artGrainCanvas, 'repeat');
    ctx.fillRect(0, 0, w, h);
  } catch (e) { /* grain optional */ }
}
/* drifting ambient motes (fireflies, petals, pollen): cheap per-frame detail */
function artMotes(n, w, h, seed) {
  var r = sproutRng(seed), out = [];
  for (var i = 0; i < n; i++) out.push({ x: r() * w, y: r() * h, p: r() * 6.28, s: 0.6 + r() * 0.8 });
  return out;
}
function drawMotes(ctx, motes, t, color, w, h, drift) {
  for (var i = 0; i < motes.length; i++) {
    var m = motes[i];
    var x = ((m.x + t * 8 * m.s * (drift || 1)) % w + w) % w;
    var y = m.y + Math.sin(t * 0.9 + m.p) * 10;
    var a = 0.35 + 0.35 * Math.sin(t * 2.2 + m.p);
    ctx.fillStyle = artRgba(color, Math.max(0, a * 0.35));
    ctx.beginPath(); ctx.arc(x, y, 5 * m.s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = artRgba(color, Math.max(0, a));
    ctx.beginPath(); ctx.arc(x, y, 1.6 * m.s, 0, Math.PI * 2); ctx.fill();
  }
}
/* painted world thumbnail for menu cards: def.thumb paints a small scene */
var arcadeThumbCache = {};
function arcadeThumb(def) {
  if (!def || !def.thumb) return null;
  var key = def.id + ':' + ((typeof currentTheme === 'function') ? currentTheme() : '');
  if (arcadeThumbCache[key]) return arcadeThumbCache[key];
  try {
    var c = bakeLayer(320, 180, function (x, w, h) { def.thumb(x, w, h); artGrain(x, w, h); });
    arcadeThumbCache[key] = c.toDataURL('image/png');
  } catch (e) { return null; }
  return arcadeThumbCache[key];
}
