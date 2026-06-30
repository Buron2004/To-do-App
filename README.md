# Ledger — Vanilla JS Todo App

## Description

Ledger is a fully client-side todo application built with plain HTML, CSS, and JavaScript — no frameworks, no build tools. It lets you track tasks with priorities and due dates, reorder them by drag-and-drop, and keeps everything saved in your browser between visits.

## Features

**Core**
- Add tasks (Enter key or button click), mark complete, delete
- Inline editing (double-click a task to rename it, `Enter`/blur to save, `Escape` to cancel)
- Filter tasks by **All**, **Active**, or **Completed**
- Live "tasks left" counter and **Clear Completed** action

**Intermediate**
- Priority levels (Low / Medium / High) with color-coded badges
- Drag-and-drop task reordering
- Data persists automatically in `localStorage` (tasks, filter, and theme)
- Smooth CSS transitions for adding, completing, and removing tasks

**Bonus**
- Optional due dates with overdue highlighting
- Light/dark theme toggle (remembers your choice)
- Keyboard accessible: tab through controls, Enter/Space to edit, visible focus states, ARIA labels throughout

## Prerequisites

- A modern web browser (Chrome, Firefox, Edge, or Safari)
- *(Optional)* [Python 3](https://www.python.org/downloads/) or [Node.js](https://nodejs.org/), if you'd like to serve the app over a local web server instead of opening the file directly

## Setup Instructions

1. Clone the repository:
   ```bash
   git clone https://github.com/<YOUR_USERNAME>/<PROJECT_NAME>.git
   ```
2. Move into the project folder:
   ```bash
   cd <PROJECT_NAME>
   ```
3. Open the app — either double-click `index.html` in your file explorer, or serve it locally:
   ```bash
   python3 -m http.server 8000
   ```
4. If you used the local server, open your browser to:
   ```text
   http://localhost:8000
   ```

> **Note:** All three core files (`index.html`, `style.css`, `app.js`) must stay in the same folder — `index.html` links to the other two with relative paths, so nothing needs to change as long as they sit side by side.

## Usage Examples

- **Add a task:** type into the input field and press `Enter`, or click the `+` button.
- **Set a priority:** choose Low, Medium, or High from the dropdown before adding a task.
- **Set a due date:** pick a date in the date field before adding — overdue tasks are highlighted automatically.
- **Complete a task:** click the checkbox next to it.
- **Edit a task:** double-click its text, make changes, then press `Enter` (or click away) to save — or press `Escape` to cancel.
- **Reorder tasks:** click and drag the handle on the left side of a task to a new position.
- **Filter tasks:** click **All**, **Active**, or **Completed** above the task list.
- **Clear finished tasks:** click **Clear completed** at the bottom of the list.
- **Switch themes:** click the toggle in the top right to switch between light and dark mode.

## Project Structure

```
<PROJECT_NAME>/
├── index.html        # Markup and structure
├── style.css          # Styling, themes, and animations
├── app.js             # Application logic and state management
├── README.md          # Project documentation
└── docs/
    └── screenshot.png # App preview image
```

## Screenshot

![App screenshot](docs/screenshot.png)

## Notes for Review

- If `localStorage` is unavailable (e.g. some private browsing configurations), the app still works for the session and shows a small note that data won't persist — it won't crash.
- All JS is organized into small named functions grouped by concern (storage, rendering, task actions, drag-and-drop, theme, filtering, events, init) rather than one block.
- Task state lives in a JS array and is reflected to the DOM via `data-task-id` / `data-priority` attributes — the DOM is treated as a render target, not a source of truth.
