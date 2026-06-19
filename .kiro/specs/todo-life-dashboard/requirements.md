# Requirements Document

## Introduction

The To-Do List Life Dashboard is a client-side web application built with HTML, CSS, and Vanilla JavaScript. It serves as a personal productivity hub that combines a live greeting, a Pomodoro focus timer, a task management list, and a quick-links launcher — all persisted in the browser's Local Storage. The application requires no backend, no framework, and no build tooling, and can run as a standalone webpage or be packaged as a browser extension.

---

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **Greeting_Widget**: The UI component that displays the current time, date, and a time-of-day greeting message.
- **Timer**: The Pomodoro focus timer component.
- **Task_Manager**: The component responsible for creating, editing, completing, and deleting tasks.
- **Task**: A single to-do item stored in Local Storage with at minimum a title and a completion status.
- **Quick_Links**: The component that displays and manages user-defined shortcut buttons that open external URLs.
- **Link**: A single quick-link entry with a label and a URL.
- **Local_Storage**: The browser's `window.localStorage` API used as the sole persistence layer.
- **Theme**: The active visual mode of the Dashboard, either `light` or `dark`.
- **Pomodoro_Duration**: The configurable work-session length used by the Timer, defaulting to 25 minutes.
- **User_Name**: An optional, user-configurable string used to personalise the greeting.

---

## Requirements

### Requirement 1: Live Greeting

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open the Dashboard, so that I am immediately oriented and welcomed.

#### Acceptance Criteria

1. WHILE the Dashboard is open, THE Greeting_Widget SHALL display the current time in 24-hour HH:MM:SS format, updated every second.
2. THE Greeting_Widget SHALL display the current date in the format "Weekday, DD Month YYYY" (e.g., "Monday, 16 June 2025").
3. IF the local hour is between 05 and 11 inclusive, THE Greeting_Widget SHALL display the greeting "Good Morning".
4. IF the local hour is between 12 and 17 inclusive, THE Greeting_Widget SHALL display the greeting "Good Afternoon".
5. IF the local hour is between 18 and 20 inclusive, THE Greeting_Widget SHALL display the greeting "Good Evening".
6. IF the local hour is between 21 and 23 inclusive, or between 00 and 04 inclusive, THE Greeting_Widget SHALL display the greeting "Good Night".
7. WHERE a User_Name has been saved, THE Greeting_Widget SHALL append the User_Name to the greeting (e.g., "Good Morning, Alex"), truncating display to 50 characters if the stored name exceeds that limit.
8. WHERE no User_Name has been saved, THE Greeting_Widget SHALL display the greeting without a name suffix.

---

### Requirement 2: Custom Name in Greeting

**User Story:** As a user, I want to set my name so that the greeting feels personalised to me.

#### Acceptance Criteria

1. THE Dashboard SHALL provide an input field that allows the user to enter a User_Name of up to 50 characters.
2. WHEN the user submits a non-empty User_Name of 50 characters or fewer, THE Dashboard SHALL save the User_Name to Local_Storage and immediately display it as the greeting suffix.
3. WHEN the user submits an empty string as the User_Name, THE Dashboard SHALL remove the User_Name from Local_Storage and display the greeting without a name suffix.
4. WHEN the Dashboard loads, THE Dashboard SHALL read the User_Name from Local_Storage, populate the name input field with the saved value, and display it as the greeting suffix — all without requiring user action.
5. WHEN the user submits a User_Name exceeding 50 characters, THE Dashboard SHALL reject the input and display a validation message indicating the 50-character limit.
6. IF Local_Storage is unavailable or returns an error during a User_Name read or write operation, THE Dashboard SHALL silently degrade — displaying the greeting without a name suffix and not blocking other Dashboard functionality.

---

### Requirement 3: Focus Timer (Pomodoro)

**User Story:** As a user, I want a Pomodoro timer so that I can work in focused time-boxed sessions.

#### Acceptance Criteria

