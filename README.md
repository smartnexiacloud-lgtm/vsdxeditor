# VSDX Viewer

A browser-based **viewer, editor, and visual differ** for Microsoft Visio
drawings, templates, and stencils — plus a deterministic **git diff/merge
toolchain** that makes `.vsdx` files behave like text in version control.

Everything runs client-side: files never leave your machine.

**🌐 Website & docs: <https://smartnexiacloud-lgtm.github.io/vsdxeditor/>**
**▶ Open the app: <https://smartnexiacloud-lgtm.github.io/vsdxeditor/app.html>**
**⬇ Offline downloads (Windows / Linux): [Releases](https://github.com/smartnexiacloud-lgtm/vsdxeditor/releases/latest)**

The site has a [How-to guide](https://smartnexiacloud-lgtm.github.io/vsdxeditor/usage.html),
a [Changelog](https://smartnexiacloud-lgtm.github.io/vsdxeditor/changelog.html), and a
[Download page](https://smartnexiacloud-lgtm.github.io/vsdxeditor/download.html) for the
portable offline builds.

---

## Features

- **Open & render** `.vsdx`, `.vsdm`, `.vstx`, `.vstm`, `.vssx`, `.vssm`,
  `.vsd`, `.vst`, and `.vss` files, drawing each page or stencil master to SVG.
- **Multi-page** documents with page tabs.
- **Zoom** (in / out / fit-to-window) and pan, down to 0.02% — a Visio site
  plan can be thousands of inches across, and opening a page fits all of it on
  screen. Get around by wheel, Shift+wheel, drag, scrollbars or the arrow keys;
  Ctrl+wheel and a trackpad pinch zoom about the pointer, and the drawing
  cannot be dragged out of the window. There is a **Hairlines** control that
  draws every line at its true Visio weight (the default) or keeps Visio's
  hairlines at least a pixel wide at the current zoom, for a plan shrunk to fit
  the window (**⟳ Update** re-renders for the zoom you are at).
- **Layers** — toggle layer visibility from a sidebar, add a layer or delete
  one, or open the full **Layer Visibility Matrix** to bulk-edit which layers
  each page shows, filter by page, search/filter layers, and rename layers with
  *Replace all*. Deleting a layer keeps its shapes: any left on no layer move to
  an editor-only **Unlayered** row. A row is its name and its checkbox;
  everything else it does — list its shapes, rename, tag, delete — is on its
  right-click menu (or its **⋯**). **Ctrl+Z** takes back the last change to what
  is shown, so *Hide all* is one click to undo rather than one per layer — and
  the same key takes back a drag on the canvas. The
  pane is resizable, and its tools (filter, find, grouping, views, tags) fold
  away until you want them.
- **Layer folders** — Visio's layers are flat, but drawings fake a hierarchy in
  the name (`Electrical/HV`). **Group by delimiter** turns that convention into
  a collapsible tree on a delimiter you choose, with a per-group checkbox that
  shows or hides everything under it. Since the name *is* the path, moving a
  layer is renaming it: a row's **Rename…** edits the full path it stands for, so
  retyping `Electrical/HV` as `Plumbing/HV` moves that layer and renaming the
  `Electrical` group moves everything under it. A group row's menu entries all
  speak for its whole subtree — list every shape under it, move it, tag it,
  delete it. No group is written to the file (the tree is
  derived from the names), but the delimiter and grouping settings are, so they
  survive a Microsoft Visio round-trip and everyone opening the drawing sees the
  same tree.
- **Layer tags** — attach free-form, colour-coded tags to layers ("electrical",
  "draft") from the sidebar or the matrix, then filter with `tag:<name>` and
  bulk show/hide everything carrying a tag. Tags and their colours are embedded
  in the `.vsdx` and survive a Microsoft Visio round-trip.
- **Named views** — save the current layer visibility as a named preset (a
  per-page snapshot) so a collaborative drawing can flip between the layer sets
  different teams care about. Views are embedded in the `.vsdx` itself — they
  travel with the file and survive a Microsoft Visio round-trip
  (see [docs/visio-roundtrip.md](docs/visio-roundtrip.md)).
- **Shape Tree** — every shape on the page, nested, with the selected one
  marked. Hovering a row draws a box round that shape on the canvas and its
  tooltip shows the text the shape holds; right-clicking a row opens the same
  menu the canvas does. Rename, inspect inherited style, or delete from a row.
  **Collapse all**, **Expand all** and **Collapse unselected** fold the tree in
  one go, the last of them leaving open only the way down to the shape you are
  working in. It walks under the **arrow keys** — ↑↓ through the rows, → into a
  group and ← back out, **Enter** to select, **Space** to show/hide, **F2** to
  rename —
  and the cursor only *points* at a shape (drawing the same box a hover does),
  so you can look around a drawing without losing the selection you have.
- **Find a shape** — search the page by name, text, or `#id` from the **Find
  shapes** box in the Layers sidebar; right-click for **Select component**, which
  lists everything passing through the point (topmost first, groups and shapes
  on the background page included) so you can reach one buried under another
  without sending anything to the back; or pick **List shapes** from a layer's row menu
  for everything on that layer. In all three, hovering a row draws a selection
  square around that shape on the canvas, and clicking selects it *and* points
  the Layers sidebar at the layer it is on.
- **Select tool** — pick a shape and push it around: drag it to move it, drag
  one of its eight handles to resize it (**Shift** keeps the proportions), or
  drag the grip above it to turn it (**Shift** snaps to 15°). Handles sit on the
  shape's own box, so a turned shape resizes along its own axes. An outline
  follows the pointer rather than the drawing itself — the edit lands once, when
  you let go, so a drag is one durable change that survives *Save Visio*.
  Letting go moves the shapes that moved and nothing else: a move, a turn or a
  flip only says where a shape is, so the shape is placed somewhere else rather
  than drawn again, and a group of a thousand children costs what one rectangle
  costs. Your selection, the folded rows of the Shape Tree and where you had
  scrolled to are all left alone, and the `.vsdx` is rewritten the next time
  anything needs the bytes.
  **Ctrl+Z** takes a drag back and **Ctrl+Shift+Z** does it again, the whole
  selection at once and in the file as well as on screen.
  Dragging a group takes its contents with it and resizing one scales them, and
  it all works on a shape nested several groups deep.
- **Pan tool** — a hand for getting about a crowded drawing: with it out, a drag
  anywhere moves the page, shapes included, and nothing is picked or moved by
  mistake. It works on read-only files too. Empty canvas still pans under the
  Select tool, as always.
- **Extract selection** — open selected shapes in a new drawing in another tab,
  ready to save separately. Keeps grouped shapes in place and leaves the
  original drawing open.
- **Pen tool** — draw new paths onto the drawing: click for a corner, drag to
  pull a bezier handle, with fill and stroke (colour, weight, line pattern,
  opacity) set from a bar above the canvas and previewed as you draw. Curves are
  written as real Visio geometry — `RelCubBezTo` is SVG's cubic `C` command one
  for one — so what you draw is what Visio opens.
- **Per-shape editing** — right-click a shape to *Rename* it (its Visio
  `Name`/`NameU`, so the Shape Tree and diffs call it `Feeder cable` rather than
  `Shape.7`), *Edit XML*, or send it to a different layer.
- **Select several shapes and arrange them** — use **Select** to click shapes
  or drag an area that fully contains or touches them. Choose individual
  elements inside groups or groups as whole objects. Double-click a group to
  work inside it while the rest of the drawing fades out. Drawings open in
  **Pan** mode. Ctrl-click (or shift-click) adds shapes to the selection;
  right-click for **Group**, **Ungroup**,
  **Bring to front**, **Send to back** and **Delete** (or press **Delete** /
  **Backspace**; deleting a group takes what is inside it, and unglues any
  connector left pointing at nothing). **Esc** lets the whole selection go, which
  clicking bare canvas cannot do on a drawing that has none. Grouping rewrites
  each member's
  `PinX`/`PinY` into the new group's coordinate space, so nothing moves a
  thousandth of an inch; z-order is the order the shapes are written in, which
  is what Visio reads it from too.
- **Prune** the drawing: *Remove Non-visible* or *Remove Non-selected* shapes.
- **Export** the current page as **SVG or PDF**, or **Save VSDX** with your edits
  applied. Exported SVGs embed the source `.vsdx` as base64 metadata, so dropping
  an exported `.svg` back into the app round-trips losslessly to the drawing.
  Shapes come out grouped into **real SVG layers** (`inkscape:groupmode`) named
  for the Visio layers they are on, so the file opens in Inkscape with a working
  layer panel rather than one flat pile of paths.
  Large drawings can be exported at a **rescaled** intrinsic size — a metadata-only
  change that leaves the `viewBox` and every coordinate untouched — so browsers,
  Inkscape and PDF viewers stop choking on them. PDF export fetches jsPDF and
  svg2pdf.js on demand, each **pinned by SHA-256** and only after you allow it.
- **Edit the SVG elsewhere and bring it back** — open an exported SVG in
  Inkscape, delete things, draw things, move things, drag a point, then drop it
  back on the app. It compares the picture with the drawing embedded in it and
  offers to apply what it finds. New paths become real Visio geometry (curves
  stay curves), and a path drawn into an Inkscape layer lands on the Visio layer
  of the same name. Changes to shapes that are already there are written as
  *cells*, never as a replacement outline: a move becomes Pin/Angle, a dragged
  point becomes that one row's X/Y, an inherited row gains an override holding
  only the cell that changed, and a coordinate Visio wrote as `Width*0.6` stays
  a proportion. Anything it cannot express that way — a scale, a skew, points
  added to an outline — is reported with a reason rather than approximated.
- **Compare two files** — overlay + side-by-side visual diff that highlights
  moved, added, removed, and modified shapes, and reports layer changes.
- **Git integration** — readable `git diff` and true 3-way `git merge` for
  `.vsdx` files (see below).

---

## Quick start (using the app)

1. Open <https://smartnexiacloud-lgtm.github.io/vsdxeditor/app.html> (or run it locally, below).
2. Click **Open** — or drag a `.vsd`/`.vsdx` file onto the drop zone. A large
   drawing takes a few seconds to read; a bar says which phase it is in and how
   far through the pages it has got, so a busy app is never mistaken for a hung
   one.
3. Use the page tabs, zoom, and **Layers** controls to explore the drawing.
4. Right-click a shape to edit its XML or move it between layers.
5. Click **Compare…** and pick a second `.vsdx` to diff the two visually.
6. **Export…** (SVG or PDF) or **Save VSDX** to download your result.

A step-by-step tour of every panel is in **[docs/usage.md](docs/usage.md)**.

> **Note on Visio round-tripping:** exported SVGs re-open in *this* app because
> they carry the source drawing as embedded metadata. Getting custom data to
> survive a detour through the real Microsoft Visio app is a different problem —
> see **[docs/visio-roundtrip.md](docs/visio-roundtrip.md)** for what Visio
> preserves (Shape Data, document properties, its Solution XML store) versus
> silently drops (custom XML parts, unreferenced parts, comments).

---

## Run it locally

Requires Node.js (18+ recommended).

```bash
npm install
npm run dev     # esbuild dev server on http://localhost:8080 (set PORT to override)
npm run build   # bundle the app into dist/main.js
npm run postbuild   # copy the app to dist/app.html + render the site (landing, docs, changelog)
```

`npm run build && npm run postbuild` produces a fully static `dist/` you can
host anywhere: `index.html` (landing page), `app.html` (the app), and the
rendered `usage.html` / `changelog.html` / `download.html` pages. This is what
the GitHub Pages workflow deploys.

---

## Offline desktop downloads

Prefer to work without a browser tab open to the internet? Grab a **portable
build** from the [Releases page](https://github.com/smartnexiacloud-lgtm/vsdxeditor/releases/latest):
a single self-contained `vsdxeditor.html` (the whole app in one file), zipped
per platform with a launcher.

| Platform | File | Run it |
| --- | --- | --- |
| Windows | `vsdxeditor-portable-win-<version>.zip` | double-click `Open VSDX Editor.bat` |
| Linux | `vsdxeditor-portable-linux-<version>.zip` | run `./open-vsdx-editor.sh` |

Build them yourself with:

```bash
npm run package:portable   # writes the zips to dist-portable/
```

Pushing a `v*` tag (e.g. `v0.0.3`) triggers the release workflow, which builds
these zips and publishes them to a GitHub Release automatically.

---

## Using `.vsdx` with git

`.vsdx` files are ZIP archives, so out of the box git treats them as opaque
binaries — every change is *"Binary files differ"* and merges always conflict.
This repo ships tooling that fixes both: `git diff` shows canonical XML, and
`git merge` performs a real 3-way merge on the drawing's part tree. It also adds
`git vsdxdiff`, which opens a **graphical** diff of two revisions in your browser.

```bash
npm run vsdx:install-difftool   # one-time, per clone

git diff drawing.vsdx           # readable canonical-XML diff in the terminal
git vsdxdiff drawing.vsdx       # visual diff (overlay + side-by-side) in the browser
```

The `.gitattributes` in this repo already maps `*.vsdx` to the `vsdx` diff and
merge drivers; the command above registers the driver commands locally (git
won't run commands shipped inside `.gitattributes`, for security reasons).

See **[docs/vsdx-with-git.md](docs/vsdx-with-git.md)** for the full guide
(setup, readable diffs, merging, conflict resolution) and the standalone CLI.

### `.vsdx` CLI

```bash
npm run vsdx:unpack -- file.vsdx out-dir/   # explode to canonical XML tree
npm run vsdx:pack   -- out-dir/ file.vsdx   # repack a tree into a .vsdx
npm run vsdx:verify -- file.vsdx            # round-trip check
```

---

## Tests

```bash
npm test                  # runs the vsdx-diff + diff-view suites
npm run test:vsdx-diff    # canonical serialize + diff engine
npm run test:diff-view    # side-by-side diff rendering
```

---

## Project layout

| Path | What it is |
| --- | --- |
| `src/index.html` | App shell + all UI markup and styles |
| `src/main.js` | App entry: file loading, panels, editing, orchestration |
| `src/vsdx-parser.js` | `.vsdx` (OPC/ZIP) parser |
| `src/vsd-parser.js` | Legacy `.vsd` (OLE compound) parser |
| `src/svg-renderer.js` | Page → SVG rendering |
| `src/shape-inheritance.js` | Shape style inheritance resolution |
| `src/shape-picker.js` | Page-space shape boxes: hit testing, layer listing, search |
| `src/shape-arrange.js` | Group / ungroup / move / resize / rotate geometry: what a shape's cells become |
| `src/geometry-resize.js` | What an outline held in inches becomes when the box around it is scaled |
| `src/svg-layers.js` | Grouping the exported SVG's shapes into real (Inkscape) layers |
| `src/svg-path.js` | SVG path data → the pen's node model (arcs, quadratics and shorthands expanded) |
| `src/svg-import.js` | Reading an edited SVG back: what was deleted, drawn, or changed |
| `src/svg-geometry-map.js` | The inverse of the renderer: which cell drew which number of a path |
| `src/vsdx-diff.js` / `src/diff-view.js` | Diff engine + diff UI |
| `scripts/vsdx-serialize.mjs` | Canonical serialize / pack / textconv / merge driver |
| `scripts/git-difftool-serve.mjs` | `git difftool` server that opens the browser visual diff |
| `scripts/install-git-integration.mjs` | Registers the git diff/merge/difftool config |
| `scripts/build-docs.mjs` | Renders the GitHub Pages site: landing `index.html` + `docs/*.md` and `CHANGELOG.md` → styled `dist/*.html` |
| `scripts/build-portable.mjs` | Inlines the app into one offline HTML and zips the Windows/Linux portable builds |

---

## License

[GPL-3.0-or-later](LICENSE).
