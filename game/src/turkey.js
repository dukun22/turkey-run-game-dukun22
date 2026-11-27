// TRTurkey — the player: a turkey that runs, jumps, crouches and hides.
// Physics live here; the game loop owns the world, this file owns the bird.
'use strict';

var TRTurkey = (function () {
  var GROUND_Y = 600;
  var GRAVITY = 2000;      // px per second squared
  var JUMP_SPEED = 1150;   // px per second: a high, floaty jump (~1.15 s air,
  // ~330 px apex) so the timing window over wide obstacles stays fair
  var RUN_MIN_X = 120;     // how far back the turkey may drift on screen
  var RUN_MAX_X = 720;     // how far forward it may push
  var WALK_SPEED = 240;    // px per second for Left / Right nudges

  function create() {
    return {
      x: 280, y: GROUND_Y, vy: 0,
      w: 62, h: 74,               // collision box (standing)
      onGround: true,
      hiding: false,             // pressed Down inside a haystack
      crouching: false,          // pressed Down in the open (ducks knives)
      lives: 3,
      invuln: 0,                 // seconds of post-hit protection left
      stumble: 0,                // seconds of slowed running after a hit
      runPhase: 0,               // leg animation clock
      flap: 0,                   // wing flap timer after a jump
      hidden: false              // actually concealed right now (set by game)
    };
  }

  function reset(t) {
    var fresh = create();
    for (var k in fresh) t[k] = fresh[k];
  }

  // input: { left, right, jumpPressed, hideHeld } — read by the game loop.
  function update(t, input, dt) {
    if (t.invuln > 0) t.invuln -= dt;
    if (t.stumble > 0) t.stumble -= dt;

    t.hiding = false;
    t.crouching = false;
    if (input.hideHeld && t.onGround) {
      // The game loop decides whether a haystack is near enough to hide in;
      // here we only record the intent. Crouching still ducks the knife.
      t.crouching = true;
      if (input.nearHaystack) t.hiding = true;
    }

    if (input.jumpPressed && t.onGround && !t.hiding) {
      t.vy = -JUMP_SPEED;
      t.onGround = false;
      t.flap = 0.35;
    }

    if (input.left) t.x -= WALK_SPEED * dt;
    if (input.right) t.x += WALK_SPEED * dt;
    if (t.x < RUN_MIN_X) t.x = RUN_MIN_X;
    if (t.x > RUN_MAX_X) t.x = RUN_MAX_X;

    // Gravity and landing.
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.vy = 0;
      t.onGround = true;
    } else {
      t.onGround = false;
    }

    if (t.flap > 0) t.flap -= dt;
    // Run cycle advances with the world speed the game loop passes in.
    t.runPhase += dt * (input.worldSpeed || 380) * 0.045;
  }

  // Feet position: the turkey's collision box sits on y (its feet).
  function box(t) {
    var h = t.crouching ? 46 : t.h;
    return { x: t.x - t.w / 2, y: t.y - h, w: t.w, h: h };
  }

  function hurt(t) {
    if (t.invuln > 0) return false;
    t.lives -= 1;
    t.invuln = 1.6;
    t.stumble = 0.9;
    return true;
  }

  // --- drawing ----------------------------------------------------------
  // The turkey is drawn facing right, in plain canvas shapes: a brown body,
  // a fan of tail feathers, a pale head with an orange beak and red wattle,
  // and two legs that scissor with runPhase.

  function draw(ctx, t) {
    var blink = (t.invuln > 0 && Math.floor(t.invuln * 12) % 2 === 0);
    if (blink) return; // flicker while invulnerable: the hit is visible
    if (t.hidden) {
      // Tucked inside the haystack: only the head and tail tips peek out.
      drawHead(ctx, t.x, t.y - 58, 1);
      drawTail(ctx, t.x - 26, t.y - 34, 0.55, t.runPhase);
      return;
    }

    var crouch = t.crouching ? 0.62 : 1;
    var bob = t.onGround ? Math.sin(t.runPhase * 2) * 2.5 : 0;
    var cx = t.x;
    var cy = t.y + bob;

    drawTail(ctx, cx - 24, cy - 40 * crouch, 1, t.runPhase);
    drawLegs(ctx, cx, cy, t);
    drawBody(ctx, cx, cy - 34 * crouch, crouch, t.flap);
    drawHead(ctx, cx + 26, cy - 62 * crouch, 1);
  }

  function drawTail(ctx, x, y, scale, phase) {
    var feathers = ['#b5651d', '#8b4513', '#d2691e', '#a0522d', '#cd853f'];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    for (var i = 0; i < feathers.length; i++) {
      var a = -0.9 + i * 0.45 + Math.sin(phase * 0.5 + i) * 0.03;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = feathers[i];
      ctx.beginPath();
      ctx.ellipse(-14, -16, 7, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,215,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(-14, -30, 3.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawLegs(ctx, x, y, t) {
    var swing = t.onGround ? Math.sin(t.runPhase * 2) * 10 : 6;
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 12);
    ctx.lineTo(x - 8 + swing, y);
    ctx.moveTo(x + 8, y - 12);
    ctx.lineTo(x + 8 - swing, y);
    ctx.stroke();
  }

  function drawBody(ctx, x, y, crouch, flap) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, crouch);
    // Body.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Belly patch.
    ctx.fillStyle = '#a9743f';
    ctx.beginPath();
    ctx.ellipse(4, 8, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing, flapping a little after a jump.
    var wingAngle = flap > 0 ? -0.7 : 0.15;
    ctx.save();
    ctx.translate(-6, -4);
    ctx.rotate(wingAngle);
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(-6, 2, 16, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawHead(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Head.
    ctx.fillStyle = '#d9a066';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#e8912d';
    ctx.beginPath();
    ctx.moveTo(10, -3);
    ctx.lineTo(24, 1);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#d43d2a';
    ctx.beginPath();
    ctx.ellipse(12, 8, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(4, -4, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5, -5, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  return {
    create: create,
    reset: reset,
    update: update,
    box: box,
    hurt: hurt,
    draw: draw,
    GROUND_Y: GROUND_Y
  };
})();

window.TRTurkey = TRTurkey;
