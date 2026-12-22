# Wikimap

An interactive spatial knowledge graph exploring connections between people, organizations, corporations, venues, and events.

This first MVP demonstrates the spatial interface using the **Toronto Raptors 2018–19 NBA Championship** season as its sample dataset (19 interconnected entities, 35 directed relationships with source notes, and zero external dependencies).

## How to Run Locally

Because the app uses modern browser ES modules (`type="module"`), serve the folder over a tiny local web server rather than double-clicking `index.html`:

1. Open a terminal inside the `Wikimap` folder.
2. Run:
   ```bash
   python3 -m http.server 8000
   ```
3. Open **http://localhost:8000** in your browser.

*(Alternative if you prefer Node.js: `npx serve .`)*

## Controls

- **Pan:** Click and drag anywhere on the starfield.
- **Zoom:** Scroll with your mouse wheel or trackpad (or use `+`, `−`, and `Fit` in the bottom-left corner).
- **Hover:** Move over a tile to enlarge it, highlight its direct connections, and preview a short description.
- **Inspect:** Click a tile to open its information panel on the right. Drag its header (or click the detach button) to move it freely as a floating window.
- **Resize:** Drag any of the **four corners or four edges** of a floating window, or drag the **left edge** of a right-side snapped/docked panel horizontally.
- **Snap:** Drag a window to the **upper-right corner**, **lower-right corner**, or **middle right edge** to snap it into the upper half, lower half, or full height of the right side. Two windows can occupy the upper and lower slots at the same time.
- **Highlight Connections:** Click the network icon in any window header to toggle persistent connection highlighting on or off without moving the camera.
- **Jump to an entity:** Click any connected entity inside a panel, or press `/` to search.
- **Toggle labels:** Use the `Labels` button in the bottom-left bar.

## Project Structure

- `index.html` — Full-screen application shell.
- `assets/` — Local monochrome Raptors watermark SVG and source/licensing notice (`ATTRIBUTION.md`).
- `src/styles/main.css` — Midnight space palette (`#080F20`), slate surfaces, tiles, edges, snap previews, and window chrome.
- `src/data/` — Local sample data (`entities.js`, `relationships.js`) and the decoupled `dataProvider.js` adapter prepared for future Wikipedia/Wikidata integration.
- `src/graph/` — Static constellation layout (`layout.js`) and SVG/DOM renderer (`renderer.js`).
- `src/navigation/camera.js` — Shared GPU-composited camera transform for smooth pan and zoom.
- `src/interactions/tiles.js` — Delegated hover highlighting, persistent highlight support, tooltips, and click-vs-drag handling.
- `src/ui/` — Snapping/floating window manager (`windowManager.js`) and quick search (`search.js`).
- `src/effects/starfield.js` — Lightweight midnight twinkling canvas starfield with multi-depth parallax.
