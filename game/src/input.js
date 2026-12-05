// Keyboard and mouse input for Starlight Survey.
// Tracks held keys, turns them into thrust/turn controls, and converts a
// mouse click on the canvas into a world-space waypoint target.
(function (global) {
  'use strict';

  function makeInput(canvas) {
    var keys = {};
    var input = {
      keys: keys,
      waypoint: null,          // { x, y } in world space, or null
      waypointSetAt: 0,
      scanHeld: false,
      dockPressed: false,
      restartPressed: false
    };

    function keyName(e) {
      return (e.key || '').toLowerCase();
    }

    window.addEventListener('keydown', function (e) {
      var k = keyName(e);
      if (k === ' ' || k.indexOf('arrow') === 0) e.preventDefault();
      if (!keys[k]) {
        if (k === 'f') input.dockPressed = true;
        if (k === 'r') input.restartPressed = true;
      }
      keys[k] = true;
      input.scanHeld = !!keys['e'];
    });
    window.addEventListener('keyup', function (e) {
      keys[keyName(e)] = false;
      input.scanHeld = !!keys['e'];
    });
    window.addEventListener('blur', function () {
      for (var k in keys) keys[k] = false;
      input.scanHeld = false;
    });

    // Click the star map to set a waypoint; click again elsewhere to move it.
    canvas.addEventListener('mousedown', function (e) {
      var rect = canvas.getBoundingClientRect();
      input.clickScreen = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
      input.waypointSetAt = Date.now();
    });

    return input;
  }

  // Read the current frame's controls from held keys.
  function readControls(input) {
    var turn = 0;
    if (input.keys['a'] || input.keys['arrowleft']) turn -= 1;
    if (input.keys['d'] || input.keys['arrowright']) turn += 1;
    var thrust = !!(input.keys['w'] || input.keys['arrowup'] ||
      input.keys['s'] || input.keys['arrowdown']);
    // S / down arrow is a brake burn: thrust backwards along the nose.
    var reverse = !!(input.keys['s'] || input.keys['arrowdown']);
    return { thrust: thrust, turn: turn, reverse: reverse };
  }

  global.SurveyInput = { makeInput: makeInput, readControls: readControls };
})(typeof window !== 'undefined' ? window : globalThis);
