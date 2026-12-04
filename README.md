# Asset Crop Manager

**Design one visual, get every format.** Asset Crop Manager is a free, browser-based tool that turns a single master visual into all the sizes a campaign needs (social posts, stories, reels, display banners, app screens) and exports them in one click.

It is built for designers, marketers and content teams who spend hours re-cropping the same image for Instagram, TikTok, YouTube, LinkedIn and ad networks, and who keep getting text cut off by platform UI.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Why

Every platform has its own sizes and its own "unsafe" zones where buttons, captions and profile pictures cover the image. Doing the adaptations by hand is slow and error prone. Asset Crop Manager keeps one layout and adapts it to every target format at once, so a change is made once and appears everywhere.

## Features

- **Multi-format workspace**: preview and edit the same layout across square, portrait, landscape and vertical formats side by side.
- **Ready-made presets**: social formats for Instagram, Facebook, TikTok, YouTube, LinkedIn, X, Pinterest, Snapchat, WhatsApp and Telegram, plus display banner and device sizes (desktop, tablet, mobile).
- **Safe areas**: each preset knows where platform UI sits, and the tool highlights it so key content stays visible.
- **Layers**: background images, overlays, text and shapes, with solid or gradient fills and text shadows.
- **Smart anchoring**: anchor any element to an edge or the centre with percentage-based positions, so it lands correctly in every aspect ratio.
- **Batch export**: export all formats as a single ZIP, with custom file naming.
- **Custom presets**: save and load your own format lists as JSON to share with your team.
- **Runs locally in the browser**: images are processed on your machine and are never uploaded.

## Getting started

### Requirements

- Node.js 18 or later
- npm

### Install and run

```bash
git clone https://github.com/Buben88/asset-crop-manager.git
cd asset-crop-manager
npm install
npm run dev
```

Then open the address shown in the terminal (usually `http://localhost:3000`).

### Build for production

```bash
npm run build
npm run preview
```

The static site is generated in `dist/` and can be hosted on any static host (GitHub Pages, Netlify, Vercel).

## How to use it

1. Upload your master image.
2. Pick the target formats from the presets, or add custom sizes.
3. Add text, shapes or overlays and anchor them where they belong.
4. Check each format against its safe area and fine-tune if needed.
5. Export everything as a ZIP.

## Project structure

| File | What it does |
| --- | --- |
| `App.tsx` | Main application state and export logic |
| `components/` | Editor, sidebar, overview grid, colour picker and icons |
| `canvasUtils.ts` | Canvas drawing for layers, text and fills |
| `presets.ts` | Social, banner and device format presets with safe areas |
| `types.ts` | Shared TypeScript types |

## Contributing

Contributions are welcome, especially new or updated platform presets, since platform sizes change often. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Released under the [MIT License](LICENSE).
