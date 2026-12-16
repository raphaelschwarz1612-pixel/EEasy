// Treasure Hunter: The Lost Temple
// A side-view exploration game for EEasy. English is the tool that opens the temple:
// word doors, grammar runes that switch off traps, carved murals (reading) that open secret walls,
// clue tablets and a treasure map that say where hidden keys are, and sentence puzzles in chests.
// Progress is saved in the player's EEasy account (js/store.js): xp, coins, wordStats, learning/known,
// streak and progress.games.treasureHunter.

(function () {
  'use strict';
  const Store = window.Store;
  const Learn = window.THLearn;
  const Art = window.THArt;
  const LEVELS = window.TH_LEVELS;
  const MAPS = window.TH_MAPS;
  const ARTIFACTS = window.TH_ARTIFACTS;
  const GAME_ID = 'treasureHunter';
  const GUEST_KEY = 'eeasy-treasure-hunter-guest';
  const HINT_COST = 10;
  const REST_COST = 15;
  const MAX_HEARTS = 5;

  // roundRect for older browsers
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rr = Array.isArray(r) ? r[0] : r || 0;
      this.moveTo(x + rr, y); this.arcTo(x + w, y, x + w, y + h, rr); this.arcTo(x + w, y + h, x, y + h, rr);
      this.arcTo(x, y + h, x, y, rr); this.arcTo(x, y, x + w, y, rr); this.closePath();
    };
  }

  const $ = function (id) { return document.getElementById(id); };
  const canvas = $('game');
  const ctx = canvas.getContext('2d');

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  // ======================================================================
  // Saving: the shared EEasy progress row (or a guest copy on this device)
  // ======================================================================
  const Save = {
    progress: null,
    mode: 'demo', // 'online' (signed in), 'demo' (no Supabase keys: app's local save), 'guest'
    timer: null,
    dirty: false,

    th: function () {
      const p = this.progress;
      if (!p.games || typeof p.games !== 'object') p.games = {};
      let t = p.games[GAME_ID];
      if (!t || typeof t !== 'object') t = p.games[GAME_ID] = {};
      if (!t.v) Object.assign(t, { v: 1, unlocked: 1, completed: {}, artifacts: {}, chests: {}, difficulty: 'normal', finished: false, right: 0, wrong: 0 });
      ['completed', 'artifacts', 'chests'].forEach(function (k) { if (!t[k] || typeof t[k] !== 'object') t[k] = {}; });
      return t;
    },

    normalize: function (p) {
      p = p && typeof p === 'object' ? p : {};
      if (!p.known) p.known = {};
      if (!p.learning) p.learning = {};
      if (!Array.isArray(p.quizzes)) p.quizzes = [];
      if (typeof p.xp !== 'number') p.xp = 0;
      if (typeof p.coins !== 'number') p.coins = 0;
      if (!p.streak) p.streak = { last: null, count: 0 };
      if (!p.wordStats || typeof p.wordStats !== 'object') p.wordStats = {};
      return p;
    },

    commit: function () {
      this.dirty = true;
      clearTimeout(this.timer);
      const self = this;
      this.timer = setTimeout(function () { self.flush(); }, 1200);
    },

    flush: function () {
      clearTimeout(this.timer);
      if (!this.dirty || !this.progress) return;
      this.dirty = false;
      try {
        if (this.mode === 'guest') localStorage.setItem(GUEST_KEY, JSON.stringify(this.progress));
        else Store.save(this.progress);
      } catch (e) { toast('Your progress could not be saved on this device.', ''); }
    }
  };

  function touchStreak() {
    const s = Save.progress.streak;
    const d = new Date();
    const key = function (x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const today = key(d);
    if (s.last === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    s.count = s.last === key(y) ? s.count + 1 : 1;
    s.last = today;
  }

  function addXP(n) { Save.progress.xp = (Save.progress.xp || 0) + n; G.levelXP += n; hud(); Save.commit(); }
  function addCoins(n) { Save.progress.coins = Math.max(0, (Save.progress.coins || 0) + n); if (n > 0) G.levelCoins += n; hud(); Save.commit(); }

  // ======================================================================
  // Game state
  // ======================================================================
  const G = {
    running: false, paused: true, levelIdx: 0, L: null,
    W: 0, H: 0, tiles: null, dyn: null, objs: [], coins: [], beetles: [], blocks: [], plats: [], parts: [], floats: [],
    p: null, cam: { x: 0, y: 0 }, t: 0, shake: 0,
    hearts: MAX_HEARTS, hasKey: false, start: null, checkpoint: null, lastSafe: null,
    levelXP: 0, levelCoins: 0, newArtifacts: [], journal: [], goal: '', near: null,
    TS: 40, cw: 0, ch: 0, dpr: 1, tilesCache: null, bg: null
  };

  const SOLID_TILES = { '#': 1 };
  const INTERACT = { N: 'Talk', I: 'Read', G: 'Read', Q: 'Pick up', D: 'Unlock', R: 'Fix rune', M: 'Read', C: 'Open', S: 'Search', s: 'Search', V: 'Search', U: 'Search', Y: 'Search', L: 'Search', K: 'Rest', E: 'Open gate', Z: 'Open seal', J: 'Take' };
  const NAMES = { S: 'the large stone statue', s: 'the small statue', V: 'the vase', U: 'the urn', Y: 'the stone head', L: 'the lion statue' };

  function solidAt(x, y) {
    if (x < 0 || x >= G.W) return true;
    if (y < 0) return !!G.L && G.L.theme !== 'jungle' ? true : false;
    if (y >= G.H) return false;
    return SOLID_TILES[G.tiles[y][x]] === 1 || G.dyn[y][x] === 1;
  }
  function tileAt(x, y) { return (x < 0 || y < 0 || x >= G.W || y >= G.H) ? '#' : G.tiles[y][x]; }
  function ladderAt(x, y) { return tileAt(x, y) === 'H'; }
  function oneWayAt(x, y) {
    const c = tileAt(x, y);
    return c === '=' || (c === 'H' && tileAt(x, y - 1) !== 'H');
  }

  // ---------- load a level from its map ----------
  function loadLevel(idx) {
    const L = LEVELS[idx];
    const rows = MAPS[L.id];
    const th = Save.th();
    G.levelIdx = idx; G.L = L;
    G.H = rows.length; G.W = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    G.tiles = []; G.dyn = [];
    G.objs = []; G.coins = []; G.beetles = []; G.blocks = []; G.plats = []; G.parts = []; G.floats = [];
    G.hearts = MAX_HEARTS; G.hasKey = false; G.levelXP = 0; G.levelCoins = 0; G.newArtifacts = []; G.journal = []; G.t = 0;
    const count = {};
    const stops = [];
    for (let y = 0; y < G.H; y++) {
      const row = rows[y].padEnd(G.W, '.').split('');
      G.tiles.push(row); G.dyn.push(new Array(G.W).fill(0));
    }
    for (let y = 0; y < G.H; y++) {
      for (let x = 0; x < G.W; x++) {
        const c = G.tiles[y][x];
        if ('#=H^~.'.indexOf(c) >= 0) continue;
        const n = count[c] = (count[c] || 0);
        count[c]++;
        if (c === 'P') { G.start = { x: x + 0.19, y: y + 1 - 1.4 }; G.tiles[y][x] = '.'; continue; }
        if (c === ':') { stops.push(x); G.tiles[y][x] = '.'; continue; }
        if (c === 'o') { G.coins.push({ x: x + 0.5, y: y + 0.5, taken: false, ph: Math.random() * 6 }); G.tiles[y][x] = '.'; continue; }
        if (c === 'b') { G.beetles.push({ x: x + 0.1, y: y + 0.45, w: 0.8, h: 0.55, vy: 0, dir: -1, dead: 0, alive: true }); G.tiles[y][x] = '.'; continue; }
        if (c === 'O') { G.blocks.push({ x: x + 0.02, y: y, w: 0.96, h: 1, vy: 0 }); G.tiles[y][x] = '.'; continue; }
        if (c === 'm') { G.plats.push({ x: x, y: y, w: 3, h: 0.45, x0: x, x1: x, dir: 1, dx: 0 }); G.tiles[y][x] = '.'; continue; }
        const o = { type: c, n: n, x: x, y: y, w: 1, h: 1, state: 0, anim: 0 };
        if (c === 'p') { G.objs.push(o); continue; } // slot stays as tile 'p' (not solid)
        if (c === 'W' || c === 'g' || c === 'X') { G.dyn[y][x] = 1; G.objs.push(o); continue; }
        G.tiles[y][x] = '.';
        if (c === 'D') { o.y = y - 1; o.h = 2; G.dyn[y][x] = 1; G.dyn[y - 1][x] = 1; }
        if (c === 'S' || c === 'E' || c === 'Z' || c === 'N') { o.y = y - 1; o.h = 2; }
        if (c === 'M') { o.y = y - 1; o.h = 2; o.x = x - 0.5; o.w = 2; }
        if (c === 'E') { o.x = x - 0.5; o.w = 2; }
        if (c === 'Z') { o.tx = x; o.x = x - 0.2; o.w = 1.4; G.dyn[y][x] = 1; G.dyn[y - 1][x] = 1; o.step = 0; }
        if (c === 'J') { o.y = y - 1; o.h = 2; }
        if (c === 'A') {
          o.id = (L.artifacts || [])[n];
          if (!o.id || th.artifacts[o.id]) o.state = 2; // already found: shown as an outline
        }
        if (c === 'C') {
          o.cfg = (L.chests || [])[n] || {};
          if (th.chests[L.id + ':' + n]) o.state = 2;
        }
        G.objs.push(o);
      }
    }
    // moving ledges travel to the nearest stop marker on their right
    G.plats.forEach(function (pl) {
      const s = stops.filter(function (sx) { return sx > pl.x; }).sort(function (a, b) { return a - b; })[0];
      pl.x1 = (s || pl.x + 6) - pl.w + 1;
    });
    // link fires to the nearest rune, secret walls to the nearest mural, gates to the nearest plate
    function nearest(o, type) {
      let best = null, bd = 1e9;
      G.objs.forEach(function (q) { if (q.type === type) { const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; best = q; } } });
      return best;
    }
    G.objs.forEach(function (o) {
      if (o.type === 'F') { o.link = nearest(o, 'R'); o.state = 1; }
      if (o.type === 'W') o.link = nearest(o, 'M');
      if (o.type === 'g') o.link = nearest(o, 'p');
    });
    // clues
    G.clues = (L.clues || []).map(function (c) { return { cfg: c, read: false, found: false }; });

    G.p = { x: G.start.x, y: G.start.y, w: 0.62, h: 1.4, vx: 0, vy: 0, onGround: false, onLadder: false, facing: 1, coyote: 0, jumpBuf: 0, inv: 0, phase: 0, ride: null, drop: 0, pushing: false, flash: 0 };
    G.checkpoint = { x: G.start.x, y: G.start.y };
    G.lastSafe = { x: G.start.x, y: G.start.y };
    G.goal = L.goal;
    Learn.setup(Save.progress, L.id, th.difficulty);
    Learn.resetSession();
    G.bg = null;
    resize();
    snapCamera();
    hud();
  }

  // ======================================================================
  // Input
  // ======================================================================
  const keys = { left: false, right: false, up: false, down: false, jump: false };
  let jumpPressed = false, actionPressed = false;
  const KEYMAP = {
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ' ': 'jump'
  };
  window.addEventListener('keydown', function (e) {
    if (!$('modal').classList.contains('hidden')) { modalKey(e); return; }
    if (e.target && (e.target.tagName === 'INPUT')) return;
    if (!G.running) return;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); pauseMenu(); return; }
    if (e.key === 'j' || e.key === 'J') { e.preventDefault(); openJournal(); return; }
    if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) actionPressed = true; return; }
    const k = KEYMAP[e.key];
    if (k) {
      e.preventDefault();
      if ((k === 'jump' || k === 'up') && !keys[k] && !e.repeat) jumpPressed = true;
      keys[k] = true;
    }
  });
  window.addEventListener('keyup', function (e) {
    const k = KEYMAP[e.key];
    if (k) keys[k] = false;
  });
  window.addEventListener('blur', function () { Object.keys(keys).forEach(function (k) { keys[k] = false; }); });

  // touch buttons (multi-touch: each finger holds its own button)
  const touchHeld = {};
  function setupTouch() {
    document.querySelectorAll('.tbtn').forEach(function (b) {
      const k = b.dataset.k;
      function down(e) {
        e.preventDefault();
        try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        touchHeld[e.pointerId] = k;
        b.classList.add('on');
        if (k === 'action') actionPressed = true;
        else { if (k === 'jump' || k === 'up') { if (!keys[k]) jumpPressed = k === 'jump' || jumpPressed; } keys[k] = true; }
      }
      function up(e) {
        if (touchHeld[e.pointerId] !== k) return;
        delete touchHeld[e.pointerId];
        b.classList.remove('on');
        if (k !== 'action') {
          const still = Object.keys(touchHeld).some(function (id) { return touchHeld[id] === k; });
          if (!still) keys[k] = false;
        }
      }
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
  }
  const isTouch = ('ontouchstart' in window) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  // ======================================================================
  // Physics
  // ======================================================================
  const PH = { run: 7.2, accel: 55, friction: 48, air: 30, grav: 36, jump: 16, maxFall: 20, climb: 5 };

  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  function moveX(e, dx) {
    e.x += dx;
    const y0 = Math.floor(e.y + 0.01), y1 = Math.floor(e.y + e.h - 0.01);
    if (dx > 0) {
      const tx = Math.floor(e.x + e.w);
      for (let y = y0; y <= y1; y++) if (solidAt(tx, y)) { e.x = tx - e.w - 0.0001; return true; }
    } else if (dx < 0) {
      const tx = Math.floor(e.x);
      for (let y = y0; y <= y1; y++) if (solidAt(tx, y)) { e.x = tx + 1.0001; return true; }
    }
    return false;
  }

  function moveY(e, dy, oneWay) {
    const prevBottom = e.y + e.h;
    e.y += dy;
    const x0 = Math.floor(e.x + 0.01), x1 = Math.floor(e.x + e.w - 0.01);
    if (dy > 0) {
      const ty = Math.floor(e.y + e.h);
      for (let x = x0; x <= x1; x++) {
        if (solidAt(x, ty) || (oneWay && oneWayAt(x, ty) && prevBottom <= ty + 0.02)) { e.y = ty - e.h; return 1; }
      }
    } else if (dy < 0) {
      const ty = Math.floor(e.y);
      for (let x = x0; x <= x1; x++) if (solidAt(x, ty)) { e.y = ty + 1.0001; return -1; }
    }
    return 0;
  }

  function blockFits(b) {
    // is the block's box free of solid tiles and other blocks?
    const x0 = Math.floor(b.x + 0.01), x1 = Math.floor(b.x + b.w - 0.01), y0 = Math.floor(b.y + 0.01), y1 = Math.floor(b.y + b.h - 0.01);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (solidAt(x, y)) return false;
    return true;
  }

  function updateBlocks(dt) {
    G.blocks.forEach(function (b) {
      // slide into a gap when its centre is over it
      const cx = b.x + b.w / 2, tx = Math.floor(cx), below = Math.floor(b.y + b.h + 0.05);
      if (!solidAt(tx, below) && !oneWayAt(tx, below) && Math.abs(cx - (tx + 0.5)) < 0.3 && b.vy === 0) b.x = tx + 0.02;
      b.vy = Math.min(PH.maxFall, b.vy + PH.grav * dt);
      const hit = moveY(b, b.vy * dt, true);
      if (hit) { if (b.vy > 6) { dust(b.x + 0.5, b.y + 1, 8); G.shake = Math.max(G.shake, 0.15); } b.vy = 0; }
    });
  }

  function updatePlats(dt) {
    G.plats.forEach(function (pl) {
      const old = pl.x;
      pl.x += pl.dir * 2.3 * dt;
      if (pl.x >= pl.x1) { pl.x = pl.x1; pl.dir = -1; }
      if (pl.x <= pl.x0) { pl.x = pl.x0; pl.dir = 1; }
      pl.dx = pl.x - old;
    });
  }

  function updatePlayer(dt) {
    const p = G.p;
    const L = keys.left, R = keys.right, U = keys.up, D = keys.down;
    const dir = (R ? 1 : 0) - (L ? 1 : 0);
    if (dir) p.facing = dir;
    p.inv = Math.max(0, p.inv - dt);
    p.drop = Math.max(0, p.drop - dt);
    const cx = Math.floor(p.x + p.w / 2);

    // carried by a moving ledge
    if (p.ride) {
      const pl = p.ride;
      if (p.x + p.w > pl.x && p.x < pl.x + pl.w && Math.abs(p.y + p.h - pl.y) < 0.05) moveX(p, pl.dx);
      else p.ride = null;
    }

    // grab a ladder
    if (!p.onLadder) {
      const bodyLadder = ladderAt(cx, Math.floor(p.y + p.h * 0.5)) || ladderAt(cx, Math.floor(p.y + p.h - 0.1));
      const topLadder = p.onGround && ladderAt(cx, Math.floor(p.y + p.h + 0.05));
      if ((U && bodyLadder && !jumpPressedByJumpKey()) || (D && topLadder)) {
        p.onLadder = true; p.vx = 0; p.vy = 0; p.ride = null;
        p.x = cx + 0.5 - p.w / 2;
      }
    }

    if (p.onLadder) {
      p.vy = (D ? 1 : 0) * PH.climb - (U ? 1 : 0) * PH.climb;
      p.vx = dir * 3;
      if (p.vy) p.phase += dt * 10;
      moveX(p, p.vx * dt);
      const hit = moveY(p, p.vy * dt, false);
      const still = ladderAt(cx, Math.floor(p.y + p.h * 0.5)) || ladderAt(cx, Math.floor(p.y + p.h - 0.05));
      p.onGround = hit === 1;
      if (keys.jump && jumpPressed) { p.onLadder = false; p.vy = -PH.jump * 0.75; jumpPressed = false; }
      else if (!still || (hit === 1 && D)) { p.onLadder = false; }
      else if (hit === 1 && !U) { p.onLadder = false; }
      if (!p.onLadder && !still && U) {
        // climbed out at the top: step onto the ladder top
        p.vy = 0;
        const fy = Math.floor(p.y + p.h);
        if (oneWayAt(cx, fy) && p.y + p.h - fy < 0.6) { p.y = fy - p.h; p.onGround = true; }
      }
      return;
    }

    // walking / running
    const target = dir * PH.run * (p.pushing ? 0.38 : 1);
    const a = p.onGround ? (dir ? PH.accel : PH.friction) : PH.air;
    if (p.vx < target) p.vx = Math.min(target, p.vx + a * dt);
    else if (p.vx > target) p.vx = Math.max(target, p.vx - a * dt);

    // jumping (with a little forgiveness on edges and early presses)
    p.coyote = p.onGround ? 0.1 : Math.max(0, p.coyote - dt);
    if (jumpPressed) { p.jumpBuf = 0.13; jumpPressed = false; }
    else p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    if (p.jumpBuf > 0 && p.coyote > 0) {
      p.vy = -PH.jump; p.onGround = false; p.coyote = 0; p.jumpBuf = 0; p.ride = null;
      dust(p.x + p.w / 2, p.y + p.h, 5);
      sfx('jump');
    }
    if (!keys.jump && !keys.up && p.vy < -5) p.vy = -5; // short hop when released
    p.vy = Math.min(PH.maxFall, p.vy + PH.grav * dt);
    if (D && p.onGround && !ladderAt(cx, Math.floor(p.y + p.h + 0.05))) {
      const fx0 = Math.floor(p.x + 0.01), fx1 = Math.floor(p.x + p.w - 0.01), fy = Math.floor(p.y + p.h + 0.05);
      let ledge = true;
      for (let x = fx0; x <= fx1; x++) if (!(tileAt(x, fy) === '=' || !solidAt(x, fy) && !oneWayAt(x, fy))) ledge = false;
      if (ledge && (tileAt(fx0, fy) === '=' || tileAt(fx1, fy) === '=')) p.drop = 0.25;
    }

    // horizontal move + pushing blocks
    const dx = p.vx * dt;
    moveX(p, dx);
    p.pushing = false;
    G.blocks.forEach(function (b) {
      if (!overlap(p, b)) return;
      if (dx > 0 && p.x < b.x) {
        if (p.onGround && b.vy === 0) {
          const want = p.x + p.w - b.x;
          const ox = b.x; b.x += want;
          if (!blockFits(b) || G.blocks.some(function (o) { return o !== b && overlap(o, b); })) b.x = ox;
          p.pushing = true;
        }
        p.x = b.x - p.w - 0.0001;
      } else if (dx < 0 && p.x > b.x) {
        if (p.onGround && b.vy === 0) {
          const want = b.x + b.w - p.x;
          const ox = b.x; b.x -= want;
          if (!blockFits(b) || G.blocks.some(function (o) { return o !== b && overlap(o, b); })) b.x = ox;
          p.pushing = true;
        }
        p.x = b.x + b.w + 0.0001;
      }
    });

    // vertical move
    const prevBottom = p.y + p.h;
    const hit = moveY(p, p.vy * dt, p.drop <= 0);
    let ground = false;
    if (hit === 1) { ground = true; if (p.vy > 12) { dust(p.x + p.w / 2, p.y + p.h, 6); sfx('land'); } p.vy = 0; }
    else if (hit === -1) p.vy = 0;
    // blocks and moving ledges as floors
    if (p.vy >= 0) {
      G.blocks.forEach(function (b) {
        if (p.x + p.w > b.x + 0.05 && p.x < b.x + b.w - 0.05 && prevBottom <= b.y + 0.05 && p.y + p.h >= b.y) { p.y = b.y - p.h; p.vy = 0; ground = true; }
      });
      if (p.drop <= 0) G.plats.forEach(function (pl) {
        if (p.x + p.w > pl.x && p.x < pl.x + pl.w && prevBottom <= pl.y + 0.06 && p.y + p.h >= pl.y) { p.y = pl.y - p.h; p.vy = 0; ground = true; p.ride = pl; }
      });
    }
    // standing still on a floor (no fall this frame)
    if (!ground && p.vy === 0) ground = standing(p);
    p.onGround = ground;
    if (p.onGround && Math.abs(p.vx) > 0.5) {
      p.phase += dt * Math.abs(p.vx) * 2.1;
      if (Math.random() < dt * 6) dust(p.x + p.w / 2, p.y + p.h, 1);
    }
  }

  function jumpPressedByJumpKey() { return keys.jump && !keys.up; }

  function standing(p) {
    const fy = Math.floor(p.y + p.h + 0.02);
    const x0 = Math.floor(p.x + 0.01), x1 = Math.floor(p.x + p.w - 0.01);
    for (let x = x0; x <= x1; x++) if (solidAt(x, fy) || (oneWayAt(x, fy) && Math.abs(p.y + p.h - fy) < 0.02)) return true;
    return false;
  }

  // ---------- hazards ----------
  function hazardHit() {
    const p = G.p;
    const box = { x: p.x + 0.08, y: p.y + 0.1, w: p.w - 0.16, h: p.h - 0.12 };
    const x0 = Math.floor(box.x), x1 = Math.floor(box.x + box.w), y0 = Math.floor(box.y), y1 = Math.floor(box.y + box.h);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = tileAt(x, y);
      if (c === '^' && overlap(box, { x: x + 0.1, y: y + 0.45, w: 0.8, h: 0.55 })) return 'spikes';
      if (c === '~' && overlap(box, { x: x, y: y + 0.35, w: 1, h: 0.65 })) return 'water';
    }
    for (let i = 0; i < G.objs.length; i++) {
      const o = G.objs[i];
      if (o.type === 'F' && o.state === 1 && overlap(box, { x: o.x + 0.2, y: o.y - 1.9, w: 0.6, h: 2.9 })) return 'fire';
    }
    if (p.y > G.H + 1) return 'fall';
    return null;
  }

  function hurt(kind, fromX) {
    const p = G.p;
    if (p.inv > 0) return;
    G.hearts--;
    p.inv = 1.5;
    p.flash = 0.35;
    G.shake = 0.35;
    sfx('hurt');
    burst(p.x + p.w / 2, p.y + p.h / 2, '#FF3B30', 12);
    hud();
    if (G.hearts <= 0) { faint(); return; }
    if (kind === 'beetle') {
      p.vx = (p.x + p.w / 2 < fromX ? -1 : 1) * 8; p.vy = -8;
    } else {
      p.x = G.lastSafe.x; p.y = G.lastSafe.y; p.vx = 0; p.vy = 0; p.onLadder = false; p.ride = null;
      floatText(p.x + p.w / 2, p.y, kind === 'fire' ? 'Too hot!' : kind === 'water' ? 'Splash!' : 'Ouch!', '#FF3B30');
    }
  }

  function faint() {
    G.paused = true;
    showModal({
      icon: 'heart', color: '#FF3B30', kicker: 'Out of hearts', title: 'You need a rest',
      body: '<p class="m-text">You wake up at your last camp with all your hearts back. Everything you opened stays open.</p>',
      buttons: [{ label: 'Continue', primary: true, fn: function () {
        G.hearts = MAX_HEARTS;
        Object.assign(G.p, { x: G.checkpoint.x, y: G.checkpoint.y, vx: 0, vy: 0, inv: 1.5, onLadder: false, ride: null });
        G.lastSafe = { x: G.checkpoint.x, y: G.checkpoint.y };
        snapCamera(); hud(); closeModal();
      } }]
    });
  }

  function updateSafe() {
    const p = G.p;
    if (!p.onGround || p.ride || p.onLadder) return;
    const fy = Math.floor(p.y + p.h + 0.02);
    const x0 = Math.floor(p.x - 1.2), x1 = Math.floor(p.x + p.w + 1.2);
    for (let x = x0; x <= x1; x++) {
      for (let y = fy - 2; y <= fy; y++) { const c = tileAt(x, y); if (c === '^' || c === '~' || c === 'X') return; }
      if (tileAt(x, fy) === '.' && !solidAt(x, fy)) return; // edge of a gap
    }
    if (G.objs.some(function (o) { return (o.type === 'F' && o.state === 1 && Math.abs(o.x - p.x) < 2.5) || (o.type === 'X' && Math.abs(o.x - p.x) < 2); })) return;
    if (G.beetles.some(function (b) { return b.alive && Math.abs(b.x - p.x) < 2.5 && Math.abs(b.y - p.y) < 2; })) return;
    G.lastSafe = { x: p.x, y: p.y };
  }

  // ---------- world objects ----------
  function updateWorld(dt) {
    const p = G.p;
    // coins
    G.coins.forEach(function (c) {
      if (c.taken) return;
      if (Math.abs(c.x - (p.x + p.w / 2)) < 0.6 && Math.abs(c.y - (p.y + p.h / 2)) < 0.9) {
        c.taken = true; addCoins(1); sparkle(c.x, c.y, '#FFD60A', 8); sfx('coin');
      }
    });
    // beetles
    G.beetles.forEach(function (b) {
      if (!b.alive) { b.dead += dt; return; }
      const hitWall = moveX(b, b.dir * 1.5 * dt);
      const frontX = b.dir > 0 ? b.x + b.w + 0.05 : b.x - 0.05;
      const fy = Math.floor(b.y + b.h + 0.05);
      if (hitWall || (!solidAt(Math.floor(frontX), fy) && !oneWayAt(Math.floor(frontX), fy))) b.dir *= -1;
      b.vy = Math.min(PH.maxFall, b.vy + PH.grav * dt);
      if (moveY(b, b.vy * dt, true)) b.vy = 0;
      if (overlap(p, b)) {
        if (p.vy > 0 && p.y + p.h - b.y < 0.45) {
          b.alive = false; p.vy = -10; addCoins(2); burst(b.x + 0.4, b.y + 0.3, '#2E7D74', 10); floatText(b.x + 0.4, b.y, '+2', '#FFD60A'); sfx('stomp');
        } else hurt('beetle', b.x + b.w / 2);
      }
    });
    // objects
    G.objs.forEach(function (o) {
      o.anim += dt;
      if (o.type === 'X') updateCrumble(o, dt);
      if (o.type === 'W' && o.state === 1) { o.open = Math.min(1, (o.open || 0) + dt * 1.5); }
      if (o.type === 'D' && o.state === 1) { o.open = Math.min(1, (o.open || 0) + dt * 1.2); }
      if (o.type === 'Z' && o.state === 1) { o.open = Math.min(1, (o.open || 0) + dt * 0.8); }
      if (o.type === 'E' && o.state === 1) { o.open = Math.min(1, (o.open || 0) + dt * 1.2); }
      if (o.type === 'K' && !o.state && overlap(p, { x: o.x, y: o.y - 1, w: 1, h: 2 })) {
        o.state = 1; G.checkpoint = { x: o.x + 0.19, y: o.y + 1 - p.h }; G.hearts = Math.max(G.hearts, Math.min(MAX_HEARTS, G.hearts + 1));
        sparkle(o.x + 0.5, o.y + 0.3, '#FF9500', 14); toast('Camp reached. You will continue here.', ''); hud(); sfx('coin');
      }
      if (o.type === 'A' && o.state === 0 && overlap(p, { x: o.x + 0.15, y: o.y, w: 0.7, h: 1 })) collectArtifact(o);
      if (o.type === 'g') {
        const pl = o.link;
        const pressed = pl && (G.blocks.some(function (b) { return overlap(b, { x: pl.x + 0.15, y: pl.y - 0.2, w: 0.7, h: 1.2 }); }) || overlap(p, { x: pl.x + 0.15, y: pl.y - 0.2, w: 0.7, h: 1.2 }));
        if (pl) pl.pressed = pressed;
        const target = pressed ? 1 : 0;
        const inside = overlap(p, { x: o.x, y: o.y, w: 1, h: 1 });
        o.open = clamp((o.open || 0) + (target ? 1 : -1) * dt * 2.5, 0, 1);
        if (inside && o.open > 0.3) o.open = Math.max(o.open, 0.31);
        G.dyn[o.y][o.x] = o.open > 0.3 ? 0 : 1;
        if (pressed && !o.wasOpen) { sfx('gate'); if (o.y === Math.min.apply(null, G.objs.filter(function (q) { return q.type === 'g'; }).map(function (q) { return q.y; }))) toast('A gate opens somewhere.', ''); }
        o.wasOpen = pressed;
      }
    });
    // exit gate: walk in once it is open
    G.objs.forEach(function (o) {
      if (o.type === 'E' && o.state === 1 && o.open >= 1 && overlap(p, { x: o.x + 0.6, y: o.y, w: 0.8, h: 2 }) && !G.finishing) {
        G.finishing = true; setTimeout(finishLevel, 250);
      }
    });
  }

  function updateCrumble(o, dt) {
    const p = G.p;
    if (o.state === 0) {
      const on = p.onGround && Math.abs(p.y + p.h - o.y) < 0.05 && p.x + p.w > o.x && p.x < o.x + 1;
      if (on) { o.state = 1; o.t = 0.5; sfx('crack'); }
    } else if (o.state === 1) {
      o.t -= dt;
      if (o.t <= 0) { o.state = 2; o.t = 3.2; o.fall = 0; G.dyn[o.y][o.x] = 0; dust(o.x + 0.5, o.y + 0.5, 6); }
    } else {
      o.fall += dt;
      o.t -= dt;
      if (o.t <= 0 && !overlap(p, { x: o.x, y: o.y, w: 1, h: 1 })) { o.state = 0; G.dyn[o.y][o.x] = 1; o.fall = 0; }
    }
  }

  // ======================================================================
  // Interactions
  // ======================================================================
  function findNear() {
    const p = G.p;
    const pcx = p.x + p.w / 2, feet = p.y + p.h;
    let best = null, bd = 9;
    G.objs.forEach(function (o) {
      if (!INTERACT[o.type]) return;
      if (o.type === 'C' && o.state === 2) return;
      if (o.type === 'Q' && o.state === 1) return;
      if ((o.type === 'D' || o.type === 'R' || o.type === 'M' || o.type === 'Z' || o.type === 'E') && o.state === 1) return;
      if (o.type === 'J' && o.state === 1) return;
      const ox0 = o.x - 0.6, ox1 = o.x + o.w + 0.6;
      if (pcx < ox0 || pcx > ox1) return;
      const bottom = o.y + o.h;
      if (feet < o.y - 0.2 || feet > bottom + 0.6) return;
      const d = Math.abs(pcx - (o.x + o.w / 2));
      if (d < bd) { bd = d; best = o; }
    });
    // stand left of doors / seals: the door itself blocks, so look one step further
    return best;
  }

  function labelFor(o) {
    if (o.type === 'E') return G.L.exitNeedsKey && !G.hasKey ? 'Look' : 'Open gate';
    if (o.type === 'K') return 'Rest';
    if (o.type === 'G' || o.type === 'I') return 'Read';
    return INTERACT[o.type];
  }

  function interact(o) {
    const L = G.L;
    switch (o.type) {
      case 'N': return talk(o);
      case 'I': return sign(o);
      case 'G': case 'Q': return readClue(o);
      case 'D': return wordDoor(o);
      case 'R': return rune(o);
      case 'M': return mural(o);
      case 'C': return chest(o);
      case 'K': return rest(o);
      case 'E': return exitGate(o);
      case 'Z': return seal(o);
      case 'J': return takeTreasure(o);
      default:
        if (NAMES[o.type]) return search(o);
    }
    return null;
  }

  function setGoal(text) { G.goal = text; hud(); }

  function talk(o) {
    const lines = (G.L.npc || [])[o.n] || ['Hello, explorer!'];
    let i = 0;
    function show() {
      showModal({
        icon: 'user', color: '#2E7D5B', kicker: 'Professor Ada Lin', title: '',
        body: '<p class="m-text">' + esc(lines[i]) + '</p>',
        buttons: [{ label: i < lines.length - 1 ? 'Next' : 'Let\'s go', primary: true, fn: function () {
          i++;
          if (i < lines.length) show();
          else { closeModal(); o.talked = true; if (G.L.npcGoal) setGoal(G.L.npcGoal); }
        } }]
      });
    }
    show();
  }

  function sign(o) {
    const text = (G.L.signs || [])[o.n] || '';
    showModal({ icon: 'sign', color: '#8A5A33', kicker: 'Sign', title: '', body: '<p class="m-text">' + esc(text) + '</p>', buttons: [{ label: 'OK', primary: true, fn: closeModal }] });
  }

  function clueFor(o) { return G.clues.find(function (c) { return c.cfg.type === o.type; }); }

  function readClue(o) {
    const c = clueFor(o);
    if (!c) return;
    const isMap = o.type === 'Q';
    if (isMap) o.state = 1;
    showModal({
      icon: isMap ? 'map' : 'tablet', color: '#B8862B', kicker: isMap ? 'Treasure map' : 'Stone tablet', title: isMap ? 'An old map' : 'Ancient writing',
      body: '<div class="m-quote">' + esc(c.cfg.text) + '</div><p class="m-sub">Read it carefully. You can read it again in your journal.</p>',
      buttons: [{ label: 'I understand', primary: true, fn: function () {
        closeModal();
        if (!c.read) { c.read = true; G.journal.push({ kind: isMap ? 'Treasure map' : 'Stone tablet', text: c.cfg.text }); }
        if (!c.found) setGoal(c.cfg.goal);
      } }]
    });
  }

  function search(o) {
    const name = NAMES[o.type];
    const c = G.clues.find(function (cl) { return cl.cfg.target[0] === o.type && cl.cfg.target[1] === o.n; });
    if (c && c.found) { message('search', 'Empty', 'You already searched ' + name + '.'); return; }
    if (c && c.read) {
      c.found = true;
      G.hasKey = true;
      sparkle(o.x + 0.5, o.y + 0.5, '#FFD60A', 24); sfx('treasure');
      const xp = 15, coins = 10;
      addXP(xp); addCoins(coins); touchStreak();
      floatText(o.x + 0.5, o.y - 0.5, '+' + xp + ' XP', '#5AC8FA');
      showModal({
        icon: 'key', color: '#E5A50A', kicker: 'Found it', title: 'You found the ' + c.cfg.itemName + '!',
        body: '<p class="m-text">You understood the clue and searched ' + esc(name) + '. +' + xp + ' XP, +' + coins + ' coins.</p>',
        buttons: [{ label: 'Great', primary: true, fn: function () { closeModal(); setGoal(G.L.afterKeyGoal || G.L.sealGoal || G.goal); } }]
      });
      hud();
      return;
    }
    const pending = G.clues.find(function (cl) { return cl.read && !cl.found; });
    if (pending) {
      G.wrongSearch = (G.wrongSearch || 0) + 1;
      message('search', 'Nothing here', 'You search ' + name + ', but there is nothing there. Read the clue again:', pending.cfg.text);
    } else if (G.clues.length && !G.clues.some(function (cl) { return cl.read; })) {
      message('search', 'Nothing here', 'You search ' + name + ' but find only dust. Maybe a clue nearby tells you where to look.');
    } else {
      message('search', 'Nothing here', 'You search ' + name + ' but find only dust and old spider webs.');
    }
  }

  function message(icon, title, text, quote) {
    showModal({ icon: icon, color: '#8E6B3E', kicker: '', title: title,
      body: '<p class="m-text">' + esc(text) + '</p>' + (quote ? '<div class="m-quote">' + esc(quote) + '</div>' : ''),
      buttons: [{ label: 'OK', primary: true, fn: closeModal }] });
  }

  function wordDoor(o) {
    runChallenge({
      icon: 'door', color: '#007AFF', kicker: 'Word door', title: 'The door is locked with a word riddle',
      make: function () { return Learn.vocab(); }, xp: 10, coins: 3
    }).then(function (ok) {
      if (!ok) return;
      o.state = 1; G.dyn[o.y][o.x] = 0; G.dyn[o.y + 1][o.x] = 0;
      sfx('door'); dust(o.x + 0.5, o.y + 2, 10);
      toast('The door opens.', 'green');
    });
  }

  function rune(o) {
    runChallenge({
      icon: 'rune', color: '#FF9500', kicker: 'Rune stone', title: 'The rune shows a broken sentence',
      make: function () { return Learn.grammar(); }, xp: 10, coins: 3
    }).then(function (ok) {
      if (!ok) return;
      o.state = 1;
      G.objs.forEach(function (f) { if (f.type === 'F' && f.link === o) f.state = 0; });
      sfx('fireoff');
      toast('The fire goes out.', 'green');
    });
  }

  function mural(o) {
    runChallenge({
      icon: 'eye', color: '#AF52DE', kicker: 'Carved mural', title: 'The mural tells a story',
      make: function () { return Learn.reading(); }, xp: 15, coins: 5
    }).then(function (ok) {
      if (!ok) return;
      o.state = 1;
      G.objs.forEach(function (w) {
        if (w.type === 'W' && w.link === o) {
          w.state = 1; G.dyn[w.y][w.x] = 0;
          for (let i = 0; i < 6; i++) G.parts.push({ x: w.x + Math.random(), y: w.y + Math.random(), vx: (Math.random() - 0.3) * 4, vy: -Math.random() * 5, life: 1.2, col: Art.THEMES[G.L.theme].stone, size: 0.18, grav: 20 });
        }
      });
      G.shake = 0.4; sfx('door');
      toast('A secret passage opens!', 'gold');
    });
  }

  function chest(o) {
    const fmt = Math.random() < 0.5 ? 'gap' : 'order';
    runChallenge({
      icon: 'chest', color: '#B8862B', kicker: 'Treasure chest', title: 'The lock is a sentence puzzle',
      make: function () { return fmt === 'order' && Math.random() < 0.6 ? Learn.order() : Learn.gap(); }, xp: 12, coins: 0
    }).then(function (ok) {
      if (!ok) return;
      o.state = 2;
      Save.th().chests[G.L.id + ':' + o.n] = true;
      const coins = 15 + Math.floor(Math.random() * 11);
      addCoins(coins);
      sparkle(o.x + 0.5, o.y + 0.3, '#FFD60A', 30); sfx('treasure');
      floatText(o.x + 0.5, o.y - 0.4, '+' + coins + ' coins', '#FFD60A');
      if (o.cfg.artifact && !Save.th().artifacts[o.cfg.artifact]) giveArtifact(o.cfg.artifact);
      Save.commit();
    });
  }

  function rest(o) {
    if (G.hearts >= MAX_HEARTS) { message('heart', 'You feel strong', 'All your hearts are full. This camp is your restart point.'); return; }
    const coins = Save.progress.coins || 0;
    showModal({
      icon: 'heart', color: '#FF3B30', kicker: 'Camp', title: 'Rest at the fire?',
      body: '<p class="m-text">Resting fills all your hearts for ' + REST_COST + ' coins. You have ' + coins + ' coins.</p>',
      buttons: [
        { label: 'Rest (' + REST_COST + ' coins)', primary: true, disabled: coins < REST_COST, fn: function () { addCoins(-REST_COST); G.hearts = MAX_HEARTS; hud(); closeModal(); toast('Hearts refilled.', 'green'); } },
        { label: 'Not now', fn: closeModal }
      ]
    });
  }

  function exitGate(o) {
    const L = G.L;
    if (L.exitNeedsKey && !G.hasKey) {
      message('lock', 'The gate is locked', 'There is a big keyhole in the middle. You need ' + L.exitNeedsKey + '.');
      return;
    }
    o.state = 1; sfx('door'); G.shake = 0.3;
    toast('The gate opens. Walk through it.', 'green');
  }

  function seal(o) {
    if (!G.hasKey) {
      message('lock', 'The guardian seal', 'A round stone seal blocks the way. In its middle there is a keyhole. You need the last key.');
      return;
    }
    const steps = [
      function () { return Learn.vocab('en-de'); },
      function () { return Learn.gap(); },
      function () { return Learn.grammar(); },
      function () { return Learn.reading(); },
      function () { return Learn.vocab(Save.th().difficulty === 'easy' ? 'de-en' : 'type'); }
    ];
    function next() {
      if (o.step >= steps.length) {
        o.state = 1; G.dyn[o.y][o.tx] = 0; G.dyn[o.y + 1][o.tx] = 0;
        G.shake = 0.6; sfx('door'); sparkle(o.x + 0.7, o.y + 1, '#FFD60A', 30);
        addXP(40); toast('The guardian seal opens! +40 XP', 'gold');
        setGoal('Talk to Professor Lin.');
        return;
      }
      runChallenge({
        icon: 'seal', color: '#E5A50A', kicker: 'Guardian seal · question ' + (o.step + 1) + ' of 5', title: ['A word', 'A sentence', 'Grammar', 'Reading', 'The final word'][o.step],
        seal: o.step, make: steps[o.step], xp: 10 + o.step * 4, coins: 3
      }).then(function (ok) { if (ok) { o.step++; next(); } });
    }
    next();
  }

  function takeTreasure(o) {
    o.state = 1;
    sparkle(o.x + 0.5, o.y + 0.5, '#FFD60A', 50); sfx('treasure'); G.shake = 0.3;
    const th = Save.th();
    const first = !th.finished;
    th.finished = true;
    th.artifacts.idol = true;
    G.newArtifacts.push('idol');
    addXP(first ? 100 : 20);
    addCoins(first ? 100 : 10);
    Save.commit();
    setTimeout(finishLevel, 900);
  }

  function collectArtifact(o) {
    o.state = 1;
    giveArtifact(o.id);
  }

  function giveArtifact(id) {
    const a = ARTIFACTS[id];
    if (!a) return;
    Save.th().artifacts[id] = true;
    G.newArtifacts.push(id);
    addXP(20); addCoins(10);
    sfx('treasure');
    showModal({
      icon: 'artifact', color: '#AF52DE', kicker: 'Rare artifact', title: a.name,
      body: '<div class="row" style="align-items:flex-start;gap:14px"><div style="width:64px;flex:none">' + Art.artifactSVG(id, a.color) + '</div><p class="m-text" style="margin-top:0">' + esc(a.desc) + '</p></div><p class="m-sub">+20 XP, +10 coins. See all artifacts in your journal.</p>',
      buttons: [{ label: 'Keep it', primary: true, fn: closeModal }]
    });
    hud();
  }

  // ======================================================================
  // Challenges (multiple choice, typing, word order)
  // ======================================================================
  let modalKeyHandler = null;

  function runChallenge(opt) {
    return new Promise(function (resolve) {
      let attempt = 0;
      let ch = null;
      let hinted = false;
      function make() {
        try { ch = opt.make(); } catch (e) { ch = null; }
        if (!ch) { resolve(false); closeModal(); toast('This puzzle could not be loaded.', ''); return; }
        hinted = false;
        window.TreasureHunter.current = ch;
        render(null);
      }
      function sealBar() {
        if (opt.seal === undefined) return '';
        let s = '<div class="seal-steps">';
        for (let i = 0; i < 5; i++) s += '<i class="' + (i < opt.seal ? 'on' : '') + '"></i>';
        return s + '</div>';
      }
      function render(result) {
        let body = sealBar();
        if (ch.text) body += '<div class="m-quote">' + esc(ch.text) + '</div>';
        body += '<p class="m-prompt">' + esc(ch.prompt) + '</p>' + (ch.sub ? '<p class="m-sub">' + esc(ch.sub) + '</p>' : '');
        const coins = Save.progress.coins || 0;
        if (ch.kind === 'order') {
          if (!ch.placed) ch.placed = [];
          const pool = ch.tokens.map(function (t, i) { return { t: t, i: i }; }).filter(function (x) { return ch.placed.indexOf(x.i) < 0; });
          body += '<div class="tokens target" id="tok-target">' + ch.placed.map(function (i, k) { return '<button class="tok" data-pos="' + k + '"' + (result ? ' disabled' : '') + '>' + esc(ch.tokens[i]) + '</button>'; }).join('') + '</div>';
          body += '<div class="tokens" id="tok-pool">' + pool.map(function (x) { return '<button class="tok" data-i="' + x.i + '"' + (result ? ' disabled' : '') + '>' + esc(x.t) + '</button>'; }).join('') + '</div>';
        } else if (ch.options) {
          body += '<div class="opts">' + ch.options.map(function (o, i) {
            let cls = 'opt';
            if (result) { if (Learn.check(ch, o)) cls += ' right'; else if (o === result.given) cls += ' wrong'; }
            else if (ch.off && ch.off.indexOf(o) >= 0) cls += ' off';
            return '<button class="' + cls + '" data-opt="' + i + '"' + (result || (ch.off && ch.off.indexOf(o) >= 0) ? ' disabled' : '') + '><span class="k">' + (i + 1) + '</span><span>' + esc(o) + '</span></button>';
          }).join('') + '</div>';
        } else {
          body += '<input class="inp" id="ch-input" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type your answer"' + (result ? ' disabled value="' + esc(result.given) + '"' : '') + (ch.prefill && !result ? ' value="' + esc(ch.prefill) + '"' : '') + '>';
        }
        if (result) {
          if (result.ok) {
            body += '<div class="feedback good"><b>Correct!</b><p>+' + result.xp + ' XP' + (result.coins ? ', +' + result.coins + ' coins' : '') + (result.bonus ? '. You mastered this word: +' + result.bonus + ' XP' : '') + '</p>' +
              (ch.kind === 'order' || ch.kind === 'gap' ? '<p>' + esc(ch.kind === 'order' ? ch.answer : ch.explain.lines[2].replace('Example: ', '')) + '</p>' : '') + '</div>';
          } else {
            body += '<div class="feedback bad"><b>Not quite. The answer is: ' + esc(ch.answer) + '</b>' + ch.explain.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
              (ch.wordId ? '<p>This word is now on your "Still learning" list and will come back soon.</p>' : '') + '</div>';
          }
        }
        const buttons = [];
        if (!result) {
          if (ch.kind === 'order') buttons.push({ label: 'Check', primary: true, id: 'ch-check', disabled: ch.placed.length < ch.tokens.length, fn: function () { submit(ch.placed.map(function (i) { return ch.tokens[i]; }).join(' ')); } });
          if (!ch.options && ch.kind !== 'order') buttons.push({ label: 'Check', primary: true, fn: function () { submit($('ch-input').value); } });
          if (!hinted) buttons.push({ label: 'Hint (' + HINT_COST + ' coins)', disabled: coins < HINT_COST, fn: hint });
          buttons.push({ label: 'Leave', fn: function () { closeModal(); resolve(false); } });
        } else if (result.ok) {
          buttons.push({ label: 'Continue', primary: true, fn: function () { closeModal(); resolve(true); } });
        } else {
          buttons.push({ label: 'Try another one', primary: true, fn: function () { attempt++; make(); } });
          buttons.push({ label: 'Leave for now', fn: function () { closeModal(); resolve(false); } });
        }
        showModal({ icon: opt.icon, color: opt.color, kicker: opt.kicker, title: opt.title, body: body, buttons: buttons, noClose: true });
        // wire up
        const card = $('modal-card');
        card.querySelectorAll('[data-opt]').forEach(function (b) { b.addEventListener('click', function () { submit(ch.options[Number(b.dataset.opt)]); }); });
        card.querySelectorAll('#tok-pool .tok').forEach(function (b) { b.addEventListener('click', function () { ch.placed.push(Number(b.dataset.i)); render(null); }); });
        card.querySelectorAll('#tok-target .tok').forEach(function (b) { b.addEventListener('click', function () { ch.placed.splice(Number(b.dataset.pos), 1); render(null); }); });
        const inp = $('ch-input');
        if (inp && !result) {
          setTimeout(function () { try { inp.focus(); } catch (e) { /* ignore */ } }, 60);
          inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(inp.value); } e.stopPropagation(); });
        }
        modalKeyHandler = function (e) {
          if (result) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const b = card.querySelector('.m-actions .btn'); if (b) b.click(); } return; }
          if (ch.options && /^[1-4]$/.test(e.key)) { const o = ch.options[Number(e.key) - 1]; if (o && !(ch.off && ch.off.indexOf(o) >= 0)) submit(o); }
          if (e.key === 'Escape') { closeModal(); resolve(false); }
        };
      }
      function hint() {
        if ((Save.progress.coins || 0) < HINT_COST) return;
        addCoins(-HINT_COST);
        hinted = true;
        if (ch.options) {
          const wrong = ch.options.filter(function (o) { return !Learn.check(ch, o); });
          ch.off = wrong.slice(0, Math.max(1, Math.floor(wrong.length / 2) + (wrong.length > 2 ? 0 : 0)));
          if (ch.options.length - ch.off.length < 2) ch.off = wrong.slice(0, ch.options.length - 2);
        } else if (ch.kind === 'order') {
          // place the first half of the sentence correctly
          const correct = ch.answer.split(' ');
          const n = Math.ceil(correct.length / 2);
          const used = [];
          ch.placed = [];
          for (let k = 0; k < n; k++) {
            const idx = ch.tokens.findIndex(function (t, i) { return t === correct[k] && used.indexOf(i) < 0; });
            if (idx >= 0) { used.push(idx); ch.placed.push(idx); }
          }
        } else {
          ch.prefill = ch.answer.slice(0, Math.ceil(ch.answer.length / 2));
        }
        render(null);
      }
      function submit(given) {
        if (!given || !String(given).trim()) return;
        const ok = Learn.check(ch, given);
        const bonus = Learn.record(ch, ok);
        const th = Save.th();
        if (ok) th.right = (th.right || 0) + 1; else th.wrong = (th.wrong || 0) + 1;
        touchStreak();
        let xp = 0, coins = 0;
        if (ok) {
          xp = attempt === 0 && !hinted ? opt.xp : Math.ceil(opt.xp / 2);
          coins = opt.coins ? (attempt === 0 ? opt.coins : 1) : 0;
          addXP(xp); if (coins) addCoins(coins);
          if (bonus) { G.levelXP += bonus; hud(); }
          sfx('right');
        } else sfx('wrong');
        Save.commit();
        render({ ok: ok, given: given, xp: xp, coins: coins, bonus: bonus });
      }
      make();
    });
  }

  // ======================================================================
  // Modal + HUD + toasts
  // ======================================================================
  const ICONS = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    sign: '<path d="M12 21V11M5 4h12l3 3-3 3H5z"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    tablet: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    key: '<circle cx="7.5" cy="12" r="3.5"/><path d="M11 12h10M17 12v3M20 12v2"/>',
    door: '<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16M3 21h18"/><circle cx="15" cy="12" r="1"/>',
    rune: '<path d="M7 21V7l5-4 5 4v14z"/><path d="M10 9l4 4-4 4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    chest: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M3 13h18M5 9V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2M12 12v3"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    seal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
    artifact: '<path d="M6 9l6-6 6 6-6 12z"/><path d="M6 9h12"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    back: '<path d="M15 5l-7 7 7 7"/>'
  };
  function ico(name, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24">' + (ICONS[name] || '') + '</svg>'; }

  function showModal(o) {
    G.paused = true;
    keys.left = keys.right = keys.up = keys.down = keys.jump = false;
    const card = $('modal-card');
    let html = '<div class="m-head"><div class="m-icon" style="background:' + (o.color || '#007AFF') + '">' + ico(o.icon) + '</div><div>' +
      (o.kicker ? '<div class="m-kicker" style="color:' + (o.color || '#007AFF') + '">' + esc(o.kicker) + '</div>' : '') +
      (o.title ? '<h2 class="m-title">' + esc(o.title) + '</h2>' : '') + '</div></div>' + o.body;
    html += '<div class="m-actions">' + (o.buttons || []).map(function (b, i) {
      return '<button class="btn ' + (b.primary ? '' : 'secondary') + '" data-b="' + i + '"' + (b.disabled ? ' disabled' : '') + '>' + esc(b.label) + '</button>';
    }).join('') + '</div>';
    card.innerHTML = html;
    card.querySelectorAll('[data-b]').forEach(function (el) {
      el.addEventListener('click', function () { const b = o.buttons[Number(el.dataset.b)]; if (b && b.fn && !el.disabled) b.fn(); });
    });
    modalKeyHandler = function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        const b = card.querySelector('.m-actions .btn:not(.secondary):not(:disabled)');
        if (b) b.click();
      } else if (e.key === 'Escape' && !o.noClose) {
        const last = o.buttons && o.buttons[o.buttons.length - 1];
        if (last && last.fn) last.fn();
      }
    };
    $('modal').classList.remove('hidden');
  }

  function modalKey(e) {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (modalKeyHandler) modalKeyHandler(e);
  }

  function closeModal() {
    $('modal').classList.add('hidden');
    $('modal-card').innerHTML = '';
    modalKeyHandler = null;
    jumpPressed = false; actionPressed = false;
    if (G.running && !$('screen').innerHTML) G.paused = false;
  }

  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(function () { el.remove(); }, 2500);
  }

  function heartSVG(full) {
    return '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="' + (full ? '#FF3B30' : 'none') + '" stroke="#FF3B30" stroke-width="2"/></svg>';
  }

  function hud() {
    if (!Save.progress || !G.L) return;
    $('hud-level').textContent = (G.levelIdx + 1) + '. ' + G.L.name;
    let h = '';
    for (let i = 0; i < MAX_HEARTS; i++) h += heartSVG(i < G.hearts);
    $('hud-hearts').innerHTML = h;
    $('hud-coins').textContent = Save.progress.coins || 0;
    $('hud-xp').textContent = Save.progress.xp || 0;
    $('hud-art').textContent = Object.keys(Save.th().artifacts).length + '/' + Object.keys(ARTIFACTS).length;
    $('hud-key').classList.toggle('hidden', !G.hasKey);
    $('hud-goal').innerHTML = G.goal ? '<b>Goal</b> ' + esc(G.goal) : '';
  }

  // ======================================================================
  // Effects
  // ======================================================================
  function dust(x, y, n) {
    for (let i = 0; i < n; i++) G.parts.push({ x: x + (Math.random() - 0.5) * 0.5, y: y - 0.05, vx: (Math.random() - 0.5) * 2.5, vy: -Math.random() * 1.5, life: 0.5 + Math.random() * 0.3, col: 'rgba(230,220,200,0.7)', size: 0.08 + Math.random() * 0.08, grav: 2 });
  }
  function sparkle(x, y, col, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 4; G.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 0.6 + Math.random() * 0.5, col: col, size: 0.06 + Math.random() * 0.07, grav: 3, star: true }); }
  }
  function burst(x, y, col, n) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4; G.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, col: col, size: 0.1, grav: 8 }); }
  }
  function floatText(x, y, text, col) { G.floats.push({ x: x, y: y, text: text, col: col, life: 1.2 }); }

  function updateEffects(dt) {
    G.parts = G.parts.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; return p.life > 0; });
    G.floats = G.floats.filter(function (f) { f.life -= dt; f.y -= dt * 0.9; return f.life > 0; });
    if (G.parts.length > 400) G.parts.splice(0, G.parts.length - 400);
    // ambient: fireflies in the jungle, dust motes inside
    if (Math.random() < dt * 3) {
      const x = G.cam.x + Math.random() * (G.cw / G.TS), y = G.cam.y + Math.random() * (G.ch / G.TS);
      G.parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 0.4, vy: -0.1 - Math.random() * 0.2, life: 3, col: G.L.theme === 'jungle' ? 'rgba(255,240,120,0.9)' : G.L.theme === 'cave' ? 'rgba(120,230,220,0.6)' : 'rgba(255,220,160,0.35)', size: 0.05, grav: 0, ambient: true });
    }
  }

  // tiny sound effects with WebAudio (no files)
  let audio = null;
  function sfx(kind) {
    try {
      if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      const t = audio.currentTime;
      const o = audio.createOscillator(), g = audio.createGain();
      o.connect(g); g.connect(audio.destination);
      const S = {
        jump: [380, 620, 0.12, 'square', 0.04], land: [140, 90, 0.08, 'sine', 0.06], coin: [880, 1320, 0.12, 'square', 0.035],
        hurt: [300, 90, 0.25, 'sawtooth', 0.06], stomp: [220, 110, 0.12, 'square', 0.05], right: [660, 990, 0.2, 'sine', 0.08],
        wrong: [260, 180, 0.25, 'triangle', 0.08], door: [90, 60, 0.5, 'sawtooth', 0.05], fireoff: [500, 120, 0.4, 'triangle', 0.06],
        treasure: [523, 1046, 0.45, 'sine', 0.08], gate: [120, 160, 0.3, 'square', 0.03], crack: [200, 80, 0.15, 'sawtooth', 0.04]
      }[kind];
      if (!S) return;
      o.type = S[3];
      o.frequency.setValueAtTime(S[0], t); o.frequency.exponentialRampToValueAtTime(S[1], t + S[2]);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(S[4], t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + S[2]);
      o.start(t); o.stop(t + S[2] + 0.02);
    } catch (e) { /* sound is optional */ }
  }

  // ======================================================================
  // Rendering
  // ======================================================================
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    G.cw = w; G.ch = h; G.dpr = dpr;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    G.TS = Math.floor(clamp(Math.min(w / (w < h ? 9.5 : 13), h / 9.5), 24, 64));
    if (G.L) {
      G.tilesCache = Art.makeTiles(G.L.theme, G.TS * dpr);
      G.bg = Art.makeBackground(G.L.theme, w, h);
      G.dark = null;
    }
  }
  window.addEventListener('resize', function () { resize(); if (G.L) snapCamera(); });

  function camTarget() {
    const p = G.p, vw = G.cw / G.TS, vh = G.ch / G.TS;
    let x = p.x + p.w / 2 - vw / 2 + p.facing * Math.min(2, vw * 0.12);
    let y = p.y + p.h / 2 - vh * 0.55;
    x = G.W <= vw ? (G.W - vw) / 2 : clamp(x, 0, G.W - vw);
    y = G.H <= vh ? (G.H - vh) / 2 : clamp(y, 0, G.H - vh);
    return { x: x, y: y };
  }
  function snapCamera() { if (G.p) { const t = camTarget(); G.cam.x = t.x; G.cam.y = t.y; } }

  function draw() {
    const TS = G.TS, cw = G.cw, ch = G.ch;
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    if (!G.L || !G.bg) { ctx.fillStyle = '#1C1C1E'; ctx.fillRect(0, 0, cw, ch); return; }
    let sx = 0, sy = 0;
    if (G.shake > 0) { sx = (Math.random() - 0.5) * G.shake * 14; sy = (Math.random() - 0.5) * G.shake * 14; }
    const camPx = Math.round(G.cam.x * TS - sx), camPy = Math.round(G.cam.y * TS - sy);
    Art.drawBackground(ctx, G.bg, G.cam.x * TS, G.cam.y * TS, cw, ch);
    ctx.save();
    ctx.translate(-camPx, -camPy);
    const tx0 = Math.floor(camPx / TS) - 1, ty0 = Math.floor(camPy / TS) - 1;
    const tx1 = tx0 + Math.ceil(cw / TS) + 2, ty1 = ty0 + Math.ceil(ch / TS) + 2;

    // objects behind the player
    G.objs.forEach(function (o) { if (o.x + o.w >= tx0 - 2 && o.x <= tx1 + 2 && o.y + o.h >= ty0 - 3 && o.y <= ty1 + 1) drawObj(o, TS, true); });
    drawTiles(tx0, ty0, tx1, ty1, TS);
    G.objs.forEach(function (o) { if (o.x + o.w >= tx0 - 2 && o.x <= tx1 + 2 && o.y + o.h >= ty0 - 3 && o.y <= ty1 + 1) drawObj(o, TS, false); });
    G.plats.forEach(function (pl) { drawPlat(pl, TS); });
    G.blocks.forEach(function (b) { drawBlock(b, TS); });
    G.coins.forEach(function (c) { if (!c.taken && c.x > tx0 && c.x < tx1 && c.y > ty0 && c.y < ty1) drawCoin(c, TS); });
    G.beetles.forEach(function (b) { if (b.alive || b.dead < 0.4) drawBeetle(b, TS); });

    // player
    const p = G.p;
    if (!(p.inv > 0 && Math.floor(G.t * 14) % 2 === 0)) {
      ctx.save();
      ctx.translate((p.x + p.w / 2) * TS, (p.y + p.h) * TS);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(0, 0, TS * 0.3, TS * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      Art.drawPlayer(ctx, TS, p, G.t, G.L.dark);
      ctx.restore();
    }

    // particles
    G.parts.forEach(function (pt) {
      ctx.globalAlpha = Math.min(1, pt.life * 2);
      ctx.fillStyle = pt.col;
      if (pt.star) { const s = pt.size * TS; ctx.save(); ctx.translate(pt.x * TS, pt.y * TS); ctx.rotate(G.t * 4); ctx.fillRect(-s / 2, -s / 2, s, s); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(pt.x * TS, pt.y * TS, pt.size * TS, 0, Math.PI * 2); ctx.fill(); }
    });
    ctx.globalAlpha = 1;

    // light
    drawLights(TS);
    ctx.restore();

    if (G.L.dark) drawDarkness(camPx, camPy, TS);

    // interaction prompt + floating texts on top of the darkness
    ctx.save();
    ctx.translate(-camPx, -camPy);
    G.floats.forEach(function (f) {
      ctx.globalAlpha = Math.min(1, f.life * 1.5);
      ctx.font = '700 ' + Math.round(TS * 0.38) + 'px -apple-system, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.strokeText(f.text, f.x * TS, f.y * TS);
      ctx.fillStyle = f.col; ctx.fillText(f.text, f.x * TS, f.y * TS);
    });
    ctx.globalAlpha = 1;
    if (G.near && !G.paused) drawPrompt(G.near, TS);
    ctx.restore();
  }

  function drawTiles(tx0, ty0, tx1, ty1, TS) {
    const tc = G.tilesCache, T = Art.THEMES[G.L.theme];
    for (let y = ty0; y <= ty1; y++) {
      for (let x = tx0; x <= tx1; x++) {
        const out = x < 0 || x >= G.W || y >= G.H || (y < 0 && G.L.theme !== 'jungle');
        if (y < 0 && !out) continue;
        const c = out ? '#' : G.tiles[y][x];
        const px = x * TS, py = y * TS;
        if (c === '#') {
          ctx.drawImage(tc.stone[(x * 7 + y * 13) & 3], px, py, TS, TS);
          if (!out && y > 0 && !solidAt(x, y - 1) && tileAt(x, y - 1) !== '#') ctx.drawImage(tc.cap, px, py - TS * 0.12, TS, TS * 0.5);
          if (!out && y + 1 < G.H && !solidAt(x, y + 1)) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(px, py + TS * 0.86, TS, TS * 0.14); }
          if (!out && !solidAt(x - 1, y)) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(px, py, TS * 0.06, TS); }
          if (!out && !solidAt(x + 1, y)) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(px + TS * 0.94, py, TS * 0.06, TS); }
        } else if (c === '=') {
          ctx.fillStyle = T.ledge; ctx.fillRect(px, py, TS, TS * 0.28);
          ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(px, py, TS, TS * 0.06);
          ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px, py + TS * 0.22, TS, TS * 0.06); ctx.fillRect(px + TS * 0.96, py, TS * 0.04, TS * 0.28);
          if (tileAt(x - 1, y) !== '=' || tileAt(x + 1, y) !== '=') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(px + TS * (tileAt(x - 1, y) !== '=' ? 0.15 : 0.75), py + TS * 0.28, TS * 0.1, TS * 0.25); }
        } else if (c === 'H') {
          ctx.strokeStyle = '#7A4E2D'; ctx.lineWidth = Math.max(2, TS * 0.08);
          ctx.beginPath(); ctx.moveTo(px + TS * 0.22, py); ctx.lineTo(px + TS * 0.22, py + TS); ctx.moveTo(px + TS * 0.78, py); ctx.lineTo(px + TS * 0.78, py + TS); ctx.stroke();
          ctx.strokeStyle = '#A0703F'; ctx.lineWidth = Math.max(2, TS * 0.07);
          ctx.beginPath(); for (let k = 0; k < 3; k++) { const ry = py + TS * (0.18 + k * 0.33); ctx.moveTo(px + TS * 0.22, ry); ctx.lineTo(px + TS * 0.78, ry); } ctx.stroke();
        } else if (c === '^') {
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(px, py + TS * 0.85, TS, TS * 0.15);
          for (let k = 0; k < 4; k++) {
            const bx = px + TS * (k * 0.25);
            ctx.fillStyle = '#C7CCD1'; ctx.beginPath(); ctx.moveTo(bx + TS * 0.02, py + TS * 0.88); ctx.lineTo(bx + TS * 0.125, py + TS * 0.42); ctx.lineTo(bx + TS * 0.23, py + TS * 0.88); ctx.fill();
            ctx.fillStyle = '#8E959C'; ctx.beginPath(); ctx.moveTo(bx + TS * 0.125, py + TS * 0.42); ctx.lineTo(bx + TS * 0.23, py + TS * 0.88); ctx.lineTo(bx + TS * 0.125, py + TS * 0.88); ctx.fill();
          }
        } else if (c === '~') {
          const wave = Math.sin(G.t * 2.5 + x) * TS * 0.05;
          ctx.fillStyle = G.L.theme === 'cave' ? 'rgba(40,140,170,0.85)' : 'rgba(40,150,210,0.85)';
          ctx.fillRect(px, py + TS * 0.35 + wave, TS, TS * 0.65 - wave);
          ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(px, py + TS * 0.35 + wave, TS, TS * 0.05);
        } else if (c === 'p') {
          ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(px, py, TS, TS);
          const o = G.objs.find(function (q) { return q.type === 'p' && q.x === x && q.y === y; });
          ctx.fillStyle = o && o.pressed ? '#34C759' : '#C9A15A';
          ctx.fillRect(px + TS * 0.08, py + TS * (o && o.pressed ? 0.9 : 0.78), TS * 0.84, TS * 0.1);
        }
      }
    }
  }

  function drawObj(o, TS, back) {
    const x = o.x * TS, y = o.y * TS, t = G.t;
    const T = Art.THEMES[G.L.theme];
    switch (o.type) {
      case 'T': if (!back) return;
        ctx.fillStyle = '#5A3A22'; ctx.fillRect(x + TS * 0.42, y + TS * 0.35, TS * 0.16, TS * 0.45);
        ctx.fillStyle = '#3B2A1A'; ctx.fillRect(x + TS * 0.32, y + TS * 0.3, TS * 0.36, TS * 0.1);
        Art.flame(ctx, x + TS * 0.5, y + TS * 0.32, TS * 0.32, TS * (0.5 + Math.sin(t * 9 + o.x) * 0.06), t, o.x);
        return;
      case 'I': if (!back) return;
        ctx.fillStyle = '#6B4423'; ctx.fillRect(x + TS * 0.45, y + TS * 0.3, TS * 0.1, TS * 0.7);
        ctx.fillStyle = '#A0703F'; ctx.beginPath(); ctx.roundRect(x + TS * 0.08, y + TS * 0.08, TS * 0.84, TS * 0.42, TS * 0.06); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 3; k++) ctx.fillRect(x + TS * 0.18, y + TS * (0.17 + k * 0.1), TS * (0.64 - k * 0.12), TS * 0.04);
        return;
      case 'G': if (!back) return;
        ctx.fillStyle = T.stoneDark; ctx.beginPath(); ctx.roundRect(x + TS * 0.1, y - TS * 0.2, TS * 0.8, TS * 1.2, [TS * 0.3, TS * 0.3, 0, 0]); ctx.fill();
        ctx.fillStyle = T.stoneLight; ctx.beginPath(); ctx.roundRect(x + TS * 0.18, y - TS * 0.1, TS * 0.64, TS * 1.0, [TS * 0.24, TS * 0.24, 0, 0]); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let k = 0; k < 4; k++) ctx.fillRect(x + TS * 0.28, y + TS * (0.12 + k * 0.16), TS * 0.44, TS * 0.05);
        if (!(clueFor(o) || {}).read) pulseRing(x + TS * 0.5, y + TS * 0.35, TS * 0.65);
        return;
      case 'Q': if (back || o.state === 1) return;
        { const by = y + TS * 0.5 + Math.sin(t * 3) * TS * 0.08;
          Art.glow(ctx, x + TS * 0.5, by, TS * 0.8, 'rgba(255,214,10,0.45)');
          ctx.fillStyle = '#F3E2B3'; ctx.beginPath(); ctx.roundRect(x + TS * 0.15, by - TS * 0.18, TS * 0.7, TS * 0.36, TS * 0.06); ctx.fill();
          ctx.fillStyle = '#C9A15A'; ctx.beginPath(); ctx.arc(x + TS * 0.15, by, TS * 0.18, 0, Math.PI * 2); ctx.arc(x + TS * 0.85, by, TS * 0.18, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#B23B2E'; ctx.lineWidth = TS * 0.04; ctx.beginPath(); ctx.moveTo(x + TS * 0.3, by - 4); ctx.lineTo(x + TS * 0.5, by + 3); ctx.lineTo(x + TS * 0.7, by - 3); ctx.stroke(); }
        return;
      case 'K': if (!back) return;
        ctx.fillStyle = '#6B6B6B'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + TS * (0.15 + k * 0.175), y + TS * 0.9, TS * 0.11, 0, Math.PI * 2); ctx.fill(); }
        ctx.strokeStyle = '#6B4423'; ctx.lineWidth = TS * 0.1; ctx.beginPath(); ctx.moveTo(x + TS * 0.25, y + TS * 0.88); ctx.lineTo(x + TS * 0.75, y + TS * 0.72); ctx.moveTo(x + TS * 0.25, y + TS * 0.72); ctx.lineTo(x + TS * 0.75, y + TS * 0.88); ctx.stroke();
        if (o.state) Art.flame(ctx, x + TS * 0.5, y + TS * 0.8, TS * 0.5, TS * (0.7 + Math.sin(t * 8) * 0.08), t, o.x);
        else { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(x + TS * 0.5, y + TS * (0.4 - (t % 2) * 0.2), TS * 0.08, 0, Math.PI * 2); ctx.fill(); }
        return;
      case 'N': if (back) return;
        ctx.save(); ctx.translate(x + TS * 0.5, y + TS * 2);
        Art.drawProfessor(ctx, TS, t, G.p.x > o.x ? 1 : -1);
        ctx.restore();
        if (!o.talked) speech(x + TS * 0.5, y - TS * 0.15, TS);
        return;
      case 'D': if (back) return;
        { const op = o.open || 0;
          ctx.fillStyle = T.stoneDark; ctx.fillRect(x - TS * 0.1, y - TS * 0.1, TS * 1.2, TS * 2.1);
          ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x + TS * 0.05, y, TS * 0.9, TS * 2);
          ctx.save(); ctx.beginPath(); ctx.rect(x, y, TS, TS * 2); ctx.clip();
          const dy = -op * TS * 2;
          ctx.fillStyle = T.stone; ctx.fillRect(x + TS * 0.05, y + dy, TS * 0.9, TS * 2);
          ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x + TS * 0.05, y + dy + TS * 0.98, TS * 0.9, TS * 0.04);
          ctx.strokeStyle = op ? 'rgba(0,0,0,0.3)' : '#5AC8FA'; ctx.lineWidth = TS * 0.06;
          if (!op) { ctx.shadowColor = '#5AC8FA'; ctx.shadowBlur = TS * 0.3 * (1 + Math.sin(t * 3) * 0.3); }
          ctx.beginPath(); ctx.arc(x + TS * 0.5, y + dy + TS * 0.75, TS * 0.24, 0, Math.PI * 2); ctx.stroke();
          ctx.font = '700 ' + Math.round(TS * 0.3) + 'px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = op ? 'rgba(0,0,0,0.3)' : '#5AC8FA'; ctx.fillText('Aa', x + TS * 0.5, y + dy + TS * 0.76);
          ctx.shadowBlur = 0; ctx.textBaseline = 'alphabetic';
          ctx.restore(); }
        return;
      case 'R': if (!back) return;
        { const on = o.state === 1, col = on ? '#34C759' : '#FF9500';
          ctx.fillStyle = T.stoneDark; ctx.beginPath(); ctx.roundRect(x + TS * 0.18, y + TS * 0.05, TS * 0.64, TS * 0.95, [TS * 0.15, TS * 0.15, 0, 0]); ctx.fill();
          Art.glow(ctx, x + TS * 0.5, y + TS * 0.45, TS * 0.7, on ? 'rgba(52,199,89,0.35)' : 'rgba(255,149,0,' + (0.3 + Math.sin(t * 4) * 0.12) + ')');
          ctx.strokeStyle = col; ctx.lineWidth = TS * 0.06; ctx.beginPath();
          ctx.moveTo(x + TS * 0.38, y + TS * 0.25); ctx.lineTo(x + TS * 0.62, y + TS * 0.45); ctx.lineTo(x + TS * 0.38, y + TS * 0.65); ctx.moveTo(x + TS * 0.5, y + TS * 0.2); ctx.lineTo(x + TS * 0.5, y + TS * 0.75); ctx.stroke(); }
        return;
      case 'F':
        if (back) {
          ctx.fillStyle = '#3A3A3C'; ctx.fillRect(x + TS * 0.15, y + TS * 0.82, TS * 0.7, TS * 0.18);
          ctx.fillStyle = '#1C1C1E'; for (let k = 0; k < 3; k++) ctx.fillRect(x + TS * (0.25 + k * 0.2), y + TS * 0.86, TS * 0.08, TS * 0.1);
          return;
        }
        if (o.state === 1) {
          const hgt = TS * (2.75 + Math.sin(t * 11 + o.x) * 0.15);
          Art.flame(ctx, x + TS * 0.5, y + TS * 0.86, TS * 0.8, hgt, t, o.x * 3);
        } else if (Math.random() < 0.05) {
          G.parts.push({ x: o.x + 0.5, y: o.y + 0.8, vx: (Math.random() - 0.5) * 0.3, vy: -0.8, life: 1.2, col: 'rgba(200,200,200,0.35)', size: 0.12, grav: -0.2 });
        }
        return;
      case 'M': if (!back) return;
        ctx.fillStyle = T.stoneDark; ctx.fillRect(x, y + TS * 0.05, TS * 2, TS * 1.6);
        ctx.fillStyle = T.stoneLight; ctx.fillRect(x + TS * 0.1, y + TS * 0.15, TS * 1.8, TS * 1.4);
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = TS * 0.05;
        // carved scene: sun, figure, pyramid
        ctx.beginPath(); ctx.arc(x + TS * 0.5, y + TS * 0.5, TS * 0.18, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + TS * 1.0, y + TS * 1.35); ctx.lineTo(x + TS * 1.4, y + TS * 0.55); ctx.lineTo(x + TS * 1.8, y + TS * 1.35); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + TS * 0.55, y + TS * 0.95, TS * 0.08, 0, Math.PI * 2); ctx.moveTo(x + TS * 0.55, y + TS * 1.03); ctx.lineTo(x + TS * 0.55, y + TS * 1.3); ctx.moveTo(x + TS * 0.4, y + TS * 1.12); ctx.lineTo(x + TS * 0.7, y + TS * 1.12); ctx.stroke();
        if (!o.state) pulseRing(x + TS, y + TS * 0.85, TS * 1.2);
        return;
      case 'W': if (back) return;
        if (o.state === 1) { if ((o.open || 0) < 1) { ctx.globalAlpha = 1 - o.open; ctx.drawImage(G.tilesCache.secret, x, y + o.open * TS * 0.5, TS, TS); ctx.globalAlpha = 1; } return; }
        ctx.drawImage(G.tilesCache.secret, x, y, TS, TS);
        return;
      case 'g': if (back) return;
        { const op = o.open || 0;
          ctx.save(); ctx.beginPath(); ctx.rect(x, y, TS, TS); ctx.clip();
          ctx.strokeStyle = '#4A4A4C'; ctx.lineWidth = TS * 0.09;
          const oy = -op * TS;
          ctx.beginPath(); for (let k = 0; k < 3; k++) { ctx.moveTo(x + TS * (0.2 + k * 0.3), y + oy); ctx.lineTo(x + TS * (0.2 + k * 0.3), y + oy + TS); } ctx.stroke();
          ctx.fillStyle = '#5A5A5E'; ctx.fillRect(x, y + oy + TS * 0.45, TS, TS * 0.1);
          ctx.restore(); }
        return;
      case 'X': if (back) return;
        { if (o.state === 2) { if (o.fall < 0.8) { ctx.globalAlpha = 1 - o.fall / 0.8; ctx.drawImage(G.tilesCache.stone[3], x, y + o.fall * o.fall * TS * 6, TS, TS); ctx.globalAlpha = 1; } return; }
          const jx = o.state === 1 ? (Math.random() - 0.5) * TS * 0.08 : 0;
          ctx.drawImage(G.tilesCache.stone[3], x + jx, y, TS, TS);
          ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = TS * 0.04;
          ctx.beginPath(); ctx.moveTo(x + jx + TS * 0.1, y + TS * 0.3); ctx.lineTo(x + jx + TS * 0.5, y + TS * 0.55); ctx.lineTo(x + jx + TS * 0.9, y + TS * 0.25); ctx.moveTo(x + jx + TS * 0.5, y + TS * 0.55); ctx.lineTo(x + jx + TS * 0.45, y + TS); ctx.stroke(); }
        return;
      case 'C': if (back) return;
        drawChest(x, y, TS, o.state === 2, t);
        return;
      case 'A': if (back) return;
        { const a = ARTIFACTS[o.id] || {};
          if (o.state === 1) return;
          const by = y + TS * 0.45 + Math.sin(t * 2.5 + o.x) * TS * 0.08;
          ctx.fillStyle = T.stoneDark; ctx.fillRect(x + TS * 0.25, y + TS * 0.82, TS * 0.5, TS * 0.18);
          if (o.state === 2) { ctx.globalAlpha = 0.3; }
          else Art.glow(ctx, x + TS * 0.5, by, TS * 0.9, 'rgba(255,255,255,0.5)');
          ctx.save(); ctx.translate(x + TS * 0.5, by); Art.artifactShape(ctx, o.id, TS * 0.8, a.color || '#FFD60A'); ctx.restore();
          ctx.globalAlpha = 1;
          if (o.state === 0 && Math.random() < 0.06) sparkle(o.x + 0.5, o.y + 0.4, '#fff', 1); }
        return;
      case 'S': if (!back) return; statue(x, y, TS, 2, T); return;
      case 's': if (!back) return; statue(x, y, TS, 1, T); return;
      case 'V': if (!back) return; vase(x, y, TS, false); return;
      case 'U': if (!back) return; vase(x, y, TS, true); return;
      case 'Y': if (!back) return; stoneHead(x, y, TS, T); return;
      case 'L': if (!back) return; lion(x, y, TS, T); return;
      case 'E': if (back) return; exitDraw(o, x, y, TS, T); return;
      case 'Z': if (back) return; sealDraw(o, x, y, TS, T); return;
      case 'J': if (back) return;
        ctx.fillStyle = T.stoneDark; ctx.fillRect(x + TS * 0.1, y + TS * 1.4, TS * 0.8, TS * 0.6);
        ctx.fillStyle = T.stoneLight; ctx.fillRect(x, y + TS * 1.3, TS, TS * 0.15);
        if (o.state !== 1) {
          Art.glow(ctx, x + TS * 0.5, y + TS * 0.8, TS * 2.2, 'rgba(255,214,10,' + (0.35 + Math.sin(t * 2) * 0.1) + ')');
          ctx.save(); ctx.translate(x + TS * 0.5, y + TS * 0.85 + Math.sin(t * 2) * TS * 0.05); Art.artifactShape(ctx, 'idol', TS * 1.1, '#FFD60A'); ctx.restore();
          if (Math.random() < 0.15) sparkle(o.x + 0.5, o.y + 0.8, '#FFD60A', 1);
        }
        return;
    }
  }

  function pulseRing(cx, cy, r) {
    const a = 0.25 + Math.sin(G.t * 3) * 0.15;
    ctx.strokeStyle = 'rgba(255,214,10,' + a + ')'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r * (1 + Math.sin(G.t * 3) * 0.05), 0, Math.PI * 2); ctx.stroke();
  }

  function speech(cx, cy, TS) {
    const b = Math.sin(G.t * 3) * TS * 0.05;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.roundRect(cx - TS * 0.32, cy - TS * 0.3 + b, TS * 0.64, TS * 0.36, TS * 0.12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - TS * 0.08, cy + 0.06 * TS + b); ctx.lineTo(cx, cy + TS * 0.16 + b); ctx.lineTo(cx + TS * 0.08, cy + 0.06 * TS + b); ctx.fill();
    ctx.fillStyle = '#007AFF';
    for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.arc(cx + k * TS * 0.14, cy - TS * 0.12 + b, TS * 0.045, 0, Math.PI * 2); ctx.fill(); }
  }

  function drawChest(x, y, TS, open, t) {
    const bx = x + TS * 0.1, by = y + TS * 0.42, bw = TS * 0.8, bh = TS * 0.58;
    if (open) Art.glow(ctx, x + TS * 0.5, by, TS * 0.9, 'rgba(255,214,10,0.3)');
    else if (Math.random() < 0.03) sparkle(x / TS + 0.5, y / TS + 0.3, '#FFD60A', 1);
    ctx.fillStyle = '#7A4E2D'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, TS * 0.05); ctx.fill();
    ctx.fillStyle = '#FFCC00'; ctx.fillRect(bx, by + bh * 0.3, bw, TS * 0.06); ctx.fillRect(bx + bw * 0.12, by, TS * 0.06, bh); ctx.fillRect(bx + bw * 0.88 - TS * 0.06, by, TS * 0.06, bh);
    if (open) {
      ctx.fillStyle = '#5A3A22'; ctx.beginPath(); ctx.roundRect(bx, by - TS * 0.32, bw, TS * 0.18, TS * 0.06); ctx.fill();
      ctx.fillStyle = '#FFD60A'; ctx.fillRect(bx + TS * 0.08, by - TS * 0.04, bw - TS * 0.16, TS * 0.08);
    } else {
      ctx.fillStyle = '#8A5A33'; ctx.beginPath(); ctx.roundRect(bx - TS * 0.02, by - TS * 0.2, bw + TS * 0.04, TS * 0.26, [TS * 0.14, TS * 0.14, TS * 0.03, TS * 0.03]); ctx.fill();
      ctx.fillStyle = '#FFCC00'; ctx.fillRect(bx + bw * 0.12, by - TS * 0.2, TS * 0.06, TS * 0.26); ctx.fillRect(bx + bw * 0.88 - TS * 0.06, by - TS * 0.2, TS * 0.06, TS * 0.26);
      ctx.fillStyle = '#3B2A1A'; ctx.fillRect(x + TS * 0.45, by - TS * 0.02, TS * 0.1, TS * 0.14);
    }
  }

  function statue(x, y, TS, size, T) {
    const s = size === 2;
    const h = s ? TS * 1.9 : TS * 0.95, top = y + TS * (s ? 2 : 1) - h, cx = x + TS * 0.5;
    ctx.fillStyle = T.stoneDark; ctx.fillRect(x + TS * 0.1, top + h - TS * 0.2, TS * 0.8, TS * 0.2);
    ctx.fillStyle = s ? '#9C9A90' : '#A8A69B';
    const k = h / (TS * 1.9);
    ctx.beginPath(); ctx.roundRect(cx - TS * 0.25 * k * 1.3, top + h * 0.35, TS * 0.5 * k * 1.3, h * 0.55, TS * 0.06); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, top + h * 0.24, TS * 0.2 * (s ? 1.1 : 0.75), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(cx - TS * 0.12 * k * 1.4, top + h * 0.22, TS * 0.06, TS * 0.04); ctx.fillRect(cx + TS * 0.06 * k * 1.4, top + h * 0.22, TS * 0.06, TS * 0.04);
    ctx.fillRect(cx - TS * 0.02, top + h * 0.45, TS * 0.04, h * 0.4);
    if (s) { ctx.fillStyle = '#9C9A90'; ctx.beginPath(); ctx.moveTo(cx - TS * 0.3, top + h * 0.12); ctx.lineTo(cx, top - TS * 0.05); ctx.lineTo(cx + TS * 0.3, top + h * 0.12); ctx.fill(); }
  }

  function vase(x, y, TS, wide) {
    const cx = x + TS * 0.5, b = y + TS;
    ctx.fillStyle = wide ? '#8E5B3A' : '#B5643C';
    ctx.beginPath();
    if (wide) { ctx.ellipse(cx, b - TS * 0.32, TS * 0.38, TS * 0.32, 0, 0, Math.PI * 2); }
    else { ctx.moveTo(cx - TS * 0.12, b - TS * 0.85); ctx.quadraticCurveTo(cx - TS * 0.45, b - TS * 0.45, cx - TS * 0.15, b); ctx.lineTo(cx + TS * 0.15, b); ctx.quadraticCurveTo(cx + TS * 0.45, b - TS * 0.45, cx + TS * 0.12, b - TS * 0.85); ctx.closePath(); }
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(cx - TS * 0.28, b - TS * (wide ? 0.38 : 0.5), TS * 0.56, TS * 0.06);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(cx - TS * 0.2, b - TS * (wide ? 0.5 : 0.62), TS * 0.06, TS * 0.2);
    ctx.fillStyle = wide ? '#6E4329' : '#8E4A2B'; ctx.fillRect(cx - TS * (wide ? 0.22 : 0.14), b - TS * (wide ? 0.66 : 0.9), TS * (wide ? 0.44 : 0.28), TS * 0.08);
  }

  function stoneHead(x, y, TS, T) {
    const cx = x + TS * 0.5, b = y + TS;
    ctx.fillStyle = '#8F8C80'; ctx.beginPath(); ctx.roundRect(cx - TS * 0.42, b - TS * 0.95, TS * 0.84, TS * 0.95, [TS * 0.3, TS * 0.3, TS * 0.08, TS * 0.08]); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(cx - TS * 0.26, b - TS * 0.62, TS * 0.16, TS * 0.08); ctx.fillRect(cx + TS * 0.1, b - TS * 0.62, TS * 0.16, TS * 0.08);
    ctx.fillRect(cx - TS * 0.04, b - TS * 0.55, TS * 0.08, TS * 0.2); ctx.fillRect(cx - TS * 0.18, b - TS * 0.25, TS * 0.36, TS * 0.06);
  }

  function lion(x, y, TS, T) {
    const b = y + TS, cx = x + TS * 0.5;
    ctx.fillStyle = '#C9A15A';
    ctx.beginPath(); ctx.roundRect(x + TS * 0.05, b - TS * 0.45, TS * 0.9, TS * 0.45, TS * 0.12); ctx.fill();
    ctx.fillStyle = '#B88B3E'; ctx.beginPath(); ctx.arc(cx + TS * 0.22, b - TS * 0.62, TS * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#D9B46A'; ctx.beginPath(); ctx.arc(cx + TS * 0.25, b - TS * 0.6, TS * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(cx + TS * 0.28, b - TS * 0.66, TS * 0.06, TS * 0.05);
    ctx.fillStyle = '#B88B3E'; ctx.fillRect(x + TS * 0.08, b - TS * 0.12, TS * 0.84, TS * 0.12);
  }

  function exitDraw(o, x, y, TS, T) {
    const op = o.open || 0;
    ctx.fillStyle = T.stoneDark;
    ctx.beginPath(); ctx.roundRect(x - TS * 0.1, y - TS * 0.5, TS * 2.2, TS * 2.5, [TS * 1.1, TS * 1.1, 0, 0]); ctx.fill();
    ctx.fillStyle = '#120C08';
    ctx.beginPath(); ctx.roundRect(x + TS * 0.15, y - TS * 0.25, TS * 1.7, TS * 2.25, [TS * 0.85, TS * 0.85, 0, 0]); ctx.fill();
    if (op > 0) Art.glow(ctx, x + TS, y + TS, TS * 1.4 * op, 'rgba(255,200,90,0.45)');
    ctx.save(); ctx.beginPath(); ctx.roundRect(x + TS * 0.15, y - TS * 0.25, TS * 1.7, TS * 2.25, [TS * 0.85, TS * 0.85, 0, 0]); ctx.clip();
    const half = TS * 0.85 * (1 - op);
    ctx.fillStyle = '#7A4E2D';
    ctx.fillRect(x + TS * 0.15, y - TS * 0.25, half, TS * 2.25);
    ctx.fillRect(x + TS * 1.85 - half, y - TS * 0.25, half, TS * 2.25);
    ctx.fillStyle = '#5A3A22';
    for (let k = 0; k < 4; k++) { ctx.fillRect(x + TS * 0.15, y + TS * (0.1 + k * 0.5), half, TS * 0.05); ctx.fillRect(x + TS * 1.85 - half, y + TS * (0.1 + k * 0.5), half, TS * 0.05); }
    if (op < 0.05 && G.L.exitNeedsKey) {
      ctx.fillStyle = G.hasKey ? '#FFD60A' : '#3B2A1A';
      ctx.beginPath(); ctx.arc(x + TS, y + TS * 0.85, TS * 0.13, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x + TS * 0.95, y + TS * 0.85, TS * 0.1, TS * 0.25);
    }
    ctx.restore();
  }

  function sealDraw(o, x, y, TS, T) {
    const op = o.open || 0;
    const cx = x + TS * 0.7, cy = y + TS;
    ctx.save();
    ctx.translate(0, -op * TS * 2.2);
    ctx.globalAlpha = 1 - op * 0.6;
    ctx.fillStyle = T.stoneDark; ctx.beginPath(); ctx.arc(cx, cy, TS * 0.98, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = T.stoneLight; ctx.beginPath(); ctx.arc(cx, cy, TS * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = TS * 0.05; ctx.beginPath(); ctx.arc(cx, cy, TS * 0.55, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i / 5 * Math.PI * 2;
      const lit = i < (o.step || 0) || o.state === 1;
      ctx.fillStyle = lit ? '#FFD60A' : 'rgba(0,0,0,0.35)';
      if (lit) { ctx.shadowColor = '#FFD60A'; ctx.shadowBlur = TS * 0.3; }
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * TS * 0.7, cy + Math.sin(a) * TS * 0.7, TS * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.fillStyle = G.hasKey ? '#FFD60A' : '#3B2A1A';
    ctx.beginPath(); ctx.arc(cx, cy - TS * 0.05, TS * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(cx - TS * 0.05, cy - TS * 0.05, TS * 0.1, TS * 0.25);
    ctx.restore();
  }

  function drawPlat(pl, TS) {
    const x = pl.x * TS, y = pl.y * TS, T = Art.THEMES[G.L.theme];
    ctx.strokeStyle = 'rgba(60,60,60,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + TS * 0.3, y); ctx.lineTo(x + TS * 0.3, y - TS * 6); ctx.moveTo(x + TS * 2.7, y); ctx.lineTo(x + TS * 2.7, y - TS * 6); ctx.stroke();
    ctx.fillStyle = T.stoneDark; ctx.beginPath(); ctx.roundRect(x, y, TS * 3, TS * 0.45, TS * 0.08); ctx.fill();
    ctx.fillStyle = T.stoneLight; ctx.fillRect(x + TS * 0.05, y, TS * 2.9, TS * 0.1);
  }

  function drawBlock(b, TS) {
    const x = b.x * TS, y = b.y * TS, T = Art.THEMES[G.L.theme];
    ctx.fillStyle = T.stoneDark; ctx.fillRect(x, y, b.w * TS, b.h * TS);
    ctx.fillStyle = T.stone; ctx.fillRect(x + TS * 0.06, y + TS * 0.06, b.w * TS - TS * 0.12, b.h * TS - TS * 0.12);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = TS * 0.05;
    ctx.strokeRect(x + TS * 0.25, y + TS * 0.25, TS * 0.46, TS * 0.46);
    ctx.beginPath(); ctx.arc(x + TS * 0.48, y + TS * 0.48, TS * 0.1, 0, Math.PI * 2); ctx.stroke();
  }

  function drawCoin(c, TS) {
    const sx = Math.abs(Math.cos(G.t * 3 + c.ph));
    const x = c.x * TS, y = c.y * TS + Math.sin(G.t * 2 + c.ph) * TS * 0.05;
    ctx.fillStyle = '#E5A50A'; ctx.beginPath(); ctx.ellipse(x, y, TS * 0.22 * Math.max(0.15, sx), TS * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFD60A'; ctx.beginPath(); ctx.ellipse(x, y, TS * 0.15 * Math.max(0.1, sx), TS * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawBeetle(b, TS) {
    const x = (b.x + b.w / 2) * TS, y = (b.y + b.h) * TS;
    ctx.save(); ctx.translate(x, y);
    if (!b.alive) { ctx.scale(1, 0.3); ctx.globalAlpha = 1 - b.dead / 0.4; }
    ctx.scale(b.dir, 1);
    const leg = Math.sin(G.t * 18) * TS * 0.05;
    ctx.strokeStyle = '#1C2A28'; ctx.lineWidth = TS * 0.05;
    ctx.beginPath();
    for (let k = -1; k <= 1; k++) { ctx.moveTo(k * TS * 0.2, -TS * 0.15); ctx.lineTo(k * TS * 0.25 + (k % 2 ? leg : -leg), 0); }
    ctx.stroke();
    ctx.fillStyle = '#1F5E57'; ctx.beginPath(); ctx.ellipse(0, -TS * 0.25, TS * 0.38, TS * 0.22, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(-TS * 0.38, -TS * 0.26, TS * 0.76, TS * 0.1);
    ctx.fillStyle = '#2E8C80'; ctx.beginPath(); ctx.ellipse(-TS * 0.05, -TS * 0.33, TS * 0.18, TS * 0.08, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#143A36'; ctx.beginPath(); ctx.arc(TS * 0.36, -TS * 0.2, TS * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF3B30'; ctx.beginPath(); ctx.arc(TS * 0.41, -TS * 0.23, TS * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawLights(TS) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    G.objs.forEach(function (o) {
      if (o.type === 'T') Art.glow(ctx, (o.x + 0.5) * TS, (o.y + 0.1) * TS, TS * (2.2 + Math.sin(G.t * 9 + o.x) * 0.1), 'rgba(255,150,40,0.22)');
      if (o.type === 'K' && o.state) Art.glow(ctx, (o.x + 0.5) * TS, (o.y + 0.5) * TS, TS * 2.2, 'rgba(255,150,40,0.25)');
      if (o.type === 'F' && o.state === 1) Art.glow(ctx, (o.x + 0.5) * TS, (o.y - 0.5) * TS, TS * 2, 'rgba(255,110,20,0.25)');
    });
    G.parts.forEach(function (pt) { if (pt.ambient && G.L.theme === 'jungle') Art.glow(ctx, pt.x * TS, pt.y * TS, TS * 0.25, 'rgba(255,240,120,0.25)'); });
    ctx.restore();
  }

  function drawDarkness(camPx, camPy, TS) {
    if (!G.dark || G.dark.width !== canvas.width || G.dark.height !== canvas.height) { G.dark = document.createElement('canvas'); G.dark.width = canvas.width; G.dark.height = canvas.height; }
    const d = G.dark.getContext('2d');
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, G.dark.width, G.dark.height);
    d.fillStyle = 'rgba(3,6,12,0.9)';
    d.fillRect(0, 0, G.dark.width, G.dark.height);
    d.setTransform(G.dpr, 0, 0, G.dpr, -camPx * G.dpr, -camPy * G.dpr);
    d.globalCompositeOperation = 'destination-out';
    function hole(x, y, r) {
      const g = d.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill();
    }
    const p = G.p;
    hole((p.x + p.w / 2) * TS, (p.y + p.h * 0.4) * TS, TS * (5.2 + Math.sin(G.t * 7) * 0.1));
    G.objs.forEach(function (o) {
      if (o.type === 'T') hole((o.x + 0.5) * TS, (o.y + 0.3) * TS, TS * 3.4);
      else if (o.type === 'K' && o.state) hole((o.x + 0.5) * TS, (o.y + 0.5) * TS, TS * 3);
      else if (o.type === 'F' && o.state === 1) hole((o.x + 0.5) * TS, (o.y - 0.5) * TS, TS * 2.6);
      else if (o.type === 'Q' && !o.state) hole((o.x + 0.5) * TS, (o.y + 0.5) * TS, TS * 1.6);
      else if (o.type === 'A' && !o.state) hole((o.x + 0.5) * TS, (o.y + 0.5) * TS, TS * 1.4);
      else if (o.type === 'R') hole((o.x + 0.5) * TS, (o.y + 0.5) * TS, TS * 1.4);
      else if (o.type === 'D' && !o.state) hole((o.x + 0.5) * TS, (o.y + 0.8) * TS, TS * 1.3);
    });
    G.parts.forEach(function (pt) { if (pt.ambient) hole(pt.x * TS, pt.y * TS, TS * 0.3); });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(G.dark, 0, 0);
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  }

  function drawPrompt(o, TS) {
    const label = labelFor(o);
    const text = isTouch ? label : 'E  ' + label;
    ctx.font = '600 ' + Math.max(12, Math.round(TS * 0.34)) + 'px -apple-system, system-ui, sans-serif';
    const w = ctx.measureText(text).width + TS * 0.5, h = TS * 0.58;
    const cx = (o.x + o.w / 2) * TS, top = (o.y - (o.type === 'G' ? 0.3 : 0)) * TS - h - TS * 0.35 + Math.sin(G.t * 4) * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.roundRect(cx - w / 2, top, w, h, h / 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx - 6, top + h); ctx.lineTo(cx, top + h + 6); ctx.lineTo(cx + 6, top + h); ctx.fill();
    ctx.fillStyle = '#1C1C1E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!isTouch) {
      const kw = ctx.measureText('E').width;
      const start = cx - ctx.measureText(text).width / 2;
      ctx.fillStyle = '#007AFF'; ctx.beginPath(); ctx.roundRect(start - 4, top + h * 0.18, kw + 8, h * 0.64, 5); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText('E', start + kw / 2, top + h / 2 + 1);
      ctx.fillStyle = '#1C1C1E'; ctx.textAlign = 'left'; ctx.fillText(label, start + kw + ctx.measureText('  ').width, top + h / 2 + 1);
    } else ctx.fillText(text, cx, top + h / 2 + 1);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  }

  // ======================================================================
  // Main loop
  // ======================================================================
  let last = performance.now();
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (G.running && !G.paused && G.L && !G.manual) tick(dt);
    if (G.L) draw();
    requestAnimationFrame(frame);
  }

  function tick(dt) {
    {
      G.t += dt;
      const steps = 2, h = dt / steps;
      for (let i = 0; i < steps; i++) {
        updatePlats(h);
        updateBlocks(h);
        updatePlayer(h);
      }
      updateWorld(dt);
      const hz = hazardHit();
      if (hz) hurt(hz);
      updateSafe();
      updateEffects(dt);
      G.shake = Math.max(0, G.shake - dt);
      const tgt = camTarget();
      const k = 1 - Math.exp(-dt * 7);
      G.cam.x += (tgt.x - G.cam.x) * k; G.cam.y += (tgt.y - G.cam.y) * k;
      // interaction
      G.near = findNear();
      const act = $('touch').querySelector('.tbtn-act');
      act.classList.toggle('ready', !!G.near);
      $('act-label').textContent = G.near ? labelFor(G.near) : 'Use';
      if (actionPressed) { actionPressed = false; if (G.near) interact(G.near); }
      jumpPressed = false;
    }
  }

  // ======================================================================
  // Screens
  // ======================================================================
  function screen(html) {
    $('screen').innerHTML = html ? '<div class="screen-inner">' + html + '</div>' : '';
    $('hud').classList.toggle('hidden', !!html || !G.running);
    $('touch').classList.toggle('hidden', !!html || !G.running || !isTouch);
  }

  function accountLine() {
    if (Save.mode === 'online') return 'Signed in as <b>' + esc(Store.username) + '</b>. Your XP, coins and words are saved to your EEasy account.';
    if (Save.mode === 'guest') return 'Playing as a guest. Progress is saved on this device only. <a href="../../" style="color:#007AFF;font-weight:600">Sign in to EEasy</a> to keep it.';
    return 'Demo mode: progress is saved on this device.';
  }

  function titleScreen() {
    G.running = false; G.paused = true;
    const th = Save.th();
    const p = Save.progress;
    const diff = th.difficulty || 'normal';
    const notes = {
      easy: 'Easy: German translations with 3 choices and B1 grammar.',
      normal: 'Normal: translations, definitions and B1+ grammar with 4 choices.',
      hard: 'Hard: you type words yourself and get B2 grammar.'
    };
    let lv = '';
    LEVELS.forEach(function (L, i) {
      const locked = i + 1 > th.unlocked;
      const done = th.completed[L.id];
      const arts = (L.artifacts || []).concat((L.chests || []).map(function (c) { return c.artifact; }).filter(Boolean)).concat(i === 4 ? ['idol'] : []);
      const found = arts.filter(function (a) { return th.artifacts[a]; }).length;
      lv += '<button class="lvl" data-level="' + i + '"' + (locked ? ' disabled aria-disabled="true"' : '') + '>' +
        '<div class="lvl-art">' + Art.levelArtSVG(L.theme) + (locked ? '<div class="lvl-lock">' + ico('lock') + '</div>' : '') + '</div>' +
        '<div class="lvl-body"><div class="lvl-num">Level ' + (i + 1) + '</div><div class="lvl-name">' + esc(L.name) + '</div>' +
        '<div class="lvl-meta">' + (locked ? 'Finish level ' + i + ' first' : (done ? '<span class="badge done">Completed</span>' : '<span class="badge new">New</span>')) +
        (!locked ? '<span>' + found + '/' + arts.length + ' artifacts</span>' : '') + '</div></div></button>';
    });
    const nextLevel = Math.min(th.unlocked, LEVELS.length) - 1;
    screen(
      '<div class="title-block"><div class="eyebrow">EEasy adventure</div><h1>Treasure Hunter</h1><p>The Lost Temple</p></div>' +
      '<div class="card"><p>' + accountLine() + '</p>' +
      '<div class="stat-row"><div class="stat"><b>' + (p.coins || 0) + '</b><span>Coins</span></div><div class="stat"><b>' + (p.xp || 0) + '</b><span>XP</span></div>' +
      '<div class="stat"><b>' + Object.keys(th.artifacts).length + '/' + Object.keys(ARTIFACTS).length + '</b><span>Artifacts</span></div><div class="stat"><b>' + Object.keys(p.known || {}).length + '</b><span>Words known</span></div></div>' +
      '<div class="m-actions"><button class="btn gold" data-go="' + nextLevel + '">' + ico('play') + (th.completed.l1 ? 'Continue: level ' + (nextLevel + 1) : 'Start the adventure') + '</button>' +
      '<button class="btn secondary" id="btn-arts">' + ico('artifact') + 'Artifacts</button></div></div>' +
      '<div class="card"><h2>Difficulty</h2><div class="seg" role="radiogroup">' + ['easy', 'normal', 'hard'].map(function (d) {
        return '<button class="' + (d === diff ? 'on' : '') + '" data-diff="' + d + '" role="radio" aria-checked="' + (d === diff) + '">' + d.charAt(0).toUpperCase() + d.slice(1) + '</button>';
      }).join('') + '</div><p class="seg-note">' + notes[diff] + ' Words you are still learning come up more often.</p></div>' +
      '<div class="levels">' + lv + '</div>' +
      '<div class="card"><h2>How to play</h2><p>Move with A and D or the arrow keys, jump with W, Space or the up arrow, climb ladders with W and S, and press E to read, search or open things. On a phone, use the buttons on the screen.</p>' +
      '<p>English opens the temple: words unlock doors, grammar switches off traps, reading opens secret passages, and clues tell you where keys are hidden. Wrong answers are fine: you see the explanation and get another question.</p></div>' +
      '<a class="btn secondary block" href="../../#party">' + ico('back') + 'Back to EEasy</a>'
    );
    const root = $('screen');
    root.querySelectorAll('[data-diff]').forEach(function (b) { b.addEventListener('click', function () { th.difficulty = b.dataset.diff; Save.commit(); titleScreen(); }); });
    root.querySelectorAll('[data-level]').forEach(function (b) { b.addEventListener('click', function () { if (!b.disabled) startLevel(Number(b.dataset.level)); }); });
    root.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', function () { startLevel(Number(b.dataset.go)); }); });
    $('btn-arts').addEventListener('click', function () { artifactsModal(); });
  }

  function artifactsGrid() {
    const th = Save.th();
    return '<div class="artifact-grid">' + Object.keys(ARTIFACTS).map(function (id) {
      const a = ARTIFACTS[id], has = th.artifacts[id];
      return '<div class="artifact' + (has ? '' : ' missing') + '">' + Art.artifactSVG(id, has ? a.color : '#8E8E93') + '<div><b>' + (has ? esc(a.name) : 'Not found yet') + '</b>' + (has ? esc(a.desc) : '') + '</div></div>';
    }).join('') + '</div>';
  }

  function artifactsModal() {
    showModal({ icon: 'artifact', color: '#AF52DE', kicker: 'Collection', title: 'Artifacts', body: artifactsGrid(), buttons: [{ label: 'Close', primary: true, fn: closeModal }] });
  }

  function startLevel(i) {
    try {
      loadLevel(i);
    } catch (e) {
      console.error(e);
      toast('This level could not be loaded.', '');
      return;
    }
    G.running = true; G.paused = false; G.finishing = false;
    screen('');
    closeModal();
    hud();
    // first visit: a short intro card
    const L = G.L;
    showModal({
      icon: 'map', color: '#B8862B', kicker: 'Level ' + (i + 1), title: L.name,
      body: '<p class="m-text">' + esc(L.goal) + '</p>',
      buttons: [{ label: 'Explore', primary: true, fn: closeModal }]
    });
  }

  function finishLevel() {
    const th = Save.th();
    const L = G.L;
    const first = !th.completed[L.id];
    th.completed[L.id] = true;
    th.unlocked = Math.max(th.unlocked || 1, Math.min(LEVELS.length, G.levelIdx + 2));
    const bonusXP = L.id === 'l5' ? 0 : (first ? 50 : 15);
    const bonusCoins = L.id === 'l5' ? 0 : (first ? 25 : 5);
    if (bonusXP) addXP(bonusXP);
    if (bonusCoins) addCoins(bonusCoins);
    Save.commit(); Save.flush();
    G.running = false; G.paused = true;
    closeModal();
    const s = Learn.session;
    const total = s.right + s.wrong;
    const mistakes = Object.keys(s.mistakes).map(Learn.wordById).filter(Boolean);
    const last = G.levelIdx === LEVELS.length - 1;
    let html = '<div class="title-block"><div class="eyebrow">' + (last ? 'You found the treasure' : 'Level complete') + '</div><h1>' + esc(last ? 'The Golden Sun Idol' : L.name) + '</h1>' +
      '<p>' + (last ? 'Professor Lin is taking the idol to the museum. Thanks to you, everyone can see it.' : 'The way deeper into the temple is open.') + '</p></div>';
    if (last) html += '<div class="card" style="text-align:center"><div style="width:96px;margin:0 auto">' + Art.artifactSVG('idol', '#FFD60A') + '</div></div>';
    html += '<div class="card"><div class="stat-row">' +
      '<div class="stat"><b>+' + G.levelXP + '</b><span>XP earned</span></div><div class="stat"><b>+' + G.levelCoins + '</b><span>Coins found</span></div>' +
      '<div class="stat"><b>' + (total ? Math.round(s.right / total * 100) : 100) + '%</b><span>Correct answers (' + s.right + '/' + total + ')</span></div>' +
      '<div class="stat"><b>' + Object.keys(s.words).length + '</b><span>Words practised</span></div></div></div>';
    if (G.newArtifacts.length) html += '<div class="card"><h2>New artifacts</h2><div class="artifact-grid">' + G.newArtifacts.map(function (id) { const a = ARTIFACTS[id]; return '<div class="artifact">' + Art.artifactSVG(id, a.color) + '<div><b>' + esc(a.name) + '</b></div></div>'; }).join('') + '</div></div>';
    if (mistakes.length) html += '<div class="card"><h2>Words to review</h2><div class="list">' + mistakes.map(function (w) { return '<div class="list-item"><b>' + esc(w.w) + '</b>: ' + esc(w.de) + '. ' + esc(w.def) + '</div>'; }).join('') + '</div><p style="margin-top:8px">These words are on your "Still learning" list in Flashcards and will come back in the next levels.</p></div>';
    html += '<div class="m-actions">' + (!last ? '<button class="btn gold" id="btn-next">' + ico('play') + 'Next level</button>' : '') +
      '<button class="btn secondary" id="btn-levels">All levels</button><a class="btn secondary" href="../../#party">Back to EEasy</a></div>';
    screen(html);
    if ($('btn-next')) $('btn-next').addEventListener('click', function () { startLevel(G.levelIdx + 1); });
    $('btn-levels').addEventListener('click', titleScreen);
  }

  function pauseMenu() {
    if (!G.running) return;
    showModal({
      icon: 'pause', color: '#007AFF', kicker: 'Paused', title: G.L.name,
      body: '<p class="m-text">' + (G.goal ? '<b>Goal:</b> ' + esc(G.goal) : '') + '</p>',
      buttons: [
        { label: 'Resume', primary: true, fn: closeModal },
        { label: 'Journal', fn: openJournal },
        { label: 'Restart level', fn: function () { closeModal(); startLevel(G.levelIdx); } },
        { label: 'All levels', fn: function () { closeModal(); Save.flush(); titleScreen(); } }
      ]
    });
  }

  function openJournal() {
    const s = Learn.session;
    const mistakes = Object.keys(s.mistakes).map(Learn.wordById).filter(Boolean);
    let body = '<h3 style="margin:4px 0 8px">Clues</h3>';
    body += G.journal.length ? '<div class="list">' + G.journal.map(function (j) { return '<div class="list-item"><b>' + esc(j.kind) + ':</b> ' + esc(j.text) + '</div>'; }).join('') + '</div>' : '<p>No clues in this level yet.</p>';
    body += '<h3 style="margin:14px 0 8px">Words to review</h3>';
    body += mistakes.length ? '<div class="list">' + mistakes.map(function (w) { return '<div class="list-item"><b>' + esc(w.w) + '</b> (' + esc(w.de) + '): ' + esc(w.def) + '</div>'; }).join('') + '</div>' : '<p>No mistakes so far. Great!</p>';
    body += '<h3 style="margin:14px 0 8px">Artifacts</h3>' + artifactsGrid();
    showModal({ icon: 'book', color: '#8A5A33', kicker: 'Journal', title: G.L ? G.L.name : 'Journal', body: body, buttons: [{ label: 'Close', primary: true, fn: closeModal }] });
  }

  // ======================================================================
  // Start
  // ======================================================================
  async function boot() {
    resize();
    setupTouch();
    $('btn-pause').addEventListener('click', pauseMenu);
    $('btn-journal').addEventListener('click', openJournal);
    requestAnimationFrame(frame);
    window.addEventListener('pagehide', function () { Save.flush(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { Save.flush(); if (G.running && $('modal').classList.contains('hidden')) pauseMenu(); } });
    document.addEventListener('click', function (e) {
      const a = e.target.closest && e.target.closest('a[href^="../../"]');
      if (a) { e.preventDefault(); Save.flush(); setTimeout(function () { location.href = a.getAttribute('href'); }, 800); }
    });

    if (!Store) { fatal('The EEasy files could not be loaded. Please open the game from the EEasy app.'); return; }
    screen('<div class="title-block"><div class="eyebrow">EEasy adventure</div><h1>Treasure Hunter</h1><p>Loading your progress…</p></div>');
    if (Store.online) {
      let user = null;
      try { user = await Store.getSession(); } catch (e) { user = null; }
      if (user) {
        try {
          Save.progress = Save.normalize(await Store.load());
          Save.mode = 'online';
        } catch (e) {
          guestChoice('Your progress could not be loaded (' + (e.message || 'connection problem') + ').');
          return;
        }
        Learn.setup(Save.progress, 'l1', Save.th().difficulty);
        titleScreen();
        return;
      }
      guestChoice('You are not signed in to EEasy.');
      return;
    }
    try { Save.progress = Save.normalize(await Store.load()); } catch (e) { Save.progress = Save.normalize({}); }
    Save.mode = 'demo';
    titleScreen();
  }

  function guestChoice(reason) {
    screen('<div class="title-block"><div class="eyebrow">EEasy adventure</div><h1>Treasure Hunter</h1><p>The Lost Temple</p></div>' +
      '<div class="card"><h2>' + esc(reason) + '</h2><p>Sign in to save your XP, coins and words to your account. You can also play as a guest: then your progress stays on this device.</p>' +
      '<div class="m-actions"><a class="btn" href="../../">Sign in to EEasy</a><button class="btn secondary" id="btn-guest">Play as a guest</button></div></div>');
    $('btn-guest').addEventListener('click', function () {
      let p = null;
      try { p = JSON.parse(localStorage.getItem(GUEST_KEY)); } catch (e) { p = null; }
      Save.progress = Save.normalize(p || {});
      Save.mode = 'guest';
      titleScreen();
    });
  }

  function fatal(msg) {
    screen('<div class="card"><h2>Something went wrong</h2><p>' + esc(msg) + '</p><a class="btn" href="../../">Back to EEasy</a></div>');
  }

  // debug / test hook
  window.TreasureHunter = {
    // test helper: run n frames with the given keys held (jump = press jump on the first frame)
    step: function (n, k, jump, act) {
      G.manual = true;
      Object.keys(keys).forEach(function (x) { keys[x] = !!(k && k[x]); });
      if (jump) jumpPressed = true;
      if (act) actionPressed = true;
      for (let i = 0; i < n; i++) { if (!G.paused) tick(1 / 60); }
      return { x: G.p.x, y: G.p.y + G.p.h, g: G.p.onGround, lad: G.p.onLadder, hearts: G.hearts, near: G.near && G.near.type };
    },
    G: G, Save: Save, startLevel: startLevel, keys: keys, interact: function () { if (G.near) interact(G.near); }, finishLevel: finishLevel };

  boot();
})();
