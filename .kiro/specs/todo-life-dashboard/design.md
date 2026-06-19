# Design Document: To-Do List Life Dashboard

## Overview

The To-Do List Life Dashboard is a self-contained, client-side single-page application (SPA) built exclusively with HTML5, CSS3, and Vanilla JavaScript (ES6+). It requires no build step, no bundler, no framework, and no backend — it runs directly in any modern browser by opening `index.html`.

The application integrates four functional widgets on a single page:

1. **Greeting Widget** — displays the current time (updated every second), today's date, and a time-of-day greeting personalised with an optional user name.
2. **Pomodoro Timer** — a configurable countdown timer with start/stop/reset controls and an audible alert on completion.
3. **Task Manager** — a to-do list supporting add, edit, complete-toggle, and delete operations, with full duplicate detection.
4. **Quick Links** — a bookmarks launcher that opens saved URLs in new tabs.

All user data is persisted exclusively in `window.localStorage`. The app degrades gracefully when Local Storage is unavailable (e.g., private browsing mode).

### Design Goals

- **Zero dependencies** — no npm, no CDN scripts, no external fonts.
- **Single-file outputs** — one CSS file (`css/style.css`) and one JS file (`js/app.js`).
- **Progressive enhancement** — the page is readable and partially usable even with JS disabled.
- **Accessibility** — semantic HTML, ARIA labels on interactive controls, and keyboard navigation support.

---

## Architecture

The application follows a **Module Pattern** using Vanilla JS IIFE modules within a single `js/app.js` file. Each widget is encapsulated as a module with its own state, DOM references, and event listeners. A shared `Storage` utility wraps all `localStorage` access, providing consistent error handling.

### High-Level Architecture Diagram

```mermaid
graph TD
    subgraph Browser
        HTML[index.html]
        CSS[css/style.css]
        JS[js/app.js]
    end

    subgraph js/app.js Modules
        Storage[StorageModule]
        Greeting[GreetingModule]
        Timer[TimerModule]
        Tasks[TaskModule]
        Links[QuickLinksModule]
        Theme[ThemeModule]
    end

    subgraph Persistence
        LS[(localStorage)]
    end

    HTML --> CSS
    HTML --> JS
    JS --> Storage
    Storage --> LS

    Greeting --> Storage
    Timer --> Storage
    Tasks --> Storage
    Links --> Storage
    Theme --> Storage
```

### Data Flow

```
User Interaction
      │
      ▼
DOM Event Listener (in module)
      │
      ▼
Validation Logic (in module)
      │          │
   valid        invalid
      │          │
      ▼          ▼
 Update          Show
 In-Memory       Error
 State           Message
      │
      ▼
StorageModule.save()
      │
      ▼
  localStorage
      │
      ▼
Re-render DOM
```

### Module Responsibilities

| Module | Responsibility |
|---|---|
| `StorageModule` | Wraps `localStorage` get/set/remove; catches errors; detects unavailability |
| `GreetingModule` | Time/date display, greeting text logic, user name I/O |
| `TimerModule` | Countdown state machine, `setInterval` control, audio alert |
| `TaskModule` | Task CRUD, duplicate detection, list rendering |
| `QuickLinksModule` | Link CRUD, URL validation, new-tab navigation |
| `ThemeModule` | Theme toggle, CSS class application, persistence |

---

## Components and Interfaces

### StorageModule

```js
StorageModule = {
  isAvailable(): boolean,
  get(key: string): any | null,
  set(key: string, value: any): boolean,     // returns false on error
  remove(key: string): boolean,
  KEYS: {
    USER_NAME: 'dashboard_userName',
    POMODORO_DURATION: 'dashboard_pomodoroDuration',
    TASKS: 'dashboard_tasks',
    LINKS: 'dashboard_links',
    THEME: 'dashboard_theme',
  }
}
```

All values are JSON-serialised before writing and JSON-parsed after reading. Any `localStorage` exception is caught; the module sets an internal `available` flag on first access.

### GreetingModule

