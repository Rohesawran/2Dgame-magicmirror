# Mirrorbound

Mirrorbound is a small, dependency-free 2D puzzle game that runs in a modern
web browser. The game is rendered on a 1024 × 640 canvas with a 16 × 10 tile
chamber. Six handcrafted chambers progress from axial reflections through
diagonal, occlusion, prism, obsidian, and bridge puzzles.

## Run

Open `index.html` in a browser, or serve this folder with any static web server.
No build step or package installation is required.

## Controls

- **WASD** or **Arrow keys** — move
- **E** — rotate a nearby mirror by 45°
- **Space** — rotate a nearby mirror by 90°
- Push a rune block by walking into it. Push mirrors along their marked tracks.

## The chamber

Move rune blocks into reflective sightlines to create hard-light copies. A
clear copy can weigh down a pressure plate; an obstructed or occluded copy
cannot. Light every pressure plate to open the exit, then enter the gate to
clear the chamber. The canvas includes a live frame-rate counter and plate
state.
