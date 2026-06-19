# Implementation Plan: To-Do List Life Dashboard

## Overview

Build a self-contained client-side SPA using only HTML5, CSS3, and Vanilla JavaScript (ES6+). The app is structured as a single `index.html` with one `css/style.css` and one `js/app.js`. All modules follow the IIFE pattern. All data is persisted exclusively in `localStorage`. A separate `test/` directory holds property-based and unit tests using fast-check (no build step required).

---

## Tasks

- [x] 1. Set up project structure and static HTML shell
  - Create `index.html` with semantic HTML5 layout: `<header>`, four `<section>` widgets (greeting, timer, tasks, quick-links), and a `<footer>` with the theme toggle button
  - Create `css/style.css` with CSS custom properties (`--bg`, `--text`, etc.) for light and dark themes; add `body.dark` overrides
  - Create `js/app.js` as an empty file with a top-level `DOMContentLoaded` listener that will wire all modules
  - Create `test/index.html` test runner that loads fast-check from a local bundled file at `test/lib/fast-check.min.js`
  - Create empty stubs for `test/unit/` and `test/property/` test files
  - _Requirements: 10.1, 10.2, 10.5, 10.6_

- [x] 2. Implement `StorageModule`
  - [x] 2.1 Write `StorageModule` IIFE in `js/app.js`
    - Implement `isAvailable()` using a test write/read/delete sentinel key
    - Implement `get(key)`, `set(key, value)`, `remove(key)` with JSON serialisation and `try/catch` on every call
    - Expose `KEYS` constants object
    - Render the non-blocking unavailability banner (`"Storage unavailable — changes will not be saved."`) when `isAvailable()` returns false
    - _Requirements: 10.3, 2.6, 9.6, 7.6, 10.7_

- [x] 3. Implement `ThemeModule`
  - [x] 3.1 Write `ThemeModule` IIFE in `js/app.js`
    - Implement `apply(theme)`: toggle `body.dark` CSS class and call `StorageModule.set(KEYS.THEME, theme)`
    - Implement `toggle()`: read current theme and flip it via `apply()`
    - Implement `init()`: read theme from storage (default `'light'`), call `apply()`; fall back gracefully on invalid/unavailable value
    - Wire the theme toggle button's `click` event to `toggle()`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [x] 4. Implement `GreetingModule`
  - [x] 4.1 Write pure helper functions in `js/app.js`
    - Implement `formatTime(date)`: returns `"HH:MM:SS"` zero-padded from `date.getHours/Minutes/Seconds()`
    - Implement `formatDate(date)`: returns `"Weekday, DD Month YYYY"` using the correct locale-independent name arrays
    - Implement `getGreetingText(hour)`: maps [0–4] → "Good Night", [5–11] → "Good Morning", [12–17] → "Good Afternoon", [18–20] → "Good Evening", [21–23] → "Good Night"
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 4.5 Write `GreetingModule` IIFE in `js/app.js`
    - Implement `init()`: read `KEYS.USER_NAME` from storage, populate the name input, start `setInterval(_tick, 1000)`
    - Implement `_tick()`: call `formatTime`, `formatDate`, `getGreetingText`; render the greeting including name suffix if present
    - Implement `setUserName(name)`: validate ≤50 chars, save to storage, update greeting immediately; reject >50 chars with inline error; clear name on empty string submission
    - Wire the name input form's submit event to `setUserName()`
    - _Requirements: 1.7, 1.8, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [ ] 5. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement `TimerModule`
  - [x] 6.1 Write `formatMMSS(seconds)` pure helper in `js/app.js`
    - Accept an integer seconds value in [0, 7200] and return a zero-padded `"MM:SS"` string
    - _Requirements: 3.6_

  - [x] 6.3 Write `TimerModule` IIFE in `js/app.js`
    - Implement internal state object: `{ durationMinutes, remainingSeconds, status, intervalId }`
    - Implement `setDuration(minutes)`: validate integer 1–120, save to storage, reset countdown to `minutes × 60`, call `_updateUI()`
    - Implement `start()`, `stop()`, `reset()` following the state machine transitions (idle/running/paused/done)
    - Implement `_tick()`: decrement `remainingSeconds`; call `_onComplete()` when it reaches 0
    - Implement `_onComplete()`: clear interval, set status `'done'`, play `AudioContext` beep (catch errors silently), show `<div role="status">` notification
    - Implement `_updateUI()`: render `formatMMSS(remainingSeconds)`, apply button enable/disable rules per status
    - Implement `init()`: read duration from storage (default 25), call `setDuration()`, wire Start/Stop/Reset button click events
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.7, 3.8, 4.1, 4.3, 4.4, 4.5, 4.6_