```js
GreetingModule = {
  init(): void,              // starts clock interval, reads name from storage
  setUserName(name: string): void,
  getGreetingText(hour: number): string,   // pure function: hour → greeting phrase
  formatTime(date: Date): string,          // pure function: Date → "HH:MM:SS"
  formatDate(date: Date): string,          // pure function: Date → "Weekday, DD Month YYYY"
  _tick(): void,             // called every second by setInterval
}
```

**Greeting rules** (pure logic, no side effects):

| Hour range | Greeting |
|---|---|
| 05–11 | Good Morning |
| 12–17 | Good Afternoon |
| 18–20 | Good Evening |
| 21–23, 00–04 | Good Night |

### TimerModule

```js
TimerModule = {
  init(): void,
  start(): void,
  stop(): void,
  reset(): void,
  setDuration(minutes: number): void,   // validates 1–120, saves to storage
  _tick(): void,                        // decrements remainingSeconds
  _onComplete(): void,                  // plays audio, shows notification
  _updateUI(): void,                    // syncs MM:SS display + button states
}
```

**Timer state machine:**

```
         start()
IDLE ─────────────► RUNNING
 ▲                      │
 │     stop()           │  stop()
 │  ◄─────────────── RUNNING
 │
 │     reset()
 └──────────────── PAUSED
                      │
              start() │
              ────────►RUNNING
                      │
              _tick() │ (remainingSeconds === 0)
              ────────► DONE ──reset()──► IDLE
```

Internal state object:
```js
{
  durationMinutes: number,   // 1–120
  remainingSeconds: number,
  status: 'idle' | 'running' | 'paused' | 'done',
  intervalId: number | null,
}
```

Button enable/disable rules:

| State | Start | Stop | Reset |
|---|---|---|---|
| idle | enabled | disabled | enabled |
| running | disabled | enabled | disabled |
| paused | enabled | disabled | enabled |
| done | enabled | disabled | enabled |

### TaskModule

```js
TaskModule = {
  init(): void,
  addTask(title: string): Result,         // validates, deduplicates, persists
  editTask(id: string, newTitle: string): Result,
  toggleTask(id: string): Result,
  deleteTask(id: string): Result,
  _renderList(): void,
  _validate(title: string): ValidationResult,
  _isDuplicate(title: string, excludeId?: string): boolean,
}
```

`Result` type:
```js
{ ok: boolean, error?: string }
```

### QuickLinksModule

```js
QuickLinksModule = {
  init(): void,
  addLink(label: string, url: string): Result,
  deleteLink(id: string): Result,
  _validateLabel(label: string): ValidationResult,
  _validateUrl(url: string): ValidationResult,
  _renderLinks(): void,
}
```

### ThemeModule

```js
ThemeModule = {
  init(): void,
  toggle(): void,
  apply(theme: 'light' | 'dark'): void,
}
```

Theme is applied by toggling a CSS class on `<html>` or `<body>`:
```css
/* default = light */
body { --bg: #ffffff; --text: #111111; }
body.dark { --bg: #1a1a2e; --text: #e0e0e0; }
```

---

## Data Models

All data lives exclusively in `localStorage` as JSON strings.

### Task

```js
{
  id: string,          // crypto.randomUUID() or Date.now().toString()
  title: string,       // 1–255 chars (trimmed)
  completed: boolean,
  createdAt: number,   // Unix timestamp ms
}
```

localStorage key: `dashboard_tasks` → `Task[]` (JSON array)

### Link

```js
{
  id: string,
  label: string,       // 1–100 chars
  url: string,         // must start with http:// or https://
  createdAt: number,
}
```

localStorage key: `dashboard_links` → `Link[]` (JSON array)

### Scalar values

| localStorage key | Type | Default |
|---|---|---|
| `dashboard_userName` | `string` (≤50 chars) | `""` |
| `dashboard_pomodoroDuration` | `number` (1–120) | `25` |
| `dashboard_theme` | `"light"` \| `"dark"` | `"light"` |

### Validation Rules Summary

| Field | Rule |
|---|---|
| Task title | 1–255 chars after trim; unique (case-insensitive) |
| User name | 0–50 chars; empty string removes the name |
| Pomodoro duration | Integer 1–120 |
| Link label | 1–100 chars |
| Link URL | Non-empty; starts with `http://` or `https://` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Greeting text covers all hours without gaps

