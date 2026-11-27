// TRFarm — the world: three zones (farmyard, kitchen, forest), the scrolling
// scenery, the ground, and the corn and pumpkin pickups worth points.
'use strict';

var TRFarm = (function () {
  var GROUND_Y = 600;
  var PX_PER_METRE = 40;   // 40 px of scroll = 1 metre of escape
  var GOAL_M = 1500;       // reach the forest edge and the turkey is free

  // Zones by distance. The kitchen is the middle stretch: indoors, with an
  // oven glowing at the back of the room.
  function zoneAt(distanceM) {
    if (distanceM < 500) return 'farm';
    if (distanceM < 1000) return 'kitchen';
    return 'forest';
  }

  function zoneName(zone) {
    if (zone === 'farm') return 'Farmyard';
    if (zone === 'kitchen') return 'Kitchen';
    return 'Forest';
  }

  // Running speed in px/s. It grows with distance so the escape gets harder.
  function worldSpeed(distanceM) {
    return Math.min(600, 340 + distanceM * 0.15);
  }

  // The turkey's own speed in m/s, for the farmer chase: base run, slowed
  // while stumbling, a little faster while pushing Right.
  function turkeySpeedM(distanceM, stumbling, pushingRight) {
    var base = worldSpeed(distanceM) / PX_PER_METRE;
    if (stumbling) base *= 0.45;
    if (pushingRight) base *= 1.18;
    return base;
  }

  // --- pickups ----------------------------------------------------------
  function makePickup(kind, x) {
    return {
      kind: kind, // 'corn' (+10) or 'pumpkin' (+25)
      x: x,
      y: kind === 'corn' ? GROUND_Y - 120 : GROUND_Y - 46,
      w: 34,
      h: 34,
      taken: false,
      bob: Math.random() * Math.PI * 2
    };
  }

  function pickupValue(p) { return p.kind === 'pumpkin' ? 25 : 10; }

  function updatePickups(list, worldSpeed, dt) {
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      p.x -= worldSpeed * dt;
      p.bob += dt * 4;
      if (p.x < -80) list.splice(i, 1);
    }
  }

  function collectPickup(list, turkeyBox) {
    var gained = 0;
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p.taken) continue;
      var box = { x: p.x - 17, y: p.y - 17, w: 34, h: 34 };
      if (turkeyBox.x < box.x + box.w && turkeyBox.x + turkeyBox.w > box.x &&
          turkeyBox.y < box.y + box.h && turkeyBox.y + turkeyBox.h > box.y) {
        p.taken = true;
        gained += pickupValue(p);
      }
    }
    for (var j = list.length - 1; j >= 0; j--) {
      if (list[j].taken) list.splice(j, 1);
    }
    return gained;
  }

  // --- scenery ----------------------------------------------------------
  // The background is drawn in parallax layers from the same distance clock
  // the gameplay uses, so the farmyard, the kitchen and the forest each feel
  // like a different stretch of the same run.

  function drawBackground(ctx, distanceM, time) {
    var zone = zoneAt(distanceM);
    drawSky(ctx, zone, time);
    if (zone === 'kitchen') drawKitchenRoom(ctx, distanceM, time);
    else drawOutdoors(ctx, zone, distanceM, time);
    drawGround(ctx, zone);
  }

  function drawSky(ctx, zone, time) {
    var g = ctx.createLinearGradient(0, 0, 0, 620);
    if (zone === 'farm') {
      g.addColorStop(0, '#7ec8ee');
      g.addColorStop(0.7, '#cfeefb');
      g.addColorStop(1, '#ffe9b0');
    } else if (zone === 'kitchen') {
      g.addColorStop(0, '#8a6a4a');
      g.addColorStop(1, '#5d4630');
    } else {
      g.addColorStop(0, '#2f6b4f');
      g.addColorStop(0.7, '#7fae7a');
      g.addColorStop(1, '#d8e8b0');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 620);

    if (zone !== 'kitchen') {
      // Sun with a slow pulse.
      var pulse = 1 + Math.sin(time * 0.8) * 0.03;
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(1080, 110, 46 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,217,74,0.25)';
      ctx.beginPath();
      ctx.arc(1080, 110, 70 * pulse, 0, Math.PI * 2);
      ctx.fill();
      // Drifting clouds.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      drawCloud(ctx, (time * 12) % 1400 - 100, 90);
      drawCloud(ctx, ((time * 12 + 700) % 1400) - 100, 170);
    }
  }

  function drawCloud(ctx, x, y) {
    ctx.beginPath();
    ctx.ellipse(x, y, 52, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 36, y + 4, 40, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36, y + 5, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Farmyard and forest share the outdoor painter; the forest is darker and
  // its trees are pines instead of round oaks.
  function drawOutdoors(ctx, zone, distanceM, time) {
    var scroll = distanceM * PX_PER_METRE;
    // Far hills.
    ctx.fillStyle = zone === 'forest' ? '#3d7a52' : '#8fce7a';
    for (var i = -1; i < 5; i++) {
      var hx = ((i * 420 - scroll * 0.15) % 1680 + 1680) % 1680 - 200;
      ctx.beginPath();
      ctx.ellipse(hx, 560, 260, 90, 0, Math.PI, 0);
      ctx.fill();
    }
    // Trees.
    for (var j = -1; j < 8; j++) {
      var tx = ((j * 190 - scroll * 0.45) % 1520 + 1520) % 1520 - 120;
      if (zone === 'forest') drawPine(ctx, tx, 560);
      else drawOak(ctx, tx, 555);
    }
    // A barn in the farmyard, a log pile in the forest.
    if (zone === 'farm') {
      var bx = ((900 - scroll * 0.45) % 2600 + 2600) % 2600 - 600;
      drawBarn(ctx, bx, 470);
    } else {
      var lx = ((700 - scroll * 0.45) % 2200 + 2200) % 2200 - 500;
      drawLogs(ctx, lx, 570);
    }
    // Near grass tufts.
    ctx.strokeStyle = zone === 'forest' ? '#2f6b3f' : '#4e9b3a';
    ctx.lineWidth = 3;
    for (var k = 0; k < 14; k++) {
      var gx = ((k * 97 - scroll) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(gx, 600);
      ctx.lineTo(gx + 4, 584);
      ctx.moveTo(gx + 8, 600);
      ctx.lineTo(gx + 12, 586);
      ctx.stroke();
    }
  }

  function drawOak(ctx, x, y) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 5, y - 60, 10, 60);
    ctx.fillStyle = '#3f8f3a';
    ctx.beginPath();
    ctx.arc(x, y - 78, 34, 0, Math.PI * 2);
    ctx.arc(x - 24, y - 60, 22, 0, Math.PI * 2);
    ctx.arc(x + 24, y - 60, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPine(ctx, x, y) {
    ctx.fillStyle = '#5b3a1a';
    ctx.fillRect(x - 5, y - 34, 10, 34);
    ctx.fillStyle = '#1f5c33';
    for (var i = 0; i < 3; i++) {
      var w = 52 - i * 13;
      var yy = y - 30 - i * 30;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, yy);
      ctx.lineTo(x, yy - 44);
      ctx.lineTo(x + w / 2, yy);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBarn(ctx, x, y) {
    ctx.fillStyle = '#a33c2e';
    ctx.fillRect(x, y, 150, 110);
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 75, y - 52);
    ctx.lineTo(x + 158, y);
    ctx.closePath();
    ctx.fillStyle = '#7e2d22';
    ctx.fill();
    ctx.fillStyle = '#f2e3c0';
    ctx.beginPath();
    ctx.moveTo(x + 58, y + 110);
    ctx.lineTo(x + 75, y + 74);
    ctx.lineTo(x + 92, y + 110);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f2e3c0';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 58, y + 74, 34, 36);
  }

  function drawLogs(ctx, x, y) {
    ctx.fillStyle = '#7a5a2a';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x + i * 8, y - i * 14, 26, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d9b64a';
    ctx.beginPath();
    ctx.ellipse(x + 16, y - 28, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // The kitchen is indoors: a tiled wall, hanging pans, a big oven at the
  // back and a window with evening light.
  function drawKitchenRoom(ctx, distanceM, time) {
    var scroll = distanceM * PX_PER_METRE;
    ctx.fillStyle = '#e8dcc4';
    for (var y = 0; y < 560; y += 56) {
      for (var x = 0; x < 1280; x += 112) {
        ctx.strokeStyle = 'rgba(120,90,60,0.25)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + ((y / 56) % 2) * -56, y, 112, 56);
      }
    }
    // Window with the farm outside.
    ctx.fillStyle = '#7ec8ee';
    ctx.fillRect(90, 90, 190, 150);
    ctx.fillStyle = '#8fce7a';
    ctx.fillRect(90, 190, 190, 50);
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.arc(230, 130, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d4630';
    ctx.lineWidth = 8;
    ctx.strokeRect(90, 90, 190, 150);
    ctx.beginPath();
    ctx.moveTo(185, 90);
    ctx.lineTo(185, 240);
    ctx.moveTo(90, 165);
    ctx.lineTo(280, 165);
    ctx.stroke();
    // Hanging pans, swaying gently.
    for (var i = 0; i < 4; i++) {
      var px = 480 + i * 170 + Math.sin(time + i) * 2;
      ctx.strokeStyle = '#4a3524';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, 60);
      ctx.lineTo(px, 110);
      ctx.stroke();
      ctx.fillStyle = '#3d3d42';
      ctx.beginPath();
      ctx.arc(px, 140, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#55555a';
      ctx.beginPath();
      ctx.arc(px, 140, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    // The big back oven, glowing.
    var glow = 0.5 + Math.sin(time * 5) * 0.2;
    ctx.fillStyle = '#2b2b2e';
    ctx.fillRect(1020, 300, 200, 260);
    ctx.fillStyle = 'rgba(255,140,30,' + glow.toFixed(2) + ')';
    ctx.fillRect(1050, 380, 140, 90);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 4;
    ctx.strokeRect(1050, 380, 140, 90);
    ctx.fillStyle = '#888888';
    ctx.fillRect(1040, 330, 160, 10);
    // Counter along the bottom.
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(0, 540, 1280, 60);
    ctx.fillStyle = '#a9743f';
    ctx.fillRect(0, 540, 1280, 8);
  }

  function drawGround(ctx, zone) {
    if (zone === 'kitchen') {
      ctx.fillStyle = '#9a6b35';
      ctx.fillRect(0, 600, 1280, 120);
      ctx.fillStyle = '#7a5225';
      for (var x = 0; x < 1280; x += 64) {
        ctx.fillRect(x, 600, 3, 120);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, 600, 1280, 6);
    } else if (zone === 'forest') {
      ctx.fillStyle = '#4a7a3a';
      ctx.fillRect(0, 600, 1280, 120);
      ctx.fillStyle = '#3a5f2c';
      ctx.fillRect(0, 600, 1280, 10);
      ctx.fillStyle = '#6b8f4a';
      for (var i = 0; i < 20; i++) {
        var fx = (i * 173) % 1280;
        ctx.beginPath();
        ctx.ellipse(fx, 660 + (i % 3) * 18, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#69a84f';
      ctx.fillRect(0, 600, 1280, 120);
      ctx.fillStyle = '#55853f';
      ctx.fillRect(0, 600, 1280, 10);
      ctx.fillStyle = '#7cbb5f';
      for (var j = 0; j < 16; j++) {
        var gx = (j * 211) % 1280;
        ctx.beginPath();
        ctx.ellipse(gx, 650 + (j % 4) * 14, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // --- pickups drawing ---------------------------------------------------
  function drawPickups(ctx, list) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      var bobY = Math.sin(p.bob) * 4;
      if (p.kind === 'corn') drawCorn(ctx, p.x, p.y + bobY);
      else drawPumpkin(ctx, p.x, p.y + bobY);
    }
  }

  function drawCorn(ctx, x, y) {
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.ellipse(x, y, 10, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 6, y + i * 7);
      ctx.lineTo(x + 6, y + i * 7);
      ctx.stroke();
    }
    ctx.fillStyle = '#3f8f3a';
    ctx.beginPath();
    ctx.ellipse(x - 4, y + 16, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 4, y + 16, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPumpkin(ctx, x, y) {
    ctx.fillStyle = '#e8710a';
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c06';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x - 6, y, 6, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 6, y, 6, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3f8f3a';
    ctx.fillRect(x - 2, y - 20, 4, 8);
  }

  return {
    zoneAt: zoneAt,
    zoneName: zoneName,
    worldSpeed: worldSpeed,
    turkeySpeedM: turkeySpeedM,
    makePickup: makePickup,
    updatePickups: updatePickups,
    collectPickup: collectPickup,
    drawBackground: drawBackground,
    drawPickups: drawPickups,
    GOAL_M: GOAL_M,
    PX_PER_METRE: PX_PER_METRE,
    GROUND_Y: GROUND_Y
  };
})();

window.TRFarm = TRFarm;
