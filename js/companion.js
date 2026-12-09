/* Adhkar Arcade — companion life: the evolution moment, speech bubbles,
   the companion beside the Practice counter, and sound & vibration.
   Loaded before app.js; everything runs only when called. */
'use strict';

function reducedMotion() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  catch (e) { return false; }
}

/* ---------------- sound & vibration ----------------
   Vibration on by default, sound off by default (classrooms); both are
   switches on the companion screen. Sounds are synthesised, no files. */
function fbSettings() {
  if (!S.flow.fb || typeof S.flow.fb !== 'object') S.flow.fb = { sound: false, haptics: true };
  return S.flow.fb;
}
function haptic(pattern) {
  if (!fbSettings().haptics) return;
  try {
    var ua = navigator.userActivation;
    if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(pattern);
  } catch (e) { /* haptics optional */ }
}
var sfxCtx = null;
var SFX_NOTES = {
  tap: [[660, 0, 0.06]],
  ten: [[784, 0, 0.08], [988, 0.07, 0.1]],
  level: [[523, 0, 0.1], [659, 0.09, 0.1], [784, 0.18, 0.16]],
  evolve: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1047, 0.36, 0.3]],
  gift: [[880, 0, 0.08], [1175, 0.08, 0.14]]
};
function sfx(kind) {
  if (!fbSettings().sound) return;
  var notes = SFX_NOTES[kind];
  if (!notes) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    sfxCtx = sfxCtx || new AC();
    if (sfxCtx.state === 'suspended') sfxCtx.resume();
    var t0 = sfxCtx.currentTime + 0.01;
    notes.forEach(function (n) {
      var osc = sfxCtx.createOscillator(), g = sfxCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t0 + n[1]);
      g.gain.exponentialRampToValueAtTime(0.08, t0 + n[1] + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]);
      osc.connect(g); g.connect(sfxCtx.destination);
      osc.start(t0 + n[1]); osc.stop(t0 + n[1] + n[2] + 0.02);
    });
  } catch (e) { /* sound optional */ }
}
function feedbackSettingsHtml() {
  var f = fbSettings();
  function sw(key, label, sub) {
    return '<button class="fb-toggle" data-fb="' + key + '" role="switch" aria-checked="' + (f[key] ? 'true' : 'false') + '">' +
      '<span class="fb-tx"><b>' + label + '</b><i>' + sub + '</i></span><span class="fb-sw" aria-hidden="true"><i></i></span></button>';
  }
  return '<section class="card"><span class="kicker k-sage">Feedback</span>' +
    sw('haptics', 'Vibration', 'A gentle buzz on taps and level-ups') +
    sw('sound', 'Sound', 'Soft chimes for taps, levels and new forms') + '</section>';
}
function wireFeedbackSettings(scope) {
  var ts = scope.querySelectorAll('[data-fb]');
  for (var i = 0; i < ts.length; i++) {
    (function (b) {
      b.addEventListener('click', function () {
        var f = fbSettings(), k = b.getAttribute('data-fb');
        f[k] = !f[k];
        saveState();
        b.setAttribute('aria-checked', f[k] ? 'true' : 'false');
        if (f[k] && k === 'sound') sfx('level');
        if (f[k] && k === 'haptics') haptic(20);
      });
    })(ts[i]);
  }
}

/* ---------------- speech bubbles ----------------
   The companion speaks in a bubble over its own head instead of a global
   toast. Falls back to a toast when no companion is on screen. */
