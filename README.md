# MibCraft

Build smarter. Gather faster.

A free, browser-only material checklist tool for Minecraft builders. No login,
no backend, no build step — everything runs from static files and saves to
`localStorage`.

## Running it

Just open `index.html` in a browser. That's it — no server, no `npm install`.
(Double-click the file, or right-click → Open With → your browser.)

## Folder structure

```
mibcraft/
├── index.html            Homepage
├── create.html            Create Checklist page
├── checklist.html         Checklist detail / progress tracking + edit mode
├── my-checklists.html     Saved checklists
├── about.html              About page
├── css/
│   └── styles.css          All styles — design tokens, layout, components
└── js/
    ├── items-data.js       The item database (see note below)
    ├── storage.js           All localStorage reads/writes live here
    ├── search.js             Reusable search + autocomplete widget
    ├── theme.js               Dark/light mode + small shared helpers
    ├── main.js                 Homepage-only script
    ├── create.js                Create Checklist page logic
    ├── checklist.js              Checklist detail page logic
    └── my-checklists.js           My Checklists page logic
```

## Notes on two spec decisions

**Icons were intentionally left out**, per your instruction — items are
name + id + category only. If you want to add icon support later, each
item object already has a stable `id` (e.g. `"oak_log"`), so you can add an
`icon` field and an `assets/items/` folder without touching any other code —
just extend the render functions in `create.js` and `checklist.js` to output
an `<img>` next to the name.

**Item data is embedded in `items-data.js` as a plain JS array**, not fetched
from a `data/items.json` file. This is deliberate: opening a `file://` page
and calling `fetch()` on a local JSON file is blocked by the browser's CORS
policy in Chrome and some other browsers, which would break the app the
moment someone opens `index.html` directly instead of via a server. Loading
it as a `<script>` tag sidesteps that entirely, at zero cost since it's a
static list either way. It's a hand-compiled reference set of ~1,100
obtainable Java Edition items (blocks, ores, food, tools, armor, redstone,
decoration, etc.) — not a raw pull from the Minecraft Property Encyclopedia,
since that project's data format is a nested property-comparison schema
built for a filtering tool, not a flat name list.

## Data model (localStorage)

- `mibcraft:checklists` — `{ [id]: { id, name, dateCreated, items: [{ entryId, itemId, name, need, collected }] } }`
- `mibcraft:theme` — `"dark" | "light"`
- `mibcraft:lastOpened` — id of the last viewed checklist (powers the homepage "Continue" card)
- `mibcraft:draft` — in-progress state on the Create page, so navigating away doesn't lose it

## Ready for later (not built yet, per spec)

The code is structured so these can be added without a rewrite:

- **Export/Import JSON** — `storage.js` already centralizes the checklist shape; add `JSON.stringify(checklist)` / a file input that parses and calls `MibStorage.updateChecklist`.
- **Share by file** — same export shape, just trigger a download (`Blob` + `<a download>`).
- **PWA** — add a `manifest.json` and a service worker; nothing in the current JS assumes it's always online.
- **Multiple MC versions / categories & filters** — every item already carries a `category`; a filter UI just needs to read `MC_ITEMS` and group by that field, same as `search.js` does today.
