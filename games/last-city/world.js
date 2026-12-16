// Last City – the game world: collisions, player, zombies, people, searching, the safehouse and the missions.
(function (LC) {
  'use strict';
  const D = LC.D, T = LC.T;

  // ---------- game state ----------
  const G = LC.G = {
    save: null,
    player: null,
    zombies: [],
    npcs: {},
    pickups: [],
    particles: [],
    floaters: [],
    effects: [],
    night: null,
    running: false,
    time: 0,
    shake: 0,
    persistT: 0,
    spawnT: 0,
    towerT: 0,
    msgT: 0
  };

  const DIFF = {
    easy: { zhp: 0.8, zdmg: 0.55, pdmg: 1.2, cap: -2 },
    normal: { zhp: 1, zdmg: 1, pdmg: 1, cap: 0 },
    hard: { zhp: 1.25, zdmg: 1.4, pdmg: 0.9, cap: 3 }
  };
  LC.diff = function () { return DIFF[(G.save && G.save.diff) || 'normal']; };

  LC.newSave = function (diff) {
    return {
      v: 1, diff: diff || 'normal', mission: 0, obj: 0, od: {}, introSeen: -1, marker: false,
      pos: { x: 6 * T, y: 43.6 * T }, hp: 100, energy: 100, inv: {}, weapon: null,
      built: {}, gates: {}, npc: { maya: 'start' }, npcPos: {}, taken: { p: {}, c: {}, k: {}, g: 0 },
      day: 1, dayT: 0, skills: { str: 0, tough: 0, speed: 0 }, spent: 0, gxp: 0, focus: 0,
      kills: 0, right: 0, wrong: 0, nights: 0, done: false, checkpoint: 'home', time: 0, started: Date.now()
    };
  };

  // ---------- inventory, XP and coins ----------
  LC.count = function (id) { return (G.save.inv[id] || 0); };
  LC.has = function (cost) { return Object.keys(cost).every(function (k) { return LC.count(k) >= cost[k]; }); };
  LC.give = function (id, n) {
    n = n || 1;
    const it = D.ITEMS[id];
    if (it && it.kind === 'weapon') {
      G.save.inv[id] = (G.save.inv[id] || 0) + n;
      const cur = G.save.weapon ? D.ITEMS[G.save.weapon] : D.FISTS;
      if (!G.save.weapon || it.dmg > cur.dmg) G.save.weapon = id;
    } else {
      G.save.inv[id] = (G.save.inv[id] || 0) + n;
    }
    LC.Missions.checkCollect();
  };
  LC.take = function (id, n) {
    n = n || 1;
    G.save.inv[id] = Math.max(0, (G.save.inv[id] || 0) - n);
    if (!G.save.inv[id]) {
      delete G.save.inv[id];
      if (G.save.weapon === id) {
        G.save.weapon = null;
        let best = null;
        Object.keys(G.save.inv).forEach(function (k) { const it = D.ITEMS[k]; if (it && it.kind === 'weapon' && (!best || it.dmg > D.ITEMS[best].dmg)) best = k; });
        G.save.weapon = best;
      }
    }
  };
  LC.pay = function (cost) { Object.keys(cost).forEach(function (k) { LC.take(k, cost[k]); }); };
  LC.weapon = function () { return G.save.weapon ? D.ITEMS[G.save.weapon] : D.FISTS; };
  LC.level = function () { return 1 + Math.floor(G.save.gxp / 100); };
  LC.skillPoints = function () { return LC.level() - 1 - G.save.spent; };
  LC.maxHp = function () { return 100 + G.save.skills.tough * 15; };

  LC.addXP = function (n, where) {
    if (!n) return;
    const before = LC.level();
    LC.Profile.p.xp += n;
    G.save.gxp += n;
    if (where !== false) LC.floatText('+' + n + ' XP', '#007AFF', where);
    if (LC.level() > before) {
      LC.Sound.play('level');
      LC.UI.toast('Level ' + LC.level() + '! You can improve a skill in your bag.', 'good');
    }
    LC.UI.hud();
  };
  LC.addCoins = function (n, where) {
    if (!n) return;
    LC.Profile.p.coins = Math.max(0, LC.Profile.p.coins + n);
    if (n > 0 && where !== false) { LC.floatText('+' + n + ' coins', '#C77C02', where); LC.Sound.play('coin'); }
    LC.UI.hud();
  };
  LC.addFocus = function (n) {
    G.save.focus = LC.clamp(G.save.focus + n, 0, 5);
    LC.UI.hud();
  };

  LC.persist = function (force) {
    if (!G.save) return;
    const p = G.player;
    if (p) { G.save.pos = { x: Math.round(p.x), y: Math.round(p.y) }; G.save.hp = Math.round(p.hp); G.save.energy = Math.round(p.energy * 10) / 10; }
    Object.keys(G.npcs).forEach(function (id) {
      const n = G.npcs[id];
      if (G.save.npc[id] === 'follow') G.save.npcPos[id] = { x: Math.round(n.x), y: Math.round(n.y) };
    });
    LC.Profile.p.games.lastCity = G.save;
    G.persistT = 0;
    LC.Profile.save();
  };

  // ---------- static world and collisions ----------
  const W = LC.World = { solids: [], spawnPoints: [], dynamic: [], zdynamic: [], dirty: true };
  function R(x, y, w, h, kind, ref) { return { x: x * T, y: y * T, w: w * T, h: h * T, kind: kind, ref: ref }; }

  W.propBox = function (p) {
    switch (p.t) {
      case 'car': return p.dir === 'v' ? R(p.x, p.y, 1.3, 2.6) : R(p.x, p.y, 2.6, 1.3);
      case 'police': return R(p.x, p.y, 2.6, 1.3);
      case 'ambulance': return R(p.x, p.y, 3, 1.4);
      case 'truck': return R(p.x, p.y, 1.6, 3.8);
      case 'bus': return R(p.x, p.y, 7, 2.1);
      case 'busstop': return R(p.x, p.y, 3, 0.9);
      case 'tree': return R(p.x - 0.3, p.y - 0.3, 0.6, 0.6);
      case 'bin': return R(p.x - 0.3, p.y - 0.3, 0.6, 0.6);
      case 'bench': return R(p.x - 0.7, p.y - 0.25, 1.4, 0.5);
      case 'lamp': return R(p.x - 0.15, p.y - 0.15, 0.3, 0.3);
      case 'hydrant': return R(p.x - 0.2, p.y - 0.2, 0.4, 0.4);
      case 'pond': return R(p.x, p.y, p.w, p.h);
      case 'tower': return R(p.x + 0.6, p.y + 2.2, p.w - 1.2, p.h - 2.2);
      case 'pump': return R(p.x - 0.5, p.y - 0.4, 1, 0.8);
      default: return null;
    }
  };

  W.build = function () {
    const s = [];
    s.push(R(-1, -1, D.W + 2, 1), R(-1, D.H, D.W + 2, 1), R(-1, 0, 1, D.H), R(D.W, 0, 1, D.H));
    D.BUILDINGS.forEach(function (b) { s.push(R(b.x, b.y, b.w, b.h, 'building', b)); });
    D.FENCES.forEach(function (f) { s.push(R(f.x, f.y, f.w, f.h, 'fence')); });
    D.PROPS.forEach(function (p) { const r = W.propBox(p); if (r) { r.kind = 'prop'; r.ref = p; s.push(r); } });
    const B = D.BASE;
    s.push(R(B.bench.x, B.bench.y, B.bench.w, B.bench.h, 'bench'));
    s.push(R(B.radio.x - 0.6, B.radio.y - 0.35, 1.2, 0.7, 'radio'));
    s.push(R(B.bell.x - 0.15, B.bell.y - 0.15, 0.3, 0.3, 'bell'));
    W.solids = s;
    // door positions
    D.BUILDINGS.forEach(function (b) {
      b.door = b.side === 'b' ? { x: (b.x + b.w / 2) * T, y: (b.y + b.h + 0.5) * T } : { x: (b.x + b.w / 2) * T, y: (b.y - 0.5) * T };
    });
    // places where zombies can appear
    const pts = [];
    for (let y = 1; y < D.H - 1; y += 1.5) {
      for (let x = 1; x < D.W - 1; x += 1.5) {
        const p = { x: x * T, y: y * T, r: 14 };
        if (!W.blocked(p, s) && !W.inBase(p)) pts.push({ x: p.x, y: p.y, d: W.districtAt(p.x, p.y) });
      }
    }
    W.spawnPoints = pts;
    W.dirty = true;
  };

  W.inBase = function (p) {
    const z = D.BASE.zone;
    return p.x > z.x * T && p.x < (z.x + z.w) * T && p.y > z.y * T && p.y < (z.y + z.h) * T;
  };
  W.districtAt = function (x, y) {
    const tx = x / T, ty = y / T;
    const d = D.DISTRICTS.find(function (d) { return tx >= d.x && tx < d.x + d.w + 1 && ty >= d.y && ty < d.y + d.h + 1; });
    return d ? d.id : null;
  };
  W.districtOpen = function (id) {
    const g = G.save.gates;
    if (id === 'A') return true;
    if (id === 'B') return !!g.G1;
    if (id === 'C') return !!(g.G2 || g.G3);
    if (id === 'D') return !!g.G4;
    if (id === 'E') return !!(g.G5 || g.G6);
    return false;
  };

  function overlap(e, r) { return e.x + e.r > r.x && e.x - e.r < r.x + r.w && e.y + e.r * 0.6 > r.y && e.y - e.r * 0.6 < r.y + r.h; }
  W.blocked = function (e, list) {
    for (let i = 0; i < list.length; i++) if (overlap(e, list[i])) return list[i];
    return null;
  };

  // gates, built structures and barricades change during the game
  W.refreshDynamic = function () {
    const dyn = [];
    D.GATES.forEach(function (g) { if (!G.save.gates[g.id]) dyn.push(R(g.x, g.y, g.w, g.h, 'gate', g)); });
    const st = D.BASE.structures;
    ['beds', 'infirmary', 'workshop', 'garden', 'watchtower'].forEach(function (k) {
      if (G.save.built[k]) { const s = st[k]; dyn.push(R(s.x, s.y, s.w, s.h, 'structure', k)); }
    });
    W.dynamic = dyn;
    W.dirty = false;
  };
  W.colliders = function (zombie) {
    if (W.dirty) W.refreshDynamic();
    let list = W.solids.concat(W.dynamic);
    if (zombie && G.save.built.barricades) list = list.concat(LC.Base.barricades.filter(function (b) { return b.hp > 0; }));
    return list;
  };

  // Moves an entity and slides along walls. Returns the last thing it bumped into.
  W.move = function (e, dx, dy, list) {
    let hit = null;
    if (dx) {
      e.x += dx;
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (overlap(e, r)) { e.x = dx > 0 ? r.x - e.r - 0.01 : r.x + r.w + e.r + 0.01; hit = r; }
      }
    }
    if (dy) {
      e.y += dy;
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (overlap(e, r)) { e.y = dy > 0 ? r.y - e.r * 0.6 - 0.01 : r.y + r.h + e.r * 0.6 + 0.01; hit = r; }
      }
    }
    return hit;
  };

  // ---------- effects ----------
  LC.floatText = function (text, color, where) {
    const p = where && where.x !== undefined ? where : G.player;
    if (!p) return;
    const stack = G.floaters.filter(function (f) { return f.t < 0.4; }).length;
    G.floaters.push({ x: p.x, y: p.y - 46 - stack * 16, text: text, color: color || '#1C1C1E', t: 0, life: 1.4 });
  };
  LC.puff = function (x, y, n, color, big) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = LC.rand(20, big ? 120 : 60);
      G.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, r: LC.rand(big ? 8 : 3, big ? 16 : 7), t: 0, life: LC.rand(0.4, 0.8), color: color || 'rgba(235,235,225,', kind: 'puff' });
    }
  };
  LC.stars = function (x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = LC.rand(60, 160);
      G.particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: LC.rand(3, 5), t: 0, life: 0.35, color: '#FFD60A', kind: 'star' });
    }
  };

  // ---------- player ----------
  LC.makePlayer = function () {
    const s = G.save;
    G.player = { x: s.pos.x, y: s.pos.y, r: 13, dx: 0, dy: 1, hp: Math.min(s.hp, LC.maxHp()), energy: s.energy, atkT: 0, swingT: 0, spinT: 0, hurtT: 0, walkT: 0, moving: false, hungryT: 0 };
    if (W.blocked(G.player, W.colliders(false))) LC.respawn(true);
  };
  LC.checkpoint = function () {
    return G.save.checkpoint === 'base' ? { x: 54.6 * T, y: 52.2 * T } : { x: 6 * T, y: 43.6 * T };
  };
  LC.respawn = function (quiet) {
    const c = LC.checkpoint();
    const p = G.player;
    p.x = c.x; p.y = c.y; p.hurtT = 1.5;
    if (!quiet) { p.hp = Math.round(LC.maxHp() * 0.6); p.energy = Math.max(p.energy, 40); }
    Object.keys(G.npcs).forEach(function (id) { if (G.save.npc[id] === 'follow') { G.npcs[id].x = p.x - 20; G.npcs[id].y = p.y + 10; } });
    G.zombies = G.zombies.filter(function (z) { return z.quest || LC.dist(z, p) > 8 * T; });
  };

  LC.updatePlayer = function (dt, input) {
    const p = G.player;
    let mx = input.x, my = input.y;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    p.moving = len > 0.15;
    const speed = (170 + G.save.skills.speed * 12) * (p.energy <= 0 ? 0.75 : 1);
    if (p.moving) {
      p.dx = mx; p.dy = my;
      W.move(p, mx * speed * dt, my * speed * dt, W.colliders(false));
      p.walkT += dt * 10 * Math.min(1, len);
    }
    p.atkT = Math.max(0, p.atkT - dt);
    p.swingT = Math.max(0, p.swingT - dt);
    p.spinT = Math.max(0, p.spinT - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    // energy: slowly goes down, at zero you start losing health
    p.energy = Math.max(0, p.energy - dt / 9);
    if (p.energy <= 0) {
      p.hungryT += dt;
      if (p.hungryT > 2.5) { p.hungryT = 0; LC.hurtPlayer(2, true); }
    }
    // pick up things on the street
    for (let i = G.pickups.length - 1; i >= 0; i--) {
      const it = G.pickups[i];
      if (Math.abs(it.x - p.x) < 26 && Math.abs(it.y - p.y) < 26) {
        LC.give(it.item, 1);
        G.save.taken.p[it.idx] = G.save.day;
        G.pickups.splice(i, 1);
        LC.Sound.play('pickup');
        LC.floatText('+1 ' + D.ITEMS[it.item].name, '#1E7B34');
        LC.UI.hud();
      }
    }
  };

  LC.hurtPlayer = function (dmg, silent) {
    const p = G.player;
    if (!silent && p.hurtT > 0) return;
    p.hp -= dmg;
    if (!silent) { p.hurtT = 0.55; G.shake = 6; LC.Sound.play('hurt'); }
    LC.UI.hud();
    if (p.hp <= 0) {
      p.hp = 0;
      if (G.night) LC.Night.fail('You were knocked out.');
      else LC.UI.knockedOut();
    }
  };

  LC.attack = function () {
    const p = G.player;
    if (!p || p.atkT > 0 || !G.running) return;
    const wpn = LC.weapon();
    p.atkT = wpn.rate;
    p.swingT = 0.22;
    LC.Sound.play('swing');
    // aim at the closest zombie in reach
    let best = null, bd = wpn.reach + 40;
    G.zombies.forEach(function (z) { const d = LC.dist(p, z); if (d < bd) { bd = d; best = z; } });
    if (best) { const d = Math.max(1, bd); p.dx = (best.x - p.x) / d; p.dy = (best.y - p.y) / d; }
    const ang = Math.atan2(p.dy, p.dx);
    const dmg = LC.playerDamage();
    let hits = 0;
    G.zombies.slice().forEach(function (z) {
      const d = LC.dist(p, z);
      if (d > wpn.reach + z.r) return;
      let da = Math.abs(Math.atan2(z.y - p.y, z.x - p.x) - ang);
      if (da > Math.PI) da = Math.PI * 2 - da;
      if (da < 1.3 || d < z.r + 10) { LC.hitZombie(z, dmg, 240); hits++; }
    });
    // barricades are not hit by you; crates/doors are handled by interact
    if (hits) LC.Sound.play('hit');
  };
  LC.playerDamage = function () {
    return LC.weapon().dmg * (1 + 0.15 * G.save.skills.str) * (1 + 0.08 * G.save.focus) * LC.diff().pdmg;
  };
  LC.power = function () {
    const p = G.player;
    if (!p || !G.running) return;
    if (G.save.focus < 3) { LC.UI.toast('Answer English questions correctly to fill your focus. You need 3 points.', 'info'); return; }
    G.save.focus -= 3;
    p.spinT = 0.5; p.atkT = 0.4;
    LC.Sound.play('power');
    G.effects.push({ kind: 'ring', x: p.x, y: p.y, t: 0, life: 0.45 });
    const dmg = LC.playerDamage() * 3;
    G.zombies.slice().forEach(function (z) { if (LC.dist(p, z) < 110 + z.r) LC.hitZombie(z, dmg, 520); });
    LC.UI.hud();
  };

  // ---------- zombies ----------
  const ZTYPES = {
    walker: { hp: 3, speed: 52, dmg: 8, r: 14, skin: ['#8BC34A', '#9CCC65', '#7CB342'] },
    runner: { hp: 2, speed: 108, dmg: 6, r: 12, skin: ['#4DB6AC', '#80CBC4'] },
    brute: { hp: 10, speed: 38, dmg: 16, r: 20, skin: ['#689F38', '#558B2F'] }
  };
  const SHIRTS = ['#5E81AC', '#BF616A', '#D08770', '#A3BE8C', '#B48EAD', '#EBCB8B', '#88C0D0', '#E5E9F0', '#4C566A'];
  LC.spawnZombie = function (type, x, y, opts) {
    const t = ZTYPES[type] || ZTYPES.walker;
    const df = LC.diff();
    const z = Object.assign({
      type: type, x: x, y: y, r: t.r, hp: t.hp * df.zhp, maxHp: t.hp * df.zhp, speed: t.speed * LC.rand(0.9, 1.1), dmg: t.dmg * df.zdmg,
      state: 'wander', tx: x, ty: y, wanderT: 0, atkT: 0.5, hurtT: 0, kx: 0, ky: 0, wob: Math.random() * 6, stuckT: 0, side: 0, sideT: 0,
      skin: LC.pick(t.skin), shirt: LC.pick(SHIRTS), pants: LC.pick(['#3B4252', '#4C566A', '#5D4037', '#37474F']), groanT: LC.rand(3, 9), spawnT: 0
    }, opts || {});
    const list = W.colliders(true);
    let tries = 0;
    while (W.blocked(z, list) && tries < 12) { z.x = x + LC.rand(-40, 40); z.y = y + LC.rand(-40, 40); tries++; }
    G.zombies.push(z);
    return z;
  };

  LC.hitZombie = function (z, dmg, knock) {
    z.hp -= dmg;
    z.hurtT = 0.2;
    const d = Math.max(1, LC.dist(G.player, z));
    z.kx = (z.x - G.player.x) / d * knock * (z.type === 'brute' ? 0.4 : 1);
    z.ky = (z.y - G.player.y) / d * knock * (z.type === 'brute' ? 0.4 : 1);
    z.state = 'chase';
    LC.stars(z.x, z.y - 20, 4);
    if (z.hp <= 0) LC.killZombie(z);
  };

  LC.killZombie = function (z) {
    const i = G.zombies.indexOf(z);
    if (i < 0) return;
    G.zombies.splice(i, 1);
    LC.puff(z.x, z.y - 14, z.type === 'brute' ? 16 : 10, 'rgba(225,235,215,', true);
    LC.Sound.play('poof');
    G.save.kills++;
    LC.addCoins(z.type === 'brute' ? 5 : 1, z);
    if (z.quest) LC.Missions.onKill(z);
  };

  LC.updateZombies = function (dt) {
    const p = G.player;
    const list = W.colliders(true);
    const night = G.night;
    G.zombies.forEach(function (z) {
      z.wob += dt * (z.type === 'runner' ? 12 : 6);
      z.hurtT = Math.max(0, z.hurtT - dt);
      z.atkT = Math.max(0, z.atkT - dt);
      z.spawnT += dt;
      // knockback
      if (z.kx || z.ky) {
        W.move(z, z.kx * dt, z.ky * dt, list);
        z.kx *= Math.pow(0.0005, dt); z.ky *= Math.pow(0.0005, dt);
        if (Math.abs(z.kx) + Math.abs(z.ky) < 5) { z.kx = 0; z.ky = 0; }
      }
      const dp = LC.dist(z, p);
      let tx, ty, speed = z.speed;
      if (z.night) {
        // night attackers walk to the fire station door unless you are close
        if (dp < 5 * T) { tx = p.x; ty = p.y; } else { tx = D.BASE.door.x; ty = D.BASE.door.y; }
      } else {
        const aggro = z.quest ? 9 * T : 6.5 * T;
        if (z.state !== 'chase' && dp < aggro && !LC.UI.modalOpen()) { z.state = 'chase'; }
        if (z.state === 'chase' && dp > 13 * T) z.state = 'wander';
        if (z.state === 'chase') { tx = p.x; ty = p.y; }
        else {
          z.wanderT -= dt;
          if (z.wanderT <= 0) { z.wanderT = LC.rand(2, 4); z.tx = z.x + LC.rand(-90, 90); z.ty = z.y + LC.rand(-90, 90); }
          tx = z.tx; ty = z.ty; speed *= 0.35;
        }
      }
      const dx = tx - z.x, dy = ty - z.y, d = Math.hypot(dx, dy);
      const reach = z.r + p.r + 6;
      const target = (tx === p.x && ty === p.y);
      if (target && d < reach) {
        if (z.atkT <= 0 && !LC.UI.modalOpen()) { z.atkT = 0.9; z.lunge = 0.2; LC.hurtPlayer(z.dmg); }
      } else if (d > 4) {
        let ux = dx / d, uy = dy / d;
        if (z.sideT > 0) { z.sideT -= dt; const sx = -uy * z.side, sy = ux * z.side; ux = ux * 0.3 + sx; uy = uy * 0.3 + sy; }
        const ox = z.x, oy = z.y;
        const hit = W.move(z, ux * speed * dt, uy * speed * dt, list);
        const moved = Math.hypot(z.x - ox, z.y - oy);
        if (hit && hit.kind === 'barricade') {
          if (z.atkT <= 0) { z.atkT = 1; z.lunge = 0.2; LC.Base.hitBarricade(hit, z.dmg); }
        } else if (moved < speed * dt * 0.3) {
          z.stuckT += dt;
          if (z.stuckT > 0.4) { z.stuckT = 0; z.side = Math.random() < 0.5 ? -1 : 1; z.sideT = 0.7; }
        } else z.stuckT = 0;
        if (z.night && Math.hypot(z.x - D.BASE.door.x, z.y - D.BASE.door.y) < T * 1.1 && z.atkT <= 0) {
          z.atkT = 1; z.lunge = 0.2; LC.Night.hitDoor(z.dmg);
        }
      }
      z.lunge = Math.max(0, (z.lunge || 0) - dt);
      z.groanT -= dt;
      if (z.groanT <= 0) { z.groanT = LC.rand(5, 12); if (dp < 7 * T) LC.Sound.play('groan'); }
    });
    // keep zombies from standing inside each other
    const zs = G.zombies;
    for (let i = 0; i < zs.length; i++) {
      for (let j = i + 1; j < zs.length; j++) {
        const a = zs[i], b = zs[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
        if (d > 0 && d < min) {
          const push = (min - d) / 2;
          W.move(a, -dx / d * push, -dy / d * push, list);
          W.move(b, dx / d * push, dy / d * push, list);
        }
      }
    }
  };

  // Zombies appear in the parts of the city you can reach, but never right next to you.
  LC.ambientSpawns = function (dt) {
    if (G.night) return;
    G.spawnT -= dt;
    // remove far away ones
    G.zombies = G.zombies.filter(function (z) { return z.quest || z.night || LC.dist(z, G.player) < 30 * T; });
    if (G.spawnT > 0) return;
    G.spawnT = 2.5;
    const ch = LC.Missions.chapter();
    const cap = Math.max(3, 4 + ch * 2 + LC.diff().cap);
    const ambient = G.zombies.filter(function (z) { return !z.quest && !z.night; }).length;
    if (ambient >= cap) return;
    const p = G.player;
    const cands = W.spawnPoints.filter(function (s) {
      if (!s.d || !W.districtOpen(s.d)) return false;
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      return d > 11 * T && d < 22 * T;
    });
    if (!cands.length) return;
    const s = LC.pick(cands);
    const r = Math.random();
    const type = ch >= 3 && r < 0.08 ? 'brute' : r < 0.3 ? 'runner' : 'walker';
    LC.spawnZombie(type, s.x, s.y);
  };

  // ---------- people ----------
  LC.makeNpcs = function () {
    G.npcs = {};
    Object.keys(D.NPCS).forEach(function (id) {
      const def = D.NPCS[id];
      if (def.hidden) return;
      const st = G.save.npc[id];
      if (!st) return;
      let pos;
      if (st === 'base') pos = D.BASE.spots[id];
      else if (st === 'follow' && G.save.npcPos[id]) pos = { x: G.save.npcPos[id].x / T, y: G.save.npcPos[id].y / T };
      else if (st === 'follow') pos = { x: G.player.x / T - 0.6, y: G.player.y / T + 0.4 };
      else pos = def.start;
      G.npcs[id] = { id: id, def: def, x: pos.x * T, y: pos.y * T, r: 12, walkT: 0, dx: 0, dy: 1, moving: false };
    });
  };
  LC.setNpc = function (id, state) {
    G.save.npc[id] = state;
    if (state === 'follow' && G.npcs[id]) return;
    if (state === 'follow') G.save.npcPos[id] = { x: G.player.x - 24, y: G.player.y + 10 };
    LC.makeNpcs();
  };
  LC.updateNpcs = function (dt) {
    const p = G.player;
    const list = W.colliders(false);
    Object.keys(G.npcs).forEach(function (id) {
      const n = G.npcs[id];
      n.moving = false;
      if (G.save.npc[id] === 'follow') {
        const d = LC.dist(n, p);
        if (d > 14 * T) { n.x = p.x - p.dx * 30; n.y = p.y - p.dy * 30; return; }
        if (d > 44) {
          const ux = (p.x - n.x) / d, uy = (p.y - n.y) / d;
          W.move(n, ux * 175 * dt, uy * 175 * dt, list);
          n.dx = ux; n.dy = uy; n.moving = true; n.walkT += dt * 10;
        }
      } else {
        const d = LC.dist(n, p);
        if (d < 4 * T) { n.dx = (p.x - n.x) / Math.max(1, d); n.dy = (p.y - n.y) / Math.max(1, d); }
      }
    });
  };

  // ---------- street pickups, crates and the day cycle ----------
  LC.refreshPickups = function () {
    G.pickups = [];
    D.PICKUPS.forEach(function (it, i) {
      if (G.save.taken.p[i] === G.save.day) return;
      G.pickups.push({ idx: i, item: it.item, x: it.x * T, y: it.y * T, bob: Math.random() * 6 });
    });
  };
  LC.crateOpen = function (c) { return G.save.taken.k[c.id] === G.save.day; };
  LC.newDay = function (quiet) {
    G.save.day++;
    G.save.dayT = 0;
    LC.refreshPickups();
    if (!quiet) LC.UI.toast('A new day. Shops, crates and streets have new supplies.', 'info');
    LC.persist();
  };
  LC.updateDay = function (dt) {
    G.save.dayT += dt;
    G.save.time += dt;
    if (G.save.dayT > 420 && !G.night) LC.newDay();
  };

  // ---------- searching buildings ----------
  function roll(table, locked) {
    const t = D.LOOT[table] || D.LOOT.small;
    const out = [];
    const times = locked ? 2 : 1;
    for (let k = 0; k < times; k++) {
      const total = t.reduce(function (s, e) { return s + e[1]; }, 0);
      let r = Math.random() * total;
      for (let i = 0; i < t.length; i++) {
        r -= t[i][1];
        if (r <= 0) { out.push([t[i][0], LC.randi(t[i][2], t[i][3])]); break; }
      }
    }
    return out;
  }
  LC.containerKey = function (b, ri, ci) { return b.id + ':' + ri + ':' + ci; };
  LC.containerSearched = function (b, ri, ci) { return G.save.taken.c[LC.containerKey(b, ri, ci)] === G.save.day; };

  // Opens a container and returns what was inside.
  LC.openContainer = function (b, ri, ci) {
    const c = b.rooms[ri].containers[ci];
    const res = { items: [], coins: 0, rescue: null, mission: false };
    const m = LC.Missions.findHere(b.id, c.name);
    if (m) {
      res.mission = true;
      if (m.item) { res.items.push([m.item, 1]); }
      if (m.rescue) res.rescue = m.rescue;
    }
    if (!LC.containerSearched(b, ri, ci)) {
      const emptyChance = c.locked ? 0 : (m ? 0.5 : 0.18);
      if (Math.random() >= emptyChance) {
        roll(c.loot, c.locked).forEach(function (e) {
          if (e[0] === 'coins') res.coins += e[1]; else res.items.push(e);
        });
      }
      G.save.taken.c[LC.containerKey(b, ri, ci)] = G.save.day;
    }
    res.items.forEach(function (e) { LC.give(e[0], e[1]); });
    if (res.coins) LC.addCoins(res.coins, false);
    if (res.rescue) LC.Missions.onRescue(res.rescue, b);
    if (m && m.item) LC.Missions.onFound();
    // searching makes noise
    if (!G.night && b.id !== 'firestation' && Math.random() < (res.mission ? 0 : 0.12)) {
      const a = Math.random() * Math.PI * 2;
      LC.spawnZombie(Math.random() < 0.3 ? 'runner' : 'walker', b.door.x + Math.cos(a) * 4 * T, b.door.y + Math.abs(Math.sin(a)) * 3 * T * (b.side === 'b' ? 1 : -1));
      res.noise = true;
    }
    LC.persist();
    LC.UI.hud();
    return res;
  };

  // ---------- the safehouse ----------
  const Base = LC.Base = { barricades: [] };
  Base.init = function () {
    const max = Base.maxHp();
    Base.barricades = D.BASE.barricades.map(function (b, i) { return { x: b.x * T, y: b.y * T, w: b.w * T, h: b.h * T, kind: 'barricade', hp: max, max: max, i: i }; });
  };
  Base.maxHp = function () { return G.save.built.walls ? 120 : 60; };
  Base.repair = function () { const max = Base.maxHp(); Base.barricades.forEach(function (b) { b.hp = max; b.max = max; }); };
  Base.hitBarricade = function (b, dmg) {
    b.hp -= dmg;
    LC.puff(b.x + b.w / 2, b.y + b.h / 2, 4, 'rgba(183,121,62,', false);
    if (b.hp <= 0) { b.hp = 0; LC.Sound.play('hit'); }
  };
  Base.canBuild = function (k) {
    const s = D.STRUCTURES[k];
    if (G.save.built[k]) return { ok: false, why: 'Already built' };
    if (s.needs && !G.save.built[s.needs]) return { ok: false, why: 'Build ' + D.STRUCTURES[s.needs].name.toLowerCase() + ' first' };
    if (!LC.has(s.cost)) return { ok: false, why: 'Missing materials' };
    return { ok: true };
  };
  Base.build = function (k) {
    if (!Base.canBuild(k).ok) return false;
    LC.pay(D.STRUCTURES[k].cost);
    G.save.built[k] = true;
    W.dirty = true;
    if (k === 'barricades' || k === 'walls') Base.repair();
    LC.Sound.play('build');
    const s = D.BASE.structures[k];
    LC.puff(s ? (s.x + s.w / 2) * T : D.BASE.bench.x * T, s ? (s.y + s.h / 2) * T : D.BASE.bench.y * T, 12, 'rgba(230,220,200,', true);
    // don't trap the player inside the new building
    if (W.blocked(G.player, W.colliders(false))) { G.player.x = 54.6 * T; G.player.y = 52.4 * T; }
    LC.Missions.onBuild(k);
    LC.persist();
    return true;
  };
  Base.recipeState = function (r) {
    if (r.needs && !G.save.built[r.needs]) return { ok: false, why: 'Needs the ' + D.STRUCTURES[r.needs].name.toLowerCase() };
    if (!LC.has(r.cost)) return { ok: false, why: 'Missing materials' };
    return { ok: true };
  };
  Base.craft = function (r) {
    if (!Base.recipeState(r).ok) return false;
    LC.pay(r.cost);
    LC.give(r.makes, r.n);
    LC.Sound.play('build');
    LC.persist();
    return true;
  };

  // watchtower helper throws bricks at zombies near the base
  LC.updateTower = function (dt) {
    if (!G.save.built.watchtower) return;
    G.towerT -= dt;
    if (G.towerT > 0) return;
    G.towerT = G.night ? 2 : 3;
    const s = D.BASE.structures.watchtower;
    const tx = (s.x + s.w / 2) * T, ty = (s.y) * T;
    let best = null, bd = 9 * T;
    G.zombies.forEach(function (z) { const d = Math.hypot(z.x - tx, z.y - ty); if (d < bd) { bd = d; best = z; } });
    if (!best) return;
    G.effects.push({ kind: 'brick', x: tx, y: ty - 30, tx: best.x, ty: best.y - 14, t: 0, life: 0.35, target: best });
  };

  // ---------- the night attacks ----------
  const Night = LC.Night = {};
  Night.start = function (waves, practice) {
    if (G.night) return;
    G.zombies = G.zombies.filter(function (z) { return z.quest; });
    Base.repair();
    G.night = { waves: waves, wave: 0, queue: [], spawnT: 1.5, pause: 0, door: 100, practice: !!practice, announced: false };
    Night.queueWave();
    LC.Sound.play('bell');
    LC.UI.banner('Night ' + (G.save.nights + 1), 'Wave 1 of ' + waves.length + '. Protect the fire station door.');
    LC.UI.hud();
  };
  Night.queueWave = function () {
    const n = G.night, w = n.waves[n.wave];
    const q = [];
    Object.keys(w).forEach(function (t) { for (let i = 0; i < w[t]; i++) q.push(t); });
    n.queue = LC.shuffle(q);
  };
  Night.update = function (dt) {
    const n = G.night;
    if (!n) return;
    if (n.pause > 0) {
      n.pause -= dt;
      if (n.pause <= 0) { Night.queueWave(); LC.UI.banner('Wave ' + (n.wave + 1) + ' of ' + n.waves.length, 'Here they come!'); }
      return;
    }
    n.spawnT -= dt;
    if (n.queue.length && n.spawnT <= 0) {
      n.spawnT = LC.rand(0.9, 1.6);
      const s = LC.pick(D.BASE.spawns);
      LC.spawnZombie(n.queue.pop(), s.x * T + LC.rand(-30, 30), s.y * T + LC.rand(-30, 30), { night: true, state: 'chase' });
    }
    const alive = G.zombies.some(function (z) { return z.night; });
    if (!n.queue.length && !alive) {
      n.wave++;
      if (n.wave >= n.waves.length) Night.win();
      else { n.pause = 4; LC.UI.banner('Wave cleared', 'Get ready for the next wave.'); }
    }
  };
  Night.hitDoor = function (dmg) {
    const n = G.night;
    if (!n) return;
    n.door -= dmg * 0.6;
    G.shake = 4;
    LC.UI.hud();
    if (n.door <= 0) Night.fail('The zombies broke through the door.');
  };
  Night.end = function () {
    G.zombies = G.zombies.filter(function (z) { return !z.night; });
    G.night = null;
    Base.repair();
    LC.UI.hud();
  };
  Night.win = function () {
    const practice = G.night.practice;
    Night.end();
    G.save.nights++;
    G.player.energy = Math.max(G.player.energy, 50);
    LC.newDay(true);
    if (practice) {
      LC.addCoins(25);
      LC.UI.message('Morning', 'You defended the fire station. Everybody is safe. Maya gives you 25 coins from the supplies.');
    } else {
      LC.Missions.onDefendWin();
    }
  };
  Night.fail = function (why) {
    Night.end();
    const p = G.player;
    p.hp = LC.maxHp(); p.x = 54.6 * T; p.y = 52.4 * T; p.hurtT = 2;
    LC.UI.message('The night is not over', why + ' Your friends pulled you back inside. Repair, eat something and ring the bell again when you are ready.');
    LC.persist();
  };

  // ---------- things you can interact with ----------
  // Returns the closest action near the player: { label, icon, run }
  W.nearbyAction = function () {
    const p = G.player;
    if (!p) return null;
    let best = null, bd = Infinity;
    function offer(d, max, a) { if (d < max && d < bd) { bd = d; best = a; } }
    Object.keys(G.npcs).forEach(function (id) {
      const n = G.npcs[id];
      offer(LC.dist(p, n), 52, { label: 'Talk to ' + n.def.name, icon: 'chat', run: function () { LC.Missions.talk(id); } });
    });
    D.BUILDINGS.forEach(function (b) {
      if (!W.districtOpen(b.district)) return;
      offer(Math.hypot(b.door.x - p.x, b.door.y - p.y), 44, { label: 'Search ' + b.name, icon: 'search', run: function () { LC.UI.search(b); } });
    });
    D.CRATES.forEach(function (c) {
      if (LC.crateOpen(c)) return;
      offer(Math.hypot(c.x * T - p.x, c.y * T - p.y), 48, { label: 'Open supply crate', icon: 'lock', run: function () { LC.UI.openCrate(c); } });
    });
    D.GATES.forEach(function (g) {
      if (G.save.gates[g.id]) return;
      const cx = Math.max(g.x * T, Math.min(p.x, (g.x + g.w) * T)), cy = Math.max(g.y * T, Math.min(p.y, (g.y + g.h) * T));
      offer(Math.hypot(cx - p.x, cy - p.y), 50, { label: 'Unlock the ' + g.name, icon: 'lock', run: function () { LC.UI.openGate(g); } });
    });
    const B = D.BASE;
    if (LC.Missions.baseOpen()) {
      offer(Math.hypot(B.bell.x * T - p.x, B.bell.y * T - p.y), 46, { label: G.night ? 'The night has started' : 'Ring the bell', icon: 'bell', run: function () { LC.Missions.ringBell(); } });
      offer(Math.hypot((B.bench.x + B.bench.w / 2) * T - p.x, (B.bench.y + B.bench.h) * T - p.y), 52, { label: 'Use the workbench', icon: 'hammer', run: function () { LC.UI.bag('build'); } });
      offer(Math.hypot(B.radio.x * T - p.x, (B.radio.y + 0.4) * T - p.y), 46, { label: 'Practise English at the radio', icon: 'radio', run: function () { LC.UI.training(); } });
      if (G.save.built.beds) { const s = B.structures.beds; offer(Math.hypot((s.x + s.w / 2) * T - p.x, (s.y) * T - p.y), 60, { label: 'Sleep in a bed', icon: 'bed', run: function () { LC.Missions.sleep(); } }); }
      if (G.save.built.garden) { const s = B.structures.garden; offer(Math.hypot((s.x + s.w / 2) * T - p.x, (s.y + s.h) * T - p.y), 54, { label: 'Pick apples', icon: 'sprout', run: function () { LC.Missions.garden(); } }); }
    }
    const tw = D.PROPS.find(function (q) { return q.t === 'tower'; });
    if (W.districtOpen('E')) offer(Math.hypot((tw.x + tw.w / 2) * T - p.x, (tw.y + tw.h + 0.4) * T - p.y), 60, { label: G.save.towerFixed ? 'Look at the radio tower' : 'Repair the radio tower', icon: 'radio', run: function () { LC.Missions.useObject('tower'); } });
    return best;
  };

  // ---------- missions ----------
  const M = LC.Missions = {};
  M.cur = function () { return D.MISSIONS[G.save.mission] || null; };
  M.obj = function () { const m = M.cur(); return m ? m.obj[G.save.obj] || null : null; };
  M.chapter = function () { const m = M.cur(); return m ? m.ch : 5; };
  M.baseOpen = function () { return G.save.mission >= 7 || G.save.done; };
  M.index = function (id) { return D.MISSIONS.findIndex(function (m) { return m.id === id; }); };

  function applyEffect(e) {
    if (!e) return;
    if (e.npc) Object.keys(e.npc).forEach(function (id) { G.save.npc[id] = e.npc[id]; if (e.npc[id] === 'base') delete G.save.npcPos[id]; });
    LC.makeNpcs();
  }

  M.start = function (idx) {
    G.save.mission = idx; G.save.obj = 0; G.save.od = {}; G.save.marker = false;
    const m = M.cur();
    if (!m) { G.save.done = true; LC.persist(); LC.UI.hud(); return; }
    applyEffect(m.startEffect);
    LC.persist();
    M.resume();
  };

  // Called on start and after loading a save
  M.resume = function () {
    const m = M.cur();
    if (!m) return;
    applyEffect(m.startEffect);
    if (G.save.introSeen !== G.save.mission && m.intro.length) {
      LC.UI.dialogue(m.intro, function () { G.save.introSeen = G.save.mission; LC.persist(); M.beginObjective(); });
    } else {
      G.save.introSeen = G.save.mission;
      M.beginObjective();
    }
  };

  M.beginObjective = function () {
    const o = M.obj();
    LC.UI.hud();
    if (!o) return M.complete();
    if (o.t === 'kill') {
      const killed = G.save.od.killed || 0;
      const have = G.zombies.filter(function (z) { return z.quest; }).length;
      o.spawn.slice(0, o.n - killed - have).forEach(function (s) { LC.spawnZombie(s.z, s.x * T, s.y * T, { quest: true }); });
    }
    if (o.t === 'read') LC.UI.read(M.cur(), o);
    if (o.t === 'escort') { if (G.save.npc[o.npc] !== 'follow') LC.setNpc(o.npc, 'follow'); }
    if (o.t === 'collect') M.checkCollect();
    if (o.t === 'build' && G.save.built[o.s]) M.advance();
  };

  M.advance = function () {
    G.save.obj++;
    G.save.od = {};
    G.save.marker = false;
    LC.Sound.play('right');
    LC.persist();
    M.beginObjective();
  };

  M.complete = function () {
    const m = M.cur();
    const rw = m.reward || {};
    if (rw.take) Object.keys(rw.take).forEach(function (k) { LC.take(k, rw.take[k]); });
    applyEffect(m.effect);
    if (G.save.npc.maya === 'base') G.save.checkpoint = 'base';
    const finish = function () {
      LC.addXP(rw.xp || 0);
      LC.addCoins(rw.coins || 0);
      if (rw.items) Object.keys(rw.items).forEach(function (k) { LC.give(k, rw.items[k]); });
      LC.UI.toast('Mission complete: ' + m.title + '  +' + (rw.xp || 0) + ' XP  +' + (rw.coins || 0) + ' coins', 'good');
      const next = G.save.mission + 1;
      if (m.final) {
        G.save.mission = next; G.save.done = true; LC.persist();
        LC.UI.victory();
      } else if (m.chapterEnd) {
        G.save.mission = next; G.save.obj = 0; G.save.od = {}; LC.persist();
        LC.UI.chapterCard(D.MISSIONS[next].ch, function () { M.start(next); });
      } else {
        M.start(next);
      }
    };
    if (m.end && m.end.length) LC.UI.dialogue(m.end, finish); else finish();
  };

  // where the marker for the current objective is (in pixels)
  M.markerPos = function () {
    const o = M.obj();
    if (!o) return null;
    const n = o.npc && G.npcs[o.npc];
    switch (o.t) {
      case 'talk': case 'deliver': return n ? { x: n.x, y: n.y } : null;
      case 'reach': return { x: o.x * T, y: o.y * T };
      case 'escort': return { x: o.x * T, y: o.y * T };
      case 'kill': {
        const zs = G.zombies.filter(function (z) { return z.quest; });
        if (!zs.length) return null;
        return { x: zs.reduce(function (s, z) { return s + z.x; }, 0) / zs.length, y: zs.reduce(function (s, z) { return s + z.y; }, 0) / zs.length };
      }
      case 'find': { const b = D.BUILDINGS.find(function (b) { return b.id === o.b; }); return b ? b.door : null; }
      case 'build': return { x: (D.BASE.bench.x + 1.2) * T, y: (D.BASE.bench.y + 1) * T };
      case 'defend': return { x: D.BASE.bell.x * T, y: D.BASE.bell.y * T };
      case 'gate': { const g = D.GATES.find(function (g) { return g.id === o.g; }); return { x: (g.x + g.w / 2) * T, y: (g.y + g.h / 2) * T }; }
      case 'use': { const tw = D.PROPS.find(function (q) { return q.t === 'tower'; }); return { x: (tw.x + tw.w / 2) * T, y: (tw.y + tw.h) * T }; }
      default: return null;
    }
  };
  // Markers appear by themselves only once you've shown you understood the English. Otherwise use the hint button.
  M.markerVisible = function () {
    const o = M.obj();
    if (!o) return false;
    if (G.save.marker) return true;
    if (['build', 'defend', 'escort'].indexOf(o.t) >= 0) return true;
    const m = M.cur();
    const prev = m.obj[G.save.obj - 1];
    return !!(prev && prev.t === 'read');
  };
  M.hintable = function () {
    const o = M.obj();
    return !!(o && !M.markerVisible() && M.markerPos());
  };
  M.hint = function () {
    if (!M.hintable()) return;
    const cost = LC.Profile.p.coins >= 5 ? 5 : 0;
    if (cost) LC.addCoins(-cost, false);
    G.save.marker = true;
    LC.persist();
    LC.UI.hud();
    LC.UI.toast(cost ? 'The place is marked on your screen and map (-5 coins).' : 'The place is marked on your screen and map.', 'info');
  };

  M.progressText = function () {
    const o = M.obj();
    if (!o) return '';
    if (o.t === 'deliver' || o.t === 'collect') {
      const items = o.items;
      return Object.keys(items).map(function (k) { return LC.itemName(k, 2) + ' ' + Math.min(LC.count(k), items[k]) + '/' + items[k]; }).join(' · ');
    }
    if (o.t === 'kill') return 'Defeated ' + (G.save.od.killed || 0) + '/' + o.n;
    if (o.t === 'use') return Object.keys(o.need).map(function (k) { return LC.itemName(k, 2) + ' ' + Math.min(LC.count(k), o.need[k]) + '/' + o.need[k]; }).join(' · ');
    if (o.t === 'defend' && G.night) return 'Wave ' + Math.min(G.night.wave + 1, G.night.waves.length) + ' of ' + G.night.waves.length + ' · Door ' + Math.max(0, Math.round(G.night.door)) + '%';
    return '';
  };

  // ---------- mission events ----------
  M.onKill = function () {
    const o = M.obj();
    if (!o || o.t !== 'kill') return;
    G.save.od.killed = (G.save.od.killed || 0) + 1;
    LC.UI.hud();
    if (G.save.od.killed >= o.n) M.advance();
  };
  M.checkCollect = function () {
    const o = M.obj();
    LC.UI.hud();
    if (!o || o.t !== 'collect') return;
    if (Object.keys(o.items).every(function (k) { return LC.count(k) >= o.items[k]; })) setTimeout(function () { if (M.obj() === o) M.advance(); }, 300);
  };
  M.findHere = function (bid, cname) {
    const o = M.obj();
    if (o && o.t === 'find' && o.b === bid && o.c === cname) return o;
    return null;
  };
  M.onFound = function () {
    const o = M.obj();
    if (o && o.t === 'find' && o.item) M.advance();
  };
  M.onRescue = function (id, b) {
    G.save.npc[id] = 'follow';
    G.save.npcPos[id] = { x: b.door.x, y: b.door.y };
    LC.makeNpcs();
    const o = M.obj();
    if (o && o.t === 'find') M.advance();
  };
  M.onBuild = function (k) {
    const o = M.obj();
    if (o && o.t === 'build' && o.s === k) M.advance();
  };
  M.onGate = function (gid) {
    const o = M.obj();
    if (o && o.t === 'gate' && o.g === gid) M.advance();
  };
  M.onDefendWin = function () {
    const o = M.obj();
    if (o && o.t === 'defend') M.advance();
    else LC.UI.message('Morning', 'You survived the night.');
  };
  M.ringBell = function () {
    if (G.night) return;
    const o = M.obj();
    if (o && o.t === 'defend') {
      if (!G.save.built.barricades) { LC.UI.message('Not ready', 'Build the barricades first.'); return; }
      LC.UI.confirm('Start the night?', 'Zombies will attack the fire station in ' + o.waves.length + ' waves. Make sure you have food and bandages.', 'Ring the bell', function () { Night.start(o.waves); });
      return;
    }
    if (G.save.mission >= M.index('m11') || G.save.done) {
      const ch = M.chapter();
      const waves = [{ walker: 3 + ch, runner: 1 + Math.floor(ch / 2) }, { walker: 3 + ch, runner: 2, brute: ch >= 4 ? 1 : 0 }];
      LC.UI.confirm('Night watch', 'Defend the fire station for one night. If you win, Maya pays you 25 coins.', 'Ring the bell', function () { Night.start(waves, true); });
      return;
    }
    LC.UI.message('The bell', 'Ring this bell to start a night. Not yet: there is still work to do.');
  };
  M.talk = function (id) {
    const o = M.obj();
    const n = G.npcs[id];
    if (o && o.t === 'talk' && o.npc === id) { M.advance(); return; }
    if (o && o.t === 'deliver' && o.npc === id) {
      if (LC.has(o.items)) {
        LC.pay(o.items);
        M.advance();
      } else {
        const missing = Object.keys(o.items).filter(function (k) { return LC.count(k) < o.items[k]; })
          .map(function (k) { return (o.items[k] - LC.count(k)) + ' more ' + LC.itemName(k, o.items[k] - LC.count(k)); });
        LC.UI.dialogue([[id, 'I still need ' + missing.join(' and ') + '.']]);
      }
      return;
    }
    if (o && o.t === 'escort' && o.npc === id) { LC.UI.dialogue([[id, "I'm right behind you. Let's go to the fire station."]]); return; }
    // free conversation, shop and healing at the base
    const line = LC.pick(D.CHATTER[id] || ['Hello.']);
    if (id === 'maya' && G.save.npc.maya === 'base') { LC.UI.dialogue([[id, line]], function () { LC.UI.shop(); }); return; }
    if (id === 'novak' && G.save.npc.novak === 'base' && G.save.built.infirmary) {
      const p = G.player;
      if (p.hp < LC.maxHp()) { p.hp = LC.maxHp(); LC.UI.dialogue([[id, 'Hold still... There you go. You are as good as new.']]); LC.Sound.play('pickup'); LC.UI.hud(); LC.persist(); return; }
    }
    LC.UI.dialogue([[id, line]]);
    if (n) { n.dx = (G.player.x - n.x); n.dy = (G.player.y - n.y); }
  };
  M.useObject = function (oid) {
    const o = M.obj();
    if (o && o.t === 'use' && o.o === oid) {
      if (LC.has(o.need)) { LC.pay(o.need); G.save.towerFixed = true; LC.Sound.play('build'); M.advance(); }
      else LC.UI.message('Radio tower', 'You need ' + Object.keys(o.need).map(function (k) { return o.need[k] + ' ' + LC.itemName(k, o.need[k]); }).join(' and ') + ' to repair it.');
      return;
    }
    LC.UI.message('Radio tower', G.save.towerFixed ? 'The tower is working. Its red light blinks slowly.' : 'An old radio tower. It is broken: the cables are cut and the antenna is missing.');
  };
  M.sleep = function () {
    const p = G.player;
    if (p.energy > 85 && p.hp >= LC.maxHp()) { LC.UI.message('Beds', "You're not tired right now."); return; }
    LC.UI.fade(function () {
      p.energy = 100; p.hp = Math.min(LC.maxHp(), p.hp + 30);
      LC.UI.hud(); LC.persist();
      LC.UI.toast('You slept for a while. Energy full, +30 health.', 'good');
    });
  };
  M.garden = function () {
    if (G.save.taken.g === G.save.day) { LC.UI.message('Garden', 'You already picked apples today. Come back tomorrow.'); return; }
    G.save.taken.g = G.save.day;
    LC.give('apple', 3);
    LC.Sound.play('pickup');
    LC.floatText('+3 Apples', '#1E7B34');
    LC.persist();
  };

  M.checkFrame = function () {
    const o = M.obj();
    if (!o || LC.UI.modalOpen()) return;
    const p = G.player;
    if (o.t === 'reach' && Math.hypot(p.x - o.x * T, p.y - o.y * T) < o.r * T) M.advance();
    if (o.t === 'escort') {
      const n = G.npcs[o.npc];
      if (n && Math.hypot(n.x - o.x * T, n.y - o.y * T) < o.r * T && Math.hypot(p.x - o.x * T, p.y - o.y * T) < (o.r + 2) * T) M.advance();
    }
  };

  // ---------- one frame ----------
  LC.update = function (dt, input) {
    if (!G.running) return;
    G.time += dt;
    const paused = LC.UI.modalOpen();
    if (!paused) {
      LC.updatePlayer(dt, input);
      LC.updateZombies(dt);
      LC.updateNpcs(dt);
      LC.ambientSpawns(dt);
      LC.updateTower(dt);
      Night.update(dt);
      LC.updateDay(dt);
      M.checkFrame();
      G.persistT += dt;
      if (G.persistT > 15) LC.persist();
    }
    // effects keep moving even in menus
    G.particles = G.particles.filter(function (q) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92;
      return q.t < q.life;
    });
    G.floaters = G.floaters.filter(function (f) { f.t += dt; f.y -= 28 * dt; return f.t < f.life; });
    G.effects = G.effects.filter(function (e) {
      e.t += dt;
      if (e.kind === 'brick' && e.t >= e.life && !e.done) {
        e.done = true;
        if (G.zombies.indexOf(e.target) >= 0) { e.target.hp -= 2; e.target.hurtT = 0.2; LC.stars(e.target.x, e.target.y - 20, 3); if (e.target.hp <= 0) LC.killZombie(e.target); }
      }
      return e.t < e.life;
    });
    G.shake = Math.max(0, G.shake - dt * 30);
  };

  LC.startWorld = function () {
    W.build();
    Base.init();
    LC.makePlayer();
    LC.makeNpcs();
    LC.refreshPickups();
    G.zombies = [];
    G.night = null;
    G.particles = []; G.floaters = []; G.effects = [];
    G.spawnT = 1;
    G.running = true;
  };
})(window.LC);