1. THE Timer SHALL default to a Pomodoro_Duration of 25 minutes on first load.
2. WHEN the user clicks Start, THE Timer SHALL begin counting down from the current remaining time at one-second intervals.
3. WHEN the user clicks Stop, THE Timer SHALL pause the countdown and preserve the remaining time.
4. WHEN the user clicks Reset, THE Timer SHALL stop any active countdown and restore the display to the current Pomodoro_Duration.
5. WHEN the countdown reaches 00:00, THE Timer SHALL stop automatically, play an audible alert, and display a visible on-screen notification to the user.
6. THE Timer SHALL display the remaining time in MM:SS format.
7. WHILE the Timer is counting down, THE Timer SHALL disable the Start button, enable the Stop button, and disable the Reset button.
8. WHILE the Timer is stopped, paused, or has reached 00:00, THE Timer SHALL enable the Start button, disable the Stop button, and enable the Reset button.
9. THE Timer's Pomodoro_Duration SHALL be a whole number of minutes between 1 and 60 inclusive; WHEN a new Pomodoro_Duration is applied, THE Timer SHALL update the MM:SS display to reflect the new duration immediately.

---

### Requirement 4: Adjustable Pomodoro Duration

**User Story:** As a user, I want to change the timer duration so that I can adapt sessions to my preferred work rhythm.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a numeric input control that allows the user to set the Pomodoro_Duration in whole minutes.
2. IF the user submits a Pomodoro_Duration less than 1 minute or greater than 120 minutes, THE Dashboard SHALL reject the input and display a validation message indicating the valid range (1–120 minutes).
3. WHEN a valid Pomodoro_Duration is submitted, THE Timer SHALL save the new Pomodoro_Duration to Local_Storage.
4. WHEN the Dashboard loads, THE Timer SHALL read the Pomodoro_Duration from Local_Storage and apply it without requiring user action.
5. WHEN a new Pomodoro_Duration is saved, THE Timer SHALL reset the countdown to the new Pomodoro_Duration within 1 second, regardless of whether the timer is running or paused.
6. WHERE no Pomodoro_Duration has been saved in Local_Storage on first load, THE Timer SHALL apply the default duration of 25 minutes.

---

### Requirement 5: To-Do List — Adding Tasks

**User Story:** As a user, I want to add tasks to a list so that I can track what I need to do.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide a text input and a submission control for creating new tasks.
2. WHEN the user submits a non-empty task title of 255 characters or fewer (after trimming leading and trailing whitespace), THE Task_Manager SHALL add the task to the list, clear the input field, and persist all tasks to Local_Storage.
3. WHEN the user submits an empty string or a whitespace-only string as a task title, THE Task_Manager SHALL reject the input and display a validation message indicating that the task title cannot be empty.
4. WHEN the user submits a task title that matches an existing task title (case-insensitive, compared after trimming), THE Task_Manager SHALL reject the input and display a duplicate warning indicating a task with that name already exists.
5. WHEN the user submits a task title exceeding 255 characters, THE Task_Manager SHALL reject the input and display a validation message indicating the 255-character limit.
6. WHEN the Dashboard loads, THE Task_Manager SHALL read all tasks from Local_Storage and render them without requiring user action.

---

### Requirement 6: To-Do List — Editing Tasks

**User Story:** As a user, I want to edit task titles so that I can correct or update my to-do items.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide an edit action for each task in the list.
2. WHEN the user activates the edit action for a task, THE Task_Manager SHALL present the existing title in an editable field pre-populated with the current title.
3. WHEN the user saves an edited title that is non-empty (after trimming leading and trailing whitespace), does not exceed 255 characters, and does not match any other existing task title (case-insensitive, compared after trimming), THE Task_Manager SHALL update the task in the list, dismiss the editable field, and persist the change to Local_Storage.
4. WHEN the user saves an edited title that is empty or whitespace-only, THE Task_Manager SHALL reject the change and display a validation message indicating that the task title cannot be empty.
5. WHEN the user saves an edited title that matches a different existing task title (case-insensitive, compared after trimming), THE Task_Manager SHALL reject the change and display a duplicate warning indicating a task with that name already exists, preserving the current text in the editable field.
6. WHEN the user cancels the edit action, THE Task_Manager SHALL discard the change and restore the original title.

---