- [x] 7. Implement `TaskModule`
  - [x] 7.1 Write `TaskModule` validation helpers in `js/app.js`
    - Implement `_validate(title)`: return `{ valid: false, message }` for empty/whitespace or >255 chars; return `{ valid: true }` otherwise
    - Implement `_isDuplicate(title, excludeId)`: check trimmed lowercase title against all tasks except the one with `excludeId`
    - _Requirements: 5.3, 5.4, 5.5, 6.4, 6.5_

  - [x] 7.5 Write `TaskModule` IIFE core in `js/app.js`
    - Implement `addTask(title)`: validate, check duplicate, create `{ id, title, completed, createdAt }`, push to in-memory array, call `StorageModule.set()`, call `_renderList()`; return `Result`
    - Implement `deleteTask(id)`: remove from in-memory array, call `StorageModule.set()`; revert and show error if storage write fails; call `_renderList()`; return `Result`
    - Implement `toggleTask(id)`: flip `completed`, call `StorageModule.set()`; revert and show error if storage write fails; call `_renderList()`; return `Result`
    - Implement `init()`: read tasks array from storage (default `[]`), call `_renderList()`; wire add-task form submit
    - _Requirements: 5.1, 5.2, 5.6, 7.1, 7.4, 7.5, 7.6_

  - [x] 7.10 Write `TaskModule` edit functionality in `js/app.js`
    - Implement `editTask(id, newTitle)`: validate non-empty + ≤255 chars + no duplicate (excluding self via `excludeId`), update in-memory array, call `StorageModule.set()`, call `_renderList()`; return `Result`
    - Implement `_renderList()`: render each task with toggle checkbox, edit button, delete button; apply strikethrough CSS class on completed tasks; pre-populate inline edit field on edit button click; wire save/cancel controls
    - Wire cancel edit to discard changes and restore original title display
    - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.6, 7.2, 7.3_

- [ ] 8. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement `QuickLinksModule`
  - [x] 9.1 Write `QuickLinksModule` validation helpers in `js/app.js`
    - Implement `_validateLabel(label)`: return `{ valid: false, message }` for empty or >100 chars; return `{ valid: true }` otherwise
    - Implement `_validateUrl(url)`: return `{ valid: false, message }` for empty or not starting with `http://` or `https://`; return `{ valid: true }` otherwise
    - _Requirements: 8.3, 8.4_

  - [x] 9.3 Write `QuickLinksModule` IIFE in `js/app.js`
    - Implement `addLink(label, url)`: call both validators, create `{ id, label, url, createdAt }`, push to in-memory array, call `StorageModule.set()`, call `_renderLinks()`; return `Result`
    - Implement `deleteLink(id)`: remove from in-memory array, call `StorageModule.set()`, call `_renderLinks()`; return `Result`
    - Implement `_renderLinks()`: render each link as a `<button>` with `aria-label`; wire click to `window.open(url, '_blank')`; wire delete button
    - Implement `init()`: read links array from storage (default `[]`), call `_renderLinks()`; wire add-link form submit
    - _Requirements: 8.1, 8.2, 8.5, 8.6, 8.7, 8.8_

- [x] 10. Wire all modules and apply final accessibility pass
  - [x] 10.1 Wire all modules in the `DOMContentLoaded` callback in `js/app.js`
    - Call `StorageModule.isAvailable()` first; render banner if unavailable
    - Call `ThemeModule.init()`, `GreetingModule.init()`, `TimerModule.init()`, `TaskModule.init()`, `QuickLinksModule.init()` in order
    - _Requirements: 10.1, 10.2, 10.3, 10.7_

  - [x] 10.2 Add ARIA labels and semantic HTML attributes across `index.html` and rendered DOM
    - Add `role="alert"` to all inline validation error `<span>` elements
    - Add `role="status"` to the timer completion notification
    - Add `aria-label` to icon-only buttons (edit, delete, theme toggle, timer controls)
    - Ensure all interactive controls are keyboard-navigable (correct `tabindex`, visible focus indicators in CSS)
    - _Requirements: 10.4_

- [ ] 11. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate the 23 correctness properties defined in the design document
- Unit tests cover edge cases, error recovery, and UI interactions not suited to property testing
- fast-check is loaded as a local bundled file in `test/lib/fast-check.min.js` — no CDN dependency, keeping the production app free of external scripts
- All property test files must include a comment in the format: `// Feature: todo-life-dashboard, Property N: <title>`

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3", "4.1"] },
    { "id": 4, "tasks": ["4.2", "4.3", "4.4", "4.5"] },
    { "id": 5, "tasks": ["4.6", "4.7", "4.8", "6.1"] },
    { "id": 6, "tasks": ["6.2", "6.3"] },
    { "id": 7, "tasks": ["6.4", "6.5", "6.6", "6.7", "6.8", "7.1"] },
    { "id": 8, "tasks": ["7.2", "7.3", "7.4", "7.5"] },
    { "id": 9, "tasks": ["7.6", "7.7", "7.8", "7.9", "7.10"] },
    { "id": 10, "tasks": ["7.11", "7.12", "7.13", "9.1"] },
    { "id": 11, "tasks": ["9.2", "9.3"] },
    { "id": 12, "tasks": ["9.4", "9.5", "9.6", "10.1"] },
    { "id": 13, "tasks": ["10.2"] }
  ]
}
```
