(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const mainContext = canvas.getContext('2d');
  let context = mainContext;
  const roomLayer = document.createElement('canvas');
  roomLayer.width = canvas.width;
  roomLayer.height = canvas.height;
  const roomContext = roomLayer.getContext('2d');
  const status = document.getElementById('status');
  const TILE = 64;
  const COLUMNS = 16;
  const ROWS = 10;
  const STEP = 1 / 60;
  const BLOCK_HALF = 20;
  const OCCLUSION_GRACE = 0.075;
  const commonMap = [
    '1111111111111111',
    '1000000020000001',
    '1000000020000001',
    '1000000020000001',
    '1000003333000001',
    '1000002222000001',
    '1000000020000001',
    '1000000020000001',
    '1000000020000001',
    '1111111111111111'
  ];
  const levels = [
    {
      name: 'First Reflection',
      tiles: commonMap,
      spawn: { x: 160, y: 288 },
      blocks: [{ id: 'rune-1', x: 288, y: 288, type: 'block', angle: 0 }],
      mirrors: [{ id: 'mirror-1', x: 480, y: 288, width: 64, angle: Math.PI, type: 'normal', track: true }],
      plates: [{ x: 672, y: 288, polarity: 1 }],
      exit: { x: 864, y: 288 },
      maxClones: 2,
      maxMirrorMoves: 8,
      maxRotations: 8,
      par: 3
    },
    {
      name: 'Angled Light',
      tiles: commonMap,
      spawn: { x: 160, y: 288 },
      blocks: [{ id: 'rune-1', x: 288, y: 288, type: 'block', angle: 0 }],
      mirrors: [{ id: 'mirror-1', x: 480, y: 288, width: 64, angle: Math.PI * 5 / 4, type: 'normal', track: true }],
      plates: [{ x: 480, y: 192, polarity: 1 }],
      exit: { x: 864, y: 288 },
      maxClones: 2,
      maxMirrorMoves: 8,
      maxRotations: 8,
      par: 4
    },
    {
      name: 'Interrupted Sight',
      tiles: commonMap,
      spawn: { x: 160, y: 400 },
      blocks: [
        { id: 'rune-1', x: 288, y: 288, type: 'block', angle: 0 },
        { id: 'screen-block', x: 384, y: 288, type: 'block', angle: 0 }
      ],
      mirrors: [{ id: 'mirror-1', x: 480, y: 288, width: 64, angle: Math.PI, type: 'normal', track: true }],
      plates: [{ x: 672, y: 288, polarity: 1 }],
      exit: { x: 864, y: 288 },
      maxClones: 2,
      maxMirrorMoves: 10,
      maxRotations: 10,
      par: 6
    },
    {
      name: 'Prismatic Pair',
      tiles: commonMap,
      spawn: { x: 160, y: 288 },
      blocks: [{ id: 'rune-1', x: 288, y: 288, type: 'block', angle: 0 }],
      mirrors: [{ id: 'prism-1', x: 480, y: 288, width: 64, angle: Math.PI, type: 'prism', track: true }],
      plates: [{ x: 646, y: 192, polarity: 1 }, { x: 646, y: 384, polarity: 1 }],
      exit: { x: 864, y: 288 },
      maxClones: 2,
      maxMirrorMoves: 10,
      maxRotations: 10,
      par: 5
    },
    {
      name: 'Obsidian Echo',
      tiles: commonMap,
      spawn: { x: 160, y: 288 },
      blocks: [{ id: 'rune-1', x: 288, y: 288, type: 'block', angle: 0 }],
      mirrors: [{ id: 'obsidian-1', x: 480, y: 288, width: 64, angle: Math.PI, type: 'obsidian', track: true }],
      plates: [{ x: 672, y: 288, polarity: -1 }],
      exit: { x: 864, y: 288 },
      maxClones: 2,
      maxMirrorMoves: 10,
      maxRotations: 10,
      par: 4
    },
    {
      name: 'Bridge of Light',
      tiles: [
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
      ],
      spawn: { x: 160, y: 288 },
      blocks: [
        { id: 'bridge-1', x: 416, y: 160, type: 'bridge', angle: 0 },
        { id: 'bridge-2', x: 480, y: 160, type: 'bridge', angle: 0 },
        { id: 'bridge-3', x: 544, y: 160, type: 'bridge', angle: 0 },
        { id: 'bridge-4', x: 608, y: 160, type: 'bridge', angle: 0 }
      ],
      mirrors: [{ id: 'mirror-bridge', x: 544, y: 256, width: 256, angle: -Math.PI / 2, type: 'normal', track: true }],
      plates: [{ x: 736, y: 352, polarity: 1 }],
      exit: { x: 864, y: 288 },
      maxClones: 4,
      maxMirrorMoves: 4,
      maxRotations: 6,
      par: 7
    }
  ];

  let accumulator = 0;
  let lastTime = 0;
  let frames = 0;
  let totalFrames = 0;
  let fpsElapsed = 0;
  let fps = 0;
  let gameTime = 0;
  const keys = new Set();
  const player = { x: 160, y: 288, radius: 16, speed: 190 };
  let level = [];
  const blocks = [];
  const mirrors = [];
  const plates = [];
  const exitGate = { x: 864, y: 288, width: 48, height: 64, openAmount: 0, unlocked: false, complete: false };
  const telemetry = { level: 1, maxClones: 2, mirrorMoves: 0, maxMirrorMoves: 8, rotations: 0, maxRotations: 8 };
  const undoStack = [];
  const particles = [];
  const audio = { context: null, muted: false, lastScrapeAt: -1 };
  const reflectionVisibility = new Map();
  let currentLevelIndex = 0;
  let gameMode = 'title';
  let selectedLevel = 0;
  let maxUnlockedLevel = 1;
  let clones = [];
  let reflections = [];
  let outOfFocus = [];

  function loadLevel(index) {
    const definition = levels[index];
    if (!definition) return;
    currentLevelIndex = index;
    level = definition.tiles.map(row => [...row].map(Number));
    buildRoomCache();
    player.x = definition.spawn.x;
    player.y = definition.spawn.y;
    blocks.splice(0, blocks.length, ...definition.blocks.map(block => ({ ...block })));
    mirrors.splice(0, mirrors.length, ...definition.mirrors.map(mirror => ({ ...mirror })));
    plates.splice(0, plates.length, ...definition.plates.map(plate => ({
      halfWidth: 18,
      halfHeight: 18,
      active: false,
      ...plate
    })));
    Object.assign(exitGate, {
      x: definition.exit.x,
      y: definition.exit.y,
      width: 48,
      height: 64,
      openAmount: 0,
      unlocked: false,
      complete: false,
      completeAt: 0
    });
    Object.assign(telemetry, {
      level: index + 1,
      maxClones: definition.maxClones,
      mirrorMoves: 0,
      maxMirrorMoves: definition.maxMirrorMoves,
      rotations: 0,
      maxRotations: definition.maxRotations
    });
    clones = [];
    reflections = [];
    outOfFocus = [];
    reflectionVisibility.clear();
    particles.length = 0;
    audio.lastScrapeAt = -1;
    undoStack.length = 0;
    gameTime = 0;
    keys.clear();
  }

  function captureUndo() {
    undoStack.push({
      player: { x: player.x, y: player.y },
      blocks: blocks.map(block => ({ ...block })),
      mirrors: mirrors.map(mirror => ({ ...mirror })),
      mirrorMoves: telemetry.mirrorMoves,
      rotations: telemetry.rotations
    });
    if (undoStack.length > 100) undoStack.shift();
  }

  function undo() {
    const snapshot = undoStack.pop();
    if (!snapshot) {
      status.textContent = 'NOTHING TO UNDO';
      return;
    }
    player.x = snapshot.player.x;
    player.y = snapshot.player.y;
    blocks.splice(0, blocks.length, ...snapshot.blocks.map(block => ({ ...block })));
    mirrors.splice(0, mirrors.length, ...snapshot.mirrors.map(mirror => ({ ...mirror })));
    telemetry.mirrorMoves = snapshot.mirrorMoves;
    telemetry.rotations = snapshot.rotations;
    syncMirrorClones();
    updateCloneSolidity();
    updatePlates();
    updateExitGate(STEP);
    status.textContent = `UNDO · ${undoStack.length} STEPS LEFT`;
  }

  function resetLevel() {
    loadLevel(currentLevelIndex);
    status.textContent = 'CHAMBER RESET';
  }

  function readProgress() {
    try {
      const saved = Number(window.localStorage.getItem('mirrorbound.maxUnlockedLevel'));
      if (Number.isFinite(saved)) maxUnlockedLevel = Math.max(1, Math.min(levels.length, Math.floor(saved)));
    } catch (error) {
      status.textContent = 'PROGRESS STORAGE UNAVAILABLE';
    }
  }

  function saveProgress(levelsUnlocked) {
    maxUnlockedLevel = Math.max(maxUnlockedLevel, Math.min(levels.length, levelsUnlocked));
    try {
      window.localStorage.setItem('mirrorbound.maxUnlockedLevel', String(maxUnlockedLevel));
    } catch (error) {
      status.textContent = 'PROGRESS SAVE FAILED';
    }
  }

  function startLevel(index) {
    if (index < 0 || index >= maxUnlockedLevel) return;
    selectedLevel = index;
    loadLevel(index);
    gameMode = 'playing';
    syncMirrorClones();
    updateCloneSolidity();
    updatePlates();
    updateExitGate(0);
  }

  function emitParticles(x, y, count, color, speed, size) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        size: size * (0.6 + Math.random() * 0.8),
        color
      });
    }
  }

  function updateParticles(delta) {
    particles.forEach(particle => {
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 24 * delta;
      particle.life -= delta;
    });
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      if (particles[index].life <= 0) particles.splice(index, 1);
    }
  }

  function drawParticles() {
    context.save();
    particles.forEach(particle => {
      context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      context.fillStyle = particle.color;
      context.fillRect(particle.x, particle.y, particle.size, particle.size);
    });
    context.restore();
  }

  function ensureAudioContext() {
    if (audio.context) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    audio.context = new AudioContextConstructor();
    audio.context.resume();
  }

  function playTone(frequency, duration, waveform, volume, endingFrequency) {
    if (audio.muted || !audio.context) return;
    const now = audio.context.currentTime;
    const oscillator = audio.context.createOscillator();
    const envelope = audio.context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (endingFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endingFrequency, now + duration);
    }
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.025, duration / 3));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(audio.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  }

  function playScrape() {
    if (gameTime - audio.lastScrapeAt < 0.12) return;
    audio.lastScrapeAt = gameTime;
    playTone(145, 0.12, 'triangle', 0.025, 82);
  }

  function toggleMute() {
    ensureAudioContext();
    audio.muted = !audio.muted;
    status.textContent = audio.muted ? 'AUDIO MUTED' : 'AUDIO RESTORED';
    if (!audio.muted) playTone(520, 0.1, 'sine', 0.025, 740);
  }

  loadLevel(0);
  readProgress();
  syncMirrorClones();
  updateCloneSolidity();
  updatePlates();
  updateExitGate(0);

  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (gameMode !== 'playing') {
      if (!event.repeat && key === 'm') toggleMute();
      else if (!event.repeat) handleMenuKey(key);
      return;
    }
    if (!event.repeat && key === 'escape') {
      gameMode = 'paused';
      keys.clear();
      return;
    }
    if (!event.repeat && key === 'm') toggleMute();
    else if (!event.repeat) ensureAudioContext();
    if (!event.repeat && key === 'z') undo();
    else if (!event.repeat && key === 'r') resetLevel();
    else if (!event.repeat && ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      captureUndo();
    }
    keys.add(key);
    if (!event.repeat && key === 'e') handleMirrorRotation(Math.PI / 4);
    if (!event.repeat && key === ' ') handleMirrorRotation(Math.PI / 2);
  });
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  function tileAt(column, row) {
    if (column < 0 || row < 0 || column >= COLUMNS || row >= ROWS) return 1;
    return level[row][column];
  }

  function buildRoomCache() {
    const previousContext = context;
    context = roomContext;
    try {
      context.clearRect(0, 0, roomLayer.width, roomLayer.height);
      context.fillStyle = '#171a24';
      context.fillRect(0, 0, roomLayer.width, roomLayer.height);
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
    } finally {
      context = previousContext;
    }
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

  function drawPlate(plate) {
    context.save();
    context.translate(plate.x, plate.y);
    if (plate.active) {
      context.shadowColor = '#7cebd5';
      context.shadowBlur = 22;
    }
    context.fillStyle = plate.active ? '#38685f' : '#303641';
    context.fillRect(-21, -21, 42, 42);
    context.shadowBlur = 0;
    context.fillStyle = plate.active ? '#8df3dc' : '#737b8c';
    context.fillRect(-17, -17, 34, 34);
    context.fillStyle = plate.active ? '#3d8d80' : '#444b59';
    context.fillRect(-12, -12, 24, 24);
    context.strokeStyle = plate.active ? '#d2fff1' : '#a2aab8';
    context.lineWidth = 2;
    context.strokeRect(-9, -9, 18, 18);
    context.restore();
  }

  function drawExitGate() {
    const gate = exitGate;
    context.save();
    context.translate(gate.x, gate.y);
    context.fillStyle = 'rgba(0, 0, 0, 0.28)';
    context.fillRect(-30, 27, 60, 9);
    context.strokeStyle = gate.unlocked ? '#91e6d5' : '#697387';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(-26, 31);
    context.lineTo(-26, -16);
    context.quadraticCurveTo(-26, -35, 0, -35);
    context.quadraticCurveTo(26, -35, 26, -16);
    context.lineTo(26, 31);
    context.stroke();
    const remaining = 1 - gate.openAmount;
    if (remaining > 0) {
      context.fillStyle = gate.unlocked ? '#397b73' : '#39404e';
      context.fillRect(-20, -31, 40, 60 * remaining);
      context.strokeStyle = gate.unlocked ? '#b7fff0' : '#929aaa';
      context.lineWidth = 2;
      context.beginPath();
      for (let x = -14; x <= 14; x += 7) {
        context.moveTo(x, -31);
        context.lineTo(x, -31 + 60 * remaining);
      }
      context.stroke();
    }
    context.restore();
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

  function collidesWithTerrain(x, y) {
    const left = Math.floor((x - player.radius) / TILE);
    const right = Math.floor((x + player.radius - 0.001) / TILE);
    const top = Math.floor((y - player.radius) / TILE);
    const bottom = Math.floor((y + player.radius - 0.001) / TILE);
    for (let row = top; row <= bottom; row += 1) {
      for (let column = left; column <= right; column += 1) {
        const tile = tileAt(column, row);
        if (tile !== 1 && (tile !== 2 || isTileBridged(column, row))) continue;
        const nearestX = Math.max(column * TILE, Math.min(x, (column + 1) * TILE));
        const nearestY = Math.max(row * TILE, Math.min(y, (row + 1) * TILE));
        const dx = x - nearestX;
        const dy = y - nearestY;
        if (dx * dx + dy * dy < player.radius * player.radius) return true;
      }
    }
    return false;
  }

  function boxesOverlap(ax, ay, ah, bx, by, bh) {
    return Math.abs(ax - bx) < ah + bh && Math.abs(ay - by) < ah + bh;
  }

  function isTileBridged(column, row) {
    const centerX = column * TILE + TILE / 2;
    const centerY = row * TILE + TILE / 2;
    return clones.some(clone =>
      clone.type === 'bridge' &&
      clone.isSolid &&
      Math.abs(clone.x - centerX) <= TILE / 2 - player.radius &&
      Math.abs(clone.y - centerY) <= TILE / 2 - player.radius
    );
  }

  function blockHitsTerrain(x, y, ignorePits) {
    const left = Math.floor((x - BLOCK_HALF) / TILE);
    const right = Math.floor((x + BLOCK_HALF - 0.001) / TILE);
    const top = Math.floor((y - BLOCK_HALF) / TILE);
    const bottom = Math.floor((y + BLOCK_HALF - 0.001) / TILE);
    for (let row = top; row <= bottom; row += 1) {
      for (let column = left; column <= right; column += 1) {
        const tile = tileAt(column, row);
        if (tile === 1 || (tile === 2 && !ignorePits)) return true;
      }
    }
    return false;
  }

  function canMoveBlock(block, x, y) {
    if (blockHitsTerrain(x, y)) return false;
    if (mirrors.some(mirror => boxesOverlap(x, y, BLOCK_HALF, mirror.x, mirror.y, 12))) return false;
    return blocks.every(other => other === block || !boxesOverlap(x, y, BLOCK_HALF, other.x, other.y, BLOCK_HALF));
  }

  function mirrorOverlapsPlayer(mirror, x, y) {
    const normalX = Math.cos(mirror.angle);
    const normalY = Math.sin(mirror.angle);
    const offsetX = x - mirror.x;
    const offsetY = y - mirror.y;
    const normalDistance = Math.abs(offsetX * normalX + offsetY * normalY);
    const tangentDistance = Math.abs(offsetX * -normalY + offsetY * normalX);
    return normalDistance < player.radius + 8 && tangentDistance < mirror.width / 2 + player.radius;
  }

  function handleMirrorRotation(increment) {
    const mirror = mirrors
      .map(candidate => ({ candidate, distance: Math.hypot(candidate.x - player.x, candidate.y - player.y) }))
      .filter(entry => entry.distance <= 82)
      .sort((a, b) => a.distance - b.distance)[0];
    if (!mirror) return;
    if (telemetry.rotations >= telemetry.maxRotations) {
      status.textContent = 'ROTATION LIMIT REACHED';
      return;
    }
    captureUndo();
    mirror.candidate.angle = (mirror.candidate.angle + increment) % (Math.PI * 2);
    telemetry.rotations += 1;
    emitParticles(mirror.candidate.x, mirror.candidate.y, 10, '#c6a5ff', 58, 3);
    playTone(420, 0.18, 'sine', 0.04, 680);
    status.textContent = `MIRROR ROTATED · ${Math.round(increment * 180 / Math.PI)}°`;
  }

  function drawBlock(block) {
    context.save();
    context.translate(block.x, block.y);
    context.rotate(block.angle);
    if (block.type === 'bridge') {
      context.shadowColor = 'rgba(126, 220, 247, 0.3)';
      context.shadowBlur = 12;
      context.fillStyle = '#4b677a';
      context.fillRect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
      context.shadowBlur = 0;
      context.fillStyle = '#7896a8';
      context.fillRect(-BLOCK_HALF + 4, -BLOCK_HALF + 4, BLOCK_HALF * 2 - 8, BLOCK_HALF * 2 - 8);
      context.strokeStyle = '#b7e7f2';
      context.lineWidth = 2;
      context.strokeRect(-BLOCK_HALF + 7, -BLOCK_HALF + 7, BLOCK_HALF * 2 - 14, BLOCK_HALF * 2 - 14);
      context.beginPath();
      context.moveTo(-11, 0);
      context.lineTo(11, 0);
      context.moveTo(0, -11);
      context.lineTo(0, 11);
      context.stroke();
      context.restore();
      return;
    }
    context.shadowColor = 'rgba(255, 190, 96, 0.25)';
    context.shadowBlur = 12;
    context.fillStyle = '#795e40';
    context.fillRect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
    context.shadowBlur = 0;
    context.fillStyle = '#b28a58';
    context.fillRect(-BLOCK_HALF + 4, -BLOCK_HALF + 4, BLOCK_HALF * 2 - 8, BLOCK_HALF * 2 - 8);
    context.strokeStyle = '#dfba7c';
    context.lineWidth = 2;
    context.strokeRect(-BLOCK_HALF + 7, -BLOCK_HALF + 7, BLOCK_HALF * 2 - 14, BLOCK_HALF * 2 - 14);
    context.fillStyle = '#413b35';
    context.font = 'bold 18px Georgia, serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('✦', 0, 1);
    context.restore();
  }

  function drawClone(clone) {
    context.save();
    if (clone.isSolid && clone.polarity < 0) {
      context.globalAlpha = 0.82;
      context.shadowColor = '#bd72ee';
      context.shadowBlur = 20;
      drawBlock(clone);
      context.shadowBlur = 0;
      context.translate(clone.x, clone.y);
      context.rotate(clone.angle);
      context.fillStyle = 'rgba(65, 27, 105, 0.63)';
      context.fillRect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
      context.strokeStyle = '#dfa9ff';
      context.lineWidth = 2;
      context.strokeRect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
      context.fillStyle = '#f1d8ff';
      context.font = 'bold 16px Georgia, serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('−', 0, 1);
    } else if (clone.isSolid) {
      context.globalAlpha = 0.76;
      context.shadowColor = '#52e7ef';
      context.shadowBlur = 18;
      drawBlock(clone);
      context.shadowBlur = 0;
      context.translate(clone.x, clone.y);
      context.rotate(clone.angle);
      context.fillStyle = 'rgba(80, 237, 241, 0.14)';
      context.fillRect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
      context.beginPath();
      context.rect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
      context.clip();
      context.fillStyle = 'rgba(161, 255, 255, 0.55)';
      const offset = (gameTime * 24) % 6;
      for (let y = -BLOCK_HALF + offset; y < BLOCK_HALF; y += 6) {
        context.fillRect(-BLOCK_HALF, y, BLOCK_HALF * 2, 1);
      }
      if (clone.variantAngle) {
        context.strokeStyle = clone.variantIndex === 0 ? '#99ffe0' : '#e8b3ff';
        context.lineWidth = 2;
        context.strokeRect(-BLOCK_HALF + 2, -BLOCK_HALF + 2, BLOCK_HALF * 2 - 4, BLOCK_HALF * 2 - 4);
      }
    } else {
      context.translate(clone.x, clone.y);
      context.rotate(clone.angle);
      context.fillStyle = 'rgba(190, 113, 226, 0.13)';
      context.fillRect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
      context.strokeStyle = '#d27bea';
      context.lineWidth = 2;
      context.setLineDash([5, 4]);
      context.strokeRect(-BLOCK_HALF, -BLOCK_HALF, BLOCK_HALF * 2, BLOCK_HALF * 2);
      context.setLineDash([]);
    }
    context.restore();
  }

  function drawCloneTethers() {
    context.save();
    context.strokeStyle = 'rgba(103, 226, 236, 0.55)';
    context.lineWidth = 1.5;
    context.setLineDash([5, 7]);
    context.lineDashOffset = -gameTime * 12;
    clones.forEach(clone => {
      context.globalAlpha = clone.isSolid ? 0.8 : 0.22;
      context.beginPath();
      context.moveTo(clone.parent.x, clone.parent.y);
      context.lineTo(clone.x, clone.y);
      context.stroke();
    });
    context.setLineDash([]);
    context.restore();
  }

  function drawMirror(mirror) {
    const normalX = Math.cos(mirror.angle);
    const normalY = Math.sin(mirror.angle);
    context.save();
    context.translate(mirror.x, mirror.y);
    context.rotate(mirror.angle);
    context.shadowColor = 'rgba(107, 226, 225, 0.35)';
    context.shadowBlur = 14;
    const obsidian = mirror.type === 'obsidian';
    context.fillStyle = obsidian ? '#21172f' : '#493f49';
    context.fillRect(-8, -mirror.width / 2 - 4, 16, mirror.width + 8);
    context.shadowBlur = 0;
    context.fillStyle = obsidian ? '#4a315e' : '#a9bdc6';
    const prism = mirror.type === 'prism';
    if (prism) context.fillStyle = '#467c78';
    context.fillRect(-5, -mirror.width / 2, 10, mirror.width);
    const glass = context.createLinearGradient(-5, 0, 5, 0);
    glass.addColorStop(0, obsidian ? '#b798db' : prism ? '#b4ffe4' : '#d7f0ed');
    glass.addColorStop(0.35, obsidian ? '#3d2854' : prism ? '#397b81' : '#6d9ca6');
    glass.addColorStop(0.7, obsidian ? '#8b65b0' : prism ? '#e5c4ff' : '#c5d6e0');
    glass.addColorStop(1, obsidian ? '#261c36' : prism ? '#437c6e' : '#5e7d8b');
    context.fillStyle = glass;
    context.fillRect(-3, -mirror.width / 2 + 3, 5, mirror.width - 6);
    context.fillStyle = 'rgba(255,255,255,0.65)';
    context.fillRect(-3, -mirror.width / 2 + 8, 1, mirror.width - 16);
    context.restore();

    context.strokeStyle = obsidian
      ? 'rgba(201, 140, 255, 0.82)'
      : prism ? 'rgba(179, 255, 223, 0.9)' : 'rgba(139, 231, 227, 0.76)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(mirror.x, mirror.y);
    context.lineTo(mirror.x + normalX * 28, mirror.y + normalY * 28);
    context.stroke();
    context.fillStyle = obsidian ? '#d3a8ff' : '#9cf4eb';
    context.beginPath();
    context.arc(mirror.x + normalX * 28, mirror.y + normalY * 28, 3, 0, Math.PI * 2);
    context.fill();
  }

  function mirrorFrustum(mirror) {
    const normalX = Math.cos(mirror.angle);
    const normalY = Math.sin(mirror.angle);
    const tangentX = -normalY;
    const tangentY = normalX;
    const depth = 390;
    const nearHalf = mirror.width / 2;
    const farHalf = nearHalf + depth * 0.26;
    return [
      [mirror.x + tangentX * nearHalf, mirror.y + tangentY * nearHalf],
      [mirror.x - tangentX * nearHalf, mirror.y - tangentY * nearHalf],
      [mirror.x + normalX * depth - tangentX * farHalf, mirror.y + normalY * depth - tangentY * farHalf],
      [mirror.x + normalX * depth + tangentX * farHalf, mirror.y + normalY * depth + tangentY * farHalf]
    ];
  }

  function reflectionFor(mirror, object) {
    const normalX = Math.cos(mirror.angle);
    const normalY = Math.sin(mirror.angle);
    const offsetX = object.x - mirror.x;
    const offsetY = object.y - mirror.y;
    const distance = offsetX * normalX + offsetY * normalY;
    const lateral = offsetX * -normalY + offsetY * normalX;
    const objectRadius = object.type === 'player' ? player.radius : BLOCK_HALF;
    if (distance <= 0 || distance > 390 || Math.abs(lateral) > mirror.width / 2 + distance * 0.26 + objectRadius) {
      return null;
    }
    const reflectedX = mirror.type === 'obsidian'
      ? mirror.x - offsetX
      : object.x - 2 * distance * normalX;
    const reflectedY = mirror.type === 'obsidian'
      ? mirror.y - offsetY
      : object.y - 2 * distance * normalY;
    return {
      x: reflectedX,
      y: reflectedY,
      distance,
      lateral
    };
  }

  function segmentIntersectsBox(x1, y1, x2, y2, centerX, centerY, halfSize) {
    let minimum = 0;
    let maximum = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const axes = [
      [x1, dx, centerX - halfSize, centerX + halfSize],
      [y1, dy, centerY - halfSize, centerY + halfSize]
    ];
    for (const [origin, direction, low, high] of axes) {
      if (Math.abs(direction) < 1e-8) {
        if (origin < low || origin > high) return false;
        continue;
      }
      let enter = (low - origin) / direction;
      let exit = (high - origin) / direction;
      if (enter > exit) [enter, exit] = [exit, enter];
      minimum = Math.max(minimum, enter);
      maximum = Math.min(maximum, exit);
      if (minimum > maximum) return false;
    }
    return maximum > 0.015 && minimum < 0.985;
  }

  function reflectionIsOccluded(mirror, object, distance, lateral) {
    const endX = object.x - distance * Math.cos(mirror.angle);
    const endY = object.y - distance * Math.sin(mirror.angle);
    if (segmentIntersectsBox(object.x, object.y, endX, endY, player.x, player.y, player.radius)) {
      return true;
    }
    return blocks.some(other =>
      other !== object &&
      segmentIntersectsBox(object.x, object.y, endX, endY, other.x, other.y, BLOCK_HALF)
    );
  }

  function reflectionIsOccludedStably(mirror, object, distance, lateral) {
    const key = `${mirror.id}:${object.id}`;
    const state = reflectionVisibility.get(key) || { blockedSince: null, occluded: false };
    if (reflectionIsOccluded(mirror, object, distance, lateral)) {
      if (state.blockedSince === null) state.blockedSince = gameTime;
      if (gameTime - state.blockedSince >= OCCLUSION_GRACE) state.occluded = true;
    } else {
      state.blockedSince = null;
      state.occluded = false;
    }
    reflectionVisibility.set(key, state);
    return state.occluded;
  }

  function getReflections() {
    const groups = [];
    mirrors.forEach(mirror => {
      blocks.forEach(object => {
        const point = reflectionFor(mirror, object);
        if (point && !reflectionIsOccludedStably(mirror, object, point.distance, point.lateral)) {
          const variants = mirror.type === 'prism' ? [-Math.PI / 6, Math.PI / 6] : [0];
          const group = variants.map((variantAngle, variantIndex) => {
            const offsetX = point.x - mirror.x;
            const offsetY = point.y - mirror.y;
            return {
              mirror,
              object,
              ...point,
              variantAngle,
              variantIndex,
              x: mirror.x + offsetX * Math.cos(variantAngle) - offsetY * Math.sin(variantAngle),
              y: mirror.y + offsetX * Math.sin(variantAngle) + offsetY * Math.cos(variantAngle)
            };
          });
          groups.push(group);
        }
      });
    });
    groups.sort((a, b) => a[0].distance - b[0].distance);
    const selected = [];
    outOfFocus = [];
    let usedSlots = 0;
    groups.forEach(group => {
      if (usedSlots + group.length <= telemetry.maxClones) {
        selected.push(...group);
        usedSlots += group.length;
      } else {
        outOfFocus.push(...group);
      }
    });
    return selected;
  }

  function syncMirrorClones() {
    const previousClones = clones;
    reflections = getReflections();
    const nextClones = reflections.map(reflection => {
      const { mirror, object, x, y } = reflection;
      const normalX = Math.cos(mirror.angle);
      const normalY = Math.sin(mirror.angle);
      const directionX = Math.cos(object.angle);
      const directionY = Math.sin(object.angle);
      const dot = directionX * normalX + directionY * normalY;
      return {
        id: `${mirror.id}:${object.id}:${reflection.variantIndex}`,
        parent: object,
        mirror,
        x,
        y,
        type: object.type,
        polarity: mirror.type === 'obsidian' ? -1 : 1,
        angle: Math.atan2(directionY - 2 * dot * normalY, directionX - 2 * dot * normalX) + reflection.variantAngle,
        variantIndex: reflection.variantIndex
      };
    });
    const nextIds = new Set(nextClones.map(clone => clone.id));
    nextClones.forEach(clone => {
      if (!previousClones.some(previous => previous.id === clone.id)) {
        emitParticles(clone.x, clone.y, 14, clone.polarity < 0 ? '#cb91ff' : '#82f7ed', 76, 3);
        playTone(clone.polarity < 0 ? 390 : 660, 0.18, 'sine', 0.025, clone.polarity < 0 ? 260 : 990);
      }
    });
    previousClones.forEach(clone => {
      if (!nextIds.has(clone.id)) {
        emitParticles(clone.x, clone.y, 12, '#d78fff', 64, 3);
        playTone(185, 0.24, 'triangle', 0.035, 92);
      }
    });
    clones = nextClones;
  }

  function updateCloneSolidity() {
    const valid = clones.map(clone =>
      !blockHitsTerrain(clone.x, clone.y, clone.type === 'bridge') &&
      !blocks.some(block => boxesOverlap(clone.x, clone.y, BLOCK_HALF, block.x, block.y, BLOCK_HALF))
    );
    const overlaps = clones.map(() => false);
    for (let first = 0; first < clones.length; first += 1) {
      if (!valid[first]) continue;
      for (let second = first + 1; second < clones.length; second += 1) {
        if (
          valid[second] &&
          boxesOverlap(clones[first].x, clones[first].y, BLOCK_HALF, clones[second].x, clones[second].y, BLOCK_HALF)
        ) {
          overlaps[first] = true;
          overlaps[second] = true;
        }
      }
    }
    clones.forEach((clone, index) => {
      clone.isSolid = valid[index] && !overlaps[index];
    });
  }

  function drawReflectionDebug(reflections) {
    context.save();
    context.font = '10px Consolas, monospace';
    context.textAlign = 'left';
    context.textBaseline = 'middle';
    reflections.forEach(reflection => {
      const { x, y } = reflection;
      context.strokeStyle = '#e49dff';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x - 7, y);
      context.lineTo(x + 7, y);
      context.moveTo(x, y - 7);
      context.lineTo(x, y + 7);
      context.stroke();
      context.fillStyle = '#f0d7ff';
      context.fillText(`${Math.round(x)}, ${Math.round(y)}`, x + 10, y - 10);
    });
    context.restore();
  }

  function drawOutOfFocus() {
    context.save();
    context.font = 'bold 9px Consolas, monospace';
    context.textAlign = 'center';
    outOfFocus.forEach(reflection => {
      context.fillStyle = 'rgba(20, 17, 29, 0.84)';
      context.fillRect(reflection.object.x - 42, reflection.object.y + 25, 84, 15);
      context.fillStyle = '#d38ce5';
      context.fillText('OUT OF FOCUS', reflection.object.x, reflection.object.y + 36);
    });
    context.restore();
  }

  function drawSightlines() {
    mirrors.forEach(mirror => {
      const points = mirrorFrustum(mirror);
      context.save();
      context.globalAlpha = 0.12;
      context.fillStyle = '#65d8dc';
      context.beginPath();
      context.moveTo(points[0][0], points[0][1]);
      points.slice(1).forEach(point => context.lineTo(point[0], point[1]));
      context.closePath();
      context.fill();
      context.restore();
    });
  }

  function drawTelemetryBar() {
    const x = 204;
    const y = 8;
    const width = 616;
    context.save();
    context.fillStyle = 'rgba(17, 22, 32, 0.84)';
    context.strokeStyle = 'rgba(166, 190, 213, 0.2)';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(x, y, width, 48, 7);
    context.fill();
    context.stroke();
    const platesLit = plates.filter(plate => plate.active).length;
    const entries = [
      [`LEVEL ${telemetry.level}`, x + 17],
      [`CLONES ${clones.length}/${telemetry.maxClones}`, x + 137],
      [`M ${telemetry.mirrorMoves}/${telemetry.maxMirrorMoves} · R ${telemetry.rotations}/${telemetry.maxRotations}`, x + 299],
      [`PLATES ${platesLit}/${plates.length}`, x + 473]
    ];
    context.font = '10px Consolas, monospace';
    entries.forEach(([label, labelX], index) => {
      context.fillStyle = index === 3 && platesLit === plates.length ? '#92f0da' : '#c6cedb';
      context.fillText(label, labelX, y + 28);
      if (index < entries.length - 1) {
        context.fillStyle = 'rgba(180, 193, 212, 0.2)';
        context.fillRect(labelX + (index === 0 ? 99 : index === 1 ? 143 : 154), y + 12, 1, 24);
      }
    });
    context.restore();
  }

  function drawMenuButton(rect, label, highlighted) {
    context.fillStyle = highlighted ? 'rgba(107, 219, 209, 0.26)' : 'rgba(35, 43, 58, 0.9)';
    context.strokeStyle = highlighted ? '#9aefe2' : 'rgba(165, 184, 207, 0.35)';
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(rect.x, rect.y, rect.width, rect.height, 8);
    context.fill();
    context.stroke();
    context.fillStyle = '#e9f4f3';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '600 13px Manrope, sans-serif';
    context.fillText(label, rect.x + rect.width / 2, rect.y + rect.height / 2);
  }

  function drawOverlay() {
    if (gameMode === 'playing') return;
    context.save();
    context.fillStyle = 'rgba(7, 10, 17, 0.72)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'rgba(20, 25, 37, 0.96)';
    context.strokeStyle = 'rgba(158, 187, 210, 0.35)';
    context.lineWidth = 1;
    context.beginPath();
    if (gameMode === 'select') context.roundRect(100, 82, 824, 470, 16);
    else context.roundRect(252, 128, 520, 390, 16);
    context.fill();
    context.stroke();

    context.textAlign = 'center';
    context.textBaseline = 'middle';
    if (gameMode === 'title') {
      context.fillStyle = '#f1f3f8';
      context.font = '700 38px Manrope, sans-serif';
      context.fillText('MIRRORBOUND', 512, 213);
      context.fillStyle = '#9ca9bb';
      context.font = '13px Consolas, monospace';
      context.fillText('SIX CHAMBERS · ONE REFLECTIVE PATH', 512, 255);
      drawMenuButton({ x: 382, y: 337, width: 260, height: 54 }, 'BEGIN CHAMBER', true);
      drawMenuButton({ x: 382, y: 407, width: 260, height: 46 }, 'LEVEL SELECT', false);
      context.fillStyle = '#8893a6';
      context.font = '11px Consolas, monospace';
      context.fillText('ENTER TO BEGIN  ·  ESC TO PAUSE', 512, 482);
    } else if (gameMode === 'select') {
      context.fillStyle = '#f1f3f8';
      context.font = '700 28px Manrope, sans-serif';
      context.fillText('CHOOSE A CHAMBER', 512, 132);
      levels.forEach((entry, index) => {
        const column = index % 3;
        const row = Math.floor(index / 3);
        const rect = { x: 204 + column * 206, y: 190 + row * 112, width: 190, height: 82 };
        const unlocked = index < maxUnlockedLevel;
        drawMenuButton(rect, unlocked ? `${index + 1}. ${entry.name}` : `${index + 1}. LOCKED`, index === selectedLevel);
        context.fillStyle = unlocked ? '#aab4c3' : '#6e7482';
        context.font = '10px Consolas, monospace';
        context.fillText(unlocked ? `PAR ${entry.par} MOVES` : 'CLEAR PREVIOUS', rect.x + rect.width / 2, rect.y + 61);
      });
      context.fillStyle = '#8994a8';
      context.font = '11px Consolas, monospace';
      context.fillText('ARROWS TO SELECT  ·  ENTER TO OPEN  ·  ESC TO RETURN', 512, 510);
    } else if (gameMode === 'paused') {
      context.fillStyle = '#f1f3f8';
      context.font = '700 32px Manrope, sans-serif';
      context.fillText('CHAMBER PAUSED', 512, 225);
      context.fillStyle = '#aab4c3';
      context.font = '13px Consolas, monospace';
      context.fillText(`LEVEL ${telemetry.level} · ${levels[currentLevelIndex].name}`, 512, 271);
      drawMenuButton({ x: 382, y: 318, width: 260, height: 50 }, 'RESUME', true);
      drawMenuButton({ x: 382, y: 382, width: 260, height: 46 }, 'RESTART CHAMBER', false);
      drawMenuButton({ x: 382, y: 442, width: 260, height: 42 }, 'TITLE MENU', false);
    } else if (gameMode === 'victory') {
      context.fillStyle = '#a1f2de';
      context.font = '700 14px Consolas, monospace';
      context.fillText(currentLevelIndex === levels.length - 1 ? 'ALL CHAMBERS CLEARED' : 'CHAMBER CLEARED', 512, 208);
      context.fillStyle = '#f1f3f8';
      context.font = '700 31px Manrope, sans-serif';
      context.fillText(levels[currentLevelIndex].name, 512, 254);
      context.fillStyle = '#aab4c3';
      context.font = '13px Consolas, monospace';
      context.fillText(`MIRROR MOVES ${telemetry.mirrorMoves}  ·  ROTATIONS ${telemetry.rotations}`, 512, 299);
      const lastLevel = currentLevelIndex === levels.length - 1;
      drawMenuButton(
        { x: 382, y: 347, width: 260, height: 52 },
        lastLevel ? 'RETURN TO TITLE' : 'NEXT CHAMBER',
        true
      );
      drawMenuButton({ x: 382, y: 413, width: 260, height: 44 }, 'LEVEL SELECT', false);
    }
    context.restore();
  }

  function handleCanvasClick(x, y) {
    if (gameMode === 'title') {
      if (y >= 337 && y <= 391) startLevel(0);
      else if (y >= 407 && y <= 453) {
        gameMode = 'select';
        selectedLevel = Math.min(selectedLevel, maxUnlockedLevel - 1);
      }
    } else if (gameMode === 'select') {
      for (let index = 0; index < levels.length; index += 1) {
        const rect = { x: 204 + (index % 3) * 206, y: 190 + Math.floor(index / 3) * 112, width: 190, height: 82 };
        if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) {
          if (index < maxUnlockedLevel) startLevel(index);
          return;
        }
      }
      if (y >= 486) gameMode = 'title';
    } else if (gameMode === 'paused') {
      if (y >= 318 && y <= 368) gameMode = 'playing';
      else if (y >= 382 && y <= 428) resetLevel();
      else if (y >= 442 && y <= 484) gameMode = 'title';
    } else if (gameMode === 'victory') {
      if (y >= 347 && y <= 399) {
        if (currentLevelIndex < levels.length - 1) startLevel(currentLevelIndex + 1);
        else gameMode = 'title';
      } else if (y >= 413 && y <= 457) gameMode = 'select';
    }
  }

  function handleMenuKey(key) {
    if (key === 'escape') {
      if (gameMode === 'paused') gameMode = 'playing';
      else if (gameMode === 'select' || gameMode === 'victory') gameMode = 'title';
      return;
    }
    if (gameMode === 'title') {
      if (key === 'enter' || key === ' ') startLevel(0);
      else if (key === 's') {
        gameMode = 'select';
        selectedLevel = Math.min(selectedLevel, maxUnlockedLevel - 1);
      }
    } else if (gameMode === 'select') {
      if (key === 'arrowright') selectedLevel = Math.min(maxUnlockedLevel - 1, selectedLevel + 1);
      else if (key === 'arrowleft') selectedLevel = Math.max(0, selectedLevel - 1);
      else if (key === 'arrowdown') selectedLevel = Math.min(maxUnlockedLevel - 1, selectedLevel + 3);
      else if (key === 'arrowup') selectedLevel = Math.max(0, selectedLevel - 3);
      else if (key === 'enter') startLevel(selectedLevel);
    } else if (gameMode === 'paused') {
      if (key === 'enter') gameMode = 'playing';
      else if (key === 'r') resetLevel();
      else if (key === 't') gameMode = 'title';
    } else if (gameMode === 'victory') {
      if (key === 'enter') {
        if (currentLevelIndex < levels.length - 1) startLevel(currentLevelIndex + 1);
        else gameMode = 'title';
      }
      else if (key === 's') gameMode = 'select';
    }
  }

  canvas.addEventListener('click', event => {
    const bounds = canvas.getBoundingClientRect();
    handleCanvasClick(
      (event.clientX - bounds.left) * canvas.width / bounds.width,
      (event.clientY - bounds.top) * canvas.height / bounds.height
    );
  });

  function updatePlates() {
    plates.forEach(plate => {
      const plateHalf = Math.min(plate.halfWidth, plate.halfHeight);
      const playerWeight = boxesOverlap(player.x, player.y, player.radius, plate.x, plate.y, plateHalf);
      const blockWeight = blocks.some(block =>
        (block.polarity || 1) === (plate.polarity || 1) &&
        boxesOverlap(block.x, block.y, BLOCK_HALF, plate.x, plate.y, plateHalf)
      );
      const cloneWeight = clones.some(clone =>
        clone.isSolid && clone.polarity === (plate.polarity || 1) &&
        boxesOverlap(clone.x, clone.y, BLOCK_HALF, plate.x, plate.y, plateHalf)
      );
      plate.active = playerWeight || blockWeight || cloneWeight;
    });
  }

  function drawPlayer() {
    context.save();
    context.translate(player.x, player.y);
    context.fillStyle = 'rgba(107, 226, 225, 0.18)';
    context.beginPath();
    context.ellipse(0, 7, 20, 10, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#6e4d45';
    context.beginPath();
    context.ellipse(0, 7, 13, 16, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e6c6a4';
    context.beginPath();
    context.arc(0, -7, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#303342';
    context.beginPath();
    context.arc(0, -11, 10, Math.PI, Math.PI * 2);
    context.fill();
    context.fillStyle = '#7ce0dc';
    context.fillRect(4, -7, 3, 2);
    context.restore();
  }

  function updateExitGate(delta) {
    const wasUnlocked = exitGate.unlocked;
    exitGate.unlocked = plates.length > 0 && plates.every(plate => plate.active);
    if (!wasUnlocked && exitGate.unlocked) {
      emitParticles(exitGate.x, exitGate.y, 24, '#8ef0d5', 92, 4);
      playTone(392, 0.55, 'sine', 0.045);
      playTone(494, 0.6, 'sine', 0.035);
      playTone(659, 0.7, 'sine', 0.03);
    }
    const target = exitGate.unlocked ? 1 : 0;
    exitGate.openAmount += Math.sign(target - exitGate.openAmount) * Math.min(Math.abs(target - exitGate.openAmount), delta * 1.8);
    if (exitGate.openAmount >= 0.98 && boxesOverlap(
      player.x,
      player.y,
      player.radius,
      exitGate.x,
      exitGate.y,
      Math.min(exitGate.width, exitGate.height) / 2
    )) {
      if (!exitGate.complete) {
        exitGate.complete = true;
        exitGate.completeAt = gameTime;
        status.textContent = currentLevelIndex === levels.length - 1 ? 'ALL CHAMBERS CLEARED' : 'CHAMBER CLEARED';
        gameMode = 'victory';
        saveProgress(currentLevelIndex + 2);
        keys.clear();
      }
    }
  }

  function render() {
    context.drawImage(roomLayer, 0, 0);
    plates.forEach(drawPlate);
    drawSightlines();
    drawReflectionDebug(reflections);
    drawOutOfFocus();
    context.fillStyle = 'rgba(9, 12, 19, 0.78)';
    context.fillRect(14, 14, 176, 26);
    context.fillStyle = '#b7c1d5';
    context.font = '12px Consolas, monospace';
    context.fillText(`FRAME ${totalFrames}  ·  ${fps} FPS`, 23, 31);
    context.fillStyle = plates.some(plate => plate.active) ? 'rgba(24, 62, 56, 0.88)' : 'rgba(9, 12, 19, 0.78)';
    context.fillRect(canvas.width - 188, 14, 174, 26);
    context.fillStyle = plates.some(plate => plate.active) ? '#9bf3df' : '#aab2c3';
    context.fillText(
      `PLATE ${plates.filter(plate => plate.active).length}/${plates.length}${audio.muted ? ' · MUTE' : ''}`,
      canvas.width - 177,
      31
    );
    drawTelemetryBar();
    drawCloneTethers();
    drawExitGate();
    mirrors.forEach(drawMirror);
    clones.forEach(drawClone);
    blocks.forEach(drawBlock);
    drawPlayer();
    drawParticles();
    drawOverlay();
  }

  function movePlayerAxis(amount, axis) {
    const nextX = player.x + (axis === 'x' ? amount : 0);
    const nextY = player.y + (axis === 'y' ? amount : 0);
    if (collidesWithTerrain(nextX, nextY)) return;
    if (exitGate.openAmount < 0.98 && boxesOverlap(
      nextX,
      nextY,
      player.radius,
      exitGate.x,
      exitGate.y,
      Math.min(exitGate.width, exitGate.height) / 2
    )) return;
    const touchedMirrors = mirrors.filter(mirror => mirrorOverlapsPlayer(mirror, nextX, nextY));
    if (touchedMirrors.some(mirror => {
      if (!mirror.track) return true;
      if (telemetry.mirrorMoves >= telemetry.maxMirrorMoves) return true;
      const mirrorX = mirror.x + (axis === 'x' ? amount : 0);
      const mirrorY = mirror.y + (axis === 'y' ? amount : 0);
      const trackColumn = Math.floor(mirrorX / TILE);
      const trackRow = Math.floor(mirrorY / TILE);
      if (tileAt(trackColumn, trackRow) !== 3) return true;
      if (blocks.some(block => boxesOverlap(mirrorX, mirrorY, 12, block.x, block.y, BLOCK_HALF))) return true;
      return mirrors.some(other => other !== mirror && boxesOverlap(mirrorX, mirrorY, 12, other.x, other.y, 12));
    })) return;
    const touched = blocks.filter(block => boxesOverlap(nextX, nextY, player.radius, block.x, block.y, BLOCK_HALF));
    if (touched.some(block => !canMoveBlock(
      block,
      block.x + (axis === 'x' ? amount : 0),
      block.y + (axis === 'y' ? amount : 0)
    ))) return;
    touchedMirrors.forEach(mirror => {
      const previousColumn = Math.floor(mirror.x / TILE);
      const previousRow = Math.floor(mirror.y / TILE);
      if (axis === 'x') mirror.x += amount;
      else mirror.y += amount;
      if (Math.floor(mirror.x / TILE) !== previousColumn || Math.floor(mirror.y / TILE) !== previousRow) {
        telemetry.mirrorMoves += 1;
        emitParticles(mirror.x, mirror.y, 8, '#b8c5cb', 42, 2);
        playScrape();
      }
    });
    touched.forEach(block => {
      if (axis === 'x') block.x += amount;
      else block.y += amount;
      playScrape();
    });
    if (!blocks.some(block => boxesOverlap(nextX, nextY, player.radius, block.x, block.y, BLOCK_HALF))) {
      player.x = nextX;
      player.y = nextY;
    }
  }

  function update(delta) {
    updateParticles(delta);
    if (gameMode !== 'playing') return;
    gameTime += delta;
    let dx = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    let dy = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
    const magnitude = Math.hypot(dx, dy);
    if (magnitude > 0) {
      dx = (dx / magnitude) * player.speed * delta;
      dy = (dy / magnitude) * player.speed * delta;
      movePlayerAxis(dx, 'x');
      movePlayerAxis(dy, 'y');
    }
    syncMirrorClones();
    updateCloneSolidity();
    updatePlates();
    updateExitGate(delta);
  }

  function frame(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const delta = Math.min((timestamp - lastTime) / 1000, 0.25);
    lastTime = timestamp;
    accumulator += delta;
    fpsElapsed += delta;
    let updated = false;
    while (accumulator >= STEP) {
      update(STEP);
      accumulator -= STEP;
      updated = true;
    }

    if (!updated) {
      requestAnimationFrame(frame);
      return;
    }

    frames += 1;
    totalFrames += 1;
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
