// TRHud — the DOM overlay: score, distance, lives, the escape progress bar,
// alert banners (SPOTTED / HIDDEN / CAUGHT / ESCAPED) and the title/end screens.
'use strict';

var TRHud = (function () {
  var els = {};

  function grab() {
    var ids = ['score', 'distance', 'lives', 'progressFill', 'zone',
      'alert', 'titleScreen', 'endScreen', 'endTitle', 'endText',
      'finalScore', 'finalDistance', 'pauseScreen'];
    for (var i = 0; i < ids.length; i++) {
      els[ids[i]] = document.getElementById(ids[i]);
    }
  }

  function init() {
    grab();
  }

  function hearts(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '♥' : '♡';
    return s;
  }

  // Called every frame while playing.
  function update(score, distanceM, lives, zone) {
    if (els.score) els.score.textContent = 'SCORE ' + score;
    if (els.distance) els.distance.textContent = Math.floor(distanceM) + ' m / 1500 m';
    if (els.lives) els.lives.textContent = hearts(lives);
    if (els.zone) els.zone.textContent = zone;
    if (els.progressFill) {
      var pct = Math.max(0, Math.min(100, distanceM / 1500 * 100));
      els.progressFill.style.width = pct + '%';
    }
  }

  var alertTimer = null;

  // Show a banner for a while. kind: 'warn' | 'good' | 'bad' | ''.
  function alert(text, kind, ms) {
    if (!els.alert) return;
    els.alert.textContent = text;
    els.alert.className = 'show ' + (kind || '');
    if (alertTimer) clearTimeout(alertTimer);
    if (ms) {
      alertTimer = setTimeout(function () {
        els.alert.className = '';
        els.alert.textContent = '';
      }, ms);
    }
  }

  function clearAlert() {
    if (!els.alert) return;
    els.alert.className = '';
    els.alert.textContent = '';
    if (alertTimer) { clearTimeout(alertTimer); alertTimer = null; }
  }

  function showTitle() {
    if (els.titleScreen) els.titleScreen.classList.remove('hidden');
    if (els.endScreen) els.endScreen.classList.add('hidden');
    if (els.pauseScreen) els.pauseScreen.classList.add('hidden');
  }

  function hideTitle() {
    if (els.titleScreen) els.titleScreen.classList.add('hidden');
  }

  function showEnd(escaped, score, distanceM) {
    if (els.endScreen) els.endScreen.classList.remove('hidden');
    if (els.endTitle) {
      els.endTitle.textContent = escaped ? 'ESCAPED!' : 'CAUGHT!';
      els.endTitle.className = escaped ? 'win' : 'lose';
    }
    if (els.endText) {
      els.endText.textContent = escaped
        ? 'The turkey made it to the forest. Thanksgiving is cancelled — for this bird, at least.'
        : 'The farmer caught the turkey. Better luck next run!';
    }
    if (els.finalScore) els.finalScore.textContent = 'Score: ' + score;
    if (els.finalDistance) els.finalDistance.textContent = 'Distance: ' + Math.floor(distanceM) + ' m';
  }

  function hideEnd() {
    if (els.endScreen) els.endScreen.classList.add('hidden');
  }

  function showPause(show) {
    if (els.pauseScreen) els.pauseScreen.classList.toggle('hidden', !show);
  }

  return {
    init: init,
    update: update,
    alert: alert,
    clearAlert: clearAlert,
    showTitle: showTitle,
    hideTitle: hideTitle,
    showEnd: showEnd,
    hideEnd: hideEnd,
    showPause: showPause
  };
})();

window.TRHud = TRHud;
