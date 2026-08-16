# Focus Flow

A minimal Pomodoro-style focus timer for the browser, with a lightweight task list to track what each session was spent on.

## Features

- Focus / Short Break / Long Break timer modes with a circular progress ring
- Automatically cycles to a long break every 4th focus session
- Add, complete, and delete tasks; click a task to make it the active one for your next session
- Tracks how many focus sessions ("pomos") were logged against each task
- Daily session count, persisted in `localStorage`
- Spacebar toggles start/pause
- Chime on session completion (Web Audio API, no audio files)
- Light and dark themes via `prefers-color-scheme`

## Running locally

No build step or dependencies — just open `index.html` in a browser:

```bash
open index.html
```

Or serve it with any static file server, e.g.:

```bash
python3 -m http.server
```

then visit `http://localhost:8000`.

## Files

- `index.html` — page structure
- `style.css` — layout and theming
- `app.js` — timer logic, task list, and local storage persistence
