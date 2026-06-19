// Feature: todo-life-dashboard — Unit tests for ThemeModule
// Tests: apply (light/dark), toggle, init, localStorage fallback

// ── Inline minimal implementations mirroring app.js ──────────────────────────
// We re-implement StorageModule and ThemeModule inline so tests run in the
// browser test runner without loading the full app.js (which calls
// DOMContentLoaded and would need real DOM elements for other modules).

(function () {
  'use strict';

  // ── Minimal in-memory StorageModule stand-in ────────────────────────────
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
      _store: store,
      _makeUnavailable: function () { _available = false; },
    };
  }

  // ── ThemeModule factory (takes a storage + body stand-in) ───────────────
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

  // ── Fake classList ───────────────────────────────────────────────────────
  function fakeBody() {
    var classes = new Set();
    return {
      classList: {
        add: function (c) { classes.add(c); },
        remove: function (c) { classes.delete(c); },
        contains: function (c) { return classes.has(c); },
      },
      _classes: classes,
    };
  }

  // ════════════════════════════════════════════════════════════════════════
  describe('ThemeModule — apply()', function () {

    it('apply("dark") adds the "dark" class to body', function () {
      var body = fakeBody();
      var storage = makeStorage();
      var theme = makeTheme(storage, body);
      theme.apply('dark');
      assert.ok(body.classList.contains('dark'), 'body should have class dark');
    });

    it('apply("light") removes the "dark" class from body', function () {
      var body = fakeBody();
      body.classList.add('dark'); // start dark
      var storage = makeStorage();
      var theme = makeTheme(storage, body);
      theme.apply('light');
      assert.ok(!body.classList.contains('dark'), 'body should not have class dark');
    });

    it('apply("dark") persists "dark" to storage', function () {
      var body = fakeBody();
      var storage = makeStorage();
      var theme = makeTheme(storage, body);
      theme.apply('dark');
      assert.equal(storage.get(storage.KEYS.THEME), 'dark', 'storage should hold "dark"');
    });

    it('apply("light") persists "light" to storage', function () {
      var body = fakeBody();
      var storage = makeStorage();
      var theme = makeTheme(storage, body);
      theme.apply('light');
      assert.equal(storage.get(storage.KEYS.THEME), 'light', 'storage should hold "light"');
    });

    it('apply with invalid value falls back to "light"', function () {
      var body = fakeBody();
      var storage = makeStorage();
      var theme = makeTheme(storage, body);
      theme.apply('banana'); // invalid
      assert.ok(!body.classList.contains('dark'), 'body should not have dark class for invalid theme');
      assert.equal(storage.get(storage.KEYS.THEME), 'light', 'storage should hold "light" for invalid theme');
    });

  });

  // ════════════════════════════════════════════════════════════════════════
  describe('ThemeModule — toggle()', function () {

    it('toggle() flips from "light" to "dark"', function () {
      var body = fakeBody();
      var storage = makeStorage({ dashboard_theme: JSON.stringify('light') });
      var theme = makeTheme(storage, body);
      theme.toggle();
      assert.ok(body.classList.contains('dark'), 'should be dark after toggling from light');
      assert.equal(storage.get(storage.KEYS.THEME), 'dark');
    });

    it('toggle() flips from "dark" to "light"', function () {
      var body = fakeBody();
      var storage = makeStorage({ dashboard_theme: JSON.stringify('dark') });
      var theme = makeTheme(storage, body);
      theme.toggle();
      assert.ok(!body.classList.contains('dark'), 'should be light after toggling from dark');
      assert.equal(storage.get(storage.KEYS.THEME), 'light');
    });

    it('toggle() called twice restores original theme', function () {
      var body = fakeBody();
      var storage = makeStorage({ dashboard_theme: JSON.stringify('dark') });
      var theme = makeTheme(storage, body);
      theme.toggle(); // → light
      theme.toggle(); // → dark
      assert.ok(body.classList.contains('dark'), 'should be dark after two toggles');
      assert.equal(storage.get(storage.KEYS.THEME), 'dark');
    });

    it('toggle() with no stored value defaults then flips (null → "light" → "dark")', function () {
      var body = fakeBody();
      var storage = makeStorage(); // no stored theme
      var theme = makeTheme(storage, body);
      theme.toggle(); // null treated as not-dark → flips to dark
      assert.ok(body.classList.contains('dark'));
      assert.equal(storage.get(storage.KEYS.THEME), 'dark');
    });

  });

  // ════════════════════════════════════════════════════════════════════════
  describe('ThemeModule — init()', function () {

    it('init() with "dark" in storage applies dark theme', function () {
      var body = fakeBody();
      var storage = makeStorage({ dashboard_theme: JSON.stringify('dark') });
      var theme = makeTheme(storage, body);
      theme.init();
      assert.ok(body.classList.contains('dark'));
    });

    it('init() with "light" in storage applies light theme', function () {
      var body = fakeBody();
      body.classList.add('dark'); // pre-dark to ensure it is removed
      var storage = makeStorage({ dashboard_theme: JSON.stringify('light') });
      var theme = makeTheme(storage, body);
      theme.init();
      assert.ok(!body.classList.contains('dark'));
    });

    it('init() with no stored theme defaults to light (req 9.5)', function () {
      var body = fakeBody();
      var storage = makeStorage(); // empty storage
      var theme = makeTheme(storage, body);
      theme.init();
      assert.ok(!body.classList.contains('dark'), 'default should be light');
    });

    it('init() with invalid stored value falls back to light (req 9.6)', function () {
      var body = fakeBody();
      var storage = makeStorage({ dashboard_theme: JSON.stringify('purple') });
      var theme = makeTheme(storage, body);
      theme.init();
      assert.ok(!body.classList.contains('dark'), 'invalid value should fall back to light');
    });

    it('init() when storage is unavailable falls back to light (req 9.6)', function () {
      var body = fakeBody();
      var storage = makeStorage();
      storage._makeUnavailable();
      var theme = makeTheme(storage, body);
      theme.init(); // storage.get returns null → defaults to light
      assert.ok(!body.classList.contains('dark'), 'unavailable storage should fall back to light');
    });

  });

}());
