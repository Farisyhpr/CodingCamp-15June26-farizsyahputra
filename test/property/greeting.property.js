// Feature: todo-life-dashboard — Property tests for GreetingModule helpers
// Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6

(function () {
  'use strict';

  // Guard: skip all property tests if fast-check is unavailable (stub detected).
  if (!window.fc || window.fc.__stub__) {
    describe('Greeting property tests (SKIPPED — fast-check not loaded)', function () {
      it('skipped: fast-check bundle not available', function () {
        // SKIP — replace test/lib/fast-check.min.js with the real bundle to run these tests.
      });
    });
    return;
  }

  // ── Property 1: Greeting text covers all hours without gaps ───────────────
  // Feature: todo-life-dashboard, Property 1: Greeting text covers all hours without gaps
  // Validates: Requirements 1.3, 1.4, 1.5, 1.6
  describe('Property 1 — getGreetingText covers all hours without gaps', function () {
    it('every integer hour [0, 23] maps to exactly one valid greeting', function () {
      var validGreetings = ['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night'];

      fc.assert(
        fc.property(fc.integer({ min: 0, max: 23 }), function (hour) {
          var greeting = getGreetingText(hour);
          // Must be one of the four valid values
          return validGreetings.indexOf(greeting) !== -1;
        }),
        { numRuns: 100 }
      );
    });

    it('boundary 04→05 switches from Good Night to Good Morning', function () {
      fc.assert(
        fc.property(fc.constant(4), function (h) {
          return getGreetingText(h) === 'Good Night';
        })
      );
      fc.assert(
        fc.property(fc.constant(5), function (h) {
          return getGreetingText(h) === 'Good Morning';
        })
      );
    });

    it('boundary 11→12 switches from Good Morning to Good Afternoon', function () {
      fc.assert(
        fc.property(fc.constant(11), function (h) {
          return getGreetingText(h) === 'Good Morning';
        })
      );
      fc.assert(
        fc.property(fc.constant(12), function (h) {
          return getGreetingText(h) === 'Good Afternoon';
        })
      );
    });

    it('boundary 17→18 switches from Good Afternoon to Good Evening', function () {
      fc.assert(
        fc.property(fc.constant(17), function (h) {
          return getGreetingText(h) === 'Good Afternoon';
        })
      );
      fc.assert(
        fc.property(fc.constant(18), function (h) {
          return getGreetingText(h) === 'Good Evening';
        })
      );
    });

    it('boundary 20→21 switches from Good Evening to Good Night', function () {
      fc.assert(
        fc.property(fc.constant(20), function (h) {
          return getGreetingText(h) === 'Good Evening';
        })
      );
      fc.assert(
        fc.property(fc.constant(21), function (h) {
          return getGreetingText(h) === 'Good Night';
        })
      );
    });
  });

  // ── Property 2: Time formatting is correct and consistent ─────────────────
  // Feature: todo-life-dashboard, Property 2: Time formatting is correct and consistent
  // Validates: Requirements 1.1
  describe('Property 2 — formatTime is correct and consistent', function () {
    /** Arbitrary Date built from explicit h/m/s components. */
    var arbDate = fc.record({
      h: fc.integer({ min: 0, max: 23 }),
      m: fc.integer({ min: 0, max: 59 }),
      s: fc.integer({ min: 0, max: 59 }),
    }).map(function (t) {
      return { date: new Date(2025, 0, 1, t.h, t.m, t.s), h: t.h, m: t.m, s: t.s };
    });

    it('result matches /^\\d{2}:\\d{2}:\\d{2}$/', function () {
      fc.assert(
        fc.property(arbDate, function (t) {
          return /^\d{2}:\d{2}:\d{2}$/.test(formatTime(t.date));
        }),
        { numRuns: 100 }
      );
    });

    it('hours segment equals getHours() zero-padded', function () {
      fc.assert(
        fc.property(arbDate, function (t) {
          var parts = formatTime(t.date).split(':');
          return parseInt(parts[0], 10) === t.h && parts[0].length === 2;
        }),
        { numRuns: 100 }
      );
    });

    it('minutes segment equals getMinutes() zero-padded', function () {
      fc.assert(
        fc.property(arbDate, function (t) {
          var parts = formatTime(t.date).split(':');
          return parseInt(parts[1], 10) === t.m && parts[1].length === 2;
        }),
        { numRuns: 100 }
      );
    });

    it('seconds segment equals getSeconds() zero-padded', function () {
      fc.assert(
        fc.property(arbDate, function (t) {
          var parts = formatTime(t.date).split(':');
          return parseInt(parts[2], 10) === t.s && parts[2].length === 2;
        }),
        { numRuns: 100 }
      );
    });
  });

  // ── Property 3: Date formatting is correct and consistent ─────────────────
  // Feature: todo-life-dashboard, Property 3: Date formatting is correct and consistent
  // Validates: Requirements 1.2
  describe('Property 3 — formatDate is correct and consistent', function () {
    var DAYS_ARR = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var MONTHS_ARR = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];

    /** Arbitrary Date: year 2000–2099, any month, day 1–28 (safe for all months). */
    var arbDate = fc.record({
      year:  fc.integer({ min: 2000, max: 2099 }),
      month: fc.integer({ min: 0, max: 11 }),
      day:   fc.integer({ min: 1, max: 28 }),
    }).map(function (t) {
      return new Date(t.year, t.month, t.day);
    });

    it('result matches "Weekday, DD Month YYYY" pattern', function () {
      fc.assert(
        fc.property(arbDate, function (d) {
          return /^[A-Za-z]+, \d{2} [A-Za-z]+ \d{4}$/.test(formatDate(d));
        }),
        { numRuns: 100 }
      );
    });

    it('weekday matches getDay()', function () {
      fc.assert(
        fc.property(arbDate, function (d) {
          var parts = formatDate(d).split(', ');
          return parts[0] === DAYS_ARR[d.getDay()];
        }),
        { numRuns: 100 }
      );
    });

    it('day-of-month is zero-padded and matches getDate()', function () {
      fc.assert(
        fc.property(arbDate, function (d) {
          var rest = formatDate(d).split(', ')[1]; // "DD Month YYYY"
          var dayStr = rest.split(' ')[0];
          return dayStr.length === 2 && parseInt(dayStr, 10) === d.getDate();
        }),
        { numRuns: 100 }
      );
    });

    it('month name matches getMonth()', function () {
      fc.assert(
        fc.property(arbDate, function (d) {
          var rest = formatDate(d).split(', ')[1]; // "DD Month YYYY"
          var monthStr = rest.split(' ')[1];
          return monthStr === MONTHS_ARR[d.getMonth()];
        }),
        { numRuns: 100 }
      );
    });

    it('year matches getFullYear()', function () {
      fc.assert(
        fc.property(arbDate, function (d) {
          var rest = formatDate(d).split(', ')[1]; // "DD Month YYYY"
          var yearStr = rest.split(' ')[2];
          return parseInt(yearStr, 10) === d.getFullYear();
        }),
        { numRuns: 100 }
      );
    });
  });

}());