*For any* integer hour in [0, 23], `getGreetingText(hour)` SHALL return exactly one of "Good Morning", "Good Afternoon", "Good Evening", or "Good Night", with no hour left unhandled and no hour mapped to more than one greeting.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 2: Time formatting is correct and consistent

*For any* `Date` object, `formatTime(date)` SHALL return a string matching `/^\d{2}:\d{2}:\d{2}$/` where the two-digit segments equal `date.getHours()`, `date.getMinutes()`, and `date.getSeconds()` zero-padded respectively.

**Validates: Requirements 1.1**

---

### Property 3: Date formatting is correct and consistent

*For any* `Date` object, `formatDate(date)` SHALL return a string in the form `"Weekday, DD Month YYYY"` where `Weekday`, `DD`, `Month`, and `YYYY` are correct for that date.

**Validates: Requirements 1.2**

---

### Property 4: User name persistence round-trip

*For any* name string of length 1–50, after `saveUserName(name)`, a subsequent call to `StorageModule.get(KEYS.USER_NAME)` SHALL return the exact same string; and after `GreetingModule.init()` with that value in storage, the greeting displayed SHALL include that name as a suffix.

**Validates: Requirements 2.2, 2.4**

---

### Property 5: User name validation rejects invalid lengths

*For any* name string of length greater than 50 characters, attempting to save it SHALL be rejected — the storage key SHALL remain unchanged and a validation error message SHALL be produced.

**Validates: Requirements 2.5**

---

### Property 6: Timer countdown decrements correctly

*For any* initial `remainingSeconds` value greater than 0, after N invocations of `_tick()` (with N ≤ initial value), `remainingSeconds` SHALL equal `initialValue − N`.

**Validates: Requirements 3.2**

---

### Property 7: Timer MM:SS display format is always correct

*For any* integer `seconds` in [0, 7200] (0 to 120 minutes), `formatMMSS(seconds)` SHALL return a string matching `/^\d{2}:\d{2}$/` where the minutes and seconds parts are mathematically correct and zero-padded.

**Validates: Requirements 3.6**

---

### Property 8: Timer button states are always consistent with timer status

*For any* timer status (`idle`, `running`, `paused`, `done`), the Start/Stop/Reset button enable states SHALL exactly match the specification table: running → Start:off, Stop:on, Reset:off; all other states → Start:on, Stop:off, Reset:on.

**Validates: Requirements 3.7, 3.8**

---

### Property 9: Pomodoro duration persistence round-trip

*For any* integer `d` in [1, 120], after `setDuration(d)`, `StorageModule.get(KEYS.POMODORO_DURATION)` SHALL equal `d`, `remainingSeconds` SHALL equal `d × 60`, and after a subsequent `TimerModule.init()` with `d` in storage, `durationMinutes` SHALL equal `d`.

**Validates: Requirements 4.3, 4.4, 4.5, 3.4**

---

### Property 10: Pomodoro duration validation rejects out-of-range values

*For any* integer `d` less than 1 or greater than 120, `setDuration(d)` SHALL return a validation error and leave storage and timer state unchanged.

**Validates: Requirements 4.2**

---

### Property 11: Task addition is a round-trip into storage

*For any* non-empty string `title` of 1–255 characters (after trimming), `addTask(title)` SHALL return `{ ok: true }`, the task SHALL appear in `StorageModule.get(KEYS.TASKS)` with the trimmed title, and the in-memory task list SHALL grow by exactly one.

**Validates: Requirements 5.2**

---

### Property 12: Whitespace-only and empty task titles are rejected

*For any* string composed entirely of whitespace characters (including the empty string), `addTask(title)` SHALL return `{ ok: false }` and leave the task list and storage unchanged.

**Validates: Requirements 5.3**

---

### Property 13: Task title duplicate detection is case-insensitive and trim-aware

*For any* existing task with title `T`, and *for any* string `s` such that `s.trim().toLowerCase() === T.trim().toLowerCase()`, `addTask(s)` SHALL return `{ ok: false }` with a duplicate error and leave the task list unchanged.

