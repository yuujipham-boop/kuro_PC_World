# Shop layout — audit, plan, build

The room is the 7eff265 shell (warm wood, thick furniture, 18×14 tiles). Props keep their original art. `W.LAYOUT` slides a prop by `[dx, dy]` and the renderer draws that prop in the shifted frame, so nothing was redrawn thinner.

## 1. Audit (scene before this pass)

High-zoom shots of every wall, the door, both windows, the ceiling, each zone, the aisle, the neon, and both characters. Flaws:

- **Office was at the front-left**, under the hero neon. The staff door was a plate on the left wall, and “Văn phòng” sat on open floor. A back office should not be the first thing inside the door.
- **Tea was at the back** (y ≈ 8–13), far from the entrance. Kuro and Yuki had been separated there, but a zoomed aisle shot still stacked their “Nghỉ trà” bubbles on each other.
- **The counter’s decorated face pointed deeper into the shop.** Someone walking in from the door saw the back of the counter. The queue stood on the far side.
- **The SALE standee sat mid-floor** beside the old tea table, not in the aisle. The hologram was piled next to it.
- **Parts were split.** The parts case was by the front door; the parts rack was on the right wall by the repair bench. “LINH KIỆN” did not read as one bay.
- **Repair was the back-right corner**, not next to checkout.
- **Ceiling beams had been shortened to stubs** so they would miss signs. The older full beams (7eff265) ran through the hero neon and the staff door. The back beam still crossed the left wall.
- **The studio corner was already right**: platform, desk, and the poster row below the neon. That stayed.
- The hero neon itself was already the 7eff265 size (5.6 tiles, font 34, one slogan line). The bookshelf under it covers the middle of the slogan in the baseline too. It was not shortened.

## 2. Floor plan

Customer flow, front of the store at y = 0 (the right side of the full view):

1. **Entrance.** Windows and the front door stay put (`WIN_A` 9.8–12.4, door 12.8–14.6, `WIN_B` 15.0–17.8). Spawn is `[13.7, 1.0]`.
2. **Tea corner immediately right of the door** (x ≈ 14–18, y ≈ 1.3–5). Bar against the window, pastry case, round table, chair, cushions, menu, jukebox, plants. Pink rug. Label “Góc trà”.
3. **A clear aisle** down x ≈ 13 from the door to the counter. Floor LEDs mark it. The SALE standee stands in that aisle as the focal point, on the left edge so cell (13, *) stays walkable.
4. **Along the aisle, front to back:** RGB showcase and the laptop / PC shelves on the front wall, the hologram (“KURO support”) on the sales floor, the laptop demo table and gaming chairs under the neon, the figure cabinet beside them.
5. **Checkout** at x 8.2–12.4, y 6.2–7.4, decorated face toward the door (low y). Queue stands in front of it. Label “Quầy bán hàng” on the floor at the counter’s right end, clear of the counter sign and the staff door.
6. **Repair bay** to the right of the counter (x ≈ 14–18, y ≈ 6–11): bench, parts case, crate, toolbox, parts rack. One hazard mat, one label “Bàn sửa chữa”.
7. **Staff office at the back** (x ≈ 7–13, y ≈ 11–13). A freestanding purple door faces the aisle, with the full word “NHÂN VIÊN” on the door. Desk, filing cabinet, plant, and kanban sit behind it on the blue carpet. Label “Văn phòng”.
8. **Studio MV** stays in its own back-left corner (platform x < 6, y ≥ 8), posters on the left wall below the neon. Label “Studio MV”.

Kuro idles on the aisle side of the tea table `[13.7, 3.8]`. Yuki idles on the window side `[17.6, 3.05]`. Both cells are free, and a path from the door reaches both, the queue, the repair bay, the office (around the door), and the studio stairs.

Beams are 0.34 tiles wide and 10px deep (the 7eff265 beams were 0.28 × 10). They sit in the gaps: two long beams over the sales floor, one cross beam between the neon and the poster row, one along the back wall starting clear of the posters, and a shorter beam over the back-right because every longer run there crossed the staff door, the counter sign, or the front door.

## 3. What stayed

Economy, traffic, the upgrade store, QR sync, and the deferred `KG.on('reset')` in `js/game-shop-store.js` are untouched. `SEASONS_ENABLED` is false. No guide text was added. The hero neon is still one draw: “クロ PC” at font 34, “Where the dream come true” on the next line, 5.6 tiles wide.

## 4. Checks

`scripts/test-ui-overlap.mjs` frames the tea seats and asserts, at 100% and 250% on desktop (1280×800) and iPhone (390×844):

- no bubble overlaps another bubble, a label, a sign, the standee, the hologram, or the other character
- no two characters overlap
- no poster overlaps a sign or another poster
- every ceiling beam is clear of every sign, door, and window, and no solid object covers a sign
- the hero sign is at least 5.5 tiles and font 34, and the staff, laptop, RGB, and counter signs are present
- every sign is inside the canvas at the default desktop view

Repair (162 cases), shop e2e, upgrade e2e, and sync e2e pass with no console errors.
