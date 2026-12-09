/* Adhkar Arcade — new-player flow, the "how earning works" sheet, and the
   post-game breath. Loaded before app.js; everything here runs only when
   called, so it may use app.js functions (S, PC, buddy, celebrate, …). */
'use strict';

/* ---------------- shared overlay + mini dhikr counter ---------------- */
function obOverlay(id, label) {
  obClose(id);
  var ov = document.createElement('div');
  ov.id = id;
  ov.className = 'gate-backdrop';
  ov.innerHTML = '<div class="gate-modal ob-modal" role="dialog" aria-modal="true" aria-label="' + esc(label) + '"></div>';
  document.body.appendChild(ov);
  return ov;
}
function obClose(id) {
  var ov = el(id);
  if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
}

/* A small tap counter for one dhikr, used by the welcome and the post-game
   breath. Taps count as real dhikr: 1-second pacing, the companion's daily
   count, arcade time and snacks every 10, and the phrase's lifetime total
   when the target is reached. opts: {box, dhikr, target, onDone(award)} */
function obMiniCounter(opts) {
  var dh = opts.dhikr || {};
  var target = opts.target || 10;
  tapReset('mini');
  var award = null;
  opts.box.innerHTML =
    arabicBlock(dh.arabic || '', 'arabic-mid') +
    '<p class="muted" style="margin:4px 0 0"><b>' + esc(dh.transliteration || '') + '</b>' +
    (dh.translation ? ' — ' + esc(dh.translation) : '') + '</p>' +
    '<div class="gate-count" aria-live="polite"><b class="ob-num">0</b><span> / ' + target + '</span></div>' +
    '<div class="pbar ob-bar"><i style="width:0%"></i></div>' +
    '<button class="btn-gold btn-block ob-tap">Tap · one recitation</button>' +
    '<p class="muted ob-hint" style="min-height:1.4em;margin:8px 0 0">One calm tap each second</p>';
  var num = opts.box.querySelector('.ob-num');
  var bar = opts.box.querySelector('.ob-bar i');
  var btn = opts.box.querySelector('.ob-tap');
  var finished = false;
  btn.addEventListener('click', function () {
    if (finished) return;
    if (!tapPaced('mini')) return;
    PC.miniCount++;
    buddyCountDhikr(1);
    var a = awardMilestoneBundle('mini', true);
    if (a) award = a;
    num.textContent = PC.miniCount;
    bar.style.width = Math.min(100, (PC.miniCount / target) * 100) + '%';
    try {
      var ua = navigator.userActivation;
      if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(10);
    } catch (e) { /* haptics optional */ }
    if (PC.miniCount >= target) {
      finished = true;
      btn.disabled = true;
      if (dh.id) addDhikrCount(dh, target);
      saveState();
      setTimeout(function () { opts.onDone(award); }, 350);
    }
  });
  setTimeout(function () { try { btn.focus(); } catch (e) { /* focus optional */ } }, 60);
}
function obAwardLine(award) {
  if (!award) return '';
  return '+1:00 arcade time ⏱' + (award.timeNote || '') + ' · +10 snacks 🍯';
}

/* ---------------- first-run welcome ----------------
   1) meet and name the companion, 2) say SubhanAllah 10 times,
   3) the payoff: first sprout, arcade time, snacks and starter coins. */
