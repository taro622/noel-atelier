# Noël Atelier

An interactive 3D vintage Christmas tree decorator in the style of a snowy-evening 1890s oil painting.

**Step 1 — Decorate the 3D tree:** choose a painted studio backdrop, tree species, foliage finish, stand, string lights (style, colour, illumination mode), garland, topper and gifts, then hang 13 hand-built vintage ornaments on the branches. Click a hung ornament to resize or remove it; drag it to move it.

**Step 2 — Place it in your room:** upload a room photo (or use a painted sample room), drag the tree onto your floor, adjust height, rotation, floor shadow and evening glow, and save a keepsake PNG.

## Run locally

It is a static site using ES modules and Three.js from a CDN, so serve it over HTTP:

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Files

- `index.html` — layout and styles
- `js/app.js` — app state, UI, interaction, room placement and export
- `js/tree.js` — procedural tree, stands, lights, garlands, toppers, gifts
- `js/ornaments.js` — the 13 ornaments and painted shop thumbnails
- `js/paint.js` — painted backdrops and the oil/pastel brush filter
