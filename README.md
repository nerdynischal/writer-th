# writer.th

A zero-friction, local-first writing app. Open it and start typing.

![writer.th screenshot](https://via.placeholder.com/900x500/fafafa/111111?text=writer.th)

---

## Features

- **Instant start** — no login, no setup, no loading screens
- **Auto-save** — every keystroke is persisted automatically
- **Local-first** — all notes live in your browser via IndexedDB; nothing leaves your device
- **Full-text search** — filter notes by title or body in real time
- **Dark mode** — toggle with the ◐ button; preference is remembered
- **Distraction-free** — chrome hides until you need it
- **Keyboard-first** — common actions have shortcuts

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + N` | New note |
| `Ctrl + \` | Toggle sidebar |
| `Ctrl + F` | Focus search |
| `Esc` | Close context menu |

Right-click any note in the sidebar for rename / delete options.

---

## Project Structure

```
writer.th/
├── index.html              # App shell & HTML
├── src/
│   ├── styles/
│   │   ├── tokens.css      # Design tokens, CSS variables, fonts
│   │   ├── base.css        # Reset & global base styles
│   │   ├── sidebar.css     # Sidebar & note list
│   │   ├── editor.css      # Editor area, topbar, bottombar
│   │   └── ui.css          # Context menu, toast
│   └── js/
│       ├── app.js          # Entry point — wires everything together
│       ├── db.js           # IndexedDB storage layer
│       ├── notes.js        # Note state & business logic
│       └── ui.js           # DOM rendering helpers
├── .gitignore
└── README.md
```

## Running Locally

This is a plain HTML/CSS/JS app with **no build step required**.

Because it uses ES modules (`type="module"`), you need to serve it over HTTP rather than opening `index.html` directly as a `file://` URL.

**Option 1 — VS Code Live Server**
Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension, right-click `index.html`, and choose *Open with Live Server*.

**Option 2 — Python**
```bash
python3 -m http.server 3000
# open http://localhost:3000
```

**Option 3 — Node (npx)**
```bash
npx serve .
# open http://localhost:3000
```

## Deploying

Because there is no build step, you can deploy the repo root directly to any static host.

**Netlify**
Drop the folder into [netlify.com/drop](https://app.netlify.com/drop), or connect your GitHub repo and set the publish directory to `/` with no build command.

**Vercel**
```bash
npx vercel
```
Set framework to *Other* and publish directory to `.`

**GitHub Pages**
Push to GitHub, go to *Settings → Pages*, and set the source branch to `main` and folder to `/ (root)`.

---

## Browser Support

Requires a modern browser with support for:
- [IndexedDB](https://caniuse.com/indexeddb) (all modern browsers)
- [ES Modules](https://caniuse.com/es6-module) (all modern browsers)

## Data & Privacy

All notes are stored locally in your browser's IndexedDB. No data is sent to any server. Clearing your browser data will erase your notes — export important writing before doing so.

## License

MIT © writer.th