var STARTER_COINS = 10;
function welcomeMaybe() {
  if (S.flow.welcomed) return;
  welcomeFlow();
}
function welcomeFlow() {
  var ov = obOverlay('welcome', 'Welcome');
  var box = ov.querySelector('.ob-modal');
  function skip() {
    S.flow.welcomed = true;
    saveState();
    obClose('welcome');
    showScreen('home');
  }
  function dots(n) {
    var h = '<div class="ob-dots" aria-hidden="true">';
    for (var i = 1; i <= 3; i++) h += '<i' + (i === n ? ' class="on"' : '') + '></i>';
    return h + '</div>';
  }
  function step1() {
    var b = buddy();
    box.innerHTML = dots(1) +
      '<span class="kicker k-sage">Assalamu alaikum!</span>' +
      '<h2 style="margin:6px 0 4px">Meet your companion</h2>' +
      '<div class="ob-buddy">' + buddyCharHtml(120) + '</div>' +
      '<p class="muted" style="margin:0 0 6px">It grows with every dhikr you say. What will you call it?</p>' +
      '<input id="ob-name" class="rename-input" maxlength="24" value="' + esc(b.name) + '" aria-label="Companion name" />' +
      '<button class="btn-gold btn-block" id="ob-next" style="margin-top:14px">Next</button>' +
      '<button class="btn-ghost btn-block ob-skip" id="ob-skip">Skip the intro</button>';
    function next() {
      var v = el('ob-name').value.trim().slice(0, 24);
      if (v) { buddy().name = v; saveState(); }
      step2();
    }
    el('ob-next').addEventListener('click', next);
    el('ob-name').addEventListener('keydown', function (e) { if (e.key === 'Enter') next(); });
    el('ob-skip').addEventListener('click', skip);
  }
  function step2() {
    var dh = dhikrById('subhanallah') || getDhikr()[0] || {};
    box.innerHTML = dots(2) +
      '<span class="kicker k-gold">Your first dhikr</span>' +
      '<h2 style="margin:6px 0 4px">Say it 10 times</h2>' +
      '<p class="muted" style="margin:0 0 6px">Tap once each time you say it. ' + esc(buddy().name) + ' is listening.</p>' +
      '<div id="ob-counter"></div>' +
      '<button class="btn-ghost btn-block ob-skip" id="ob-skip">Skip the intro</button>';
    el('ob-skip').addEventListener('click', skip);
    obMiniCounter({ box: el('ob-counter'), dhikr: dh, target: 10, onDone: step3 });
  }
  function step3(award) {
    if (!S.flow.starterGiven) {
      S.flow.starterGiven = true;
      S.credits = (Number(S.credits) || 0) + STARTER_COINS;
    }
    S.flow.welcomed = true;
    saveState();
    box.innerHTML = dots(3) +
      '<div class="ob-buddy">' + buddyCharHtml(120) + '</div>' +
      '<span class="kicker k-gold">MashaAllah!</span>' +
      '<h2 style="margin:6px 0 4px">Your first sprout 🌱</h2>' +
      '<p class="muted" style="margin:0 0 10px">Your first 10 dhikr made something grow.</p>' +
      '<ul class="ob-gifts">' +
      '<li><b>⏱ +1:00</b><span>arcade time</span></li>' +
      '<li><b>🍯 +10</b><span>snacks</span></li>' +
      '<li><b>🪙 +' + STARTER_COINS + '</b><span>starter coins — two games</span></li></ul>' +
      '<p class="muted" style="margin:10px 0">Every 33 dhikr grows ' + esc(buddy().name) + ' a level and earns a coin.</p>' +
      '<button class="btn-gold btn-block" id="ob-practice">Keep counting 🤲</button>' +
      '<div class="btn-row" style="justify-content:center;margin-top:8px">' +
      '<button class="btn-ghost" id="ob-arcade">Try the arcade</button>' +
      '<button class="btn-ghost" id="ob-earn">How earning works</button></div>';
    el('ob-practice').addEventListener('click', function () { obClose('welcome'); showScreen('practice'); });
    el('ob-arcade').addEventListener('click', function () { obClose('welcome'); arcadeScreen = 'menu'; showScreen('game'); });
    el('ob-earn').addEventListener('click', function () { obClose('welcome'); showScreen('home'); earnSheet(); });
    try {
      var c = box.querySelector('.buddy-char');
      if (c) { buddyPlayAnim(c, 'buddy-acelebrate'); buddyFx(c, ['🌱', '✨', '💛'], 10, 'burst'); }
    } catch (e) { /* buddy fx optional */ }
  }
  step1();
}

/* ---------------- how earning works ----------------
   One sheet, four meters. Opened from any coin or time badge, and shown
   once the first time a player opens the arcade. */
