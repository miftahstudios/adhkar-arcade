/* Adhkar Arcade — the companion, drawn as layered SVG.
   The seed-bean body (with its face) stays the same character at every
   stage; what grows is the plant on its head: seed → sprout → seedling →
   sapling → leafy → budding → blossom → fruiting → grand tree → golden tree.
   Every stage spans 50 levels and shows 5 sub-steps (one per 10 levels), so
   something visibly changes at least every 10 levels.

   buddySvg({ stage 1-10, sub 0-4, mood, theme, hat, label }) → SVG markup.
   moods: happy | sleepy | excited | sad
   Loaded before app.js; pure functions, no app state. */
'use strict';

var BUDDY_ART = {
  W: 200, H: 246, TOP: -26,          // viewBox starts above 0 so tall crowns fit
  body: { cx: 100, cy: 172, rx: 44, ry: 42 },
  stem: { x: 112, y: 133 },               // where the plant leaves the head
  ink: '#2f5a2c',
  bodyFill: '#78c75e', bodyShade: '#66b24f', bodyLine: '#3d6b38',
  leaf: '#7fd062', leafDark: '#5aa845', leafLine: '#2f5a2c',
  stemFill: '#5aa845',
  bark: '#8b5e3a', barkDark: '#6c4528', barkLine: '#4a2f1b',
  canopy: ['#5fb24d', '#6cc059', '#7fd062'], canopyHi: '#9ee07f', canopyLine: '#2f5a2c',
  gold: ['#e9b130', '#f3c43f', '#ffd75e'], goldHi: '#fff0a8', goldLine: '#8a6414', goldBark: '#b98a2e',
  bud: '#f48fbd', petal: '#ffd3e6', petalLine: '#c25a8a', flowerMid: '#f6b93b',
  fruit: '#f2963a', fruitHi: '#ffc27a', fruitLine: '#9c4f12'
};
var BUDDY_STAGE_LIFE = ['Seed', 'Sprout', 'Seedling', 'Sapling', 'Leafy', 'Budding', 'Blossom', 'Fruiting', 'Grand Tree', 'Golden Tree'];
/* one short line per stage, used by the evolution moment */
var BUDDY_STAGE_LINES = [
  'A seed full of promise, resting in the soil.',
  'A first green shoot has broken through!',
  'Real leaves now — reaching for the light.',
  'A little woody stem stands on its own.',
  'Leaves gather into a small green crown.',
  'Buds are forming all over the crown.',
  'The buds have opened into blossoms!',
  'The blossoms are turning into fruit.',
  'A grand tree with strong, spreading branches.',
  'A golden tree, glowing with every remembrance.'
];

