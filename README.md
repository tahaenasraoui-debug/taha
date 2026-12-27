# taha

Personal portfolio website for **Mohamed Taha Enasraoui**, presenting core machine learning and systems engineering work (`Hybrid-0.1-85M`, `mundus-0.1-85-230M`, `kinetictype-cv`, `kgb`) plus a searchable, language-filterable directory synced with GitHub and a resilient offline fallback catalog.

**[Open the website](https://tahaenasraoui-debug.github.io/taha/)**

## Preview

![Portfolio Preview](docs/assets/demo.gif)

| Desktop (1440×900) | Mobile (390×844) |
| :---: | :---: |
| ![Desktop](docs/assets/desktop.png) | ![Mobile](docs/assets/mobile.png) |

## Structure & Highlights

- **Single-file static architecture (`index.html`):** Zero build step, inline semantic CSS, tabular benchmark table for `Hybrid-0.1-85M` CPU vs. PyTorch metrics, and responsive 3-card showcase with screenshots under `img/`.
- **Safe client-side project directory:** Fetches public non-fork repositories via the GitHub REST API and renders filter pills and search results using standard DOM node construction (`createElement` / `replaceChildren`), falling back automatically to an embedded project catalog when offline or rate-limited.
- **Accessibility & typography:** `IBM Plex Sans` + `JetBrains Mono`, WCAG-compliant contrast tokens, `:focus-visible` outlines, wrapped mobile navigation, and reduced-motion preferences respected cleanly.

## Local Preview

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/` in your browser.

## License

MIT
