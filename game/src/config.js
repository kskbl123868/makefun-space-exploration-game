// Tunable constants for Starlight Survey. One place for every number the
// game balances on, so a tweak never means hunting through the code.
(function (global) {
  'use strict';

  var CONFIG = {
    // Canvas the game is laid out for.
    viewWidth: 1280,
    viewHeight: 800,

    // The Reach itself, in world units.
    worldRadius: 3400,

    // Mission clock, in seconds.
    missionSeconds: 480,

    // Ship handling.
    thrustAccel: 150,        // world units per second squared
    maxSpeed: 340,
    dragPerSecond: 0.12,     // gentle drift decay, keeps the ship floaty
    turnRate: 3.4,           // radians per second while steering

    // Fuel: 100 units at launch. Thrust burns it; scanning sips it.
    fuelMax: 100,
    fuelBurnPerSecond: 3.2,  // while any thruster is firing
    fuelScanPerSecond: 0.6,  // while a scan is running

    // Credits and the station economy.
    startCredits: 40,
    refuelCostPerUnit: 1,    // 1 credit per fuel unit at Beacon Vela
    dockRadius: 150,         // distance from the station to dock

    // Scanning.
    scanRadius: 190,         // how close a site must be to scan
    scanSeconds: 3.0,        // hold E this long to chart a site

    // Waypoint guidance.
    waypointMaxDistance: 2600,

    // Discovery log keeps only the newest lines.
    logMaxLines: 40
  };

  global.SurveyConfig = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
