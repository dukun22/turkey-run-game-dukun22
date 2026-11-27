// TRObstacles — fences, hay bales, ovens, flying knives and haystacks.
// The world scrolls left; obstacles move with it and are recycled off screen.
// A knife flies at head height: duck under it. Everything else is jumped.
'use strict';

var TRObstacles = (function () {
  var GROUND_Y = 600;

  // type -> { w, h, jump: must jump over it, duck: must crouch under it }
  var KINDS = {
    fence:    { w: 46,  h: 74,  jump: true,  duck: false },
    bale:     { w: 74,  h: 78,  jump: true,  duck: false },
    oven:     { w: 96,  h: 104, jump: true,  duck: false },
    knife:    { w: 84,  h: 16,  jump: false, duck: true },
    haystack: { w: 110, h: 118, jump: false, duck: false } // shelter, never hurts
  };

  function make(type, x) {
    var k = KINDS[type];
    return {
      type: type,
      x: x,
      w: k.w,
      h: k.h,
      y: type === 'knife' ? GROUND_Y - 70 : GROUND_Y - k.h,
      hit: false,          // already cost a life this pass
      passed: false,       // already scored for clearing it
      flame: Math.random() * Math.PI * 2, // oven flame phase
      spin: Math.random() * Math.PI * 2   // knife spin phase
    };
  }

  // Pick the next obstacle for a stretch of road. The kitchen throws more
  // ovens and knives; the forest throws more fences and bales.
  function pickType(zone, rand) {
    var r = (rand || Math.random)();
    if (zone === 'kitchen') {
      if (r < 0.30) return 'oven';
      if (r < 0.52) return 'knife';
      if (r < 0.70) return 'fence';
      if (r < 0.86) return 'bale';
      return 'haystack';
    }
    if (zone === 'forest') {
      if (r < 0.34) return 'fence';
      if (r < 0.58) return 'bale';
      if (r < 0.72) return 'knife';
      if (r < 0.88) return 'haystack';
      return 'oven';
    }
    // farm
    if (r < 0.36) return 'fence';
    if (r < 0.60) return 'bale';
    if (r < 0.76) return 'haystack';
    if (r < 0.88) return 'knife';
    return 'oven';
  }

  // Move obstacles with the world. Knives fly left faster than the scroll.
  function update(list, worldSpeed, dt, time) {
    for (var i = list.length - 1; i >= 0; i--) {
      var o = list[i];
      var speed = o.type === 'knife' ? worldSpeed + 260 : worldSpeed;
      o.x -= speed * dt;
      o.flame += dt * 9;
      o.spin += dt * 7;
      if (o.x + o.w < -160) list.splice(i, 1);
    }
  }

  // Axis-aligned overlap between the turkey box and an obstacle.
  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // The hit box is a little narrower than the drawing: a graze of a fence
  // post or an oven edge should not cost a life.
  function boxOf(o) {
    return { x: o.x + 7, y: o.y, w: o.w - 14, h: o.h };
  }

  // Is the turkey close enough to a haystack to hide in it?
  function nearHaystack(list, turkeyBox) {
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.type !== 'haystack') continue;
      var pad = 26;
      if (turkeyBox.x + turkeyBox.w > o.x - pad && turkeyBox.x < o.x + o.w + pad) return o;
    }
    return null;
  }

  // --- collisions -------------------------------------------------------
  // Returns 'hit' | 'cleared' | null for one obstacle this frame.
  // A knife only hurts a turkey that is standing tall; crouching ducks it.
  // Haystacks never hurt: they are the hiding place.
  function check(list, turkeyBox, crouching, hiding, invulnerable) {
    var result = null;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.type === 'haystack') continue;
      var b = boxOf(o);
      if (o.type === 'knife' && (crouching || hiding)) continue;
      if (!o.hit && !invulnerable && overlaps(turkeyBox, b)) {
        o.hit = true;
        result = 'hit';
      }
      if (!o.passed && o.x + o.w < turkeyBox.x) {
        o.passed = true;
        if (result === null) result = 'cleared';
      }
    }
    return result;
  }

  // --- drawing ----------------------------------------------------------
  function draw(ctx, list, time) {
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.type === 'fence') drawFence(ctx, o);
      else if (o.type === 'bale') drawBale(ctx, o);
      else if (o.type === 'oven') drawOven(ctx, o, time);
      else if (o.type === 'knife') drawKnife(ctx, o);
      else if (o.type === 'haystack') drawHaystack(ctx, o, false);
    }
  }

  // The haystack is drawn twice: once with the world, once in front of a
  // hiding turkey so the bird is really tucked inside it.
  function drawFront(ctx, list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].type === 'haystack') drawHaystack(ctx, list[i], true);
    }
  }

  function drawFence(ctx, o) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x, o.y, 8, o.h);
    ctx.fillRect(o.x + o.w - 8, o.y, 8, o.h);
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(o.x - 4, o.y + 10, o.w + 8, 10);
    ctx.fillRect(o.x - 4, o.y + 36, o.w + 8, 10);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(o.x - 4, o.y + 10, o.w + 8, 3);
  }

  function drawBale(ctx, o) {
    var cx = o.x + o.w / 2;
    var cy = o.y + o.h / 2;
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(cx, cy, o.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b07f24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, o.w / 2 - 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, o.w / 2 - 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c78f2e';
    ctx.beginPath();
    ctx.arc(cx - 10, cy - 12, 4, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawOven(ctx, o, time) {
    // Body.
    ctx.fillStyle = '#2b2b2e';
    ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#3d3d42';
    ctx.fillRect(o.x + 6, o.y + 6, o.w - 12, 26);
    // Window glowing with heat.
    var glow = 0.55 + Math.sin(time * 6 + o.flame) * 0.25;
    ctx.fillStyle = 'rgba(255,140,30,' + glow.toFixed(2) + ')';
    ctx.fillRect(o.x + 14, o.y + 40, o.w - 28, 30);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 3;
    ctx.strokeRect(o.x + 14, o.y + 40, o.w - 28, 30);
    // Flames licking out of the top.
    for (var i = 0; i < 3; i++) {
      var fx = o.x + 18 + i * 30;
      var fh = 26 + Math.sin(time * 9 + o.flame + i * 2) * 9;
      ctx.fillStyle = i % 2 ? '#ff8c1a' : '#ffc21a';
      ctx.beginPath();
      ctx.moveTo(fx, o.y);
      ctx.quadraticCurveTo(fx + 8, o.y - fh, fx + 16, o.y);
      ctx.closePath();
      ctx.fill();
    }
    // Handle bar.
    ctx.fillStyle = '#888888';
    ctx.fillRect(o.x + 10, o.y + 76, o.w - 20, 6);
  }

  function drawKnife(ctx, o) {
    ctx.save();
    ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
    ctx.rotate(Math.sin(o.spin) * 0.35);
    // Blade.
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(-42, -6);
    ctx.lineTo(18, -7);
    ctx.lineTo(42, 0);
    ctx.lineTo(18, 7);
    ctx.lineTo(-42, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a939c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Handle.
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect(-42, -6, 20, 12);
    ctx.fillStyle = '#d9d9d9';
    ctx.fillRect(-24, -5, 3, 10);
    ctx.restore();
    // Motion streaks.
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(o.x + o.w + 8, o.y + 4);
    ctx.lineTo(o.x + o.w + 34, o.y + 4);
    ctx.moveTo(o.x + o.w + 4, o.y + 12);
    ctx.lineTo(o.x + o.w + 26, o.y + 12);
    ctx.stroke();
  }

  function drawHaystack(ctx, o, front) {
    var base = front ? 'rgba(224,178,74,0.96)' : '#e0b24a';
    var dark = front ? 'rgba(176,127,36,0.96)' : '#b07f24';
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.h);
    ctx.quadraticCurveTo(o.x + o.w * 0.2, o.y + 8, o.x + o.w / 2, o.y);
    ctx.quadraticCurveTo(o.x + o.w * 0.8, o.y + 8, o.x + o.w, o.y + o.h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    for (var i = 1; i <= 3; i++) {
      var yy = o.y + o.h * i / 4;
      ctx.beginPath();
      ctx.moveTo(o.x + 8, yy);
      ctx.lineTo(o.x + o.w - 8, yy);
      ctx.stroke();
    }
    // Straw tufts.
    ctx.strokeStyle = '#f2d06b';
    ctx.lineWidth = 2;
    for (var j = 0; j < 5; j++) {
      var tx = o.x + 14 + j * 18;
      ctx.beginPath();
      ctx.moveTo(tx, o.y + 10);
      ctx.lineTo(tx + 4, o.y - 4);
      ctx.stroke();
    }
  }

  return {
    make: make,
    pickType: pickType,
    update: update,
    nearHaystack: nearHaystack,
    draw: draw,
    drawFront: drawFront,
    check: check,
    KINDS: KINDS,
    GROUND_Y: GROUND_Y
  };
})();

window.TRObstacles = TRObstacles;
