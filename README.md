<div align="center">

# Pegboard Tiler

**Make a SKÅDIS-compatible pegboard any size, split into tiles that fit your 3D printer.**

Tiles have straight edges and join on the back with small printed bow-tie keys. The wall spacers are printed onto the back of each tile.
It runs in your browser: no install, no account, no uploads.

<a href="https://buymeacoffee.com/sgeo"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="50"></a>

[**Open the tool**](https://ipepis.github.io/parametric-pegboard-tile/) · [How it works](#how-it-works) · [Printing guide](#printing-guide) · [FAQ](#faq)

![Pegboard Tiler showing a 600 × 400 mm board split into six tiles](docs/screenshot-dark.png)

</div>

---

## Why

A store-bought pegboard comes in a few fixed sizes. Your wall, desk or cupboard door probably doesn't match any of them. Printing your own fixes that, but a printer bed is small, so the board has to be split into pieces.

Pegboard Tiler does that splitting for you. You type the board size you want and your printer's bed size, and it gives you a zip of STL files, ready for the slicer:

- **Any size.** Anything from a 6 cm strip to a whole wall.
- **Cut to your bed.** Fewest possible tiles, kept close to the same size.
- **Locks together, and comes apart.** Every tile has the same bow-tie recess in the middle of each side, on the back, so the front stays clean and you can add or remove tiles later.
- **Easy to put together.** Every tile has its name raised on the back.
- **Hangs straight away.** Countersunk screw holes with spacers built into the back of the tile, so there's nothing extra to print.
- **Works with standard accessories.** 5 × 15 mm slots on the staggered SKÅDIS grid, so standard hooks, baskets and printed accessories fit.

## Features

| | |
|---|---|
| 📐 **Live plan, to scale** | See every tile, joint, slot and screw hole as you type. |
| 🖨️ **Any printer** | Type your printer's printable width and depth, so it works with any machine and any bed. |
| 🔄 **Turns tiles to fit** | Tries your bed both ways round and keeps whichever needs fewer tiles. |
| 🧩 **Bow-tie keys** | A printed key on the back locks each seam, with no hardware. Same recess on every side of every tile, with adjustable clearance. |
| 🔩 **Two inputs for mounting** | Screw width and wall gap. Everything else is worked out for you. |
| 🖱️ **Click to place screws** | Tap a spot on the plan to add a screw hole, tap a ring to remove it. |
| 🔍 **Zoom and pan** | Zoom with the mouse wheel, + and −, or a pinch, then drag to move around big boards. |
| ⚖️ **Filament estimate** | See roughly how many grams and metres of PLA the whole board needs before you slice. |
| 🏷️ **Labelled tiles** | Each tile's name (A1, B2…) is raised on its back, so matching them up after printing is easy. |
| 📦 **STL zip or Bambu 3MF** | A zip with one STL per tile plus the bow-tie key (and a README with the layout and hardware list), or one .3mf with every tile and key, named, for Bambu Studio. Press Arrange there to spread them over your plates. |
| 🌗 **Light and dark mode** | Follows your system setting and works on phones. |
| 🔒 **Private** | All geometry is built in your browser. Nothing is uploaded. |

<p align="center">
  <img src="docs/screenshot-light.png" alt="Light mode" width="66%">
  <img src="docs/screenshot-phone.png" alt="On a phone" width="26%">
</p>

## Quick start

### Use it online

Open **https://ipepis.github.io/parametric-pegboard-tile/** and follow the four steps on the page.

### Run it locally

It's one HTML file. Download or clone the repo and open `index.html` in any modern browser.

```bash
git clone https://github.com/ipepis/parametric-pegboard-tile.git
cd parametric-pegboard-tile
open index.html        # macOS. On Windows: start index.html. On Linux: xdg-open index.html
```

It needs an internet connection the first time, to load two small libraries from public CDNs (earcut and JSZip).

### Host your own copy (GitHub Pages)

1. Fork [ipepis/parametric-pegboard-tile](https://github.com/ipepis/parametric-pegboard-tile).
2. Go to **Settings → Pages**.
3. Set **Source** to **Deploy from a branch**, then pick `main` and `/ (root)`.
4. After a minute your copy is live at `https://<your-username>.github.io/parametric-pegboard-tile/`. The original is at https://ipepis.github.io/parametric-pegboard-tile/.

## Printing guide

The settings below are a good starting point, not hard rules.

| Setting | Suggestion |
|---|---|
| Orientation | **As exported**: front face down on the bed, spacers pointing up. |
| Supports | None needed. |
| Layer height | 0.2 mm |
| Walls / perimeters | 3 or more (helps the key pads and spacers) |
| Infill | 15–25% |
| Material | PLA or PETG. PETG is a bit tougher for heavy tools. |
| Elephant's-foot compensation | Worth turning on, because the front face and slots touch the bed. |

<p align="center"><img src="docs/tile-3d.png" alt="A tile as exported, with built-in spacers pointing up" width="55%"></p>

**Print one joint first.** Print two neighbouring tiles and one key, and check that it fits before printing the rest. Adjust *Connector clearance* if needed. Keys print flat; make sure the neck (the narrow middle) gets 3+ walls.

## How it works

All geometry is built in plain JavaScript in [`src/geom.js`](src/geom.js) and runs in the browser.

<details>
<summary><b>Hole pattern</b></summary>

Slots are 5 × 15 mm stadiums on a 20 mm grid. A grid point `(i, j)` gets a slot when `i + j` is even. That gives the SKÅDIS layout: 40 mm between slots in a row, with each row shifted 20 mm. The pattern is centred on the board, keeping at least the edge margin on every side.

</details>

<details>
<summary><b>Choosing the cuts</b></summary>

Cuts can only fall halfway between slot columns or rows, so no slot is ever cut by a seam. Tiles are at least 50 mm across so the bow-tie recesses never collide. A small dynamic-programming search picks cut positions that

1. give the fewest tiles, then
2. keep the largest tile as small as possible (so the tiles come out even),

Both bed orientations are tried, and the better one wins.

</details>

<details>
<summary><b>Bow-tie keys</b></summary>

Every tile has a bow-tie recess in the exact middle of each of its four sides, whether the side faces another tile or the edge of the board. Neighbouring tiles share the same seam length, so their recesses always line up. Around each recess the back of the tile is raised by a pad (3 mm high, 16 mm deep, 21 mm wide), which makes room for a thicker key without changing the front.

| | |
|---|---|
| Shape | Two dovetail halves, 8 mm neck, 14 mm head, 12 mm long each side (24 mm in all) |
| Thickness | Tile thickness + 3 mm pad − 1.6 mm front skin − clearance (6.2 mm at 5 mm tiles) |
| Fitting | Press in from the back; the dovetail stops the tiles pulling apart |
| Holds | Sideways and along the seam |

The recess never reaches the front: at least 1.6 mm of skin is left, so the front face stays smooth. You need one key per seam, printed flat.

**Slots near a recess are kept.** Every hole of the SKÅDIS pattern is still in the tile. Where a slot overlaps a recess, it stays open on the front and the key covers it from the back; where it sits under a pad wall, the pad covers it. On an unused edge the slot is simply a normal slot with the recess behind it. Inside the tile the slot and recess are merged into one void, with at least 1.2 mm of wall left around them. Screw spots keep clear of the recesses and pads.

</details>

<details>
<summary><b>Screw holes and spacers</b></summary>

- Screw holes go only on solid spots of the grid (`i + j` odd), at least 15 mm from any seam and clear of the bow-tie pads.
- By default each tile gets four holes at the corners of the widest rectangle that fits, or one central hole on very small tiles. You can change them on the plan.
- Clearance hole: screw width + 0.4 mm. Countersink: 90°, about 2 × screw width across, always leaving at least 1 mm of material under it.
- Spacers are tubes with outer diameter `max(10, screw width + 7)` mm, joined to the back of the tile as part of one solid mesh.

</details>

<details>
<summary><b>Mesh and STL</b></summary>

Each tile is a 2D outline with holes (the bow-tie recess is a notch in the outline), triangulated with [earcut](https://github.com/mapbox/earcut) and extruded into a closed (watertight) solid. Countersinks are cones between the hole and the head circle, and spacers are tubes added under the board. The tile is a body shell plus a 1.6 mm front skin shell, and the key pads are small extra shells; they overlap by 0.3 mm so slicers merge them. Only the body shell has the recesses cut in, which is how slots can stay open through the skin. The tile's name is added as raised 0.6 mm block letters on a solid spot of the back, clear of slots, joints and spacers. The finished tile is turned front-face-down and written as a **binary STL in millimetres**. The files are zipped with [JSZip](https://github.com/Stuk/jszip).

</details>

## FAQ

**Why does a board that is exactly 2× my bed print as 3 tiles?** Seams normally sit halfway between slot columns so they never cut a slot. With the grid offset, that leaves no seam exactly at the bed width, so the tool splits into 3 balanced tiles. Tick "Allow seams through slots" (in the Pegboard box; hover it for a short explanation) to let a seam cut a slot in two (each tile gets a half-slot notch, whole again when joined); you then usually get fewer, larger tiles.

**Does it work with real IKEA SKÅDIS accessories?**
It uses the standard 5 × 15 mm slots on the staggered 40 mm grid at 5 mm thickness. If hooks are tight on your printer, add 0.1–0.2 mm to the slot size under *Advanced*.

**My board is exactly my bed size. Will it still be split?**
No. It uses the full printable area you enter, so a board that fits is one tile. Enter a slightly smaller area if your slicer needs room for a brim.

**Why are there gaps or weak spots near the horizontal seams?**
Because of the staggered pattern, slot ends come within 2.5 mm of every horizontal cut. The keys and screws hold the tiles together, but use 3+ walls, and don't hang your heaviest tools right on a seam.

**Can I use pan-head screws?**
Yes. The holes are countersunk, but a pan head sits on the countersink fine.

**Can I add or remove tiles later?**
Yes. Every tile has the same recesses on all four sides, so a new tile can join any edge. Print a key for the new seam, press it in, and screw the tile to the wall. To remove one, unscrew it and lift it straight off.

**Can I hang it without screws?**
The keys hold the tiles to each other, but the board needs some way to attach to the wall. Screws are the only mounting method the tool supports right now.

**Does it upload my design anywhere?**
No. Everything is computed in your browser. The only network requests load the two libraries and the font.

## Disclaimer

Pegboard Tiler is an independent project by [ipepis](https://github.com/ipepis). It is free to use; donations are optional and don't buy anything extra. It is not affiliated with, endorsed by, or sponsored by IKEA. SKÅDIS and IKEA are trademarks of Inter IKEA Systems B.V. They are used here only to describe compatibility.

Check that your wall, anchors and screws can hold what you plan to hang. You use the generated files at your own risk.

## License

[MIT](LICENSE)
