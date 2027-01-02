# Gazetteer — The Isle of Vellum

A short third-person journey. You are the last surveyor of a dissolved office, set down on a shard of coast with three places that have never been written into a ledger. Chart them, then take the arch home.

All shapes are built in code. Stone, salt, glass, bronze, cloth, water, and the dusk sky are procedural surfaces on the same coast — nothing here is a copied texture, character, brand, or recorded asset. All music and sound are synthesized in the browser.

Shale spurs on the steeper ground, and the stone shelf beside the orchard, adapt mesh-building from the [BaroviAstra](https://github.com/LazyLuigi/BaroviAstra) flight engine (MIT; see `licenses/baroviastra-engine.txt`). The Barovia setting, map, names, routes, and textures were not brought in. The shelf is a ruin you can walk through. It is not a fourth place to chart.

Limestone stacks in the shallows, and a natural arch east of the spire path, adapt the coast shapes and the bedding shader from [Bottle Sea](https://github.com/StarKnightt/bottle-sea) (MIT; see `licenses/bottle-sea.txt`). The bottle, the island, the village, and the soundtrack were not brought in.

The picture is Three.js r187 (`0.187.0`, MIT) through `WebGPURenderer`. Where WebGPU is missing, that renderer falls back to WebGL 2. Sky, sea, glass, flame, caustic, shale, coast, ground, foliage, and the other custom surfaces are TSL. Ground-truth ambient occlusion, screen-space global illumination, and a selective bloom on the ceiling lamp, orchard glass, the cairn flame, and the plinth beacons come from Three’s own node post stack. The white-room ceiling is a rect area light. Shore shadows are three cascaded shadow maps.

## Install and play

From the repository root:

```bash
cd gazetteer
npm install
npm run dev
```

Open the local address Vite prints (usually http://localhost:5173).

To play the production build:

```bash
npm run build
npm run preview
```

Level checks (routes, charting distance, staff arc, vent timing) and the Wraeclast castle-feed parser run with:

```bash
npm test
```

## Wraeclast war map art

The gazetteer page `wraeclast.html` (linked from the BEYOND plane) reads these files. Replace a file and keep the same name; the page does not need a code change.

| Slot | File | Size |
| --- | --- | --- |
| Atlas backdrop | `gazetteer/assets/war-map/backdrop.svg` | 1600×900 |
| Ezomyte emblem | `gazetteer/assets/war-map/faction-1.svg` | 256×256 |
| Maraketh emblem | `gazetteer/assets/war-map/faction-2.svg` | 256×256 |
| Karui emblem | `gazetteer/assets/war-map/faction-3.svg` | 256×256 |
| Castle mark | `gazetteer/assets/war-map/castle-icon.svg` | 128×128 |

The files shipped here are procedural placeholders. The live castle feed at `web.poecdn.com` does not send a CORS header, so the browser uses `gazetteer/assets/war-map/snapshot.json` when the request is blocked. The page’s last-updated stamp is that file’s `fetchedAt`. A workflow on main refreshes the file once a day and commits it when the castles change. Refresh it by hand from the repository root:

```bash
node gazetteer/scripts/fetch-castles.mjs
```

## How to finish

1. **Take up the staff** (or press Enter). You are in a white room above the beastlands. A short approach plays; Enter or a click skips it. The default figure is the vellum cartographer. **K** or the Skins button opens a list of surveyor skins; **[** and **]** cycle them. The choice stays after you leave. The original block surveyor remains in the list and is marked for a later unlock. The room starts plain white. **C**, the Furnish button, or **E** at the writing desk opens a panel for wall and floor finishes, furnishings, and lighting. Choices preview at once, **Restore the white** returns the default, and the room keeps what you chose. Furniture stays off the spawn and the path to the north door. Walk north through the door and follow the white stair down. The stair meets the wild on solid ground; stepping off it drops you onto the lands, not into the void.
2. Chart the three unwritten places, in any order. Walk to each plinth — the colored marks and the lights lead you — and **hold E** until the line is entered:
   - **The Glass Orchard** (west, pale cyan)
   - **The Drowned Bell** (east, amber, above the pool)
   - **The Meridian Spire** (north, the white needle)
3. Brine wisps keep the unnamed ground below the white room. They wander near a home, chase when you come close, wind up with a bright ring, then sting. **Space** swings the staff; a bright arc is the hit. Two clean strikes disperse one. A dispersed wisp returns later, once you have left its home. Damage breaks a chart you are still writing. The white room and the north stair stay clear.
4. Salt vents glow, then breathe. Step off the ring when it brightens. The one on the Meridian Stair sits in the road: wait, or walk the side of the path.
5. If your vitality empties, you wake in the **white room** with every finished entry still in the ledger. Standing by the cairn fire, down in the beastlands, restores you when nothing is chasing.
6. When the ledger reads 3 of 3, the **Departure Arch** (south of the cairn) wakes. Walk back and step through the gate.

The page is written when the ending ledger lists all three places.

## Controls

| Action | Control |
| --- | --- |
| Move | W A S D, or ↑ ↓ |
| Turn | Mouse (click the view) or ← → / Q |
| Look up / down | Mouse or R / F |
| Sprint | Shift |
| Strike | Space or click (once the mouse is looking) |
| Chart | Hold E at a plinth |
| Field notes | J |
| Furnish the white room | C, or E at the writing desk |
| Surveyor skins | K to browse, [ and ] to cycle |
| Mute | M |
