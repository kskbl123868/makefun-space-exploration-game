// Screenshot staging for Starlight Survey.
// `?shot=start|play|end&seed=N` puts the game into a fixed, readable pose
// so a screenshot shows the game at its best: the title, a mid-flight scan,
// or the mission-complete screen. The same seed always stages the same sky.
(function (global) {
  'use strict';

  // Read one query parameter from the page URL, or null.
  function shotParam(name) {
    try {
      var params = new URLSearchParams(window.location.search);
      var value = params.get(name);
      return value === null ? null : value;
    } catch (e) {
      return null;
    }
  }

  // Stage the game for a screenshot. Returns the shot name, or null when
  // the page was opened normally (then the game just starts at the title).
  function stageShot(game) {
    var shot = shotParam('shot');
    if (!shot) return null;
    var seed = parseInt(shotParam('seed') || '1', 10);
    if (isNaN(seed)) seed = 1;

    if (shot === 'start') {
      game.phase = 'title';
      game.ship.x = 260; game.ship.y = 220;
      game.ship.angle = -Math.PI / 3;
      game.ship.vx = 40; game.ship.vy = 20;
      game.log.push('Beacon Vela: Kestrel cleared for launch.');
      game.log.push('Six sites wait in the dark. Chart them all.');
      return 'start';
    }

    if (shot === 'play') {
      // Mid-flight: two sites already charted, a third being scanned,
      // the log full of discoveries, fuel half spent.
      game.phase = 'playing';
      game.world.sites[0].charted = true;
      game.world.sites[2].charted = true;
      game.credits = 40 + game.world.sites[0].value + game.world.sites[2].value;
      game.creditsEarned = game.world.sites[0].value + game.world.sites[2].value;
      game.ship.fuel = 52;
      game.timeLeft = 301;
      var target = game.world.sites[4];
      game.ship.x = target.x - 260;
      game.ship.y = target.y + 150;
      game.ship.vx = 60; game.ship.vy = -30;
      game.ship.angle = Math.atan2(target.y - game.ship.y, target.x - game.ship.x);
      game.ship.thrusting = true;
      game.waypoint = { x: target.x, y: target.y };
      target.scanProgress = 0.62;
      game.scanTarget = target;
      game.log.push('Charted Kelda Prime — ocean world. +60 cr');
      game.log.push('Charted Cinder Belt — asteroid field. +50 cr');
      game.log.push('Beacon Vela: Pale Anomaly signal is answering back…');
      game.log.push('Scanning Pale Anomaly… hold steady, Kestrel.');
      return 'play';
    }

    if (shot === 'end') {
      // Mission complete: every site charted, the end screen up.
      game.phase = 'won';
      for (var i = 0; i < game.world.sites.length; i++) {
        game.world.sites[i].charted = true;
      }
      game.creditsEarned = 400;
      game.credits = 440;
      game.timeLeft = 96;
      game.endMessage = 'All six sites charted. The Vela Reach is mapped.';
      game.log.push('Charted Ember Garden — garden world. +70 cr');
      game.log.push('Beacon Vela: the Reach is mapped. Well flown, Kestrel.');
      game.ship.x = 180; game.ship.y = -140;
      game.ship.angle = Math.PI / 4;
      return 'end';
    }

    // An unknown ?shot= value stages nothing; warn and play normally.
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('Starlight Survey: unknown shot "' + shot + '", staging nothing.');
    }
    return null;
  }

  global.SurveyShots = { stageShot: stageShot, shotParam: shotParam };
})(typeof window !== 'undefined' ? window : globalThis);
