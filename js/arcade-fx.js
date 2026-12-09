/* Adhkar Arcade — shared arcade layer used by every game:
   the run loop with pause, free warm-ups, how-to cards, keyboard controls,
   effects (particles, shake, flash, floating text), themed backdrops and the
   drawn sprites. Loaded before app.js; everything runs only when called. */
'use strict';

var ARCADE_PRACTICE_SECS = 30;

/* ---------------- theme palettes ---------------- */
function arcadeSkin() {
  var t = (typeof currentTheme === 'function') ? currentTheme() : 'garden';
  if (t === 'highway') return { theme: t, bgTop: '#182236', bgBot: '#0a0e16', far: '#1d2840', near: '#25324c', light: '#ffd23f',
    pillar: '#2a3650', pillarEdge: '#ffd23f', accent: '#ffd23f', star: 'rgba(255,255,255,0.45)', grid: 'rgba(255,210,63,0.06)' };
  if (t === 'mine') return { theme: t, bgTop: '#2b1f12', bgBot: '#0f0b07', far: '#352616', near: '#45321d', light: '#7fe0ff',
    pillar: '#6b4e2e', pillarEdge: '#ffcf6e', accent: '#7fe0ff', star: 'rgba(255,207,110,0.35)', grid: 'rgba(255,207,110,0.05)' };
  return { theme: 'garden', bgTop: '#0d1626', bgBot: '#101d12', far: '#152c1d', near: '#1b3a25', light: '#fff3b0',
    pillar: '#2f6b4f', pillarEdge: '#9fe0b8', accent: '#9fe0b8', star: 'rgba(255,255,255,0.5)', grid: 'rgba(255,255,255,0.04)' };
}
function arcadeHash(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/* ---------------- backdrops (parallax) ----------------
   mode 'h': world scrolls sideways by `scroll` px; mode 'v': upwards by `scroll` */
function arcadeBackdrop(ctx, W, H, skin, scroll, mode) {
  var bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, skin.bgTop); bg.addColorStop(1, skin.bgBot);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  var i;
  ctx.fillStyle = skin.star;
  for (i = 0; i < 28; i++) {
    var sx = (i * 97) % W, sy = (i * 61) % H;
    if (mode === 'h') sx = ((sx - scroll * 0.05) % W + W) % W;
    else sy = ((sy - scroll * 0.08) % H + H) % H;
    ctx.fillRect(sx, sy, i % 4 === 0 ? 2.5 : 1.6, i % 4 === 0 ? 2.5 : 1.6);
  }
  if (mode === 'h') {
    arcadeLayerH(ctx, W, H, skin, scroll * 0.18, 150, H * 0.78, skin.far, 'far', 3);
    arcadeLayerH(ctx, W, H, skin, scroll * 0.4, 110, H * 0.88, skin.near, 'near', 9);
  } else {
    arcadeLayerV(ctx, W, H, skin, scroll * 0.35);
  }
}
function arcadeLayerH(ctx, W, H, skin, scroll, spacing, baseY, color, depth, seed) {
  var first = Math.floor(scroll / spacing), off = scroll - first * spacing;
  ctx.fillStyle = color;
  ctx.fillRect(0, baseY, W, H - baseY);
  for (var i = -1; i <= Math.ceil(W / spacing) + 1; i++) {
    var r = arcadeHash(first + i + seed * 1000), x = i * spacing - off;
    ctx.fillStyle = color;
    if (skin.theme === 'highway') {
      if (depth === 'far') {
        var bw = spacing * (0.45 + r * 0.3), bh = 50 + r * 110;
        ctx.fillRect(x, baseY - bh, bw, bh);
        ctx.fillStyle = 'rgba(255,210,63,0.22)';
        for (var wy = baseY - bh + 10; wy < baseY - 8; wy += 14) {
          for (var wx = x + 6; wx < x + bw - 6; wx += 12) { if (arcadeHash(wx * 3 + wy) > 0.45) ctx.fillRect(wx, wy, 4, 5); }
        }
      } else {
        ctx.fillRect(x + spacing * 0.5, baseY - 70, 4, 70);
        ctx.fillRect(x + spacing * 0.5 - 10, baseY - 70, 22, 4);
        ctx.fillStyle = 'rgba(255,210,63,0.35)';
        ctx.beginPath(); ctx.arc(x + spacing * 0.5 + 10, baseY - 64, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (skin.theme === 'mine') {
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(x + spacing * 0.3, baseY - 30 - r * 60);
      ctx.lineTo(x + spacing * 0.55, baseY - 14 - r * 30);
      ctx.lineTo(x + spacing * 0.8, baseY - 40 - r * 50);
      ctx.lineTo(x + spacing * 1.1, baseY);
      ctx.closePath(); ctx.fill();
      if (depth === 'far') { // stalactites from the roof
        ctx.beginPath();
        ctx.moveTo(x, 0); ctx.lineTo(x + spacing * 0.2, 18 + r * 40); ctx.lineTo(x + spacing * 0.4, 0);
        ctx.closePath(); ctx.fill();
      } else if (r > 0.6) {
        ctx.fillStyle = 'rgba(127,224,255,0.35)';
        ctx.beginPath(); ctx.moveTo(x + 40, baseY - 6); ctx.lineTo(x + 46, baseY - 20); ctx.lineTo(x + 52, baseY - 6); ctx.closePath(); ctx.fill();
      }
    } else {
      if (depth === 'far') {
        ctx.beginPath();
        ctx.ellipse(x + spacing / 2, baseY + 6, spacing * 0.8, 34 + r * 46, 0, Math.PI, 0);
        ctx.fill();
      } else {
        var tx = x + spacing * 0.5, th = 30 + r * 34;
        ctx.fillRect(tx - 3, baseY - th, 6, th);
        ctx.beginPath(); ctx.arc(tx, baseY - th, 14 + r * 8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(tx - 11, baseY - th + 8, 10 + r * 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(tx + 11, baseY - th + 7, 10 + r * 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}
/* vertical climber: theme shapes drifting down the side walls */
function arcadeLayerV(ctx, W, H, skin, scroll) {
  var spacing = 120, first = Math.floor(-scroll / spacing), off = -scroll - first * spacing;
  for (var i = -1; i <= Math.ceil(H / spacing) + 1; i++) {
    var r = arcadeHash(first + i), y = i * spacing - off, side = (first + i) % 2 ? 0 : W;
    var dir = side ? -1 : 1;
    ctx.fillStyle = skin.far;
    if (skin.theme === 'highway') {
      ctx.fillRect(side ? W - 18 : 0, y, 18, spacing * 0.7);
      ctx.fillStyle = 'rgba(255,210,63,0.25)';
      ctx.fillRect(side ? W - 12 : 6, y + 10, 6, 10);
    } else if (skin.theme === 'mine') {
      ctx.beginPath();
      ctx.moveTo(side, y); ctx.lineTo(side + dir * (18 + r * 30), y + spacing * 0.4); ctx.lineTo(side, y + spacing * 0.8);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = skin.near; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(side, y); ctx.quadraticCurveTo(side + dir * 26, y + spacing * 0.5, side, y + spacing); ctx.stroke();
      ctx.fillStyle = skin.near;
      ctx.beginPath(); ctx.ellipse(side + dir * 16, y + spacing * 0.35, 9, 5, dir * 0.6, 0, Math.PI * 2); ctx.fill();
      if (r > 0.5) { ctx.beginPath(); ctx.ellipse(side + dir * 14, y + spacing * 0.7, 8, 4.5, -dir * 0.6, 0, Math.PI * 2); ctx.fill(); }
    }
  }
}

/* ---------------- effects ---------------- */
function fxInit(G) { G.fx = { parts: [], floats: [], shake: 0, flash: 0 }; }
function fxBurst(G, x, y, colors, n, power) {
  if (!G.fx || reducedMotion()) return;
  power = power || 160;
  for (var i = 0; i < n && G.fx.parts.length < 140; i++) {
    var a = Math.random() * Math.PI * 2, v = power * (0.35 + Math.random() * 0.75);
    G.fx.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.25,
      life: 0.45 + Math.random() * 0.45, max: 0.9, r: 1.6 + Math.random() * 2.6, c: colors[i % colors.length] });
  }
}
function fxFloat(G, x, y, text, color) {
  if (!G.fx) return;
  G.fx.floats.push({ x: x, y: y, text: text, c: color || '#ffe27a', life: 0.9 });
}
function fxShake(G, amt) { if (G.fx && !reducedMotion()) G.fx.shake = Math.max(G.fx.shake, amt); }
function fxFlash(G, amt) { if (G.fx) G.fx.flash = Math.max(G.fx.flash, reducedMotion() ? amt * 0.4 : amt); }
function fxUpdate(G, dt) {
  var f = G.fx; if (!f) return;
  var i, p, keep = [];
  for (i = 0; i < f.parts.length; i++) {
    p = f.parts[i];
    p.life -= dt; if (p.life <= 0) continue;
    p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    keep.push(p);
  }
  f.parts = keep;
  keep = [];
  for (i = 0; i < f.floats.length; i++) { p = f.floats[i]; p.life -= dt; p.y -= 42 * dt; if (p.life > 0) keep.push(p); }
  f.floats = keep;
  f.shake = Math.max(0, f.shake - dt * 30);
  f.flash = Math.max(0, f.flash - dt * 2.2);
}
function fxDraw(G) {
  var f = G.fx, ctx = G.ctx; if (!f) return;
  var i, p;
  for (i = 0; i < f.parts.length; i++) {
    p = f.parts[i];
    ctx.globalAlpha = Math.min(1, p.life / 0.4);
    ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 18px Nunito,sans-serif';
  for (i = 0; i < f.floats.length; i++) {
    p = f.floats[i];
    ctx.globalAlpha = Math.min(1, p.life / 0.35);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.c; ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  if (f.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.75, f.flash).toFixed(3) + ')'; ctx.fillRect(0, 0, G.W, G.H); }
}
/* warm-up clock pill, drawn over the game */
function arcadePracticeHud(G) {
  if (!G.practice) return;
  var ctx = G.ctx, s = Math.ceil(G.practiceLeft), txt = 'Warm-up · 0:' + (s < 10 ? '0' : '') + s;
  ctx.font = '800 13px Nunito,sans-serif';
  var w = ctx.measureText(txt).width + 22;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  sproutRoundRect(ctx, G.W / 2 - w / 2, 54, w, 26, 13); ctx.fill();
  ctx.fillStyle = '#9fe0b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, G.W / 2, 67);
}

/* ---------------- sounds for the games (synthesised, sound switch respected) ---------------- */
if (typeof SFX_NOTES === 'object') {
  SFX_NOTES.jump = [[587, 0, 0.06], [784, 0.04, 0.07]];
  SFX_NOTES.flip = [[440, 0, 0.05], [660, 0.03, 0.06]];
  SFX_NOTES.score = [[880, 0, 0.06], [1175, 0.05, 0.09]];
  SFX_NOTES.hit = [[330, 0, 0.12], [220, 0.09, 0.16], [165, 0.2, 0.22]];
}

/* ---------------- run lifecycle ---------------- */
function arcadeCurrent() {
  return (typeof sproutG !== 'undefined' && sproutG) || flipG || fireflyG || vineG || null;
}
function arcadeStarter(id) {
  return { sprout: startSproutRun, flip: startFlipRun, firefly: startFireflyRun, vine: startVineRun }[id];
}
/* the shared start: effects, first frame, pause button, how-to, countdown, loop.
   o: {gameId, live(), step(G,dt), draw(G), finish()} */
function arcadeBoot(G, o) {
  G.gameId = o.gameId;
  G.overId = o.gameId + '-over';
  G.wrapId = o.gameId + '-wrap';
  G.finish = o.finish;
  G.practiceLeft = ARCADE_PRACTICE_SECS;
  G.countdown = true;
  G.paused = false;
  G.dying = 0;
  fxInit(G);
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { /* focus optional */ }
  function paint() {
    var ctx = G.ctx, s = G.fx.shake;
    ctx.save();
    if (s > 0.3) ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
    o.draw(G);
    ctx.restore();
    fxDraw(G);
    arcadePracticeHud(G);
  }
  function frame() {
    G.raf = 0;
    if (!o.live() || G.paused || (G.over && !G.dying)) return;
    var t = nowMs(), dt = (t - G.last) / 1000;
    G.last = t;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    if (G.dying > 0) {
      G.dying -= dt;
      fxUpdate(G, dt); paint();
      if (G.dying <= 0) { G.dying = 0; G.finish(); return; }
    } else {
      o.step(G, dt);
      if (!o.live() || G.over) return;
      if (G.practice && !G.dying) {
        G.practiceLeft -= dt;
        if (G.practiceLeft <= 0) { G.practiceLeft = 0; paint(); G.finish(); return; }
      }
      fxUpdate(G, dt); paint();
    }
    G.raf = requestAnimationFrame(frame);
  }
  G.frame = frame;
  G.paint = paint;
  paint(); // a still first frame behind the how-to card and countdown
  arcadePauseButton(G);
  arcadeIntro(G, function () {
    if (!o.live() || G.over) return;
    G.countdown = false;
    if (!G.practice) arcadeRunBegin(G.gameId); // the clock starts at Go
    G.last = nowMs();
    frame();
  });
}
/* hazard hit: a short burst, shake and flash, then the results */
function arcadeDie(G, x, y, colors) {
  if (G.dying || G.over) return;
  G.dying = 0.5;
  fxBurst(G, x, y, colors || ['#ffffff', '#ffd94d', '#ff8a65'], 22, 240);
  fxShake(G, 9);
  fxFlash(G, 0.55);
  try { sfx('hit'); haptic([40, 30, 70]); } catch (e) { /* feedback optional */ }
}
/* every game's results: warm-ups get their own card; real runs keep bests and unlocks */
function arcadeFinish(G, unit, lists, cele) {
  if (G.over) return;
  G.over = true;
  G.dying = 0;
  if (G.raf) { try { cancelAnimationFrame(G.raf); } catch (e) {} G.raf = 0; }
  if (sproutG === G) sproutG = null;
  if (flipG === G) flipG = null;
  if (fireflyG === G) fireflyG = null;
  if (vineG === G) vineG = null;
  var gameId = G.gameId, startFn = arcadeStarter(gameId);
  var over = el(G.overId);
  if (!over) return;
  if (G.practice) {
    var canPlay = arcadeCanPlay();
    over.innerHTML = '<div class="sprout-result"><div style="font-size:2.4rem">🎯</div><h2>Warm-up done!</h2>' +
      '<div class="sprout-score">' + fmtNum(G.score) + ' <small style="font-size:1rem;color:var(--sage)">' + esc(unit) + '</small></div>' +
      '<p class="muted">Warm-ups are free and don\'t count toward your best.</p>' +
      '<div class="btn-row" style="justify-content:center">' +
      '<button class="btn-gold" data-real' + (canPlay ? '' : ' disabled') + '>' + (canPlay ? 'Play for real · ' + GAME_COST + ' 🪙' : 'Earn coins &amp; time to play') + '</button>' +
      '<button class="btn-ghost" data-warm>Warm up again</button></div>' +
      '<button class="btn-ghost btn-breath" data-done>Arcade menu</button></div>';
    over.hidden = false;
    var re = over.querySelector('[data-real]');
    if (re && !re.disabled) re.addEventListener('click', function () { startFn(false); });
    over.querySelector('[data-warm]').addEventListener('click', function () { startFn(true); });
    over.querySelector('[data-done]').addEventListener('click', function () { arcadeScreen = 'menu'; renderGame(); });
    return;
  }
  var oldBest = arcadeHigh(gameId);
  var isBest = setArcadeHigh(gameId, G.score);
  var extra = arcadeUnlockLines(lists, oldBest, arcadeHigh(gameId));
  over.innerHTML = arcadeOverHtml(gameId, G.score, unit, isBest, extra);
  over.hidden = false;
  wireArcadeOver(over, function () { startFn(false); });
  if (isBest && cele) { try { celebrate(cele); } catch (e) {} }
  arcadeRunEnd();
  arcadeBreath(isBest);
}

/* ---------------- pause ---------------- */
function arcadePauseButton(G) {
  var wrap = el(G.wrapId);
  if (!wrap) return;
  var b = wrap.querySelector('.arcade-pause');
  if (!b) {
    b = document.createElement('button');
    b.className = 'arcade-pause';
    b.setAttribute('aria-label', 'Pause');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1.5" fill="currentColor"/></svg>';
    wrap.appendChild(b);
  }
  b.onclick = function () { var cur = arcadeCurrent(); if (cur) { if (cur.paused) arcadeResume(cur); else arcadePause(cur); } };
}
function arcadePause(G) {
  if (!G || G.over || G.paused || G.countdown || G.dying) return;
  G.paused = true;
  if (G.raf) { try { cancelAnimationFrame(G.raf); } catch (e) {} G.raf = 0; }
  if (arcadeRun && arcadeRun.timerId) { try { clearInterval(arcadeRun.timerId); } catch (e) {} arcadeRun.timerId = 0; }
  try { saveState(); } catch (e) {}
  var over = el(G.overId);
  if (!over) return;
  over.innerHTML = '<div class="sprout-result"><div style="font-size:2.4rem">⏸</div><h2>Paused</h2>' +
    '<p class="muted">' + (G.practice ? 'Your warm-up is waiting.' : 'Your arcade clock is paused too.') + '</p>' +
    '<div class="btn-row" style="justify-content:center"><button class="btn-gold" data-resume>Resume</button>' +
    '<button class="btn-ghost" data-quit>End run</button></div></div>';
  over.hidden = false;
  over.querySelector('[data-resume]').addEventListener('click', function () { arcadeResume(G); });
  over.querySelector('[data-quit]').addEventListener('click', function () { G.paused = false; G.finish(); });
  try { over.querySelector('[data-resume]').focus(); } catch (e) {}
}
function arcadeResume(G) {
  if (!G || !G.paused) return;
  G.paused = false;
  var over = el(G.overId);
  if (over) { over.hidden = true; over.innerHTML = ''; }
  if (arcadeRun && !arcadeRun.timerId && !document.hidden) arcadeRun.timerId = setInterval(function () { arcadeTimeTick(); }, 1000);
  try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
  G.last = nowMs();
  G.raf = requestAnimationFrame(G.frame);
}

/* ---------------- how-to card (first run of each game, and every warm-up) ---------------- */
var ARCADE_HOWTO = {
  sprout: { gesture: 'drag', line: 'Press and slide left or right to steer. Quick-tap for a bonus jump.', keys: '← → steer · Space jumps' },
  flip: { gesture: 'tap', line: 'Tap anywhere to flip gravity. Flip to the other side before a gap!', keys: 'Space or ↑ flips' },
  firefly: { gesture: 'tap', line: 'Tap to flap your wings. Fly through the gaps in the arches.', keys: 'Space or ↑ flaps' },
  vine: { gesture: 'swipe', line: 'Swipe to turn, or tap the side you want to turn to. Drink the water drops!', keys: 'Arrow keys steer' }
};
function arcadeGestureSvg(kind) {
  var hand = '<g class="howto-hand"><path d="M44 30 v-14 a5 5 0 0 1 10 0 v18 l4 -2 a5 5 0 0 1 6 1 l2 3 v14 c0 8 -6 14 -14 14 h-6 c-6 0 -10 -3 -13 -8 l-8 -13 a4.5 4.5 0 0 1 7 -5 l6 6 z" fill="#fffdf3" stroke="#1e3a26" stroke-width="3" stroke-linejoin="round"/></g>';
  var marks = kind === 'tap' ? '<circle class="howto-ring" cx="49" cy="16" r="10" fill="none" stroke="#ffd94d" stroke-width="3"/>'
    : kind === 'drag' ? '<path d="M14 12 h-8 l5 -5 M6 12 l5 5 M86 12 h8 l-5 -5 M94 12 l-5 5" stroke="#ffd94d" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : '<path d="M20 12 h60 l-6 -6 M80 12 l-6 6" stroke="#ffd94d" stroke-width="3" fill="none" stroke-linecap="round"/>';
  return '<svg class="howto-svg howto-' + kind + '" viewBox="0 0 100 74" width="120" height="89" aria-hidden="true">' + marks + hand + '</svg>';
}
function arcadeIntro(G, begin) {
  var id = G.gameId, h = ARCADE_HOWTO[id];
  if (!S.flow.howto || typeof S.flow.howto !== 'object') S.flow.howto = {};
  if (!h || (S.flow.howto[id] && !G.practice)) { arcadeCountdown(G.overId, begin); return; }
  var over = el(G.overId);
  if (!over) { begin(); return; }
  over.innerHTML = '<div class="sprout-result howto">' + arcadeGestureSvg(h.gesture) +
    '<h2>' + (G.practice ? 'Free warm-up · ' + ARCADE_PRACTICE_SECS + ' s' : 'How to play') + '</h2>' +
    '<p>' + esc(h.line) + '</p><p class="muted howto-keys">Keyboard: ' + esc(h.keys) + ' · P pauses</p>' +
    '<button class="btn-gold" data-go-run>' + (G.practice ? 'Start warm-up' : 'Let\'s go!') + '</button></div>';
  over.hidden = false;
  var go = over.querySelector('[data-go-run]');
  go.addEventListener('click', function () {
    S.flow.howto[id] = true;
    saveState();
    arcadeCountdown(G.overId, begin);
  });
  try { go.focus(); } catch (e) {}
}

/* ---------------- keyboard ---------------- */
function arcadeKey(e, down) {
  var tag = (e.target && e.target.tagName) || '';
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(tag)) return;
  if (typeof currentScreen === 'undefined') return;
  /* Practice: Space or Enter counts (unless a button has focus, which handles it itself) */
  if (currentScreen === 'practice') {
    if (down && (e.key === ' ' || e.key === 'Enter') && tag !== 'BUTTON' && !document.querySelector('.gate-backdrop')) {
      var b = el('tap-btn') || el('gtap-btn');
      if (b) { e.preventDefault(); if (!e.repeat) b.click(); }
    }
    return;
  }
  if (currentScreen !== 'game') return;
  var G = arcadeCurrent();
  if (!G || G.over) return;
  var gameKey = /^(Arrow(Up|Down|Left|Right)| |w|a|s|d|W|A|S|D)$/.test(e.key);
  if (down && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
    if (G.paused) arcadeResume(G); else arcadePause(G);
    e.preventDefault();
    return;
  }
  if (G.paused || G.countdown || G.dying) return;
  if (gameKey && G.onKey) { e.preventDefault(); G.onKey(e.key, down, e.repeat); }
}
document.addEventListener('keydown', function (e) { arcadeKey(e, true); });
document.addEventListener('keyup', function (e) { arcadeKey(e, false); });

/* ---------------- sprites ---------------- */
/* the player's own companion, rendered once per form as an image for canvas */
var arcadeBuddyCache = {};
function arcadeBuddyImage() {
  if (typeof buddySvg !== 'function' || typeof buddy !== 'function') return null;
  var lv = buddy().level, st = buddyStage(lv), sub = buddySubStage(lv), key = st + ':' + sub;
  if (arcadeBuddyCache[key]) return arcadeBuddyCache[key];
  var img = new Image();
  try {
    img.src = 'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(buddySvg({ stage: st, sub: sub, mood: 'excited', ground: false, size: 200 }));
  } catch (e) { return null; }
  arcadeBuddyCache[key] = img;
  return img;
}
function drawFirefly(ctx, x, y, r, glow, t, flap, tilt) {
  var gr = ctx.createRadialGradient(x, y + 3, 2, x, y + 3, r * 3.2);
  gr.addColorStop(0, glow); gr.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.globalAlpha = 0.75 + Math.sin(t * 6) * 0.15;
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(x, y + 3, r * 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  var beat = Math.sin(t * (flap > 0 ? 46 : 18)) * (flap > 0 ? 0.7 : 0.35);
  ctx.fillStyle = 'rgba(220,240,255,0.55)';
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1;
  ctx.save(); ctx.translate(-2, -r * 0.5); ctx.rotate(-0.9 + beat);
  ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r * 0.45, r * 0.95, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(3, -r * 0.5); ctx.rotate(0.5 - beat);
  ctx.beginPath(); ctx.ellipse(0, -r * 0.7, r * 0.4, r * 0.85, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = glow; // glowing tail
  ctx.beginPath(); ctx.ellipse(-r * 0.75, r * 0.15, r * 0.75, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3b2f1e'; // body
  ctx.beginPath(); ctx.ellipse(r * 0.15, 0, r * 0.65, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3a24'; // head
  ctx.beginPath(); ctx.arc(r * 0.85, -r * 0.1, r * 0.48, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3b2f1e'; ctx.lineWidth = 1.5; // antennae
  ctx.beginPath(); ctx.moveTo(r * 1.05, -r * 0.45); ctx.quadraticCurveTo(r * 1.3, -r * 1.1, r * 1.6, -r * 1.05);
  ctx.moveTo(r * 0.9, -r * 0.5); ctx.quadraticCurveTo(r * 1.0, -r * 1.2, r * 1.3, -r * 1.3); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(r * 1.0, -r * 0.18, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(r * 1.06, -r * 0.18, r * 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
/* an arch half: from y0 to y1, with the theme's cap at the gap edge (capY) */
function drawArchPillar(ctx, skin, x, w, y0, y1, capY, capDown) {
  if (y1 - y0 < 1) return;
  ctx.fillStyle = skin.pillar;
  sproutRoundRect(ctx, x, y0, w, y1 - y0, 10); ctx.fill();
  var i;
  if (skin.theme === 'highway') {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x + w * 0.62, y0, w * 0.16, y1 - y0);
    var cy = capDown ? capY : capY - 18;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 4, cy, w + 8, 18); ctx.clip();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 4, cy, w + 8, 18);
    ctx.fillStyle = '#1a1f2b';
    for (i = -2; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x + i * 16, cy + 18); ctx.lineTo(x + i * 16 + 8, cy + 18); ctx.lineTo(x + i * 16 + 26, cy); ctx.lineTo(x + i * 16 + 18, cy); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  } else if (skin.theme === 'mine') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (i = y0 + 14; i < y1 - 10; i += 26) { ctx.beginPath(); ctx.arc(x + 14 + (i % 3) * 8, i, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#7fe0ff'; ctx.strokeStyle = '#2a6c86'; ctx.lineWidth = 2;
    var cy2 = capDown ? capY + 2 : capY - 2, d = capDown ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(x + w * 0.3, cy2); ctx.lineTo(x + w * 0.38, cy2 + d * 16); ctx.lineTo(x + w * 0.46, cy2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w * 0.56, cy2); ctx.lineTo(x + w * 0.66, cy2 + d * 11); ctx.lineTo(x + w * 0.74, cy2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = skin.pillarEdge;
    ctx.fillRect(x + 6, y0, 4, y1 - y0);
    ctx.fillStyle = '#3f8a5f';
    for (i = y0 + 18; i < y1 - 8; i += 30) {
      ctx.beginPath(); ctx.ellipse(x + w - 4, i, 9, 5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 4, i + 15, 9, 5, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    var fy = capDown ? capY + 6 : capY - 6; // a flower at the lip
    ctx.fillStyle = '#f7b6d2';
    for (i = 0; i < 5; i++) { var a = i * 1.2566; ctx.beginPath(); ctx.arc(x + w / 2 + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x + w / 2, fy, 3.5, 0, Math.PI * 2); ctx.fill();
  }
}
function drawWaterDrop(ctx, x, y, s, t) {
  y += Math.sin(t * 4) * s * 0.08;
  ctx.fillStyle = 'rgba(127,200,255,0.25)';
  ctx.beginPath(); ctx.arc(x, y + s * 0.1, s * 0.62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5ab8f0'; ctx.strokeStyle = '#1e5f8a'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.5);
  ctx.bezierCurveTo(x + s * 0.12, y - s * 0.28, x + s * 0.38, y - s * 0.05, x + s * 0.38, y + s * 0.16);
  ctx.arc(x, y + s * 0.16, s * 0.38, 0, Math.PI);
  ctx.bezierCurveTo(x - s * 0.38, y - s * 0.05, x - s * 0.12, y - s * 0.28, x, y - s * 0.5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.ellipse(x - s * 0.13, y + s * 0.08, s * 0.07, s * 0.13, 0.4, 0, Math.PI * 2); ctx.fill();
}
function shadeColor(hex, amt) {
  var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex;
  var n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  function f(c) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt))); }
  return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
}
/* the vine: a thick stem through the cells, leaves along it, a budding head */
function drawVine(ctx, G, t) {
  var cell = G.cell, sn = G.snake, i, a, b;
  var col = G.color, dark = shadeColor(col, -0.35);
  function cx(p) { return (p.x + 0.5) * cell; }
  function cy(p) { return (p.y + 0.5) * cell; }
  function adjacent(p, q) { return Math.abs(p.x - q.x) + Math.abs(p.y - q.y) === 1; }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  [[dark, cell * 0.62], [col, cell * 0.46]].forEach(function (pass) {
    ctx.strokeStyle = pass[0]; ctx.lineWidth = pass[1];
    ctx.beginPath();
    ctx.moveTo(cx(sn[0]), cy(sn[0]));
    for (i = 1; i < sn.length; i++) {
      if (adjacent(sn[i], sn[i - 1])) ctx.lineTo(cx(sn[i]), cy(sn[i]));
      else ctx.moveTo(cx(sn[i]), cy(sn[i])); // wrapped through a wall
    }
    ctx.stroke();
  });
  for (i = 2; i < sn.length; i += 2) { // leaves
    a = sn[i]; b = sn[i - 1];
    if (!adjacent(a, b)) continue;
    var dx = b.x - a.x, dy = b.y - a.y, side = (i / 2) % 2 ? 1 : -1;
    var ang = Math.atan2(dy, dx) + side * 1.1;
    ctx.fillStyle = shadeColor(col, 0.18);
    ctx.save(); ctx.translate(cx(a) + Math.cos(ang) * cell * 0.36, cy(a) + Math.sin(ang) * cell * 0.36); ctx.rotate(ang);
    ctx.beginPath(); ctx.ellipse(0, 0, cell * 0.3, cell * 0.15, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  var h = sn[0], hx = cx(h), hy = cy(h), d = G.dir;
  ctx.fillStyle = '#f7b6d2'; // petals behind the head
  for (i = 0; i < 5; i++) {
    var pa = i * 1.2566 + t * 0.6;
    ctx.beginPath(); ctx.arc(hx + Math.cos(pa) * cell * 0.36, hy + Math.sin(pa) * cell * 0.36, cell * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = col; ctx.strokeStyle = dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, cell * 0.38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  var ex = d.x * cell * 0.1, ey = d.y * cell * 0.1, px = -d.y * cell * 0.15, py = d.x * cell * 0.15;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(hx + ex + px, hy + ey + py, cell * 0.11, 0, Math.PI * 2); ctx.arc(hx + ex - px, hy + ey - py, cell * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b100e';
  ctx.beginPath(); ctx.arc(hx + ex * 1.5 + px, hy + ey * 1.5 + py, cell * 0.06, 0, Math.PI * 2); ctx.arc(hx + ex * 1.5 - px, hy + ey * 1.5 - py, cell * 0.06, 0, Math.PI * 2); ctx.fill();
}
/* the score/best pill shared by every game */
function arcadeHud(G, label, best) {
  var ctx = G.ctx;
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  sproutRoundRect(ctx, 10, 10, G.W - 64, 34, 12); ctx.fill();
  ctx.fillStyle = '#f4efe3'; ctx.font = '800 16px Nunito,sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 22, 28);
  ctx.textAlign = 'right'; ctx.fillStyle = '#c9d8c4'; ctx.font = '700 14px Nunito,sans-serif';
  ctx.fillText(G.practice ? 'Warm-up' : 'Best ' + best, G.W - 66, 28);
}
