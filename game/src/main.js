// Starlight Survey: the game loop and the rules that hold it together.
// Phases: title -> playing -> won / lost. Scanning charts sites for
// credits; docking at Beacon Vela refuels for credits; the clock and the
// fuel tank decide whether the Reach gets mapped.
(function (global) {
  'use strict';

  var CFG = global.SurveyConfig;

  function beep(freq, seconds, type) {
    try {
      beep.ctx = beep.ctx || new (window.AudioContext || window.webkitAudioContext)();
      var ctx = beep.ctx;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch (e) {
      // No audio device, or the browser blocked it: the game plays on.
    }
  }

  function newGame(seed) {
    var world = global.SurveyWorld.buildWorld(seed);
    return {
      seed: seed,
      world: world,
      ship: global.SurveyShip.makeShip(),
      phase: 'title',          // 'title' | 'playing' | 'won' | 'lost'
      credits: CFG.startCredits,
      creditsEarned: 0,
      timeLeft: CFG.missionSeconds,
      log: ['Beacon Vela: Kestrel cleared for launch.'],
      waypoint: null,
      scanTarget: null,
      endMessage: '',
      elapsed: 0
    };
  }

  function addLog(game, line) {
    game.log.push(line);
    var max = CFG.logMaxLines || 40;
    if (game.log.length > max) game.log.splice(0, game.log.length - max);
  }

  function chartedCount(game) {
    var n = 0;
    for (var i = 0; i < game.world.sites.length; i++) {
      if (game.world.sites[i].charted) n++;
    }
    return n;
  }

  // Docking: within range of Beacon Vela, F refuels as far as credits allow.
  function tryDock(game) {
    var st = game.world.station;
    var d = global.SurveyWorld.distance(game.ship.x, game.ship.y, st.x, st.y);
    if (d > CFG.dockRadius) {
      addLog(game, 'Too far from Beacon Vela to dock.');
      return;
    }
    var missing = CFG.fuelMax - game.ship.fuel;
    if (missing < 1) {
      addLog(game, 'Tanks already full. Beacon Vela waves you on.');
      return;
    }
    var affordable = Math.floor(game.credits / CFG.refuelCostPerUnit);
    var bought = Math.min(missing, affordable);
    if (bought < 1) {
      addLog(game, 'Not enough credits to refuel. Chart a site first.');
      return;
    }
    game.ship.fuel += bought;
    game.credits -= bought * CFG.refuelCostPerUnit;
    addLog(game, 'Docked at Beacon Vela: +' + bought + ' fuel for ' + bought + ' cr.');
    beep(520, 0.18, 'triangle');
  }

  // One update step while playing.
  function updatePlaying(game, input, dt) {
    game.timeLeft -= dt;
    game.elapsed += dt;

    var controls = global.SurveyInput.readControls(input);
    // S / down arrow is a retro burn: thrust against the current motion.
    if (controls.reverse && game.ship.fuel > 0) {
      var sp = global.SurveyShip.speedOf(game.ship);
      if (sp > 1) {
        var rx = -game.ship.vx / sp, ry = -game.ship.vy / sp;
        game.ship.vx += rx * CFG.thrustAccel * 0.7 * dt;
        game.ship.vy += ry * CFG.thrustAccel * 0.7 * dt;
        game.ship.fuel = Math.max(0, game.ship.fuel - CFG.fuelBurnPerSecond * dt);
        game.ship.thrusting = true;
      }
      controls.thrust = false;
    }
    global.SurveyShip.stepShip(game.ship, controls, dt);

    // Click-to-waypoint: convert the last click from screen to world space.
    if (input.clickScreen) {
      var cam = global.SurveyRender.cameraFor(game.ship);
      game.waypoint = {
        x: input.clickScreen.x + cam.x,
        y: input.clickScreen.y + cam.y
      };
      input.clickScreen = null;
    }

    // Docking on the F press.
    if (input.dockPressed) {
      input.dockPressed = false;
      tryDock(game);
    }

    // Scanning: hold E near an uncharted site to chart it.
    var near = global.SurveyWorld.nearestSite(
      game.world, game.ship.x, game.ship.y, CFG.scanRadius);
    if (near && !near.charted && input.scanHeld && game.ship.fuel > 0) {
      game.scanTarget = near;
      near.scanProgress += dt / CFG.scanSeconds;
      game.ship.fuel = Math.max(0, game.ship.fuel - CFG.fuelScanPerSecond * dt);
      if (near.scanProgress >= 1) {
        near.scanProgress = 0;
        near.charted = true;
        game.credits += near.value;
        game.creditsEarned += near.value;
        game.scanTarget = null;
        addLog(game, 'Charted ' + near.name + ' — ' + near.kind + '. +' + near.value + ' cr');
        addLog(game, near.note);
        beep(880, 0.25, 'sine');
        beep(1320, 0.3, 'sine');
        if (chartedCount(game) === game.world.sites.length) {
          game.phase = 'won';
          game.endMessage = 'All six sites charted. The Vela Reach is mapped.';
          addLog(game, 'Beacon Vela: the Reach is mapped. Well flown, Kestrel.');
          return;
        }
      }
    } else {
      if (game.scanTarget) game.scanTarget.scanProgress = 0;
      game.scanTarget = null;
    }

    // End conditions.
    if (game.timeLeft <= 0) {
      game.phase = 'lost';
      game.endMessage = 'The mission clock ran out with ' +
        (game.world.sites.length - chartedCount(game)) + ' site(s) uncharted.';
      addLog(game, 'Mission clock expired. Beacon Vela recalls the Kestrel.');
      return;
    }
    if (global.SurveyShip.isStranded(game.ship)) {
      var st2 = game.world.station;
      var dd = global.SurveyWorld.distance(game.ship.x, game.ship.y, st2.x, st2.y);
      if (dd > CFG.dockRadius) {
        game.phase = 'lost';
        game.endMessage = 'Out of fuel, adrift in the dark. The Reach keeps its secrets.';
        addLog(game, 'Kestrel is stranded. A rescue tug is on its way.');
        return;
      }
    }
  }

  function draw(game, renderer, time) {
    var R = global.SurveyRender;
    R.clearScreen(renderer, time);
    var cam = R.cameraFor(game.ship);
    R.drawStars(renderer, game.world, cam, time);
    R.drawStation(renderer, game.world.station, cam, time);
    for (var i = 0; i < game.world.sites.length; i++) {
      R.drawPlanet(renderer, game.world.sites[i], cam, time);
    }
    R.drawWaypoint(renderer, game.waypoint, game.ship, cam);
    if (game.scanTarget) R.drawScan(renderer, game.scanTarget, cam);
    R.drawShip(renderer, game.ship, cam);
    R.drawHud(renderer, game);
    if (game.phase === 'title') R.drawTitle(renderer, game);
    if (game.phase === 'won' || game.phase === 'lost') R.drawEnd(renderer, game);
  }

  function start() {
    var canvas = document.getElementById('game');
    var renderer = global.SurveyRender.makeRenderer(canvas);
    var input = global.SurveyInput.makeInput(canvas);

    var seedParam = null;
    try {
      seedParam = new URLSearchParams(window.location.search).get('seed');
    } catch (e) { /* plain start */ }
    var seed = seedParam ? (parseInt(seedParam, 10) || 1) : 1;

    var game = newGame(seed);
    var staged = global.SurveyShots.stageShot(game);
    var last = performance.now();

    // In a staged screenshot the scene is drawn once and held still.
    if (staged) {
      draw(game, renderer, 1.2);
      return;
    }

    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      var time = now / 1000;

      if (input.restartPressed) {
        input.restartPressed = false;
        game = newGame(seed);
      }

      if (game.phase === 'title') {
        var c = global.SurveyInput.readControls(input);
        if (c.thrust || input.clickScreen) {
          game.phase = 'playing';
          addLog(game, 'Kestrel away. Good hunting, surveyor.');
          input.clickScreen = null;
        }
        // Gentle idle drift on the title screen.
        game.ship.angle += 0.1 * dt;
      } else if (game.phase === 'playing') {
        updatePlaying(game, input, dt);
      }

      draw(game, renderer, time);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Expose the rules for headless play-testing in Node.
  global.SurveyGame = {
    newGame: newGame,
    updatePlaying: updatePlaying,
    chartedCount: chartedCount,
    tryDock: tryDock,
    addLog: addLog,
    start: start
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', start);
  }
})(typeof window !== 'undefined' ? window : globalThis);