function bsvgN(v) { return Math.round(v * 10) / 10; }
/* deterministic scatter: same stage + sub always draws the same picture */
function bsvgRand(i, salt) {
  var x = Math.sin((i + 1) * 12.9898 + (salt || 0) * 78.233) * 43758.5453;
  return x - Math.floor(x);
}
/* a pointed leaf from (x,y), pointing at angle a (deg, 0 = up), length L */
function bsvgLeaf(x, y, a, L, fill, line, w) {
  var W = (w || 0.42) * L;
  return '<path transform="translate(' + bsvgN(x) + ' ' + bsvgN(y) + ') rotate(' + bsvgN(a) + ')" ' +
    'd="M0 0 C' + bsvgN(W) + ' ' + bsvgN(-L * 0.25) + ' ' + bsvgN(W * 0.7) + ' ' + bsvgN(-L * 0.85) + ' 0 ' + bsvgN(-L) +
    ' C' + bsvgN(-W * 0.7) + ' ' + bsvgN(-L * 0.85) + ' ' + bsvgN(-W) + ' ' + bsvgN(-L * 0.25) + ' 0 0Z" ' +
    'fill="' + fill + '" stroke="' + line + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<path transform="translate(' + bsvgN(x) + ' ' + bsvgN(y) + ') rotate(' + bsvgN(a) + ')" d="M0 -2 L0 ' + bsvgN(-L * 0.78) + '" ' +
    'stroke="' + line + '" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>';
}
/* a round seed-leaf (cotyledon) */
function bsvgCotyledon(x, y, a, r, A) {
  return '<ellipse transform="translate(' + bsvgN(x) + ' ' + bsvgN(y) + ') rotate(' + bsvgN(a) + ')" cx="0" cy="' + bsvgN(-r) + '" rx="' + bsvgN(r * 0.78) + '" ry="' + bsvgN(r) + '" ' +
    'fill="' + A.leaf + '" stroke="' + A.leafLine + '" stroke-width="3"/>';
}
/* a curved stem from the head up to (tx,ty) */
function bsvgStem(x0, y0, tx, ty, width, fill, line) {
  var mx = (x0 + tx) / 2 + (tx - x0) * 0.3, my = (y0 + ty) / 2;
  var d = 'M' + bsvgN(x0) + ' ' + bsvgN(y0) + ' Q' + bsvgN(mx) + ' ' + bsvgN(my) + ' ' + bsvgN(tx) + ' ' + bsvgN(ty);
  return '<path d="' + d + '" fill="none" stroke="' + line + '" stroke-width="' + bsvgN(width + 5) + '" stroke-linecap="round"/>' +
    '<path d="' + d + '" fill="none" stroke="' + fill + '" stroke-width="' + bsvgN(width) + '" stroke-linecap="round"/>';
}
/* a tapered trunk (filled shape) from the head to (tx,ty), with optional branches */
function bsvgTrunk(x0, y0, tx, ty, wBase, wTop, fill, line, branches) {
  var d = 'M' + bsvgN(x0 - wBase / 2) + ' ' + bsvgN(y0 + 2) +
    ' C' + bsvgN(x0 - wBase / 2) + ' ' + bsvgN((y0 + ty) / 2) + ' ' + bsvgN(tx - wTop / 2) + ' ' + bsvgN((y0 + ty) / 2) + ' ' + bsvgN(tx - wTop / 2) + ' ' + bsvgN(ty) +
    ' L' + bsvgN(tx + wTop / 2) + ' ' + bsvgN(ty) +
    ' C' + bsvgN(tx + wTop / 2) + ' ' + bsvgN((y0 + ty) / 2) + ' ' + bsvgN(x0 + wBase / 2) + ' ' + bsvgN((y0 + ty) / 2) + ' ' + bsvgN(x0 + wBase / 2) + ' ' + bsvgN(y0 + 2) + 'Z';
  var out = '';
  (branches || []).forEach(function (b) {
    out += bsvgStem(b[0], b[1], b[2], b[3], b[4], fill, line);
  });
  out += '<path d="' + d + '" fill="' + fill + '" stroke="' + line + '" stroke-width="3" stroke-linejoin="round"/>';
  return out;
}
/* a cloud-like crown: outlined circles merged into one silhouette */
function bsvgCrown(blobs, colors, hi, line) {
  var out = '<g class="bsvg-crown">';
  blobs.forEach(function (c) { out += '<circle cx="' + bsvgN(c[0]) + '" cy="' + bsvgN(c[1]) + '" r="' + bsvgN(c[2] + 3) + '" fill="' + line + '"/>'; });
  blobs.forEach(function (c, i) { out += '<circle cx="' + bsvgN(c[0]) + '" cy="' + bsvgN(c[1]) + '" r="' + bsvgN(c[2]) + '" fill="' + colors[i % colors.length] + '"/>'; });
  blobs.forEach(function (c) {
    out += '<ellipse cx="' + bsvgN(c[0] - c[2] * 0.3) + '" cy="' + bsvgN(c[1] - c[2] * 0.35) + '" rx="' + bsvgN(c[2] * 0.35) + '" ry="' + bsvgN(c[2] * 0.22) + '" fill="' + hi + '" opacity=".55"/>';
  });
  return out + '</g>';
}
/* crown blobs around (cx,cy), radius R, n lobes */
function bsvgCrownBlobs(cx, cy, R, n, salt) {
  var blobs = [[cx, cy, R * 0.62]];
  for (var i = 0; i < n; i++) {
    var ang = (i / n) * Math.PI * 2 + bsvgRand(i, salt) * 0.4;
    var rr = R * (0.38 + bsvgRand(i + 9, salt) * 0.12);
    blobs.push([cx + Math.cos(ang) * R * 0.55, cy + Math.sin(ang) * R * 0.42, rr]);
  }
  return blobs;
}
/* points scattered on a crown, for buds / flowers / fruit / sparkles */
function bsvgCrownPoints(cx, cy, R, n, salt) {
  var pts = [];
  for (var i = 0; i < n; i++) {
    var ang = bsvgRand(i, salt) * Math.PI * 2;
    var rad = Math.sqrt(0.15 + bsvgRand(i + 30, salt) * 0.85) * R * 0.78;
    pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.72]);
  }
  return pts;
}
function bsvgBud(p, A) {
  return '<circle cx="' + bsvgN(p[0]) + '" cy="' + bsvgN(p[1]) + '" r="4.6" fill="' + A.bud + '" stroke="' + A.petalLine + '" stroke-width="2"/>';
}
function bsvgFlower(p, A, r) {
  r = r || 5.2;
  var out = '<g transform="translate(' + bsvgN(p[0]) + ' ' + bsvgN(p[1]) + ')">';
  for (var i = 0; i < 5; i++) {
    out += '<ellipse transform="rotate(' + (i * 72) + ')" cx="0" cy="' + bsvgN(-r * 0.9) + '" rx="' + bsvgN(r * 0.62) + '" ry="' + bsvgN(r * 0.85) + '" fill="' + A.petal + '" stroke="' + A.petalLine + '" stroke-width="1.5"/>';
  }
  return out + '<circle r="' + bsvgN(r * 0.5) + '" fill="' + A.flowerMid + '"/></g>';
}
function bsvgFruit(p, A) {
  return '<g transform="translate(' + bsvgN(p[0]) + ' ' + bsvgN(p[1]) + ')">' +
    '<circle r="6.4" fill="' + A.fruit + '" stroke="' + A.fruitLine + '" stroke-width="2"/>' +
    '<circle cx="-2" cy="-2.2" r="1.8" fill="' + A.fruitHi + '"/>' +
    '<path d="M0 -6 l1.5 -3" stroke="' + A.fruitLine + '" stroke-width="1.6" stroke-linecap="round"/></g>';
}
function bsvgSparkle(p, s, color) {
  s = s || 5;
  return '<path class="bsvg-twinkle" transform="translate(' + bsvgN(p[0]) + ' ' + bsvgN(p[1]) + ')" d="M0 ' + (-s) + ' Q1 -1 ' + s + ' 0 Q1 1 0 ' + s + ' Q-1 1 ' + (-s) + ' 0 Q-1 -1 0 ' + (-s) + 'Z" fill="' + (color || '#fff6c8') + '"/>';
}

