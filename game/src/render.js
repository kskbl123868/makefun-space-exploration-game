// Drawing for Starlight Survey: the starfield, the Reach, the Kestrel, the
// station, the HUD and the discovery log. All canvas 2D, no image assets —
// every planet and the ship are drawn from shapes, so the game is one file
// of code and nothing to download.
(function (global) {
  'use strict';

  var CFG = global.SurveyConfig;

  function makeRenderer(canvas) {
    return { canvas: canvas, ctx: canvas.getContext('2d') };
  }

  function clearScreen(r, time) {
    var ctx = r.ctx;
    var grad = ctx.createLinearGradient(0, 0, 0, CFG.viewHeight);
    grad.addColorStop(0, '#050914');
    grad.addColorStop(0.6, '#03040c');
    grad.addColorStop(1, '#0a0616');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CFG.viewWidth, CFG.viewHeight);
    void time;
  }

  // Camera follows the ship, clamped so the view never shows past the edge
  // of the Reach by more than a screenful.
  function cameraFor(ship) {
    return {
      x: ship.x - CFG.viewWidth / 2,
      y: ship.y - CFG.viewHeight / 2
    };
  }

  function drawStars(r, world, cam, time) {
    var ctx = r.ctx;
    for (var i = 0; i < world.stars.length; i++) {
      var s = world.stars[i];
      var sx = s.x - cam.x, sy = s.y - cam.y;
      if (sx < -4 || sx > CFG.viewWidth + 4 || sy < -4 || sy > CFG.viewHeight + 4) continue;
      var tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.twinkle);
      ctx.fillStyle = 'rgba(220, 232, 255, ' + tw.toFixed(2) + ')';
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    ctx.fillStyle = 'rgba(160, 190, 235, 0.5)';
    for (var d = 0; d < world.dust.length; d++) {
      var m = world.dust[d];
      var mx = m.x - cam.x, my = m.y - cam.y;
      if (mx < 0 || mx > CFG.viewWidth || my < 0 || my > CFG.viewHeight) continue;
      ctx.fillRect(mx, my, m.size, m.size);
    }
  }

  // A soft glowing disc for a planet, with a darker limb and a band.
  function drawPlanet(r, site, cam, time) {
    var ctx = r.ctx;
    var x = site.x - cam.x, y = site.y - cam.y;
    var rad = site.radius;
    var glow = ctx.createRadialGradient(x, y, rad * 0.2, x, y, rad * 1.9);
    glow.addColorStop(0, 'hsla(' + site.hue + ', 70%, 60%, 0.28)');
    glow.addColorStop(1, 'hsla(' + site.hue + ', 70%, 60%, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, rad * 1.9, 0, Math.PI * 2); ctx.fill();

    var body = ctx.createRadialGradient(
      x - rad * 0.35, y - rad * 0.4, rad * 0.1, x, y, rad);
    body.addColorStop(0, 'hsl(' + site.hue + ', 65%, 62%)');
    body.addColorStop(0.7, 'hsl(' + site.hue + ', 60%, 38%)');
    body.addColorStop(1, 'hsl(' + site.hue + ', 65%, 18%)');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();

    // One slow band across the disc, and a ring for ringed kinds.
    ctx.strokeStyle = 'hsla(' + site.hue + ', 80%, 80%, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, rad * 0.95, rad * 0.28, -0.35 + Math.sin(time * 0.05) * 0.03, 0, Math.PI * 2);
    ctx.stroke();
    if (site.kind === 'ice moon' || site.kind === 'asteroid field') {
      ctx.strokeStyle = 'rgba(210, 225, 250, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, rad * 1.35, rad * 0.3, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Charted sites wear a gold ring; uncharted ones pulse a marker.
    if (site.charted) {
      ctx.strokeStyle = '#ffd977';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, rad + 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd977';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('✓ CHARTED', x, y - rad - 18);
    } else {
      var pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
      ctx.strokeStyle = 'rgba(255, 214, 120, ' + (0.35 + pulse * 0.5).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.arc(x, y, rad + 14, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = '#e8f0ff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(site.name, x, y + rad + 26);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '12px monospace';
    ctx.fillText(site.kind, x, y + rad + 43);
  }

  function drawStation(r, station, cam, time) {
    var ctx = r.ctx;
    var x = station.x - cam.x, y = station.y - cam.y;
    var glow = ctx.createRadialGradient(x, y, 10, x, y, station.radius * 1.6);
    glow.addColorStop(0, 'rgba(120, 200, 255, 0.25)');
    glow.addColorStop(1, 'rgba(120, 200, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, station.radius * 1.6, 0, Math.PI * 2); ctx.fill();

    // A ring station: outer ring, spokes, lit hub.
    ctx.strokeStyle = '#7fc4ff';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(x, y, 58, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    for (var i = 0; i < 4; i++) {
      var a = time * 0.25 + i * Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
      ctx.lineTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58);
      ctx.stroke();
    }
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a2038';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#bfe0ff';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BEACON VELA', x, y + 88);
    ctx.fillStyle = '#8fb4d8';
    ctx.font = '12px monospace';
    ctx.fillText('home station — press F to dock & refuel', x, y + 105);
  }

  function drawShip(r, ship, cam) {
    var ctx = r.ctx;
    var x = ship.x - cam.x, y = ship.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle + Math.PI / 2);

    // Engine flame while thrusting.
    if (ship.thrusting) {
      var flick = 14 + Math.random() * 10;
      var flame = ctx.createLinearGradient(0, 10, 0, 10 + flick + 14);
      flame.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
      flame.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
      flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-6, 10); ctx.lineTo(0, 10 + flick + 14); ctx.lineTo(6, 10);
      ctx.closePath(); ctx.fill();
    }

    // The Kestrel: a slim dart with swept wings and a gold stripe.
    ctx.fillStyle = '#dfe9f7';
    ctx.beginPath();
    ctx.moveTo(0, -18); ctx.lineTo(6, 6); ctx.lineTo(16, 12);
    ctx.lineTo(6, 10); ctx.lineTo(4, 14); ctx.lineTo(-4, 14);
    ctx.lineTo(-6, 10); ctx.lineTo(-16, 12); ctx.lineTo(-6, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.fillRect(-2, -12, 4, 16);
    ctx.fillStyle = '#12233d';
    ctx.beginPath(); ctx.arc(0, -6, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawWaypoint(r, waypoint, ship, cam) {
    if (!waypoint) return;
    var ctx = r.ctx;
    var wx = waypoint.x - cam.x, wy = waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(255, 214, 120, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd678';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(wx, wy, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 16, wy); ctx.lineTo(wx + 16, wy);
    ctx.moveTo(wx, wy - 16); ctx.lineTo(wx, wy + 16);
    ctx.stroke();
    var dist = global.SurveyWorld.distance(ship.x, ship.y, waypoint.x, waypoint.y);
    // Distance readout at the middle of the dashed line, clear of the site.
    var mx = (ship.x - cam.x + wx) / 2, my = (ship.y - cam.y + wy) / 2;
    var label = Math.round(dist) + ' u';
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = 'rgba(4, 10, 24, 0.8)';
    ctx.fillRect(mx - 4, my - 16, ctx.measureText(label).width + 8, 18);
    ctx.fillStyle = '#ffd678';
    ctx.textAlign = 'left';
    ctx.fillText(label, mx, my - 3);
  }

  // Scan ring: a shrinking circle closing on the site while E is held.
  function drawScan(r, site, cam) {
    if (!site || site.scanProgress <= 0) return;
    var ctx = r.ctx;
    var x = site.x - cam.x, y = site.y - cam.y;
    var p = site.scanProgress;
    ctx.strokeStyle = 'rgba(140, 255, 190, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, site.radius + 26 - p * 12, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#8cffbe';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCANNING ' + Math.round(p * 100) + '%', x, y - site.radius - 34);
  }

  // ---- HUD: top bar, fuel, credits, timer, sites; bottom-left log ----
  function drawHud(r, game) {
    var ctx = r.ctx;
    var W = CFG.viewWidth, H = CFG.viewHeight;

    // Top bar.
    ctx.fillStyle = 'rgba(4, 10, 24, 0.78)';
    ctx.fillRect(0, 0, W, 54);
    ctx.strokeStyle = 'rgba(120, 170, 230, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();

    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('STARLIGHT SURVEY', 16, 24);
    ctx.fillStyle = '#8fb4d8';
    ctx.font = '12px monospace';
    ctx.fillText('survey vessel KESTREL · the Vela Reach', 16, 42);

    // Fuel gauge.
    var fx = 420, fw = 220;
    ctx.fillStyle = '#8fb4d8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('FUEL', fx, 24);
    ctx.fillStyle = '#16283f';
    ctx.fillRect(fx, 30, fw, 12);
    var fuelFrac = global.SurveyShip.fuelFraction(game.ship);
    ctx.fillStyle = fuelFrac > 0.25 ? '#57c785' : '#ff5d5d';
    ctx.fillRect(fx, 30, fw * fuelFrac, 12);
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '12px monospace';
    ctx.fillText(Math.round(game.ship.fuel) + ' / ' + CFG.fuelMax, fx + fw + 10, 41);

    // Credits.
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('◈ ' + game.credits + ' cr', 780, 26);
    ctx.fillStyle = '#8fb4d8';
    ctx.font = '12px monospace';
    ctx.fillText('credits', 780, 42);

    // Sites charted.
    var charted = game.world.sites.filter(function (s) { return s.charted; }).length;
    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('SITES ' + charted + ' / ' + game.world.sites.length, 910, 26);
    ctx.fillStyle = '#8fb4d8';
    ctx.font = '12px monospace';
    ctx.fillText('charted', 910, 42);

    // Mission clock.
    var remain = Math.max(0, game.timeLeft);
    var mm = Math.floor(remain / 60), ss = Math.floor(remain % 60);
    var clock = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
    ctx.fillStyle = remain < 60 ? '#ff8d8d' : '#eaf2ff';
    ctx.font = 'bold 17px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('T-' + clock, W - 18, 26);
    ctx.fillStyle = '#8fb4d8';
    ctx.font = '12px monospace';
    ctx.fillText('mission clock', W - 18, 42);
    ctx.textAlign = 'left';

    // Speed readout, lower right.
    var speed = global.SurveyShip.speedOf(game.ship);
    ctx.fillStyle = 'rgba(4, 10, 24, 0.7)';
    ctx.fillRect(W - 190, H - 44, 178, 32);
    ctx.fillStyle = '#cfe0f7';
    ctx.font = '13px monospace';
    ctx.fillText('VEL ' + Math.round(speed) + ' u/s', W - 178, H - 23);

    drawLog(r, game);
  }

  function drawLog(r, game) {
    var ctx = r.ctx;
    var lines = game.log.slice(-5);
    // Sit above the page's help bar so the last line never collides with it.
    var x = 16, y = CFG.viewHeight - 52 - (lines.length - 1) * 20;
    ctx.font = '13px monospace';
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      ctx.fillStyle = 'rgba(4, 10, 24, 0.72)';
      var w = ctx.measureText(line).width + 14;
      ctx.fillRect(x - 4, y - 14, w, 19);
      ctx.fillStyle = i === lines.length - 1 ? '#ffe9ad' : '#9fb4d8';
      ctx.fillText(line, x + 3, y);
      y += 20;
    }
  }

  // Title and end screens sit on top of the live scene.
  function drawTitle(r, game) {
    var ctx = r.ctx;
    ctx.fillStyle = 'rgba(3, 6, 15, 0.62)';
    ctx.fillRect(0, 0, CFG.viewWidth, CFG.viewHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf2ff';
    ctx.font = 'bold 52px monospace';
    ctx.fillText('STARLIGHT SURVEY', CFG.viewWidth / 2, 250);
    ctx.fillStyle = '#ffd678';
    ctx.font = '20px monospace';
    ctx.fillText('— chart the Vela Reach —', CFG.viewWidth / 2, 292);
    ctx.fillStyle = '#cfe0f7';
    ctx.font = '16px monospace';
    ctx.fillText('Six sites wait in the dark. Scan them all before the clock runs out.', CFG.viewWidth / 2, 350);
    ctx.fillText('Thrust burns fuel. Dock at Beacon Vela to refuel. Fly far, chart well.', CFG.viewWidth / 2, 378);
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('Press W or click to launch', CFG.viewWidth / 2, 440);
    ctx.fillStyle = '#8fb4d8';
    ctx.font = '13px monospace';
    ctx.fillText('WASD / arrows thrust · E hold to scan · F dock · click map to set waypoint', CFG.viewWidth / 2, 480);
    ctx.textAlign = 'left';
  }

  function drawEnd(r, game) {
    var ctx = r.ctx;
    ctx.fillStyle = 'rgba(3, 6, 15, 0.72)';
    ctx.fillRect(0, 0, CFG.viewWidth, CFG.viewHeight);
    ctx.textAlign = 'center';
    var won = game.phase === 'won';
    ctx.fillStyle = won ? '#8cffbe' : '#ff9d9d';
    ctx.font = 'bold 46px monospace';
    ctx.fillText(won ? 'REACH CHARTED' : 'MISSION OVER', CFG.viewWidth / 2, 260);
    ctx.fillStyle = '#eaf2ff';
    ctx.font = '19px monospace';
    ctx.fillText(game.endMessage, CFG.viewWidth / 2, 312);
    var charted = game.world.sites.filter(function (s) { return s.charted; }).length;
    ctx.fillStyle = '#ffd678';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('Sites charted: ' + charted + ' / ' + game.world.sites.length +
      '   ·   Credits earned: ' + game.creditsEarned + ' cr', CFG.viewWidth / 2, 360);
    ctx.fillStyle = '#cfe0f7';
    ctx.font = '15px monospace';
    ctx.fillText('Press R to fly the Reach again', CFG.viewWidth / 2, 420);
    ctx.textAlign = 'left';
  }

  global.SurveyRender = {
    makeRenderer: makeRenderer,
    clearScreen: clearScreen,
    cameraFor: cameraFor,
    drawStars: drawStars,
    drawPlanet: drawPlanet,
    drawStation: drawStation,
    drawShip: drawShip,
    drawWaypoint: drawWaypoint,
    drawScan: drawScan,
    drawHud: drawHud,
    drawTitle: drawTitle,
    drawEnd: drawEnd
  };
})(typeof window !== 'undefined' ? window : globalThis);
