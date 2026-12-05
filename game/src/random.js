// Seeded random numbers for Starlight Survey.
// One small deterministic generator so a seed always builds the same Reach.
(function (global) {
  'use strict';

  // mulberry32: a tiny 32-bit seeded PRNG.
  function makeRng(seed) {
    var state = (seed >>> 0) || 1;
    return function next() {
      state = (state + 0x6D2B79F5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Build a helper object around one stream: range, pick, ints.
  function makeStream(seed) {
    var next = makeRng(seed);
    return {
      next: next,
      range: function (lo, hi) { return lo + next() * (hi - lo); },
      int: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (items) { return items[Math.floor(next() * items.length)]; },
      chance: function (p) { return next() < p; },
      // Fisher-Yates shuffle of a copy, driven by this stream.
      shuffled: function (items) {
        var copy = items.slice();
        for (var i = copy.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1));
          var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
        }
        return copy;
      }
    };
  }

  global.SurveyRng = { makeRng: makeRng, makeStream: makeStream };
})(typeof window !== 'undefined' ? window : globalThis);
