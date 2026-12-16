// Lost Island: the island map, its objects and all drawing code (canvas 2D, cartoon style).
window.LI_WORLD = (function () {
  const T = 32, W = 96, H = 76;
  const K = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, JUNGLE: 4, CLIFF: 5, RIVER: 6, ROCK: 7, MOUNTAIN: 8, CAVE: 9, CAVEWALL: 10, CAVEWATER: 11, RUINS: 12, TFLOOR: 13, TWALL: 14, BRIDGE: 15 };
  const SOLID = new Set([K.DEEP, K.SHALLOW, K.CLIFF, K.RIVER, K.MOUNTAIN, K.CAVEWALL, K.CAVEWATER, K.TWALL]);
  const WATER = new Set([K.DEEP, K.SHALLOW, K.RIVER, K.CAVEWATER]);
  const WALLS = new Set([K.CLIFF, K.MOUNTAIN, K.CAVEWALL, K.TWALL]);

  // ---------- deterministic randomness ----------
  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise(x, y, s) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- map ----------
  function mask(x, y) {
    const dx = Math.abs(x + 0.5 - 48) / 46, dy = Math.abs(y + 0.5 - 38) / 36;
    return Math.pow(dx ** 4 + dy ** 4, 0.25) + (noise(x / 6, y / 6, 7) - 0.5) * 0.1 + (noise(x / 2.5, y / 2.5, 9) - 0.5) * 0.03;
  }

  function genTile(x, y) {
    const m = mask(x, y);
    // the cave (a closed room with walls, entrance in the south, tunnel in the east)
    if (x >= 8 && x <= 44 && y >= 4 && y <= 17) {
      const inner = x > 8 && x < 44 && y > 4 && y < 17;
      if (!inner) {
        if (y === 17 && x >= 25 && x <= 27) return K.CAVE;
        if (x === 44 && (y === 9 || y === 10)) return K.CAVE;
        return K.CAVEWALL;
      }
      if (((x - 12.5) / 3.2) ** 2 + ((y - 7.5) / 2.2) ** 2 < 1) return K.CAVEWATER;
      if (y === 8 && x >= 38) return K.CAVEWALL; // secret room wall
      if (x === 38 && y < 8) return K.CAVE;      // cracked wall (blocked by a gate object)
      return K.CAVE;
    }
    if (x >= 45 && x <= 48 && y <= 22) {
      if (y === 9 || y === 10) return K.CAVE; // tunnel to the temple
      return m > 1.04 ? K.DEEP : K.CLIFF;
    }
    // temple building
    if (x >= 58 && x <= 84 && y >= 5 && y <= 16) {
      const ring = x === 58 || x === 84 || y === 5 || y === 16;
      if (ring) return (y === 16 && x >= 70 && x <= 72) ? K.TFLOOR : K.TWALL;
      if (y === 10) return (x >= 70 && x <= 72) ? K.TFLOOR : K.TWALL;
      return K.TFLOOR;
    }
    if (y <= 17 && x < 45) return m > 1.04 ? K.DEEP : m > 1.0 ? K.SHALLOW : K.MOUNTAIN;
    if (m > 1.04) return K.DEEP;
    if (m > 1.0) return K.SHALLOW;
    if (y >= 23 && y <= 25) return K.RIVER;
    if (y >= 53 && y <= 55) return (x >= 46 && x <= 49) ? (y === 55 ? K.SAND : K.GRASS) : (m > 0.95 ? K.SAND : K.CLIFF);
    if (y >= 56) return (m < 0.86 && y < 60 && noise(x / 4, y / 4, 3) > 0.55) ? K.GRASS : K.SAND;
    if (y <= 22 && x < 45) return m > 0.95 ? K.SAND : K.ROCK;
    if (y <= 22) return m > 0.95 ? K.SAND : K.RUINS;
    if (m > 0.93) return K.SAND;
    const dm = Math.hypot(x - 62, y - 40);
    return (dm < 4.5 || noise(x / 5, y / 5, 11) > 0.72) ? K.GRASS : K.JUNGLE;
  }

  const tiles = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tiles[y * W + x] = genTile(x, y);
  function tile(x, y) { if (x < 0 || y < 0 || x >= W || y >= H) return K.DEEP; return tiles[y * W + x]; }
  function setTile(x, y, k) { tiles[y * W + x] = k; chunks.delete(((y / CH) | 0) * 100 + ((x / CH) | 0)); }
  function solidAt(x, y) { return SOLID.has(tile(Math.floor(x), Math.floor(y))); }

  // ---------- objects ----------
  // x, y = foot point in tiles. r = collision radius (tiles). rect = solid rectangle [x0,y0,x1,y1].
  const objects = [];
  let nextId = 1;
  function add(kind, x, y, extra) {
    const o = Object.assign({ id: kind + '-' + (nextId++), kind: kind, x: x, y: y, r: 0 }, extra || {});
    objects.push(o);
    return o;
  }
  const RES = { // collision radius of plain objects
    palm: 0.25, tree: 0.32, bigTree: 0.45, rock: 0.55, flintRock: 0.45, tallRock: 0.7, pillar: 0.4, ruin: 0.5, stump: 0.25
  };

  // fixed places
  add('wreck', 38, 62, { rect: [35.2, 61, 41.6, 62.6] });
  add('wing', 31.5, 66, { rect: [29.6, 65.4, 33.4, 66.3] });
  add('kit', 31.7, 67.1, { hidden: true, special: true, findFlag: 'kit' });
  add('npc', 43.2, 61.2, { npc: 'rosa', r: 0.35 });
  add('campSpot', 45.2, 62.8);
  [[35, 59.6], [41.5, 65], [28, 63], [44.5, 66.5], [36.5, 68], [25, 60]].forEach(function (p) { add('suitcase', p[0], p[1], { r: 0.3 }); });
  add('npc', 63, 61.7, { npc: 'kofi', r: 0.35 });
  add('hut', 66.5, 60.5, { rect: [64.6, 59.2, 68.4, 60.6] });
  add('tallRock', 80, 57.6, { r: RES.tallRock });
  add('tallRock', 84, 57.6, { r: RES.tallRock });
  add('spring', 82, 58.2);
  add('signalFire', 12, 60.2, { r: 0.5 });
  add('raftSite', 48, 71.8);
  add('gate', 48, 55, { gate: 'fallenTree', rect: [46, 53, 50, 55.9] });
  add('chest', 22, 64.5, { r: 0.4, chestId: 'beach1' });
  add('chest', 86.5, 63.5, { r: 0.4, chestId: 'cove', hidden: true });
  [[18, 68.5], [58, 70], [75, 66.5], [88, 60]].forEach(function (p, i) { add('shell', p[0], p[1], { special: true, uid: 'shell' + i }); });

  add('npc', 62, 40.5, { npc: 'mira', r: 0.35 });
  add('tent', 64.8, 39, { rect: [63.4, 38, 66.2, 39.1] });
  add('hollowTree', 25, 28.5, { r: 0.6 });
  add('waterfall', 80, 24.2);
  add('rock', 78.4, 27.2, { r: 0.7, big: true, fixed: true });
  add('chest', 80.1, 27.4, { r: 0.4, chestId: 'waterfall', hidden: true });
  add('chest', 14, 42, { r: 0.4, chestId: 'jungle1' });
  [[20, 35], [40, 30.5], [55, 47.5], [72, 33], [85, 43]].forEach(function (p, i) {
    add('bigTree', p[0], p[1] - 1.1, { r: RES.bigTree });
    add('herb', p[0] + 0.9, p[1], { special: true, uid: 'herb' + i, minChapter: 2 });
  });
  add('gate', 31.5, 24, { gate: 'bridge', rect: [30, 23, 33, 26] });

  add('npc', 31, 19.6, { npc: 'leo', r: 0.35 });
  add('gate', 26.5, 17.5, { gate: 'boulders', rect: [25, 16.8, 28, 18.3] });
  [[10, 20.2], [18, 19.5], [40, 20.3], [37, 18.6]].forEach(function (p) { add('flintRock', p[0], p[1], { r: RES.flintRock }); });
  add('chest', 6, 20.5, { r: 0.4, chestId: 'highlands' });

  [[20, 5.25], [33, 5.25], [36, 16.8]].forEach(function (p, i) { add('inscription', p[0], p[1], { idx: i }); });
  add('crystalBig', 17, 6.2, { r: 0.45 });
  add('key', 16.6, 7.6, { hidden: true, special: true, findFlag: 'goldenKey' });
  [[22, 10.5], [30, 14.5], [41, 12.5]].forEach(function (p, i) { add('crystal', p[0], p[1], { special: true, uid: 'crystal' + i }); });
  add('gate', 38.5, 7, { gate: 'crackedWall', rect: [38, 5, 39, 8] });
  add('chest', 41.5, 6.4, { r: 0.4, chestId: 'secret' });

  add('gate', 71.5, 16.5, { gate: 'templeDoor', rect: [70, 16, 73, 17] });
  add('gate', 71.5, 10.5, { gate: 'innerDoor', rect: [70, 10, 73, 11] });
  add('lever', 60.4, 15.3);
  add('tablet', 68, 15.4, { r: 0.3 });
  [['sun', 61.5], ['moon', 66], ['star', 78]].forEach(function (s) {
    add('statue', s[1], 12, { r: 0.45, sym: s[0] });
    add('plate', s[1], 13.6, { sym: s[0] });
  });
  add('altar', 71.5, 7.2, { r: 0.6 });
  add('npc', 71.5, 8.6, { npc: 'guardian', r: 0.35 });
  add('chest', 62, 7.5, { r: 0.4, chestId: 'temple' });
  [[52, 18.5], [88, 12], [54, 6.5]].forEach(function (p, i) { add('artifact', p[0], p[1], { special: true, uid: 'artifact' + i }); });

  // scattered nature
  const R = rng(20261215);
  const reserved = objects.map(function (o) { return [o.x, o.y, o.rect ? 2.8 : 1.6]; })
    .concat([[48, 57, 2.5], [48, 52, 2.5], [31.5, 21.5, 2], [31.5, 27, 2], [26.5, 19, 2], [47, 9.5, 2.5], [50, 9.5, 2.5], [71.5, 18, 2.5], [45, 63.5, 2]]);
  function free(x, y, minD) {
    const tx = Math.floor(x), ty = Math.floor(y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (SOLID.has(tile(tx + dx, ty + dy))) return false;
    for (let i = 0; i < reserved.length; i++) { const r = reserved[i]; if (Math.hypot(r[0] - x, r[1] - y) < r[2]) return false; }
    for (let i = 0; i < objects.length; i++) { const o = objects[i]; if (Math.hypot(o.x - x, o.y - y) < minD) return false; }
    return true;
  }
  function scatter(kind, n, area, okTiles, minD, extra) {
    let tries = 0, placed = 0;
    while (placed < n && tries < n * 60) {
      tries++;
      const x = area[0] + R() * (area[2] - area[0]), y = area[1] + R() * (area[3] - area[1]);
      if (okTiles.indexOf(tile(Math.floor(x), Math.floor(y))) < 0) continue;
      if (!free(x, y, minD)) continue;
      add(kind, x, y, Object.assign({ r: RES[kind] || 0 }, typeof extra === 'function' ? extra() : extra));
      placed++;
    }
  }
  const BEACH = [4, 56, 92, 73], JUNGLE = [4, 26.5, 93, 52.5], HIGH = [3, 18.2, 44.5, 22.6], CAVE = [9.5, 5.5, 43.5, 16.5], YARD = [49.5, 2, 93, 22.5];
  scatter('palm', 34, BEACH, [K.SAND, K.GRASS], 2.0);
  scatter('palm', 10, JUNGLE, [K.SAND], 2.0);
  scatter('stick', 14, BEACH, [K.SAND, K.GRASS], 1.2, { res: true });
  scatter('pebble', 12, BEACH, [K.SAND, K.GRASS], 1.2, { res: true });
  scatter('berryBush', 7, BEACH, [K.GRASS, K.SAND], 1.6, { r: 0.35 });
  scatter('fiberBush', 9, BEACH, [K.SAND, K.GRASS], 1.6);
  scatter('rock', 4, BEACH, [K.SAND], 2.5, { r: 0.55 });
  scatter('tree', 175, JUNGLE, [K.JUNGLE, K.GRASS], 1.55);
  scatter('berryBush', 9, JUNGLE, [K.JUNGLE, K.GRASS], 1.4, { r: 0.35 });
  scatter('fiberBush', 10, JUNGLE, [K.JUNGLE, K.GRASS], 1.4);
  scatter('stick', 16, JUNGLE, [K.JUNGLE, K.GRASS], 1.1, { res: true });
  scatter('pebble', 8, JUNGLE, [K.JUNGLE, K.GRASS], 1.1, { res: true });
  scatter('rock', 7, JUNGLE, [K.JUNGLE, K.GRASS], 2.2, { r: 0.55 });
  scatter('flower', 70, JUNGLE, [K.JUNGLE, K.GRASS], 0.8, function () { return { hue: Math.floor(R() * 3) }; });
  scatter('flower', 20, BEACH, [K.GRASS], 0.8, function () { return { hue: Math.floor(R() * 3) }; });
  scatter('pebble', 8, HIGH, [K.ROCK], 1.2, { res: true });
  scatter('stick', 5, HIGH, [K.ROCK], 1.2, { res: true });
  scatter('rock', 6, HIGH, [K.ROCK], 2.0, { r: 0.55 });
  scatter('pillar', 22, CAVE, [K.CAVE], 2.4, { r: 0.4 });
  scatter('mushroom', 18, CAVE, [K.CAVE], 1.0);
  scatter('pillar', 10, YARD, [K.RUINS], 2.6, { r: 0.4 });
  scatter('ruin', 10, YARD, [K.RUINS], 2.6, { r: 0.5 });
  scatter('tree', 22, YARD, [K.RUINS], 2.0);
  scatter('flower', 25, YARD, [K.RUINS], 0.8, function () { return { hue: Math.floor(R() * 3) }; });
  scatter('palm', 6, YARD, [K.SAND], 2.0);

  // ---------- ground rendering, cached in chunks ----------
  const CH = 16;
  const chunks = new Map();
  const COL = {
    deep: '#2E8FD0', shallow: '#62C8E5', sand: '#F3D7A0', sand2: '#E9C98C', grass: '#8ACB5C', jungle: '#5FA84B', ruins: '#9BC468',
    rock: '#C4B395', mountain: '#A38F74', mountainTop: '#B6A386', cliffTop: '#AE9A76', face: '#7D6A52', cave: '#5B5269',
    caveWall: '#2E2939', caveTop: '#3F3850', river: '#4BB5DF', caveWater: '#2C6C93', tfloor: '#DAC9A0', tline: '#C1AB7C',
    twall: '#A68D62', twallFace: '#735E3E', plank: '#B07C4B'
  };
  function groundColor(k) {
    switch (k) {
      case K.GRASS: return COL.grass; case K.JUNGLE: return COL.jungle; case K.RUINS: return COL.ruins; case K.ROCK: return COL.rock;
      case K.CAVE: case K.CAVEWALL: return COL.cave; case K.TFLOOR: case K.TWALL: return COL.tfloor; case K.CLIFF: case K.MOUNTAIN: return COL.rock;
      case K.BRIDGE: return null;
    }
    return null;
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + amt)), g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt)), b = Math.min(255, Math.max(0, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }

  function buildChunk(cx, cy) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = CH * T;
    const c = cv.getContext('2d');
    const x0 = cx * CH, y0 = cy * CH;
    c.translate(-x0 * T, -y0 * T);
    c.fillStyle = COL.deep; c.fillRect(x0 * T, y0 * T, CH * T, CH * T);
    const each = function (fn) { for (let y = y0 - 1; y <= y0 + CH; y++) for (let x = x0 - 1; x <= x0 + CH; x++) fn(x, y, tile(x, y)); };
    // deep water texture
    each(function (x, y, k) { if (k === K.DEEP && hash(x, y, 1) < 0.5) { c.fillStyle = 'rgba(255,255,255,.05)'; circle(c, x * T + 16, y * T + 16, 14); } });
    // rounded blobs: a circle per tile plus bands to the right and down neighbours of the same layer
    function layer(test, col, r) {
      each(function (x, y, k) {
        if (!test(k)) return;
        c.fillStyle = typeof col === 'function' ? col(k) : col;
        const px = x * T + 16, py = y * T + 16;
        circle(c, px, py, r);
        if (test(tile(x + 1, y))) c.fillRect(px, py - r, T, r * 2);
        if (test(tile(x, y + 1))) c.fillRect(px - r, py, r * 2, T);
      });
    }
    layer(function (k) { return k !== K.DEEP; }, COL.shallow, 25);
    layer(function (k) { return !WATER.has(k); }, '#CDEFF6', 23.5);
    layer(function (k) { return !WATER.has(k) || k === K.RIVER || k === K.CAVEWATER; }, COL.sand, 21);
    [K.GRASS, K.JUNGLE, K.RUINS, K.ROCK, K.CAVE, K.TFLOOR].forEach(function (g) {
      const same = function (k) { return groundColor(k) === groundColor(g); };
      layer(same, groundColor(g), 20);
    });
    layer(function (k) { return k === K.RIVER; }, COL.river, 19);
    layer(function (k) { return k === K.CAVEWATER; }, COL.caveWater, 19);
    // flat details
    for (let y = y0; y < y0 + CH; y++) for (let x = x0; x < x0 + CH; x++) {
      const k = tile(x, y), px = x * T, py = y * T, h = hash(x, y, 4);
      if (k === K.SAND && h < 0.35) { c.fillStyle = COL.sand2; circle(c, px + h * 80 % 28 + 2, py + hash(x, y, 5) * 28 + 2, 1.6); circle(c, px + 20, py + 8, 1.2); }
      if ((k === K.GRASS || k === K.JUNGLE || k === K.RUINS) && h < 0.6) {
        c.strokeStyle = shade(groundColor(k), -22); c.lineWidth = 1.6; c.lineCap = 'round';
        const gx = px + 6 + h * 18, gy = py + 10 + hash(x, y, 6) * 16;
        c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 2, gy - 6); c.moveTo(gx + 3, gy); c.lineTo(gx + 4, gy - 7); c.moveTo(gx + 6, gy); c.lineTo(gx + 9, gy - 5); c.stroke();
      }
      if (k === K.RUINS && h > 0.8) { c.fillStyle = 'rgba(200,190,160,.8)'; c.fillRect(px + 4, py + 6, 18, 12); c.strokeStyle = 'rgba(120,100,70,.5)'; c.strokeRect(px + 4, py + 6, 18, 12); }
      if (k === K.ROCK && h < 0.3) { c.fillStyle = shade(COL.rock, -18); circle(c, px + 10 + h * 30, py + 18, 3); }
      if (k === K.CAVE && h < 0.25) { c.fillStyle = shade(COL.cave, -14); circle(c, px + 8 + h * 50, py + 14, 4); }
      if (k === K.TFLOOR) {
        c.fillStyle = shade(COL.tfloor, Math.floor((h - 0.5) * 16)); c.fillRect(px + 1, py + 1, T - 2, T - 2);
        c.strokeStyle = COL.tline; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
        if (h < 0.15) { c.strokeStyle = 'rgba(110,90,60,.35)'; c.beginPath(); c.moveTo(px + 6, py + 8); c.lineTo(px + 14, py + 16); c.lineTo(px + 12, py + 24); c.stroke(); }
      }
      if (k === K.BRIDGE) {
        c.fillStyle = COL.river; c.fillRect(px, py, T, T);
        c.fillStyle = COL.plank; for (let i = 0; i < 4; i++) { c.fillStyle = shade(COL.plank, i % 2 ? -10 : 6); c.fillRect(px + 1, py + i * 8 + 1, T - 2, 6); }
        c.fillStyle = '#6B4A2B'; c.fillRect(px, py, 3, T); c.fillRect(px + T - 3, py, 3, T);
      }
    }
    // walls with a front face (3/4 view)
    for (let y = y0 - 1; y <= y0 + CH; y++) for (let x = x0 - 1; x <= x0 + CH; x++) {
      const k = tile(x, y); if (!WALLS.has(k)) continue;
      const px = x * T, py = y * T, below = tile(x, y + 1), above = tile(x, y - 1);
      let top, face;
      if (k === K.CAVEWALL) { top = COL.caveTop; face = COL.caveWall; }
      else if (k === K.TWALL) { top = COL.twall; face = COL.twallFace; }
      else if (k === K.MOUNTAIN) { top = COL.mountainTop; face = COL.face; }
      else { top = COL.cliffTop; face = COL.face; }
      c.fillStyle = shade(top, Math.floor((hash(x, y, 8) - 0.5) * 14)); c.fillRect(px, py - 10, T, T);
      if (!WALLS.has(below)) { c.fillStyle = face; c.fillRect(px, py + T - 12, T, 12); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(px, py + T - 3, T, 3); }
      if (!WALLS.has(above)) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(px, py - 10, T, 3); }
      if (k === K.TWALL) { c.strokeStyle = 'rgba(80,60,35,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py + 4); c.lineTo(px + T, py + 4); c.moveTo(px + (y % 2 ? 10 : 22), py - 10); c.lineTo(px + (y % 2 ? 10 : 22), py + 4); c.stroke(); }
      if (k === K.MOUNTAIN && hash(x, y, 9) < 0.3) { c.fillStyle = 'rgba(0,0,0,.08)'; circle(c, px + 16, py + 4, 7); }
    }
    return cv;
  }
  function drawGround(c, vx0, vy0, vx1, vy1) {
    const cx0 = Math.max(0, Math.floor(vx0 / (CH * T))), cy0 = Math.max(0, Math.floor(vy0 / (CH * T)));
    const cx1 = Math.min(Math.ceil(W / CH) - 1, Math.floor(vx1 / (CH * T))), cy1 = Math.min(Math.ceil(H / CH) - 1, Math.floor(vy1 / (CH * T)));
    c.fillStyle = COL.deep; c.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const key = cy * 100 + cx;
      let cv = chunks.get(key);
      if (!cv) { cv = buildChunk(cx, cy); chunks.set(key, cv); }
      c.drawImage(cv, cx * CH * T, cy * CH * T);
    }
  }
  // moving waves and foam on visible water
  function drawWater(c, t, vx0, vy0, vx1, vy1) {
    const x0 = Math.max(0, Math.floor(vx0 / T)), y0 = Math.max(0, Math.floor(vy0 / T)), x1 = Math.min(W - 1, Math.ceil(vx1 / T)), y1 = Math.min(H - 1, Math.ceil(vy1 / T));
    c.lineCap = 'round';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = tile(x, y); if (!WATER.has(k)) continue;
      const h = hash(x, y, 12);
      if (h < 0.28) {
        const ph = t * 1.3 + h * 40, a = (Math.sin(ph) + 1) / 2;
        c.strokeStyle = 'rgba(255,255,255,' + (0.12 + a * 0.22).toFixed(2) + ')'; c.lineWidth = 2;
        const px = x * T + 6 + Math.sin(t * 0.7 + h * 9) * 4, py = y * T + 14 + h * 10;
        c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + 6, py - 4, px + 12, py); c.stroke();
      }
    }
  }

  // ---------- object drawing ----------
  function shadow(c, x, y, rx, ry) { c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, y, rx, ry || rx * 0.4, 0, 0, Math.PI * 2); c.fill(); }
  function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
  function rr(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); c.fill(); }
  function sparkle(c, x, y, t, col) {
    const s = 3 + Math.sin(t * 5) * 1.5;
    c.fillStyle = col || '#FFF6C2';
    c.beginPath(); c.moveTo(x, y - s * 2); c.lineTo(x + s * 0.5, y - s * 0.5); c.lineTo(x + s * 2, y); c.lineTo(x + s * 0.5, y + s * 0.5);
    c.lineTo(x, y + s * 2); c.lineTo(x - s * 0.5, y + s * 0.5); c.lineTo(x - s * 2, y); c.lineTo(x - s * 0.5, y - s * 0.5); c.closePath(); c.fill();
  }

  function drawPalm(c, x, y, t, o) {
    shadow(c, x + 10, y, 22, 8);
    const sway = Math.sin(t * 1.2 + x * 0.05) * 3;
    c.strokeStyle = '#9C6B3F'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 8, y - 30, x + 4 + sway, y - 58); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 2; for (let i = 1; i < 6; i++) { const yy = y - i * 10; c.beginPath(); c.moveTo(x - 6 + i * 0.6, yy); c.lineTo(x + 2 + i * 0.6, yy); c.stroke(); }
    const tx = x + 4 + sway, ty = y - 58;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + Math.sin(t + i) * 0.06;
      const ex = tx + Math.cos(a) * 30, ey = ty + Math.sin(a) * 15 + 6;
      c.fillStyle = i % 2 ? '#3E9B47' : '#4FB257';
      c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo((tx + ex) / 2 - Math.sin(a) * 8, (ty + ey) / 2 - 12, ex, ey); c.quadraticCurveTo((tx + ex) / 2, (ty + ey) / 2 + 4, tx, ty); c.fill();
    }
    if (!o.cool) { ell(c, tx - 4, ty + 6, 5, 5, '#7A5230'); ell(c, tx + 5, ty + 7, 5, 5, '#6B4628'); }
  }
  function drawTree(c, x, y, t, o, big) {
    const s = big ? 1.6 : 1 + (o.id.length % 3) * 0.08;
    shadow(c, x + 6, y, 26 * s, 10 * s);
    if (o.cool) { ell(c, x, y - 4, 9 * s, 6 * s, '#8A5A33'); ell(c, x, y - 6, 7 * s, 4 * s, '#C79A63'); return; }
    rr(c, x - 5 * s, y - 30 * s, 10 * s, 30 * s, 3, '#7B5230');
    const sw = Math.sin(t * 0.8 + x * 0.03) * 1.5;
    ell(c, x + sw, y - 44 * s, 26 * s, 20 * s, '#2F7D3B');
    ell(c, x - 12 * s + sw, y - 38 * s, 16 * s, 13 * s, '#3A8E44');
    ell(c, x + 13 * s + sw, y - 40 * s, 16 * s, 13 * s, '#358840');
    ell(c, x - 4 * s + sw, y - 54 * s, 17 * s, 13 * s, '#47A34F');
    ell(c, x - 8 * s + sw, y - 57 * s, 7 * s, 5 * s, 'rgba(255,255,255,.18)');
  }
  function drawRock(c, x, y, o) {
    const s = o.big ? 1.4 : 1;
    shadow(c, x, y, 20 * s, 7 * s);
    if (o.cool) { ell(c, x - 6, y - 3, 5, 3, '#9A9AA0'); ell(c, x + 5, y - 2, 4, 3, '#8E8E94'); return; }
    c.fillStyle = '#8F9096'; c.beginPath(); c.moveTo(x - 20 * s, y); c.lineTo(x - 15 * s, y - 18 * s); c.lineTo(x - 2 * s, y - 26 * s); c.lineTo(x + 14 * s, y - 20 * s); c.lineTo(x + 20 * s, y); c.closePath(); c.fill();
    c.fillStyle = '#A9AAB0'; c.beginPath(); c.moveTo(x - 15 * s, y - 18 * s); c.lineTo(x - 2 * s, y - 26 * s); c.lineTo(x + 2 * s, y - 12 * s); c.lineTo(x - 10 * s, y - 6 * s); c.closePath(); c.fill();
  }
  function drawBush(c, x, y, t, o, berry) {
    shadow(c, x, y, 16, 6);
    const col = berry ? '#3F9A45' : '#6DB34A';
    if (berry) {
      ell(c, x - 7, y - 9, 10, 9, col); ell(c, x + 7, y - 9, 10, 9, col); ell(c, x, y - 15, 11, 10, '#4CAB52');
      if (!o.cool) { [[-8, -12], [5, -16], [8, -7], [-2, -6], [-4, -18]].forEach(function (p) { ell(c, x + p[0], y + p[1], 2.8, 2.8, '#E5343F'); }); }
    } else {
      c.strokeStyle = o.cool ? '#A3B56B' : col; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = -3; i <= 3; i++) { const sw = Math.sin(t * 2 + i + x) * 2; c.beginPath(); c.moveTo(x + i * 2, y); c.quadraticCurveTo(x + i * 4, y - 12, x + i * 6 + sw, y - (o.cool ? 9 : 22) + Math.abs(i) * 2); c.stroke(); }
    }
  }

  function drawPerson(c, x, y, t, look) {
    // look: {skin, hair, shirt, pants, hat, dir, walk, scale}
    const s = look.scale || 1, ph = look.walk || 0;
    const bob = Math.abs(Math.sin(ph)) * 2.5 * (look.moving ? 1 : 0);
    shadow(c, x, y, 12 * s, 4.5 * s);
    const legA = look.moving ? Math.sin(ph) * 4 : 0;
    rr(c, x - 6 * s, y - 13 * s + legA * 0.3, 5 * s, 13 * s - legA * 0.3, 2, look.pants);
    rr(c, x + 1 * s, y - 13 * s - legA * 0.3, 5 * s, 13 * s + legA * 0.3, 2, look.pants);
    const by = y - 12 * s - bob;
    rr(c, x - 9 * s, by - 17 * s, 18 * s, 19 * s, 7 * s, look.shirt);
    if (look.belt) { c.fillStyle = look.belt; c.fillRect(x - 9 * s, by - 2 * s, 18 * s, 3 * s); }
    const arm = look.moving ? Math.sin(ph + Math.PI) * 4 : 0;
    rr(c, x - 12 * s, by - 15 * s + arm * 0.5, 4 * s, 13 * s, 2, look.shirt);
    rr(c, x + 8 * s, by - 15 * s - arm * 0.5, 4 * s, 13 * s, 2, look.shirt);
    ell(c, x - 10 * s, by - 2 * s + arm * 0.5, 2.6 * s, 2.6 * s, look.skin);
    ell(c, x + 10 * s, by - 2 * s - arm * 0.5, 2.6 * s, 2.6 * s, look.skin);
    const hy = by - 25 * s;
    ell(c, x, hy, 10 * s, 10 * s, look.skin);
    // hair
    c.fillStyle = look.hair;
    c.beginPath(); c.arc(x, hy - 1 * s, 10.5 * s, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill();
    if (look.long) { rr(c, x - 10.5 * s, hy - 3 * s, 4 * s, 14 * s, 2, look.hair); rr(c, x + 6.5 * s, hy - 3 * s, 4 * s, 14 * s, 2, look.hair); }
    if (look.dir !== 'up') {
      const ex = look.dir === 'left' ? -3.5 : look.dir === 'right' ? 3.5 : 0;
      const blink = (Math.floor(t * 10 + x) % 37) === 0;
      c.fillStyle = '#1C1C1E';
      if (blink) { c.fillRect(x - 4.5 * s + ex, hy + 1 * s, 3 * s, 1); c.fillRect(x + 1.5 * s + ex, hy + 1 * s, 3 * s, 1); }
      else { ell(c, x - 3.4 * s + ex, hy + 1 * s, 1.5 * s, 2 * s, '#1C1C1E'); ell(c, x + 3.4 * s + ex, hy + 1 * s, 1.5 * s, 2 * s, '#1C1C1E'); }
      c.strokeStyle = 'rgba(120,50,40,.7)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x + ex, hy + 4.5 * s, 2.5 * s, 0.2, Math.PI - 0.2); c.stroke();
    } else { c.fillStyle = look.hair; c.beginPath(); c.arc(x, hy, 10.5 * s, 0, Math.PI * 2); c.fill(); }
    if (look.hat) {
      ell(c, x, hy - 7 * s, 15 * s, 4.5 * s, look.hat); rr(c, x - 8 * s, hy - 15 * s, 16 * s, 9 * s, 4, look.hat);
      c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - 8 * s, hy - 9 * s, 16 * s, 2 * s);
    }
    if (look.glasses) { c.strokeStyle = '#1C1C1E'; c.lineWidth = 1.2; c.beginPath(); c.arc(x - 3.4 * s, hy + 1 * s, 2.8 * s, 0, 7); c.moveTo(x + 6.2 * s, hy + 1 * s); c.arc(x + 3.4 * s, hy + 1 * s, 2.8 * s, 0, 7); c.stroke(); }
    if (look.beard) { c.fillStyle = look.beard; c.beginPath(); c.arc(x, hy + 3 * s, 8 * s, 0.1, Math.PI - 0.1); c.fill(); }
  }
  const LOOKS = {
    rosa: { skin: '#E8B48F', hair: '#3B2416', shirt: '#F4F4F6', pants: '#2C3E66', hat: '#1F3A6B', belt: '#E0B341', long: true },
    kofi: { skin: '#7A4B2E', hair: '#EDEDED', shirt: '#E7783B', pants: '#5B4A36', beard: '#EDEDED' },
    mira: { skin: '#F1C7A4', hair: '#C2562B', shirt: '#4FA36B', pants: '#E9D6B0', glasses: true, long: true },
    leo: { skin: '#D9A07A', hair: '#2A2A2A', shirt: '#C9A46A', pants: '#4F5D3A', hat: '#8A6A3E' },
    player: { skin: '#F0C29E', hair: '#5A3A22', shirt: '#007AFF', pants: '#3B3F4A' }
  };
  function drawGuardian(c, x, y, t) {
    const f = Math.sin(t * 2) * 3;
    c.fillStyle = 'rgba(255,214,90,.25)'; circle(c, x, y - 30 + f, 30);
    c.fillStyle = 'rgba(255,236,170,.85)';
    c.beginPath(); c.moveTo(x - 14, y - 4 + f); c.quadraticCurveTo(x - 18, y - 30 + f, x, y - 52 + f); c.quadraticCurveTo(x + 18, y - 30 + f, x + 14, y - 4 + f);
    for (let i = 0; i < 4; i++) c.lineTo(x + 14 - (i + 1) * 7, y - 4 + f + (i % 2 ? 0 : 6));
    c.closePath(); c.fill();
    c.fillStyle = '#7A5B12'; circle(c, x - 5, y - 36 + f, 2.5); circle(c, x + 5, y - 36 + f, 2.5);
  }

  function drawChest(c, x, y, t, open, gold) {
    shadow(c, x, y, 16, 5);
    const base = gold ? '#D9A83A' : '#9C6634', band = gold ? '#8C6514' : '#5E3B1C';
    rr(c, x - 14, y - 16, 28, 16, 3, base);
    c.fillStyle = band; c.fillRect(x - 14, y - 16, 28, 3); c.fillRect(x - 2, y - 16, 4, 16);
    if (open) { rr(c, x - 14, y - 28, 28, 10, 3, shade(base, 20)); c.fillStyle = '#FFE58A'; c.fillRect(x - 11, y - 17, 22, 3); }
    else { rr(c, x - 14, y - 24, 28, 10, 5, shade(base, 18)); c.fillStyle = band; c.fillRect(x - 2, y - 24, 4, 10); ell(c, x, y - 12, 3, 3, '#F2D06B'); }
  }

  function drawObject(c, o, t, S) {
    const x = o.x * T, y = o.y * T;
    switch (o.kind) {
      case 'palm': drawPalm(c, x, y, t, o); break;
      case 'tree': drawTree(c, x, y, t, o, false); break;
      case 'bigTree': drawTree(c, x, y, t, o, true); break;
      case 'rock': drawRock(c, x, y, o); break;
      case 'berryBush': drawBush(c, x, y, t, o, true); break;
      case 'fiberBush': drawBush(c, x, y, t, o, false); break;
      case 'flower': {
        const col = ['#FF5A7A', '#FFD23F', '#B67BFF'][o.hue];
        c.strokeStyle = '#3C8A3E'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 7); c.stroke();
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + t * 0.3; ell(c, x + Math.cos(a) * 3, y - 8 + Math.sin(a) * 3, 2.4, 2.4, col); }
        ell(c, x, y - 8, 1.6, 1.6, '#FFF3C4'); break;
      }
      case 'stick':
        if (o.cool) break;
        shadow(c, x, y + 1, 12, 3);
        c.strokeStyle = '#8A5A33'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 11, y - 2); c.lineTo(x + 11, y - 5); c.moveTo(x + 2, y - 3); c.lineTo(x + 6, y - 9); c.stroke(); break;
      case 'pebble':
        if (o.cool) break;
        shadow(c, x, y, 9, 3); ell(c, x - 3, y - 3, 6, 4.5, '#9A9BA1'); ell(c, x + 4, y - 2, 4.5, 3.5, '#B3B4BA'); break;
      case 'flintRock':
        shadow(c, x, y, 16, 5); ell(c, x, y - 9, 15, 11, '#56575E'); ell(c, x - 4, y - 13, 7, 4, '#6E7078');
        if (!o.cool) { c.fillStyle = '#2B2C31'; c.beginPath(); c.moveTo(x + 4, y - 4); c.lineTo(x + 11, y - 9); c.lineTo(x + 8, y - 2); c.fill(); sparkle(c, x + 7, y - 14, t, '#FFFFFF'); }
        break;
      case 'suitcase':
        if (o.cool) break;
        shadow(c, x, y, 14, 4); rr(c, x - 13, y - 14, 26, 14, 3, o.id.length % 2 ? '#C0392B' : '#2D6CDF');
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 13, y - 8, 26, 2); rr(c, x - 4, y - 18, 8, 4, 2, '#333'); break;
      case 'wreck': {
        shadow(c, x, y + 2, 110, 16);
        rr(c, x - 92, y - 46, 184, 46, 22, '#E9EBEF');
        c.fillStyle = '#C9CDD5'; c.fillRect(x - 92, y - 14, 184, 14);
        c.fillStyle = '#007AFF'; c.fillRect(x - 92, y - 26, 184, 5);
        for (let i = 0; i < 8; i++) { rr(c, x - 70 + i * 18, y - 40, 9, 9, 4, '#5A6B85'); }
        c.fillStyle = '#3B3F4A'; c.beginPath(); c.moveTo(x + 40, y - 46); c.lineTo(x + 58, y - 46); c.lineTo(x + 66, y - 24); c.lineTo(x + 46, y - 30); c.closePath(); c.fill();
        c.fillStyle = '#E9EBEF'; c.beginPath(); c.moveTo(x - 92, y - 40); c.lineTo(x - 120, y - 76); c.lineTo(x - 100, y - 76); c.lineTo(x - 70, y - 44); c.closePath(); c.fill();
        c.fillStyle = '#007AFF'; c.fillRect(x - 112, y - 76, 14, 6);
        c.fillStyle = 'rgba(90,70,50,.5)'; c.beginPath(); c.moveTo(x + 92, y - 40); c.lineTo(x + 84, y - 30); c.lineTo(x + 92, y - 22); c.lineTo(x + 86, y - 10); c.lineTo(x + 92, y); c.fill();
        // smoke
        for (let i = 0; i < 4; i++) { const p = (t * 0.35 + i / 4) % 1; c.fillStyle = 'rgba(235,235,240,' + (0.45 * (1 - p)).toFixed(2) + ')'; circle(c, x + 60 + p * 30, y - 56 - p * 70, 6 + p * 12); }
        break;
      }
      case 'wing':
        shadow(c, x, y + 2, 66, 10);
        c.fillStyle = '#DCDFE5'; c.beginPath(); c.moveTo(x - 60, y - 2); c.lineTo(x + 58, y - 16); c.lineTo(x + 62, y - 4); c.lineTo(x - 56, y + 4); c.closePath(); c.fill();
        c.fillStyle = '#007AFF'; c.fillRect(x + 44, y - 15, 14, 12);
        c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 50, y); c.lineTo(x + 50, y - 12); c.stroke(); break;
      case 'kit':
        if (S.flags.kit || !S.revealed(o)) break;
        shadow(c, x, y, 10, 3); rr(c, x - 10, y - 13, 20, 13, 3, '#FFFFFF'); c.fillStyle = '#FF3B30'; c.fillRect(x - 2, y - 11, 4, 9); c.fillRect(x - 6, y - 8, 12, 3);
        sparkle(c, x + 10, y - 18, t); break;
      case 'hut':
        shadow(c, x, y + 2, 66, 14);
        rr(c, x - 54, y - 44, 108, 44, 4, '#B9874F');
        c.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 6; i++) c.fillRect(x - 54 + i * 18, y - 44, 2, 44);
        rr(c, x - 10, y - 30, 20, 30, 3, '#5E3B1C');
        c.fillStyle = '#D9B467'; c.beginPath(); c.moveTo(x - 66, y - 40); c.lineTo(x, y - 84); c.lineTo(x + 66, y - 40); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(120,90,40,.5)'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - 66 + i * 8, y - 40 - i * 4); c.lineTo(x + 66 - i * 8, y - 40 - i * 4); c.stroke(); }
        for (let i = 0; i < 3; i++) { const p = (t * 0.3 + i / 3) % 1; c.fillStyle = 'rgba(160,160,165,' + (0.3 * (1 - p)).toFixed(2) + ')'; circle(c, x + 30 + p * 10, y - 84 - p * 60, 6 + p * 10); }
        break;
      case 'tent':
        shadow(c, x, y + 2, 50, 10);
        c.fillStyle = '#E58B2E'; c.beginPath(); c.moveTo(x - 46, y); c.lineTo(x, y - 52); c.lineTo(x + 46, y); c.closePath(); c.fill();
        c.fillStyle = '#B9681C'; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x, y - 34); c.lineTo(x + 12, y); c.closePath(); c.fill(); break;
      case 'tallRock':
        shadow(c, x, y, 26, 8);
        c.fillStyle = '#7F7A72'; c.beginPath(); c.moveTo(x - 22, y); c.lineTo(x - 14, y - 70); c.lineTo(x + 4, y - 84); c.lineTo(x + 18, y - 60); c.lineTo(x + 22, y); c.closePath(); c.fill();
        c.fillStyle = '#958F86'; c.beginPath(); c.moveTo(x - 14, y - 70); c.lineTo(x + 4, y - 84); c.lineTo(x + 2, y - 30); c.lineTo(x - 10, y - 20); c.closePath(); c.fill(); break;
      case 'spring':
        ell(c, x, y - 2, 18, 9, '#5EC3EA'); ell(c, x, y - 2, 13, 6, '#8FDBF4');
        for (let i = 0; i < 3; i++) { const p = (t * 0.8 + i / 3) % 1; c.strokeStyle = 'rgba(255,255,255,' + (1 - p).toFixed(2) + ')'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y - 2, 4 + p * 12, 2 + p * 5, 0, 0, 7); c.stroke(); }
        break;
      case 'signalFire': {
        shadow(c, x, y, 26, 8);
        ell(c, x, y - 4, 24, 9, '#8A6A45');
        c.strokeStyle = '#7B5230'; c.lineWidth = 6; c.lineCap = 'round';
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 6, y - 2); c.lineTo(x + i * 2, y - 34); c.stroke(); }
        if (S.gateOpen('signalFire')) drawFlame(c, x, y - 18, t, 1.8);
        break;
      }
      case 'raftSite':
        if (!S.has('raft')) break;
        shadow(c, x, y + 2, 44, 10);
        for (let i = 0; i < 6; i++) rr(c, x - 40 + i * 13.5, y - 20, 12, 26, 5, i % 2 ? '#9C6B3F' : '#B07C4B');
        c.fillStyle = '#6B4A2B'; c.fillRect(x - 40, y - 14, 80, 3); c.fillRect(x - 40, y + 0, 80, 3);
        c.strokeStyle = '#6B4A2B'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x, y - 70); c.stroke();
        c.fillStyle = '#F4F4F6'; c.beginPath(); c.moveTo(x + 2, y - 68); c.quadraticCurveTo(x + 34 + Math.sin(t * 2) * 3, y - 44, x + 2, y - 16); c.closePath(); c.fill();
        break;
      case 'campSpot':
        if (!S.flags.campfire) break;
        ell(c, x, y - 2, 18, 7, '#7D7D82');
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ell(c, x + Math.cos(a) * 15, y - 2 + Math.sin(a) * 6, 4.5, 3.5, '#9FA0A6'); }
        c.strokeStyle = '#7B5230'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x + 9, y - 6); c.moveTo(x + 9, y); c.lineTo(x - 9, y - 6); c.stroke();
        drawFlame(c, x, y - 4, t, 1);
        break;
      case 'chest': {
        if (o.hidden && !S.revealed(o)) break;
        drawChest(c, x, y, t, S.chestOpen(o.chestId), o.chestId === 'temple' || o.chestId === 'secret');
        if (!S.chestOpen(o.chestId)) sparkle(c, x + 14, y - 26, t);
        break;
      }
      case 'shell':
        if (S.taken(o)) break;
        shadow(c, x, y, 8, 3);
        c.fillStyle = '#F7C948'; c.beginPath(); c.moveTo(x, y - 1); c.arc(x, y - 6, 8, Math.PI, 0); c.closePath(); c.fill();
        c.strokeStyle = '#C9971C'; c.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x + i * 3.6, y - 12 + Math.abs(i) * 1.5); c.stroke(); }
        sparkle(c, x + 8, y - 14, t); break;
      case 'herb':
        if (S.taken(o) || S.chapter < o.minChapter) break;
        c.fillStyle = '#9FE8C9';
        for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + (i - 1.5) * 0.5; c.beginPath(); c.ellipse(x + Math.cos(a) * 7, y - 6 + Math.sin(a) * 7, 6, 3, a, 0, 7); c.fill(); }
        c.fillStyle = 'rgba(200,255,240,' + (0.3 + 0.2 * Math.sin(t * 3)).toFixed(2) + ')'; circle(c, x, y - 8, 14);
        sparkle(c, x + 8, y - 16, t, '#E4FFF4'); break;
      case 'hollowTree':
        shadow(c, x, y, 26, 8);
        rr(c, x - 20, y - 56, 40, 56, 10, '#7A5230'); ell(c, x, y - 26, 9, 13, '#2E1D10');
        ell(c, x, y - 70, 36, 24, '#2F7D3B'); ell(c, x - 16, y - 60, 20, 15, '#3A8E44'); ell(c, x + 14, y - 78, 20, 14, '#47A34F');
        if (S.stepIs('find', 'notebook')) sparkle(c, x + 4, y - 30, t);
        break;
      case 'waterfall': {
        c.fillStyle = '#8A7A63'; c.fillRect(x - 40, y - 40, 80, 18);
        for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(220,245,255,.85)' : 'rgba(170,225,250,.85)'; c.fillRect(x - 30 + i * 10, y - 26, 10, 30); }
        for (let i = 0; i < 8; i++) { const p = (t * 1.5 + i / 8) % 1; c.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - p)).toFixed(2) + ')'; circle(c, x - 30 + (i * 37 % 60), y + 4 + p * 10, 3 + p * 5); }
        break;
      }
      case 'gate': drawGate(c, o, x, y, t, S); break;
      case 'inscription': {
        const done = S.signDone(o.idx);
        c.fillStyle = 'rgba(40,34,52,.9)'; c.fillRect(x - 18, y - 28, 36, 22);
        c.strokeStyle = done ? 'rgba(160,160,170,.7)' : 'rgba(110,230,255,' + (0.6 + 0.4 * Math.sin(t * 3)).toFixed(2) + ')'; c.lineWidth = 2;
        for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 13, y - 23 + i * 6); c.lineTo(x - 13 + 10 + (i * 7 % 15), y - 23 + i * 6); c.moveTo(x + 2, y - 23 + i * 6); c.lineTo(x + 13, y - 23 + i * 6); c.stroke(); }
        if (!done) { c.fillStyle = 'rgba(110,230,255,.15)'; circle(c, x, y - 17, 26); }
        break;
      }
      case 'crystalBig':
        c.fillStyle = 'rgba(120,200,255,.25)'; circle(c, x, y - 30, 34);
        drawCrystal(c, x, y, 2.3, '#7FD3FF'); drawCrystal(c, x - 14, y + 2, 1.2, '#5AB8F0'); drawCrystal(c, x + 13, y + 3, 1.0, '#A9E4FF'); break;
      case 'crystal':
        if (S.taken(o)) break;
        c.fillStyle = 'rgba(190,140,255,' + (0.2 + 0.1 * Math.sin(t * 3)).toFixed(2) + ')'; circle(c, x, y - 12, 18);
        drawCrystal(c, x, y, 0.9, '#C59BFF'); sparkle(c, x + 8, y - 22, t); break;
      case 'key':
        if (S.flags.goldenKey || !S.flags.signsDone || !S.revealed(o)) break;
        ell(c, x - 5, y - 6, 5, 5, '#F2C230'); ell(c, x - 5, y - 6, 2, 2, '#5B5269'); c.fillStyle = '#F2C230'; c.fillRect(x - 1, y - 7.5, 12, 3); c.fillRect(x + 7, y - 6, 2, 5);
        sparkle(c, x + 10, y - 14, t); break;
      case 'pillar':
        shadow(c, x, y, 14, 5);
        if (S.inCave(o)) { c.fillStyle = '#433B53'; c.beginPath(); c.moveTo(x - 13, y); c.lineTo(x - 5, y - 40); c.lineTo(x + 4, y - 46); c.lineTo(x + 13, y); c.closePath(); c.fill(); c.fillStyle = '#51486A'; c.beginPath(); c.moveTo(x - 5, y - 40); c.lineTo(x + 4, y - 46); c.lineTo(x + 2, y - 8); c.closePath(); c.fill(); }
        else { rr(c, x - 10, y - 44, 20, 44, 3, '#CDBB92'); c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x - 4, y - 44, 3, 44); c.fillRect(x + 3, y - 44, 3, 44); rr(c, x - 13, y - 50, 26, 7, 2, '#BBA87D'); c.fillStyle = '#4E9A45'; c.fillRect(x - 10, y - 30, 4, 18); }
        break;
      case 'ruin':
        shadow(c, x, y, 20, 6); rr(c, x - 18, y - 16, 36, 16, 3, '#C6B48A'); rr(c, x - 12, y - 26, 20, 11, 3, '#B9A67B'); c.fillStyle = '#5FA84B'; ell(c, x + 12, y - 16, 7, 5, '#5FA84B'); break;
      case 'mushroom':
        ell(c, x, y - 3, 2, 4, '#E8E0D0'); ell(c, x, y - 7, 5, 3, '#7FE0C0'); c.fillStyle = 'rgba(127,224,192,.25)'; circle(c, x, y - 6, 9); break;
      case 'artifact':
        if (S.taken(o)) break;
        shadow(c, x, y, 9, 3);
        c.fillStyle = '#E0B341'; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x - 6, y - 12); c.quadraticCurveTo(x, y - 18, x + 6, y - 12); c.lineTo(x + 8, y); c.closePath(); c.fill();
        c.fillStyle = '#1C8C8C'; circle(c, x, y - 8, 3); sparkle(c, x + 9, y - 18, t); break;
      case 'lever': {
        const off = S.gateOpen('traps');
        rr(c, x - 10, y - 8, 20, 8, 2, '#6F5C3E');
        c.strokeStyle = '#3B3F4A'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + (off ? 12 : -12), y - 24); c.stroke();
        ell(c, x + (off ? 12 : -12), y - 24, 4.5, 4.5, off ? '#34C759' : '#FF3B30');
        if (!off) sparkle(c, x + 14, y - 30, t);
        break;
      }
      case 'tablet':
        shadow(c, x, y, 14, 4); rr(c, x - 12, y - 30, 24, 30, 6, '#9C9384'); c.strokeStyle = '#6E665A'; c.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x - 7, y - 23 + i * 6); c.lineTo(x + 7, y - 23 + i * 6); c.stroke(); } break;
      case 'statue': {
        shadow(c, x, y, 16, 5);
        rr(c, x - 14, y - 12, 28, 12, 2, '#A9A091'); rr(c, x - 9, y - 52, 18, 42, 6, '#BDB4A4'); ell(c, x, y - 58, 9, 9, '#BDB4A4');
        const sy = y - 76;
        if (o.sym === 'sun') { c.fillStyle = '#F2B632'; circle(c, x, sy, 8); c.strokeStyle = '#F2B632'; c.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.beginPath(); c.moveTo(x + Math.cos(a) * 10, sy + Math.sin(a) * 10); c.lineTo(x + Math.cos(a) * 15, sy + Math.sin(a) * 15); c.stroke(); } }
        if (o.sym === 'moon') { c.fillStyle = '#D9DCE8'; circle(c, x, sy, 10); c.fillStyle = '#BDB4A4'; circle(c, x + 5, sy - 3, 9); }
        if (o.sym === 'star') { c.fillStyle = '#9FD3FF'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; c.lineTo(x + Math.cos(a) * r, sy + Math.sin(a) * r); } c.closePath(); c.fill(); }
        break;
      }
      case 'plate': {
        const active = S.plateState(o.sym);
        rr(c, x - 15, y - 9, 30, 14, 3, active === 'right' ? '#8FD18A' : active === 'wrong' ? '#E08A80' : '#B5A784');
        c.strokeStyle = 'rgba(90,70,40,.45)'; c.lineWidth = 1.5; c.strokeRect(x - 12, y - 6, 24, 8); break;
      }
      case 'altar':
        shadow(c, x, y, 30, 8); rr(c, x - 26, y - 22, 52, 22, 4, '#B5A784'); rr(c, x - 30, y - 28, 60, 8, 3, '#C9BB97');
        if (!S.has('sunStone') && !S.flags.sunStone) { c.fillStyle = 'rgba(255,200,60,' + (0.3 + 0.2 * Math.sin(t * 3)).toFixed(2) + ')'; circle(c, x, y - 40, 22); ell(c, x, y - 38, 9, 9, '#FFC93C'); ell(c, x - 3, y - 41, 3, 3, '#FFF1B8'); }
        break;
      case 'npc':
        if (o.npc === 'guardian') { if (S.chapter >= 4) drawGuardian(c, x, y, t); break; }
        if (o.npc === 'rosa' && S.flags.sailed) break;
        drawPerson(c, x, y, t, Object.assign({ dir: 'down', moving: false }, LOOKS[o.npc]));
        if (S.npcHasQuest(o.npc)) { const b = Math.sin(t * 4) * 3; rr(c, x - 10, y - 74 + b, 20, 20, 10, '#007AFF'); c.fillStyle = '#fff'; c.font = '700 15px -apple-system,Segoe UI,sans-serif'; c.textAlign = 'center'; c.fillText('!', x, y - 59 + b); }
        break;
      case 'stump': break;
    }
  }
  function drawCrystal(c, x, y, s, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 7 * s, y); c.lineTo(x - 5 * s, y - 18 * s); c.lineTo(x, y - 26 * s); c.lineTo(x + 5 * s, y - 18 * s); c.lineTo(x + 7 * s, y); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x - 5 * s, y - 18 * s); c.lineTo(x, y - 26 * s); c.lineTo(x - 1 * s, y - 4 * s); c.closePath(); c.fill();
  }
  function drawFlame(c, x, y, t, s) {
    const f = Math.sin(t * 12) * 2;
    c.fillStyle = 'rgba(255,170,60,.25)'; circle(c, x, y - 6 * s, 22 * s);
    c.fillStyle = '#FF7A1A'; c.beginPath(); c.moveTo(x - 9 * s, y); c.quadraticCurveTo(x - 10 * s, y - 14 * s, x + f, y - 26 * s); c.quadraticCurveTo(x + 10 * s, y - 14 * s, x + 9 * s, y); c.closePath(); c.fill();
    c.fillStyle = '#FFD23F'; c.beginPath(); c.moveTo(x - 5 * s, y); c.quadraticCurveTo(x - 5 * s, y - 9 * s, x - f * 0.5, y - 16 * s); c.quadraticCurveTo(x + 5 * s, y - 9 * s, x + 5 * s, y); c.closePath(); c.fill();
  }
  function drawGate(c, o, x, y, t, S) {
    const open = S.gateOpen(o.gate);
    switch (o.gate) {
      case 'fallenTree':
        if (open) { ell(c, x - 60, y - 6, 10, 7, '#8A5A33'); ell(c, x - 60, y - 7, 7, 4, '#C79A63'); ell(c, x + 62, y - 4, 10, 7, '#8A5A33'); break; }
        shadow(c, x, y, 70, 10);
        rr(c, x - 66, y - 26, 132, 22, 11, '#7B5230'); c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x - 60, y - 14, 120, 3);
        ell(c, x + 64, y - 15, 9, 11, '#C79A63'); ell(c, x + 64, y - 15, 5, 6, '#A27848');
        ell(c, x - 70, y - 26, 24, 18, '#3A8E44'); ell(c, x - 56, y - 36, 18, 14, '#47A34F'); break;
      case 'bridge':
        if (open) break;
        c.fillStyle = '#6B4A2B'; [[-44, -32], [44, -32], [-44, 50], [44, 50]].forEach(function (p) { rr(c, x + p[0] - 4, y + p[1] - 20, 8, 24, 2, '#6B4A2B'); });
        c.fillStyle = '#B07C4B'; c.fillRect(x - 40, y - 34, 26, 7); c.fillRect(x + 16, y + 40, 22, 7); break;
      case 'boulders':
        if (open) { ell(c, x - 30, y, 7, 4, '#8E8E94'); ell(c, x + 26, y + 2, 6, 4, '#9A9AA0'); break; }
        drawRock(c, x - 26, y + 8, { big: false }); drawRock(c, x + 24, y + 8, { big: false }); drawRock(c, x, y + 4, { big: true }); break;
      case 'crackedWall':
        if (open) break;
        c.fillStyle = '#3F3850'; c.fillRect(x - 16, y - 70, 32, 70);
        c.strokeStyle = '#1F1B28'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 8, y - 66); c.lineTo(x + 2, y - 44); c.lineTo(x - 6, y - 26); c.lineTo(x + 6, y - 6); c.stroke(); break;
      case 'templeDoor':
      case 'innerDoor': {
        const gold = o.gate === 'innerDoor';
        if (open) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 48, y - 18, 96, 6); break; }
        rr(c, x - 48, y - 58, 96, 50, 4, gold ? '#C9A23A' : '#8C6B3E');
        c.strokeStyle = gold ? '#8C6514' : '#5E4526'; c.lineWidth = 3; c.strokeRect(x - 44, y - 54, 88, 42); c.beginPath(); c.moveTo(x, y - 54); c.lineTo(x, y - 12); c.stroke();
        c.fillStyle = gold ? '#FFE58A' : '#F2C230'; circle(c, x, y - 34, 7); break;
      }
    }
  }

  return { T, W, H, K, SOLID, tile, setTile, solidAt, objects, drawGround, drawWater, drawObject, drawPerson, drawFlame, LOOKS, hash, circle, ell, rr, shadow, drawChest };
})();
