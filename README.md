<div align="center">

# Reelstep

**Turn a screen recording into a demo people can click.**

[Download the editor](https://github.com/hercules583/reelstep/raw/refs/heads/main/index.html) · [Try the 8-second recording](https://github.com/hercules583/reelstep/raw/refs/heads/main/examples/drift.webm) · [简体中文](README.zh-CN.md)

[![Check](https://github.com/hercules583/reelstep/actions/workflows/check.yml/badge.svg)](https://github.com/hercules583/reelstep/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-6845e3)](LICENSE)

![Reelstep editor showing a soundscape app with two paths, a filmstrip, and hotspot controls](docs/studio.jpg)

</div>

A customer wants to try a feature before signing up. A teammate wants to update last month's walkthrough. With Reelstep, you can send both of them **the same HTML file**. Open it to play the tour. Drop it back into the editor to change a screenshot, rewrite a caption or add a branch.

The editor runs in your browser, including offline. No extension, account, API key or build step. The player uses screenshots, so visitors can explore a flow without access to the real app.

## Try it in a minute

1. **Download [index.html](https://github.com/hercules583/reelstep/raw/refs/heads/main/index.html)** and open it in a recent desktop browser. If you see the source, save the file as HTML. The editor includes a fictional music app called Drift.
2. Choose **Preview**. Open the mixer, turn on rain and save your mix. Restart and click the dot next to **My mixes** to skip straight to the library. **Back** follows the path you took.
3. Exit preview. Drop [drift.webm](https://github.com/hercules583/reelstep/raw/refs/heads/main/examples/drift.webm) into the editor. Expect four suggested scenes. Scrub to capture an extra frame or remove one with **×**.
4. Move the dots to the controls you want people to click. Add a caption, then choose **Export → Interactive HTML**. Send the downloaded file or serve it on a static host.

You can also import PNG, JPEG or WebP images, paste a screenshot, or record a screen where your browser permits it. Desktop Chrome and Edge are a good starting point. Capture needs permission and a secure context. For local hosting, run `python -m http.server 8000 --bind 127.0.0.1` in the checkout and open [localhost:8000](http://localhost:8000).

## What you can make

| Output | Useful for | What it keeps |
| --- | --- | --- |
| Interactive HTML | A product tour, onboarding or a support reply | Clickable branches, captions, keyboard navigation, autoplay. Reopens in Reelstep. |
| Animated GIF | A README, changelog or pull request | Scene order, titles and an animated pointer to the first hotspot in each scene. |
| Project JSON | A handoff or local backup | Editable scenes and paths with images embedded. |

**A real GIF export from the included example**

<p align="center"><img src="docs/drift.gif" width="720" alt="Four scenes showing how to add rain to a soundscape and save the mix"></p>

## Recording tips

- Pause briefly on each view. Reelstep compares small RGB frames and prefers moments when the picture settles. **Fewer** skips smaller changes. **More** picks up smaller menus. Click **Rescan** to replace the current selection.
- Check each hotspot. It starts near the center of a changed region, or the middle of the image after a large change. Screen video contains no reliable click coordinates.
- Use **Hotspot** to add another route and choose a destination. Drag thumbnails or use the arrows to reorder scenes. Named destinations follow the scene as it moves. Removing a destination resets its links to **Next scene**.
- Use **Redact** to cover sensitive pixels on each affected scene. Preview every path before sharing. To replace a single screenshot, select the image button and recheck masks and hotspot positions.
- Save before closing. Work lives in the tab. Use **Ctrl/⌘ S** to download a project, **Ctrl/⌘ Z** to undo, and **← / →** to move between scenes.

## Use screenshots from a script

Already collecting screenshots in Playwright, a CI job or a coding agent? Put this manifest beside your images and run the included Node CLI. No packages to install.

```json
{
  "title": "Publish a page",
  "scenes": [
    {
      "file": "draft.png",
      "title": "Review your draft",
      "pins": [
        { "x": 0.87, "y": 0.09, "label": "Publish", "to": "done" }
      ]
    },
    { "id": "done", "file": "published.png", "title": "Your page is live" }
  ]
}
```

```sh
node scripts/tour.mjs tour.json demo.html
```

Coordinates run from 0 to 1 from the top left. Omit `to` for the next scene. Use `"lang": "zh"` for Chinese controls. Output must be a new file. The CLI embeds PNG and JPEG bytes directly, including any metadata. Use sanitized screenshots. [Manifest details](docs/cli.md)

## Limits and privacy

The editor and exported player have no upload service, telemetry or external runtime assets. Only the selected still images, text and tour settings travel with an HTML export. Anyone with a copy can extract those images or edit the tour.

- The editor flattens solid redactions into downloaded images. Unmasked copies can remain in your open editor's undo history. Check for repeated details across scenes, including captions and thumbnails. There is no automatic sensitive-data detection.
- Up to 40 scenes and 8 hotspots per scene. The editor scales imported images to at most 1,600 px on the long side. The built-in recorder stops after three minutes. Video decoding depends on your browser and codecs.
- The player does not reproduce live forms, audio or arbitrary app logic. Autoplay and GIF use linear order. Only manual hotspot clicks follow branches.
- HTML files contain JavaScript. Open files from trusted sources. To inspect a Reelstep tour in the editor, import it as data. The importer reads the embedded JSON without running the document.

## Develop

Node.js 20+ is enough. Edit files in [src](src) and regenerate the single-file editor.

```sh
npm test
npm run build
npm run check
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the manual browser checks. If a recording splits badly, a short synthetic example with expected timestamps is especially useful in [an issue](https://github.com/hercules583/reelstep/issues).

[MIT](LICENSE)
