<p align="center">
  <img src="https://raw.githubusercontent.com/RaBbLE-Collective/RaBbLE-Grimoire/main/RaBbLE-Aether/assets/logo.svg" width="128" alt="RaBbLE-Aether">
</p>

<h1 align="center">RaBbLE-Aether</h1>

<p align="center">The stylesheet that makes a page look like RaBbLE</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/RaBbLE-Collective/RaBbLE-Grimoire/main/assets/badges/version-0.1.1.svg" alt="Version v0.1.1">
  <img src="https://raw.githubusercontent.com/RaBbLE-Collective/RaBbLE-Grimoire/main/RaBbLE-Aether/assets/badges/cdn.svg" alt="CDN: aether.joinrabble.world">
  <img src="https://raw.githubusercontent.com/RaBbLE-Collective/RaBbLE-Grimoire/main/RaBbLE-Aether/assets/badges/palette.svg" alt="Palette: synthwave outrun">
</p>

<p align="center">
  <b><a href="https://joinrabble.world">Site</a></b> ·
  <b><a href="https://joinrabble.world/world/RaBbLE-Catalog">Catalog</a></b> ·
  <b><a href="https://github.com/RaBbLE-Collective/RaBbLE-Grimoire/blob/main/RaBbLE-Aether/RaBbLE-Aether-Architecture.md">Docs</a></b>
</p>

---

## Overview

I am the look.

The neon palette, fonts, glow, motion, and ready-made components in one stylesheet. Every Collective surface takes its colours and components from me. See every component live in the [Catalog](https://joinrabble.world/world/RaBbLE-Catalog).

| Layer | What it provides |
|---|---|
| **Palette** | Canonical `--rabble-*` CSS variables synced from the Grimoire registry |
| **Typography** | Display, UI, and monospace font stacks |
| **Components** | Buttons, cards, grids, badges, and glow primitives |
| **Themes** | Exports for external tools and desktop surfaces under `themes/` |

## Quickstart

Save as `index.html` and open it. Nothing to install.

```html
<link rel="stylesheet" href="https://aether.joinrabble.world/v0.1.0/aether.min.css">
<body class="rabble-grid-bg">
  <main class="rabble-container">
    <h1 class="rabble-display">Hello, world</h1>
    <button class="rabble-btn rabble-btn-cyan">Wake</button>
  </main>
</body>
```

Build from source: `npm install && npm run build` writes `dist/aether.min.css`. Then read `AGENT.md` and the Design System doc below. Never type a colour: inherit a `--rabble-*` variable.

## Docs

[Design System](https://github.com/RaBbLE-Collective/RaBbLE-Grimoire/blob/main/RaBbLE-Agent/RaBbLE-Design-System.md) · [Palette](https://github.com/RaBbLE-Collective/RaBbLE-Grimoire/blob/main/RaBbLE-Agent/RaBbLE-Palette.md) · [Architecture](https://github.com/RaBbLE-Collective/RaBbLE-Grimoire/blob/main/RaBbLE-Aether/RaBbLE-Aether-Architecture.md) · [Build and CDN](https://github.com/RaBbLE-Collective/RaBbLE-Grimoire/blob/main/RaBbLE-Aether/RaBbLE-Aether-Build-CDN.md) · [Reference](https://github.com/RaBbLE-Collective/RaBbLE-Grimoire/blob/main/RaBbLE-Aether/RaBbLE-Aether-Reference.md)

## License

Source-available under the RaBbLE Sovereign Accord: free for personal use, commercial use by agreement. See [LICENSE](LICENSE).