/* ---------------- the plant, stage by stage ---------------- */
function bsvgPlant(stage, sub, droop) {
  var A = BUDDY_ART, x0 = A.stem.x, y0 = A.stem.y, t = sub / 4, out = '';
  var sag = droop ? 28 : 0;                      // leaves droop when the companion misses you
  if (stage === 1) {
    /* seed: a crack opens, then a green tip pushes out and unfurls */
    if (sub >= 1) out += '<path d="M' + (x0 - 12) + ' ' + (y0 + 5) + ' l6 -4 l5 4 l5 -4 l6 4" fill="none" stroke="' + A.bodyLine + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    if (sub >= 2) out += bsvgStem(x0, y0 + 3, x0 + 1, y0 - 4 - (sub - 2) * 4, 5.5, A.stemFill, A.leafLine);
    if (sub >= 3) out += bsvgCotyledon(x0 + 1, y0 - 6 - (sub - 3) * 4, 48, 5 + (sub - 3) * 2.5, A);
    if (sub >= 4) out += bsvgCotyledon(x0 + 1, y0 - 10, -48, 5, A);
    return out;
  }
  if (stage === 2) {
    var h2 = 16 + 10 * t, tx2 = x0 + 2, ty2 = y0 - h2;
    out += bsvgStem(x0, y0 + 2, tx2, ty2, 5, A.stemFill, A.leafLine);
    var r2 = 8 + 4 * t;
    out += bsvgCotyledon(tx2, ty2 + 2, -62 - sag, r2, A) + bsvgCotyledon(tx2, ty2 + 2, 62 + sag, r2, A);
    return out;
  }
  if (stage === 3) {
    var h3 = 30 + 12 * t, tx3 = x0 - 2, ty3 = y0 - h3;
    out += bsvgStem(x0, y0 + 2, tx3, ty3, 6, A.stemFill, A.leafLine);
    out += bsvgCotyledon(x0 - 1, y0 - h3 * 0.35, -70 - sag, 7, A) + bsvgCotyledon(x0, y0 - h3 * 0.35, 70 + sag, 7, A);
    var pairs3 = sub >= 3 ? 2 : 1;
    out += bsvgLeaf(tx3, ty3 + 3, -38 - sag, 18 + 6 * t, A.leaf, A.leafLine) + bsvgLeaf(tx3, ty3 + 3, 38 + sag, 18 + 6 * t, A.leaf, A.leafLine);
    if (pairs3 > 1) out += bsvgLeaf(tx3 + 1, ty3 + 14, -64 - sag, 15, A.leafDark, A.leafLine) + bsvgLeaf(tx3 + 1, ty3 + 14, 64 + sag, 15, A.leafDark, A.leafLine);
    if (sub >= 1) out += bsvgLeaf(tx3, ty3 + 2, 0, 12 + 4 * t, A.leaf, A.leafLine);
    return out;
  }
  if (stage === 4) {
    var h4 = 46 + 12 * t, tx4 = x0 - 6, ty4 = y0 - h4;
    out += bsvgTrunk(x0, y0, tx4, ty4, 9, 5, A.bark, A.barkLine);
    var n4 = 4 + sub;
    for (var i = 0; i < n4; i++) {
      var f = 0.25 + (i / Math.max(1, n4 - 1)) * 0.75;
      var side = i % 2 ? 1 : -1;
      var lx = x0 + (tx4 - x0) * f, ly = y0 - h4 * f;
      out += bsvgLeaf(lx, ly, side * (52 - f * 18 + sag), 15 + f * 8, i % 3 ? A.leaf : A.leafDark, A.leafLine);
    }
    out += bsvgLeaf(tx4, ty4 + 2, 0, 16, A.leaf, A.leafLine);
    return out;
  }
  /* crowned stages: trunk + crown, decorated by stage */
  var golden = stage === 10;
  var trunkH = [0, 0, 0, 0, 0, 48, 52, 54, 56, 58, 58][stage] + 4 * t;
  var R = [0, 0, 0, 0, 0, 32, 38, 42, 46, 54, 56][stage] + 4 * t;
  var tx = 100, ty = y0 - trunkH;
  var wBase = stage >= 9 ? 20 : 15, wTop = stage >= 9 ? 11 : 8;
  var branches = stage >= 9 ? [[tx, ty + 18, tx - 28, ty - 4, 5], [tx + 2, ty + 12, tx + 30, ty - 8, 5]] : null;
  out += bsvgTrunk(x0, y0, tx, ty, wBase, wTop, golden ? A.goldBark : A.bark, A.barkLine, branches);
  var cy = ty - R * 0.45 + (droop ? 4 : 0);
  var lobes = stage >= 9 ? 6 + sub : 3 + sub;
  out += bsvgCrown(bsvgCrownBlobs(tx, cy, R, lobes, stage), golden ? A.gold : A.canopy, golden ? A.goldHi : A.canopyHi, golden ? A.goldLine : A.canopyLine);
  var i2;
  if (stage === 6) {
    var buds = bsvgCrownPoints(tx, cy, R, 2 + Math.round(sub * 1.5), 6);
    for (i2 = 0; i2 < buds.length; i2++) out += bsvgBud(buds[i2], A);
  }
  if (stage === 7 || stage === 8) {
    var fl = bsvgCrownPoints(tx, cy, R, stage === 7 ? 3 + sub : 3, 7);
    for (i2 = 0; i2 < fl.length; i2++) out += bsvgFlower(fl[i2], A);
  }
  if (stage === 8) {
    var fr = bsvgCrownPoints(tx, cy + 4, R, 2 + sub, 8);
    for (i2 = 0; i2 < fr.length; i2++) out += bsvgFruit(fr[i2], A);
  }
  if (stage === 9) {
    var fl9 = bsvgCrownPoints(tx, cy, R, 2 + sub, 9);
    for (i2 = 0; i2 < fl9.length; i2++) out += (i2 % 2 ? bsvgFruit(fl9[i2], A) : bsvgFlower(fl9[i2], A, 5.6));
  }
  if (golden) {
    var sp = bsvgCrownPoints(tx, cy, R * 1.1, 3 + sub, 10);
    for (i2 = 0; i2 < sp.length; i2++) out += bsvgSparkle(sp[i2], 4 + (i2 % 3), '#fffbe0');
  }
  return out;
}

