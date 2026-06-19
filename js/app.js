// js/app.js — To-Do List Life Dashboard
// All application modules will be wired in the DOMContentLoaded callback below.

// ─── StorageModule ────────────────────────────────────────────────────────────
const StorageModule = (function () {
  'use strict';

  /** Sentinel key used to probe localStorage availability. */
  const SENTINEL_KEY = '__storage_test__';

  /**
   * KEYS — canonical localStorage key names shared across all modules.
   * @type {{ USER_NAME: string, POMODORO_DURATION: string, TASKS: string, LINKS: string, THEME: string }}
   */
  const KEYS = {
    USER_NAME: 'dashboard_userName',
    POMODORO_DURATION: 'dashboard_pomodoroDuration',
    TASKS: 'dashboard_tasks',
    LINKS: 'dashboard_links',
    THEME: 'dashboard_theme',
  };

  /**
   * isAvailable — tests localStorage by performing a sentinel write/read/delete
   * round-trip.
   * @returns {boolean} true if localStorage is readable and writable.
   */
  function isAvailable() {
    try {
      window.localStorage.setItem(SENTINEL_KEY, '1');
      const val = window.localStorage.getItem(SENTINEL_KEY);
      window.localStorage.removeItem(SENTINEL_KEY);
      return val === '1';
    } catch (_e) {
      return false;
    }
  }

  /**
   * get — reads and JSON-parses the value stored under `key`.
   * @param {string} key
   * @returns {*|null} parsed value, or null if missing or on any error.
   */
  function get(key) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw);
    } catch (_e) {
      return null;
    }
  }

  /**
   * set — JSON-serialises `value` and stores it under `key`.
   * @param {string} key
   * @param {*} value
   * @returns {boolean} true on success, false on any error.
   */
  function set(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_e) {
      return false;
    }
  }

  /**
   * remove — deletes the entry stored under `key`.
   * @param {string} key
   * @returns {boolean} true on success, false on any error.
   */
  function remove(key) {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (_e) {
      return false;
    }
  }

  return { isAvailable, get, set, remove, KEYS };
})();

// ─── ThemeModule ─────────────────────────────────────────────────────────────
const ThemeModule = (function () {
  'use strict';

  const VALID_THEMES = ['light', 'dark'];

  /**
   * apply — sets the active theme on <body> and persists it.
   * Adds the `dark` CSS class for the dark theme; removes it for light.
   * @param {'light'|'dark'} theme
   */
  function apply(theme) {
    const resolved = VALID_THEMES.includes(theme) ? theme : 'light';
    if (resolved === 'dark') {
      document.body.classList.add('dark');
    } else {
      document.body.classList.remove('dark');
    }
    StorageModule.set(StorageModule.KEYS.THEME, resolved);
  }

  /**
   * toggle — flips the current theme between 'light' and 'dark'.
   */
  function toggle() {
    const current = StorageModule.get(StorageModule.KEYS.THEME);
    const next = current === 'dark' ? 'light' : 'dark';
    apply(next);
  }

  /**
   * init — reads the stored theme (defaults to 'light' on any invalid/absent
   * value) and applies it; also wires the theme-toggle button click event.
   */
  function init() {
    const stored = StorageModule.get(StorageModule.KEYS.THEME);
    const theme = VALID_THEMES.includes(stored) ? stored : 'light';
    apply(theme);

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', toggle);
    }
  }

  return { apply, toggle, init };
})();

// ─── Greeting helpers ─────────────────────────────────────────────────────────

/** Day and month name arrays for locale-independent date formatting. */
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * formatTime — converts a Date to a zero-padded 24-hour time string.
 * @param {Date} date
 * @returns {string} "HH:MM:SS"
 */
function formatTime(date) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return hh + ':' + mm + ':' + ss;
}

/**
 * formatDate — converts a Date to a locale-independent readable date string.
 * @param {Date} date
 * @returns {string} "Weekday, DD Month YYYY"  e.g. "Monday, 16 June 2025"
 */
function formatDate(date) {
  const weekday = DAYS[date.getDay()];
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return weekday + ', ' + day + ' ' + month + ' ' + year;
}

/**
 * formatMMSS — converts an integer seconds value to a zero-padded "MM:SS" string.
 * Pure function with no side effects.
 * @param {number} seconds  integer in [0, 7200]
 * @returns {string} e.g. 90 → "01:30", 0 → "00:00", 7200 → "120:00"
 */