function buddySay(text, char) {
  char = char || buddyVisibleChar();
  if (!char) { toast(text); return; }
  var old = char.querySelector('.buddy-bubble');
  if (!char.getClientRects().length) { toast(text); return; }
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var bub = document.createElement('span');
  bub.className = 'buddy-bubble';
  bub.setAttribute('role', 'status');
  bub.textContent = text;
  char.appendChild(bub);
  /* keep long lines inside the card or scene the companion sits in */
  try {
    var box = char.closest('.buddy-env-scene, .card, .ob-modal');
    var lim = box ? box.getBoundingClientRect().right - 8 : window.innerWidth - 8;
    var over = bub.getBoundingClientRect().right - lim;
    if (over > 0) bub.style.marginLeft = (-over) + 'px';
  } catch (e) { /* layout optional */ }
  setTimeout(function () { if (bub.parentNode) bub.parentNode.removeChild(bub); }, 3000);
}
/* what the companion says when tapped: gentle, varied, mood-aware */
var BUDDY_LINES = {
  happy: ['SubhanAllah! 🌿', 'Alhamdulillah 💛', 'Shall we count together?', 'Every dhikr helps me grow!', 'Allahu akbar!', 'I like it here with you 🌱'],
  excited: ['It\'s a Radiant Day! ✨', 'Double growth today!', 'MashaAllah, look at me glow!'],
  sleepy: ['Zzz… 🌙', 'Just five more minutes…', 'A little dhikr would wake me up…'],
  sad: ['I missed you! 💛', 'A few dhikr will perk me up', 'You\'re back! Alhamdulillah']
};
function buddyTapLine() {
  var mood = buddyMood();
  var list = BUDDY_LINES[mood] || BUDDY_LINES.happy;
  var b = buddy();
  b._lineIx = ((Number(b._lineIx) || 0) + 1) % list.length;
  return list[b._lineIx];
}
/* a once-a-day greeting the first time Home shows the companion */
function buddyGreetMaybe(scope) {
  var b = buddy(), today = todayKey();
  if (b._greeted === today) return;
  var char = scope && scope.querySelector ? scope.querySelector('[data-buddy-tap]') : null;
  if (!char) return;
  b._greeted = today;
  saveState();
  var h = new Date().getHours();
  var mood = buddyMood();
  if (b._droopNote !== undefined) {
    var slipped = Number(b._droopNote) || 0;
    delete b._droopNote;
    saveState();
    setTimeout(function () {
      buddySay(slipped > 0 ? 'I drooped a little while you were away. A few dhikr will perk me up 🌱'
        : 'I drooped a little, but I kept my form! A few dhikr will perk me up 🌱', char);
    }, 600);
    return;
  }
  var line = mood === 'sad' ? 'You\'re back! I missed you 💛'
    : (h < 12 ? 'Good morning! ☀️' : h < 17 ? 'Assalamu alaikum! 🌿' : 'Good evening! 🌙');
  setTimeout(function () { buddySay(line, char); }, 600);
}

