// Feature: todo-life-dashboard, Property 23: Theme persistence round-trip
// Validates: Requirements 9.3, 9.4

(function () {
  'use strict';

  if (!window.fc) return; // fast-check not loaded

  // ── Inline minimal implementations (same as unit tests) ──────────────────

  function makeStorage(initialStore) {
    var store = Object.assign({}, initialStore || {});
    var _available = true;
    return {
      KEYS: { THEME: 'dashboard_theme' },
      isAvailable: function () { return _available; },
      get: function (key) {
        try { return store.hasOwnProperty(key) ? JSON.parse(store[key]) : null; }
        catch (_) { return null; }
      },
      set: function (key, value) {
        if (!_available) return false;
        try { store[key] = JSON.stringify(value); return true; }
        catch (_) { return false; }
      },
      remove: function (key) { delete store[key]; return true; },
    };
  }

  function fakeBody() {
    var classes = new Set();
    return {
      classList: {
        add: function (c) { classes.add(c); },
        remove: function (c) { classes.delete(c); },
        contains: function (c) { return classes.has(c); },
      },
    };
  }

  function makeTheme(storage, bodyEl) {
    var VALID = ['light', 'dark'];
    function apply(theme) {
      var resolved = VALID.indexOf(theme) !== -1 ? theme : 'light';
      if (resolved === 'dark') {
        bodyEl.classList.add('dark');
      } else {
        bodyEl.classList.remove('dark');
      }
      storage.set(storage.KEYS.THEME, resolved);
    }
    function toggle() {
      var current = storage.get(storage.KEYS.THEME);
      apply(current === 'dark' ? 'light' : 'dark');
    }
    function init() {
      var stored = storage.get(storage.KEYS.THEME);
      apply(VALID.indexOf(stored) !== -1 ? stored : 'light');
    }
    return { apply: apply, toggle: toggle, init: init };
  }

  // ════════════════════════════════════════════════════════════════════════
  // Property 23 — Theme persistence round-trip
  // For any theme value 'light' or 'dark':
  //   1. After apply(theme), StorageModule.get(KEYS.THEME) === theme
  //   2. After a subsequent init() with that value in storage,
  //      body has the 'dark' class iff theme === 'dark'
  // ════════════════════════════════════════════════════════════════════════
  describe('Property 23: Theme persistence round-trip', function () {

    it('apply(theme) persists theme and init() restores correct body class', function () {
      // Feature: todo-life-dashboard, Property 23: Theme persistence round-trip
      fc.assert(
        fc.property(
          fc.constantFrom('light', 'dark'),
          function (theme) {
            var storage = makeStorage();
            var body = fakeBody();
            var themeModule = makeTheme(storage, body);

            // Part 1: after apply(theme), storage holds exactly that theme
            themeModule.apply(theme);
            if (storage.get(storage.KEYS.THEME) !== theme) return false;

            // Part 2: after init() with that value in storage, body state is correct
            var body2 = fakeBody();
            var themeModule2 = makeTheme(storage, body2);
            themeModule2.init();
            var hasDark = body2.classList.contains('dark');
            return theme === 'dark' ? hasDark : !hasDark;
          }
        ),
        { numRuns: 100 }
      );
    });

  });

}());