/* ---------------- ground (theme) and body ---------------- */
function bsvgGround(theme) {
  var A = BUDDY_ART, cx = A.body.cx, y = A.body.cy + A.body.ry - 4;
  if (theme === 'highway') {
    return '<ellipse cx="' + cx + '" cy="' + (y + 4) + '" rx="58" ry="10" fill="#2a3242" stroke="#151a24" stroke-width="3"/>' +
      '<path d="M' + (cx - 30) + ' ' + (y + 4) + ' h14 M' + (cx - 6) + ' ' + (y + 4) + ' h12 M' + (cx + 16) + ' ' + (y + 4) + ' h14" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/>';
  }
  if (theme === 'mine') {
    return '<path d="M' + (cx - 60) + ' ' + (y + 10) + ' Q' + (cx - 54) + ' ' + (y - 6) + ' ' + (cx - 30) + ' ' + (y - 2) + ' Q' + cx + ' ' + (y - 10) + ' ' + (cx + 32) + ' ' + (y - 2) +
      ' Q' + (cx + 56) + ' ' + (y - 6) + ' ' + (cx + 60) + ' ' + (y + 10) + 'Z" fill="#6b5a48" stroke="#2e241a" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M' + (cx + 40) + ' ' + (y + 4) + ' l5 -11 l5 11z" fill="#7fe0ff" stroke="#2a6c86" stroke-width="2" stroke-linejoin="round"/>';
  }
  return '<ellipse cx="' + cx + '" cy="' + (y + 4) + '" rx="58" ry="10" fill="#6b4a2f" stroke="#3b2718" stroke-width="3"/>' +
    '<path d="M' + (cx - 46) + ' ' + (y + 2) + ' q4 -7 8 0 M' + (cx + 40) + ' ' + (y + 3) + ' q4 -7 8 0" stroke="#5aa845" stroke-width="3" fill="none" stroke-linecap="round"/>';
}
function bsvgBody(stage, golden) {
  var A = BUDDY_ART, b = A.body;
  var line = golden ? A.goldLine : A.bodyLine;
  var out = '<ellipse cx="' + b.cx + '" cy="' + b.cy + '" rx="' + b.rx + '" ry="' + b.ry + '" fill="' + A.bodyFill + '" stroke="' + line + '" stroke-width="' + (golden ? 5 : 4.5) + '"/>';
  /* soft shade on the lower right, like the original art */
  out += '<path d="M' + (b.cx + 30) + ' ' + (b.cy - 30) + ' Q' + (b.cx + 46) + ' ' + (b.cy + 10) + ' ' + (b.cx + 10) + ' ' + (b.cy + b.ry - 3) +
    ' Q' + (b.cx - 26) + ' ' + (b.cy + b.ry - 2) + ' ' + (b.cx - 38) + ' ' + (b.cy + 18) + ' Q' + (b.cx + 6) + ' ' + (b.cy + 34) + ' ' + (b.cx + 30) + ' ' + (b.cy - 30) + 'Z" fill="' + A.bodyShade + '" opacity=".7"/>';
  /* roots appear once the plant is a tree */
  if (stage >= 5) {
    out += '<path d="M' + (b.cx - 26) + ' ' + (b.cy + b.ry - 6) + ' q-8 6 -16 6 M' + (b.cx + 24) + ' ' + (b.cy + b.ry - 6) + ' q9 5 17 4" stroke="' + A.barkLine + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
  }
  return out;
}
function bsvgFace(mood) {
  var ink = BUDDY_ART.ink, ex = 16, ey = BUDDY_ART.body.cy - 2, cx = BUDDY_ART.body.cx;
  var cheeks = '<ellipse cx="' + (cx - 27) + '" cy="' + (ey + 13) + '" rx="7" ry="4.2" fill="#ff8fa3" opacity=".45"/>' +
    '<ellipse cx="' + (cx + 27) + '" cy="' + (ey + 13) + '" rx="7" ry="4.2" fill="#ff8fa3" opacity=".45"/>';
  if (mood === 'sleepy') {
    return '<g class="bsvg-face">' +
      '<path d="M' + (cx - ex - 6) + ' ' + ey + ' q6 5 12 0 M' + (cx + ex - 6) + ' ' + ey + ' q6 5 12 0" stroke="' + ink + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      cheeks + '<ellipse cx="' + cx + '" cy="' + (ey + 17) + '" rx="3.6" ry="4.2" fill="' + ink + '"/></g>';
  }
  var eyes = '<g class="bsvg-eyes">' +
    '<ellipse cx="' + (cx - ex) + '" cy="' + ey + '" rx="5.6" ry="7.6" fill="' + ink + '"/>' +
    '<ellipse cx="' + (cx + ex) + '" cy="' + ey + '" rx="5.6" ry="7.6" fill="' + ink + '"/>';
  if (mood === 'excited') {
    eyes += '<circle cx="' + (cx - ex + 1.8) + '" cy="' + (ey - 3) + '" r="2.4" fill="#fff"/><circle cx="' + (cx + ex + 1.8) + '" cy="' + (ey - 3) + '" r="2.4" fill="#fff"/>' +
      '<circle cx="' + (cx - ex - 1.6) + '" cy="' + (ey + 2.6) + '" r="1.2" fill="#fff"/><circle cx="' + (cx + ex - 1.6) + '" cy="' + (ey + 2.6) + '" r="1.2" fill="#fff"/></g>';
    return '<g class="bsvg-face">' + eyes + cheeks +
      '<path d="M' + (cx - 10) + ' ' + (ey + 12) + ' Q' + cx + ' ' + (ey + 27) + ' ' + (cx + 10) + ' ' + (ey + 12) + 'Z" fill="' + ink + '" stroke="' + ink + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M' + (cx - 5) + ' ' + (ey + 19.5) + ' Q' + cx + ' ' + (ey + 16) + ' ' + (cx + 5) + ' ' + (ey + 19.5) + ' Q' + cx + ' ' + (ey + 23.5) + ' ' + (cx - 5) + ' ' + (ey + 19.5) + 'Z" fill="#ff8fa3"/></g>';
  }
  if (mood === 'sad') {
    eyes += '<circle cx="' + (cx - ex + 1.5) + '" cy="' + (ey - 3.4) + '" r="1.8" fill="#fff"/><circle cx="' + (cx + ex + 1.5) + '" cy="' + (ey - 3.4) + '" r="1.8" fill="#fff"/></g>';
    return '<g class="bsvg-face">' + eyes +
      '<path d="M' + (cx - ex - 7) + ' ' + (ey - 13) + ' l9 -3 M' + (cx + ex + 7) + ' ' + (ey - 13) + ' l-9 -3" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M' + (cx - 7) + ' ' + (ey + 18) + ' Q' + cx + ' ' + (ey + 12) + ' ' + (cx + 7) + ' ' + (ey + 18) + '" stroke="' + ink + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
  }
  eyes += '<circle cx="' + (cx - ex + 1.6) + '" cy="' + (ey - 2.6) + '" r="1.7" fill="#fff"/><circle cx="' + (cx + ex + 1.6) + '" cy="' + (ey - 2.6) + '" r="1.7" fill="#fff"/></g>';
  return '<g class="bsvg-face">' + eyes + cheeks +
    '<path d="M' + (cx - 8) + ' ' + (ey + 13) + ' Q' + cx + ' ' + (ey + 21) + ' ' + (cx + 8) + ' ' + (ey + 13) + '" stroke="' + ink + '" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>';
}