**Validates: Requirements 5.4**

---

### Property 14: Task title length limit is enforced

*For any* string of length greater than 255 characters, both `addTask()` and `editTask()` SHALL return `{ ok: false }` with a length validation error and leave the task list unchanged.

**Validates: Requirements 5.5, 6.4**

---

### Property 15: Task list persistence round-trip on load

*For any* array of tasks stored in `localStorage`, after `TaskModule.init()`, the in-memory tasks array SHALL be structurally equal to the stored array (same ids, titles, and completion states).

**Validates: Requirements 5.6**

---

### Property 16: Task editing round-trip into storage

*For any* task `t` and *for any* valid new title `newTitle` (non-empty after trim, ≤255 chars, not matching any other task title case-insensitively), `editTask(t.id, newTitle)` SHALL return `{ ok: true }`, the task in storage SHALL have `title === newTitle.trim()`, and no other task SHALL be affected.

**Validates: Requirements 6.3**

---

### Property 17: Edit duplicate detection excludes the task being edited

*For any* task `t` and *for any* string `s` such that `s.trim().toLowerCase()` matches any *other* task's title (case-insensitively), `editTask(t.id, s)` SHALL return `{ ok: false }` and leave the task list unchanged. Editing a task with its own current title (same case or different case) SHALL succeed if no other task has that title.

**Validates: Requirements 6.5**

---

### Property 18: Task completion toggle is a round-trip

*For any* task `t`, calling `toggleTask(t.id)` twice SHALL restore `t.completed` to its original value, and the task's position in the list SHALL be unchanged throughout both operations.

**Validates: Requirements 7.2, 7.3**

---

### Property 19: Task deletion removes the task from storage

*For any* task `t` present in the list, after `deleteTask(t.id)`, no task with `id === t.id` SHALL appear in `StorageModule.get(KEYS.TASKS)`, and all other tasks SHALL remain unchanged.

**Validates: Requirements 7.5**

---

### Property 20: Valid link addition is a round-trip into storage

*For any* label string of 1–100 characters and *for any* URL string starting with `http://` or `https://`, `addLink(label, url)` SHALL return `{ ok: true }` and the link SHALL appear in `StorageModule.get(KEYS.LINKS)` with the exact label and url values.

**Validates: Requirements 8.2**

---

### Property 21: Link validation rejects invalid labels and URLs

*For any* combination where the label is empty, exceeds 100 characters, the URL is empty, or the URL does not start with `http://` or `https://`, `addLink(label, url)` SHALL return `{ ok: false }` identifying the specific invalid field, and storage SHALL remain unchanged.

**Validates: Requirements 8.3, 8.4**

---

### Property 22: Link deletion removes only the target link

*For any* link `l` present in the list, after `deleteLink(l.id)`, no link with `id === l.id` SHALL appear in `StorageModule.get(KEYS.LINKS)`, and all other links SHALL remain unchanged.

**Validates: Requirements 8.7**

---

### Property 23: Theme persistence round-trip

*For any* theme value `'light'` or `'dark'`, after `ThemeModule.apply(theme)`, `StorageModule.get(KEYS.THEME)` SHALL equal that theme; and after a subsequent `ThemeModule.init()` with that value in storage, the `<body>` element SHALL have the `dark` CSS class present if and only if the stored theme is `'dark'`.

**Validates: Requirements 9.3, 9.4**

---

## Error Handling

### localStorage Unavailability

Detected once at startup by `StorageModule.isAvailable()`. Strategy:

1. Attempt a test write/read/delete on a sentinel key.
2. If any step throws, set `StorageModule._available = false`.
3. All subsequent `set()` / `get()` calls no-op gracefully and return `null` / `false`.
4. A single non-blocking banner is rendered at the top of the page: _"Storage unavailable — changes will not be saved."_
5. All widgets continue functioning in-memory for the session.

### localStorage Write Errors (mid-session)

Even after a successful startup check, individual writes can fail (e.g., storage quota exceeded). Each `StorageModule.set()` call wraps `localStorage.setItem()` in a `try/catch`. On failure:

