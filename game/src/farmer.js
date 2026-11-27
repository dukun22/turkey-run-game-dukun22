// TRFarmer — the chaser. He starts behind the turkey and gains ground
// whenever the turkey stumbles; hiding in a haystack makes him lose the trail.
'use strict';

var TRFarmer = (function () {
  var CATCH_GAP = 0.9;       // metres: closer than this and the turkey is caught
  var SPOT_GAP = 7;          // metres: closer than this and the alarm sounds
  var CONFUSE_BONUS = 11;    // metres he falls back when he loses the trail
  var CONFUSE_TIME = 1.6;    // seconds he stands confused

  function create() {
    return {
      gap: 18,               // metres behind the turkey
      speed: 8.0,            // his running speed in m/s, ramps with distance
      state: 'chase',        // 'chase' | 'confused' | 'caught'
      confused: 0,           // seconds of confusion left
      runPhase: 0,
      hatTilt: 0
    };
  }

  function reset(f) {
    var fresh = create();
    for (var k in fresh) f[k] = fresh[k];
  }

  // turkeySpeed: m/s. dt seconds. Returns nothing; game reads f.state.
  function update(f, turkeySpeed, turkeyHiding, turkeyHidden, dt) {
    f.runPhase += dt * 9;
    if (f.state === 'caught') return;

    if (f.confused > 0) {
      f.confused -= dt;
      f.state = 'confused';
      if (f.confused <= 0) f.state = 'chase';
      return;
    }

    // Hiding inside a haystack while he is close: he loses the trail.
    if (turkeyHiding && turkeyHidden && f.gap < 12) {
      f.gap += CONFUSE_BONUS;
      f.confused = CONFUSE_TIME;
      f.state = 'confused';
      return;
    }

    f.state = 'chase';
    // He gains when the turkey is slower than him, loses when it is faster.
    f.gap += (turkeySpeed - f.speed) * dt;
    if (f.gap < 0) f.gap = 0;
    if (f.gap > 40) f.gap = 40;
  }

  function caught(f) { return f.gap <= CATCH_GAP; }
  function close(f) { return f.gap <= SPOT_GAP; }

  // His speed grows as the run goes on, so the escape gets harder.
  function ramp(f, distanceM) {
    f.speed = 8.0 + Math.min(4.2, distanceM * 0.0035);
  }

  // Screen x of the farmer, from the turkey's screen x and the gap in metres.
  function screenX(f, turkeyX, pxPerMetre) {
    return turkeyX - f.gap * pxPerMetre;
  }

  // --- drawing ----------------------------------------------------------
  // The farmer runs in from the left: straw hat, red shirt, blue overalls,
  // and a pitchfork over his shoulder. When confused he scratches his head.

  function draw(ctx, f, turkeyX, pxPerMetre, groundY) {
    var x = screenX(f, turkeyX, pxPerMetre);
    if (x < -160 || x > 1400) return; // off screen: nothing to draw
    var y = groundY;
    var swing = Math.sin(f.runPhase * 2) * 9;
    var confused = f.state === 'confused';

    ctx.save();
    ctx.translate(x, y);

    // Legs.
    ctx.strokeStyle = '#2f4a7a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -44);
    ctx.lineTo(-6 + swing, 0);
    ctx.moveTo(6, -44);
    ctx.lineTo(6 - swing, 0);
    ctx.stroke();

    // Overalls body.
    ctx.fillStyle = '#3a5a8c';
    ctx.fillRect(-14, -78, 28, 38);
    // Shirt sleeves and chest.
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-18, -76, 36, 18);
    // Arms: pumping while chasing, one hand scratching while confused.
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    if (confused) {
      ctx.moveTo(12, -70);
      ctx.lineTo(22, -96);
    } else {
      ctx.moveTo(-14, -70);
      ctx.lineTo(-26, -52 - swing * 0.5);
      ctx.moveTo(14, -70);
      ctx.lineTo(26, -52 + swing * 0.5);
    }
    ctx.stroke();

    // Head.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(0, -88, 13, 0, Math.PI * 2);
    ctx.fill();
    // Moustache.
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect(-7, -84, 14, 4);
    // Straw hat.
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath();
    ctx.ellipse(0, -96, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-9, -108, 18, 12);
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(-9, -98, 18, 3);

    // Pitchfork over the shoulder.
    ctx.strokeStyle = '#7a5a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, -30);
    ctx.lineTo(24, -108);
    ctx.stroke();
    ctx.strokeStyle = '#b8b8b8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(24, -108);
    ctx.lineTo(18, -120);
    ctx.moveTo(24, -108);
    ctx.lineTo(26, -121);
    ctx.moveTo(24, -108);
    ctx.lineTo(32, -118);
    ctx.stroke();

    // "!" bubble when he is closing in.
    if (f.state === 'chase' && f.gap <= SPOT_GAP) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(34, -128, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d43d2a';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 34, -128);
    }

    // "?" bubble while confused.
    if (confused) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(34, -128, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2a6db0';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', 34, -128);
    }

    ctx.restore();
  }

  return {
    create: create,
    reset: reset,
    update: update,
    caught: caught,
    close: close,
    ramp: ramp,
    screenX: screenX,
    draw: draw,
    CATCH_GAP: CATCH_GAP,
    SPOT_GAP: SPOT_GAP
  };
})();

window.TRFarmer = TRFarmer;