/* the gold cap sits jauntily on the left of the head, clear of the stem */
function bsvgHat(src) {
  return '<image class="bsvg-hat" href="' + src + '" x="22" y="78" width="100" height="100" transform="rotate(-16 72 128)"/>';
}

function buddySvg(o) {
  o = o || {};
  var stage = Math.max(1, Math.min(10, Math.floor(Number(o.stage) || 1)));
  var sub = Math.max(0, Math.min(4, Math.floor(Number(o.sub) || 0)));
  var mood = o.mood || 'happy';
  var A = BUDDY_ART;
  var out = '<svg class="bsvg bsvg-stage-' + stage + (o.silhouette ? ' bsvg-silhouette' : '') + '" viewBox="0 ' + A.TOP + ' ' + A.W + ' ' + A.H + '"' +
    (o.size ? ' width="' + o.size + '" height="' + Math.round(o.size * A.H / A.W) + '"' : '') +
    ' role="img" aria-label="' + (o.label ? String(o.label).replace(/[&<>"]/g, '') : BUDDY_STAGE_LIFE[stage - 1]) + '" xmlns="http://www.w3.org/2000/svg">';
  if (stage === 10 && !o.silhouette) {
    out += '<defs><radialGradient id="bsvgGoldGlow"><stop offset="0" stop-color="#ffe27a" stop-opacity=".55"/>' +
      '<stop offset=".6" stop-color="#ffd75e" stop-opacity=".18"/><stop offset="1" stop-color="#ffd75e" stop-opacity="0"/></radialGradient></defs>' +
      '<circle class="bsvg-halo" cx="100" cy="40" r="92" fill="url(#bsvgGoldGlow)"/>';
  }
  if (o.ground !== false) out += '<g class="bsvg-ground">' + bsvgGround(o.theme) + '</g>';
  out += '<g class="bsvg-plant">' + bsvgPlant(stage, sub, mood === 'sad') + '</g>';
  out += '<g class="bsvg-body">' + bsvgBody(stage, stage === 10) + (o.silhouette ? '' : bsvgFace(mood)) + '</g>';
  if (o.hat && !o.silhouette) out += bsvgHat(o.hat);
  return out + '</svg>';
}