### Requirement 7: To-Do List — Completing and Deleting Tasks

**User Story:** As a user, I want to mark tasks as done and delete tasks I no longer need, so that my list stays current.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide a toggle control on each task that switches the task between incomplete and complete states.
2. WHEN the user toggles a task to complete, THE Task_Manager SHALL apply a strikethrough style to the task text, keep the task in its current list position, and persist the updated state to Local_Storage.
3. WHEN the user toggles a complete task back to incomplete, THE Task_Manager SHALL remove the strikethrough style from the task text, keep the task in its current list position, and persist the updated state to Local_Storage.
4. THE Task_Manager SHALL provide a delete action for each task.
5. WHEN the user activates the delete action for a task, THE Task_Manager SHALL remove the task from the list and persist the updated list to Local_Storage.
6. IF Local_Storage returns an error during a toggle or delete persistence operation, THE Task_Manager SHALL display an error message to the user and revert the in-memory state to the value before the operation was attempted.

---

### Requirement 8: Quick Links

**User Story:** As a user, I want to save and launch favourite websites from the Dashboard so that I can reach them in one click.

#### Acceptance Criteria

1. THE Quick_Links SHALL provide a form that accepts a Link label (non-empty, up to 100 characters) and a Link URL.
2. WHEN the user submits a Link with a non-empty label of 100 characters or fewer and a valid absolute URL beginning with `http://` or `https://`, THE Quick_Links SHALL add the Link to the list and persist all links to Local_Storage.
3. WHEN the user submits a Link with an empty label, a label exceeding 100 characters, or an empty URL, THE Quick_Links SHALL reject the input and display a validation message identifying the invalid field.
4. WHEN the user submits a URL that does not begin with `http://` or `https://`, THE Quick_Links SHALL reject the input and display a validation message indicating the URL must start with `http://` or `https://`.
5. WHEN the user clicks a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
6. THE Quick_Links SHALL provide a delete action for each Link.
7. WHEN the user activates the delete action for a Link, THE Quick_Links SHALL remove the Link and persist the updated list to Local_Storage.
8. WHEN the Dashboard loads, THE Quick_Links SHALL read all links from Local_Storage and render them without requiring user action.

---

### Requirement 9: Light / Dark Mode Toggle

**User Story:** As a user, I want to switch between light and dark visual themes so that I can use the Dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Dashboard SHALL provide a toggle control to switch between the `light` Theme and the `dark` Theme.
2. WHEN the user activates the theme toggle, THE Dashboard SHALL apply the selected Theme to all UI components within 100 milliseconds.
3. WHEN the user activates the theme toggle, THE Dashboard SHALL save the selected Theme to Local_Storage.
4. WHEN the Dashboard loads, THE Dashboard SHALL read the Theme from Local_Storage and apply it without requiring user action.
5. WHERE no Theme has been saved in Local_Storage, THE Dashboard SHALL apply the `light` Theme by default.
6. IF Local_Storage is unavailable or returns an invalid value during a Theme read or write operation, THE Dashboard SHALL fall back to the `light` Theme and continue operating without blocking other Dashboard functionality.

---

### Requirement 10: Technical Constraints

**User Story:** As a developer, I want the codebase to follow defined structural and technology constraints so that the project remains simple and maintainable.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented using only HTML, CSS, and Vanilla JavaScript, with no third-party scripts — whether loaded remotely or bundled — permitted.
2. THE Dashboard SHALL require no backend server to function.
3. THE Dashboard SHALL use the browser Local_Storage API as the sole data persistence mechanism.
4. THE Dashboard SHALL be fully functional in the latest stable release of Chrome, Firefox, Edge, and Safari (minimum Chrome 109, Firefox 109, Edge 109, Safari 16).
5. THE Dashboard's CSS SHALL be contained in exactly one file located in a `css/` directory.
6. THE Dashboard's JavaScript SHALL be contained in exactly one file located in a `js/` directory.
7. IF Local_Storage is unavailable (e.g., private browsing mode with storage blocked), THE Dashboard SHALL display a non-blocking warning to the user and continue to function in a stateless mode where persistence is not available.
