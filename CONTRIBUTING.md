# Contributing to Reelstep

The project uses browser APIs and Node's standard library. Use Node 20 or newer. No dependency install is required.

- `npm test` runs the model, CLI and GIF tests.
- `npm run build` regenerates the standalone editor in `index.html` and a copy in `dist/`.
- `npm run check` runs tests, rebuilds and checks the tracked editor for changes. Stage the regenerated editor before running the check locally.

Make changes in `src/`. The small bundler in `scripts/build.mjs` inlines modules in dependency order. Keep top-level names distinct and use single-line named imports. The player is exported as a self-contained function. Keep data separate from script and markup.

## Browser checks

On GitHub Actions, `npm test` also runs a Chrome smoke test against the checked-in `index.html`. To run it locally, rebuild the editor, put a matching ChromeDriver on your PATH and run `REELSTEP_BROWSER=1 node --test tests/browser.test.mjs`. The test opens local files, saves a project, exports HTML, follows the hotspots and reopens the export for editing.

For a small-change regression check, import [share.webm](tests/fixtures/share.webm). This synthetic eight-second clip shows a share button, its menu, a “Link copied” message and the initial screen again, each for two seconds. **Balanced** should keep all four states. **Fewer** should keep just the opening frame. Check **More** as well, then restore **Balanced** before importing.

1. Open `index.html`. On the start screen click **New project → Use template → Create project**. Check the final board. Switch languages. Choose **Edit this example**, change the first caption, then click the logo and **Return to editor**. Check that the caption survived. Preview the tour.
   - Try **Import media → Drift (silent)**. Follow the first pin, go back, then use the other pin to jump to scene four. Back should return to scene one.
   - Open `examples/demo.html` in the browser, then import the same file as a project. Both should show four scenes with the Chinese text.
2. Test the two 8-second clips in `examples/` (`projects.webm` and `drift.webm`) through the start screen and the editor. Review four scenes near 0, 2, 4 and 6 seconds. Remove a scene, seek to it, add it back and finish the import.
3. Drag a hotspot, add another, set an explicit destination, then reorder. Delete the destination and check the fallback. Undo and redo.
4. Cover a detail on one scene. Save JSON, export HTML and export GIF. Verify the redaction in each file. Reopen the HTML in the editor and make another edit.
5. Switch languages, test narrow widths and try a portrait screenshot. Verify the pin stays on the same image location.

For bug reports, include the browser version, steps, expected result and a minimal example made with synthetic data. Do not attach private screen recordings or credentials.
