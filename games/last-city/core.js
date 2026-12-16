// Last City – shared helpers, icons, sound, saving (EEasy accounts) and word learning.
window.LC = (function () {
  'use strict';
  const LC = {};
  const T = LC.T = 40;
  LC.D = window.LC_DATA;
  const WORDS = LC.WORDS = window.WORDS || [];
  const Store = window.Store;

  // ---------- small helpers ----------
  LC.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  LC.rand = function (a, b) { return a + Math.random() * (b - a); };
  LC.randi = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  LC.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  LC.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  LC.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  LC.dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  LC.seeded = function (seed) {
    let s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  };
  LC.norm = function (s) { return String(s || '').toLowerCase().replace(/[^a-zäöüß0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); };

  // ---------- icons (SVG line icons, no emojis) ----------
  const ICONS = LC.ICONS = {
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1.1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    hammer: '<path d="M14 6l4 4M3 21l9-9"/><path d="M11 5l3-3 6 6-3 3z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M7 7l10 10M17 7L7 17"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    spark: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4.5a1.5 1.5 0 0 1 3 0V11M14 10.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L3 14.5a1.5 1.5 0 0 1 2.3-1.9L8 15"/>',
    swing: '<path d="M5 19L15 9"/><path d="M13 5c3-2 6 1 6 1s3 3 1 6l-4 1-4-4z"/>',
    radio: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M8 8l8-5M8 14h4M16 13v2"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    gamepad: '<rect x="2" y="7" width="20" height="11" rx="4"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="12" r="1"/><circle cx="18" cy="14" r="1"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    bed: '<path d="M3 18V8M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11" r="2"/>',
    sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 3-6 7-6 0 4-3 6-7 6z"/>',
    // item icons
    bottle: '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3z"/><path d="M8 12h8"/>',
    can: '<ellipse cx="12" cy="6" rx="6" ry="2"/><path d="M6 6v12c0 1.1 2.7 2 6 2s6-.9 6-2V6M6 10h12"/>',
    apple: '<path d="M12 7c-3-2-7 0-7 5s3 9 5 9c1 0 1.2-.6 2-.6s1 .6 2 .6c2 0 5-4 5-9s-4-7-7-5z"/><path d="M12 7c0-2 1-3 3-4"/>',
    bandage: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M10 10l4 4M14 10l-4 4"/>',
    pill: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
    medicine: '<path d="M7 7h10v13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"/><path d="M6 3h12v4H6zM10 14h4M12 12v4"/>',
    cloth: '<path d="M4 6c3-2 5 2 8 0s5-2 8 0v12c-3-2-5 2-8 0s-5-2-8 0z"/>',
    plank: '<path d="M3 9l16-4 2 4-16 4z"/><path d="M5 13v5l16-4V9"/>',
    scrap: '<path d="M4 15l3-9 6 3 6-4-1 11-8 4z"/><path d="M10 12l3 2"/>',
    nails: '<path d="M5 4h6M8 4v15l0 2M14 6h6M17 6v12"/>',
    toolbox: '<rect x="3" y="9" width="18" height="11" rx="1.5"/><path d="M8 9V6h8v3M3 14h18"/>',
    battery: '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M7 7V5h3v2M14 7V5h3v2M6 13h4M14 13h4M16 11v4"/>',
    cable: '<path d="M4 20c0-6 4-6 8-6s8 0 8-6"/><path d="M17 3v5h5V3M18.5 3V1M20.5 3V1"/>',
    antenna: '<path d="M12 21V10M8 21h8M12 10L6 4M12 10l6-6M12 10V3"/><circle cx="12" cy="10" r="1.5"/>',
    seeds: '<path d="M6 3h12l-1 18H7z"/><path d="M12 9c-2 2-2 5 0 7 2-2 2-5 0-7z"/>',
    bat: '<path d="M4 20l2 1 9-10c2-2 5-6 4-8s-5 1-7 3L3 17z"/>',
    crowbar: '<path d="M6 21L18 4l2 .5-.5 2.5M6 21l-2-1.5"/>',
    axe: '<path d="M6 21L16 7"/><path d="M13 4c3-1 7 2 6 6l-4 .5-3.5-3.5z"/>'
  };
  LC.svg = function (name, size, cls) {
    const n = size || 20;
    return '<svg class="ic ' + (cls || '') + '" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };
  LC.itemIcon = function (id, size) {
    const it = LC.D.ITEMS[id];
    if (!it) return '';
    const n = size || 34;
    return '<span class="item-ic" style="width:' + n + 'px;height:' + n + 'px;background:' + it.color + '">' + LC.svg(it.icon, Math.round(n * 0.62)) + '</span>';
  };
  LC.itemName = function (id, n) {
    const it = LC.D.ITEMS[id];
    if (!it) return id;
    return n === 1 || !it.plural ? it.name : it.plural;
  };

  // Path2D versions of the icons, for drawing items on the map
  const pathCache = {};
  LC.iconPaths = function (name) {
    if (pathCache[name]) return pathCache[name];
    const src = ICONS[name] || '';
    const list = [];
    const re = /<(path|circle|rect|ellipse)\s([^>]*)\/>/g;
    let m;
    while ((m = re.exec(src))) {
      const attrs = {};
      m[2].replace(/(\w[\w-]*)="([^"]*)"/g, function (_, k, v) { attrs[k] = v; return ''; });
      const p = new Path2D();
      if (m[1] === 'path') p.addPath(new Path2D(attrs.d));
      else if (m[1] === 'circle') p.arc(+attrs.cx, +attrs.cy, +attrs.r, 0, Math.PI * 2);
      else if (m[1] === 'ellipse') p.ellipse(+attrs.cx, +attrs.cy, +attrs.rx, +attrs.ry, 0, 0, Math.PI * 2);
      else if (m[1] === 'rect') {
        const x = +attrs.x, y = +attrs.y, w = +attrs.width, h = +attrs.height;
        if (attrs.transform) {
          const r = /rotate\(([-\d.]+) ([-\d.]+) ([-\d.]+)\)/.exec(attrs.transform);
          const a = (+r[1]) * Math.PI / 180, cx = +r[2], cy = +r[3];
          const pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(function (q) {
            const dx = q[0] - cx, dy = q[1] - cy;
            return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
          });
          p.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(function (q) { p.lineTo(q[0], q[1]); }); p.closePath();
        } else p.rect(x, y, w, h);
      }
      list.push(p);
    }
    pathCache[name] = list;
    return list;
  };

  // ---------- sound (tiny synth, no files) ----------
  LC.Sound = {
    ctx: null,
    muted: localStorage.getItem('lc_muted') === '1',
    init: function () {
      if (this.ctx) return;
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
    },
    tone: function (freq, dur, type, vol, slide, delay) {
      if (this.muted || !this.ctx) return;
      const c = this.ctx, t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
      g.gain.setValueAtTime(vol || 0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    },
    play: function (name) {
      if (this.muted || !this.ctx) return;
      if (this.ctx.state === 'suspended') this.ctx.resume();
      switch (name) {
        case 'swing': this.tone(320, 0.12, 'triangle', 0.06, 0.5); break;
        case 'hit': this.tone(160, 0.12, 'square', 0.08, 0.5); this.tone(90, 0.1, 'sine', 0.1, 0.6); break;
        case 'poof': this.tone(240, 0.25, 'sine', 0.09, 0.3); break;
        case 'hurt': this.tone(200, 0.2, 'sawtooth', 0.07, 0.5); break;
        case 'pickup': this.tone(660, 0.08, 'sine', 0.1); this.tone(990, 0.1, 'sine', 0.08, 1, 0.07); break;
        case 'coin': this.tone(1200, 0.07, 'square', 0.04); this.tone(1600, 0.1, 'square', 0.04, 1, 0.06); break;
        case 'right': this.tone(523, 0.1, 'sine', 0.12); this.tone(659, 0.1, 'sine', 0.12, 1, 0.09); this.tone(784, 0.18, 'sine', 0.12, 1, 0.18); break;
        case 'wrong': this.tone(220, 0.25, 'triangle', 0.12, 0.7); break;
        case 'door': this.tone(140, 0.15, 'triangle', 0.08, 0.8); break;
        case 'build': this.tone(300, 0.08, 'square', 0.06); this.tone(300, 0.08, 'square', 0.06, 1, 0.14); this.tone(450, 0.15, 'square', 0.06, 1, 0.28); break;
        case 'bell': this.tone(880, 0.9, 'sine', 0.15, 0.98); this.tone(1320, 0.7, 'sine', 0.06, 0.98); break;
        case 'groan': this.tone(110, 0.5, 'sawtooth', 0.025, 0.8); break;
        case 'tap': this.tone(800, 0.04, 'sine', 0.05); break;
        case 'power': this.tone(200, 0.4, 'sawtooth', 0.08, 3); break;
        case 'level': [523, 659, 784, 1046].forEach(function (f, i) { LC.Sound.tone(f, 0.18, 'triangle', 0.1, 1, i * 0.1); }); break;
      }
    }
  };

  // ---------- saving: reuses EEasy accounts (js/store.js) ----------
  const GUEST_KEY = 'eeasy-lastcity-guest';
  LC.Profile = {
    mode: 'guest',   // 'online' (EEasy account), 'local' (EEasy demo mode), 'guest' (not signed in)
    name: '',
    p: null,
    error: '',
    init: async function () {
      this.error = '';
      if (Store && Store.online) {
        try { await Store.getSession(); } catch (e) { /* not signed in */ }
        if (Store.user) {
          this.mode = 'online';
          this.name = Store.username;
          this.p = await Store.load();   // throws on network problems (handled by the caller)
        } else {
          this.mode = 'guest';
          this.p = this.loadGuest();
        }
      } else if (Store) {
        this.mode = 'local';
        this.p = await Store.load();
      } else {
        this.mode = 'guest';
        this.p = this.loadGuest();
      }
      this.normalize();
    },
    useGuest: function () { this.mode = 'guest'; this.name = ''; this.p = this.loadGuest(); this.normalize(); },
    loadGuest: function () {
      try { return JSON.parse(localStorage.getItem(GUEST_KEY)) || {}; } catch (e) { return {}; }
    },
    normalize: function () {
      const p = this.p || (this.p = {});
      p.known = p.known || {}; p.learning = p.learning || {}; p.quizzes = p.quizzes || [];
      p.xp = p.xp || 0; p.coins = p.coins || 0; p.streak = p.streak || { last: null, count: 0 };
      p.wordStats = p.wordStats || {}; p.games = p.games || {};
    },
    save: function () {
      if (!this.p) return;
      if (this.mode === 'guest') {
        try { localStorage.setItem(GUEST_KEY, JSON.stringify(this.p)); } catch (e) { /* storage full or blocked */ }
      } else {
        Store.save(this.p);
      }
    }
  };

  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // Same streak rule as the app: any learning today counts as a learning day.
  LC.touchStreak = function () {
    const s = LC.Profile.p.streak;
    const today = dayKey();
    if (s.last === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    s.count = s.last === dayKey(y) ? s.count + 1 : 1;
    s.last = today;
  };

  // ---------- learning: questions from the EEasy word list ----------
  function gapRegex(w) {
    return new RegExp('\\b' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
  }
  LC.Learn = {
    recent: [],
    pool: function (topics) {
      let ws = topics && topics.length ? WORDS.filter(function (w) { return topics.indexOf(w.topic) >= 0; }) : WORDS;
      if (ws.length < 6) ws = WORDS;
      return ws;
    },
    // Words you don't know yet, words you got wrong and words you haven't seen for a while come first.
    score: function (w) {
      const p = LC.Profile.p;
      const s = p.wordStats[w.id] || { r: 0, w: 0, t: 0 };
      let sc = 0;
      if (!p.known[w.id]) sc += 3;
      if (p.learning[w.id]) sc += 2;
      sc += s.w * 2.5 - s.r * 1.2;
      if (s.t && Date.now() - s.t < 90000) sc -= 8;
      if (this.recent.indexOf(w.id) >= 0) sc -= 20;
      return sc + Math.random() * 2.5;
    },
    pick: function (topics, avoid) {
      avoid = avoid || [];
      const self = this;
      const scored = this.pool(topics).filter(function (w) { return avoid.indexOf(w.id) < 0; })
        .map(function (w) { return [w, self.score(w)]; });
      scored.sort(function (a, b) { return b[1] - a[1]; });
      const w = scored.length ? scored[0][0] : LC.pick(WORDS);
      this.recent.push(w.id);
      if (this.recent.length > 14) this.recent.shift();
      return w;
    },
    hardest: function (n) {
      const p = LC.Profile.p;
      return WORDS.map(function (w) { return [w, p.wordStats[w.id]]; })
        .filter(function (x) { return x[1] && x[1].w > 0; })
        .sort(function (a, b) { return (b[1].w - b[1].r * 0.5) - (a[1].w - a[1].r * 0.5); })
        .slice(0, n || 8);
    },
    typesFor: function (diff) {
      if (diff === 'easy') return ['de2en', 'en2de'];
      if (diff === 'hard') return ['def', 'gap', 'gap', 'type'];
      return ['de2en', 'en2de', 'def', 'gap'];
    },
    build: function (w, type, diff) {
      const nOpt = diff === 'easy' ? 3 : 4;
      if (type === 'gap' && !gapRegex(w).test(w.ex)) type = 'def';
      if (type === 'type') {
        return { word: w, type: type, prompt: 'Type the English word for <b>' + LC.esc(w.de) + '</b>.', sub: '', answer: w.w, typed: true };
      }
      const key = type === 'en2de' ? 'de' : 'w';
      const others = WORDS.filter(function (x) { return x.id !== w.id; });
      let cands = LC.shuffle(others.filter(function (x) { return x.topic === w.topic; }));
      if (type === 'gap' || type === 'def') {
        const samePos = cands.filter(function (x) { return x.pos === w.pos; });
        cands = samePos.concat(cands.filter(function (x) { return x.pos !== w.pos; }));
      }
      cands = cands.concat(LC.shuffle(others.filter(function (x) { return x.topic !== w.topic; })));
      const seen = {}; seen[LC.norm(w[key])] = 1;
      const opts = [w];
      for (let i = 0; i < cands.length && opts.length < nOpt; i++) {
        const k = LC.norm(cands[i][key]);
        if (!seen[k]) { seen[k] = 1; opts.push(cands[i]); }
      }
      const q = { word: w, type: type, options: LC.shuffle(opts).map(function (x) { return { text: x[key], ok: x.id === w.id }; }) };
      if (type === 'de2en') { q.prompt = 'What is <b>' + LC.esc(w.de) + '</b> in English?'; q.sub = ''; }
      else if (type === 'en2de') { q.prompt = 'What does <b>' + LC.esc(w.w) + '</b> mean?'; q.sub = ''; }
      else if (type === 'def') { q.prompt = 'Which word matches this meaning?'; q.sub = LC.esc(w.def); }
      else { q.prompt = 'Complete the sentence.'; q.sub = LC.esc(w.ex.replace(gapRegex(w), '_____')).replace('_____', '<span class="gap">_____</span>'); }
      return q;
    },
    question: function (w, diff, notType) {
      let types = this.typesFor(diff).filter(function (t) { return t !== notType; });
      if (notType) types = types.filter(function (t) { return t !== 'type'; });   // second chance: always multiple choice
      if (!types.length) types = ['def'];
      return this.build(w, LC.pick(types), diff);
    },
    checkTyped: function (q, text) {
      const a = LC.norm(q.answer).replace(/-/g, ' '), b = LC.norm(text).replace(/-/g, ' ');
      return a === b || a.replace(/ /g, '') === b.replace(/ /g, '');
    },
    // Records an answer. Wrong words go to "Still learning" in the app; after 3 more right than wrong answers a word counts as known.
    record: function (w, ok) {
      const p = LC.Profile.p;
      const s = p.wordStats[w.id] || (p.wordStats[w.id] = { r: 0, w: 0, t: 0 });
      s.t = Date.now();
      LC.touchStreak();
      if (ok) {
        s.r++;
        if (!p.known[w.id] && s.r >= s.w + 3) {
          p.known[w.id] = true;
          delete p.learning[w.id];
          p.xp += 5;
          return { mastered: true };
        }
      } else {
        s.w++;
        if (!p.known[w.id]) p.learning[w.id] = true;
      }
      return {};
    }
  };

  // Marks words from the word list inside a sentence, so players can tap them for help.
  let wordRe = null;
  const wordMap = {};
  LC.highlight = function (text) {
    if (!wordRe) {
      const list = WORDS.slice().sort(function (a, b) { return b.w.length - a.w.length; });
      list.forEach(function (w) { wordMap[w.w.toLowerCase()] = w; });
      wordRe = new RegExp('\\b(' + list.map(function (w) { return w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b', 'gi');
    }
    return LC.esc(text).replace(wordRe, function (m) {
      const w = wordMap[m.toLowerCase()];
      return w ? '<button type="button" class="vw" data-word="' + w.id + '">' + m + '</button>' : m;
    });
  };
  LC.wordById = function (id) { return WORDS.find(function (w) { return w.id === id; }); };

  return LC;
})();