- Returns `false` to the calling module.
- The calling module reverts its in-memory state to the pre-operation value.
- Displays an inline error message to the user (e.g., "Failed to save — storage may be full.").

This behaviour is explicitly required for Task toggle and delete operations (Requirement 7.6).

### Input Validation Errors

All validation is synchronous and happens before any state mutation. Validation functions return a `ValidationResult`:

```js
{ valid: boolean, message?: string }
```

Error messages are displayed adjacent to the relevant input field using a `<span role="alert">` element, ensuring screen-reader accessibility. Errors are cleared on the next valid submission or when the field is focused.

### Timer Completion

When `remainingSeconds` reaches 0:

1. The `setInterval` is cleared.
2. Status transitions to `'done'`.
3. An `AudioContext` beep is generated programmatically (no audio file dependency).
4. A visible notification `<div role="status">` is shown: _"Pomodoro complete! Take a break."_
5. Button states update per the idle/done rule (Start enabled, Stop disabled, Reset enabled).

### Graceful Degradation for `AudioContext`

If `new AudioContext()` throws (e.g., browser policy blocks autoplay), the error is caught silently — the visual notification still fires.

---

## Testing Strategy

This feature is suitable for property-based testing because its core logic consists of pure functions (formatters, validators, state-machine transitions) that have clear input/output behavior and large input spaces.

### Dual Testing Approach

**Unit Tests** (example-based):
- Verify specific examples, edge cases, and integration points.
- Test: default values on init, specific UI interaction flows (cancel edit, window.open for links), LocalStorage unavailability fallback, AudioContext error handling.

**Property Tests** (universally quantified):
- Verify the 23 correctness properties listed in the Correctness Properties section.
- Each property is implemented as a single property-based test.

### PBT Library

Since this is a Vanilla JS project with no build tooling, property-based tests SHALL use **[fast-check](https://github.com/dubzzz/fast-check)** loaded via a CDN `<script>` tag in the test HTML file, or as a single bundled file kept in a `test/` directory. fast-check runs in the browser without a bundler.

Alternatively, tests may be run in Node.js using fast-check via `npm` in a separate `test/` directory, keeping production code free of any dependencies.

### Test Configuration

- Minimum **100 iterations** per property test (fast-check default is 100).
- Each property test is tagged with a comment referencing the design property:
  ```js
  // Feature: todo-life-dashboard, Property 1: Greeting text covers all hours without gaps
  fc.assert(fc.property(fc.integer({ min: 0, max: 23 }), (hour) => { ... }));
  ```

### Coverage Targets by Category

| Category | Approach |
|---|---|
| Pure formatting functions | Property-based (Properties 1, 2, 3, 7) |
| Validation logic | Property-based (Properties 5, 10, 12, 13, 14, 21) |
| State mutation + persistence round-trips | Property-based (Properties 4, 9, 11, 15, 16, 20, 22, 23) |
| Toggle / idempotence | Property-based (Properties 18) |
| Timer state machine | Property-based (Properties 6, 8) |
| Duplicate detection | Property-based (Properties 13, 17) |
| Default values on first load | Edge-case unit tests |
| localStorage failure recovery | Edge-case unit tests with mocked localStorage |
| UI interactions (window.open, DOM focus) | Example-based unit tests |
| Technical constraints (single file, no deps) | Code review / linting |
| Cross-browser compatibility | Manual browser testing (Chrome 109+, Firefox 109+, Edge 109+, Safari 16+) |

### Test File Structure

```
test/
  unit/
    greeting.test.js
    timer.test.js
    tasks.test.js
    links.test.js
    theme.test.js
    storage.test.js
  property/
    greeting.property.js
    timer.property.js
    tasks.property.js
    links.property.js
    theme.property.js
  index.html         # test runner (loads fast-check + test files)
```

### Notes on UI Testing

Requirements 3.7/3.8 (button states) and 9.2 (theme applied within 100ms) involve DOM state. These are tested by directly invoking module methods against a real or mocked DOM, then asserting element attributes — not by simulating full browser clicks. This keeps tests fast and deterministic.
