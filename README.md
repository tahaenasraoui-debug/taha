# taha

My personal website: the language models I train, the apps I build, and a polar bear.

**[Open the website](https://tahaenasraoui-debug.github.io/taha/)**

![Two dotted hands type, then the page scrolls into a polar bear's mouth to reach the apps](docs/assets/demo.gif)

| Desktop | Phone | Phone, a bit further down |
| :---: | :---: | :---: |
| ![Desktop](docs/assets/desktop.png) | ![Phone](docs/assets/mobile.png) | ![The polar bear on a phone](docs/assets/mobile-bear.png) |

## What's on it

- **Hands you can type with.** Press any key and the finger that should press it moves. It goes by key position, so AZERTY and QWERTY both work. On a phone, tap a finger.
- **A race.** Qwen2.5-1.5B alone against the same model with my 85M-parameter Hybrid drafting for it, played at the average speeds I measured on a GTX 1050 (3.94 and 4.86 tokens per second).
- **A polar bear.** Scroll into his mouth. The apps are in his belly.
- **Everything else.** A searchable list of my public GitHub projects.

## How it works

Plain HTML, CSS and JavaScript. No framework, no build step, no 3D models.

| File | What it does |
| --- | --- |
| `index.html` | The page, its styles, the race, the project list and the floating menu |
| `hands.js` | The two hands |
| `gulp.js` | The bear you scroll into |
| `bear.js` | The bear at the bottom, who watches your cursor |

The hands and bears are 3D shapes described by formulas in a WebGL2 shader. A first pass works out how bright each dot should be, and a second pass draws the dots. Shaders compile in the background so the page never waits for them, and the bear you scroll into switches to bigger dots on slow computers.

The project list comes from the GitHub API and falls back to a copy inside the page if GitHub can't be reached. If your device asks for reduced motion, the animations stay still.

## Run it locally

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/`.

## License

MIT
