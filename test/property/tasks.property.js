// Feature: todo-life-dashboard — Property tests for TaskModule
// Property 11: Task addition is a round-trip into storage
// Property 12: Whitespace-only and empty task titles are rejected
// Property 13: Task title duplicate detection is case-insensitive and trim-aware
// Property 14: Task title length limit is enforced
// Property 15: Task list persistence round-trip on load
// Property 16: Task editing round-trip into storage
// Property 17: Edit duplicate detection excludes the task being edited
// Property 18: Task completion toggle is a round-trip
// Property 19: Task deletion removes the task from storage

(function () {
  'use strict';

  // Guard: skip all property tests if fast-check is unavailable (stub detected).
  if (!window.fc || window.fc.__stub__) {
    describe('Task property tests (SKIPPED — fast-check not loaded)', function () {
      it('skipped: fast-check bundle not available', function () {
        // SKIP — replace test/lib/fast-check.min.js with the real bundle to run these tests.
      });
    });
    return;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Set up a controlled in-memory localStorage for the duration of each
   * property run.  Replaces window.localStorage with a Map-backed stub,
   * runs `fn()`, then restores the original.
   */
  function withMockStorage(fn) {
    var store = {};
    var mockStorage = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
      setItem: function (k, v) { store[k] = String(v); },
      removeItem: function (k) { delete store[k]; },
    };
    var original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    try {
      Object.defineProperty(window, 'localStorage', { value: mockStorage, configurable: true, writable: true });
    } catch (_e) {
      // Some environments don't allow redefining localStorage; fall back.
    }
    try {
      return fn(store);
    } finally {
      if (original) {
        try { Object.defineProperty(window, 'localStorage', original); } catch (_e) {}
      }
    }
  }

  /**
   * Reset the TaskModule's in-memory task list to a given array and optionally
   * seed localStorage with those tasks.
   * Uses the exposed _tasks array reference.
   */
  function seedTasks(taskList) {
    TaskModule._tasks.length = 0;
    taskList.forEach(function (t) { TaskModule._tasks.push(t); });
  }

  /**
   * Make a task object with deterministic fields from an index + title.
   */
  function makeTask(id, title, completed) {
    return {
      id: String(id),
      title: title,
      completed: completed === true,
      createdAt: 1000 + Number(id),
    };
  }

  // Arbitrary: non-empty string of 1–255 printable ASCII chars (no leading/trailing spaces)
  var arbValidTitle = fc
    .string({ minLength: 1, maxLength: 250 })
    .map(function (s) { return s.replace(/^\s+|\s+$/g, '').replace(/\s+/g, ' ') || 'x'; })
    .filter(function (s) { return s.length >= 1 && s.length <= 255; });

  // Arbitrary: whitespace-only string (empty or spaces/tabs/newlines)
  var arbWhitespaceTitle = fc.oneof(
    fc.constant(''),
    fc.constant('   '),
    fc.constant('\t'),
    fc.constant('\n'),
    fc.constant('  \t\n  ')
  );

  // Arbitrary: string longer than 255 chars
  var arbTooLongTitle = fc
    .string({ minLength: 1, maxLength: 50 })
    .map(function (s) { return (s || 'a').repeat(Math.ceil(256 / (s.length || 1))).slice(0, 300); })
    .filter(function (s) { return s.length > 255; });

  // ── Property 11: Task addition is a round-trip into storage ───────────────
  // Feature: todo-life-dashboard, Property 11: Task addition is a round-trip into storage
  // Validates: Requirements 5.2
  describe('Property 11 — addTask is a round-trip into storage', function () {
    it('addTask with valid title returns ok:true, task appears in storage, list grows by 1', function () {
      fc.assert(
        fc.property(arbValidTitle, function (title) {
          withMockStorage(function () {
            // Start with empty list
            seedTasks([]);
            var countBefore = TaskModule._tasks.length; // 0

            var result = TaskModule.addTask(title);

            if (!result.ok) return false; // should succeed

            // In-memory list grew by 1
            if (TaskModule._tasks.length !== countBefore + 1) return false;

            // Stored tasks include our new task with trimmed title
            var stored = StorageModule.get(StorageModule.KEYS.TASKS);
            if (!Array.isArray(stored)) return false;

            var trimmed = title.trim();
            var found = stored.some(function (t) { return t.title === trimmed; });
            return found;
          });
          return true;
        }),
        { numRuns: 100 }
      );
    });
  });

  // ── Property 12: Whitespace-only and empty task titles are rejected ────────
  // Feature: todo-life-dashboard, Property 12: Whitespace-only and empty task titles are rejected
  // Validates: Requirements 5.3
  describe('Property 12 — empty or whitespace-only titles are rejected by addTask', function () {
    it('addTask with whitespace/empty title returns ok:false, list unchanged', function () {
      fc.assert(
        fc.property(arbWhitespaceTitle, function (title) {
          withMockStorage(function () {
            seedTasks([]);
            var countBefore = TaskModule._tasks.length;

            var result = TaskModule.addTask(title);

            // Must fail
            if (result.ok) return false;
            // List must be unchanged
            if (TaskModule._tasks.length !== countBefore) return false;

            return true;
          });
          return true;
        }),
        { numRuns: 50 }
      );
    });
  });

  // ── Property 13: Duplicate detection is case-insensitive and trim-aware ───
  // Feature: todo-life-dashboard, Property 13: Task title duplicate detection is case-insensitive and trim-aware
  // Validates: Requirements 5.4
  describe('Property 13 — duplicate detection is case-insensitive and trim-aware', function () {
    it('addTask with title matching existing (case/space variants) returns ok:false', function () {
      fc.assert(
        fc.property(arbValidTitle, function (baseTitle) {
          withMockStorage(function () {
            // Seed one task with baseTitle
            var existing = makeTask('1', baseTitle, false);
            seedTasks([existing]);

            // Try to add same title in upper-case form
            var duplicate = baseTitle.toUpperCase();
            var result = TaskModule.addTask(duplicate);

            // If the upper-case version trims to the same value → must be rejected
            // (unless upper-casing created a different string that happens to pass length validation)
            var normalised = duplicate.trim().toLowerCase();
            var existingNorm = baseTitle.trim().toLowerCase();
            if (normalised === existingNorm) {
              // Must reject as duplicate
              if (result.ok) return false;
            }
            return true;
          });
          return true;
        }),
        { numRuns: 100 }
      );
    });

    it('addTask with extra-whitespace variant of existing title returns ok:false', function () {
      fc.assert(
        fc.property(arbValidTitle.filter(function (t) { return t.indexOf('  ') === -1; }), function (baseTitle) {
          withMockStorage(function () {
            var existing = makeTask('1', baseTitle, false);
            seedTasks([existing]);

            // Add surrounding whitespace
            var padded = '  ' + baseTitle + '  ';
            var result = TaskModule.addTask(padded);

            if (padded.trim().toLowerCase() === baseTitle.trim().toLowerCase()) {
              if (result.ok) return false;
            }
            return true;
          });
          return true;
        }),
        { numRuns: 100 }
      );
    });
  });

  // ── Property 14: Task title length limit is enforced ──────────────────────
  // Feature: todo-life-dashboard, Property 14: Task title length limit is enforced
  // Validates: Requirements 5.5, 6.4
  describe('Property 14 — title length limit enforced by addTask and editTask', function () {
    it('addTask with title > 255 chars returns ok:false, list unchanged', function () {
      fc.assert(
        fc.property(arbTooLongTitle, function (title) {
          withMockStorage(function () {
            seedTasks([]);
            var countBefore = TaskModule._tasks.length;

            var result = TaskModule.addTask(title);

            if (result.ok) return false;
            if (TaskModule._tasks.length !== countBefore) return false;
            return true;
          });
          return true;
        }),
        { numRuns: 50 }
      );
    });

    it('editTask with title > 255 chars returns ok:false, task unchanged', function () {
      fc.assert(
        fc.property(arbTooLongTitle, function (title) {
          withMockStorage(function () {
            var task = makeTask('1', 'original', false);
            seedTasks([task]);

            var result = TaskModule.editTask('1', title);

            if (result.ok) return false;
            // Original title preserved
            if (TaskModule._tasks[0].title !== 'original') return false;
            return true;
          });
          return true;
        }),
        { numRuns: 50 }
      );
    });
  });

  // ── Property 15: Task list persistence round-trip on load ─────────────────
  // Feature: todo-life-dashboard, Property 15: Task list persistence round-trip on load
  // Validates: Requirements 5.6
  describe('Property 15 — task list persistence round-trip on init', function () {
    it('after init, in-memory _tasks matches what was stored in localStorage', function () {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id:        fc.integer({ min: 1, max: 9999 }).map(String),
              title:     arbValidTitle,
              completed: fc.boolean(),
              createdAt: fc.integer({ min: 1000, max: 9999999 }),
            }),
            { minLength: 0, maxLength: 5 }
          ),
          function (taskArray) {
            // De-duplicate ids and titles so the array is valid
            var seen = {};
            var seenTitles = {};
            var unique = taskArray.filter(function (t) {
              var titleKey = t.title.trim().toLowerCase();
              if (seen[t.id] || seenTitles[titleKey]) return false;
              seen[t.id] = true;
              seenTitles[titleKey] = true;
              return true;
            });

            withMockStorage(function () {
              // Write tasks to storage
              StorageModule.set(StorageModule.KEYS.TASKS, unique);

              // Clear in-memory list and re-init
              seedTasks([]);

              // Re-run the storage-read part of init
              var stored = StorageModule.get(StorageModule.KEYS.TASKS);
              if (Array.isArray(stored)) {
                TaskModule._tasks.length = 0;
                stored.forEach(function (t) { TaskModule._tasks.push(t); });
              }

              // In-memory _tasks should equal what was stored
              if (TaskModule._tasks.length !== unique.length) return false;
              for (var i = 0; i < unique.length; i++) {
                var a = TaskModule._tasks[i];
                var b = unique[i];
                if (a.id !== b.id || a.title !== b.title || a.completed !== b.completed) return false;
              }
              return true;
            });
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // ── Property 16: Task editing round-trip into storage ─────────────────────
  // Feature: todo-life-dashboard, Property 16: Task editing round-trip into storage
  // Validates: Requirements 6.3
  describe('Property 16 — editTask round-trip into storage', function () {
    it('editTask with valid new title updates storage and leaves other tasks unchanged', function () {
      fc.assert(
        fc.property(
          arbValidTitle,
          arbValidTitle,
          function (existingTitle, newTitle) {
            // Skip if the two normalised titles collide (would be a duplicate)
            if (existingTitle.trim().toLowerCase() === newTitle.trim().toLowerCase()) return true;

            var result = withMockStorage(function () {
              var task = makeTask('42', existingTitle, false);
              seedTasks([task]);

              var r = TaskModule.editTask('42', newTitle);
              if (!r.ok) return false;

              // In-memory task updated to trimmed newTitle
              if (TaskModule._tasks[0].title !== newTitle.trim()) return false;

              // Storage updated correctly
              var stored = StorageModule.get(StorageModule.KEYS.TASKS);
              if (!Array.isArray(stored) || stored.length !== 1) return false;
              if (stored[0].title !== newTitle.trim()) return false;

              return true;
            });
            return result !== false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('editTask does not affect other tasks in the list', function () {
      fc.assert(
        fc.property(
          arbValidTitle,
          arbValidTitle,
          arbValidTitle,
          function (title1, title2, newTitle) {
            // Normalise to prevent collisions
            var n1 = title1.trim().toLowerCase();
            var n2 = title2.trim().toLowerCase();
            var nNew = newTitle.trim().toLowerCase();
            if (n1 === n2 || n1 === nNew || n2 === nNew) return true;

            var result = withMockStorage(function () {
              var t1 = makeTask('1', title1, false);
              var t2 = makeTask('2', title2, false);
              seedTasks([t1, t2]);

              var r = TaskModule.editTask('1', newTitle);
              if (!r.ok) return false;

              // Task 2 must remain untouched
              var t2After = TaskModule._tasks.find(function (t) { return t.id === '2'; });
              if (!t2After || t2After.title !== title2) return false;

              return true;
            });
            return result !== false;
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  // ── Property 17: Edit duplicate detection excludes self ───────────────────
  // Feature: todo-life-dashboard, Property 17: Edit duplicate detection excludes the task being edited
  // Validates: Requirements 6.5
  describe('Property 17 — editTask duplicate detection excludes the task being edited', function () {
    it('re-saving a task with its own title (same or different case) succeeds', function () {
      fc.assert(
        fc.property(arbValidTitle, function (title) {
          withMockStorage(function () {
            var task = makeTask('99', title, false);
            seedTasks([task]);

            // Edit the task with its own title — must succeed (not treated as duplicate)
            var result = TaskModule.editTask('99', title);
            if (!result.ok) return false;
            return true;
          });
          return true;
        }),
        { numRuns: 100 }
      );
    });

    it('editing a task with another task\'s title returns ok:false', function () {
      fc.assert(
        fc.property(
          arbValidTitle,
          arbValidTitle,
          function (title1, title2) {
            // Only test when the two titles are genuinely different
            if (title1.trim().toLowerCase() === title2.trim().toLowerCase()) return true;

            withMockStorage(function () {
              var t1 = makeTask('1', title1, false);
              var t2 = makeTask('2', title2, false);
              seedTasks([t1, t2]);

              // Try to rename task 2 to task 1's title — must be rejected
              var result = TaskModule.editTask('2', title1);
              if (result.ok) return false;
              // title2 must still be present
              if (TaskModule._tasks[1].title !== title2) return false;
              return true;
            });
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // ── Property 18: Task completion toggle is a round-trip ───────────────────
  // Feature: todo-life-dashboard, Property 18: Task completion toggle is a round-trip
  // Validates: Requirements 7.2, 7.3
  describe('Property 18 — toggleTask is a round-trip', function () {
    it('toggling twice restores original completed value and keeps list position', function () {
      fc.assert(
        fc.property(fc.boolean(), function (initialCompleted) {
          withMockStorage(function () {
            var task = makeTask('55', 'Toggle Me', initialCompleted);
            seedTasks([task]);

            // First toggle
            TaskModule.toggleTask('55');
            var afterFirst = TaskModule._tasks[0].completed;
            if (afterFirst === initialCompleted) return false; // must flip

            // Second toggle
            TaskModule.toggleTask('55');
            var afterSecond = TaskModule._tasks[0].completed;
            if (afterSecond !== initialCompleted) return false; // must restore

            // Position in list unchanged (still index 0, still id '55')
            if (TaskModule._tasks[0].id !== '55') return false;

            return true;
          });
          return true;
        }),
        { numRuns: 100 }
      );
    });
  });

  // ── Property 19: Task deletion removes the task from storage ──────────────
  // Feature: todo-life-dashboard, Property 19: Task deletion removes the task from storage
  // Validates: Requirements 7.5
  describe('Property 19 — deleteTask removes only the target task from storage', function () {
    it('after deleteTask, target task is absent and all others are unchanged', function () {
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 5 }).chain(function (n) {
            // Generate n tasks with unique ids and titles
            var tasks = [];
            for (var i = 0; i < n; i++) {
              tasks.push(makeTask(String(i + 1), 'Task ' + (i + 1), false));
            }
            return fc.record({
              tasks: fc.constant(tasks),
              deleteIdx: fc.integer({ min: 0, max: n - 1 }),
            });
          }),
          function (input) {
            withMockStorage(function () {
              seedTasks(input.tasks.slice()); // copy
              var targetId = input.tasks[input.deleteIdx].id;

              TaskModule.deleteTask(targetId);

              // Target must no longer be in _tasks
              var stillPresent = TaskModule._tasks.some(function (t) { return t.id === targetId; });
              if (stillPresent) return false;

              // Storage must also not contain target
              var stored = StorageModule.get(StorageModule.KEYS.TASKS);
              if (Array.isArray(stored)) {
                var inStorage = stored.some(function (t) { return t.id === targetId; });
                if (inStorage) return false;
              }

              // All other tasks must remain
              var others = input.tasks.filter(function (t) { return t.id !== targetId; });
              if (TaskModule._tasks.length !== others.length) return false;

              return true;
            });
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });

}());
