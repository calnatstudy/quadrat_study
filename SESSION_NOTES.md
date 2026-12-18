# Quadrat Study Explorer — Saved Session Summary (2026-12-01)

## Quick Start
1. Start the local/external server:
   `python3 server.py`
2. Open in browser:
   `http://localhost:8000`
3. Optional external tunnel (for tablets/phones):
   `npx cloudflared tunnel --url http://localhost:8000`

## Project Files
- `index.html` — Main workspace layout (Landscape Plan + Quadrat Inspector & Comparison + Modals)
- `style.css` — Modern light theme, responsive tablet/phone media queries, zoom containment, and compact modal styles
- `state.js` — Project state (`quadrats`, `records`, `dateFolders`, `customDates`), Google Drive URL resolver, touch gesture bridge, and Edit/Remove Quadrat modal logic
- `grid.js` — Landscape Plan rendering, quadrat drawing/dragging/resizing/rotation (`↻`), map scaling (`25%`–`400%`), Survey Date selector (`+ Add Date`), and Added Quadrats drawer
- `viewer.js` — Overlay wipe slider, Side-by-Side independent panning, `🔗 Sync: ON` / `🔓 Sync: OFF` zoom (`25%`–`600%`), auto-expanding 20-char notes, Edit Photo modal, and panel collapse toggles
- `compare.html` & `compare.js` — Dedicated pop-out comparison window (`🗗 Pop Out`)
- `server.py` — HTTP server (`0.0.0.0:8000`) with direct `/save` persistence to `data.js` and automatic subfolder image lookup
- `data.js` — Saved project dataset (quadrat coordinates/rotations, survey dates, photo records, and field notes)
