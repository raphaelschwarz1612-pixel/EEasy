// Builds one dungeon floor: rooms, corridors, locked doors, secret rooms, monsters, chests and traps.
// Floors are generated from a seed, so a saved run can rebuild the same floor.

DX.T = { WALL: 0, FLOOR: 1, DOOR: 2, OPEN: 3, STAIRS: 4, CRACK: 5, SPIKES: 6, BOSSDOOR: 7, PORTAL: 8 };

DX.rng = function (seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
};

// Tries seeds one after another until the floor passes the layout checks (same seed = same floor).
DX.generate = function (seed, worldIdx, floorIdx) {
  for (let k = 0; k < 40; k++) {
    const g = DX.buildFloor((seed + k * 7919) >>> 0, worldIdx, floorIdx);
    if (g) return g;
  }
  throw new Error('No valid floor layout found');
};

DX.buildFloor = function (seed, worldIdx, floorIdx) {
  const T = DX.T;
  const R = DX.rng(seed);
  const ri = function (a, b) { return a + Math.floor(R() * (b - a + 1)); };
  const pick = function (arr) { return arr[Math.floor(R() * arr.length)]; };
  const isBossFloor = floorIdx === DX.FLOORS_PER_WORLD - 1;
  const W = 46, H = 36;
  const map = new Uint8Array(W * H);
  const idx = function (x, y) { return y * W + x; };
  const get = function (x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.WALL : map[idx(x, y)]; };
  const set = function (x, y, v) { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) map[idx(x, y)] = v; };

  // ---- rooms ----
  const rooms = [];
  function overlaps(r, m) {
    return rooms.some(function (o) { return r.x - m < o.x + o.w && r.x + r.w + m > o.x && r.y - m < o.y + o.h && r.y + r.h + m > o.y; });
  }
  if (isBossFloor) {
    const br = { x: ri(4, W - 18), y: ri(4, H - 15), w: 13, h: 10, boss: true };
    rooms.push(br);
  }
  const target = 9 + Math.min(floorIdx, 2);
  for (let tries = 0; tries < 400 && rooms.length < target; tries++) {
    const r = { x: ri(2, W - 12), y: ri(2, H - 10), w: ri(5, 9), h: ri(4, 7) };
    if (r.x + r.w >= W - 2 || r.y + r.h >= H - 2) continue;
    if (!overlaps(r, 3)) rooms.push(r);
  }
  rooms.forEach(function (r) { r.cx = r.x + Math.floor(r.w / 2); r.cy = r.y + Math.floor(r.h / 2); });

  // order rooms as a chain: start far from the exit, then always the nearest next room
  const exitRoom = isBossFloor ? rooms[0] : rooms.reduce(function (a, b) { return (b.cx + b.cy > a.cx + a.cy) ? b : a; });
  const others = rooms.filter(function (r) { return r !== exitRoom; });
  let start = others.reduce(function (a, b) {
    const da = Math.abs(a.cx - exitRoom.cx) + Math.abs(a.cy - exitRoom.cy);
    const db = Math.abs(b.cx - exitRoom.cx) + Math.abs(b.cy - exitRoom.cy);
    return db > da ? b : a;
  });
  const chain = [start];
  let rest = others.filter(function (r) { return r !== start; });
  while (rest.length) {
    const last = chain[chain.length - 1];
    rest.sort(function (a, b) { return (Math.abs(a.cx - last.cx) + Math.abs(a.cy - last.cy)) - (Math.abs(b.cx - last.cx) + Math.abs(b.cy - last.cy)); });
    chain.push(rest.shift());
  }
  chain.push(exitRoom);

  chain.forEach(function (r) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) set(x, y, T.FLOOR);
  });

  function corridor(a, b) {
    let x = a.cx, y = a.cy;
    const horizFirst = R() < 0.5;
    const stepX = function () { while (x !== b.cx) { set(x, y, get(x, y) || T.FLOOR); x += x < b.cx ? 1 : -1; } };
    const stepY = function () { while (y !== b.cy) { set(x, y, get(x, y) || T.FLOOR); y += y < b.cy ? 1 : -1; } };
    if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
  }
  for (let i = 0; i < chain.length - 1; i++) corridor(chain[i], chain[i + 1]);
  // a couple of extra loops between ordinary rooms make the map less linear
  for (let k = 0; k < 2; k++) {
    if (chain.length < 5) break;
    const a = ri(0, chain.length - 4), b = a + ri(2, 3);
    if (b < chain.length - 1) corridor(chain[a], chain[b]);
  }

  // locks every corridor entrance of a room with a door
  // Puts a door on every corridor entrance of a room. Refuses (false) when a corridor runs
  // along the room's wall, because that would make a row of doors.
  function lockRoom(r, doorTile) {
    const doors = [];
    for (let x = r.x; x < r.x + r.w; x++) {
      [[x, r.y - 1], [x, r.y + r.h]].forEach(function (p) { if (get(p[0], p[1]) === T.FLOOR) doors.push(p); });
    }
    for (let y = r.y; y < r.y + r.h; y++) {
      [[r.x - 1, y], [r.x + r.w, y]].forEach(function (p) { if (get(p[0], p[1]) === T.FLOOR) doors.push(p); });
    }
    // corners of the ring: a corridor that touches them would slip past the doors
    const corners = [[r.x - 1, r.y - 1], [r.x + r.w, r.y - 1], [r.x - 1, r.y + r.h], [r.x + r.w, r.y + r.h]];
    if (corners.some(function (p) { return get(p[0], p[1]) !== T.WALL; })) return false;
    if (!doors.length || doors.length > 3) return false;
    for (let i = 0; i < doors.length; i++) for (let j = i + 1; j < doors.length; j++) {
      if (Math.abs(doors[i][0] - doors[j][0]) + Math.abs(doors[i][1] - doors[j][1]) <= 1) return false;
    }
    doors.forEach(function (p) { set(p[0], p[1], doorTile); });
    return true;
  }

  // the exit is always behind a locked door
  if (!lockRoom(exitRoom, isBossFloor ? T.BOSSDOOR : T.DOOR)) return null;
  // one middle room with treasure is locked too (when its layout allows it)
  const mids = chain.slice(2, -1);
  for (let k = 0; k < mids.length; k++) {
    const r = mids[(k + seed) % mids.length];
    if (lockRoom(r, T.DOOR)) { r.locked = true; break; }
  }

  // ---- secret room next to a normal room, behind a cracked wall ----
  const secrets = [];
  function free(x0, y0, w, h) {
    for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || get(x, y) !== T.WALL) return false;
    }
    return true;
  }
  const secretTarget = 1 + (floorIdx > 0 ? 1 : 0);
  for (let tries = 0; tries < 80 && secrets.length < secretTarget; tries++) {
    const r = pick(chain.slice(1, -1));
    if (!r) break;
    const side = ri(0, 3);
    let sx, sy, cx, cy;
    if (side === 0) { cx = ri(r.x + 1, r.x + r.w - 2); cy = r.y - 1; sx = cx - 1; sy = cy - 3; }
    else if (side === 1) { cx = ri(r.x + 1, r.x + r.w - 2); cy = r.y + r.h; sx = cx - 1; sy = cy + 1; }
    else if (side === 2) { cy = ri(r.y + 1, r.y + r.h - 2); cx = r.x - 1; sx = cx - 3; sy = cy - 1; }
    else { cy = ri(r.y + 1, r.y + r.h - 2); cx = r.x + r.w; sx = cx + 1; sy = cy - 1; }
    if (get(cx, cy) !== T.WALL || !free(sx, sy, 3, 3)) continue;
    // the crack must not sit next to a corridor
    const n = [get(cx - 1, cy), get(cx + 1, cy), get(cx, cy - 1), get(cx, cy + 1)].filter(function (t) { return t !== T.WALL; }).length;
    if (n !== 1) continue;
    for (let y = sy; y < sy + 3; y++) for (let x = sx; x < sx + 3; x++) set(x, y, T.FLOOR);
    set(cx, cy, T.CRACK);
    secrets.push({ x: sx, y: sy, w: 3, h: 3, cx: sx + 1, cy: sy + 1, crack: [cx, cy], secret: true });
  }

  // ---- entities ----
  const occupied = {};
  const key = function (x, y) { return x + ',' + y; };
  const player = { x: start.cx, y: start.cy };
  occupied[key(player.x, player.y)] = true;
  function freeSpot(r, edge) {
    for (let t = 0; t < 40; t++) {
      const x = edge ? (R() < 0.5 ? r.x : r.x + r.w - 1) : ri(r.x, r.x + r.w - 1);
      const y = edge ? ri(r.y, r.y + r.h - 1) : ri(r.y, r.y + r.h - 1);
      if (get(x, y) !== T.FLOOR || occupied[key(x, y)]) continue;
      // a chest must never block a way into the room
      if (edge && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(function (o) {
        const nx = x + o[0], ny = y + o[1];
        const inside = nx >= r.x && ny >= r.y && nx < r.x + r.w && ny < r.y + r.h;
        return !inside && get(nx, ny) !== T.WALL;
      })) continue;
      occupied[key(x, y)] = true; return { x: x, y: y };
    }
    return null;
  }

  const world = DX.WORLDS[worldIdx];
  const monsters = [];
  const chests = [];
  const items = [];
  const spikes = [];

  if (isBossFloor) {
    exitRoom.boss = true;
    occupied[key(exitRoom.cx, exitRoom.cy)] = true;
  } else {
    set(exitRoom.cx, exitRoom.cy, T.STAIRS);
    occupied[key(exitRoom.cx, exitRoom.cy)] = true;
  }

  chain.forEach(function (r, i) {
    if (r === start) return;
    const count = r === exitRoom ? (isBossFloor ? 0 : 1) : ri(1, 2) + (floorIdx > 0 && R() < 0.5 ? 1 : 0);
    for (let m = 0; m < count; m++) {
      const p = freeSpot(r);
      if (!p) continue;
      const types = world.monsters;
      const type = R() < 0.2 + floorIdx * 0.2 ? types[2] : types[ri(0, 1)];
      monsters.push({ type: type, x: p.x, y: p.y, home: { x: r.cx, y: r.cy } });
    }
    if (r.locked || (r !== exitRoom && R() < 0.45)) {
      const p = freeSpot(r, true);
      if (p) chests.push({ x: p.x, y: p.y, kind: r.locked ? 'gold' : 'wood' });
    }
    if (r !== exitRoom && R() < 0.5) {
      const p = freeSpot(r);
      if (p) items.push({ x: p.x, y: p.y, kind: R() < 0.3 ? 'potion' : 'gold', amount: ri(4, 10) + worldIdx * 4 });
    }
    // spike traps in some rooms
    if (r !== exitRoom && i > 1 && R() < 0.45) {
      const p = freeSpot(r);
      if (p) {
        const horiz = R() < 0.5;
        for (let s = 0; s < 3; s++) {
          const x = p.x + (horiz ? s : 0), y = p.y + (horiz ? 0 : s);
          if (get(x, y) === T.FLOOR && !occupied[key(x, y)] && !(x === r.cx && y === r.cy)) { set(x, y, T.SPIKES); spikes.push({ x: x, y: y, phase: s * 0.33 + R() * 0.2 }); occupied[key(x, y)] = true; }
        }
      }
    }
  });
  secrets.forEach(function (s) {
    chests.push({ x: s.cx, y: s.cy, kind: 'secret' });
    occupied[key(s.cx, s.cy)] = true;
    items.push({ x: s.x, y: s.y + 2, kind: 'gold', amount: 20 + worldIdx * 10 });
  });

  // ---- decoration: torches on front walls, floor details ----
  const torches = [];
  const decor = [];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (get(x, y) === T.WALL && get(x, y + 1) === T.FLOOR && get(x - 1, y) === T.WALL && get(x + 1, y) === T.WALL && R() < 0.14) torches.push({ x: x, y: y, f: R() * 10 });
    if (get(x, y) === T.FLOOR && !occupied[key(x, y)] && R() < 0.05) decor.push({ x: x, y: y, v: ri(0, 3) });
  }

  return {
    W: W, H: H, map: map, get: get, set: set, rooms: chain, secrets: secrets, start: start, exitRoom: exitRoom, isBossFloor: isBossFloor,
    player: player, monsters: monsters, chests: chests, items: items, spikes: spikes, torches: torches, decor: decor,
    boss: isBossFloor ? { type: world.boss, x: exitRoom.cx, y: exitRoom.cy - 1 } : null
  };
};
