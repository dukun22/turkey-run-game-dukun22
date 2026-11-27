// TRControls — keyboard and mouse input for Turkey Run.
// Tracks held keys and edge-triggered presses the game loop consumes once.
'use strict';

var TRControls = (function () {
  var held = {};     // code -> true while the key is down
  var pressed = {};  // code -> true once, until the game loop clears it
  var anyKey = false;

  var MOVE_LEFT = ['ArrowLeft', 'KeyA'];
  var MOVE_RIGHT = ['ArrowRight', 'KeyD'];
  var JUMP = ['Space', 'ArrowUp', 'KeyW'];
  var HIDE = ['ArrowDown', 'KeyS'];
  var PAUSE = ['KeyP'];
  var START = ['Enter', 'Space'];

  function isHeld(code) { return !!held[code]; }

  function anyOf(list) {
    for (var i = 0; i < list.length; i++) {
      if (held[list[i]]) return true;
    }
    return false;
  }

  function pressedAny(list) {
    for (var i = 0; i < list.length; i++) {
      if (pressed[list[i]]) return true;
    }
    return false;
  }

  function onKeyDown(e) {
    // Keep Space / arrows from scrolling the page while playing.
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
    if (!e.repeat) pressed[e.code] = true;
    held[e.code] = true;
    anyKey = true;
  }

  function onKeyUp(e) {
    held[e.code] = false;
  }

  function init() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', function () { held = {}; });
  }

  // Called once per frame by the game loop after it read the presses.
  function clearPressed() {
    pressed = {};
    anyKey = false;
  }

  // Attach a click handler to a DOM button by id. Missing elements are ignored
  // so the game still runs if an overlay is renamed.
  function onButton(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', function (ev) {
      ev.preventDefault();
      fn();
    });
  }

  // --- convenience readers for the game loop ---------------------------

  function moveLeft() { return anyOf(MOVE_LEFT); }
  function moveRight() { return anyOf(MOVE_RIGHT); }
  function jumpPressed() { return pressedAny(JUMP); }
  function hideHeld() { return anyOf(HIDE); }
  function pausePressed() { return pressedAny(PAUSE); }
  function startPressed() { return pressedAny(START); }
  function anyPressed() { return anyKey; }

  return {
    init: init,
    clearPressed: clearPressed,
    onButton: onButton,
    moveLeft: moveLeft,
    moveRight: moveRight,
    jumpPressed: jumpPressed,
    hideHeld: hideHeld,
    pausePressed: pausePressed,
    startPressed: startPressed,
    anyPressed: anyPressed,
    isHeld: isHeld
  };
})();

window.TRControls = TRControls;
