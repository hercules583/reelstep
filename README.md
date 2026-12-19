# Reelstep

**Turn a screen recording or a few screenshots into a step-by-step guide people can click through.**

[**下载 ZIP / Download ZIP**](https://github.com/hercules583/reelstep/archive/refs/heads/main.zip) · [**中文使用说明**](README.zh-CN.md) · [Build your first guide](#make-your-own-guide) · [Playwright & CLI](docs/cli.md)

**中文速览**　解压后双击 `index.html`。导入录屏或截图，标出该点哪里，写一句说明，导出一个 HTML 文件。客户用浏览器打开，跟着提示一步步点，无需账号。

## What will my customer see?

Suppose a customer asks, **“How do I create a project?”** Send them one HTML file. They open it in a browser, click **New project → Use template → Create project** and see the finished board. Each click reveals the next screenshot. They can practice offline without signing in or creating anything in your app.

<p align="center"><img src="docs/projects.gif" width="640" alt="Four screens from the included guide, from the New project button to the completed board"></p>

*This GIF plays automatically. In the HTML guide, each screen waits for a click by default.*

## Try the example

[Download the ZIP](https://github.com/hercules583/reelstep/archive/refs/heads/main.zip), extract it and open the `reelstep-main` folder. Double-click **`index.html`** in the extracted folder. Clicking an HTML filename on GitHub shows its source code.

1. **Try the viewer.** Click the purple dots in the example on the start screen. No files or account required.
2. **Try the editor.** Choose **Edit this example**, change a caption and drag a dot. Select **Preview** to test it.
3. **Take the result with you.** Choose **Export → Interactive HTML**. Open the downloaded file in another browser tab. This is the only file the viewer needs.

| File in the ZIP | What to do with it |
| --- | --- |
| `index.html` | Open the editor. Use the top-right button to switch between English and Chinese. |
| `examples/projects.webm` | Import this eight-second sample video to try automatic frame selection. The sample screens are in Chinese. |
| `examples/demo.html` | Open a finished Chinese guide for the same example, or import it to edit the steps. |

## Make your own guide

1. **Choose your material.** Select **Import video or images**. Pick a short screen recording such as MP4 or WebM, or several PNG, JPEG or WebP screenshots. Files stay in the browser.
2. **Keep one picture per action.** Reelstep finds still moments in a recording. Remove extra frames with **×** or scrub to a missing step and select **Add frame**. Screenshots go straight to the editor.
3. **Show where to click.** Drag the suggested dot onto a button in the picture. Write a **Caption** and a short **Button label**. Check every position, as a video only shows which pixels changed. Use **Hotspot** and **On click, go to** for alternative paths.
4. **Check and share.** Use **Redact** to cover private details on each screen. **Preview** every path. Select **Export → Interactive HTML** to share the guide. You can import this same file later to update it.

**Did a menu open between two steps?** The default **Balanced** setting looks for small changes that stay visible across several samples, such as an open menu or a “Link copied” message. Pause briefly on those screens while recording. If a message disappears too fast, scrub to it and choose **Add frame**.

| Want to… | Choose | Result |
| --- | --- | --- |
| Let someone practice | Export → Interactive HTML | An offline web page with clickable steps and branches |
| Show a quick preview | Export → Animated GIF | A silent animation in scene order, with the first dot highlighted |
| Keep an editable backup | Save | A JSON project with the images included |

<details>
<summary><strong>Can I pause a video or add narration?</strong></summary>

The guide contains still images and instructions. It leaves out the source video and audio. Viewers can start and pause automatic playback of the slides or move at their own pace. Reelstep cannot insert pauses in the original video, add sound, submit a form or run your app. Only manual clicks follow branches.

</details>

<details>
<summary><strong>Recording tips, limits and privacy</strong></summary>

- Pause after each action when recording. If small changes are missing, choose **More → Rescan**. This replaces the frame selection. Browser screen capture needs permission and a secure context. You can always import a supported video. Try a recent desktop Chrome or Edge.
- Up to 40 steps, eight dots per step and 1,600 pixels on the long side. The built-in recorder stops after three minutes. Video decoding depends on your browser.
- The editor and player work offline, without an extension, tracking or a server. A recipient can extract every included image and edit the tour. Check all images and captions before sharing. The editor bakes solid masks into downloaded files. Original images may remain in the open tab's undo history. Apply masks again after replacing an image.
- Save your work before closing the tab. **Ctrl/⌘ S** saves a project. **Ctrl/⌘ Z** undoes a change. **← / →** move between screens.
- Only open HTML files from trusted sources. Importing a Reelstep guide into the editor reads the embedded project data without executing the imported document.

</details>

## For developers

Already taking screenshots in a test? [Generate a guide from Playwright screenshots](docs/cli.md) using a JSON manifest and Node.js 20+. No package installation required.

Edit [src](src), run `npm test` and `npm run build`, then include the generated `index.html` with your change. See [browser checks](CONTRIBUTING.md) or [report a problem](https://github.com/hercules583/reelstep/issues).

[![Check](https://github.com/hercules583/reelstep/actions/workflows/check.yml/badge.svg)](https://github.com/hercules583/reelstep/actions/workflows/check.yml) · [MIT license](LICENSE)