function formatMMSS(seconds) {
  var mins = Math.floor(seconds / 60);
  var secs = seconds % 60;
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

/**
 * getGreetingText — maps the current hour to a contextual greeting phrase.
 * Ranges:
 *   00–04 → "Good Night"
 *   05–11 → "Good Morning"
 *   12–17 → "Good Afternoon"
 *   18–20 → "Good Evening"
 *   21–23 → "Good Night"
 * @param {number} hour  integer in [0, 23]
 * @returns {string}
 */
function getGreetingText(hour) {
  if (hour >= 5 && hour <= 11) return 'Good Morning';
  if (hour >= 12 && hour <= 17) return 'Good Afternoon';
  if (hour >= 18 && hour <= 20) return 'Good Evening';
  return 'Good Night'; // covers 0–4 and 21–23
}

// ─── GreetingModule ───────────────────────────────────────────────────────────
const GreetingModule = (function () {
  'use strict';

  /** Maximum allowed length for a stored user name (Req 2.1, 2.5). */
  const MAX_NAME_LENGTH = 50;

  // ── DOM element references (resolved once in init) ────────────────────────
  let _elTime  = null;  // #greeting-time
  let _elDate  = null;  // #greeting-date
  let _elText  = null;  // #greeting-text
  let _elInput = null;  // #name-input
  let _elError = null;  // #name-error
  let _elForm  = null;  // #name-form

  // ── Internal state ────────────────────────────────────────────────────────
  /** The currently active user name (empty string = no name set). */
  let _userName = '';

  // ─────────────────────────────────────────────────────────────────────────
  // Private helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _setError — displays an inline validation message in the name form.
   * Pass an empty string to clear the error.
   * @param {string} msg
   */
  function _setError(msg) {
    if (_elError) {
      _elError.textContent = msg;
    }
  }

  /**
   * _buildGreeting — composes the full greeting string from the current hour
   * and the active user name.
   * - With name: "Good Morning, Alex"
   * - Without:   "Good Morning"
   * Per Req 1.7 the display truncates the stored name to 50 chars; since we
   * already validate on save, the stored value will never exceed 50 chars in
   * practice, but we apply the truncation defensively.
   * @param {Date} date
   * @returns {string}
   */
  function _buildGreeting(date) {
    const phrase = getGreetingText(date.getHours());
    if (!_userName) return phrase;
    const displayName = _userName.slice(0, MAX_NAME_LENGTH);
    return phrase + ', ' + displayName;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _tick — called every second by setInterval
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _tick — reads the current time, updates the three greeting DOM elements.
   * Req 1.1: time updated every second in HH:MM:SS format.
   * Req 1.2: date displayed in "Weekday, DD Month YYYY" format.
   * Req 1.7/1.8: greeting includes name suffix when name is saved.
   */
  function _tick() {
    const now = new Date();
    if (_elTime) _elTime.textContent = formatTime(now);
    if (_elDate) _elDate.textContent = formatDate(now);
    if (_elText) _elText.textContent = _buildGreeting(now);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // setUserName — validate, persist, and update greeting
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * setUserName — validates `name`, then either saves it to storage and
   * refreshes the greeting, or clears the saved name (empty string), or
   * rejects the input with an inline error (> 50 chars).
   * Req 2.2: non-empty ≤50 chars → save + display.
   * Req 2.3: empty string → remove from storage + display without suffix.
   * Req 2.5: > 50 chars → reject with inline error message.
   * Req 2.6: storage errors are swallowed silently.
   * @param {string} name
   */
  function setUserName(name) {
    // Clear any previous error when the user submits again.
    _setError('');

    const trimmed = typeof name === 'string' ? name.trim() : '';

    // Req 2.5 — reject names that exceed the 50-character limit.
    if (trimmed.length > MAX_NAME_LENGTH) {
      _setError('Name must be 50 characters or fewer.');
      return;
    }

    if (trimmed.length === 0) {
      // Req 2.3 — empty submission: remove name from storage and greeting.
      _userName = '';
      StorageModule.remove(StorageModule.KEYS.USER_NAME); // silent failure OK (Req 2.6)
    } else {
      // Req 2.2 — valid non-empty name: save and display.
      _userName = trimmed;
      StorageModule.set(StorageModule.KEYS.USER_NAME, trimmed); // silent failure OK (Req 2.6)
    }

    // Immediately refresh the greeting so the change is visible at once.
    _tick();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // init — bootstraps the module
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * init — resolves DOM references, reads the stored user name, populates the
   * name input, fires an immediate _tick(), then starts the 1-second interval.
   * Also wires the name-form submit event to setUserName().
   * Req 2.4: on load, read name from storage and populate input + greeting.
   * Req 2.6: if storage is unavailable, _userName stays '' and we degrade.
   */
  function init() {
    // Resolve DOM elements.
    _elTime  = document.getElementById('greeting-time');
    _elDate  = document.getElementById('greeting-date');
    _elText  = document.getElementById('greeting-text');
    _elInput = document.getElementById('name-input');
    _elError = document.getElementById('name-error');
    _elForm  = document.getElementById('name-form');

    // Req 2.4 — read saved name from storage (silently ignore errors per Req 2.6).
    const stored = StorageModule.get(StorageModule.KEYS.USER_NAME);
    if (typeof stored === 'string' && stored.length > 0) {
      // Truncate defensively to 50 chars per Req 1.7.
      _userName = stored.slice(0, MAX_NAME_LENGTH);
      if (_elInput) _elInput.value = _userName;
    }

    // Wire name-form submit → setUserName().
    if (_elForm) {
      _elForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const nameValue = _elInput ? _elInput.value : '';
        setUserName(nameValue);
      });
    }

    // Clear error when the user starts typing again (improves UX).
    if (_elInput) {
      _elInput.addEventListener('input', function () {
        _setError('');
      });
    }

    // Render immediately, then tick every second (Req 1.1).
    _tick();
    setInterval(_tick, 1000);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────────────────────────────────
  return { init, setUserName, getGreetingText, formatTime, formatDate, _tick };
})();

// ─── TimerModule ──────────────────────────────────────────────────────────────
const TimerModule = (function () {
  'use strict';

  // ── Internal state ────────────────────────────────────────────────────────
  const _state = {
    durationMinutes: 25,      // 1–120
    remainingSeconds: 25 * 60,
    status: 'idle',           // 'idle' | 'running' | 'paused' | 'done'
    intervalId: null,
  };

  // ── DOM element references (resolved once in init) ────────────────────────
  let _elDisplay       = null;  // #timer-display
  let _elStart         = null;  // #timer-start
  let _elStop          = null;  // #timer-stop
  let _elReset         = null;  // #timer-reset
  let _elNotification  = null;  // #timer-notification
  let _elDurationInput = null;  // #duration-input
  let _elDurationError = null;  // #duration-error
  let _elDurationForm  = null;  // #duration-form

  // ─────────────────────────────────────────────────────────────────────────
  // Private helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _clearInterval — safely clears the countdown interval and nulls intervalId.
   */
  function _clearInterval() {
    if (_state.intervalId !== null) {
      window.clearInterval(_state.intervalId);
      _state.intervalId = null;
    }
  }

  /**
   * _setDurationError — shows or clears the duration validation error message.
   * @param {string} msg
   */
  function _setDurationError(msg) {
    if (_elDurationError) {
      _elDurationError.textContent = msg;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _updateUI — sync display + button states to current _state
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _updateUI — renders remainingSeconds as MM:SS and applies button
   * enable/disable rules based on status.
   * Req 3.6: display in MM:SS format.
   * Req 3.7: running → Start:disabled, Stop:enabled, Reset:disabled.
   * Req 3.8: idle/paused/done → Start:enabled, Stop:disabled, Reset:enabled.
   */
  function _updateUI() {
    // Update time display.
    if (_elDisplay) {
      _elDisplay.textContent = formatMMSS(_state.remainingSeconds);
    }

    // Apply button enable/disable rules.
    var running = _state.status === 'running';
    if (_elStart)  _elStart.disabled  = running;
    if (_elStop)   _elStop.disabled   = !running;
    if (_elReset)  _elReset.disabled  = running;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _onComplete — called when countdown reaches zero
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _onComplete — clears interval, transitions status to 'done', plays an
   * AudioContext beep (silently catches errors), shows notification, updates UI.
   * Req 3.5: stop automatically, play audible alert, display visible notification.
   */
  function _onComplete() {
    _clearInterval();
    _state.status = 'done';

    // Attempt to play an audible beep via AudioContext. Errors are caught silently.
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        var ctx = new AudioCtx();
        var oscillator = ctx.createOscillator();
        var gainNode = ctx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, ctx.currentTime);          // A5
        gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.0);

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 1.0);

        // Close the AudioContext after the beep finishes to free resources.
        oscillator.addEventListener('ended', function () {
          try { ctx.close(); } catch (_e) { /* silent */ }
        });
      }
    } catch (_e) {
      // Silently ignore AudioContext errors (e.g., browser autoplay policy).
    }

    // Show the on-screen notification.
    if (_elNotification) {
      _elNotification.textContent = 'Pomodoro complete! Take a break.';
      _elNotification.removeAttribute('hidden');
    }

    _updateUI();
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _tick — called every second by setInterval
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _tick — decrements remainingSeconds by 1; triggers _onComplete when
   * it reaches 0.
   * Req 3.2: countdown at one-second intervals.
   */
  function _tick() {
    if (_state.remainingSeconds > 0) {
      _state.remainingSeconds -= 1;
      _updateUI();
    }
    if (_state.remainingSeconds === 0) {
      _onComplete();
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Public API — state machine transitions
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * start — transitions idle/paused/done → running; starts the 1-second interval.
   * Has no effect if already running.
   * Req 3.2: begin counting down from current remaining time.
   */
  function start() {
    if (_state.status === 'running') return;

    // If starting from 'done' with 0 seconds left, reset to full duration first.
    if (_state.status === 'done' && _state.remainingSeconds === 0) {
      _state.remainingSeconds = _state.durationMinutes * 60;
    }

    // Hide any previous completion notification when starting a new run.
    if (_elNotification) {
      _elNotification.setAttribute('hidden', '');
      _elNotification.textContent = '';
    }

    _state.status = 'running';
    _state.intervalId = window.setInterval(_tick, 1000);
    _updateUI();
  }

  /**
   * stop — transitions running → paused; clears the interval, preserves time.
   * Has no effect if not running.
   * Req 3.3: pause countdown, preserve remaining time.
   */
  function stop() {
    if (_state.status !== 'running') return;

    _clearInterval();
    _state.status = 'paused';
    _updateUI();
  }

  /**
   * reset — stops any active countdown and restores remainingSeconds to the
   * current durationMinutes.  Transitions any state → idle.
   * Req 3.4: stop and restore display to current Pomodoro_Duration.
   */
  function reset() {
    _clearInterval();
    _state.status = 'idle';
    _state.remainingSeconds = _state.durationMinutes * 60;

    // Hide any completion notification.
    if (_elNotification) {
      _elNotification.setAttribute('hidden', '');
      _elNotification.textContent = '';
    }

    _updateUI();
  }

  /**
   * setDuration — validates that `minutes` is an integer in [1, 120], saves it
   * to Local Storage, resets the countdown, and calls _updateUI().
   * Req 4.2: reject values < 1 or > 120.
   * Req 4.3: save valid duration to Local Storage.
   * Req 4.5: reset countdown to new duration (within 1 second).
   * @param {number} minutes
   * @returns {boolean} true if valid and applied, false if rejected.
   */
  function setDuration(minutes) {
    var parsed = typeof minutes === 'string' ? parseInt(minutes, 10) : minutes;

    // Validate: must be an integer in [1, 120].
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 120) {
      _setDurationError('Duration must be a whole number between 1 and 120 minutes.');
      return false;
    }

    _setDurationError('');

    // Stop any running interval when duration changes (Req 4.5 — reset within 1 s).
    _clearInterval();

    _state.durationMinutes  = parsed;
    _state.remainingSeconds = parsed * 60;
    _state.status           = 'idle';

    // Persist the new duration (Req 4.3).
    StorageModule.set(StorageModule.KEYS.POMODORO_DURATION, parsed);

    // Hide any stale completion notification.
    if (_elNotification) {
      _elNotification.setAttribute('hidden', '');
      _elNotification.textContent = '';
    }

    _updateUI();
    return true;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // init — bootstraps the module
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * init — resolves DOM references, reads Pomodoro_Duration from storage
   * (defaults to 25 if absent/invalid), applies it via setDuration(), wires
   * Start/Stop/Reset button events, and wires duration-form submit.
   * Req 3.1: default 25 minutes on first load.
   * Req 4.4: read duration from Local Storage on load.
   * Req 4.6: apply default 25 if nothing stored.
   */
  function init() {
    // Resolve DOM elements.
    _elDisplay       = document.getElementById('timer-display');
    _elStart         = document.getElementById('timer-start');
    _elStop          = document.getElementById('timer-stop');
    _elReset         = document.getElementById('timer-reset');
    _elNotification  = document.getElementById('timer-notification');
    _elDurationInput = document.getElementById('duration-input');
    _elDurationError = document.getElementById('duration-error');
    _elDurationForm  = document.getElementById('duration-form');

    // Req 4.4 / 4.6 — read stored duration; fall back to 25.
    var stored = StorageModule.get(StorageModule.KEYS.POMODORO_DURATION);
    var initial = (typeof stored === 'number' && Number.isInteger(stored) && stored >= 1 && stored <= 120)
      ? stored
      : 25;

    // Populate the duration input with the resolved initial value.
    if (_elDurationInput) {
      _elDurationInput.value = initial;
    }

    // Apply the initial duration (this also calls _updateUI()).
    setDuration(initial);

    // Wire Start button.
    if (_elStart) {
      _elStart.addEventListener('click', start);
    }

    // Wire Stop button.
    if (_elStop) {
      _elStop.addEventListener('click', stop);
    }

    // Wire Reset button.
    if (_elReset) {
      _elReset.addEventListener('click', reset);
    }

    // Wire duration form submit.
    if (_elDurationForm) {
      _elDurationForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var rawValue = _elDurationInput ? _elDurationInput.value : '';
        var parsed = parseInt(rawValue, 10);
        var success = setDuration(parsed);
        if (success && _elDurationInput) {
          _elDurationInput.value = _state.durationMinutes;
        }
      });
    }

    // Clear duration error when the user starts typing.
    if (_elDurationInput) {
      _elDurationInput.addEventListener('input', function () {
        _setDurationError('');
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────────────────────────────────
  return {
    init,
    start,
    stop,
    reset,
    setDuration,
    _tick,
    _onComplete,
    _updateUI,
    // Expose _state for testing purposes (read-only intent).
    _state,
  };
})();

// ─── TaskModule ───────────────────────────────────────────────────────────────
const TaskModule = (function () {
  'use strict';

  /** Maximum allowed length for a task title (Req 5.5, 6.4). */
  const MAX_TITLE_LENGTH = 255;

  // ── In-memory task list ───────────────────────────────────────────────────
  /** @type {Array<{id: string, title: string, completed: boolean, createdAt: number}>} */
  let _tasks = [];

  // ─────────────────────────────────────────────────────────────────────────
  // _validate — synchronous title validation
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _validate — checks that `title` is a non-empty, non-whitespace string
   * that does not exceed 255 characters (after trimming).
   *
   * Returns `{ valid: true }` when the title passes all checks.
   * Returns `{ valid: false, message }` for any failing check:
   *   - Empty / whitespace-only  → Req 5.3, 6.4
   *   - Exceeds 255 characters   → Req 5.5, 6.4
   *
   * @param {string} title
   * @returns {{ valid: boolean, message?: string }}
   */
  function _validate(title) {
    const trimmed = typeof title === 'string' ? title.trim() : '';

    if (trimmed.length === 0) {
      return { valid: false, message: 'Task title cannot be empty.' };
    }

    if (trimmed.length > MAX_TITLE_LENGTH) {
      return { valid: false, message: 'Task title must be 255 characters or fewer.' };
    }

    return { valid: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _isDuplicate — duplicate-title detection
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _isDuplicate — returns true when any task in the in-memory list (other
   * than the task identified by `excludeId`) has a title that matches `title`
   * after trimming and lowercasing both sides.
   *
   * This supports both add (no excludeId) and edit (excludeId = id of the
   * task being edited, so a task may be "re-saved" with its own current title
   * without triggering a false duplicate).
   *
   * Req 5.4: case-insensitive, trim-aware duplicate detection on add.
   * Req 6.5: same detection on edit, but excludes the task being edited.
   *
   * @param {string} title      - the candidate title to check
   * @param {string} [excludeId] - id of the task to skip (used during edits)
   * @returns {boolean}
   */
  function _isDuplicate(title, excludeId) {
    const normalised = typeof title === 'string' ? title.trim().toLowerCase() : '';
    return _tasks.some(function (task) {
      if (excludeId !== undefined && task.id === excludeId) return false;
      return task.title.trim().toLowerCase() === normalised;
    });
  }

  // ── DOM element references (resolved once in init) ────────────────────────
  let _elList      = null;  // #task-list
  let _elInput     = null;  // #task-input
  let _elError     = null;  // #task-error
  let _elForm      = null;  // #add-task-form

  // ─────────────────────────────────────────────────────────────────────────
  // _setError — show or clear inline validation message
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _setError — writes `msg` into the task-error span, or clears it when
   * `msg` is an empty string.
   * @param {string} msg
   */
  function _setError(msg) {
    if (_elError) {
      _elError.textContent = msg;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _renderList — rebuild the task list DOM from _tasks
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _renderList — clears #task-list and re-renders every task in _tasks.
   * Each task row contains:
   *   - a checkbox (toggle complete/incomplete)
   *   - a <span> with the task title (strikethrough when completed)
   *   - an Edit button (enters inline edit mode on click)
   *   - a Delete button
   * Inline edit mode swaps the title span + Edit/Delete buttons for an input
   * pre-populated with the current title, plus Save and Cancel buttons.
   * Req 6.1: edit action per task.
   * Req 6.2: editable field pre-populated with current title.
   * Req 6.3: save valid edit → update + re-render.
   * Req 6.5: duplicate error shown inline; editable field preserved.
   * Req 6.6: cancel restores original display without saving.
   * Req 7.1: toggle control per task.
   * Req 7.2/7.3: strikethrough applied/removed based on completed state.
   * Req 7.4: delete action per task.
   * Req 10.4: error spans use role="alert" aria-live="assertive".
   */
  function _renderList() {
    if (!_elList) return;
    _elList.innerHTML = '';

    _tasks.forEach(function (task) {
      var li = document.createElement('li');
      li.className = 'task-item' + (task.completed ? ' completed' : '');
      li.dataset.id = task.id;

      // Toggle checkbox (Req 7.1)
      var checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', 'Mark "' + task.title + '" as ' + (task.completed ? 'incomplete' : 'complete'));
      checkbox.addEventListener('change', function () {
        toggleTask(task.id);
      });

      // Task title span (Req 7.2/7.3: strikethrough on completed)
      var titleSpan = document.createElement('span');
      titleSpan.className = 'task-title' + (task.completed ? ' task-title--done' : '');
      titleSpan.textContent = task.title;

      // Edit button (Req 6.1)
      var editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-secondary task-edit';
      editBtn.textContent = 'Edit';
      editBtn.setAttribute('aria-label', 'Edit task "' + task.title + '"');

      // Delete button (Req 7.4)
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-danger task-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', 'Delete task "' + task.title + '"');
      deleteBtn.addEventListener('click', function () {
        deleteTask(task.id);
      });

      // Clicking Edit enters inline edit mode (Req 6.2)
      editBtn.addEventListener('click', function () {
        // Replace title span + Edit/Delete buttons with inline edit UI.
        li.removeChild(titleSpan);
        li.removeChild(editBtn);
        li.removeChild(deleteBtn);

        // Inline edit input — pre-populated with current title (Req 6.2)
        var editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'task-edit-input';
        editInput.value = task.title;
        editInput.maxLength = 255;
        editInput.setAttribute('aria-label', 'Edit title for task "' + task.title + '"');

        // Inline error span (Req 6.4/6.5 — shown on invalid save; Req 10.4 — aria)
        var inlineError = document.createElement('span');
        inlineError.className = 'error-msg';
        inlineError.setAttribute('role', 'alert');
        inlineError.setAttribute('aria-live', 'assertive');

        // Action buttons container
        var actionsDiv = document.createElement('div');
        actionsDiv.className = 'task-edit-actions';

        // Save button
        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn btn-primary';
        saveBtn.textContent = 'Save';
        saveBtn.setAttribute('aria-label', 'Save edit for task "' + task.title + '"');
        saveBtn.addEventListener('click', function () {
          var result = editTask(task.id, editInput.value);
          if (!result.ok) {
            // Show inline error; preserve the editable field (Req 6.4/6.5)
            inlineError.textContent = result.error || 'Invalid title.';
          }
          // On success, editTask() calls _renderList() internally which exits edit mode.
        });

        // Cancel button — discard changes and restore original display (Req 6.6)
        var cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn btn-secondary';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.setAttribute('aria-label', 'Cancel edit for task "' + task.title + '"');
        cancelBtn.addEventListener('click', function () {
          _renderList();
        });

        // Allow saving with Enter key in the input field
        editInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            saveBtn.click();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelBtn.click();
          }
        });

        actionsDiv.appendChild(saveBtn);
        actionsDiv.appendChild(cancelBtn);

        li.appendChild(editInput);
        li.appendChild(inlineError);
        li.appendChild(actionsDiv);

        // Focus the input for immediate editing
        editInput.focus();
        editInput.select();
      });

      li.appendChild(checkbox);
      li.appendChild(titleSpan);
      li.appendChild(editBtn);
      li.appendChild(deleteBtn);
      _elList.appendChild(li);
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // addTask — validate, deduplicate, create, persist, re-render
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * addTask — adds a new task with the given title.
   * 1. Validates the title (_validate).
   * 2. Checks for duplicates (_isDuplicate).
   * 3. Creates a task object with id, trimmed title, completed=false, createdAt.
   * 4. Pushes to _tasks, persists to localStorage via StorageModule.set().
   * 5. Calls _renderList().
   * Returns { ok: true } on success, { ok: false, error } on any failure.
   * Req 5.1, 5.2, 5.3, 5.4, 5.5
   * @param {string} title
   * @returns {{ ok: boolean, error?: string }}
   */
  function addTask(title) {
    // Step 1: validate
    var validation = _validate(title);
    if (!validation.valid) {
      _setError(validation.message);
      return { ok: false, error: validation.message };
    }

    var trimmedTitle = title.trim();

    // Step 2: duplicate check
    if (_isDuplicate(trimmedTitle)) {
      var dupMsg = 'A task with that name already exists.';
      _setError(dupMsg);
      return { ok: false, error: dupMsg };
    }

    // Step 3: create task object
    var newTask = {
      id: (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : Date.now().toString(),
      title: trimmedTitle,
      completed: false,
      createdAt: Date.now(),
    };

    // Step 4: push to in-memory array and persist
    _tasks.push(newTask);
    StorageModule.set(StorageModule.KEYS.TASKS, _tasks);

    // Clear any existing error message and input field
    _setError('');
    if (_elInput) {
      _elInput.value = '';
    }

    // Step 5: re-render
    _renderList();

    return { ok: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // deleteTask — remove from memory, persist, re-render; revert on error
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * deleteTask — removes the task identified by `id` from _tasks, persists,
   * and re-renders.  If the storage write fails, reverts the in-memory
   * removal and shows an error (Req 7.6).
   * Req 7.4, 7.5, 7.6
   * @param {string} id
   * @returns {{ ok: boolean, error?: string }}
   */
  function deleteTask(id) {
    // Find the index of the task to delete.
    var idx = -1;
    for (var i = 0; i < _tasks.length; i++) {
      if (_tasks[i].id === id) { idx = i; break; }
    }

    if (idx === -1) {
      var notFoundMsg = 'Task not found.';
      return { ok: false, error: notFoundMsg };
    }

    // Snapshot for potential revert (Req 7.6).
    var removed = _tasks[idx];
    _tasks.splice(idx, 1);

    // Persist — revert and show error if storage write fails.
    var saved = StorageModule.set(StorageModule.KEYS.TASKS, _tasks);
    if (!saved) {
      // Revert: re-insert at original position.
      _tasks.splice(idx, 0, removed);
      var errMsg = 'Failed to save — storage may be full.';
      _setError(errMsg);
      _renderList();
      return { ok: false, error: errMsg };
    }

    _setError('');
    _renderList();
    return { ok: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // toggleTask — flip completed, persist, re-render; revert on error
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * toggleTask — flips the `completed` state of the task identified by `id`,
   * persists, and re-renders.  If the storage write fails, reverts the flip
   * and shows an error (Req 7.6).
   * Req 7.1, 7.2, 7.3, 7.6
   * @param {string} id
   * @returns {{ ok: boolean, error?: string }}
   */
  function toggleTask(id) {
    // Find the task.
    var task = null;
    for (var i = 0; i < _tasks.length; i++) {
      if (_tasks[i].id === id) { task = _tasks[i]; break; }
    }

    if (!task) {
      var notFoundMsg = 'Task not found.';
      return { ok: false, error: notFoundMsg };
    }

    // Flip completed (snapshot original value for potential revert).
    var original = task.completed;
    task.completed = !original;

    // Persist — revert and show error if storage write fails (Req 7.6).
    var saved = StorageModule.set(StorageModule.KEYS.TASKS, _tasks);
    if (!saved) {
      // Revert the flip.
      task.completed = original;
      var errMsg = 'Failed to save — storage may be full.';
      _setError(errMsg);
      _renderList();
      return { ok: false, error: errMsg };
    }

    _setError('');
    _renderList();
    return { ok: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // editTask — validate, deduplicate (excluding self), update, persist, re-render
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * editTask — updates the title of an existing task.
   * 1. Validates newTitle (_validate): non-empty, ≤255 chars.
   * 2. Duplicate check (_isDuplicate with excludeId=id): case-insensitive,
   *    trim-aware; editing a task with its own title is allowed (Req 6.5).
   * 3. Finds the task in _tasks and updates its title to the trimmed value.
   * 4. Persists via StorageModule.set(); reverts on write failure (Req 7.6).
   * 5. Calls _renderList() to exit inline-edit mode and refresh the list.
   * Returns { ok: true } on success, { ok: false, error } on any failure.
   * Req 6.1, 6.2, 6.3, 6.5, 6.6, 7.2, 7.3
   * @param {string} id
   * @param {string} newTitle
   * @returns {{ ok: boolean, error?: string }}
   */
  function editTask(id, newTitle) {
    // Validate
    var validation = _validate(newTitle);
    if (!validation.valid) {
      return { ok: false, error: validation.message };
    }

    var trimmedTitle = newTitle.trim();

    // Duplicate check (excluding the task being edited)
    if (_isDuplicate(trimmedTitle, id)) {
      var dupMsg = 'A task with that name already exists.';
      return { ok: false, error: dupMsg };
    }

    // Find and update the task
    var task = null;
    for (var i = 0; i < _tasks.length; i++) {
      if (_tasks[i].id === id) { task = _tasks[i]; break; }
    }

    if (!task) {
      return { ok: false, error: 'Task not found.' };
    }

    var originalTitle = task.title;
    task.title = trimmedTitle;

    // Persist
    var saved = StorageModule.set(StorageModule.KEYS.TASKS, _tasks);
    if (!saved) {
      task.title = originalTitle;
      var errMsg = 'Failed to save — storage may be full.';
      _setError(errMsg);
      _renderList();
      return { ok: false, error: errMsg };
    }

    _setError('');
    _renderList();
    return { ok: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // init — bootstrap the module
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * init — resolves DOM references, reads tasks from localStorage (default []),
   * calls _renderList(), and wires the add-task form submit event.
   * Req 5.1: form with input and submit control.
   * Req 5.6: read tasks from storage on load, render without user action.
   */
  function init() {
    // Resolve DOM elements.
    _elList  = document.getElementById('task-list');
    _elInput = document.getElementById('task-input');
    _elError = document.getElementById('task-error');
    _elForm  = document.getElementById('add-task-form');

    // Req 5.6 — read persisted tasks from storage (default to empty array).
    var stored = StorageModule.get(StorageModule.KEYS.TASKS);
    if (Array.isArray(stored)) {
      // Populate the in-memory array in place so that the exposed reference
      // (_tasks) stays valid for any tests that captured it before init().
      _tasks.length = 0;
      stored.forEach(function (t) { _tasks.push(t); });
    }

    // Render the loaded task list immediately (Req 5.6).
    _renderList();

    // Wire add-task form submit (Req 5.1, 5.2).
    if (_elForm) {
      _elForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var titleValue = _elInput ? _elInput.value : '';
        addTask(titleValue);
      });
    }

    // Clear error when user starts typing again (improves UX).
    if (_elInput) {
      _elInput.addEventListener('input', function () {
        _setError('');
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────────────────────────────────
  return {
    init,
    addTask,
    editTask,
    toggleTask,
    deleteTask,
    _renderList,
    _validate,
    _isDuplicate,
    // _tasks exposed for testing purposes (direct array reference).
    _tasks,
  };
})();

// ─── QuickLinksModule ─────────────────────────────────────────────────────────
const QuickLinksModule = (function () {
  'use strict';

  /** Maximum allowed length for a link label (Req 8.1, 8.3). */
  const MAX_LABEL_LENGTH = 100;

  // ── In-memory links list ──────────────────────────────────────────────────
  /** @type {Array<{id: string, label: string, url: string, createdAt: number}>} */
  let _links = [];

  // ── DOM element references (resolved once in init) ────────────────────────
  let _elList       = null;  // #link-list
  let _elLabelInput = null;  // #link-label-input
  let _elUrlInput   = null;  // #link-url-input
  let _elLabelError = null;  // #link-label-error
  let _elUrlError   = null;  // #link-url-error
  let _elForm       = null;  // #add-link-form

  // ─────────────────────────────────────────────────────────────────────────
  // Private validation helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _validateLabel — checks that `label` is a non-empty string that does not
   * exceed 100 characters (after trimming).
   *
   * Returns `{ valid: true }` when the label passes all checks.
   * Returns `{ valid: false, message }` for any failing check:
   *   - Empty / whitespace-only  → Req 8.3
   *   - Exceeds 100 characters   → Req 8.3
   *
   * @param {string} label
   * @returns {{ valid: boolean, message?: string }}
   */
  function _validateLabel(label) {
    const trimmed = typeof label === 'string' ? label.trim() : '';

    if (trimmed.length === 0) {
      return { valid: false, message: 'Link label cannot be empty.' };
    }

    if (trimmed.length > MAX_LABEL_LENGTH) {
      return { valid: false, message: 'Link label must be 100 characters or fewer.' };
    }

    return { valid: true };
  }

  /**
   * _validateUrl — checks that `url` is a non-empty string that begins with
   * `http://` or `https://`.
   *
   * Returns `{ valid: true }` when the URL passes all checks.
   * Returns `{ valid: false, message }` for any failing check:
   *   - Empty string             → Req 8.3
   *   - Does not start with
   *     `http://` or `https://`  → Req 8.4
   *
   * @param {string} url
   * @returns {{ valid: boolean, message?: string }}
   */
  function _validateUrl(url) {
    const value = typeof url === 'string' ? url : '';

    if (value.length === 0) {
      return { valid: false, message: 'Link URL cannot be empty.' };
    }

    if (!value.startsWith('http://') && !value.startsWith('https://')) {
      return { valid: false, message: 'URL must start with http:// or https://.' };
    }

    return { valid: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Private helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _setLabelError — displays or clears the label validation error message.
   * @param {string} msg
   */
  function _setLabelError(msg) {
    if (_elLabelError) {
      _elLabelError.textContent = msg;
    }
  }

  /**
   * _setUrlError — displays or clears the URL validation error message.
   * @param {string} msg
   */
  function _setUrlError(msg) {
    if (_elUrlError) {
      _elUrlError.textContent = msg;
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // _renderLinks — rebuild the links list DOM from _links
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * _renderLinks — clears the links container and re-renders every link.
   * Each link row contains:
   *   - a button that opens the URL in a new tab (Req 8.5)
   *   - a delete button (Req 8.6, 8.7)
   * Req 8.8: renders on load from storage.
   */
  function _renderLinks() {
    if (!_elList) return;
    _elList.innerHTML = '';

    _links.forEach(function (link) {
      var li = document.createElement('li');
      li.className = 'link-item';
      li.dataset.id = link.id;

      // Link launch button — opens URL in a new tab (Req 8.5)
      var linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'btn btn-primary link-open';
      linkBtn.textContent = link.label;
      linkBtn.setAttribute('aria-label', 'Open ' + link.label + ' in a new tab');
      linkBtn.addEventListener('click', function () {
        window.open(link.url, '_blank', 'noopener,noreferrer');
      });

      // Delete button (Req 8.6)
      var deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-secondary link-delete';
      deleteBtn.textContent = 'Delete';
      deleteBtn.setAttribute('aria-label', 'Delete link "' + link.label + '"');
      deleteBtn.addEventListener('click', function () {
        deleteLink(link.id);
      });

      li.appendChild(linkBtn);
      li.appendChild(deleteBtn);
      _elList.appendChild(li);
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // addLink — validate, create, persist, re-render
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * addLink — adds a new link with the given label and url.
   * 1. Validates label (_validateLabel).
   * 2. Validates url (_validateUrl).
   * 3. Creates a link object with id, label (trimmed), url, createdAt.
   * 4. Pushes to _links, persists to localStorage via StorageModule.set().
   * 5. Calls _renderLinks().
   * Returns { ok: true } on success, { ok: false, error } on any failure.
   * Req 8.1, 8.2, 8.3, 8.4
   * @param {string} label
   * @param {string} url
   * @returns {{ ok: boolean, error?: string }}
   */
  function addLink(label, url) {
    // Step 1: validate label
    var labelValidation = _validateLabel(label);
    if (!labelValidation.valid) {
      _setLabelError(labelValidation.message);
      return { ok: false, error: labelValidation.message };
    }

    // Step 2: validate URL
    var urlValidation = _validateUrl(url);
    if (!urlValidation.valid) {
      _setUrlError(urlValidation.message);
      return { ok: false, error: urlValidation.message };
    }

    // Step 3: create link object
    var newLink = {
      id: (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : Date.now().toString(),
      label: label.trim(),
      url: url,
      createdAt: Date.now(),
    };

    // Step 4: push to in-memory array and persist
    _links.push(newLink);
    StorageModule.set(StorageModule.KEYS.LINKS, _links);

    // Clear error messages and input fields
    _setLabelError('');
    _setUrlError('');
    if (_elLabelInput) _elLabelInput.value = '';
    if (_elUrlInput)   _elUrlInput.value   = '';

    // Step 5: re-render
    _renderLinks();

    return { ok: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // deleteLink — remove from memory, persist, re-render
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * deleteLink — removes the link identified by `id` from _links, persists,
   * and re-renders.
   * Req 8.6, 8.7
   * @param {string} id
   * @returns {{ ok: boolean, error?: string }}
   */
  function deleteLink(id) {
    var idx = -1;
    for (var i = 0; i < _links.length; i++) {
      if (_links[i].id === id) { idx = i; break; }
    }

    if (idx === -1) {
      return { ok: false, error: 'Link not found.' };
    }

    _links.splice(idx, 1);
    StorageModule.set(StorageModule.KEYS.LINKS, _links);

    _renderLinks();
    return { ok: true };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // init — bootstrap the module
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * init — resolves DOM references, reads links from localStorage (default []),
   * calls _renderLinks(), and wires the add-link form submit event.
   * Req 8.8: read links from storage on load, render without user action.
   */
  function init() {
    // Resolve DOM elements.
    _elList       = document.getElementById('link-list');
    _elLabelInput = document.getElementById('link-label-input');
    _elUrlInput   = document.getElementById('link-url-input');
    _elLabelError = document.getElementById('link-label-error');
    _elUrlError   = document.getElementById('link-url-error');
    _elForm       = document.getElementById('add-link-form');

    // Req 8.8 — read persisted links from storage (default to empty array).
    var stored = StorageModule.get(StorageModule.KEYS.LINKS);
    if (Array.isArray(stored)) {
      _links.length = 0;
      stored.forEach(function (l) { _links.push(l); });
    }

    // Render the loaded links immediately.
    _renderLinks();

    // Wire add-link form submit.
    if (_elForm) {
      _elForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var labelValue = _elLabelInput ? _elLabelInput.value : '';
        var urlValue   = _elUrlInput   ? _elUrlInput.value   : '';
        addLink(labelValue, urlValue);
      });
    }

    // Clear errors when user starts typing.
    if (_elLabelInput) {
      _elLabelInput.addEventListener('input', function () {
        _setLabelError('');
      });
    }
    if (_elUrlInput) {
      _elUrlInput.addEventListener('input', function () {
        _setUrlError('');
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Public API
  // ─────────────────────────────────────────────────────────────────────────
  return {
    init,
    addLink,
    deleteLink,
    _renderLinks,
    _validateLabel,
    _validateUrl,
    // _links exposed for testing purposes (direct array reference).
    _links,
  };
})();

// ─── Storage availability banner ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  // Show a non-blocking banner when localStorage is unavailable so the user
  // knows changes will not be persisted across page reloads.
  if (!StorageModule.isAvailable()) {
    const banner = document.getElementById('storage-banner');
    if (banner) {
      banner.textContent = 'Storage unavailable — changes will not be saved.';
      banner.removeAttribute('hidden');
    }
  }

  // Initialise ThemeModule so the saved theme is applied on every page load.
  ThemeModule.init();

  // Initialise GreetingModule — starts clock and loads saved name.
  GreetingModule.init();

  // Initialise TimerModule — loads saved duration and wires controls.
  TimerModule.init();

  // Initialise TaskModule — loads saved tasks and wires the add form.
  TaskModule.init();

  // Initialise QuickLinksModule — loads saved links and wires the add form.
  QuickLinksModule.init();
});
