# Mirrorbound

Mirrorbound is a dependency-free 2D reflection puzzle game for modern web
browsers. It renders a 16 × 10 chamber on a 1024 × 640 canvas and progresses
through six handcrafted rooms, from basic reflections to prism, obsidian, and
hard-light bridge puzzles.

## Run

Open `index.html` directly, or serve this folder with any static web server. No
build step, package installation, or external runtime dependency is required.

## Controls

- **WASD** or **Arrow keys** — move and push rune blocks
- **E** — rotate a nearby mirror by 45°
- **Space** — rotate a nearby mirror by 90°
- **Z** — undo the last move
- **R** — restart the chamber
- **M** — mute or restore synthesized audio
- **Esc** — pause or resume
- **Enter**, **arrows**, and **S** — navigate menus and level select

Push track-mounted mirrors by walking into them. Each room limits available
mirror actions and clone capacity; the HUD shows the remaining budget.

## The chamber

Move rune blocks into a mirror's sightline to project hard-light clones. Clear
clones can activate pressure plates; obstructed or occluded clones cannot.
Obsidian mirrors create inverted-polarity clones, prism mirrors split a
reflection, and Bridge Stones can form walkable paths over chasms. Activate all
plates, then enter the opened gate to clear the room.

The title screen includes a level selector, pause menu, and chamber-clear
screen. Cleared-room progress is saved in browser local storage. The canvas HUD
tracks clone capacity, mirror actions, plate state, and frame rate.

## Chambers

1. **First Reflection** — axial mirror puzzle
2. **Angled Light** — diagonal reflection
3. **Interrupted Sight** — line-of-sight obstruction
4. **Prismatic Pair** — split reflection and paired plates
5. **Obsidian Echo** — inverted polarity
6. **Bridge of Light** — bridge clones over a chasm
