// The Vela Reach: the star map Starlight Survey plays on.
// Builds the survey sites, the home station and the background stars from a
// seed, so every run with the same seed charts the same sky.
(function (global) {
  'use strict';

  var CFG = global.SurveyConfig;

  // The six places worth reaching. Each has a name, a kind, a survey value
  // in credits, and a one-line field note the log prints when it is charted.
  var SITE_DEFS = [
    { id: 'kelda',   name: 'Kelda Prime',    kind: 'ocean world',  value: 60,
      note: 'Liquid oceans under a thin sky. Kelda Prime is habitable.' },
    { id: 'marrow',  name: 'Marrow Deep',    kind: 'ice moon',     value: 45,
      note: 'Cryovolcanoes venting brine. Marrow Deep hides a warm sea.' },
    { id: 'cinder',  name: 'Cinder Belt',    kind: 'asteroid field', value: 50,
      note: 'Metal-rich rocks, easy to mine. The Cinder Belt pays for itself.' },
    { id: 'halcyon', name: 'Halcyon Wreck',  kind: 'derelict',     value: 80,
      note: 'A colony ship, dead a century. Halcyon Wreck keeps its logs.' },
    { id: 'pale',    name: 'Pale Anomaly',   kind: 'anomaly',      value: 95,
      note: 'A signal that answers back. The Pale Anomaly is not natural.' },
    { id: 'ember',   name: 'Ember Garden',   kind: 'garden world', value: 70,
      note: 'Bioluminescent forests at dusk. Ember Garden is alive.' }
  ];

  function buildWorld(seed) {
    var rng = global.SurveyRng.makeStream(seed);
    var sites = [];
    var placed = [];

    // Spread the sites around the Reach on a loose ring so no two sit on
    // top of each other and the route between them is a real decision.
    for (var i = 0; i < SITE_DEFS.length; i++) {
      var def = SITE_DEFS[i];
      var angle = (i / SITE_DEFS.length) * Math.PI * 2 + rng.range(-0.3, 0.3);
      var dist = rng.range(900, CFG.worldRadius - 500);
      var x = Math.cos(angle) * dist;
      var y = Math.sin(angle) * dist;
      // Nudge apart any pair that landed too close.
      for (var j = 0; j < placed.length; j++) {
        var dx = x - placed[j].x, dy = y - placed[j].y;
        if (dx * dx + dy * dy < 520 * 520) { x += 560; y -= 260; }
      }
      placed.push({ x: x, y: y });
      sites.push({
        id: def.id, name: def.name, kind: def.kind, value: def.value,
        note: def.note, x: x, y: y,
        radius: rng.range(42, 78),
        hue: rng.int(0, 359),
        charted: false, scanProgress: 0
      });
    }

    // Beacon Vela, the home station, sits near the middle of the Reach.
    var station = { name: 'Beacon Vela', x: 0, y: 0, radius: 90 };

    // Background stars: fixed points in the world, drawn as a dim field.
    var stars = [];
    for (var s = 0; s < 420; s++) {
      var a = rng.range(0, Math.PI * 2);
      var r = Math.sqrt(rng.next()) * (CFG.worldRadius + 600);
      stars.push({
        x: Math.cos(a) * r, y: Math.sin(a) * r,
        size: rng.range(0.6, 2.2), twinkle: rng.range(0, Math.PI * 2)
      });
    }

    // A few drifting dust motes near the ship's lanes, for a sense of speed.
    var dust = [];
    for (var d = 0; d < 160; d++) {
      dust.push({
        x: rng.range(-CFG.worldRadius, CFG.worldRadius),
        y: rng.range(-CFG.worldRadius, CFG.worldRadius),
        size: rng.range(1, 2.6)
      });
    }

    return { seed: seed, sites: sites, station: station, stars: stars, dust: dust };
  }

  function distance(ax, ay, bx, by) {
    var dx = ax - bx, dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function nearestSite(world, x, y, maxDist) {
    var best = null, bestD = maxDist;
    for (var i = 0; i < world.sites.length; i++) {
      var site = world.sites[i];
      var d = distance(x, y, site.x, site.y) - site.radius;
      if (d < bestD) { bestD = d; best = site; }
    }
    return best;
  }

  function siteById(world, id) {
    for (var i = 0; i < world.sites.length; i++) {
      if (world.sites[i].id === id) return world.sites[i];
    }
    return null;
  }

  global.SurveyWorld = {
    buildWorld: buildWorld,
    distance: distance,
    nearestSite: nearestSite,
    siteById: siteById,
    siteCount: SITE_DEFS.length
  };
})(typeof window !== 'undefined' ? window : globalThis);
