// The survey ship Kestrel: position, velocity, heading and fuel.
// Thrust is Newtonian — the ship keeps drifting when you let go — and every
// burn costs fuel, so a route is a decision, not a straight line.
(function (global) {
  'use strict';

  var CFG = global.SurveyConfig;

  function makeShip() {
    return {
      x: 140, y: 120,           // launch point, just off Beacon Vela
      vx: 0, vy: 0,
      angle: -Math.PI / 2,      // nose up
      fuel: CFG.fuelMax,
      thrusting: false,
      turning: 0
    };
  }

  function speedOf(ship) {
    return Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  }

  // One physics step. `controls` is { thrust, turn } from input.
  // Returns the fuel burned this step so the game can show it.
  function stepShip(ship, controls, dt) {
    var burned = 0;
    ship.thrusting = false;
    ship.turning = 0;

    if (controls.turn !== 0) {
      ship.angle += controls.turn * CFG.turnRate * dt;
      ship.turning = controls.turn;
    }

    if (controls.thrust && ship.fuel > 0) {
      var ax = Math.cos(ship.angle) * CFG.thrustAccel;
      var ay = Math.sin(ship.angle) * CFG.thrustAccel;
      ship.vx += ax * dt;
      ship.vy += ay * dt;
      ship.fuel = Math.max(0, ship.fuel - CFG.fuelBurnPerSecond * dt);
      burned = CFG.fuelBurnPerSecond * dt;
      ship.thrusting = true;
    }

    // Cap speed, then let drag bleed a little of it away each second.
    var speed = speedOf(ship);
    if (speed > CFG.maxSpeed) {
      ship.vx *= CFG.maxSpeed / speed;
      ship.vy *= CFG.maxSpeed / speed;
    }
    var drag = Math.max(0, 1 - CFG.dragPerSecond * dt);
    ship.vx *= drag;
    ship.vy *= drag;

    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;

    // The Reach has an edge: bounce softly off it instead of flying away.
    var r = Math.sqrt(ship.x * ship.x + ship.y * ship.y);
    if (r > CFG.worldRadius) {
      var nx = ship.x / r, ny = ship.y / r;
      ship.x = nx * CFG.worldRadius;
      ship.y = ny * CFG.worldRadius;
      var dot = ship.vx * nx + ship.vy * ny;
      if (dot > 0) { ship.vx -= 2 * dot * nx; ship.vy -= 2 * dot * ny; }
    }

    return burned;
  }

  // Fuel as a 0..1 fraction, for gauges and warnings.
  function fuelFraction(ship) {
    return Math.max(0, Math.min(1, ship.fuel / CFG.fuelMax));
  }

  // True when the ship is effectively out of fuel and barely moving.
  function isStranded(ship) {
    return ship.fuel <= 0 && speedOf(ship) < 8;
  }

  global.SurveyShip = {
    makeShip: makeShip,
    stepShip: stepShip,
    speedOf: speedOf,
    fuelFraction: fuelFraction,
    isStranded: isStranded
  };
})(typeof window !== 'undefined' ? window : globalThis);
