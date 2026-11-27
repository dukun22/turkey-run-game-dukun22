// TRGame — the loop: states (title / playing / paused / caught / escaped),
// spawning, collisions, scoring, scenes for screenshots, autopilot, and the
// debug hooks the automated play-test uses. Nothing here reads the network.
'use strict';

var TRGame = (function () {
  var W = 1280;
  var H = 720;
  var GROUND_Y = 600;
  var PX_PER_METRE = 40;
  var GOAL_M = 1500;
  var SPAWN_AHEAD = 1500; // px ahead of the right edge where new things appear

  var canvas, ctx;
  var state = 'title'; // 'title' | 'playing' | 'paused' | 'caught' | 'escaped'
  var turkey, farmer;
  var obstacles = [];
  var pickups = [];
  var score = 0;
  var distanceM = 0;
  var time = 0;
  var lastTs = 0;
  var spawnX = 0;       // world x of the next spawn, in px
  var stepTimer = 0;
  var alarmCooldown = 0;
  var autopilot = false;
  var fastMode = false; // test helper: ?fast=1 triples the speed
  var sceneMode = null; // ?scene=menu|cover|kitchen|hide|caught|escaped
  var zoneAnnounced = '';
  var muted = false;

  function $(id) { return document.getElementById(id); }

  function init() {
    canvas = $('game');
    ctx = canvas.getContext('2d');
    turkey = TRTurkey.create();
    farmer = TRFarmer.create();
    TRControls.init();
    TRHud.init();

    TRControls.onButton('playBtn', startRun);
    TRControls.onButton('restartBtn', startRun);
    TRControls.onButton('muteBtn', function () {
      muted = TRAudio.toggleMute();
      var b = $('muteBtn');
      if (b) b.textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
    });

    var params = new URLSearchParams(window.location.search || '');
    autopilot = params.get('auto') === '1';
    fastMode = params.get('fast') === '1';
    sceneMode = params.get('scene');
    if (sceneMode) applyScene(sceneMode);
    if (autopilot && !sceneMode) startRun();

    window.addEventListener('keydown', function () { TRAudio.unlock(); });
    canvas.addEventListener('mousedown', function () { TRAudio.unlock(); });

    requestAnimationFrame(loop);
  }

  function resetWorld() {
    TRTurkey.reset(turkey);
    TRFarmer.reset(farmer);
    obstacles = [];
    pickups = [];
    score = 0;
    distanceM = 0;
    time = 0;
    spawnX = W + 200;
    stepTimer = 0;
    alarmCooldown = 0;
    zoneAnnounced = '';
    TRHud.clearAlert();
    TRHud.update(0, 0, 3, 'Farmyard');
  }

  function startRun() {
    TRAudio.unlock();
    resetWorld();
    state = 'playing';
    TRHud.hideTitle();
    TRHud.hideEnd();
    TRHud.showPause(false);
    TRAudio.gobble();
  }

  // --- spawning ---------------------------------------------------------
  function spawnAhead() {
    var zone = TRFarm.zoneAt(distanceM);
    // Keep a gap that grows with speed so jumps stay fair, and so a landing
    // never drops the turkey straight onto the next obstacle.
    var gap = 520 + Math.random() * 420 + TRFarm.worldSpeed(distanceM) * 0.4;
    var x = spawnX + gap;
    spawnX = x;
    var type = TRObstacles.pickType(zone);
    obstacles.push(TRObstacles.make(type, x));
    // A snack between obstacles, more often in the open.
    if (Math.random() < 0.65) {
      var kind = Math.random() < 0.3 ? 'pumpkin' : 'corn';
      pickups.push(TRFarm.makePickup(kind, x + gap * 0.5));
    }
  }

  // --- the frame --------------------------------------------------------
  function loop(ts) {
    requestAnimationFrame(loop);
    // ?fast=1 runs simulated time 3x faster (automated runs): every system
    // reads the same scaled dt, so jump arcs and obstacle spacing stay fair.
    var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016) * (fastMode ? 3 : 1);
    lastTs = ts;
    time += dt;

    if (state === 'title') {
      TRHud.showTitle();
      if (TRControls.startPressed()) startRun();
      renderTitleBackdrop(dt);
      TRControls.clearPressed();
      return;
    }

    if (state === 'paused') {
      if (TRControls.pausePressed() || TRControls.startPressed()) {
        state = 'playing';
        TRHud.showPause(false);
      }
      TRControls.clearPressed();
      return;
    }

    if (state === 'caught' || state === 'escaped') {
      if (TRControls.startPressed()) startRun();
      TRControls.clearPressed();
      return;
    }

    // state === 'playing'
    if (TRControls.pausePressed()) {
      state = 'paused';
      TRHud.showPause(true);
      TRControls.clearPressed();
      return;
    }

    update(dt);
    render();
    TRControls.clearPressed();
  }

  // --- the playing update ----------------------------------------------
  function readInput() {
    return {
      left: TRControls.moveLeft(),
      right: TRControls.moveRight(),
      jumpPressed: TRControls.jumpPressed(),
      hideHeld: TRControls.hideHeld(),
      nearHaystack: false,
      worldSpeed: 380
    };
  }

  function update(dt) {
    var frozen = !!sceneMode; // screenshot scenes hold a fixed, lively frame
    var worldSpeed = frozen ? 0 : TRFarm.worldSpeed(distanceM);
    var zone = TRFarm.zoneAt(distanceM);

    // Zone banners, once per zone change.
    if (zone !== zoneAnnounced) {
      zoneAnnounced = zone;
      if (distanceM > 1 && !frozen) TRHud.alert('— ' + TRFarm.zoneName(zone) + ' —', '', 1800);
    }

    var tbox = TRTurkey.box(turkey);
    var stack = TRObstacles.nearHaystack(obstacles, tbox);
    var input = readInput();
    input.nearHaystack = !!stack;
    input.worldSpeed = frozen ? 380 : worldSpeed; // legs keep running in scenes
    if (sceneMode === 'hide') input.hideHeld = true;
    if (autopilot) input = autopilotInput(input, stack);

    TRTurkey.update(turkey, input, dt);
    turkey.hidden = turkey.hiding && !!stack;

    // The turkey's speed in m/s drives both the distance and the chase.
    var tSpeed = frozen ? 0 : TRFarm.turkeySpeedM(distanceM, turkey.stumble > 0, input.right);
    distanceM += tSpeed * dt;
    score += tSpeed * dt * 2; // two points per metre survived

    // Spawn and scroll the world, unless this is a frozen scene.
    // spawnX scrolls with the world: it marks where the next obstacle
    // appears, so the road never runs out. (A fixed spawnX starved the
    // world after the first few obstacles — found by the play-test.)
    if (!frozen) {
      spawnX -= worldSpeed * dt;
      while (spawnX < W + SPAWN_AHEAD) spawnAhead();
      TRObstacles.update(obstacles, worldSpeed, dt, time);
      TRFarm.updatePickups(pickups, worldSpeed, dt);
    }

    // Pickups.
    var gained = TRFarm.collectPickup(pickups, TRTurkey.box(turkey));
    if (gained > 0) {
      score += gained;
      TRAudio.pop();
    }

    // Obstacle hits and clears.
    var bump = TRObstacles.check(obstacles, TRTurkey.box(turkey), turkey.crouching, turkey.hiding, turkey.invuln > 0);
    if (bump === 'hit') {
      if (TRTurkey.hurt(turkey)) {
        TRAudio.thud();
        TRAudio.gobble();
        TRHud.alert('OUCH!', 'bad', 900);
        if (turkey.lives <= 0) { endRun(false); return; }
      }
    } else if (bump === 'cleared') {
      score += 15; // cleared an obstacle cleanly
    }

    // The chase. Frozen scenes hold the farmer still so the frame is stable.
    if (!frozen) {
      TRFarmer.ramp(farmer, distanceM);
      TRFarmer.update(farmer, tSpeed, turkey.hiding, turkey.hidden, dt);
      if (TRFarmer.caught(farmer)) { endRun(false); return; }
    }

    // Feedback: alarm when he closes in, safe banner while hidden.
    if (alarmCooldown > 0) alarmCooldown -= dt;
    if (turkey.hidden) {
      if (!hiddenAlertShown) {
        TRHud.alert('HIDDEN — SAFE', 'good');
        hiddenAlertShown = true;
      }
    } else if (hiddenAlertShown) {
      TRHud.clearAlert();
      hiddenAlertShown = false;
    }
    if (!turkey.hidden && TRFarmer.close(farmer) && alarmCooldown <= 0) {
      TRAudio.alarm();
      TRHud.alert('HE IS CLOSE — RUN!', 'warn', 1200);
      alarmCooldown = 2.5;
    }

    // Footsteps and oven hisses, throttled so they never overlap into noise.
    stepTimer += worldSpeed * dt;
    if (stepTimer > 95 && turkey.onGround && !frozen) {
      stepTimer = 0;
      TRAudio.step();
    }
    if (hissCooldown > 0) hissCooldown -= dt;
    var oven = nearestOven();
    if (oven && oven.x - turkey.x < 320 && oven.x > turkey.x && hissCooldown <= 0) {
      TRAudio.hiss();
      hissCooldown = 3;
    }

    // The win: the forest edge at 1500 m.
    if (distanceM >= GOAL_M) { endRun(true); return; }

    TRHud.update(Math.floor(score), distanceM, turkey.lives, TRFarm.zoneName(zone));
  }

  var hiddenAlertShown = false;
  var hissCooldown = 0;

  function nearestOven() {
    var best = null;
    for (var i = 0; i < obstacles.length; i++) {
      if (obstacles[i].type !== 'oven') continue;
      if (best === null || obstacles[i].x < best.x) best = obstacles[i];
    }
    return best;
  }

  // --- autopilot: plays the game itself (used by ?auto=1 and the tests) --
  function autopilotInput(input, stack) {
    var out = {
      left: false,
      right: true, // always push forward
      jumpPressed: false,
      hideHeld: false,
      nearHaystack: input.nearHaystack,
      worldSpeed: input.worldSpeed
    };
    // Hide when the farmer is close and a haystack is at hand.
    if (farmer.gap < 9 && stack) {
      out.hideHeld = true;
      return out;
    }
    // Find the nearest obstacle ahead of the turkey.
    var next = null;
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (o.type === 'haystack') continue;
      if (o.x + o.w < turkey.x - 20) continue;
      if (next === null || o.x < next.x) next = o;
    }
    if (!next) return out;
    var dist = next.x - turkey.x;
    if (next.type === 'knife') {
      if (dist < 320) out.hideHeld = true; // duck under the blade
    } else if (turkey.onGround) {
      // Jump by time-to-impact, not distance: the obstacle should arrive
      // near the jump's apex, so the whole pass falls inside the high arc.
      var closing = input.worldSpeed || 380;
      var timeToFront = dist / closing;
      if (timeToFront < 0.55 && timeToFront > -0.1) out.jumpPressed = true;
    }
    return out;
  }

  // --- rendering ----------------------------------------------------------
  function render() {
    TRFarm.drawBackground(ctx, distanceM, time);
    TRFarm.drawPickups(ctx, pickups);
    TRObstacles.draw(ctx, obstacles, time);
    TRTurkey.draw(ctx, turkey);
    TRFarmer.draw(ctx, farmer, turkey.x, PX_PER_METRE, GROUND_Y);
    // A hiding turkey is drawn again behind the haystack's front face.
    TRObstacles.drawFront(ctx, obstacles);
  }

  // The title screen sits over a calm farmyard with the turkey waiting.
  function renderTitleBackdrop(dt) {
    TRFarm.drawBackground(ctx, 120, time);
    var fence = TRObstacles.make('fence', 900);
    var stack = TRObstacles.make('haystack', 150);
    TRObstacles.draw(ctx, [fence, stack], time);
    TRTurkey.draw(ctx, turkey);
  }

  // --- endings ------------------------------------------------------------
  function endRun(escaped) {
    state = escaped ? 'escaped' : 'caught';
    if (escaped) TRAudio.jingle();
    else TRAudio.caughtSound();
    TRHud.clearAlert();
    hiddenAlertShown = false;
    TRHud.showEnd(escaped, Math.floor(score), distanceM);
  }

  // --- screenshot scenes --------------------------------------------------
  // ?scene=menu|cover|kitchen|hide|caught|escaped sets up one fixed,
  // lively frame. The world is frozen (no spawning, no scrolling) so the
  // screenshot is deterministic; only the animation clocks keep running.
  function applyScene(name) {
    resetWorld();
    if (name === 'menu') {
      state = 'title';
      TRHud.showTitle();
      return;
    }
    state = 'playing';
    TRHud.hideTitle();
    if (name === 'cover') {
      distanceM = 320;
      score = 1450;
      turkey.x = 300;
      farmer.gap = 5.5;
      obstacles = [
        TRObstacles.make('fence', 700),
        TRObstacles.make('bale', 1060),
        TRObstacles.make('haystack', 470)
      ];
      pickups = [
        TRFarm.makePickup('corn', 540),
        TRFarm.makePickup('corn', 880),
        TRFarm.makePickup('pumpkin', 1180)
      ];
    } else if (name === 'kitchen') {
      distanceM = 720;
      score = 2600;
      turkey.x = 300;
      farmer.gap = 9;
      obstacles = [
        TRObstacles.make('oven', 640),
        TRObstacles.make('knife', 980),
        TRObstacles.make('fence', 1240)
      ];
      pickups = [TRFarm.makePickup('pumpkin', 500)];
    } else if (name === 'hide') {
      distanceM = 410;
      score = 1180;
      turkey.x = 300;
      farmer.gap = 4;
      obstacles = [
        TRObstacles.make('haystack', 245),
        TRObstacles.make('fence', 1020)
      ];
      pickups = [TRFarm.makePickup('corn', 820)];
    } else if (name === 'caught') {
      distanceM = 640;
      score = 2100;
      turkey.lives = 0;
      endRun(false);
      return;
    } else if (name === 'escaped') {
      distanceM = 1500;
      score = 4800;
      endRun(true);
      return;
    }
    TRHud.update(Math.floor(score), distanceM, turkey.lives, TRFarm.zoneName(TRFarm.zoneAt(distanceM)));
  }

  // --- debug hooks for the automated play-test (harmless in normal play) --
  var debugApi = {
    state: function () { return state; },
    score: function () { return Math.floor(score); },
    distance: function () { return distanceM; },
    lives: function () { return turkey.lives; },
    gap: function () { return farmer.gap; },
    start: startRun,
    setGap: function (m) { farmer.gap = m; },
    setLives: function (n) { turkey.lives = n; },
    teleport: function (m) { distanceM = m; },
    turkeyY: function () { return Math.round(turkey.y); },
    turkeyX: function () { return Math.round(turkey.x); },
    onGround: function () { return turkey.onGround; },
    nextObstacle: function () {
      var best = null;
      for (var i = 0; i < obstacles.length; i++) {
        var o = obstacles[i];
        if (o.type === 'haystack') continue;
        if (o.x + o.w < turkey.x - 20) continue;
        if (best === null || o.x < best.x) best = o;
      }
      return best ? { type: best.type, dist: Math.round(best.x - turkey.x) } : null;
    },
    version: 'turkey-run-1.0'
  };

  return {
    init: init,
    startRun: startRun,
    debug: debugApi
  };
})();

window.TRGame = TRGame;
window.__turkeyRun = TRGame.debug;

// The scripts load at the end of <body>, so the DOM is ready: start now.
TRGame.init();