function earnSheet() {
  S.flow.earnSeen = true;
  saveState();
  var ov = obOverlay('earn-sheet', 'How earning works');
  var box = ov.querySelector('.ob-modal');
  var b = buddy();
  var dayCoins = Number(S.flow.dhikrCoins[todayKey()]) || 0;
  var timePct = Math.min(100, ((Number(S.arcadeTime) || 0) / 1800) * 100);
  function row(icon, title, value, how, pct) {
    return '<div class="earn-row"><div class="earn-top"><b>' + icon + ' ' + title + '</b><span>' + value + '</span></div>' +
      (pct === null ? '' : '<div class="pbar"><i style="width:' + pct.toFixed(1) + '%"></i></div>') +
      '<p class="muted">' + how + '</p></div>';
  }
  box.innerHTML = '<span class="kicker k-gold">How earning works</span>' +
    '<h2 style="margin:6px 0 12px">Your dhikr fills four things</h2>' +
    row('🪙', 'Coins', fmtNum(S.credits), 'Tick items on your morning &amp; evening adhkar, and get <b>1 coin every 33 dhikr</b> (up to ' + DHIKR_COIN_CAP + ' a day · ' + dayCoins + ' today).', Math.min(100, dayCoins / DHIKR_COIN_CAP * 100)) +
    row('⏱', 'Arcade time', arcadeTimeStr(S.arcadeTime) + ' / 30:00', '<b>+1:00 every 10 dhikr.</b> The bank holds 30 minutes and never expires. It only runs while you play.', timePct) +
    row('🍯', 'Snacks', fmtNum(b.snacks), '<b>+10 every 10 dhikr.</b> Feed them to ' + esc(b.name) + ' on the companion screen.', null) +
    row('🌱', 'Companion levels', 'Level ' + fmtNum(b.level), '<b>+1 level every 33 dhikr</b> — 2 on a Radiant Day (your first 33 dhikr of a day).', null) +
    '<p class="muted" style="margin:6px 0 12px">Each arcade game costs <b>' + GAME_COST + ' 🪙</b> and uses arcade time while you play.</p>' +
    '<button class="btn-gold btn-block" id="earn-close">Got it</button>';
  el('earn-close').addEventListener('click', function () { obClose('earn-sheet'); });
  ov.addEventListener('click', function (e) { if (e.target === ov) obClose('earn-sheet'); });
}
/* any element with [data-earn] opens the sheet */
document.addEventListener('click', function (e) {
  var t = e.target && e.target.closest ? e.target.closest('[data-earn]') : null;
  if (t) { e.preventDefault(); earnSheet(); }
});

/* ---------------- post-game breath ----------------
   Replaces the old mandatory loss gate. 10 taps of La ilaha illa Allah,
   framed as a reset moment and credited as real dhikr. It opens by itself
   once (the first game ever ended without a new best) and can always be
   skipped; after that it is an optional button on the game-over panel. */
function arcadeBreath(isBest) {
  if (isBest || S.flow.gateSeen) return;
  S.flow.gateSeen = true;
  saveState();
  arcadeBreathOpen(true);
}
function arcadeBreathOpen(first) {
  var ov = obOverlay('dhikr-gate', 'Take a breath');
  var box = ov.querySelector('.ob-modal');
  var dh = findTahlil() || { arabic: 'لَا إِلَهَ إِلَّا اللَّهُ', transliteration: 'La ilaha illa Allah', translation: 'There is no deity but Allah' };
  box.innerHTML = '<div style="font-size:2.2rem" aria-hidden="true">🤲</div>' +
    '<h2 style="margin:4px 0">Take a breath</h2>' +
    '<p class="muted" style="margin:0 0 6px">' + (first
      ? 'Between games, you can reset with 10 dhikr. They count like any other — toward arcade time, snacks and ' + esc(buddy().name) + '.'
      : '10 dhikr to reset — they count toward arcade time, snacks and ' + esc(buddy().name) + '.') + '</p>' +
    '<div id="breath-counter"></div>' +
    '<button class="btn-ghost btn-block" id="breath-skip">' + (first ? 'Not now' : 'Back to the game') + '</button>';
  el('breath-skip').addEventListener('click', function () { obClose('dhikr-gate'); });
  obMiniCounter({
    box: el('breath-counter'), dhikr: dh, target: 10,
    onDone: function (award) {
      box.innerHTML = '<div style="font-size:2.2rem" aria-hidden="true">🌿</div>' +
        '<h2 style="margin:4px 0">Alhamdulillah</h2>' +
        '<p class="muted">' + (obAwardLine(award) || '10 dhikr counted') + '</p>' +
        '<button class="btn-gold btn-block" id="breath-done">Back to the game</button>';
      el('breath-done').addEventListener('click', function () { obClose('dhikr-gate'); refreshArcadeOver(); });
      refreshArcadeOver();
    }
  });
}
/* after a breath earns arcade time, a disabled "Play again" may now be playable */
function refreshArcadeOver() {
  var again = document.querySelector('.sprout-result [data-again]');
  if (!again || !again.disabled) return;
  if ((Number(S.credits) || 0) >= GAME_COST && (Number(S.arcadeTime) || 0) > 0) {
    var gameId = again.getAttribute('data-again');
    var fn = { sprout: startSproutRun, flip: startFlipRun, firefly: startFireflyRun, vine: startVineRun }[gameId];
    again.disabled = false;
    again.textContent = 'Play again · ' + GAME_COST + ' 🪙';
    if (fn) again.addEventListener('click', fn);
  }
}
