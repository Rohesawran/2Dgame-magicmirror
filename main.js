(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const context = canvas.getContext('2d');
  const status = document.getElementById('status');
  const STEP = 1 / 60;
  let accumulator = 0;
  let lastTime = 0;
  let frames = 0;
  let fpsElapsed = 0;
  let fps = 0;

  function update() {}

  function render() {
    context.fillStyle = '#171a24';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#a8afc2';
    context.font = '12px Consolas, monospace';
    context.fillText(`FRAME ${frames}  ·  ${fps} FPS`, 20, 28);
  }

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
