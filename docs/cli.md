# Screenshot manifest

Run `node scripts/tour.mjs path/to/tour.json output.html` from the repository. The output can be played directly or imported into the editor. Choose a fresh output path to avoid overwriting a previous demo.

## Example

Already collecting screenshots in Playwright, a CI job or a coding agent? Save this example as `tour.json` beside your images and run the included Node CLI. Use Node.js 20 or newer. No packages to install.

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

Coordinates run from 0 to 1 from the top left. Omit `to` for the next scene. Use `"lang": "zh"` for Chinese controls. Output must be a new file. The CLI embeds PNG and JPEG bytes directly, including any metadata. Use sanitized screenshots.

## Reference

| Field | Type | Meaning |
| --- | --- | --- |
| `title` | string | Tour name, up to 80 characters. |
| `lang` | string | `zh` for Chinese player controls. English by default. |
| `color` | string | One of the six hex values in [core.mjs](../src/core.mjs). |
| `scenes` | array | 1–40 scenes in playback order. |
| `scenes[].file` | string | PNG or JPEG relative to the manifest directory. Keep it under 7 MB. |
| `scenes[].id` | string | Unique ASCII letters, digits, hyphens or underscores. Defaults to `s1`, `s2`, etc. The name `next` is reserved. |
| `scenes[].title` | string | Short heading, up to 80 characters. |
| `scenes[].note` | string | Caption, up to 240 characters. |
| `scenes[].pins` | array | Up to eight objects. Omit for a scene without hotspots. |
| `pins[].x`, `pins[].y` | number | Coordinates divided by image width and height. Both must fall within [0, 1]. |
| `pins[].label` | string | Action shown on the hotspot, up to 72 characters. |
| `pins[].to` | string | Another scene ID or `next`. The last scene wraps to the beginning. |

## Pairing with Playwright

In an existing Playwright script, measure the button before the action. Use a viewport screenshot so the relative coordinates and screenshot dimensions agree. Capture only data you are allowed to share.

```js
import { writeFile } from 'node:fs/promises'

// page is a Playwright page with a fixed viewport and the draft already open.
const button = page.getByRole('button', {name: 'Publish'})
await button.scrollIntoViewIfNeeded()
const box = await button.boundingBox()
const viewport = page.viewportSize()
if (!box || !viewport) throw Error('Expected a visible button and a fixed viewport')
const x = (box.x + box.width / 2) / viewport.width
const y = (box.y + box.height / 2) / viewport.height
await page.screenshot({path: 'draft.png'})
await button.click()
await page.getByText('Published', {exact: true}).waitFor()
await page.screenshot({path: 'done.png'})
await writeFile('tour.json', JSON.stringify({
  title: 'Publish a page',
  scenes: [
    {file: 'draft.png', title: 'Review draft', pins: [{x, y, label: 'Publish'}]},
    {file: 'done.png', title: 'Published'}
  ]
}))
```

The CLI reads only local files within the manifest directory and its subdirectories. It embeds the image bytes as supplied, with no transcoding or metadata removal. Use pre-redacted images. A manifest with a `masks` field is rejected. Only the visual editor applies redactions. Keep the combined base64 payload below 145 MB.
