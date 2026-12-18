# Contributing to Reelstep

The project uses browser APIs and Node's standard library. Use Node 20 or newer. No dependency install is required.

- `npm test` runs the model, CLI and GIF tests.
- `npm run build` regenerates the standalone editor in `index.html` and a copy in `dist/`.
- `npm run check` runs tests, rebuilds and checks the tracked editor for changes. Stage the regenerated editor before running the check locally.

Make changes in `src/`. The small bundler in `scripts/build.mjs` inlines modules in dependency order. Keep top-level names distinct and use single-line named imports. The player is exported as a self-contained function. Keep data separate from script and markup.

## Browser checks

1. Open the editor locally. Preview the example, follow the first pin, go back and use the second pin to jump to scene four. Back should return to scene one.
2. Load [the 8-second sample](examples/drift.webm). Review four scenes near 0, 2, 4 and 6 seconds. Remove a scene, seek to it, add it back and finish the import.
3. Drag a hotspot, add another, set an explicit destination, then reorder. Delete the destination and check the fallback. Undo and redo.
4. Cover a detail on one scene. Save JSON, export HTML and export GIF. Verify the redaction in each file. Reopen the HTML in the editor and make another edit.
5. Switch languages, test narrow widths and try a portrait screenshot. Verify the pin stays on the same image location.

For bug reports, include the browser version, steps, expected result and a minimal example made with synthetic data. Do not attach private screen recordings or credentials.