/* ---------------- level-ups and the evolution moment ---------------- */
/* called by awardLevelMilestone with the levels before and after */
function buddyCelebrateGrowth(before, after) {
  var s0 = buddyStage(before), s1 = buddyStage(after);
  if (s1 > s0) { buddyEvolve(s0, s1); return; }
  var grew = buddySubStage(after) !== buddySubStage(before);
  haptic([20, 40, 20]);
  sfx('level');
  practiceBuddyRefresh();
  var char = buddyVisibleChar();
  if (char) {
    buddyPlayAnim(char, 'buddy-alevel');
    buddyFx(char, ['✨', '🌟', '💛'], 10, 'burst');
    buddySay(grew ? 'Level ' + fmtNum(after) + ' — I grew something new! 🌱' : 'Level ' + fmtNum(after) + '! 🌱', char);
  }
}
function buddyEvolve(from, to) {
  haptic([30, 60, 30, 60, 140]);
  sfx('evolve');
  var b = buddy();
  var ov = obOverlay('evolve', 'Your companion grew into a new form');
  ov.classList.add('evolve-backdrop');
  if (reducedMotion()) ov.classList.add('evolve-reduced');
  var box = ov.querySelector('.ob-modal');
  box.classList.add('evolve-modal');
  box.innerHTML =
    '<div class="evolve-stage" aria-hidden="true">' +
    '<div class="evolve-art evolve-old">' + buddyArtHtml((from - 1) * 50 + 41, 170, { mood: 'excited' }) + '</div>' +
    '<div class="evolve-flash"></div>' +
    '<div class="evolve-art evolve-new">' + buddyArtHtml(b.level, 170, { mood: 'excited' }) + '</div></div>' +
    '<div class="evolve-text">' +
    '<span class="kicker k-gold">A new form · stage ' + to + ' of 10</span>' +
    '<h2 style="margin:6px 0 4px">' + esc(BUDDY_STAGE_NAMES[from - 1]) + ' → ' + esc(BUDDY_STAGE_NAMES[to - 1]) + '</h2>' +
    '<p class="muted" style="margin:0 0 6px">' + esc(BUDDY_STAGE_LINES[to - 1] || '') + '</p>' +
    '<p class="muted" style="margin:0 0 14px">' + esc(b.name) + ' reached level ' + fmtNum(b.level) + ' through your dhikr.</p>' +
    '<button class="btn-gold btn-block" id="evolve-ok">Alhamdulillah 🤲</button></div>';
  var stage = box.querySelector('.evolve-stage');
  if (!reducedMotion()) {
    setTimeout(function () { try { buddyFx(stage, ['✨', '🌟', '💛', '🌱'], 16, 'burst'); } catch (e) { /* fx optional */ } }, 1150);
  }
  el('evolve-ok').addEventListener('click', function () {
    obClose('evolve');
    practiceBuddyRefresh();
    if (currentScreen === 'home') renderHome();
    else if (currentScreen === 'companion') renderCompanion();
  });
  setTimeout(function () { var ok = el('evolve-ok'); if (ok) try { ok.focus(); } catch (e) { /* focus optional */ } }, 1500);
}

/* ---------------- the companion beside the Practice counter ---------------- */
function practiceBuddyHtml(which) {
  return '<div class="practice-buddy" id="practice-buddy">' +
    '<div class="practice-buddy-char" id="practice-buddy-char">' + buddyCharHtml(112) + '</div>' +
    '<div class="practice-buddy-tx"><b>' + esc(buddy().name) + '</b>' +
    '<span id="lv-progress-' + (which || 'phrase') + '">' + levelProgressText(which) + '</span>' +
    '<div class="pbar slim-bar"><i id="lv-bar-' + (which || 'phrase') + '" style="width:' + levelProgressPct(which).toFixed(1) + '%"></i></div></div></div>';
}
function levelProgressCount(which) {
  var pk = pcKeys(which || 'phrase');
  return Math.max(0, (PC[pk.count] || 0) - (PC[pk.lv] || 0) * 33);
}
function levelProgressPct(which) { return Math.min(100, levelProgressCount(which) / 33 * 100); }
function levelProgressText(which) {
  var b = buddy();
  if (b.level >= BUDDY_MAX_LEVEL) return 'Level 500 — the summit 🌟';
  return levelProgressCount(which) + ' / 33 to level ' + fmtNum(b.level + 1);
}
function practiceBuddyUpdate(which) {
  var t = el('lv-progress-' + which), bar = el('lv-bar-' + which);
  if (t) t.textContent = levelProgressText(which);
  if (bar) bar.style.width = levelProgressPct(which).toFixed(1) + '%';
}
/* redraw the little companion (its art changes every 10 levels) */
function practiceBuddyRefresh() {
  var box = el('practice-buddy-char');
  if (box) { box.innerHTML = buddyCharHtml(112); wireBuddyScene(box); }
  practiceBuddyUpdate('phrase');
  practiceBuddyUpdate('general');
}
/* every counted tap: a small buzz, a hop every 10 */
function practiceTapFeedback(which) {
  haptic(8);
  var pk = pcKeys(which);
  var n = PC[pk.count] || 0;
  sfx(n % 10 === 0 ? 'ten' : 'tap');
  practiceBuddyUpdate(which);
  if (n > 0 && n % 10 === 0 && n % 33 !== 0) {
    var c = document.querySelector('#practice-buddy [data-buddy-tap]');
    if (c) buddyPlayAnim(c, 'buddy-atap');
  }
}
