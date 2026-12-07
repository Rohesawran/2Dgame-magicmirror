(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const context = canvas.getContext('2d');
  const status = document.getElementById('status');
  const TILE = 64;
  const COLUMNS = 16;
  const ROWS = 10;
  const STEP = 1 / 60;
  const level = [
    '1111111111111111',
    '1000000000000001',
    '1000000000000001',
    '1000000000000001',
    '1000003333000001',
    '1000002222000001',
    '1000000000000001',
    '1000000000000001',
    '1000000000000001',
    '1111111111111111'
  ].map(row => [...row].map(Number));

  let accumulator = 0;
  let lastTime = 0;
  let frames = 0;
  let fpsElapsed = 0;
  let fps = 0;

  function tileAt(column, row) {
    if (column < 0 || row < 0 || column >= COLUMNS || row >= ROWS) return 1;
    return level[row][column];
  }

  function drawFloor(x, y, column, row) {
    const shade = (column * 13 + row * 7) % 4;
    context.fillStyle = ['#282d38', '#292e39', '#2a2f3a', '#2b303b'][shade];
    context.fillRect(x, y, TILE, TILE);
    context.strokeStyle = 'rgba(177, 188, 208, 0.075)';
    context.lineWidth = 1;
    context.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
    context.fillStyle = 'rgba(255,255,255,0.025)';
    context.fillRect(x + 4, y + 4, TILE - 8, 1);
    context.fillStyle = 'rgba(0,0,0,0.12)';
    context.fillRect(x + 4, y + TILE - 5, TILE - 8, 1);
  }

  function drawWall(x, y) {
    context.fillStyle = '#242936';
    context.fillRect(x, y, TILE, TILE);
    context.fillStyle = '#333a49';
    context.fillRect(x + 3, y + 3, TILE - 6, TILE - 8);
    context.fillStyle = 'rgba(221,232,248,0.13)';
    context.fillRect(x + 5, y + 5, TILE - 10, 2);
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.fillRect(x + 5, y + TILE - 7, TILE - 10, 2);
    context.strokeStyle = 'rgba(8,10,16,0.28)';
    context.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  }

  function drawPit(x, y) {
    context.fillStyle = '#171a24';
    context.fillRect(x, y, TILE, TILE);
    context.fillStyle = '#0e1119';
    context.fillRect(x + 5, y + 5, TILE - 10, TILE - 10);
    context.strokeStyle = '#444b5a';
    context.lineWidth = 2;
    context.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
    context.strokeStyle = 'rgba(132, 150, 178, 0.12)';
    context.lineWidth = 1;
    context.strokeRect(x + 8, y + 8, TILE - 16, TILE - 16);
  }

  function drawTrack(x, y) {
    drawFloor(x, y, Math.floor(x / TILE), Math.floor(y / TILE));
    context.fillStyle = '#202631';
    context.fillRect(x + 8, y + 24, TILE - 16, 16);
    context.fillStyle = '#131720';
    context.fillRect(x + 8, y + 28, TILE - 16, 8);
    context.fillStyle = 'rgba(120, 205, 209, 0.4)';
    context.fillRect(x + 12, y + 30, TILE - 24, 2);
    context.fillRect(x + 12, y + 34, TILE - 24, 1);
  }

  function render() {
    context.fillStyle = '#171a24';
    context.fillRect(0, 0, canvas.width, canvas.height);
    for (let row = 0; row < ROWS; row += 1) {
      for (let column = 0; column < COLUMNS; column += 1) {
        const x = column * TILE;
        const y = row * TILE;
        const tile = tileAt(column, row);
        if (tile === 1) drawWall(x, y);
        else if (tile === 2) drawPit(x, y);
        else if (tile === 3) drawTrack(x, y);
        else drawFloor(x, y, column, row);
      }
    }

    context.fillStyle = 'rgba(9, 12, 19, 0.78)';
    context.fillRect(14, 14, 176, 26);
    context.fillStyle = '#b7c1d5';
    context.font = '12px Consolas, monospace';
    context.fillText(`FRAME ${frames}  ·  ${fps} FPS`, 23, 31);
  }

  function update() {}

  function frame(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const delta = Math.min((timestamp - lastTime) / 1000, 0.25);
    lastTime = timestamp;
    accumulator += delta;
    while (accumulator >= STEP) {
      update(STEP);
      accumulator -= STEP;
    }

    frames += 1;
    fpsElapsed += delta;
    if (fpsElapsed >= 0.5) {
      fps = Math.round(frames / fpsElapsed);
      frames = 0;
      fpsElapsed = 0;
      status.textContent = `ACTIVE · ${fps} FPS`;
    }
    render();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
