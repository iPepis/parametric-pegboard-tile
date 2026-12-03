<div align="center">

# Pegboard Tiler

**Make a SKÅDIS-compatible pegboard any size, split into tiles that fit your 3D printer.**

The tiles lock together with dovetails, and the wall spacers are printed onto the back of each tile.
It runs in your browser: no install, no account, no uploads.

[**Open the tool**](https://YOUR-USERNAME.github.io/pegboard-tiler/) · [How it works](#how-it-works) · [Printing guide](#printing-guide) · [FAQ](#faq)

![Pegboard Tiler showing a 600 × 400 mm board split into six tiles](docs/screenshot-dark.png)

</div>

---

## Why

A store-bought pegboard comes in a few fixed sizes. Your wall, desk or cupboard door probably doesn't match any of them. Printing your own fixes that, but a printer bed is small, so the board has to be split into pieces.

Pegboard Tiler does that splitting for you. You type the board size you want and your printer's bed size, and it gives you a zip of STL files, ready for the slicer:

- **Any size.** Anything from a 6 cm strip to a whole wall.
- **Cut to your bed.** Fewest possible tiles, kept close to the same size.
- **Locks together.** Dovetail joints on every seam, never through a hole.
- **Hangs straight away.** Countersunk screw holes with spacers built into the back of the tile, so there's nothing extra to print.
- **Works with standard accessories.** 5 × 15 mm slots on the staggered SKÅDIS grid, so standard hooks, baskets and printed accessories fit.

## Features

| | |
|---|---|
| 📐 **Live plan, to scale** | See every tile, joint, slot and screw hole as you type. |
| 🖨️ **Printer presets** | Bambu Lab, Prusa, Creality, Elegoo, Anycubic, Voron, or type your own size. |
| 🔄 **Turns tiles to fit** | Tries your bed both ways round and keeps whichever needs fewer tiles. |
| 🧩 **Dovetail joints** | Tabs on one tile, matching sockets with adjustable clearance on the other. |
| 🔩 **Two inputs for mounting** | Screw width and wall gap. Everything else is worked out for you. |
| 🖱️ **Click to place screws** | Tap a spot on the plan to add a screw hole, tap a ring to remove it. |
| 📦 **One zip download** | One binary STL per tile, plus a README with the layout and hardware list. |
| 🌗 **Light and dark mode** | Follows your system setting and works on phones. |
| 🔒 **Private** | All geometry is built in your browser. Nothing is uploaded. |

<p align="center">
  <img src="docs/screenshot-light.png" alt="Light mode" width="66%">
  <img src="docs/screenshot-phone.png" alt="On a phone" width="26%">
</p>

## Quick start

### Use it online

Open **https://YOUR-USERNAME.github.io/pegboard-tiler/** and follow the three steps on the page.

### Run it locally

It's one HTML file. Download or clone the repo and open `index.html` in any modern browser.

```bash
git clone https://github.com/YOUR-USERNAME/pegboard-tiler.git
cd pegboard-tiler
open index.html        # macOS. On Windows: start index.html. On Linux: xdg-open index.html
```

It needs an internet connection the first time, to load two small libraries from public CDNs (see [Credits](#credits)).

### Host your own copy (GitHub Pages)

1. Fork this repo.
2. Go to **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, then pick `main` and `/ (root)`.
4. After a minute your copy is live at `https://YOUR-USERNAME.github.io/pegboard-tiler/`.

## Using the tool

### 1. Board and printer

| Input | What it means |
|---|---|
| **Board width / height** | The finished size of the whole pegboard, in mm. |
| **Printer** | Pick a preset to fill in the bed size, or choose *Custom*. |
| **Printable width / depth** | Your bed's usable area. If your slicer adds a brim or skirt, enter a few mm less. |

The plan updates as you type. If the board fits on your bed, you get one tile.

<details>
<summary><b>Advanced settings</b></summary>

| Setting | Default | Range | Notes |
|---|---|---|---|
| Board thickness | 5 mm | 3–10 | SKÅDIS accessories are made for about 5 mm. |
| Edge margin | 10 mm | 5–40 | Smallest solid border between the outer slots and the board edge. |
| Slot width | 5 mm | 4–6 | Add 0.1–0.2 mm if hooks feel tight on your printer. |
| Slot height | 15 mm | 12–16 | |
| Dovetail clearance | 0.2 mm | 0–0.6 | Gap added to sockets only. Raise it if joints are too tight, lower it if they're loose. |
| Corner radius | 4 mm | 0–8 | Rounds the board's four outer corners. Inner seams stay square. |

</details>

### 2. Screws and wall gap

There are only two inputs:

| Input | What it means |
|---|---|
| **Screw width** | The thread diameter: `4` for a 4 mm or M4 screw. 2.5–6 mm. |
| **Board to wall gap** | How far the board stands off the wall. This is the length of the built-in spacers. |

Hooks reach behind the board, so leave a gap. **At least 10 mm** is a good rule, and **15 mm** suits most accessories. Check one of your own hooks if you're unsure.

From these two numbers the tool works out:

- the screw holes, with a clearance hole and a 90° countersink,
- the spacers on the back of each tile,
- the parts list, including a **suggested screw length**:
  `board thickness + wall gap + about 30 mm into the wall`, rounded up to a common size.

### 3. Download

Click **Download tiles (.zip)**. You get:

```
pegboard_600x400_board.zip
├── README.txt          tile layout, print notes, hardware list
└── board/
    ├── tile_A1.stl
    ├── tile_A2.stl
    └── …
```

Tiles are named by **row letter (A at the top) and column number (1 on the left)**, seen from the front.

> [!NOTE]
> If you change the screw width or wall gap after downloading, the tool warns you that the tiles have changed, so you can download them again.

## Printing guide

The settings below are a good starting point, not hard rules.

| Setting | Suggestion |
|---|---|
| Orientation | **As exported**: front face down on the bed, spacers pointing up. |
| Supports | None needed. |
| Layer height | 0.2 mm |
| Walls / perimeters | 3 or more (helps the dovetails and spacers) |
| Infill | 15–25% |
| Material | PLA or PETG. PETG is a bit tougher for heavy tools. |
| Elephant's-foot compensation | Worth turning on, because the front face, slots and dovetails all touch the bed. |

**Print one joint first.** Print two neighbouring tiles and check that the dovetails fit before printing the rest. Adjust *Dovetail clearance* if needed.

## Mounting

1. Lay the tiles face up on a flat surface in the layout from `README.txt`, and slide the dovetails together.
2. Hold the board to the wall and mark through the screw holes.
3. Drill and fit wall plugs, or find studs.
4. Screw through each hole. The built-in spacers set the gap, and the countersunk heads sit flush.

<p align="center"><img src="docs/tile-3d.png" alt="A tile as exported, with built-in spacers pointing up" width="55%"></p>

## How it works

All geometry is built in plain JavaScript in [`src/geom.js`](src/geom.js) and runs in the browser.

<details>
<summary><b>Hole pattern</b></summary>

Slots are 5 × 15 mm stadiums on a 20 mm grid. A grid point `(i, j)` gets a slot when `i + j` is even. That gives the SKÅDIS layout: 40 mm between slots in a row, with each row shifted 20 mm. The pattern is centred on the board, keeping at least the edge margin on every side.

</details>

<details>
<summary><b>Choosing the cuts</b></summary>

Cuts can only fall halfway between slot columns or rows, so no slot is ever cut. A small dynamic-programming search picks cut positions that

1. give the fewest tiles, then
2. keep the largest tile as small as possible (so the tiles come out even),

counting each tile's protruding dovetails against the bed size. Both bed orientations are tried, and the better one wins.

</details>

<details>
<summary><b>Dovetails</b></summary>

| Seam | Neck | Head | Depth | Placement |
|---|---|---|---|---|
| Vertical | 8 mm | 12 mm | 7 mm | In the gap between two slots of the next column |
| Horizontal | 7 mm | 11 mm | 6 mm | Between columns, shifted 2 mm away from the nearest slot |

Tabs are spaced roughly every 70 mm and kept clear of tile corners. Sockets are the tab shape grown by the clearance setting.

</details>

<details>
<summary><b>Screw holes and spacers</b></summary>

- Screw holes go only on solid spots of the grid (`i + j` odd), at least 15 mm from any seam.
- By default each tile gets four holes at the corners of the widest rectangle that fits, or one central hole on very small tiles. You can change them on the plan.
- Clearance hole: screw width + 0.4 mm. Countersink: 90°, about 2 × screw width across, always leaving at least 1 mm of material under it.
- Spacers are tubes with outer diameter `max(10, screw width + 7)` mm, joined to the back of the tile as part of one solid mesh.

</details>

<details>
<summary><b>Mesh and STL</b></summary>

Each tile is a 2D outline with holes, triangulated with [earcut](https://github.com/mapbox/earcut) and extruded into a closed (watertight) solid. Countersinks are cones between the hole and the head circle, and spacers are tubes added under the board. The finished tile is turned front-face-down and written as a **binary STL in millimetres**. The files are zipped with [JSZip](https://github.com/Stuk/jszip).

</details>

## FAQ

**Does it work with real IKEA SKÅDIS accessories?**
It uses the standard 5 × 15 mm slots on the staggered 40 mm grid at 5 mm thickness. If hooks are tight on your printer, add 0.1–0.2 mm to the slot size under *Advanced*.

**My board is exactly my bed size. Will it still be split?**
No. It uses the full printable area you enter, so a board that fits is one tile. Enter a slightly smaller area if your slicer needs room for a brim.

**Why are there gaps or weak spots near the horizontal seams?**
Because of the staggered pattern, slot ends come within 2.5 mm of every horizontal cut. The dovetails and screws hold the tiles together, but use 3+ walls, and don't hang your heaviest tools right on a seam.

**Can I use pan-head screws?**
Yes. The holes are countersunk, but a pan head sits on the countersink fine.

**Can I hang it without screws?**
The tiles hold together on their own, but the board needs some way to attach to the wall. Screws are the only mounting method the tool supports right now.

**Does it upload my design anywhere?**
No. Everything is computed in your browser. The only network requests load the two libraries and the font.

## Development

There is no framework and no bundler. The page is one HTML file with the geometry code inlined.

```
pegboard-tiler/
├── index.html              ← built, self-contained page (what users open)
├── src/
│   ├── page.html           ← page template (UI, styles, download logic)
│   └── geom.js             ← layout, dovetails, mesh, STL
├── test/
│   └── geometry.test.js    ← watertightness, bed fit and clearance checks
├── build.js                ← inlines src/geom.js into src/page.html → index.html
└── docs/                   ← screenshots for this README
```

```bash
npm install     # installs earcut, used by the tests
npm test        # builds tiles for several board/bed sizes and checks every mesh is watertight
npm run build   # regenerates index.html after you edit src/
```

The test covers boards from 120 × 80 mm to 1000 × 700 mm on beds from 180 to 350 mm. It checks that every tile fits the bed, every mesh is closed, and slots and screw holes keep their clearance from tile edges.

### Contributing

Issues and pull requests are welcome. Good first ideas:

- a 3D preview of the selected tile,
- other mounting options (a French cleat, adhesive strips),
- other hole patterns (classic round-hole pegboard, IKEA UPPSPEL, Multiboard-style).

Please run `npm test` and `npm run build` before opening a pull request.

## Credits

- [earcut](https://github.com/mapbox/earcut) (ISC) for polygon triangulation
- [JSZip](https://github.com/Stuk/jszip) (MIT) for creating the zip
- [Archivo](https://fonts.google.com/specimen/Archivo) (OFL) for the typeface

## Disclaimer

Pegboard Tiler is an independent project. It is not affiliated with, endorsed by, or sponsored by IKEA. SKÅDIS and IKEA are trademarks of Inter IKEA Systems B.V. They are used here only to describe compatibility.

Check that your wall, anchors and screws can hold what you plan to hang. You use the generated files at your own risk.

## License

[MIT](LICENSE)
