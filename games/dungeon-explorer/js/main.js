// Dungeon Explorer: game state, camp screen, exploration, battles and challenges.
(function () {
  'use strict';
  const Store = window.Store;
  const T = DX.T;
  const $ = function (s, r) { return (r || document).querySelector(s); };

  // ---------------------------------------------------------------- icons
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    coin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    sword: '<path d="M14 4h6v6L9 21l-3-3L17 7"/><path d="M5 14l5 5M3 21l3-3"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    potion: '<path d="M10 3h4M10 3v5L6 15a4 4 0 0 0 4 6h4a4 4 0 0 0 4-6l-4-7V3"/><path d="M7.5 14h9"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6 7-2.5 0-4-1.2-5.5-3.5L3.8 14a1.5 1.5 0 0 1 2.4-1.8L8 14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    scroll: '<path d="M7 4h11a2 2 0 0 1 2 2v1h-4M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7"/><path d="M9 9h6M9 13h6M9 17h4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
    hammer: '<path d="M14 6l4 4M3 21l9-9M11 7l4-4 6 6-4 4z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
    flame: '<path d="M12 21c4 0 7-2.6 7-6.5 0-4-3-6-4-9.5-2 2-2.5 4-2.5 5.5C11 9 10 7.5 10 5.5 7 8 5 11 5 14.5 5 18.4 8 21 12 21z"/>',
    map: '<path d="M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    door: '<rect x="5" y="3" width="14" height="18" rx="1"/><circle cx="15" cy="12" r="1"/>'
  };
  function icon(name, size, cls) {
    const n = size || 20;
    return '<svg class="ic ' + (cls || '') + '" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // ---------------------------------------------------------------- saving
  // Progress is the same object the EEasy app uses (js/store.js). This game only changes
  // xp, coins, known / learning, wordStats, streak and its own save in progress.games.dungeon.
  const GUEST_KEY = 'eeasy-dungeon-guest';
  let P = null;      // progress
  let D = null;      // progress.games.dungeon
  let guest = false;

  function defaultSave() {
    return {
      v: 1, unlocked: 0, cleared: [], diff: 'normal',
      hero: { lvl: 1, xp: 0, hp: null },
      weapon: 'w0', armor: 'a0', owned: { w: ['w0'], a: ['a0'] }, up: { w: 0, a: 0 },
      bag: { potion: 2, elixir: 0, scroll: 1 },
      run: null, stats: { kills: 0, bosses: 0, chests: 0, secrets: 0, right: 0, wrong: 0 }, grammar: {}
    };
  }
  function prepare(progress) {
    P = progress;
    P.xp = P.xp || 0;
    P.coins = P.coins || 0;
    P.known = P.known || {};
    P.learning = P.learning || {};
    P.wordStats = P.wordStats || {};
    P.streak = P.streak || { last: null, count: 0 };
    P.games = P.games || {};
    const def = defaultSave();
    D = P.games.dungeon = Object.assign(def, P.games.dungeon || {});
    D.hero = Object.assign(defaultSave().hero, D.hero);
    D.owned = Object.assign(defaultSave().owned, D.owned);
    D.up = Object.assign(defaultSave().up, D.up);
    D.bag = Object.assign(defaultSave().bag, D.bag);
    D.stats = Object.assign(defaultSave().stats, D.stats);
    if (!DX.DIFFICULTY[D.diff]) D.diff = 'normal';
    DX.Learn.init(P, D);
  }
  function save() {
    if (!P) return;
    if (guest) {
      try { localStorage.setItem(GUEST_KEY, JSON.stringify(P)); } catch (e) { /* storage blocked */ }
      return;
    }
    Store.save(P);
  }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function touchStreak() {
    const s = P.streak, today = dayKey();
    if (s.last === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    s.count = s.last === dayKey(y) ? s.count + 1 : 1;
    s.last = today;
  }

  // ---------------------------------------------------------------- hero stats
  function weapon() { return DX.WEAPONS.find(function (w) { return w.id === D.weapon; }) || DX.WEAPONS[0]; }
  function armor() { return DX.ARMORS.find(function (a) { return a.id === D.armor; }) || DX.ARMORS[0]; }
  function maxHp() { return 50 + (D.hero.lvl - 1) * 10 + D.up.a * 4; }
  function atk() { return 2 + D.hero.lvl + weapon().atk + D.up.w * 2; }
  function def() { return armor().def + D.up.a; }
  function xpNeed(l) { return 40 + l * 30; }
  function heal(n) { D.hero.hp = clamp(Math.round(D.hero.hp + n), 0, maxHp()); }
  function gainHeroXp(n) {
    D.hero.xp += n;
    let ups = 0;
    while (D.hero.xp >= xpNeed(D.hero.lvl)) { D.hero.xp -= xpNeed(D.hero.lvl); D.hero.lvl += 1; ups++; }
    if (ups) { D.hero.hp = maxHp(); toast('Level up! You are now level ' + D.hero.lvl + '. Attack and health increased.', 'good'); }
  }
  function addCoins(n) { P.coins = Math.max(0, Math.round(P.coins + n)); }

  // ---------------------------------------------------------------- toasts
  function toast(text, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = text;
    $('#toasts').appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2600);
    setTimeout(function () { el.remove(); }, 3000);
  }

  // ================================================================ CAMP
  let campTab = 'worlds';
  function worldStatus(i) {
    if (i > D.unlocked) return 'locked';
    if (D.run && D.run.w === i) return 'run';
    if (D.cleared.indexOf(i) >= 0) return 'cleared';
    return 'open';
  }

  function renderCamp() {
    show('camp');
    const hp = D.hero.hp == null ? maxHp() : D.hero.hp;
    const w = weapon(), a = armor();
    let html = '<header class="camp-top">' +
      '<a class="pill-btn" href="../../#party">' + icon('back', 18) + '<span>EEasy</span></a>' +
      '<h1>Dungeon Explorer</h1>' +
      '<div class="purse">' + icon('coin', 18) + '<strong>' + P.coins + '</strong></div></header>';
    if (guest) html += '<div class="banner">You are not signed in. Your progress is saved on this device only. <a href="../../">Sign in to EEasy</a> to keep it in your account.</div>';

    html += '<div class="camp-grid">';
    // hero card
    html += '<section class="card hero-card">' +
      '<canvas class="portrait" width="200" height="200" data-portrait="1"></canvas>' +
      '<div class="hero-info"><h2>Level ' + D.hero.lvl + ' Adventurer</h2>' +
      bar('XP', D.hero.xp, xpNeed(D.hero.lvl), 'xp') +
      bar('Health', hp, maxHp(), 'hp') +
      '<div class="statrow"><span>' + icon('sword', 16) + ' Attack <strong>' + atk() + '</strong></span><span>' + icon('shield', 16) + ' Defense <strong>' + def() + '</strong></span></div>' +
      '<div class="statrow"><span>' + icon('star', 16) + ' EEasy XP <strong>' + P.xp + '</strong></span><span>' + icon('check', 16) + ' Known words <strong>' + Object.keys(P.known).length + '</strong></span></div>' +
      '</div></section>';

    // tabs
    const tabs = [['worlds', 'Dungeons', 'map'], ['gear', 'Equipment', 'sword'], ['smith', 'Blacksmith', 'hammer'], ['shop', 'Shop', 'potion'], ['train', 'Training', 'book']];
    html += '<section class="card camp-main"><nav class="seg">' + tabs.map(function (t) {
      return '<button class="seg-btn' + (campTab === t[0] ? ' on' : '') + '" data-camp-tab="' + t[0] + '">' + icon(t[2], 17) + '<span>' + t[1] + '</span></button>';
    }).join('') + '</nav><div class="camp-body">';

    if (campTab === 'worlds') {
      html += '<div class="worlds">' + DX.WORLDS.map(function (wd, i) {
        const st = worldStatus(i);
        const btn = st === 'locked' ? '<span class="tag">' + icon('lock', 15) + ' Beat ' + esc(DX.WORLDS[i - 1].short) + ' first</span>'
          : st === 'run' ? '<button class="btn primary" data-enter="' + i + '">' + icon('play', 16) + ' Continue floor ' + (D.run.f + 1) + '</button>'
            : '<button class="btn ' + (st === 'cleared' ? '' : 'primary') + '" data-enter="' + i + '">' + icon('play', 16) + (st === 'cleared' ? ' Play again' : ' Enter') + '</button>';
        return '<div class="world' + (st === 'locked' ? ' locked' : '') + '">' +
          '<canvas class="world-art" width="240" height="150" data-world="' + i + '"></canvas>' +
          '<div class="world-text"><div class="world-num">World ' + (i + 1) + (st === 'cleared' ? ' · ' + icon('check', 14) + ' Cleared' : '') + '</div>' +
          '<h3>' + esc(wd.name) + '</h3><p>' + esc(wd.intro) + '</p>' +
          '<p class="boss-line">Boss: ' + esc(DX.MONSTERS[wd.boss].name) + '</p>' + btn + '</div></div>';
      }).join('') + '</div>';
      html += '<div class="diff"><h3>Difficulty</h3><div class="seg small">' + Object.keys(DX.DIFFICULTY).map(function (k) {
        return '<button class="seg-btn' + (D.diff === k ? ' on' : '') + '" data-diff="' + k + '">' + DX.DIFFICULTY[k].name + '</button>';
      }).join('') + '</div><p>' + esc(DX.DIFFICULTY[D.diff].desc) + '</p></div>';
    }

    if (campTab === 'gear') {
      html += '<h3>Weapons</h3><div class="gear">' + DX.WEAPONS.map(function (x) {
        const own = D.owned.w.indexOf(x.id) >= 0, on = D.weapon === x.id;
        return '<div class="gear-item' + (own ? '' : ' missing') + '"><span class="swatch" style="background:' + x.color + '"></span><div><strong>' + esc(x.name) + '</strong><span>Attack +' + x.atk + '</span></div>' +
          (on ? '<span class="tag on">' + icon('check', 14) + ' Equipped</span>' : own ? '<button class="btn" data-equip-w="' + x.id + '">Equip</button>' : '<span class="tag">Found in ' + esc(DX.WORLDS[x.tier].short) + '</span>') + '</div>';
      }).join('') + '</div><h3>Armor</h3><div class="gear">' + DX.ARMORS.map(function (x) {
        const own = D.owned.a.indexOf(x.id) >= 0, on = D.armor === x.id;
        return '<div class="gear-item' + (own ? '' : ' missing') + '"><span class="swatch" style="background:' + x.color + '"></span><div><strong>' + esc(x.name) + '</strong><span>Defense +' + x.def + '</span></div>' +
          (on ? '<span class="tag on">' + icon('check', 14) + ' Equipped</span>' : own ? '<button class="btn" data-equip-a="' + x.id + '">Equip</button>' : '<span class="tag">Found in ' + esc(DX.WORLDS[x.tier].short) + '</span>') + '</div>';
      }).join('') + '</div><p class="note">New weapons and armor are hidden in treasure chests. Golden chests and secret rooms have the best loot.</p>';
    }

    if (campTab === 'smith') {
      html += '<p class="note">The blacksmith makes your gear stronger. Every upgrade costs coins, which you earn by answering correctly in the dungeon.</p>';
      [['w', 'Sharpen weapon', 'Attack +2 per level', weapon().name], ['a', 'Reinforce armor', 'Defense +1 and health +4 per level', armor().name]].forEach(function (u) {
        const lvl = D.up[u[0]], max = lvl >= DX.UPGRADE_MAX, cost = DX.upgradeCost(lvl);
        html += '<div class="shop-item"><div class="shop-ico">' + icon(u[0] === 'w' ? 'sword' : 'shield', 26) + '</div><div class="grow"><strong>' + u[1] + '</strong><span>' + u[2] + ' · now +' + lvl + ' of ' + DX.UPGRADE_MAX + '</span></div>' +
          (max ? '<span class="tag on">Max level</span>' : '<button class="btn primary" data-upgrade="' + u[0] + '"' + (P.coins < cost ? ' disabled' : '') + '>' + icon('coin', 16) + ' ' + cost + '</button>') + '</div>';
      });
    }

    if (campTab === 'shop') {
      html += '<p class="note">Potions heal you in the dungeon and in battle. A hint scroll removes two wrong answers in a battle.</p>';
      Object.keys(DX.CONSUMABLES).forEach(function (k) {
        const c = DX.CONSUMABLES[k];
        html += '<div class="shop-item"><div class="shop-ico">' + icon(k === 'scroll' ? 'scroll' : 'potion', 26) + '</div><div class="grow"><strong>' + c.name + '</strong><span>' + c.desc + ' · you have ' + D.bag[k] + '</span></div>' +
          '<button class="btn primary" data-buy="' + k + '"' + (P.coins < c.price ? ' disabled' : '') + '>' + icon('coin', 16) + ' ' + c.price + '</button></div>';
      });
    }

    if (campTab === 'train') {
      const hard = DX.Learn.hardestWords(8);
      const s = D.stats;
      html += '<div class="stats">' +
        stat('Correct answers', s.right) + stat('Mistakes', s.wrong) + stat('Monsters defeated', s.kills) + stat('Bosses defeated', s.bosses) + stat('Chests opened', s.chests) + stat('Secret rooms', s.secrets) + '</div>';
      html += '<h3>Words that need practice</h3>';
      if (!hard.length) html += '<p class="note">No mistakes yet. Words you get wrong in the dungeon appear here, come back in later battles, and are marked "Learning" in your EEasy flashcards.</p>';
      else html += '<p class="note">These words come back more often in battles until you get them right three times more than wrong.</p><div class="words">' + hard.map(function (w) {
        const st = DX.Learn.stat(w.id);
        return '<div class="word-row"><div><strong>' + esc(w.w) + '</strong><span>' + esc(w.de) + '</span></div><span class="tag">' + st.r + ' right · ' + st.w + ' wrong</span></div>';
      }).join('') + '</div>';
    }
    html += '</div></section></div>';

    const root = $('#camp');
    root.innerHTML = html;
    const pc = root.querySelector('[data-portrait]');
    if (pc) drawPortrait(pc);
    root.querySelectorAll('[data-world]').forEach(function (cv) { drawWorldArt(cv, Number(cv.dataset.world)); });
  }
  function bar(label, v, max, cls) {
    const pct = clamp(v / max * 100, 0, 100);
    return '<div class="bar ' + cls + '"><div class="bar-label"><span>' + label + '</span><strong>' + Math.round(v) + ' / ' + max + '</strong></div><div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div></div>';
  }
  function stat(label, v) { return '<div class="stat"><strong>' + v + '</strong><span>' + label + '</span></div>'; }

  function drawPortrait(cv) {
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 200);
    g.addColorStop(0, '#DCEBFF'); g.addColorStop(1, '#B9D4FF');
    c.fillStyle = g; c.fillRect(0, 0, 200, 200);
    DX.Draw.hero(c, 100, 112, 150, performance.now() / 1000, { weapon: weapon().color, armor: armor().color, dir: 1 });
  }
  function drawWorldArt(cv, i) {
    const c = cv.getContext('2d');
    const w = DX.WORLDS[i], p = w.pal;
    c.fillStyle = p.fog; c.fillRect(0, 0, 240, 150);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { c.fillStyle = (x + y) % 2 ? p.floor : p.floor2; c.fillRect(x * 30, 60 + y * 30, 30, 30); }
    c.fillStyle = p.wallTop; c.fillRect(0, 0, 240, 40); c.fillStyle = p.wall; c.fillRect(0, 40, 240, 22);
    const lg = c.createRadialGradient(120, 100, 10, 120, 100, 150);
    lg.addColorStop(0, 'rgba(' + p.light + ',0.25)'); lg.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = lg; c.fillRect(0, 0, 240, 150);
    const t = 1.3;
    DX.Draw.monster(c, w.monsters[0], 62, 112, 44, t);
    DX.Draw.monster(c, w.boss, 150, 104, 44, t);
    DX.Draw.monster(c, w.monsters[1], 212, 116, 38, t);
  }

  // ================================================================ PLAY: setup
  const view = $('#view'), ctx = view.getContext('2d');
  const mini = $('#minimap'), mctx = mini.getContext('2d');
  const light = document.createElement('canvas'), lctx = light.getContext('2d');
  let G = null;           // current floor
  let TS = 48;            // tile size in css px
  let DPR = 1;
  let mode = 'camp';      // camp | map | battle | sheet | dead
  let last = 0, now = 0;

  function show(id) {
    $('#camp').hidden = id !== 'camp';
    $('#play').hidden = id !== 'play';
    document.body.classList.toggle('in-play', id === 'play');
    document.querySelector('meta[name=theme-color]').setAttribute('content', id === 'play' ? '#0D0C14' : '#F2F2F7');
  }

  function enterWorld(w) {
    if (w > D.unlocked) return;
    if (!D.run || D.run.w !== w) D.run = { w: w, f: 0, seed: (Math.random() * 1e9) | 0 };
    if (D.hero.hp == null || D.hero.hp <= 0) D.hero.hp = maxHp();
    save();
    startFloor();
  }

  function startFloor() {
    const r = D.run;
    try {
      G = DX.generate(r.seed, r.w, r.f);
    } catch (e) {
      console.error(e);
      toast('This floor could not be built. A new one was made.', 'bad');
      r.seed = (Math.random() * 1e9) | 0;
      G = DX.generate(r.seed, r.w, r.f);
    }
    G.world = DX.WORLDS[r.w];
    G.wi = r.w; G.fi = r.f;
    G.seen = new Uint8Array(G.W * G.H);
    G.vis = new Uint8Array(G.W * G.H);
    const p = G.player;
    G.hero = { x: p.x, y: p.y, px: p.x, py: p.y, fx: p.x, fy: p.y, t: 1, dir: 1, face: [0, 1], moving: false, swing: 0, hurt: 0 };
    G.monsters.forEach(function (m) {
      const d = DX.MONSTERS[m.type];
      m.px = m.x; m.py = m.y; m.fx = m.x; m.fy = m.y; m.t = 1; m.next = now + 800 + Math.random() * 1200; m.dir = 1; m.alive = true; m.def = d;
    });
    G.chests.forEach(function (c) { c.open = false; c.fails = 0; });
    G.items.forEach(function (it) { it.taken = false; });
    if (G.boss) { G.boss.alive = true; G.boss.px = G.boss.x; G.boss.py = G.boss.y; }
    G.particles = [];
    G.floaters = [];
    G.shake = 0;
    G.spikeHit = {};
    G.objective = '';
    mode = 'map';
    show('play');
    resize();
    computeVisibility();
    updateMini();
    renderHud();
    const intro = r.f === 0 ? G.world.name + '. ' + G.world.intro : 'Floor ' + (r.f + 1) + ' of ' + DX.FLOORS_PER_WORLD + '. ' + (G.isBossFloor ? 'The boss is waiting somewhere on this floor.' : DX.LINES.start[r.f % 2]);
    banner(intro);
  }

  function banner(text) {
    const el = document.createElement('div');
    el.className = 'map-banner';
    el.textContent = text;
    $('#play').appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 3600);
    setTimeout(function () { el.remove(); }, 4200);
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    view.width = Math.round(w * DPR); view.height = Math.round(h * DPR);
    view.style.width = w + 'px'; view.style.height = h + 'px';
    TS = clamp(Math.round(Math.min(w, h) / (w < 700 ? 9 : 12)), 34, 64);
    light.width = Math.ceil(w / 2); light.height = Math.ceil(h / 2);
  }
  window.addEventListener('resize', function () { if (G) resize(); });

  // ---------------------------------------------------------------- tiles
  function walkable(t) { return t === T.FLOOR || t === T.OPEN || t === T.STAIRS || t === T.SPIKES || t === T.PORTAL; }
  function blocksSight(t) { return t === T.WALL || t === T.DOOR || t === T.CRACK || t === T.BOSSDOOR; }
  function monsterAt(x, y) { return G.monsters.find(function (m) { return m.alive && m.x === x && m.y === y; }); }
  function chestAt(x, y) { return G.chests.find(function (c) { return c.x === x && c.y === y; }); }

  function computeVisibility() {
    const h = G.hero, R = 7;
    G.vis.fill(0);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      if (dx * dx + dy * dy > R * R) continue;
      const tx = h.x + dx, ty = h.y + dy;
      if (tx < 0 || ty < 0 || tx >= G.W || ty >= G.H) continue;
      // walk a line from the hero to the tile; walls stop sight but are seen themselves
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      let ok = true;
      for (let s = 1; s < steps; s++) {
        const x = Math.round(h.x + dx * s / steps), y = Math.round(h.y + dy * s / steps);
        if (blocksSight(G.get(x, y))) { ok = false; break; }
      }
      if (ok) {
        const i = ty * G.W + tx;
        G.vis[i] = 1; G.seen[i] = 1;
        if (blocksSight(G.map[i])) continue;
        // reveal walls around seen floor, so rooms look complete
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          const nx = tx + ox, ny = ty + oy;
          if (nx >= 0 && ny >= 0 && nx < G.W && ny < G.H && G.get(nx, ny) === T.WALL) G.seen[ny * G.W + nx] = 1;
        }
      }
    }
  }

  // distance field from the hero, used by monsters to chase
  function distField() {
    const W = G.W, H = G.H, d = new Int16Array(W * H).fill(-1);
    const q = [G.hero.y * W + G.hero.x];
    d[q[0]] = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const i = q[qi], x = i % W, y = (i / W) | 0;
      if (d[i] > 10) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) {
        const nx = x + o[0], ny = y + o[1], ni = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || d[ni] >= 0) return;
        const t = G.get(nx, ny);
        if (!walkable(t) || t === T.SPIKES) return;
        d[ni] = d[i] + 1; q.push(ni);
      });
    }
    G.dist = d;
  }

  // ---------------------------------------------------------------- input
  const held = { up: false, down: false, left: false, right: false };
  const order = [];
  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function press(dir, on) {
    held[dir] = on;
    const i = order.indexOf(dir);
    if (i >= 0) order.splice(i, 1);
    if (on) order.push(dir);
  }
  document.addEventListener('keydown', function (e) {
    if (mode === 'sheet' || mode === 'battle') { sheetKey(e); return; }
    if (mode !== 'map') return;
    const d = KEYMAP[e.code];
    if (d) { press(d, true); e.preventDefault(); return; }
    if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); act(); }
    if (e.code === 'KeyQ' || e.code === 'KeyH') usePotion();
    if (e.code === 'KeyI' || e.code === 'KeyB') openBag();
    if (e.code === 'Escape') openMenu();
  });
  document.addEventListener('keyup', function (e) { const d = KEYMAP[e.code]; if (d) press(d, false); });
  window.addEventListener('blur', function () { Object.keys(held).forEach(function (k) { press(k, false); }); });

  // touch controls
  function setupTouch() {
    const t = $('#touch');
    t.querySelectorAll('.dp').forEach(function (b) { b.innerHTML = icon(b.dataset.dir, 30); });
    t.querySelector('[data-touch=act]').innerHTML = icon('hand', 30);
    t.querySelector('[data-touch=potion]').innerHTML = icon('potion', 22);
    t.querySelector('[data-touch=bag]').innerHTML = icon('bag', 22);
    t.querySelectorAll('.dp').forEach(function (b) {
      const d = b.dataset.dir;
      const down = function (e) { e.preventDefault(); if (mode === 'map') { press(d, true); b.classList.add('on'); } };
      const up = function (e) { e.preventDefault(); press(d, false); b.classList.remove('on'); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    });
    t.querySelectorAll('.tb').forEach(function (b) {
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (mode !== 'map') return;
        const k = b.dataset.touch;
        if (k === 'act') act(); else if (k === 'potion') usePotion(); else openBag();
      });
    });
    t.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  // ---------------------------------------------------------------- map logic
  function tryStep(dx, dy) {
    const h = G.hero;
    if (dx) h.dir = dx;
    h.face = [dx, dy];
    const nx = h.x + dx, ny = h.y + dy;
    const t = G.get(nx, ny);
    const m = monsterAt(nx, ny);
    if (m) { startBattle(m, true); return; }
    if (G.boss && G.boss.alive && Math.abs(G.boss.x - nx) + Math.abs(G.boss.y - ny) === 0) { startBattle(G.boss, true); return; }
    const c = chestAt(nx, ny);
    if (c) { if (!c.open) openChest(c); return; }
    if (t === T.DOOR || t === T.BOSSDOOR) { openDoor(nx, ny, t); return; }
    if (t === T.CRACK) { breakWall(nx, ny); return; }
    if (!walkable(t)) { h.bump = 1; return; }
    h.fx = h.x; h.fy = h.y; h.x = nx; h.y = ny; h.t = 0; h.moving = true;
  }

  function arrive() {
    const h = G.hero, t = G.get(h.x, h.y);
    computeVisibility();
    distField();
    updateMini();
    G.items.forEach(function (it) {
      if (it.taken || it.x !== h.x || it.y !== h.y) return;
      it.taken = true;
      if (it.kind === 'gold') { addCoins(it.amount); floater(h.x, h.y, '+' + it.amount + ' coins', '#F2C14E'); burst(h.x, h.y, '#F2C14E', 10); }
      else { D.bag.potion += 1; floater(h.x, h.y, '+1 potion', '#FF6B6B'); burst(h.x, h.y, '#FF6B6B', 8); }
      save();
    });
    if (t === T.STAIRS) descend();
    if (t === T.PORTAL) worldCleared();
    // boss notices you when you come close
    if (G.boss && G.boss.alive && Math.abs(G.boss.x - h.x) <= 1 && Math.abs(G.boss.y - h.y) <= 1) startBattle(G.boss, false);
    renderHud();
  }

  function act() {
    if (mode !== 'map' || !G) return;
    const h = G.hero;
    const fx = h.x + h.face[0], fy = h.y + h.face[1];
    const t = G.get(fx, fy);
    if (t === T.WALL) { toast('There is only a wall here. Some walls with cracks can break.', ''); return; }
    tryStep(h.face[0], h.face[1]);
  }

  function breakWall(x, y) {
    G.set(x, y, T.FLOOR);
    burst(x, y, G.world.pal.wallTop, 22);
    G.shake = 10;
    D.stats.secrets += 1;
    toast(DX.LINES.secret, 'good');
    computeVisibility(); updateMini(); save();
  }

  function descend() {
    D.run.f += 1;
    D.run.seed = (Math.random() * 1e9) | 0;
    heal(maxHp() * 0.3);
    save();
    fade(startFloor);
  }

  function fade(fn) {
    const f = document.createElement('div');
    f.className = 'fade';
    $('#play').appendChild(f);
    mode = 'busy';
    setTimeout(function () { fn(); f.classList.add('out'); setTimeout(function () { f.remove(); }, 400); }, 380);
  }

  function updateMonsters() {
    if (!G.dist) distField();
    G.monsters.forEach(function (m) {
      if (!m.alive) return;
      if (m.t < 1) { m.t = Math.min(1, m.t + (16 / 180)); }
      if (now < m.next || m.t < 1) return;
      const def = m.def;
      m.next = now + def.speed * rand(0.8, 1.2);
      const W = G.W, here = G.dist[m.y * W + m.x];
      const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      let best = null;
      if (here >= 0 && here <= 8) {
        // chase: step to a tile closer to the hero
        opts.forEach(function (o) {
          const nx = m.x + o[0], ny = m.y + o[1];
          if (nx === G.hero.x && ny === G.hero.y) { best = o; return; }
          const d = G.dist[ny * W + nx];
          if (d >= 0 && d < here && !monsterAt(nx, ny) && !chestAt(nx, ny) && (!best || d < G.dist[(m.y + best[1]) * W + m.x + best[0]])) best = o;
        });
        m.alert = 1;
      } else if (Math.random() < 0.5) {
        const o = opts[Math.floor(Math.random() * 4)];
        const nx = m.x + o[0], ny = m.y + o[1], t = G.get(nx, ny);
        if (t === T.FLOOR && !monsterAt(nx, ny) && !chestAt(nx, ny) && Math.abs(nx - m.home.x) + Math.abs(ny - m.home.y) < 6) best = o;
        m.alert = 0;
      }
      if (!best) return;
      const nx = m.x + best[0], ny = m.y + best[1];
      if (best[0]) m.dir = best[0];
      if (nx === G.hero.x && ny === G.hero.y) {
        if (G.hero.t >= 1) startBattle(m, false);
        return;
      }
      m.fx = m.x; m.fy = m.y; m.x = nx; m.y = ny; m.t = 0;
    });
  }

  function spikeUp(s) { return ((now / 1600 + s.phase) % 1) < 0.38; }
  function updateSpikes() {
    const h = G.hero;
    G.spikes.forEach(function (s) {
      const k = s.x + ',' + s.y;
      if (h.x === s.x && h.y === s.y && h.t > 0.5 && spikeUp(s)) {
        if (!G.spikeHit[k]) {
          G.spikeHit[k] = true;
          const dmg = 4 + G.wi * 2;
          D.hero.hp -= dmg; h.hurt = 1; G.shake = 6;
          floater(h.x, h.y, '-' + dmg, '#FF453A');
          burst(h.x, h.y, '#FF453A', 8);
          if (D.hero.hp <= 0) { D.hero.hp = 0; defeat('The spikes were too much for you.'); }
          renderHud();
        }
      } else if (!spikeUp(s)) G.spikeHit[k] = false;
    });
  }

  function objective() {
    if (!G) return '';
    if (G.isBossFloor) {
      if (G.boss && G.boss.alive) return 'Find the heavy door and defeat ' + DX.MONSTERS[G.boss.type].name + '.';
      return 'Step into the glowing portal to leave the dungeon.';
    }
    const ex = G.exitRoom;
    return G.seen[ex.cy * G.W + ex.cx] ? 'Go down the stairs.' : 'Find the stairs down. They are behind a locked door.';
  }

  // ---------------------------------------------------------------- effects
  function burst(tx, ty, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(1.5, 4.5);
      G.particles.push({ x: tx + 0.5, y: ty + 0.4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2, life: 1, color: color, size: rand(2, 5) });
    }
  }
  function floater(tx, ty, text, color) { G.floaters.push({ x: tx + 0.5, y: ty, text: text, color: color, life: 1 }); }

  // ================================================================ RENDER (map)
  function renderMap(dt) {
    const c = ctx, w = view.width / DPR, h = view.height / DPR;
    const pal = G.world.pal;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.fillStyle = pal.fog; c.fillRect(0, 0, w, h);
    const hero = G.hero;
    const e = easeInOut(hero.t);
    hero.px = hero.fx + (hero.x - hero.fx) * e;
    hero.py = hero.fy + (hero.y - hero.fy) * e;
    let camX = hero.px * TS + TS / 2 - w / 2, camY = hero.py * TS + TS / 2 - h / 2;
    if (G.shake > 0) { camX += rand(-1, 1) * G.shake; camY += rand(-1, 1) * G.shake; G.shake *= 0.85; if (G.shake < 0.3) G.shake = 0; }
    c.save();
    c.translate(-Math.round(camX), -Math.round(camY));
    const x0 = Math.max(0, Math.floor(camX / TS) - 1), y0 = Math.max(0, Math.floor(camY / TS) - 1);
    const x1 = Math.min(G.W - 1, Math.ceil((camX + w) / TS) + 1), y1 = Math.min(G.H - 1, Math.ceil((camY + h) / TS) + 2);
    const t = now / 1000;

    // floors
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * G.W + x;
      if (!G.seen[i]) continue;
      const tt = G.map[i];
      if (tt === T.WALL || tt === T.CRACK || tt === T.DOOR || tt === T.BOSSDOOR) continue;
      drawFloor(c, x, y, tt, pal, t);
    }
    G.decor.forEach(function (d) { if (G.seen[d.y * G.W + d.x] && inView(d.x, d.y)) drawDecor(c, d, pal); });

    // items
    G.items.forEach(function (it) {
      if (it.taken || !G.vis[it.y * G.W + it.x]) return;
      const cx = it.x * TS + TS / 2, cy = it.y * TS + TS / 2;
      if (it.kind === 'gold') DX.Draw.coin(c, cx, cy, TS, t); else DX.Draw.potion(c, cx, cy, TS, t);
    });

    // rows: walls and actors, back to front
    const actors = [];
    G.monsters.forEach(function (m) { if (m.alive && G.vis[m.y * G.W + m.x]) actors.push({ y: Math.max(m.y, m.fy), kind: 'm', o: m }); });
    G.chests.forEach(function (ch) { if (G.seen[ch.y * G.W + ch.x]) actors.push({ y: ch.y, kind: 'c', o: ch }); });
    if (G.boss && G.boss.alive && G.seen[G.boss.y * G.W + G.boss.x]) actors.push({ y: G.boss.y, kind: 'b', o: G.boss });
    actors.push({ y: Math.max(hero.y, hero.fy), kind: 'h', o: hero });
    actors.sort(function (a, b) { return a.y - b.y; });
    let ai = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * G.W + x;
        if (!G.seen[i]) continue;
        const tt = G.map[i];
        if (tt === T.WALL || tt === T.CRACK || tt === T.DOOR || tt === T.BOSSDOOR) drawWall(c, x, y, tt, pal, t);
      }
      while (ai < actors.length && actors[ai].y <= y) { drawActor(c, actors[ai], t); ai++; }
    }
    while (ai < actors.length) { drawActor(c, actors[ai], t); ai++; }

    // torches flames
    G.torches.forEach(function (tc) {
      if (!G.seen[tc.y * G.W + tc.x] || !inView(tc.x, tc.y)) return;
      const cx = tc.x * TS + TS / 2, cy = tc.y * TS + TS * 0.25;
      c.fillStyle = '#5B3A1E'; c.fillRect(cx - TS * 0.04, cy, TS * 0.08, TS * 0.22);
      const f = Math.sin(t * 12 + tc.f) * 0.15 + 1;
      DX.Draw.ellipse(c, cx, cy - TS * 0.04, TS * 0.09 * f, TS * 0.15 * f, '#FF9F0A');
      DX.Draw.ellipse(c, cx, cy, TS * 0.05, TS * 0.08, '#FFE7A3');
    });

    // particles and floaters
    G.particles = G.particles.filter(function (p) {
      p.life -= dt * 1.6; p.vy += dt * 9; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.max(0, p.life);
      c.fillStyle = p.color; c.fillRect(p.x * TS - p.size / 2, p.y * TS - p.size / 2, p.size, p.size);
      return p.life > 0;
    });
    c.globalAlpha = 1;
    c.font = '700 ' + Math.round(TS * 0.32) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    c.textAlign = 'center';
    G.floaters = G.floaters.filter(function (f) {
      f.life -= dt * 0.8; f.y -= dt * 1.1;
      c.globalAlpha = clamp(f.life * 2, 0, 1);
      c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.strokeText(f.text, f.x * TS, f.y * TS);
      c.fillStyle = f.color; c.fillText(f.text, f.x * TS, f.y * TS);
      return f.life > 0;
    });
    c.globalAlpha = 1;
    c.restore();

    drawLight(camX, camY, w, h, t, pal);
    if (hero.hurt > 0) { c.fillStyle = 'rgba(255,59,48,' + hero.hurt * 0.3 + ')'; c.fillRect(0, 0, w, h); hero.hurt = Math.max(0, hero.hurt - dt * 3); }
  }
  function inView() { return true; }
  function easeInOut(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  function drawFloor(c, x, y, tt, pal, t) {
    const X = x * TS, Y = y * TS;
    c.fillStyle = (x + y) % 2 ? pal.floor : pal.floor2;
    c.fillRect(X, Y, TS + 0.5, TS + 0.5);
    // subtle stone joints
    c.fillStyle = 'rgba(0,0,0,0.08)';
    c.fillRect(X, Y + TS - 1, TS, 1); c.fillRect(X + TS - 1, Y, 1, TS);
    if (((x * 7 + y * 13) % 5) === 0) { c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(X + TS * 0.2, Y + TS * 0.3, TS * 0.25, TS * 0.12); }
    // shadow under walls
    if (G.get(x, y - 1) === T.WALL) { c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(X, Y, TS, TS * 0.18); }
    if (tt === T.STAIRS) {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = DX.Draw.shade(pal.floor, -0.15 - i * 0.18);
        c.fillRect(X + TS * 0.12, Y + TS * (0.15 + i * 0.18), TS * 0.76, TS * 0.18);
      }
      c.strokeStyle = 'rgba(' + pal.light + ',' + (0.5 + Math.sin(t * 3) * 0.3) + ')'; c.lineWidth = 2;
      c.strokeRect(X + TS * 0.1, Y + TS * 0.12, TS * 0.8, TS * 0.76);
    }
    if (tt === T.OPEN) {
      c.fillStyle = '#6B4A2B'; c.fillRect(X, Y, TS * 0.12, TS); c.fillRect(X + TS * 0.88, Y, TS * 0.12, TS);
    }
    if (tt === T.SPIKES) {
      const s = G.spikes.find(function (k) { return k.x === x && k.y === y; });
      const up = s && spikeUp(s);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(X + TS * 0.1, Y + TS * 0.1, TS * 0.8, TS * 0.8);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const cx = X + TS * (0.25 + i * 0.25), cy = Y + TS * (0.28 + j * 0.25);
        if (up) DX.Draw.poly(c, [cx - TS * 0.07, cy + TS * 0.06, cx, cy - TS * 0.14, cx + TS * 0.07, cy + TS * 0.06], '#D7DCE4');
        else DX.Draw.circle(c, cx, cy, TS * 0.035, '#1C1C1E');
      }
    }
    if (tt === T.PORTAL) {
      const cx = X + TS / 2, cy = Y + TS / 2;
      for (let i = 0; i < 4; i++) {
        c.beginPath(); c.strokeStyle = 'rgba(' + (i % 2 ? '127,219,255' : '191,90,242') + ',0.85)'; c.lineWidth = 3;
        c.arc(cx, cy, TS * (0.15 + i * 0.09), t * (2 + i) + i, t * (2 + i) + i + Math.PI * 1.3); c.stroke();
      }
    }
  }

  function drawDecor(c, d, pal) {
    const X = d.x * TS, Y = d.y * TS, k = TS / 48;
    const type = pal.deco;
    c.save(); c.translate(X, Y); c.scale(k, k);
    if (type === 'bones') { c.fillStyle = '#ECE6D6'; c.fillRect(14, 30, 18, 3); DX.Draw.circle(c, 14, 31.5, 3, '#ECE6D6'); DX.Draw.circle(c, 32, 31.5, 3, '#ECE6D6'); if (d.v === 1) DX.Draw.circle(c, 30, 20, 5, '#ECE6D6'); }
    else if (type === 'rails') { c.fillStyle = '#4A3220'; for (let i = 0; i < 3; i++) c.fillRect(6 + i * 14, 18, 6, 14); if (d.v < 2) DX.Draw.circle(c, 34, 30, 4, '#F2C14E'); }
    else if (type === 'crystals') { DX.Draw.poly(c, [16, 36, 20, 14, 24, 36], '#BFEFFF'); DX.Draw.poly(c, [24, 36, 30, 20, 34, 36], '#7FDBFF'); }
    else if (type === 'banners') { c.fillStyle = 'rgba(120,20,30,0.6)'; c.fillRect(12, 16, 24, 18); DX.Draw.circle(c, 24, 25, 4, '#F2C14E'); }
    else { DX.Draw.ellipse(c, 24, 28, 12, 6, '#FF6A00'); DX.Draw.ellipse(c, 24, 28, 7, 3.5, '#FFD60A'); }
    c.restore();
  }

  function drawWall(c, x, y, tt, pal, t) {
    const X = x * TS, Y = y * TS, H = TS * 0.42;
    const below = G.get(x, y + 1);
    const frontVisible = !(below === T.WALL || below === T.CRACK || below === T.DOOR || below === T.BOSSDOOR);
    const isWall = function (t) { return t === T.WALL || t === T.CRACK || t === T.DOOR || t === T.BOSSDOOR; };
    if (frontVisible) {
      // lit front face with bricks
      c.fillStyle = pal.wallTop; c.fillRect(X, Y + TS - H, TS + 0.5, H);
      c.fillStyle = 'rgba(0,0,0,0.22)';
      const row = H / 2;
      c.fillRect(X, Y + TS - H + row, TS, 1);
      c.fillRect(X, Y + TS - 1, TS, 1);
      c.fillRect(X + ((x % 2) ? TS * 0.5 : TS * 0.15), Y + TS - H, 1, row);
      c.fillRect(X + ((x % 2) ? TS * 0.15 : TS * 0.65), Y + TS - H + row, 1, row);
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(X, Y + TS - 3, TS, 3);
    }
    // dark top face with a light rim where it meets open space
    c.fillStyle = pal.edge; c.fillRect(X, Y - H, TS + 0.5, TS);
    c.fillStyle = pal.wall; c.fillRect(X + TS * 0.08, Y - H + TS * 0.08, TS * 0.84, TS * 0.84);
    c.fillStyle = pal.wallTop;
    const rim = Math.max(2, TS * 0.06);
    if (!isWall(G.get(x, y - 1))) c.fillRect(X, Y - H, TS, rim);
    if (frontVisible) c.fillRect(X, Y - H + TS - rim, TS, rim);
    if (!isWall(G.get(x - 1, y))) c.fillRect(X, Y - H, rim, TS);
    if (!isWall(G.get(x + 1, y))) c.fillRect(X + TS - rim, Y - H, rim, TS);
    if (tt === T.CRACK) {
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = Math.max(1, TS / 30);
      c.beginPath();
      c.moveTo(X + TS * 0.3, Y - H + TS * 0.2); c.lineTo(X + TS * 0.45, Y - H + TS * 0.45); c.lineTo(X + TS * 0.38, Y - H + TS * 0.7);
      c.moveTo(X + TS * 0.45, Y - H + TS * 0.45); c.lineTo(X + TS * 0.66, Y - H + TS * 0.55);
      if (frontVisible) { c.moveTo(X + TS * 0.55, Y + TS - H); c.lineTo(X + TS * 0.62, Y + TS - H * 0.4); c.lineTo(X + TS * 0.5, Y + TS); }
      c.stroke();
    }
    if (tt === T.DOOR || tt === T.BOSSDOOR) {
      const boss = tt === T.BOSSDOOR;
      const dx = X + TS * 0.12, dy = Y - H + TS * 0.08, dw = TS * 0.76, dh = TS + H - TS * 0.08;
      DX.Draw.rr(c, dx, dy, dw, dh, TS * 0.08, boss ? '#3A3A48' : '#7A4A22');
      c.fillStyle = boss ? '#2C2C3A' : '#5B3A1E';
      for (let i = 1; i < 3; i++) c.fillRect(dx + dw * i / 3, dy, 1.5, dh);
      c.fillStyle = boss ? '#8E8E93' : '#3A2410';
      c.fillRect(dx, dy + dh * 0.25, dw, TS * 0.06); c.fillRect(dx, dy + dh * 0.7, dw, TS * 0.06);
      const glow = 0.55 + Math.sin(t * 3 + x) * 0.35;
      const g = c.createRadialGradient(X + TS / 2, dy + dh * 0.48, 1, X + TS / 2, dy + dh * 0.48, TS * 0.3);
      const col = boss ? '255,69,58' : '127,219,255';
      g.addColorStop(0, 'rgba(' + col + ',' + glow + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = g; c.fillRect(X, dy, TS, dh);
      c.strokeStyle = 'rgba(' + col + ',' + (glow + 0.2) + ')'; c.lineWidth = 2;
      c.beginPath(); c.arc(X + TS / 2, dy + dh * 0.48, TS * 0.13, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(X + TS / 2, dy + dh * 0.36); c.lineTo(X + TS / 2, dy + dh * 0.6); c.stroke();
    }
  }

  function drawActor(c, a, t) {
    const o = a.o;
    if (a.kind === 'h') {
      const lift = o.bump ? Math.sin(o.bump * Math.PI) * 3 : 0;
      if (o.bump) o.bump = Math.max(0, o.bump - 0.12);
      DX.Draw.hero(c, o.px * TS + TS / 2 + o.face[0] * lift, o.py * TS + TS / 2 + o.face[1] * lift, TS, t, { moving: o.moving, dir: o.dir, weapon: weapon().color, armor: armor().color });
    } else if (a.kind === 'm') {
      const e = easeInOut(o.t);
      const px = o.fx + (o.x - o.fx) * e, py = o.fy + (o.y - o.fy) * e;
      DX.Draw.monster(c, o.type, px * TS + TS / 2, py * TS + TS / 2, TS, t + o.home.x, { dir: o.dir });
      if (o.alert) {
        c.fillStyle = '#FF453A'; c.font = '800 ' + Math.round(TS * 0.4) + 'px -apple-system, sans-serif'; c.textAlign = 'center';
        c.fillText('!', px * TS + TS / 2, py * TS - TS * 0.15 + Math.sin(t * 8) * 2);
      }
    } else if (a.kind === 'c') {
      DX.Draw.chest(c, o.x * TS + TS / 2, o.y * TS + TS / 2, TS, o.kind, o.open, t);
    } else if (a.kind === 'b') {
      DX.Draw.monster(c, o.type, o.x * TS + TS / 2, o.y * TS + TS / 2, TS, t, { dir: -1 });
    }
  }

  function drawLight(camX, camY, w, h, t, pal) {
    const L = lctx, s = 0.5;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, light.width, light.height);
    L.fillStyle = 'rgba(5,4,10,0.86)';
    L.fillRect(0, 0, light.width, light.height);
    L.globalCompositeOperation = 'destination-out';
    function hole(x, y, r, a) {
      const sx = (x - camX) * s, sy = (y - camY) * s, sr = r * s;
      if (sx < -sr || sy < -sr || sx > light.width + sr || sy > light.height + sr) return;
      const g = L.createRadialGradient(sx, sy, sr * 0.1, sx, sy, sr);
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.7 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      L.fillStyle = g; L.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }
    const hero = G.hero;
    hole(hero.px * TS + TS / 2, hero.py * TS + TS / 2, TS * (5.6 + Math.sin(t * 7) * 0.08), 1);
    G.torches.forEach(function (tc) {
      if (G.seen[tc.y * G.W + tc.x]) hole(tc.x * TS + TS / 2, tc.y * TS + TS * 0.4, TS * (2.6 + Math.sin(t * 9 + tc.f) * 0.15), 0.85);
    });
    if (G.boss && !G.boss.alive) hole(G.boss.x * TS + TS / 2, G.boss.y * TS + TS / 2, TS * 3, 1);
    ctx.drawImage(light, 0, 0, light.width, light.height, 0, 0, w, h);
    // warm glow around the hero
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, TS * 4);
    g.addColorStop(0, 'rgba(' + pal.light + ',0.10)'); g.addColorStop(1, 'rgba(' + pal.light + ',0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  function updateMini() {
    const c = mctx, W = G.W, H = G.H;
    const s = Math.min(mini.width / W, mini.height / H);
    c.clearRect(0, 0, mini.width, mini.height);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!G.seen[i]) continue;
      const t = G.map[i];
      c.fillStyle = t === T.WALL || t === T.CRACK ? 'rgba(255,255,255,0.35)' : t === T.DOOR ? '#7FDBFF' : t === T.BOSSDOOR ? '#FF453A' : t === T.STAIRS || t === T.PORTAL ? '#30D158' : 'rgba(255,255,255,0.12)';
      c.fillRect(x * s, y * s, Math.ceil(s), Math.ceil(s));
    }
    G.chests.forEach(function (ch) { if (!ch.open && G.seen[ch.y * W + ch.x]) { c.fillStyle = '#F2C14E'; c.fillRect(ch.x * s - 1, ch.y * s - 1, s + 2, s + 2); } });
    c.fillStyle = '#0A84FF';
    c.beginPath(); c.arc(G.hero.x * s + s / 2, G.hero.y * s + s / 2, Math.max(2.5, s * 0.9), 0, Math.PI * 2); c.fill();
  }

  // ---------------------------------------------------------------- HUD
  function renderHud() {
    if (!G) return;
    const hp = D.hero.hp, mx = maxHp();
    const low = hp / mx < 0.3;
    $('#hud').innerHTML =
      '<div class="hud-left">' +
      '<button class="hud-btn" data-hud="menu" aria-label="Menu">' + icon('back', 20) + '</button>' +
      '<div class="hud-card"><div class="hud-title">' + esc(G.world.name) + ' · Floor ' + (G.fi + 1) + ' of ' + DX.FLOORS_PER_WORLD + '</div>' +
      '<div class="hud-bars"><div class="hbar hp' + (low ? ' low' : '') + '">' + icon('heart', 14) + '<div class="htrack"><div style="width:' + clamp(hp / mx * 100, 0, 100) + '%"></div></div><span>' + Math.ceil(hp) + '</span></div>' +
      '<div class="hbar xp"><strong>Lv ' + D.hero.lvl + '</strong><div class="htrack"><div style="width:' + clamp(D.hero.xp / xpNeed(D.hero.lvl) * 100, 0, 100) + '%"></div></div></div></div>' +
      '<div class="hud-quest">' + icon('flame', 14) + '<span>' + esc(objective()) + '</span></div></div></div>' +
      '<div class="hud-right"><div class="hud-chip">' + icon('coin', 16) + '<strong>' + P.coins + '</strong></div>' +
      '<button class="hud-chip btn-chip" data-hud="potion">' + icon('potion', 16) + '<strong>' + D.bag.potion + '</strong></button>' +
      '<button class="hud-chip btn-chip" data-hud="bag">' + icon('bag', 16) + '<span>Bag</span></button></div>';
  }
  $('#hud').addEventListener('click', function (e) {
    const b = e.target.closest('[data-hud]');
    if (!b || mode !== 'map') return;
    if (b.dataset.hud === 'menu') openMenu();
    if (b.dataset.hud === 'potion') usePotion();
    if (b.dataset.hud === 'bag') openBag();
  });

  function usePotion() {
    if (mode !== 'map' && mode !== 'battle') return false;
    if (D.hero.hp >= maxHp()) { toast('Your health is already full.', ''); return false; }
    const kind = D.bag.potion > 0 ? 'potion' : D.bag.elixir > 0 ? 'elixir' : null;
    if (!kind) { toast('You have no potions. Buy some in the shop at the camp.', 'bad'); return false; }
    D.bag[kind] -= 1;
    const before = D.hero.hp;
    heal(kind === 'elixir' ? maxHp() : maxHp() * 0.4);
    toast('You drink a ' + DX.CONSUMABLES[kind].name.toLowerCase() + ' and heal ' + Math.round(D.hero.hp - before) + ' health.', 'good');
    if (G && mode === 'map') { burst(G.hero.x, G.hero.y, '#30D158', 14); floater(G.hero.x, G.hero.y, '+' + Math.round(D.hero.hp - before), '#30D158'); }
    save(); renderHud();
    return true;
  }

  // ================================================================ SHEETS (doors, chests, bag, menu)
  const sheet = $('#sheet');
  let sheetKeys = null;
  function openSheet(html, keys, cls) {
    sheet.className = 'sheet';
    sheet.innerHTML = '<div class="sheet-card ' + (cls || '') + '">' + html + '</div>';
    sheet.hidden = false;
    sheetKeys = keys || null;
    if (mode !== 'battle') mode = 'sheet';
    Object.keys(held).forEach(function (k) { press(k, false); });
  }
  function closeSheet() {
    sheet.hidden = true; sheet.innerHTML = ''; sheetKeys = null;
    if (mode === 'sheet') mode = G ? 'map' : 'camp';
    if (G) renderHud();
  }
  function sheetKey(e) {
    if (sheetKeys) sheetKeys(e);
  }

  function openMenu() {
    openSheet('<h2>Paused</h2><p>Your hero, coins and items are saved. If you leave now, you start this floor again next time.</p>' +
      '<div class="sheet-actions"><button class="btn primary" data-s="resume">' + icon('play', 16) + ' Keep playing</button>' +
      '<button class="btn" data-s="camp">' + icon('map', 16) + ' Back to camp</button></div>' +
      '<div class="keys"><strong>Keys:</strong> move with WASD or arrows · Space or E to open, talk and break cracked walls · Q to drink a potion · I for your bag</div>', function (e) {
      if (e.code === 'Escape') closeSheet();
    });
    sheet.onclick = function (e) {
      const b = e.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'resume') closeSheet();
      if (b.dataset.s === 'camp') { closeSheet(); toCamp(); }
    };
  }

  function openBag() {
    const w = weapon(), a = armor();
    let html = '<div class="sheet-head"><h2>Your bag</h2><button class="icon-btn" data-s="close" aria-label="Close">' + icon('close', 20) + '</button></div>' +
      '<div class="bag-grid">' +
      Object.keys(DX.CONSUMABLES).map(function (k) {
        const c = DX.CONSUMABLES[k];
        return '<div class="bag-item"><div class="shop-ico">' + icon(k === 'scroll' ? 'scroll' : 'potion', 22) + '</div><div class="grow"><strong>' + c.name + ' · ' + D.bag[k] + '</strong><span>' + c.desc + '</span></div>' +
          (k !== 'scroll' ? '<button class="btn" data-use="' + k + '"' + (D.bag[k] ? '' : ' disabled') + '>Drink</button>' : '') + '</div>';
      }).join('') + '</div><h3>Equipped</h3>' +
      '<div class="bag-item"><span class="swatch" style="background:' + w.color + '"></span><div class="grow"><strong>' + esc(w.name) + (D.up.w ? ' +' + D.up.w : '') + '</strong><span>Attack ' + atk() + '</span></div></div>' +
      '<div class="bag-item"><span class="swatch" style="background:' + a.color + '"></span><div class="grow"><strong>' + esc(a.name) + (D.up.a ? ' +' + D.up.a : '') + '</strong><span>Defense ' + def() + '</span></div></div>';
    const better = D.owned.w.length + D.owned.a.length > 2;
    if (better) {
      html += '<h3>Change equipment</h3><div class="chips">' +
        D.owned.w.filter(function (id) { return id !== D.weapon; }).map(function (id) { const x = DX.WEAPONS.find(function (q) { return q.id === id; }); return '<button class="chip" data-eq-w="' + id + '">' + esc(x.name) + ' (+' + x.atk + ')</button>'; }).join('') +
        D.owned.a.filter(function (id) { return id !== D.armor; }).map(function (id) { const x = DX.ARMORS.find(function (q) { return q.id === id; }); return '<button class="chip" data-eq-a="' + id + '">' + esc(x.name) + ' (+' + x.def + ')</button>'; }).join('') + '</div>';
    }
    openSheet(html, function (e) { if (e.code === 'Escape' || e.code === 'KeyI') closeSheet(); });
    sheet.onclick = function (e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s === 'close') closeSheet();
      if (b.dataset.use) { const k = b.dataset.use; if (D.bag[k] > 0 && D.hero.hp < maxHp()) { D.bag[k] -= 1; heal(k === 'elixir' ? maxHp() : maxHp() * 0.4); save(); toast('You feel better.', 'good'); } openBag(); }
      if (b.dataset.eqW) { D.weapon = b.dataset.eqW; save(); openBag(); }
      if (b.dataset.eqA) { D.armor = b.dataset.eqA; save(); openBag(); }
    };
  }

  // ---------------------------------------------------------------- the challenge component
  // Shows one English challenge. cb(correct, seconds) is called after the player has seen the result.
  function challengeHtml(q, o) {
    let html = '';
    if (o.header) html += o.header;
    html += '<div class="q-title">' + esc(q.title) + (o.timeLimit ? '<span class="q-time" data-timer>' + o.timeLimit + 's</span>' : '') + '</div>';
    if (o.timeLimit) html += '<div class="timer"><div data-timer-bar></div></div>';
    html += '<div class="q-prompt' + (q.type === 'en_de' || q.type === 'de_en' ? ' big' : '') + '">' + esc(q.prompt) + '</div>';
    if (q.type === 'gap' && q.hint) html += '<div class="q-hint">German: ' + esc(q.hint) + '</div>';
    if (q.type === 'order') {
      html += '<div class="order-built" data-built></div><div class="order-pool">' + q.mixed.map(function (w, i) {
        return '<button class="token" data-tok="' + i + '">' + esc(w) + '</button>';
      }).join('') + '</div><div class="sheet-actions"><button class="btn" data-undo>Undo</button><button class="btn primary" data-check disabled>Check</button></div>';
    } else {
      html += '<div class="answers n' + q.options.length + '">' + q.options.map(function (op, i) {
        return '<button class="answer" data-ans="' + i + '"><span class="key">' + (i + 1) + '</span><span>' + esc(op) + '</span></button>';
      }).join('') + '</div>';
    }
    html += '<div class="q-foot">';
    if (o.allowScroll && q.options && D.bag.scroll > 0) html += '<button class="btn small" data-scroll>' + icon('scroll', 16) + ' Hint scroll (' + D.bag.scroll + ')</button>';
    if (o.allowPotion) html += '<button class="btn small" data-potion' + (D.bag.potion + D.bag.elixir > 0 ? '' : ' disabled') + '>' + icon('potion', 16) + ' Potion (' + (D.bag.potion + D.bag.elixir) + ')</button>';
    if (o.allowLeave) html += '<button class="btn small" data-leave>Walk away</button>';
    html += '</div><div class="q-result" data-result hidden></div>';
    return html;
  }

  function runChallenge(container, q, o, cb) {
    window.DungeonExplorer.lastQ = q;
    container.innerHTML = challengeHtml(q, o);
    const started = performance.now();
    let done = false, timer = null;
    const built = [];
    function finish(correct, chosen) {
      if (done) return;
      done = true;
      clearInterval(timer);
      const secs = (performance.now() - started) / 1000;
      const rec = DX.Learn.record(q, correct);
      D.stats[correct ? 'right' : 'wrong'] += 1;
      if (correct) P.xp += 2; // every correct answer counts for the EEasy leaderboard
      touchStreak();
      save();
      container.querySelectorAll('button').forEach(function (b) { if (!b.hasAttribute('data-continue')) b.disabled = true; });
      if (q.options) {
        container.querySelectorAll('[data-ans]').forEach(function (b) {
          const i = Number(b.dataset.ans);
          if (i === q.answer) b.classList.add('right');
          else if (i === chosen) b.classList.add('wrong');
        });
      } else {
        container.querySelector('[data-built]').classList.add(correct ? 'right' : 'wrong');
      }
      const res = container.querySelector('[data-result]');
      res.hidden = false;
      if (correct) {
        res.className = 'q-result good';
        res.innerHTML = icon('check', 18) + '<span>' + (o.goodText || 'Correct!') + (rec.mastered ? ' You now know "' + esc(q.word.w) + '". +5 XP' : '') + '</span>';
        setTimeout(function () { cb(true, secs); }, rec.mastered ? 1400 : 750);
      } else {
        res.className = 'q-result bad';
        res.innerHTML = '<div><strong>' + (chosen === -1 ? 'Time is up.' : 'Not quite.') + '</strong> ' + esc(q.explain) + '</div>' +
          '<button class="btn primary" data-continue>Continue</button>';
        let went = false;
        const go = function () { if (went) return; went = true; res.querySelector('[data-continue]').disabled = true; cb(false, secs); };
        res.querySelector('[data-continue]').addEventListener('click', go);
        sheetKeys = function (e) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); go(); } };
      }
    }
    if (o.timeLimit) {
      const bar = container.querySelector('[data-timer-bar]'), lab = container.querySelector('[data-timer]');
      timer = setInterval(function () {
        const left = o.timeLimit - (performance.now() - started) / 1000;
        if (bar) bar.style.width = clamp(left / o.timeLimit * 100, 0, 100) + '%';
        if (lab) lab.textContent = Math.max(0, Math.ceil(left)) + 's';
        if (left <= 0) finish(false, -1);
      }, 100);
    }
    function checkOrder() {
      finish(built.map(function (i) { return q.mixed[i]; }).join(' ') === q.tokens.join(' '));
    }
    function drawBuilt() {
      container.querySelector('[data-built]').innerHTML = built.map(function (i) { return '<span class="token placed">' + esc(q.mixed[i]) + '</span>'; }).join('') || '<span class="placeholder">Your sentence</span>';
      container.querySelectorAll('[data-tok]').forEach(function (b) { b.disabled = built.indexOf(Number(b.dataset.tok)) >= 0; });
      const chk = container.querySelector('[data-check]');
      if (chk) chk.disabled = built.length !== q.mixed.length;
    }
    if (q.type === 'order') drawBuilt();
    container.onclick = function (e) {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.ans !== undefined && !done) finish(Number(b.dataset.ans) === q.answer, Number(b.dataset.ans));
      if (b.dataset.tok !== undefined && !done) { built.push(Number(b.dataset.tok)); drawBuilt(); }
      if (b.hasAttribute('data-undo') && !done) { built.pop(); drawBuilt(); }
      if (b.hasAttribute('data-check') && !done) checkOrder();
      if (b.hasAttribute('data-scroll') && !done && D.bag.scroll > 0) {
        D.bag.scroll -= 1; save();
        let removed = 0;
        container.querySelectorAll('[data-ans]').forEach(function (a) {
          if (removed < 2 && Number(a.dataset.ans) !== q.answer && q.options.length - removed > 2) { a.disabled = true; a.classList.add('gone'); removed++; }
        });
        b.remove();
      }
      if (b.hasAttribute('data-potion') && !done) { if (o.onPotion) o.onPotion(); b.textContent = 'Potion used'; b.disabled = true; }
      if (b.hasAttribute('data-leave') && !done) { done = true; clearInterval(timer); if (o.onLeave) o.onLeave(); }
    };
    sheetKeys = function (e) {
      if (done) return;
      const n = Number(e.key);
      if (q.options && n >= 1 && n <= q.options.length) { const btn = container.querySelector('[data-ans="' + (n - 1) + '"]'); if (btn && !btn.disabled) finish(n - 1 === q.answer, n - 1); }
      if (e.code === 'Escape' && o.onLeave) { done = true; clearInterval(timer); o.onLeave(); }
    };
    return { stop: function () { done = true; clearInterval(timer); } };
  }

  function diffCfg() { return DX.DIFFICULTY[D.diff]; }

  // ---------------------------------------------------------------- doors
  function openDoor(x, y, tile) {
    const boss = tile === T.BOSSDOOR;
    const level = Math.min(3, 1 + Math.floor(G.wi / 2) + (boss ? 1 : 0));
    const type = boss ? 'grammar' : (Math.random() < 0.5 ? 'grammar' : 'def');
    const q = DX.Learn.question(type, diffCfg().options, level);
    const head = '<div class="sheet-head"><div class="sheet-ico">' + icon('door', 24) + '</div><div><h2>' + (boss ? 'The heavy door' : 'A locked door') + '</h2><p>' + (boss ? DX.LINES.bossDoor + ' Answer correctly to open it.' : DX.LINES.locked) + '</p></div></div>';
    openSheet('<div data-q></div>', null, 'challenge');
    runChallenge(sheet.querySelector('[data-q]'), q, { header: head, allowLeave: true, goodText: 'Correct! The rune fades and the door opens.', onLeave: closeSheet }, function (ok) {
      if (ok) {
        G.set(x, y, T.OPEN);
        burst(x, y, boss ? '#FF453A' : '#7FDBFF', 18);
        closeSheet();
        computeVisibility(); distField(); updateMini();
      } else {
        const dmg = 3 + G.wi;
        D.hero.hp = Math.max(1, D.hero.hp - dmg);
        G.hero.hurt = 1;
        floater(G.hero.x, G.hero.y, '-' + dmg, '#FF453A');
        save();
        openDoor(x, y, tile); // a new question straight away
      }
    });
  }

  // ---------------------------------------------------------------- chests
  function openChest(ch) {
    const type = ch.kind === 'wood' ? 'gap' : ch.kind === 'gold' ? 'order' : (Math.random() < 0.5 ? 'order' : 'gap');
    const q = DX.Learn.question(type, diffCfg().options);
    const name = ch.kind === 'wood' ? 'A wooden chest' : ch.kind === 'gold' ? 'A golden chest' : 'A secret treasure';
    const head = '<div class="sheet-head"><div class="sheet-ico gold">' + icon('star', 24) + '</div><div><h2>' + name + '</h2><p>The lock shows a sentence puzzle. Solve it to open the chest.' + (ch.fails ? ' Each wrong try makes the treasure a little smaller.' : '') + '</p></div></div>';
    openSheet('<div data-q></div>', null, 'challenge');
    runChallenge(sheet.querySelector('[data-q]'), q, { header: head, allowLeave: true, goodText: 'Correct! The lock clicks open.', onLeave: closeSheet }, function (ok) {
      if (!ok) { ch.fails += 1; openChest(ch); return; }
      ch.open = true;
      D.stats.chests += 1;
      showLoot(ch);
    });
  }

  function rollGear(kindPref, maxTier) {
    const lists = kindPref === 'w' ? [['w', DX.WEAPONS]] : kindPref === 'a' ? [['a', DX.ARMORS]] : [['w', DX.WEAPONS], ['a', DX.ARMORS]];
    let best = null;
    lists.forEach(function (l) {
      l[1].forEach(function (it) {
        if (it.tier > maxTier || D.owned[l[0]].indexOf(it.id) >= 0) return;
        if (!best || it.tier > best.it.tier || (it.tier === best.it.tier && Math.random() < 0.5)) best = { k: l[0], it: it };
      });
    });
    return best;
  }

  function showLoot(ch) {
    const factor = Math.max(0.4, 1 - ch.fails * 0.3);
    const base = ch.kind === 'wood' ? 10 : ch.kind === 'gold' ? 25 : 45;
    const coins = Math.round((base + G.wi * 12) * factor * rand(0.85, 1.15));
    const lines = [];
    addCoins(coins);
    lines.push([icon('coin', 20), coins + ' coins']);
    const xp = ch.kind === 'wood' ? 10 : 25;
    gainHeroXp(xp + G.wi * 5);
    lines.push([icon('star', 20), (xp + G.wi * 5) + ' hero XP']);
    const gearChance = (ch.kind === 'wood' ? 0.25 : ch.kind === 'gold' ? 0.6 : 1) * factor;
    if (Math.random() < gearChance) {
      const g = rollGear(null, Math.min(4, G.wi + (ch.kind === 'secret' ? 1 : 0)));
      if (g) {
        D.owned[g.k].push(g.it.id);
        const cur = g.k === 'w' ? weapon().atk : armor().def;
        const val = g.k === 'w' ? g.it.atk : g.it.def;
        let txt = g.it.name + ' (' + (g.k === 'w' ? 'attack +' : 'defense +') + val + ')';
        if (val > cur) { if (g.k === 'w') D.weapon = g.it.id; else D.armor = g.it.id; txt += ', equipped'; }
        lines.push([icon(g.k === 'w' ? 'sword' : 'shield', 20), txt]);
      }
    }
    if (Math.random() < (ch.kind === 'wood' ? 0.4 : 0.8)) {
      const k = Math.random() < 0.65 ? 'potion' : Math.random() < 0.6 ? 'scroll' : 'elixir';
      D.bag[k] += 1;
      lines.push([icon(k === 'scroll' ? 'scroll' : 'potion', 20), DX.CONSUMABLES[k].name]);
    }
    burst(ch.x, ch.y, '#F2C14E', 24);
    save();
    openSheet('<div class="loot"><h2>Treasure!</h2>' + lines.map(function (l) { return '<div class="loot-line">' + l[0] + '<span>' + esc(l[1]) + '</span></div>'; }).join('') +
      '<button class="btn primary wide" data-s="ok">Collect</button></div>', function (e) { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') { e.preventDefault(); closeSheet(); } });
    sheet.onclick = function (e) { if (e.target.closest('[data-s=ok]')) closeSheet(); };
    updateMini();
  }

  // ================================================================ BATTLE
  let B = null;
  const BOSS_TALK = {
    lich: 'You should not have come here, little hero. My crypt will be your grave!',
    chief: 'Who dares to enter MY mines? My gold belongs to me!',
    giant: 'Nobody has walked through my caverns for a thousand years. Leave, or freeze!',
    shadow: 'The castle is mine. The light cannot help you here.',
    dragon: 'So you have come for my treasure. Many tried. None of them left.'
  };

  function startBattle(ent, heroFirst) {
    if (mode !== 'map') return;
    const isBoss = ent === G.boss;
    const def = DX.MONSTERS[ent.type];
    const scale = isBoss ? 1 : 1 + G.fi * 0.12;
    const hp = Math.round(def.hp * scale);
    B = {
      ent: ent, def: def, boss: isBoss, hp: hp, maxHp: hp, scale: scale,
      shield: def.ability === 'shield' ? 1 : 0, dot: 0, dotKind: '', combo: 0, first: heroFirst,
      phase: 0, anim: { hero: 0, mon: 0, heroHit: 0, monHit: 0, slash: 0 }, nums: [], parts: [], intro: 1, answered: 0, right: 0
    };
    mode = 'battle';
    Object.keys(held).forEach(function (k) { press(k, false); });
    sheet.innerHTML = '<div class="battle-panel"><div class="battle-info" data-binfo></div><div class="battle-q" data-q></div></div>';
    sheet.className = 'sheet battle';
    document.body.classList.add('battling');
    sheet.hidden = false;
    sheet.onclick = null;
    if (isBoss) {
      const info = sheet.querySelector('[data-q]');
      info.innerHTML = '<div class="boss-talk"><strong>' + esc(def.name) + '</strong><p>"' + esc(BOSS_TALK[ent.type]) + '"</p>' +
        '<p class="note">Boss battle: three phases, each with a harder kind of English challenge.</p><button class="btn primary wide" data-fight>Fight</button></div>';
      info.querySelector('[data-fight]').onclick = nextTurn;
      sheetKeys = function (e) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); nextTurn(); } };
      renderBattleInfo();
    } else {
      nextTurn();
    }
  }

  function bossPhase() {
    const frac = B.hp / B.maxHp;
    let p = 0;
    for (let i = 0; i < DX.BOSS_PHASES.length; i++) { if (frac > DX.BOSS_PHASES[i].until) { p = i; break; } p = i; }
    return p;
  }

  function renderBattleInfo() {
    const el = sheet.querySelector('[data-binfo]');
    if (!el) return;
    const ab = DX.ABILITIES[B.def.ability];
    el.innerHTML = '<div class="bi-name"><strong>' + esc(B.def.name) + '</strong>' + (B.boss ? '<span class="tag boss">' + DX.BOSS_PHASES[B.phase].label + '</span>' : '') + '</div>' +
      (ab ? '<div class="bi-ab">' + esc(ab) + '</div>' : '') +
      (B.dot ? '<div class="bi-ab warn">' + (B.dotKind === 'burn' ? 'You are burning' : 'You are poisoned') + ' (' + B.dot + ' turns)</div>' : '') +
      (B.combo > 1 ? '<div class="bi-ab good">Combo x' + B.combo + ': stronger hits</div>' : '');
  }

  function nextTurn() {
    if (!B) return;
    B.intro = 0;
    const cfg = diffCfg();
    let type = 'en_de', level = 1 + Math.floor(G.wi / 2);
    let time = cfg.time;
    if (B.boss) {
      B.phase = bossPhase();
      type = DX.BOSS_PHASES[B.phase].type;
      if (B.phase === 2 && D.diff === 'hard') type = Math.random() < 0.5 ? 'gap' : 'de_en';
      level = Math.min(3, 1 + Math.floor(G.wi / 2) + B.phase);
      if (time) time = Math.max(8, Math.round(time * (1 - B.phase * 0.15)) + (type === 'gap' || type === 'grammar' ? 6 : 0));
    } else {
      if (B.def.ability === 'curse' || (D.diff === 'hard' && Math.random() < 0.35)) type = 'de_en';
    }
    if (B.def.ability === 'freeze' && time) time = Math.round(time * 0.65);
    if (!time && B.def.ability === 'freeze') time = 25; // even on easy, a freezing monster brings a slow timer
    const q = DX.Learn.question(type, cfg.options, level);
    renderBattleInfo();
    const host = sheet.querySelector('[data-q]');
    runChallenge(host, q, {
      timeLimit: time, allowScroll: true, allowPotion: true,
      onPotion: function () { usePotion(); },
      goodText: 'Correct! You attack.'
    }, function (ok, secs) { resolveTurn(ok, secs); });
  }

  function resolveTurn(ok, secs) {
    B.answered += 1;
    if (ok) {
      B.right += 1;
      B.combo += 1;
      let dmg = atk() * rand(0.9, 1.1) * (1 + Math.min(B.combo - 1, 4) * 0.1);
      let label = '';
      if (secs < 4) { dmg *= 1.5; label = 'Quick strike! '; }
      if (B.first) { dmg *= 1.3; label = 'First strike! '; B.first = false; }
      dmg = Math.round(dmg);
      B.anim.hero = 1;
      setTimeout(function () {
        if (!B) return;
        if (B.shield > 0) {
          B.shield -= 1; battleNum('Blocked', '#7FDBFF', 'mon'); B.anim.monHit = 0.5;
        } else {
          B.hp = Math.max(0, B.hp - dmg); B.anim.monHit = 1; B.anim.slash = 1;
          battleNum((label ? label : '') + '-' + dmg, '#FFD60A', 'mon');
          battleParts('mon', '#FFD60A', 16);
        }
      }, 220);
    } else {
      B.combo = 0;
      monsterAttack(1);
      if (B.def.ability === 'swift') setTimeout(function () { if (B && D.hero.hp > 0) monsterAttack(0.7); }, 500);
      if ((B.def.ability === 'poison' || B.def.ability === 'burn') && B.dot === 0) { B.dot = 3; B.dotKind = B.def.ability; }
      if (B.def.ability === 'explode') {
        setTimeout(function () {
          if (!B) return;
          battleNum('Boom!', '#FF9F0A', 'mon'); battleParts('mon', '#FF9F0A', 30);
          B.hp = 0; B.exploded = true;
        }, 450);
      }
    }
    // damage over time
    if (B.dot > 0 && !(ok === false && B.answered === 1 && B.dot === 3)) {
      setTimeout(function () {
        if (!B) return;
        const d = 2 + G.wi;
        D.hero.hp = Math.max(0, D.hero.hp - d);
        battleNum('-' + d + (B.dotKind === 'burn' ? ' burn' : ' poison'), '#BF5AF2', 'hero');
        B.dot -= 1;
      }, 650);
    }
    setTimeout(afterTurn, 1100);
  }

  function monsterAttack(mult) {
    let base = B.def.atk * B.scale;
    if (B.boss) base *= 1 + B.phase * 0.15;
    if (B.def.ability === 'rage' && B.hp < B.maxHp / 2) base *= 1.5;
    if (B.def.ability === 'explode') base *= 2.2;
    let dmg = Math.max(1, Math.round((base - def() * 0.6) * diffCfg().dmg * rand(0.9, 1.1) * mult));
    B.anim.mon = 1;
    setTimeout(function () {
      if (!B) return;
      D.hero.hp = Math.max(0, D.hero.hp - dmg);
      B.anim.heroHit = 1;
      battleNum('-' + dmg, '#FF453A', 'hero');
      battleParts('hero', '#FF453A', 10);
      if (B.def.ability === 'drain') { B.hp = Math.min(B.maxHp, B.hp + Math.round(dmg * 0.6)); battleNum('+' + Math.round(dmg * 0.6), '#30D158', 'mon'); }
    }, 230);
  }

  function battleNum(text, color, side) { B.nums.push({ text: text, color: color, side: side, life: 1, y: 0 }); }
  function battleParts(side, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = rand(80, 260);
      B.parts.push({ side: side, x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, life: 1, color: color, size: rand(3, 7) });
    }
  }

  function afterTurn() {
    if (!B) return;
    save();
    if (D.hero.hp <= 0) { endBattle(false); return; }
    if (B.hp <= 0) { endBattle(true); return; }
    nextTurn();
  }

  function endBattle(won) {
    const b = B;
    if (!won) {
      B = null; document.body.classList.remove('battling'); sheet.hidden = true; sheet.innerHTML = '';
      defeat('The ' + b.def.name.replace(/^The /, '') + ' was too strong this time.');
      return;
    }
    b.ent.alive = false;
    D.stats.kills += 1;
    const xp = Math.round(b.def.xp * b.scale * (b.exploded ? 0.5 : 1));
    const coins = Math.round(b.def.gold * b.scale * rand(0.8, 1.2) * (b.exploded ? 0.5 : 1));
    addCoins(coins);
    gainHeroXp(xp);
    if (b.boss) {
      D.stats.bosses += 1;
      P.xp += 20; // boss bonus for the EEasy leaderboard
      G.set(b.ent.x, b.ent.y, T.PORTAL);
    }
    save();
    const acc = b.answered ? Math.round(b.right / b.answered * 100) : 100;
    const lines = '<div class="loot-line">' + icon('star', 20) + '<span>' + xp + ' hero XP</span></div>' +
      '<div class="loot-line">' + icon('coin', 20) + '<span>' + coins + ' coins</span></div>' +
      '<div class="loot-line">' + icon('check', 20) + '<span>' + b.right + ' of ' + b.answered + ' answers right (' + acc + ' %)</span></div>' +
      (b.boss ? '<div class="loot-line">' + icon('flame', 20) + '<span>+20 EEasy XP boss bonus</span></div>' : '');
    sheet.className = 'sheet';
    sheet.innerHTML = '<div class="sheet-card"><div class="loot"><h2>' + (b.exploded ? 'It exploded!' : b.boss ? esc(b.def.name) + ' is defeated!' : 'Victory!') + '</h2>' + lines +
      (b.boss ? '<p class="note">A portal opens where the boss stood. Step into it to leave the dungeon.</p>' : '') +
      '<button class="btn primary wide" data-s="ok">Continue</button></div></div>';
    const close = function () { B = null; document.body.classList.remove('battling'); sheet.hidden = true; sheet.innerHTML = ''; mode = 'map'; distField(); renderHud(); updateMini(); };
    sheet.onclick = function (e) { if (e.target.closest('[data-s=ok]')) close(); };
    sheetKeys = function (e) { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); close(); } };
    burst(b.ent.x, b.ent.y, b.def.color, 30);
    // keep the battle scene visible behind the result for a moment
    B.done = true;
  }

  function defeat(reason) {
    mode = 'dead';
    D.hero.hp = maxHp();
    save();
    openSheet('<div class="loot"><h2>You fell</h2><p>' + esc(reason) + ' Your level, coins and items are safe. Every word you practised still counts.</p>' +
      '<div class="sheet-actions"><button class="btn primary" data-s="retry">Try this floor again</button><button class="btn" data-s="camp">Back to camp</button></div></div>', null);
    mode = 'dead';
    sheet.onclick = function (e) {
      const b = e.target.closest('[data-s]'); if (!b) return;
      sheet.hidden = true; sheet.innerHTML = '';
      if (b.dataset.s === 'retry') { D.run.seed = (Math.random() * 1e9) | 0; save(); fade(startFloor); }
      else toCamp();
    };
  }

  function worldCleared() {
    const wi = G.wi;
    const first = D.cleared.indexOf(wi) < 0;
    if (first) D.cleared.push(wi);
    if (wi + 1 > D.unlocked && wi + 1 < DX.WORLDS.length) D.unlocked = wi + 1;
    const bonus = first ? 100 + wi * 50 : 30;
    addCoins(bonus);
    D.run = null;
    D.hero.hp = maxHp();
    save();
    const last = wi === DX.WORLDS.length - 1;
    openSheet('<div class="loot"><h2>' + esc(G.world.name) + ' cleared!</h2>' +
      '<div class="loot-line">' + icon('coin', 20) + '<span>' + bonus + ' coins reward</span></div>' +
      (first && !last ? '<div class="loot-line">' + icon('map', 20) + '<span>New world unlocked: ' + esc(DX.WORLDS[wi + 1].name) + '</span></div>' : '') +
      (last ? '<p>You defeated the Ancient Dragon and finished every dungeon. You are a true English hero! Play again on Hard to train even more words.</p>' : '') +
      '<button class="btn primary wide" data-s="camp">Back to camp</button></div>', null);
    sheet.onclick = function (e) { if (e.target.closest('[data-s=camp]')) { closeSheet(); toCamp(); } };
  }

  function toCamp() {
    mode = 'camp';
    G = null; B = null;
    document.body.classList.remove('battling');
    sheet.hidden = true;
    renderCamp();
  }

  // ---------------------------------------------------------------- battle render
  function renderBattle(dt) {
    const c = ctx, w = view.width / DPR, h = view.height / DPR;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const pal = G.world.pal, t = now / 1000;
    // background: the dungeon floor in perspective
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, pal.fog); sky.addColorStop(0.55, pal.wall); sky.addColorStop(1, pal.fog);
    c.fillStyle = sky; c.fillRect(0, 0, w, h);
    const panelH = sheet.querySelector('.battle-panel') ? sheet.querySelector('.battle-panel').offsetHeight : h * 0.5;
    const stageH = Math.max(160, h - panelH);
    const ground = stageH * 0.72;
    c.fillStyle = pal.floor; c.fillRect(0, ground, w, h - ground);
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? pal.floor2 : pal.floor; c.fillRect(i * w / 12, ground, w / 12, 12); }
    // pillars
    for (let i = 0; i < 4; i++) {
      const px = (i + 0.5) * w / 4;
      c.fillStyle = pal.wall; c.fillRect(px - 16, 0, 32, ground);
      c.fillStyle = pal.wallTop; c.fillRect(px - 20, ground - 10, 40, 10);
    }
    const lg = c.createRadialGradient(w / 2, ground, 20, w / 2, ground, Math.max(w, h) * 0.7);
    lg.addColorStop(0, 'rgba(' + pal.light + ',0.25)'); lg.addColorStop(1, 'rgba(0,0,0,0.6)');
    c.fillStyle = lg; c.fillRect(0, 0, w, h);

    const size = clamp(Math.min(w / 5, stageH * 0.42), 70, 170);
    const A = B.anim;
    const hx = w * 0.28 + A.hero * w * 0.22 * Math.sin(Math.min(1, A.hero) * Math.PI) - A.heroHit * 10;
    const mx = w * 0.72 - A.mon * w * 0.22 * Math.sin(Math.min(1, A.mon) * Math.PI) + A.monHit * 12;
    const hy = ground - size * 0.25, my = ground - size * (B.boss ? 0.35 : 0.25);
    DX.Draw.hero(c, hx, hy, size, t, { dir: 1, weapon: weapon().color, armor: armor().color, swing: A.hero > 0 ? 1 - A.hero : 0 });
    if (!B.done || A.monHit > 0) DX.Draw.monster(c, B.ent.type, mx, my, size, t, { dir: -1, flash: A.monHit, alpha: B.hp <= 0 ? Math.max(0, A.monHit) : 1 });
    if (A.slash > 0) {
      c.strokeStyle = 'rgba(255,255,255,' + A.slash + ')'; c.lineWidth = 6 * A.slash;
      c.beginPath(); c.arc(mx, my - size * 0.1, size * 0.45, -2.2 + (1 - A.slash), -0.6 + (1 - A.slash)); c.stroke();
    }
    if (B.shield > 0) { c.strokeStyle = 'rgba(127,219,255,' + (0.5 + Math.sin(t * 4) * 0.2) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(mx, my - size * 0.1, size * 0.62, 0, Math.PI * 2); c.stroke(); }
    // decay animations
    ['hero', 'mon', 'heroHit', 'monHit', 'slash'].forEach(function (k) { A[k] = Math.max(0, A[k] - dt * 2.6); });

    // health bars on the stage
    const barW = Math.min(240, w * 0.36);
    stageBar(c, w * 0.28 - barW / 2, 16, barW, 'You', D.hero.hp, maxHp(), '#30D158');
    stageBar(c, w * 0.72 - barW / 2, 16, barW, B.def.name, B.hp, B.maxHp, '#FF453A');

    // particles and numbers
    B.parts = B.parts.filter(function (p) {
      p.life -= dt * 1.5; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const ox = p.side === 'mon' ? mx : hx, oy = (p.side === 'mon' ? my : hy) - size * 0.2;
      c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.color; c.fillRect(ox + p.x, oy + p.y, p.size, p.size);
      return p.life > 0;
    });
    c.globalAlpha = 1;
    c.textAlign = 'center';
    c.font = '800 ' + Math.round(size * 0.22) + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    B.nums = B.nums.filter(function (n) {
      n.life -= dt * 0.7; n.y += dt * 50;
      const ox = n.side === 'mon' ? mx : hx, oy = (n.side === 'mon' ? my : hy) - size * 0.75 - n.y;
      c.globalAlpha = clamp(n.life * 2, 0, 1);
      c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.65)'; c.strokeText(n.text, ox, oy);
      c.fillStyle = n.color; c.fillText(n.text, ox, oy);
      return n.life > 0;
    });
    c.globalAlpha = 1;
  }
  function stageBar(c, x, y, w, name, v, max, color) {
    DX.Draw.rr(c, x, y, w, 46, 12, 'rgba(255,255,255,0.92)');
    c.fillStyle = '#1C1C1E'; c.textAlign = 'left';
    c.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    c.fillText(name, x + 12, y + 19);
    c.textAlign = 'right'; c.fillText(Math.ceil(v) + ' / ' + max, x + w - 12, y + 19);
    DX.Draw.rr(c, x + 12, y + 28, w - 24, 8, 4, 'rgba(0,0,0,0.12)');
    if (v > 0) DX.Draw.rr(c, x + 12, y + 28, Math.max(8, (w - 24) * clamp(v / max, 0, 1)), 8, 4, color);
  }

  // ================================================================ main loop
  function frame(ts) {
    requestAnimationFrame(frame);
    now = ts;
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    if (!G || $('#play').hidden) return;
    if (mode === 'map') {
      const h = G.hero;
      if (h.t < 1) {
        h.t = Math.min(1, h.t + dt / 0.15);
        if (h.t >= 1) { h.moving = false; arrive(); }
      }
      if (mode === 'map' && h.t >= 1) {
        const d = order[order.length - 1];
        if (d && held[d]) { tryStep(DIRS[d][0], DIRS[d][1]); }
      }
      if (mode === 'map') { updateMonsters(); updateSpikes(); }
    }
    if (mode === 'battle' && B) renderBattle(dt);
    else renderMap(dt);
  }

  // ================================================================ camp events
  $('#camp').addEventListener('click', function (e) {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.campTab) { campTab = b.dataset.campTab; renderCamp(); }
    if (b.dataset.enter !== undefined) enterWorld(Number(b.dataset.enter));
    if (b.dataset.diff) { D.diff = b.dataset.diff; save(); renderCamp(); }
    if (b.dataset.equipW) { D.weapon = b.dataset.equipW; save(); renderCamp(); }
    if (b.dataset.equipA) { D.armor = b.dataset.equipA; save(); renderCamp(); }
    if (b.dataset.upgrade) {
      const k = b.dataset.upgrade, cost = DX.upgradeCost(D.up[k]);
      if (P.coins >= cost && D.up[k] < DX.UPGRADE_MAX) { addCoins(-cost); D.up[k] += 1; save(); toast('Upgrade done. Your ' + (k === 'w' ? 'weapon' : 'armor') + ' is stronger now.', 'good'); renderCamp(); }
    }
    if (b.dataset.buy) {
      const k = b.dataset.buy, price = DX.CONSUMABLES[k].price;
      if (P.coins >= price) { addCoins(-price); D.bag[k] += 1; save(); toast('You bought a ' + DX.CONSUMABLES[k].name.toLowerCase() + '.', 'good'); renderCamp(); }
    }
  });

  // ================================================================ boot
  async function loadProgress() {
    if (Store.online) {
      await Store.getSession();
      if (Store.user) return await Store.load();
      guest = true;
      try { return JSON.parse(localStorage.getItem(GUEST_KEY)) || {}; } catch (e) { return {}; }
    }
    return await Store.load(); // demo mode: the app itself saves on this device
  }

  async function boot() {
    setupTouch();
    Store.setSaveErrorHandler(function () { toast('Could not save your progress. Check your internet connection.', 'bad'); });
    try {
      const progress = await loadProgress();
      prepare(progress);
      if (D.hero.hp == null) D.hero.hp = maxHp();
      $('#boot').remove();
      renderCamp();
      const q = new URLSearchParams(location.search);
      if (q.get('world') !== null && Number(q.get('world')) <= D.unlocked) enterWorld(Number(q.get('world')));
    } catch (err) {
      console.error(err);
      $('#boot-msg').innerHTML = 'Your progress could not be loaded (' + esc(err.message || 'unknown error') + ').<br><button class="btn primary" onclick="location.reload()">Try again</button> <a class="btn" href="../../">Back to EEasy</a>';
      $('#boot .spinner').remove();
    }
    requestAnimationFrame(frame);
  }

  // test hook for automated checks
  window.DungeonExplorer = { lastQ: null, get G() { return G; }, get D() { return D; }, get P() { return P; }, get B() { return B; }, get mode() { return mode; }, enterWorld: enterWorld, startBattle: startBattle, tryStep: tryStep };

  boot();
})();
