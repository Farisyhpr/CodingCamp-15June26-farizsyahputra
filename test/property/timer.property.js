// Feature: todo-life-dashboard — Property tests for TimerModule
// Property 7: Timer MM:SS display format is always correct

(function () {
  'use strict';

  // Guard: skip all property tests if fast-check is unavailable (stub detected).
  if (!window.fc || window.fc.__stub__) {
    describe('Timer property tests (SKIPPED — fast-check not loaded)', function () {
      it('skipped: fast-check bundle not available', function () {
        // SKIP — replace test/lib/fast-check.min.js with the real bundle to run these tests.
      });
    });
    return;
  }

  // ── Property 7: Timer MM:SS display format is always correct ──────────────
  // Feature: todo-life-dashboard, Property 7: Timer MM:SS display format
  // Validates: Requirements 3.6
  describe('Property 7 — formatMMSS output is always a valid MM:SS string', function () {
    it('result always contains exactly one colon', function () {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 7200 }), function (seconds) {
          var result = formatMMSS(seconds);
          var colonCount = (result.match(/:/g) || []).length;
          return colonCount === 1;
        }),
        { numRuns: 200 }
      );
    });

    it('seconds part is always exactly 2 digits', function () {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 7200 }), function (seconds) {
          var result = formatMMSS(seconds);
          var secsPart = result.split(':')[1];
          return secsPart !== undefined && secsPart.length === 2 && /^\d{2}$/.test(secsPart);
        }),
        { numRuns: 200 }
      );
    });

    it('minutes part is at least 2 digits', function () {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 7200 }), function (seconds) {
          var result = formatMMSS(seconds);
          var minsPart = result.split(':')[0];
          return minsPart !== undefined && minsPart.length >= 2 && /^\d+$/.test(minsPart);
        }),
        { numRuns: 200 }
      );
    });

    it('seconds part equals seconds % 60', function () {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 7200 }), function (seconds) {
          var result = formatMMSS(seconds);
          var secsPart = parseInt(result.split(':')[1], 10);
          return secsPart === seconds % 60;
        }),
        { numRuns: 200 }
      );
    });

    it('minutes part equals Math.floor(seconds / 60)', function () {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 7200 }), function (seconds) {
          var result = formatMMSS(seconds);
          var minsPart = parseInt(result.split(':')[0], 10);
          return minsPart === Math.floor(seconds / 60);
        }),
        { numRuns: 200 }
      );
    });

    it('result is always a non-empty string', function () {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 7200 }), function (seconds) {
          var result = formatMMSS(seconds);
          return typeof result === 'string' && result.length > 0;
        }),
        { numRuns: 200 }
      );
    });
  });

}());
