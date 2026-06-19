// Feature: todo-life-dashboard — Unit tests for GreetingModule helpers
// Tests: formatTime, formatDate, getGreetingText

// Load the production module so the helpers are available as globals.
// (test/index.html must load ../../js/app.js before this file.)

describe('formatTime', function () {
  it('zero-pads hours, minutes, and seconds below 10', function () {
    var d = new Date(2025, 5, 16, 5, 7, 3); // 05:07:03
    assert.equal(formatTime(d), '05:07:03');
  });

  it('handles midnight correctly (00:00:00)', function () {
    var d = new Date(2025, 5, 16, 0, 0, 0);
    assert.equal(formatTime(d), '00:00:00');
  });

  it('handles max time (23:59:59)', function () {
    var d = new Date(2025, 5, 16, 23, 59, 59);
    assert.equal(formatTime(d), '23:59:59');
  });

  it('matches /^\\d{2}:\\d{2}:\\d{2}$/ format', function () {
    var d = new Date(2025, 0, 1, 14, 30, 45);
    assert.match(formatTime(d), /^\d{2}:\d{2}:\d{2}$/);
  });

  it('segments equal the date parts', function () {
    var d = new Date(2025, 5, 16, 13, 8, 55);
    var parts = formatTime(d).split(':');
    assert.equal(parseInt(parts[0], 10), d.getHours());
    assert.equal(parseInt(parts[1], 10), d.getMinutes());
    assert.equal(parseInt(parts[2], 10), d.getSeconds());
  });
});

describe('formatDate', function () {
  it('formats a known Monday date correctly', function () {
    // 16 June 2025 is a Monday
    var d = new Date(2025, 5, 16);
    assert.equal(formatDate(d), 'Monday, 16 June 2025');
  });

  it('zero-pads single-digit day numbers', function () {
    // 1 January 2025 is a Wednesday
    var d = new Date(2025, 0, 1);
    assert.match(formatDate(d), /^Wednesday, 01 January 2025$/);
  });

  it('uses full month names', function () {
    var d = new Date(2025, 11, 25); // December 25
    assert.match(formatDate(d), /December/);
  });

  it('matches "Weekday, DD Month YYYY" pattern', function () {
    var d = new Date(2025, 5, 16);
    assert.match(formatDate(d), /^[A-Za-z]+, \d{2} [A-Za-z]+ \d{4}$/);
  });

  it('returns correct year', function () {
    var d = new Date(2030, 3, 15);
    assert.match(formatDate(d), /2030$/);
  });
});

describe('getGreetingText', function () {
  it('returns "Good Night" for hour 0', function () {
    assert.equal(getGreetingText(0), 'Good Night');
  });

  it('returns "Good Night" for hour 4', function () {
    assert.equal(getGreetingText(4), 'Good Night');
  });

  it('returns "Good Morning" for hour 5', function () {
    assert.equal(getGreetingText(5), 'Good Morning');
  });

  it('returns "Good Morning" for hour 11', function () {
    assert.equal(getGreetingText(11), 'Good Morning');
  });

  it('returns "Good Afternoon" for hour 12', function () {
    assert.equal(getGreetingText(12), 'Good Afternoon');
  });

  it('returns "Good Afternoon" for hour 17', function () {
    assert.equal(getGreetingText(17), 'Good Afternoon');
  });

  it('returns "Good Evening" for hour 18', function () {
    assert.equal(getGreetingText(18), 'Good Evening');
  });

  it('returns "Good Evening" for hour 20', function () {
    assert.equal(getGreetingText(20), 'Good Evening');
  });

  it('returns "Good Night" for hour 21', function () {
    assert.equal(getGreetingText(21), 'Good Night');
  });

  it('returns "Good Night" for hour 23', function () {
    assert.equal(getGreetingText(23), 'Good Night');
  });

  it('every hour 0–23 returns one of the four valid greetings', function () {
    var valid = ['Good Morning', 'Good Afternoon', 'Good Evening', 'Good Night'];
    for (var h = 0; h <= 23; h++) {
      var g = getGreetingText(h);
      assert.ok(valid.indexOf(g) !== -1, 'hour ' + h + ' returned unexpected: ' + g);
    }
  });
});

// ─── GreetingModule.setUserName — unit tests ─────────────────────────────────
// These tests exercise the validation and state logic in setUserName() without
// relying on a real DOM or localStorage — they call the module method directly
// and verify the error-element state and the effect on the public API.

describe('GreetingModule.setUserName — validation', function () {
  // Helper: create a minimal DOM fixture so GreetingModule can resolve its
  // internal element references, then call init() to bootstrap the module.
  function setupDOM() {
    // Only create elements if they do not already exist (first run).
    function ensureEl(id, tag) {
      var el = document.getElementById(id);
      if (!el) {
        el = document.createElement(tag || 'span');
        el.id = id;
        document.body.appendChild(el);
      }
      return el;
    }
    ensureEl('greeting-time', 'p');
    ensureEl('greeting-date', 'p');
    ensureEl('greeting-text', 'p');
    ensureEl('name-input', 'input');
    var errorEl = ensureEl('name-error', 'span');
    var form = ensureEl('name-form', 'form');
    return { errorEl: errorEl };
  }

  it('accepts a name of exactly 50 characters without error', function () {
    var fixture = setupDOM();
    var name50 = 'a'.repeat(50);
    GreetingModule.setUserName(name50);
    assert.equal(fixture.errorEl.textContent, '');
  });

  it('rejects a name longer than 50 characters with an inline error', function () {
    var fixture = setupDOM();
    var name51 = 'a'.repeat(51);
    GreetingModule.setUserName(name51);
    assert.ok(fixture.errorEl.textContent.length > 0,
      'expected a non-empty error message for a 51-char name');
  });

  it('clears the error message on a subsequent valid submission', function () {
    var fixture = setupDOM();
    GreetingModule.setUserName('a'.repeat(51)); // trigger error
    GreetingModule.setUserName('Alex');         // valid — should clear error
    assert.equal(fixture.errorEl.textContent, '');
  });

  it('accepts an empty string submission without error', function () {
    var fixture = setupDOM();
    GreetingModule.setUserName('');
    assert.equal(fixture.errorEl.textContent, '');
  });

  it('accepts a whitespace-only string (trims to empty) without error', function () {
    var fixture = setupDOM();
    GreetingModule.setUserName('   ');
    assert.equal(fixture.errorEl.textContent, '');
  });
});
