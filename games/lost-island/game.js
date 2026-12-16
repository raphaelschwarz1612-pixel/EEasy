// Lost Island: game logic, learning engine, user interface and saving.
(function () {
  'use strict';
  const D = window.LI_DATA, WD = window.LI_WORLD, Store = window.Store;
  const T = WD.T, K = WD.K;
  const GAME_ID = 'lostIsland';
  const GUEST_KEY = 'eeasy-lost-island-guest';

  // ======================================================================
  // icons (line style, like the app)
  // ======================================================================
  const ICONS = {
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    hammer: '<path d="M14 6l4 4"/><path d="M11 5l5-2 5 5-2 5z"/><path d="M13 9L4 18l2 2 9-9"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5"/><path d="M11 11V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M14 11V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L4 14a1.5 1.5 0 0 1 2.5-1.5L8 14"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>'
  };
  function icon(name, size, stroke) {
    const n = size || 22;
    return '<svg class="icon" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="' + (stroke || 'currentColor') + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>';
  }
  document.querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = icon(el.dataset.icon, el.classList.contains('ico') ? 16 : 22); });

  // small coloured item pictures
  const ITEM_SVG = {
    wood: '<rect x="4" y="9" width="24" height="7" rx="3.5" fill="#9C6B3F"/><rect x="4" y="17" width="24" height="7" rx="3.5" fill="#B07C4B"/><circle cx="26" cy="12.5" r="3" fill="#D9B07A"/><circle cx="26" cy="20.5" r="3" fill="#D9B07A"/>',
    stone: '<ellipse cx="16" cy="19" rx="11" ry="8" fill="#9A9BA1"/><ellipse cx="13" cy="16" rx="5" ry="3" fill="#B9BAC0"/>',
    coconut: '<circle cx="16" cy="17" r="10" fill="#7A5230"/><circle cx="13" cy="14" r="1.6" fill="#3B2416"/><circle cx="18" cy="14" r="1.6" fill="#3B2416"/><circle cx="15.5" cy="18" r="1.6" fill="#3B2416"/>',
    berries: '<circle cx="11" cy="19" r="5" fill="#E5343F"/><circle cx="20" cy="20" r="5" fill="#D02A35"/><circle cx="16" cy="12" r="5" fill="#F04A55"/><path d="M16 7l3-3" stroke="#3C8A3E" stroke-width="2"/>',
    water: '<rect x="10" y="9" width="12" height="19" rx="4" fill="#5EC3EA"/><rect x="13" y="4" width="6" height="6" rx="1.5" fill="#2E6FA3"/><rect x="12" y="15" width="3" height="8" rx="1.5" fill="#BFEAFA"/>',
    bottle: '<rect x="10" y="9" width="12" height="19" rx="4" fill="#CFEFF9" stroke="#5EC3EA" stroke-width="1.5"/><rect x="13" y="4" width="6" height="6" rx="1.5" fill="#2E6FA3"/>',
    fiber: '<path d="M8 28C10 18 9 10 6 4M14 28c0-9 1-16 4-24M20 28c1-8 4-13 8-18" stroke="#5FA84B" stroke-width="3" fill="none" stroke-linecap="round"/>',
    cloth: '<path d="M5 8h22l-3 18H8z" fill="#E86A5C"/><path d="M5 8l6 6 5-6 5 6 6-6" stroke="#fff" stroke-width="1.5" fill="none"/>',
    flint: '<path d="M6 24l6-16 10-3 5 12-8 9z" fill="#4A4B52"/><path d="M12 8l10-3-4 10z" fill="#6E7078"/>',
    herb: '<path d="M16 28V14" stroke="#3C8A3E" stroke-width="2"/><ellipse cx="11" cy="12" rx="6" ry="3.5" transform="rotate(-35 11 12)" fill="#7FD8B4"/><ellipse cx="21" cy="12" rx="6" ry="3.5" transform="rotate(35 21 12)" fill="#9FE8C9"/><ellipse cx="16" cy="7" rx="3.5" ry="5" fill="#B9F2DA"/>',
    rope: '<circle cx="16" cy="16" r="10" fill="none" stroke="#C9A46A" stroke-width="4"/><circle cx="16" cy="16" r="5" fill="none" stroke="#B08A50" stroke-width="3"/>',
    bandage: '<rect x="4" y="11" width="24" height="10" rx="5" fill="#F4F0E6" stroke="#D9CFBB"/><rect x="13" y="11" width="6" height="10" fill="#E7D9BD"/>',
    salad: '<path d="M4 15h24a12 12 0 0 1-24 0z" fill="#C9A46A"/><circle cx="11" cy="13" r="3" fill="#E5343F"/><circle cx="17" cy="12" r="3.5" fill="#F7F3E8"/><circle cx="22" cy="13" r="2.5" fill="#E5343F"/>',
    kit: '<rect x="4" y="9" width="24" height="17" rx="3" fill="#fff" stroke="#D0D0D5"/><rect x="14" y="12" width="4" height="11" fill="#FF3B30"/><rect x="10.5" y="15.5" width="11" height="4" fill="#FF3B30"/><rect x="12" y="5" width="8" height="4" rx="1.5" fill="#888"/>',
    axe: '<path d="M10 28L22 8" stroke="#8A5A33" stroke-width="3" stroke-linecap="round"/><path d="M18 5l9 4-5 7-6-3z" fill="#8F9096"/>',
    pickaxe: '<path d="M9 28L21 10" stroke="#8A5A33" stroke-width="3" stroke-linecap="round"/><path d="M6 10c6-6 14-6 20 0l-2 2c-4-4-12-4-16 0z" fill="#8F9096"/>',
    torch: '<path d="M14 28l2-14 2 14z" fill="#8A5A33"/><path d="M11 14c0-5 5-6 5-11 3 3 5 6 5 11z" fill="#FF7A1A"/><path d="M14 14c0-3 2-4 2-6 2 2 3 4 3 6z" fill="#FFD23F"/>',
    ropeBridge: '<rect x="3" y="10" width="26" height="3" fill="#C9A46A"/><rect x="3" y="20" width="26" height="3" fill="#C9A46A"/><rect x="6" y="9" width="5" height="15" rx="1" fill="#B07C4B"/><rect x="14" y="9" width="5" height="15" rx="1" fill="#9C6B3F"/><rect x="22" y="9" width="5" height="15" rx="1" fill="#B07C4B"/>',
    notebook: '<rect x="7" y="4" width="19" height="24" rx="2" fill="#8A6A3E"/><rect x="10" y="7" width="14" height="18" fill="#F4EBD6"/><path d="M12 11h10M12 15h10M12 19h7" stroke="#8A6A3E" stroke-width="1.4"/>',
    goldenKey: '<circle cx="10" cy="16" r="6" fill="#F2C230"/><circle cx="10" cy="16" r="2.4" fill="#fff"/><rect x="15" y="14.5" width="13" height="3" fill="#F2C230"/><rect x="24" y="17" width="3" height="5" fill="#F2C230"/>',
    sunStone: '<circle cx="16" cy="16" r="12" fill="#FFE58A"/><circle cx="16" cy="16" r="8" fill="#FFC93C"/><circle cx="13" cy="13" r="2.5" fill="#FFF6D2"/>',
    sail: '<path d="M8 4v24" stroke="#6B4A2B" stroke-width="2.5"/><path d="M10 5c12 6 14 14 0 21z" fill="#F4F4F6" stroke="#D0D0D5"/>',
    raft: '<rect x="3" y="18" width="26" height="9" rx="3" fill="#B07C4B"/><path d="M16 18V4" stroke="#6B4A2B" stroke-width="2"/><path d="M17 5c8 4 8 9 0 12z" fill="#F4F4F6"/>',
    campfire: '<path d="M6 26l20-6M6 20l20 6" stroke="#7B5230" stroke-width="3"/><path d="M10 21c0-6 6-8 6-15 4 4 6 9 6 15z" fill="#FF7A1A"/>'
  };
  function itemIcon(id) { return '<svg class="item-ico" viewBox="0 0 32 32" aria-hidden="true">' + (ITEM_SVG[id] || ITEM_SVG.stone) + '</svg>'; }
  function itemName(id, n) { const it = D.ITEMS[id]; if (!it) return id; return n === 1 || n === undefined ? it.name : it.plural; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  // ======================================================================
  // saving and the shared progress (same Supabase row as the app)
  // ======================================================================
  let progress = null;     // the whole app progress object
  let mode = 'guest';      // 'account' | 'demo' | 'guest'
  let loadNote = '';
  let S = null;            // this game's save (progress.games.lostIsland)

  function newSave(diff) {
    return { v: 1, chapter: 0, step: 0, inv: {}, flags: {}, gates: {}, chests: {}, taken: {}, signs: {}, crafted: {},
      x: 45.5, y: 64.5, hp: 100, en: 100, xp: 0, coins: 0, diff: diff || 'normal', clue: Math.floor(Math.random() * D.PLATE_CLUES.length),
      stats: { right: 0, wrong: 0, learned: 0 }, review: [], grammarReview: [], started: Date.now(), introSeen: false };
  }
  function normalizeProgress(p) {
    p = p || {};
    if (typeof p.coins !== 'number') p.coins = 0;
    if (typeof p.xp !== 'number') p.xp = 0;
    if (!p.wordStats) p.wordStats = {};
    if (!p.games) p.games = {};
    if (!p.known) p.known = {};
    if (!p.learning) p.learning = {};
    return p;
  }
  async function loadProgress() {
    try {
      if (Store.online) {
        await Store.getSession();
        if (Store.user) { progress = normalizeProgress(await Store.load()); mode = 'account'; return; }
      } else {
        progress = normalizeProgress(await Store.load()); mode = 'demo'; return;
      }
    } catch (e) {
      loadNote = 'Your account could not be loaded right now, so this game is saved on this device only.';
    }
    mode = 'guest';
    try { progress = normalizeProgress(JSON.parse(localStorage.getItem(GUEST_KEY))); } catch (e) { progress = normalizeProgress(null); }
  }
  let saveTimer = null;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 1200); }
  function saveNow() {
    clearTimeout(saveTimer);
    if (!progress || !S) return;
    S.x = +P.x.toFixed(2); S.y = +P.y.toFixed(2);
    progress.games[GAME_ID] = S;
    try {
      if (mode === 'guest') localStorage.setItem(GUEST_KEY, JSON.stringify(progress));
      else Store.save(progress);
    } catch (e) { toast('Your progress could not be saved.', 'bad'); }
  }
  Store.setSaveErrorHandler(function () { toast('Could not save your progress. Check your internet connection.', 'bad'); });
  window.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveNow(); });
  window.addEventListener('pagehide', saveNow);
  setInterval(function () { if (S && !paused()) saveSoon(); }, 20000);

  function addXp(n) {
    n = Math.round(n * DIFF[S.diff].mult);
    if (n <= 0) return 0;
    const before = level();
    S.xp += n; progress.xp += n;
    if (level() > before) { toast('Level up! You are now level ' + level() + '. Your health grows.', 'good'); S.hp = maxHp(); burst(P.x, P.y - 0.8, '#FFD23F', 26); }
    saveSoon(); return n;
  }
  function addCoins(n) { n = Math.round(n * DIFF[S.diff].mult); S.coins += n; progress.coins += n; saveSoon(); return n; }
  function level() { return Math.floor(Math.sqrt(S.xp / 40)) + 1; }
  function levelXp(l) { return (l - 1) * (l - 1) * 40; }
  function maxHp() { return 100 + (level() - 1) * 5; }

  const DIFF = {
    easy: { name: 'Easy', opts: 3, distract: 0, mult: 0.8, desc: 'Three answers to choose from, simple sentences, and gentle survival.' },
    normal: { name: 'Normal', opts: 4, distract: 1, mult: 1, desc: 'Four answers, word puzzles with one extra word.' },
    hard: { name: 'Hard', opts: 4, distract: 3, mult: 1.3, desc: 'Definitions instead of German, harder sentence puzzles, more XP and coins.' }
  };

  // ======================================================================
  // the learning engine
  // ======================================================================
  const POOL = [];
  D.ISLAND_WORDS.forEach(function (w) { POOL.push({ id: 'li:' + w[0], en: w[1], de: w[2], def: w[3], ex: w[4], app: false }); });
  (window.WORDS || []).forEach(function (w) { if (D.FIT_WORDS.indexOf(w.w) >= 0) POOL.push({ id: w.id, en: w.w, de: w.de, def: w.def, ex: w.ex, app: true }); });
  const POOL_BY_ID = {}; POOL.forEach(function (w) { POOL_BY_ID[w.id] = w; });

  function wstat(id) { return progress.wordStats[id] || { r: 0, w: 0, t: 0 }; }
  function weight(w) {
    const s = wstat(w.id);
    let g = 1;
    if (s.r + s.w === 0) g += 1.5;                     // new words
    g += Math.max(0, s.w * 2 - s.r);                   // words with mistakes come back
    if (w.app && progress.learning[w.id]) g += 3;      // words from the user's word list they are still learning
    if (w.app && progress.known[w.id]) g *= 0.5;       // known words less often
    if (s.r >= 3 && s.w === 0) g *= 0.3;               // mastered
    if (Date.now() - (s.t || 0) < 60000) g *= 0.15;    // not the same word again right away
    return g;
  }
  let sinceReview = 0;
  function pickWord(exclude) {
    exclude = exclude || [];
    sinceReview++;
    if (S.review.length && sinceReview >= 2) {
      const id = S.review.find(function (r) { return exclude.indexOf(r) < 0 && POOL_BY_ID[r]; });
      if (id) { sinceReview = 0; S.review = S.review.filter(function (r) { return r !== id; }); return POOL_BY_ID[id]; }
    }
    const cands = POOL.filter(function (w) { return exclude.indexOf(w.id) < 0; });
    const total = cands.reduce(function (s, w) { return s + weight(w); }, 0);
    let r = Math.random() * total;
    for (let i = 0; i < cands.length; i++) { r -= weight(cands[i]); if (r <= 0) return cands[i]; }
    return cands[0];
  }
  function distractors(word, field, n) {
    const seen = {}; seen[word[field].toLowerCase()] = 1;
    return shuffle(POOL.filter(function (w) { return w.id !== word.id; })).filter(function (w) {
      const k = w[field].toLowerCase(); if (seen[k]) return false; seen[k] = 1; return true;
    }).slice(0, n).map(function (w) { return w[field]; });
  }
  function gapSentence(w) {
    const re = new RegExp('\\b' + w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    return re.test(w.ex) ? w.ex.replace(re, '_____') : null;
  }
  function recordWord(w, ok) {
    const s = Object.assign({ r: 0, w: 0, t: 0 }, progress.wordStats[w.id]);
    const wasHard = s.w > s.r;
    if (ok) s.r++; else s.w++;
    s.t = Date.now();
    progress.wordStats[w.id] = s;
    if (!ok) {
      if (w.app && !progress.known[w.id]) progress.learning[w.id] = true;
      if (S.review.indexOf(w.id) < 0) S.review.push(w.id);
    }
    return ok && wasHard && s.r >= s.w; // learned a word that was difficult before
  }

  // question builders. Each returns { kind, label, prompt (html), options [{t, ok}], explain, word?, build? }
  function qWord(kindPref, exclude) {
    const w = pickWord(exclude);
    const n = DIFF[S.diff].opts - 1;
    let kind = kindPref;
    if (!kind) {
      const r = Math.random();
      kind = S.diff === 'easy' ? (r < 0.6 ? 'meaning' : 'reverse') : S.diff === 'normal' ? (r < 0.35 ? 'meaning' : r < 0.65 ? 'reverse' : 'gap') : (r < 0.35 ? 'definition' : r < 0.75 ? 'gap' : 'reverse');
    }
    if (kind === 'gap' && !gapSentence(w)) kind = 'reverse';
    const explain = '<b>' + esc(w.en) + '</b> = ' + esc(w.de) + '. ' + esc(w.def) + '.<br>Example: ' + esc(w.ex);
    if (kind === 'meaning') return { kind: kind, label: 'Vocabulary', word: w, prompt: 'What does <em>' + esc(w.en) + '</em> mean?', options: mix(w.de, distractors(w, 'de', n)), explain: explain };
    if (kind === 'reverse') return { kind: kind, label: 'Translation', word: w, prompt: 'How do you say <em>' + esc(w.de) + '</em> in English?', options: mix(w.en, distractors(w, 'en', n)), explain: explain };
    if (kind === 'definition') return { kind: kind, label: 'Vocabulary', word: w, prompt: 'Which word means: <em>' + esc(w.def) + '</em>?', options: mix(w.en, distractors(w, 'en', n)), explain: explain };
    return { kind: 'gap', label: 'Complete the sentence', word: w, prompt: esc(gapSentence(w)).replace('_____', '<em>_____</em>'), options: mix(w.en, distractors(w, 'en', n)), explain: explain };
  }
  function mix(right, wrongs) { return shuffle([{ t: right, ok: true }].concat(wrongs.map(function (x) { return { t: x, ok: false }; }))); }
  function qGrammar(item) {
    if (!item) {
      let idx = -1;
      if (S.grammarReview.length && Math.random() < 0.6) idx = S.grammarReview.shift();
      if (idx < 0) idx = Math.floor(Math.random() * D.GRAMMAR.length);
      item = D.GRAMMAR[idx]; item._idx = idx;
    }
    const n = DIFF[S.diff].opts;
    const opts = [{ t: item[1][0], ok: true }].concat(shuffle(item[1].slice(1)).slice(0, n - 1).map(function (x) { return { t: x, ok: false }; }));
    return { kind: 'grammar', label: 'Grammar', grammarIdx: item._idx, prompt: esc(item[0]).replace('___', '<em>_____</em>'), options: shuffle(opts),
      explain: '<b>' + esc(item[0].replace('___', item[1][0])) + '</b>' + esc(item[2]) };
  }
  function qBuild(hard) {
    let pool = D.SENTENCES;
    if (S.diff === 'easy' && !hard) pool = pool.filter(function (s) { return s[1].split(' ').length <= 6; });
    const s = pool[Math.floor(Math.random() * pool.length)];
    const words = s[1].split(' ');
    const extra = shuffle(D.DISTRACTORS.filter(function (d) { return words.map(function (x) { return x.toLowerCase().replace(/[.,?!]/g, ''); }).indexOf(d) < 0; }))
      .slice(0, hard ? 3 : DIFF[S.diff].distract);
    return { kind: 'build', label: 'Translation', prompt: 'Translate into English: <em>' + esc(s[0]) + '</em>', build: { answer: words, tiles: shuffle(words.concat(extra)) },
      explain: '<b>' + esc(s[1]) + '</b>' + esc(s[0]) };
  }
  function qReading(key, qi) {
    const r = D.READINGS[key], q = r.qs[qi];
    const n = DIFF[S.diff].opts;
    const opts = [{ t: q[1][0], ok: true }].concat(shuffle(q[1].slice(1)).slice(0, n - 1).map(function (x) { return { t: x, ok: false }; }));
    return { kind: 'reading', label: 'Reading · ' + r.title, text: r.text, prompt: esc(q[0]), options: shuffle(opts), explain: '<b>' + esc(q[1][0]) + '</b>Read the text again and look for the answer.' };
  }
  function qInscription(idx) {
    const it = D.INSCRIPTIONS[idx];
    const opts = [{ t: it[1][0], ok: true }].concat(shuffle(it[1].slice(1)).slice(0, DIFF[S.diff].opts - 1).map(function (x) { return { t: x, ok: false }; }));
    return { kind: 'grammar', label: 'Ancient inscription', prompt: esc(it[0]).replace('___', '<em>_____</em>'), options: shuffle(opts), explain: '<b>' + esc(it[0].replace('___', it[1][0])) + '</b>' + esc(it[2]) };
  }

  // ======================================================================
  // player, critters, effects
  // ======================================================================
  const P = { x: 45.5, y: 64.5, dir: 'down', moving: false, walk: 0, hurt: 0, kx: 0, ky: 0 };
  const critters = [];
  function addCritter(kind, x, y, area) { critters.push({ kind: kind, x: x, y: y, hx: x, hy: y, area: area, vx: 0, vy: 0, t: Math.random() * 10, cd: 0 }); }
  [[30, 70], [55, 68], [70, 64.5], [20, 66]].forEach(function (p) { addCritter('crab', p[0], p[1]); });
  [[18, 12], [30, 8], [38, 14], [26, 13]].forEach(function (p) { addCritter('bat', p[0], p[1]); });
  const birds = []; for (let i = 0; i < 5; i++) birds.push({ x: Math.random() * 96, y: Math.random() * 76, a: Math.random() * 6.28, s: 2 + Math.random() * 1.5 });
  const floaters = [], parts = [], darts = [];
  function floatText(x, y, text, col) { floaters.push({ x: x, y: y, text: text, col: col || '#fff', t: 0 }); }
  function burst(x, y, col, n) { for (let i = 0; i < (n || 10); i++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 5, t: 0, life: 0.6 + Math.random() * 0.5, col: col }); }

  // ======================================================================
  // state helpers used by the drawing code
  // ======================================================================
  const objects = WD.objects;
  const cool = {};
  objects.forEach(function (o) { Object.defineProperty(o, 'cool', { get: function () { return (cool[o.id] || 0) > now || !!(S && S.taken[o.id] && (o.kind === 'suitcase')); } }); });
  let now = 0; // seconds
  function inCaveArea(x, y) { return x >= 8 && x <= 48.9 && y >= 4 && y <= 17.05; }
  const SV = {
    get chapter() { return S.chapter; },
    get flags() { return S.flags; },
    gateOpen: function (g) { return !!S.gates[g]; },
    has: function (id) { return (S.inv[id] || 0) > 0; },
    revealed: function (o) { return !!S.flags['rev:' + o.id] || Math.hypot(P.x - o.x, P.y - o.y) < 2.4; },
    chestOpen: function (id) { return !!S.chests[id]; },
    taken: function (o) { return !!S.taken[o.uid || o.id]; },
    stepIs: function (type, flag) { const st = step(); return st && st.type === type && st.flag === flag; },
    signDone: function (i) { return !!S.signs[i]; },
    inCave: function (o) { return inCaveArea(o.x, o.y); },
    plateState: function (sym) { return S.flags['plate:' + sym] || ''; },
    npcHasQuest: function (npc) { const st = step(); return !!st && st.npc === npc && !S.flags.escaped; }
  };

  function step() { const ch = D.CHAPTERS[S.chapter]; return ch ? ch.steps[S.step] : null; }
  function has(id, n) { return (S.inv[id] || 0) >= (n || 1); }
  function give(id, n, quiet) {
    S.inv[id] = (S.inv[id] || 0) + n;
    if (!quiet) floatText(P.x, P.y - 1.4, '+' + n + ' ' + itemName(id, n), '#FFFFFF');
    onChange();
  }
  function take(id, n) { S.inv[id] = Math.max(0, (S.inv[id] || 0) - n); if (!S.inv[id]) delete S.inv[id]; onChange(); }
  function haveAll(items) { return Object.keys(items).every(function (k) { return has(k, items[k]); }); }

  // ======================================================================
  // story progress
  // ======================================================================
  function stepDone() {
    const st = step(); if (!st) return false;
    switch (st.type) {
      case 'collect': return haveAll(st.items);
      case 'craft': return !!S.crafted[st.item];
      case 'find': return !!S.flags[st.flag];
      case 'unlock': return !!S.gates[st.gate];
      case 'signs': return Object.keys(S.signs).length >= st.count;
      case 'reach': return st.area === 'courtyard' && P.x >= 49 && P.y <= 22;
    }
    return false;
  }
  let busy = false; // a dialog/challenge chain is running
  function onChange() { updateHud(); saveSoon(); if (!busy) setTimeout(checkStep, 0); }
  function checkStep() { if (S && !busy && stepDone()) completeStep(); }
  async function completeStep() {
    const ch = D.CHAPTERS[S.chapter];
    const xp = addXp(20), coins = addCoins(5);
    S.step++;
    flashQuest();
    if (S.step >= ch.steps.length) {
      const bx = addXp(60), bc = addCoins(25);
      S.chapter++; S.step = 0;
      saveNow();
      if (S.chapter < D.CHAPTERS.length) {
        toast('Chapter complete! +' + (xp + bx) + ' XP, +' + (coins + bc) + ' coins', 'good');
        await chapterCard();
      }
    } else {
      toast('Mission complete! +' + xp + ' XP, +' + coins + ' coins', 'good');
      saveNow();
    }
    updateHud();
    setTimeout(checkStep, 50);
  }

  // ======================================================================
  // interactions
  // ======================================================================
  function gather(o, item, n, cd, extraMsg) {
    cool[o.id] = now + cd;
    give(item, n);
    burst(o.x, o.y - 0.4, item === 'coconut' ? '#7A5230' : item === 'berries' ? '#E5343F' : '#9FD36A', 8);
    if (extraMsg) toast(extraMsg);
  }
  function gateRectDist(o) {
    if (!o.rect) return Math.hypot(P.x - o.x, P.y - o.y);
    const r = o.rect, cx = clamp(P.x, r[0], r[2]), cy = clamp(P.y, r[1], r[3]);
    return Math.hypot(P.x - cx, P.y - cy);
  }
  function info(o) {
    const st = step();
    switch (o.kind) {
      case 'stick': return o.cool ? null : { label: 'Pick up wood', fn: function () { gather(o, 'wood', 1, 50); } };
      case 'pebble': return o.cool ? null : { label: 'Pick up a stone', fn: function () { gather(o, 'stone', 1, 50); } };
      case 'palm': return o.cool ? null : { label: 'Shake the palm tree', fn: function () { gather(o, 'coconut', 1, 70); } };
      case 'berryBush': return o.cool ? null : { label: 'Pick berries', fn: function () { gather(o, 'berries', 1 + (Math.random() < 0.5 ? 1 : 0), 60); } };
      case 'fiberBush': return o.cool ? null : { label: 'Collect plant fibre', fn: function () { gather(o, 'fiber', 2, 50); } };
      case 'flintRock': return o.cool ? null : { label: 'Take flint', fn: function () { gather(o, 'flint', 1, 80); } };
      case 'tree': return o.cool ? null : { label: has('axe') ? 'Chop the tree' : 'Chop the tree (you need an axe)', fn: function () {
        if (!has('axe')) return toast('You need a stone axe to chop trees. Collect sticks from the ground instead.');
        gather(o, 'wood', 3, 90); shake = 0.25;
      } };
      case 'rock': return (o.cool || o.fixed) ? null : { label: has('pickaxe') ? 'Break the rock' : 'Break the rock (you need a pickaxe)', fn: function () {
        if (!has('pickaxe')) return toast('This rock is too hard. You need a pickaxe.');
        gather(o, 'stone', 3, 90); shake = 0.25;
      } };
      case 'suitcase': return S.taken[o.id] ? null : { label: 'Open the suitcase', fn: function () { S.taken[o.id] = 1; give('cloth', 2); toast('Clothes! You can use the cloth for crafting.'); } };
      case 'spring': return { label: 'Fill your bottle', fn: function () {
        if (!has('bottle')) return toast('You have nothing to carry water in. Maybe somebody has a bottle for you.');
        if ((cool[o.id] || 0) > now) return;
        cool[o.id] = now + 1.5; give('water', 1); burst(o.x, o.y - 0.2, '#8FDBF4', 10);
      } };
      case 'shell': case 'crystal': case 'artifact': case 'herb':
        if (S.taken[o.uid] || (o.minChapter && S.chapter < o.minChapter)) return null;
        return { label: { shell: 'Pick up the golden shell', crystal: 'Take the crystal', artifact: 'Pick up the artifact', herb: 'Pick the moon leaf' }[o.kind], fn: function () { specialFind(o); } };
      case 'kit': return (S.flags.kit || !SV.revealed(o)) ? null : { label: 'Pick up the first-aid kit', fn: function () { pickKey(o, 'kit', 'First-aid kit'); } };
      case 'key': return (S.flags.goldenKey || !S.flags.signsDone || !SV.revealed(o)) ? null : { label: 'Pick up the golden key', fn: function () { pickKey(o, 'goldenKey', 'Golden key'); } };
      case 'hollowTree':
        if (S.flags.notebook || S.chapter < 2 || (S.chapter === 2 && S.step < 2)) return { label: 'Look inside the hollow tree', fn: function () { toast('There is nothing inside the hollow tree. Only some ants.'); } };
        return { label: 'Look inside the hollow tree', fn: findNotebook };
      case 'inscription': return S.signs[o.idx] ? { label: 'Read the inscription', fn: function () { toast('You have already read this inscription.'); } } : { label: 'Read the inscription', fn: function () { readSign(o); } };
      case 'crystalBig': return { label: 'Look at the crystal', fn: function () { toast('This is the tallest crystal in the cave. It shines bright blue next to the lake.'); } };
      case 'chest':
        if (S.chests[o.chestId] || (o.hidden && !SV.revealed(o))) return null;
        return { label: 'Open the chest', fn: function () { openChest(o); } };
      case 'gate': return gateInfo(o);
      case 'signalFire': return S.gates.signalFire ? null : { label: 'Light the signal fire', fn: lightSignal };
      case 'lever': return S.gates.traps ? null : { label: 'Pull the lever', fn: pullLever };
      case 'tablet': return { label: 'Read the stone tablet', fn: function () { dialog([{ name: 'Stone tablet', role: 'Ancient writing', text: D.PLATE_CLUES[S.clue][0] }]); } };
      case 'plate': return S.gates.innerDoor ? null : { label: 'Step on the plate', fn: function () { stepPlate(o); } };
      case 'campSpot': return S.flags.campfire ? { label: 'Rest by the fire', fn: rest } : null;
      case 'npc':
        if (o.npc === 'guardian' && S.chapter < 4) return null;
        return { label: 'Talk to ' + D.NPCS[o.npc].name, fn: function () { talk(o.npc); } };
    }
    return null;
  }
  function gateInfo(o) {
    if (S.gates[o.gate]) return null;
    switch (o.gate) {
      case 'fallenTree': return { label: 'Chop the fallen tree', fn: function () {
        if (!has('axe')) return toast('The tree is far too big to move. You need an axe.');
        openGate('fallenTree', 'You chopped the fallen tree. The path to the jungle is open!'); give('wood', 4);
      } };
      case 'bridge': return { label: 'Repair the bridge', fn: function () {
        if (!has('ropeBridge')) return toast('The bridge is broken. You need a rope bridge to repair it.');
        take('ropeBridge', 1); openGate('bridge', 'The bridge is fixed. You can cross the river now.');
      } };
      case 'boulders': return { label: 'Break the rocks', fn: function () {
        if (!has('pickaxe')) return toast('Big rocks block the cave. You need a pickaxe.');
        openGate('boulders', 'Crash! The cave entrance is open.');
      } };
      case 'crackedWall': return { label: 'Break the cracked wall', fn: function () {
        if (!has('pickaxe')) return toast('The wall has cracks. Something heavy could break it.');
        openGate('crackedWall', 'You found a secret room!');
      } };
      case 'templeDoor': return { label: 'Open the temple door', fn: openTempleDoor };
      case 'innerDoor': return { label: 'Push the golden door', fn: function () { toast('The golden door does not move. Maybe the stone tablet can help you.'); } };
    }
    return null;
  }
  function openGate(g, msg) {
    S.gates[g] = true;
    if (g === 'bridge') applyBridge();
    shake = 0.35;
    const o = objects.find(function (x) { return x.gate === g; });
    if (o) burst(o.x, o.y - 0.5, '#C9A46A', 22);
    if (msg) toast(msg, 'good');
    addXp(10); onChange();
  }
  function applyBridge() { if (!S.gates.bridge) return; for (let y = 23; y <= 25; y++) for (let x = 30; x <= 32; x++) WD.setTile(x, y, K.BRIDGE); }

  function rest() {
    S.hp = maxHp(); S.en = Math.max(S.en, 60);
    toast('You rest by the warm fire. Health restored.', 'good'); updateHud(); saveSoon();
  }
  async function pickKey(o, item, label) {
    busy = true;
    const ok = await runChallenge({ title: 'Special find: ' + label, make: function () { return qWord(); }, reward: { xp: 10, coins: 5 } });
    busy = false;
    if (!ok) return;
    S.flags[o.findFlag] = true; give(item, 1);
    burst(o.x, o.y - 0.3, '#FFE58A', 18);
    checkStep();
  }
  async function specialFind(o) {
    const cfg = {
      shell: { title: 'Golden shell', coins: 8, xp: 10 },
      crystal: { title: 'Glowing crystal', coins: 12, xp: 12 },
      artifact: { title: 'Ancient artifact', coins: 15, xp: 15 },
      herb: { title: 'Moon leaf', coins: 4, xp: 10, item: 'herb' }
    }[o.kind];
    busy = true;
    const ok = await runChallenge({ title: 'Special find: ' + cfg.title, make: function () { return qWord(); }, reward: { xp: cfg.xp, coins: cfg.coins, items: cfg.item ? { herb: 1 } : null } });
    busy = false;
    if (ok) { S.taken[o.uid] = 1; burst(o.x, o.y - 0.4, '#FFE58A', 16); saveSoon(); checkStep(); }
  }
  async function findNotebook() {
    busy = true;
    await dialog([{ name: 'Leo\'s notebook', role: 'Found in the hollow tree', text: 'You found a small notebook. Read it carefully, then answer three questions.' }]);
    let all = true;
    for (let i = 0; i < 3; i++) {
      const ok = await runChallenge({ title: 'Leo\'s notebook', make: function () { return qReading('notebook', i); }, reward: { xp: 8, coins: 3 } });
      if (!ok) { all = false; break; }
    }
    busy = false;
    if (all) { S.flags.notebook = true; give('notebook', 1); checkStep(); }
  }
  async function readSign(o) {
    busy = true;
    const ok = await runChallenge({ title: 'Ancient inscription', make: function (attempt) { return attempt === 0 ? qInscription([0, 1, 2][o.idx]) : qInscription(3 + (attempt % 2)); }, reward: { xp: 12, coins: 6 } });
    busy = false;
    if (!ok) return;
    S.signs[o.idx] = true;
    const n = Object.keys(S.signs).length;
    if (n >= 3 && !S.flags.signsDone) {
      S.flags.signsDone = true;
      busy = true;
      await dialog([{ name: 'Ancient voice', role: 'From the walls', text: 'You have read all three writings. Listen: the golden key rests beside the underground lake, below the tallest crystal.' }]);
      busy = false;
    } else toast('Inscriptions read: ' + n + ' of 3');
    onChange();
  }
  const CHEST_LOOT = {
    beach1: { coins: 15, items: { cloth: 2, rope: 1 } }, cove: { coins: 30, items: { cloth: 2, salad: 1 } }, jungle1: { coins: 20, items: { rope: 1, salad: 1 } },
    waterfall: { coins: 35, items: { cloth: 2, flint: 1 } }, highlands: { coins: 25, items: { flint: 1, rope: 2 } }, secret: { coins: 50, items: { bandage: 2, rope: 2 } },
    temple: { coins: 80, items: { cloth: 3, bandage: 1 } }
  };
  async function openChest(o) {
    const loot = CHEST_LOOT[o.chestId];
    busy = true;
    const ok = await runChallenge({ title: 'Locked chest', subtitle: 'Solve the translation to open the lock.', make: function (a) { return (a + (o.chestId.length % 2)) % 2 ? qWord('reverse') : qBuild(); },
      reward: { xp: 25, coins: loot.coins, items: loot.items } });
    busy = false;
    if (ok) { S.chests[o.chestId] = true; burst(o.x, o.y - 0.6, '#FFE58A', 24); onChange(); }
  }
  async function openTempleDoor() {
    if (!has('goldenKey')) return toast('The door has a big golden lock. You need the golden key.');
    busy = true;
    await dialog([{ name: 'Temple door', role: 'Ancient lock', text: 'The key fits, but the lock has words on it. Translate the sentence to turn the key.' }]);
    const ok = await runChallenge({ title: 'Temple door', make: function () { return qBuild(); }, reward: { xp: 20, coins: 10 } });
    busy = false;
    if (ok) openGate('templeDoor', 'The heavy door opens slowly...');
  }
  async function pullLever() {
    busy = true;
    const ok = await runChallenge({ title: 'Trap lever', subtitle: 'Complete the sentence to switch off the traps.', make: function () { return qGrammar(); }, reward: { xp: 15, coins: 8 } });
    busy = false;
    if (ok) openGate('traps', 'Click. The darts stop flying.');
  }
  function stepPlate(o) {
    if (o.sym === D.PLATE_CLUES[S.clue][1]) {
      S.flags['plate:' + o.sym] = 'right';
      openGate('innerDoor', 'The plate sinks into the floor... The golden door opens!');
    } else {
      S.flags['plate:' + o.sym] = 'wrong';
      hurt(8, 'Wrong plate! A stone falls from the ceiling. Read the tablet again.');
      setTimeout(function () { delete S.flags['plate:' + o.sym]; }, 1500);
    }
  }
  function lightSignal() {
    if (S.chapter < 5) return toast('A big pile of wood for a signal fire. It is not the right time yet.');
    if (!has('wood', 5) || !has('flint', 1)) return toast('You need five pieces of wood and one flint to light the signal fire.');
    take('wood', 5); take('flint', 1);
    S.gates.signalFire = true; addXp(15); toast('The signal fire is burning! Ships can see it from far away.', 'good'); onChange();
  }

  // ======================================================================
  // characters
  // ======================================================================
  async function talk(npc) {
    const st = step();
    const info2 = D.NPCS[npc];
    const line = function (t) { return { name: info2.name, role: info2.role, text: t }; };
    busy = true;
    try {
      if (st && st.npc === npc && !S.flags.escaped) {
        if (st.type === 'talk') { await dialog(st.lines.map(line)); busy = false; return completeStep(); }
        if (st.type === 'deliver') {
          if (haveAll(st.items)) {
            Object.keys(st.items).forEach(function (k) { take(k, st.items[k]); });
            await dialog(st.lines.map(line));
            if (st.give) Object.keys(st.give).forEach(function (k) { give(k, st.give[k]); });
            busy = false; return completeStep();
          }
          const need = Object.keys(st.items).map(function (k) { return NUM_WORDS[st.items[k]] + ' ' + itemName(k, st.items[k]); }).join(' and ');
          await dialog([line('Please bring me ' + need + '.')]);
          return;
        }
        if (st.type === 'guardian') { await guardianBattle(); return; }
        if (st.type === 'final') { await finale(); return; }
      }
      if (st && st.npc === npc) { /* fallthrough to idle */ }
      if (st && st.goal && npc !== 'guardian') {
        const idle = info2.idle[Math.floor(Math.random() * info2.idle.length)];
        await dialog([line(idle), line('What are you doing now? Oh, I see: ' + st.goal.charAt(0).toLowerCase() + st.goal.slice(1))]);
      } else await dialog([line(info2.idle[Math.floor(Math.random() * info2.idle.length)])]);
    } finally { busy = false; setTimeout(checkStep, 0); }
  }
  async function guardianBattle() {
    const g = D.NPCS.guardian;
    await dialog([{ name: g.name, role: g.role, text: 'Who dares to enter my temple? I am the guardian of the Sun Stone.' },
      { name: g.name, role: g.role, text: 'Answer my three questions. Each one is harder than the last. If you fail, my light will burn you.' }]);
    const stages = [
      { title: 'Guardian · Question 1 of 3', make: function () { return qWord(S.diff === 'hard' ? 'definition' : 'meaning'); } },
      { title: 'Guardian · Question 2 of 3', make: function () { return qGrammar(); } },
      { title: 'Guardian · Question 3 of 3', make: function () { return qBuild(true); } }
    ];
    for (let i = 0; i < stages.length; i++) {
      const ok = await runChallenge({ title: stages[i].title, boss: i, make: stages[i].make, reward: { xp: 20 + i * 10, coins: 10 + i * 5 }, onWrong: function () { hurt(10, null, true); } });
      if (!ok) { await dialog([{ name: g.name, role: g.role, text: 'Come back when you are ready.' }]); return; }
    }
    await dialog([{ name: g.name, role: g.role, text: 'You are wise, traveller. The Sun Stone is yours. It will show you the way home.' }]);
    S.flags.sunStone = true; give('sunStone', 1); burst(71.5, 6.5, '#FFD23F', 40);
    busy = false; await completeStep();
  }
  async function finale() {
    const r = D.NPCS.rosa;
    await dialog([{ name: r.name, role: r.role, text: 'Look! A ship! They saw our signal fire!' }, { name: r.name, role: r.role, text: 'They are sending us a message with a light signal. I wrote it down. Read it, so we know what to do.' }]);
    for (let i = 0; i < 3; i++) {
      const ok = await runChallenge({ title: 'Message from the ship', make: function () { return qReading('final', i); }, reward: { xp: 15, coins: 10 } });
      if (!ok) return;
    }
    await dialog([{ name: r.name, role: r.role, text: 'South-east, before sunset. Let\'s go! Kofi, Mira and Leo are already waiting at the raft.' }]);
    busy = false;
    await sailAway();
  }

  // ======================================================================
  // dialogs, toasts, sheets
  // ======================================================================
  const $ = function (id) { return document.getElementById(id); };
  let toastTimer = null;
  function toast(msg, type) {
    const el = $('toast'); el.textContent = msg; el.className = 'toast ' + (type || ''); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast hidden'; }, 3200);
  }
  let dlgOpen = false, dlgResolve = null, dlgQueue = [], typeTimer = null, typeFull = '';
  function dialog(lines) {
    return new Promise(function (resolve) {
      dlgQueue = lines.slice(); dlgResolve = resolve; dlgOpen = true; $('dialog').classList.remove('hidden'); nextLine();
    });
  }
  function nextLine() {
    const el = $('dlgText');
    if (typeTimer) { clearInterval(typeTimer); typeTimer = null; el.textContent = typeFull; return; }
    const l = dlgQueue.shift();
    if (!l) { dlgOpen = false; $('dialog').classList.add('hidden'); const r = dlgResolve; dlgResolve = null; if (r) r(); return; }
    $('dlgName').textContent = l.name; $('dlgRole').textContent = l.role || '';
    typeFull = l.text; let i = 0; el.textContent = '';
    $('dlgNext').textContent = dlgQueue.length ? 'Continue' : 'OK';
    typeTimer = setInterval(function () { i += 2; el.textContent = typeFull.slice(0, i); if (i >= typeFull.length) { clearInterval(typeTimer); typeTimer = null; } }, 16);
  }
  $('dlgNext').addEventListener('click', nextLine);

  let sheetOpen = null, sheetResolve = null;
  function openSheet(name, html, wide, cls) {
    sheetOpen = name;
    $('sheet').className = 'sheet' + (wide ? ' wide' : '');
    $('sheet').innerHTML = html;
    $('screen').className = 'screen' + (cls ? ' ' + cls : '');
  }
  function closeSheet() { sheetOpen = null; $('screen').className = 'screen hidden'; $('sheet').innerHTML = ''; if (sheetResolve) { const r = sheetResolve; sheetResolve = null; r(); } }
  function paused() { return !!sheetOpen || dlgOpen || !S || cutscene; }
  function head(eyebrow, title) {
    return '<div class="sheet-head"><div><div class="eyebrow">' + eyebrow + '</div><h2>' + title + '</h2></div><button class="close" data-act="close" aria-label="Close">' + icon('close', 18) + '</button></div>';
  }

  // ---------- challenge modal ----------
  // spec: { title, subtitle, make(attempt) -> question, reward {xp, coins, items}, boss, onWrong }
  // Resolves true when answered right (after as many tries as needed), false when the player leaves.
  function runChallenge(spec) {
    return new Promise(function (resolve) {
      let attempt = 0;
      sheetResolve = null;
      function ask() {
        let q;
        try { q = spec.make(attempt); } catch (e) { console.error(e); q = qWord('meaning'); }
        const opts = q.options || [];
        lastQ = q;
        let html = '<div class="sheet-head"><div><div class="ch-type">' + icon(q.kind === 'build' ? 'lock' : 'star', 16) + esc(q.label) + '</div><h2>' + esc(spec.title) + '</h2>' +
          (spec.subtitle ? '<p style="margin:4px 0 0">' + esc(spec.subtitle) + '</p>' : '') + '</div>' +
          '<button class="close" data-act="leave" aria-label="Leave">' + icon('close', 18) + '</button></div>';
        if (spec.boss !== undefined) html += '<div class="hp-boss">' + [0, 1, 2].map(function (i) { return '<i class="' + (i >= spec.boss ? 'on' : '') + '"></i>'; }).join('') + '</div>';
        if (q.text) html += '<div class="ch-text">' + esc(q.text) + '</div>';
        html += '<div class="ch-prompt">' + q.prompt + '</div>';
        if (q.build) {
          html += '<div class="build-target" id="bTarget"></div><div class="build-pool" id="bPool">' +
            q.build.tiles.map(function (w, i) { return '<button class="tile" data-tile="' + i + '">' + esc(w) + '</button>'; }).join('') + '</div>' +
            '<div class="row" style="margin-top:12px"><button class="btn" data-act="bclear">Clear</button><button class="btn primary" data-act="bcheck" disabled>Check</button></div>';
        } else {
          html += '<div class="opts' + (opts.some(function (o) { return o.t.length > 26; }) ? ' one' : '') + '">' + opts.map(function (o, i) {
            return '<button class="opt" data-opt="' + i + '"><span class="n">' + (i + 1) + '</span>' + esc(o.t) + '</button>';
          }).join('') + '</div>';
        }
        html += '<div id="fb"></div>';
        openSheet('challenge', html);
        const sheet = $('sheet');
        let answered = false, built = [];
        function finish(ok, chosenEl) {
          if (answered) return; answered = true;
          if (q.word) { const learned = recordWord(q.word, ok); if (learned && ok) { S.stats.learned++; addXp(5); } }
          if (ok) S.stats.right++; else S.stats.wrong++;
          if (!ok && q.kind === 'grammar' && q.grammarIdx !== undefined && S.grammarReview.indexOf(q.grammarIdx) < 0) S.grammarReview.push(q.grammarIdx);
          sheet.querySelectorAll('.opt').forEach(function (b, i) { b.disabled = true; if (opts[i].ok) b.classList.add('right'); });
          if (chosenEl && !ok) chosenEl.classList.add('wrong');
          let fb;
          if (ok) {
            const half = attempt > 0 ? 0.5 : 1, rw = spec.reward || {};
            const parts = [];
            const gx = addXp((rw.xp || 0) * half); if (gx) parts.push('+' + gx + ' XP');
            const gc = rw.coins ? addCoins(rw.coins * half) : 0; if (gc) parts.push('+' + gc + ' coins');
            if (rw.items) Object.keys(rw.items).forEach(function (k) { give(k, rw.items[k], true); parts.push('+' + rw.items[k] + ' ' + itemName(k, rw.items[k])); });
            fb = '<div class="feedback good"><b>Correct!</b>' + (attempt > 0 ? 'Well done, you learned it. ' : '') + '<div class="reward">' + parts.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('') + '</div></div>' +
              '<div class="stack"><button class="btn primary block" data-act="done">Continue</button></div>';
          } else {
            if (spec.onWrong) spec.onWrong();
            fb = '<div class="feedback bad"><b>Not quite. Here is the answer:</b>' + q.explain + '</div>' +
              '<div class="stack"><button class="btn primary block" data-act="retry">Try another one</button></div>';
          }
          $('fb').innerHTML = fb;
          const btn = $('fb').querySelector('.btn'); if (btn) btn.focus({ preventScroll: true });
          $('fb').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          saveSoon(); updateHud();
        }
        sheet.onclick = function (e) {
          const el = e.target.closest('button'); if (!el) return;
          if (el.dataset.opt !== undefined) { const i = +el.dataset.opt; finish(opts[i].ok, el); return; }
          if (el.dataset.tile !== undefined && !answered) {
            if (el.parentElement.id === 'bPool') { built.push(+el.dataset.tile); el.classList.add('used'); }
            else { built = built.filter(function (x) { return x !== +el.dataset.tile; }); sheet.querySelector('#bPool [data-tile="' + el.dataset.tile + '"]').classList.remove('used'); }
            $('bTarget').innerHTML = built.map(function (i) { return '<button class="tile" data-tile="' + i + '">' + esc(q.build.tiles[i]) + '</button>'; }).join('');
            sheet.querySelector('[data-act="bcheck"]').disabled = built.length === 0;
            return;
          }
          const act = el.dataset.act;
          if (act === 'bclear' && !answered) { built = []; $('bTarget').innerHTML = ''; sheet.querySelectorAll('#bPool .tile').forEach(function (t) { t.classList.remove('used'); }); sheet.querySelector('[data-act="bcheck"]').disabled = true; }
          if (act === 'bcheck' && !answered) {
            const said = built.map(function (i) { return q.build.tiles[i]; }).join(' ');
            const ok = norm(said) === norm(q.build.answer.join(' '));
            sheet.querySelectorAll('.build-pool .tile, .build-target .tile').forEach(function (t) { t.disabled = true; });
            $('bTarget').style.boxShadow = 'inset 0 0 0 2px ' + (ok ? '#34C759' : '#FF3B30');
            finish(ok);
          }
          if (act === 'done') { closeSheet(); resolve(true); }
          if (act === 'retry') { attempt++; ask(); }
          if (act === 'leave') { if (!answered || $('fb').querySelector('[data-act="retry"]')) { closeSheet(); resolve(false); } else { closeSheet(); resolve(true); } }
        };
        challengeKeys = function (key) {
          if (!answered && !q.build && /^[1-4]$/.test(key)) { const b = sheet.querySelector('[data-opt="' + (+key - 1) + '"]'); if (b) b.click(); return true; }
          if (key === 'Enter' && q.build && !answered) { const b = sheet.querySelector('[data-act="bcheck"]'); if (b && !b.disabled) b.click(); return true; }
          if ((key === 'Enter' || key === ' ') && answered) { const b = $('fb').querySelector('.btn'); if (b) b.click(); return true; }
          return false;
        };
      }
      ask();
    });
  }
  function norm(s) { return s.toLowerCase().replace(/[.,?!]/g, '').replace(/\s+/g, ' ').trim(); }
  let challengeKeys = null, lastQ = null;

  // ---------- inventory ----------
  function showInventory() {
    const ids = Object.keys(S.inv).filter(function (k) { return S.inv[k] > 0; });
    const order = Object.keys(D.ITEMS);
    ids.sort(function (a, b) { return (D.ITEMS[a].key ? 1 : 0) - (D.ITEMS[b].key ? 1 : 0) || order.indexOf(a) - order.indexOf(b); });
    let html = head('Inventory', 'Your bag');
    html += '<p><b>Health ' + Math.round(S.hp) + ' / ' + maxHp() + '</b> · <b>Energy ' + Math.round(S.en) + ' / 100</b>. Eat and drink to keep your energy up.</p>';
    if (!ids.length) html += '<p class="empty">Your bag is empty. Walk around and collect wood, stones and food.</p>';
    html += '<div class="grid">' + ids.map(function (id) {
      const it = D.ITEMS[id];
      let btn = '';
      if (it.food) btn = '<button class="btn primary" data-use="' + id + '">' + (id === 'water' ? 'Drink' : 'Eat') + '</button>';
      if (it.heal) btn = '<button class="btn primary" data-use="' + id + '">Use</button>';
      return '<div class="item"><div class="item-top">' + itemIcon(id) + '<span class="item-name">' + esc(it.name) + '</span><span class="item-count">' + (it.key ? '' : S.inv[id]) + '</span></div>' +
        '<div class="item-desc">' + esc(it.desc) + '</div>' + btn + '</div>';
    }).join('') + '</div>';
    openSheet('inventory', html, true);
    $('sheet').onclick = function (e) {
      const el = e.target.closest('button'); if (!el) return;
      if (el.dataset.act === 'close') return closeSheet();
      if (el.dataset.use) { useItem(el.dataset.use); showInventory(); }
    };
  }
  function useItem(id) {
    const it = D.ITEMS[id]; if (!has(id)) return;
    if (it.food) { if (S.en >= 100) return toast('You are not hungry or thirsty right now.'); take(id, 1); S.en = Math.min(100, S.en + it.food); if (id === 'water' && !has('bottle')) give('bottle', 1, true); toast('Energy +' + it.food, 'good'); }
    if (it.heal) { if (S.hp >= maxHp()) return toast('Your health is already full.'); take(id, 1); S.hp = Math.min(maxHp(), S.hp + it.heal); toast('Health +' + it.heal, 'good'); }
    updateHud(); saveSoon();
  }

  // ---------- crafting ----------
  function recipesAvailable() { return D.RECIPES.filter(function (r) { return S.chapter >= r.chapter; }); }
  function canCraft(r) {
    if (D.ITEMS[r.id].key && (has(r.id) || (r.id === 'campfire' && S.flags.campfire))) return false;
    if (r.id === 'ropeBridge' && S.gates.bridge) return false;
    return haveAll(r.needs);
  }
  function showCraft() {
    let html = head('Crafting', 'Build tools and items');
    html += recipesAvailable().map(function (r) {
      const it = D.ITEMS[r.id];
      const owned = it.key && (has(r.id) || (r.id === 'campfire' && S.flags.campfire) || (r.id === 'ropeBridge' && S.gates.bridge));
      const chips = Object.keys(r.needs).map(function (k) {
        const ok = has(k, r.needs[k]);
        return '<span class="chip ' + (ok ? 'ok' : 'miss') + '">' + itemIcon(k) + r.needs[k] + ' ' + esc(itemName(k, r.needs[k])) + ' (' + (S.inv[k] || 0) + ')</span>';
      }).join('');
      return '<div class="recipe">' + itemIcon(r.id) + '<div><div class="item-name">' + esc(it.name) + '</div><div class="item-desc">' + esc(r.desc) + '</div><div class="chips">' + chips + '</div></div>' +
        (owned ? '<span class="chip ok">' + icon('check', 14) + 'Done</span>' : '<button class="btn primary" data-craft="' + r.id + '"' + (canCraft(r) ? '' : ' disabled') + '>Craft</button>') + '</div>';
    }).join('');
    openSheet('craft', html, true);
    $('sheet').onclick = function (e) {
      const el = e.target.closest('button'); if (!el) return;
      if (el.dataset.act === 'close') return closeSheet();
      if (el.dataset.craft) { craft(el.dataset.craft); if (sheetOpen === 'craft') showCraft(); }
    };
  }
  function craft(id) {
    const r = D.RECIPES.find(function (x) { return x.id === id; });
    if (!r || !canCraft(r)) return;
    Object.keys(r.needs).forEach(function (k) { take(k, r.needs[k]); });
    S.crafted[id] = true;
    if (id === 'campfire') { S.flags.campfire = true; toast('You built a campfire at the camp next to Rosa.', 'good'); }
    else { give(id, 1, true); toast('You crafted: ' + D.ITEMS[id].name, 'good'); }
    if (id === 'raft') toast('The raft is waiting at the shore, south of the camp.', 'good');
    addXp(8); onChange();
  }

  // ---------- journal with map ----------
  let mapImage = null;
  function buildMap() {
    const cv = document.createElement('canvas'); cv.width = WD.W; cv.height = WD.H;
    const c = cv.getContext('2d'), img = c.createImageData(WD.W, WD.H);
    const col = {}; col[K.DEEP] = [46, 143, 208]; col[K.SHALLOW] = [98, 200, 229]; col[K.SAND] = [243, 215, 160]; col[K.GRASS] = [138, 203, 92]; col[K.JUNGLE] = [95, 168, 75];
    col[K.CLIFF] = [125, 106, 82]; col[K.RIVER] = [75, 181, 223]; col[K.ROCK] = [196, 179, 149]; col[K.MOUNTAIN] = [140, 125, 105]; col[K.CAVE] = [91, 82, 105];
    col[K.CAVEWALL] = [46, 41, 57]; col[K.CAVEWATER] = [44, 108, 147]; col[K.RUINS] = [155, 196, 104]; col[K.TFLOOR] = [218, 201, 160]; col[K.TWALL] = [115, 94, 62]; col[K.BRIDGE] = [176, 124, 75];
    for (let y = 0; y < WD.H; y++) for (let x = 0; x < WD.W; x++) { const k = WD.tile(x, y), p = (y * WD.W + x) * 4, cc = col[k] || [0, 0, 0]; img.data[p] = cc[0]; img.data[p + 1] = cc[1]; img.data[p + 2] = cc[2]; img.data[p + 3] = 255; }
    c.putImageData(img, 0, 0); return cv;
  }
  function drawMap(cv) {
    const c = cv.getContext('2d'), s = cv.width / WD.W;
    c.imageSmoothingEnabled = false;
    if (!mapImage) mapImage = buildMap();
    c.drawImage(mapImage, 0, 0, cv.width, cv.height);
    // the cave stays dark on the map until you have a torch
    if (!has('torch') && !S.flags.signsDone) { c.fillStyle = 'rgba(20,18,30,.85)'; c.fillRect(8 * s, 4 * s, 37 * s, 14 * s); }
    if (!S.gates.templeDoor && !S.flags.sunStone) { c.fillStyle = 'rgba(20,18,30,.5)'; c.fillRect(58 * s, 5 * s, 27 * s, 12 * s); }
    const npcs = { rosa: [43.2, 61.2], kofi: [63, 61.7], mira: [62, 40.5], leo: [31, 19.6] };
    const met = { rosa: true, kofi: S.chapter >= 1, mira: S.chapter >= 2, leo: S.chapter >= 3 };
    c.font = '700 ' + Math.round(s * 2.4) + 'px -apple-system,Segoe UI,sans-serif'; c.textAlign = 'center';
    Object.keys(npcs).forEach(function (k) {
      if (!met[k]) return;
      const p = npcs[k]; c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0] * s, p[1] * s, s * 1.2, 0, 7); c.fill();
      c.fillStyle = '#1C1C1E'; c.fillText(D.NPCS[k].name, p[0] * s, p[1] * s - s * 1.8);
    });
    c.fillStyle = '#FF3B30'; c.strokeStyle = '#fff'; c.lineWidth = s * 0.5; c.beginPath(); c.arc(P.x * s, P.y * s, s * 1.4, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#1C1C1E'; c.font = '800 ' + Math.round(s * 3) + 'px -apple-system,Segoe UI,sans-serif';
    c.fillText('N', cv.width / 2, s * 3.4); c.fillText('S', cv.width / 2, cv.height - s * 1); c.fillText('W', s * 2.4, cv.height / 2); c.fillText('E', cv.width - s * 2.4, cv.height / 2);
  }
  function showJournal() {
    const st = step();
    let html = head('Journal', S.chapter < D.CHAPTERS.length ? 'Chapter ' + (S.chapter + 1) + ': ' + esc(D.CHAPTERS[S.chapter].title) : 'You escaped!');
    html += '<div class="journal-grid"><div>';
    html += '<h3>Current mission</h3><p class="note">' + esc(st ? goalText(st) : 'All chapters are complete. Keep exploring the island, open every chest and find all the special objects.') + '</p>';
    html += '<h3>Chapters</h3><div class="chapters">' + D.CHAPTERS.map(function (c, i) {
      const cls = i < S.chapter ? 'done' : i === S.chapter ? 'now' : 'locked';
      return '<div class="chap ' + cls + '"><span class="dot">' + (i < S.chapter ? icon('check', 14) : i + 1) + '</span>' + esc(c.title) + '</div>';
    }).join('') + '</div>';
    const total = S.stats.right + S.stats.wrong;
    html += '<h3>Learning</h3><div class="statline"><div class="statbox"><b>' + S.stats.right + '</b><span>right answers</span></div><div class="statbox"><b>' + (total ? Math.round(S.stats.right / total * 100) : 0) + '%</b><span>accuracy</span></div><div class="statbox"><b>' + S.stats.learned + '</b><span>difficult words learned</span></div></div>';
    const hard = POOL.filter(function (w) { const s = wstat(w.id); return s.w > s.r; }).slice(0, 8);
    if (hard.length) html += '<h3>Words to practise</h3><p>' + hard.map(function (w) { return '<b>' + esc(w.en) + '</b> (' + esc(w.de) + ')'; }).join(', ') + '. They will come back in your next challenges.</p>';
    html += '</div><div><h3>Island map</h3><div class="map-wrap"><canvas id="mapCv" width="576" height="456"></canvas></div><p>The red dot is you. North is at the top.</p></div></div>';
    openSheet('journal', html, true);
    drawMap($('mapCv'));
    $('sheet').onclick = function (e) { const el = e.target.closest('button'); if (el && el.dataset.act === 'close') closeSheet(); };
  }
  function goalText(st) {
    if (st.type === 'signs') return st.goal + ' (' + Object.keys(S.signs).length + ' of ' + st.count + ')';
    if (st.type === 'collect' || st.type === 'deliver') {
      const prog = Object.keys(st.items).map(function (k) { return Math.min(S.inv[k] || 0, st.items[k]) + '/' + st.items[k] + ' ' + itemName(k, 2); }).join(', ');
      return st.goal + ' (' + prog + ')';
    }
    return st.goal;
  }

  // ---------- pause menu ----------
  function showMenu() {
    const who = mode === 'account' ? 'Signed in as ' + esc(Store.username) + '. XP and coins go to your EEasy account.' :
      mode === 'demo' ? 'Demo mode: progress is saved in this browser.' : 'You are playing as a guest. Sign in on the EEasy start page to save XP to your account.';
    let html = head('Paused', 'Lost Island');
    html += '<p>' + who + '</p>';
    html += '<h3>Difficulty</h3><div class="seg" id="diffSeg">' + Object.keys(DIFF).map(function (k) { return '<button data-diff="' + k + '" class="' + (S.diff === k ? 'on' : '') + '">' + DIFF[k].name + '</button>'; }).join('') + '</div>';
    html += '<p id="diffDesc">' + esc(DIFF[S.diff].desc) + '</p>';
    html += '<h3>Controls</h3><p>Move with <b>WASD</b> or the <b>arrow keys</b>. <b>E</b> or <b>Space</b>: action. <b>I</b>: inventory, <b>C</b>: crafting, <b>J</b>: journal and map, <b>Esc</b>: menu. On a phone, use the stick and the round button.</p>';
    html += '<div class="stack"><button class="btn primary block" data-act="close">Resume</button><button class="btn block" data-act="home">Save and go back to EEasy</button></div>';
    openSheet('menu', html);
    $('sheet').onclick = function (e) {
      const el = e.target.closest('button'); if (!el) return;
      if (el.dataset.diff) { S.diff = el.dataset.diff; saveSoon(); showMenu(); return; }
      if (el.dataset.act === 'close') closeSheet();
      if (el.dataset.act === 'home') goHome();
    };
  }
  function goHome() { saveNow(); setTimeout(function () { location.href = '../../#party'; }, mode === 'account' ? 900 : 50); }

  // ---------- chapter card ----------
  function chapterCard() {
    return new Promise(function (resolve) {
      const ch = D.CHAPTERS[S.chapter];
      openSheet('chapter', '<div class="eyebrow">Chapter ' + (S.chapter + 1) + ' of ' + D.CHAPTERS.length + '</div><div class="big-title">' + esc(ch.title) + '</div><p>' + esc(ch.intro) + '</p>' +
        '<div class="stack"><button class="btn primary block" data-act="close">Start chapter</button></div>', false, 'title');
      sheetResolve = resolve;
      $('sheet').onclick = function (e) { const el = e.target.closest('button'); if (el && el.dataset.act === 'close') closeSheet(); };
    });
  }

  // ---------- title screen ----------
  function titleScreen() {
    const saved = progress.games[GAME_ID];
    let diff = (saved && saved.diff) || 'normal';
    function render() {
      const who = mode === 'account' ? 'Playing as <b>' + esc(Store.username) + '</b>. Your XP and coins are added to your EEasy account.' :
        mode === 'demo' ? 'Demo mode: your progress is saved in this browser.' : 'Playing as a guest: the game is saved on this device only. Sign in on the EEasy start page to collect XP for the leaderboard.';
      let html = '<div class="logo"><svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#2E8FD0"/><ellipse cx="32" cy="44" rx="24" ry="9" fill="#F3D7A0"/><path d="M30 44c-1-10 0-18 4-24" stroke="#9C6B3F" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M34 20c-8-4-14-2-18 3M34 20c6-6 13-6 18-2M34 20c-2-6 0-10 4-13M34 20c8 0 12 4 13 9M34 20c-7 2-10 7-10 12" stroke="#4FB257" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="48" cy="14" r="5" fill="#FFD23F"/></svg>' +
        '<div><div class="eyebrow">EEasy adventure</div><div class="big-title">Lost Island</div></div></div>';
      html += '<p>Your plane crashed on a mysterious island. Survive, explore the jungle, the cave and the ancient temple, help the people you meet, and find a way home. Everybody here speaks English, so listen carefully.</p>';
      if (loadNote) html += '<p class="note error">' + esc(loadNote) + '</p>';
      html += '<p class="note">' + who + '</p>';
      html += '<h3>Difficulty</h3><div class="seg">' + Object.keys(DIFF).map(function (k) { return '<button data-diff="' + k + '" class="' + (diff === k ? 'on' : '') + '">' + DIFF[k].name + '</button>'; }).join('') + '</div><p>' + esc(DIFF[diff].desc) + '</p>';
      html += '<div class="stack">';
      if (saved) html += '<button class="btn primary block" data-act="continue">Continue: Chapter ' + Math.min(saved.chapter + 1, 6) + '</button><button class="btn block" data-act="new">Start a new game</button>';
      else html += '<button class="btn primary block" data-act="new">Start the adventure</button>';
      html += '<button class="btn block" data-act="home">Back to EEasy</button></div>';
      openSheet('title', html, false, 'title');
      $('sheet').onclick = function (e) {
        const el = e.target.closest('button'); if (!el) return;
        if (el.dataset.diff) { diff = el.dataset.diff; render(); return; }
        if (el.dataset.act === 'home') { location.href = '../../#party'; return; }
        if (el.dataset.act === 'continue') { S = Object.assign(newSave(diff), saved); S.diff = diff; startGame(false); }
        if (el.dataset.act === 'new') {
          if (saved && !el.dataset.sure) { el.dataset.sure = '1'; el.textContent = 'Tap again to start over (XP and coins you earned stay yours)'; return; }
          S = newSave(diff); startGame(true);
        }
      };
    }
    render();
  }

  async function startGame(fresh) {
    closeSheet();
    P.x = S.x; P.y = S.y;
    if (S.hp <= 0) S.hp = 50;
    applyBridge();
    Object.keys(S.flags).forEach(function (k) { if (k.indexOf('plate:') === 0 && S.flags[k] === 'wrong') delete S.flags[k]; });
    $('hud').classList.remove('hidden');
    if (isTouch) { $('touch').classList.remove('hidden'); document.body.classList.add('touch'); }
    updateHud();
    saveNow();
    if (fresh || !S.introSeen) {
      S.introSeen = true;
      await chapterCard();
      toast(isTouch ? 'Use the stick to walk. Tap the round button to talk and pick things up.' : 'Walk with WASD or the arrow keys. Press E or Space to talk and pick things up.');
    }
    checkStep();
  }

  // ======================================================================
  // ending
  // ======================================================================
  let cutscene = null;
  function sailAway() {
    return new Promise(function (resolve) {
      S.flags.sailed = true;
      P.x = 48; P.y = 71.4;
      cutscene = { t: 0, done: resolve };
    });
  }
  function endScreen() {
    S.flags.escaped = true; S.flags.sailed = false; S.chapter = D.CHAPTERS.length; S.step = 0;
    const bx = addXp(150), bc = addCoins(100);
    S.finished = S.finished || Date.now();
    saveNow();
    updateHud();
    const total = S.stats.right + S.stats.wrong;
    const html = '<div class="eyebrow">The end</div><div class="big-title">You escaped!</div>' +
      '<p>The ship "Northern Star" picks you up. Rosa, Kofi, Dr. Mira and Leo are safe, and the Sun Stone shines in your pocket. Well done, explorer!</p>' +
      '<div class="statline"><div class="statbox"><b>' + S.xp + '</b><span>XP on the island</span></div><div class="statbox"><b>' + S.coins + '</b><span>coins found</span></div><div class="statbox"><b>' + (total ? Math.round(S.stats.right / total * 100) : 0) + '%</b><span>right answers</span></div></div>' +
      '<p class="note">Escape bonus: +' + bx + ' XP and +' + bc + ' coins.</p>' +
      '<div class="stack"><button class="btn primary block" data-act="close">Keep exploring the island</button><button class="btn block" data-act="home">Back to EEasy</button></div>';
    openSheet('end', html, false, 'title');
    $('sheet').onclick = function (e) {
      const el = e.target.closest('button'); if (!el) return;
      if (el.dataset.act === 'home') goHome();
      if (el.dataset.act === 'close') { closeSheet(); P.x = 45.5; P.y = 64.5; updateHud(); saveNow(); }
    };
  }

  // ======================================================================
  // HUD
  // ======================================================================
  function updateHud() {
    if (!S) return;
    const l = level(), a = levelXp(l), b = levelXp(l + 1);
    $('lvl').textContent = 'Level ' + l;
    $('xpbar').style.width = clamp((S.xp - a) / (b - a) * 100, 2, 100) + '%';
    $('hpbar').style.width = clamp(S.hp / maxHp() * 100, 0, 100) + '%';
    $('enbar').style.width = clamp(S.en, 0, 100) + '%';
    $('hpnum').textContent = Math.ceil(S.hp); $('ennum').textContent = Math.ceil(S.en);
    $('coins').textContent = progress.coins;
    const st = step();
    $('questCh').textContent = S.chapter < D.CHAPTERS.length ? 'Chapter ' + (S.chapter + 1) + ' · ' + D.CHAPTERS[S.chapter].title : 'Free exploring';
    $('questGoal').textContent = st ? goalText(st) : 'Open all chests and find every golden shell, crystal and artifact.';
  }
  function flashQuest() { const q = $('questCard'); q.classList.remove('flash'); void q.offsetWidth; q.classList.add('flash'); }

  // ======================================================================
  // input
  // ======================================================================
  const keys = {};
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  window.addEventListener('keydown', function (e) {
    const k = e.key;
    if (sheetOpen === 'challenge' && challengeKeys && challengeKeys(k)) { e.preventDefault(); return; }
    if (dlgOpen && (k === ' ' || k === 'Enter' || k === 'e' || k === 'E')) { e.preventDefault(); nextLine(); return; }
    if (k === 'Escape') { if (sheetOpen && sheetOpen !== 'title' && sheetOpen !== 'challenge' && sheetOpen !== 'chapter' && sheetOpen !== 'end') closeSheet(); else if (!sheetOpen && S && !dlgOpen) showMenu(); return; }
    if (sheetOpen === 'chapter' && (k === 'Enter' || k === ' ')) { e.preventDefault(); closeSheet(); return; }
    if (paused()) { if (sheetOpen && /^[icj]$/i.test(k) && sheetOpen === { i: 'inventory', c: 'craft', j: 'journal' }[k.toLowerCase()]) closeSheet(); return; }
    keys[k.toLowerCase()] = true;
    if (k === 'e' || k === 'E' || k === ' ' || k === 'Enter') { e.preventDefault(); act(); }
    if (k === 'i' || k === 'I' || k === 'b' || k === 'B') showInventory();
    if (k === 'c' || k === 'C') showCraft();
    if (k === 'j' || k === 'J' || k === 'm' || k === 'M') showJournal();
    if (k.indexOf('Arrow') === 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; });
  document.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { if (busy || dlgOpen || cutscene) return; ({ inventory: showInventory, craft: showCraft, journal: showJournal, menu: showMenu })[b.dataset.open](); });
  });
  $('questCard').addEventListener('click', function () { if (!busy && !dlgOpen && !cutscene) showJournal(); });
  $('screen').addEventListener('click', function (e) { if (e.target.id === 'screen' && ['inventory', 'craft', 'journal', 'menu'].indexOf(sheetOpen) >= 0) closeSheet(); });

  // touch stick
  const stick = { id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
  const zone = $('stickZone'), base = $('stickBase'), knob = $('stickKnob');
  zone.addEventListener('pointerdown', function (e) {
    stick.id = e.pointerId; zone.setPointerCapture(e.pointerId);
    const r = base.getBoundingClientRect(); stick.ox = r.left + r.width / 2; stick.oy = r.top + r.height / 2;
    moveStick(e);
  });
  function moveStick(e) {
    if (e.pointerId !== stick.id) return;
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy), m = 52;
    if (d > m) { dx = dx / d * m; dy = dy / d * m; }
    stick.dx = dx / m; stick.dy = dy / m;
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  zone.addEventListener('pointermove', moveStick);
  function endStick(e) { if (e.pointerId !== stick.id) return; stick.id = null; stick.dx = stick.dy = 0; knob.style.transform = ''; }
  zone.addEventListener('pointerup', endStick); zone.addEventListener('pointercancel', endStick);
  $('actBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); if (!paused()) act(); });

  let current = null; // nearest interaction
  function act() { if (busy || paused()) return; if (current) current.fn(); }

  // ======================================================================
  // simulation
  // ======================================================================
  const PR = 0.28;
  let darkMsgAt = 0;
  function blocked(x, y) {
    if (WD.solidAt(x - PR, y) || WD.solidAt(x + PR, y) || WD.solidAt(x, y - PR * 0.6) || WD.solidAt(x, y + PR * 0.4) ||
      WD.solidAt(x - PR * 0.7, y - PR * 0.4) || WD.solidAt(x + PR * 0.7, y - PR * 0.4)) return true;
    if (!has('torch') && x >= 8 && x <= 44.9 && y < 17.0 && y > 3) {
      if (now - darkMsgAt > 3) { darkMsgAt = now; toast('It is too dark to go in there. You need a torch.'); }
      return true;
    }
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (o.rect) {
        if (o.gate && S.gates[o.gate]) continue;
        if (x + PR > o.rect[0] && x - PR < o.rect[2] && y + PR * 0.4 > o.rect[1] && y - PR * 0.6 < o.rect[3]) return true;
      } else if (o.r) {
        if (o.hidden && !SV.revealed(o)) continue;
        if (o.kind === 'npc' && o.npc === 'guardian' && S.chapter < 4) continue;
        if (Math.abs(o.x - x) > 2 || Math.abs(o.y - y) > 2) continue;
        if (Math.hypot(o.x - x, (o.y - y) * 1.3) < o.r + PR * 0.8) return true;
      }
    }
    return false;
  }
  function hurt(n, msg, inChallenge) {
    if (P.hurt > 0 && !inChallenge) return;
    S.hp -= n; P.hurt = 0.8; shake = 0.2;
    floatText(P.x, P.y - 1.6, '-' + n, '#FF3B30');
    if (msg) toast(msg, 'bad');
    if (S.hp <= 0) {
      if (inChallenge) { S.hp = 1; } else faint();
    }
    updateHud();
  }
  function faint() {
    S.hp = Math.round(maxHp() * 0.6); S.en = 60;
    P.x = 45.5; P.y = 64.5;
    if (S.chapter >= 3 && S.gates.bridge) { P.x = 31.5; P.y = 20.5; }
    if (S.gates.templeDoor) { P.x = 71.5; P.y = 18; }
    toast('You fainted... You wake up at a safe place. Eat, drink and rest to stay healthy.', 'bad');
    saveSoon();
  }
  let shake = 0, enTick = 0, hudTick = 0, dartTimer = 0;
  function update(dt) {
    now += dt;
    if (cutscene) { updateCutscene(dt); return; }
    if (paused()) return;
    // movement
    let mx = 0, my = 0;
    if (keys.a || keys.arrowleft) mx -= 1; if (keys.d || keys.arrowright) mx += 1;
    if (keys.w || keys.arrowup) my -= 1; if (keys.s || keys.arrowdown) my += 1;
    if (stick.id !== null) { mx = stick.dx; my = stick.dy; }
    const len = Math.hypot(mx, my);
    P.moving = len > 0.15;
    if (P.moving) {
      if (len > 1) { mx /= len; my /= len; }
      const tired = S.en <= 0 ? 0.65 : 1;
      const sp = 4.3 * tired * dt;
      const nx = P.x + mx * sp, ny = P.y + my * sp;
      if (!blocked(nx, P.y)) P.x = nx;
      if (!blocked(P.x, ny)) P.y = ny;
      P.walk += dt * 11;
      P.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 'left' : 'right') : (my < 0 ? 'up' : 'down');
    }
    if (P.kx || P.ky) { const nx = P.x + P.kx * dt, ny = P.y + P.ky * dt; if (!blocked(nx, P.y)) P.x = nx; if (!blocked(P.x, ny)) P.y = ny; P.kx *= 0.85; P.ky *= 0.85; if (Math.abs(P.kx) + Math.abs(P.ky) < 0.1) P.kx = P.ky = 0; }
    P.hurt = Math.max(0, P.hurt - dt);
    // energy and health
    enTick += dt;
    if (enTick > 1) {
      enTick = 0;
      const drain = (P.moving ? 0.25 : 0.12) * (S.diff === 'easy' ? 0.6 : S.diff === 'hard' ? 1.2 : 1);
      S.en = Math.max(0, S.en - drain);
      if (S.en <= 0) { hurt(2); if (Math.random() < 0.15) toast('You are exhausted. Eat or drink something from your bag.', 'bad'); }
      else if (S.hp < maxHp() && S.en > 50) S.hp = Math.min(maxHp(), S.hp + 0.5);
      if (S.en > 0 && S.en < 20 && Math.random() < 0.05) toast('You are hungry and thirsty. Open your bag and eat something.');
    }
    // hazards
    critters.forEach(function (c) { updateCritter(c, dt); });
    if (!S.gates.traps && P.x > 58.5 && P.x < 83.5 && P.y > 10.9 && P.y < 16) {
      dartTimer -= dt;
      if (dartTimer <= 0) { dartTimer = 1.4; const left = Math.random() < 0.5; darts.push({ x: left ? 59 : 83.5, y: P.y - 0.4, vx: left ? 11 : -11 }); }
    }
    for (let i = darts.length - 1; i >= 0; i--) {
      const d = darts[i]; d.x += d.vx * dt;
      if (Math.abs(d.x - P.x) < 0.35 && Math.abs(d.y - (P.y - 0.4)) < 0.45) { hurt(6, 'Ouch! A dart. Find the lever to stop the traps.'); darts.splice(i, 1); continue; }
      if (d.x < 58.5 || d.x > 84) darts.splice(i, 1);
    }
    // area-based steps
    const st = step(); if (st && st.type === 'reach' && stepDone() && !busy) completeStep();
    // reveal hidden things
    objects.forEach(function (o) {
      if (o.hidden && !S.flags['rev:' + o.id] && Math.hypot(P.x - o.x, P.y - o.y) < 2.4) {
        if (o.kind === 'kit' && S.flags.kit) return;
        if (o.kind === 'key' && !S.flags.signsDone) return;
        S.flags['rev:' + o.id] = true; floatText(o.x, o.y - 1, 'You found something!', '#FFE58A'); burst(o.x, o.y - 0.4, '#FFE58A', 14); saveSoon();
      }
    });
    // nearest interaction
    let best = null, bd = 1.45;
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i];
      if (Math.abs(o.x - P.x) > 5 || Math.abs(o.y - P.y) > 5) continue;
      const d = o.rect ? gateRectDist(o) + 0.2 : Math.hypot(o.x - P.x, (o.y - P.y) * 1.2);
      if (d < bd) { const inf = info(o); if (inf) { best = inf; bd = d; } }
    }
    current = best;
    hudTick += dt; if (hudTick > 0.5) { hudTick = 0; updateHud(); }
    for (let i = floaters.length - 1; i >= 0; i--) { floaters[i].t += dt; if (floaters[i].t > 1.4) floaters.splice(i, 1); }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; if (p.t > p.life) parts.splice(i, 1); }
    birds.forEach(function (b) { b.x += Math.cos(b.a) * b.s * dt; b.y += Math.sin(b.a) * b.s * dt; b.a += Math.sin(now * 0.3 + b.s) * dt * 0.3; if (b.x < -5 || b.x > 101 || b.y < -5 || b.y > 81) { b.x = P.x - 12 * Math.cos(b.a); b.y = P.y - 10 * Math.sin(b.a); } });
    shake = Math.max(0, shake - dt);
  }
  function updateCritter(c, dt) {
    c.t += dt; c.cd = Math.max(0, c.cd - dt);
    if (c.kind === 'crab') {
      if (Math.random() < dt * 0.6) { const a = Math.random() * 6.28; c.vx = Math.cos(a) * 1.2; c.vy = Math.sin(a) * 0.5; }
      if (Math.random() < dt * 0.4) { c.vx = 0; c.vy = 0; }
      const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
      if (!WD.solidAt(nx, ny) && Math.hypot(nx - c.hx, ny - c.hy) < 5 && WD.tile(Math.floor(nx), Math.floor(ny)) === K.SAND) { c.x = nx; c.y = ny; } else { c.vx = -c.vx; c.vy = -c.vy; }
      if (Math.hypot(c.x - P.x, c.y - P.y) < 0.55 && c.cd <= 0) { c.cd = 1.5; hurt(S.diff === 'easy' ? 3 : 6, 'A crab pinched you!'); knock(c); }
    } else {
      // bats circle around their home and swoop at the player when close
      const d = Math.hypot(P.x - c.x, P.y - c.y);
      let tx = c.hx + Math.cos(c.t * 0.9) * 3, ty = c.hy + Math.sin(c.t * 1.3) * 2;
      if (d < 4 && inCaveArea(P.x, P.y)) { tx = P.x; ty = P.y - 0.8; }
      c.x += (tx - c.x) * dt * 1.4; c.y += (ty - c.y) * dt * 1.4;
      if (d < 0.7 && c.cd <= 0) { c.cd = 2.5; hurt(S.diff === 'easy' ? 2 : 5, 'A bat! Keep moving.'); knock(c); c.t += 3; }
    }
  }
  function knock(c) { const dx = P.x - c.x, dy = P.y - c.y, d = Math.hypot(dx, dy) || 1; P.kx = dx / d * 6; P.ky = dy / d * 6; }

  function updateCutscene(dt) {
    const c = cutscene; c.t += dt;
    if (c.t > 1) { P.y += dt * 1.6; P.x += dt * 0.9; }
    if (c.t > 6 && !c.ended) { c.ended = true; cutscene = null; endScreen(); if (c.done) c.done(); }
  }

  // ======================================================================
  // rendering
  // ======================================================================
  const cv = $('game'), cx = cv.getContext('2d');
  const dark = document.createElement('canvas'), dcx = dark.getContext('2d');
  let vw = 0, vh = 0, dpr = 1, zoom = 1;
  const cam = { x: 45 * T, y: 64 * T };
  function resize() {
    vw = window.innerWidth; vh = window.innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    dark.width = Math.round(vw / 2); dark.height = Math.round(vh / 2);
    zoom = clamp(Math.min(vw, vh) / ((vw > 900 ? 14 : 11.5) * T), 0.9, 2.4);
  }
  window.addEventListener('resize', resize); resize();

  function render() {
    const t = now;
    const tx = (cutscene ? P.x : P.x) * T, ty = P.y * T - 16;
    cam.x += (tx - cam.x) * 0.12; cam.y += (ty - cam.y) * 0.12;
    const hw = vw / 2 / zoom, hh = vh / 2 / zoom;
    cam.x = clamp(cam.x, hw - 2 * T, WD.W * T - hw + 2 * T); cam.y = clamp(cam.y, hh - 2 * T, WD.H * T - hh + 2 * T);
    let sx = 0, sy = 0; if (shake > 0) { sx = (Math.random() - 0.5) * 6; sy = (Math.random() - 0.5) * 6; }
    const vx0 = cam.x - hw, vy0 = cam.y - hh, vx1 = cam.x + hw, vy1 = cam.y + hh;
    cx.setTransform(dpr * zoom, 0, 0, dpr * zoom, Math.round((-vx0 + sx) * dpr * zoom), Math.round((-vy0 + sy) * dpr * zoom));
    cx.imageSmoothingEnabled = true;
    WD.drawGround(cx, vx0, vy0, vx1, vy1);
    WD.drawWater(cx, t, vx0, vy0, vx1, vy1);
    // collect drawables
    const list = [];
    const m = 4 * T;
    for (let i = 0; i < objects.length; i++) {
      const o = objects[i], ox = o.x * T, oy = o.y * T;
      if (ox < vx0 - m * 1.5 || ox > vx1 + m * 1.5 || oy < vy0 - m || oy > vy1 + m * 2) continue;
      const flat = o.kind === 'flower' || o.kind === 'plate' || o.kind === 'spring' || o.kind === 'stick' || o.kind === 'pebble' || o.kind === 'mushroom' || o.kind === 'campSpot' || (o.kind === 'gate' && S.gates[o.gate]);
      list.push({ y: o.y - (flat ? 2 : 0) + (o.rect && !flat ? (o.rect[3] - o.y) : 0), o: o });
    }
    critters.forEach(function (c) { if (c.x * T > vx0 - m && c.x * T < vx1 + m && c.y * T > vy0 - m && c.y * T < vy1 + m) list.push({ y: c.y, c: c }); });
    if (!cutscene) list.push({ y: P.y, player: true });
    list.sort(function (a, b) { return a.y - b.y; });
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.player) drawPlayer(t);
      else if (it.c) drawCritter(it.c, t);
      else WD.drawObject(cx, it.o, t, SV);
    }
    if (cutscene) drawRaftScene(t);
    // darts
    cx.strokeStyle = '#3B2A14'; cx.lineWidth = 2.5;
    darts.forEach(function (d) { cx.beginPath(); cx.moveTo(d.x * T - 9, d.y * T); cx.lineTo(d.x * T + 9, d.y * T); cx.stroke(); });
    // particles
    parts.forEach(function (p) { cx.globalAlpha = 1 - p.t / p.life; cx.fillStyle = p.col; cx.fillRect(p.x * T - 2.5, p.y * T - 2.5, 5, 5); });
    cx.globalAlpha = 1;
    // birds high above (with shadows)
    if (!inCaveArea(P.x, P.y)) birds.forEach(function (b) {
      const x = b.x * T, y = b.y * T, f = Math.sin(now * 10 + b.s * 5) * 5;
      cx.fillStyle = 'rgba(0,0,0,.12)'; cx.beginPath(); cx.ellipse(x + 40, y + 60, 7, 3, 0, 0, 7); cx.fill();
      cx.strokeStyle = '#FFFFFF'; cx.lineWidth = 2.5; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(x - 9, y - f); cx.quadraticCurveTo(x - 4, y - 3, x, y); cx.quadraticCurveTo(x + 4, y - 3, x + 9, y - f); cx.stroke();
    });
    // floating texts
    cx.textAlign = 'center'; cx.font = '700 15px -apple-system,Segoe UI,sans-serif';
    floaters.forEach(function (f) {
      const a = 1 - f.t / 1.4, y = f.y * T - f.t * 26;
      cx.globalAlpha = a; cx.lineWidth = 4; cx.strokeStyle = 'rgba(0,0,0,.55)'; cx.strokeText(f.text, f.x * T, y); cx.fillStyle = f.col; cx.fillText(f.text, f.x * T, y);
    });
    cx.globalAlpha = 1;
    // darkness in the cave
    if (vx0 < 49 * T && vy0 < 17.6 * T) drawDark(vx0, vy0, hw * 2, hh * 2, t);
    // prompt
    updatePrompt();
  }
  function drawPlayer(t) {
    if (P.hurt > 0 && Math.floor(P.hurt * 12) % 2) return;
    WD.drawPerson(cx, P.x * T, P.y * T, t, Object.assign({ dir: P.dir, moving: P.moving, walk: P.walk }, WD.LOOKS.player));
    if (has('torch') && inCaveArea(P.x, P.y)) {
      const hx = P.x * T + (P.dir === 'left' ? -12 : 12), hy = P.y * T - 26;
      cx.strokeStyle = '#8A5A33'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(hx, hy + 10); cx.lineTo(hx, hy - 4); cx.stroke();
      WD.drawFlame(cx, hx, hy - 3, t, 0.45);
    }
  }
  function drawCritter(c, t) {
    const x = c.x * T, y = c.y * T;
    if (c.kind === 'crab') {
      WD.shadow(cx, x, y, 10, 3);
      const leg = Math.sin(t * 14) * (c.vx || c.vy ? 2 : 0);
      cx.strokeStyle = '#C63A2B'; cx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { cx.beginPath(); cx.moveTo(x - 6, y - 4 + i * 2); cx.lineTo(x - 12, y - 1 + i * 3 + leg); cx.moveTo(x + 6, y - 4 + i * 2); cx.lineTo(x + 12, y - 1 + i * 3 - leg); cx.stroke(); }
      WD.ell(cx, x, y - 6, 9, 6, '#E5533F'); WD.ell(cx, x - 11, y - 12, 4, 3.5, '#E5533F'); WD.ell(cx, x + 11, y - 12, 4, 3.5, '#E5533F');
      WD.ell(cx, x - 3, y - 13, 1.6, 1.6, '#1C1C1E'); WD.ell(cx, x + 3, y - 13, 1.6, 1.6, '#1C1C1E');
    } else {
      const f = Math.sin(t * 18) * 7, yy = y - 30;
      cx.fillStyle = '#2A2233';
      cx.beginPath(); cx.moveTo(x, yy); cx.quadraticCurveTo(x - 10, yy - 8 - f, x - 18, yy - f); cx.quadraticCurveTo(x - 10, yy + 2, x, yy + 3); cx.quadraticCurveTo(x + 10, yy + 2, x + 18, yy - f); cx.quadraticCurveTo(x + 10, yy - 8 - f, x, yy); cx.fill();
      WD.ell(cx, x, yy + 1, 5, 5, '#3A3046'); WD.ell(cx, x - 2, yy, 1.2, 1.2, '#FF6A6A'); WD.ell(cx, x + 2, yy, 1.2, 1.2, '#FF6A6A');
    }
  }
  function drawRaftScene(t) {
    const x = P.x * T, y = P.y * T;
    const bob = Math.sin(t * 2) * 2;
    WD.ell(cx, x, y + 6, 54, 12, 'rgba(255,255,255,.35)');
    for (let i = 0; i < 6; i++) WD.rr(cx, x - 40 + i * 13.5, y - 20 + bob, 12, 26, 5, i % 2 ? '#9C6B3F' : '#B07C4B');
    cx.strokeStyle = '#6B4A2B'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(x - 4, y - 8 + bob); cx.lineTo(x - 4, y - 74 + bob); cx.stroke();
    cx.fillStyle = '#F4F4F6'; cx.beginPath(); cx.moveTo(x - 2, y - 72 + bob); cx.quadraticCurveTo(x + 34, y - 48 + bob, x - 2, y - 18 + bob); cx.closePath(); cx.fill();
    WD.drawPerson(cx, x - 22, y + bob, t, Object.assign({ dir: 'down', moving: false, scale: 0.8 }, WD.LOOKS.rosa));
    WD.drawPerson(cx, x + 20, y + bob, t, Object.assign({ dir: 'down', moving: false, scale: 0.8 }, WD.LOOKS.player));
    // the ship on the horizon
    const shipX = (48 + 9) * T, shipY = (73 + 6) * T;
    WD.rr(cx, shipX - 60, shipY - 24, 120, 24, 8, '#2C3E66'); WD.rr(cx, shipX - 30, shipY - 48, 60, 24, 4, '#F4F4F6'); cx.fillStyle = '#FF3B30'; cx.fillRect(shipX + 10, shipY - 64, 10, 18);
  }
  function drawDark(x0, y0, w, h, t) {
    const s = 0.5 * zoom;
    dcx.setTransform(1, 0, 0, 1, 0, 0);
    dcx.globalCompositeOperation = 'source-over';
    dcx.clearRect(0, 0, dark.width, dark.height);
    dcx.fillStyle = 'rgba(8,6,18,.93)';
    // only the cave (and its tunnel) is dark
    dcx.fillRect((8 * T - x0) * s, (3.4 * T - y0) * s, 37 * T * s, 14.1 * T * s);
    dcx.fillRect((44 * T - x0) * s, (8.4 * T - y0) * s, 5 * T * s, 2.8 * T * s);
    dcx.globalCompositeOperation = 'destination-out';
    function hole(wx, wy, r, a) {
      const px = (wx - x0) * s, py = (wy - y0) * s, rr = r * s;
      const g = dcx.createRadialGradient(px, py, rr * 0.2, px, py, rr);
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      dcx.fillStyle = g; dcx.beginPath(); dcx.arc(px, py, rr, 0, 7); dcx.fill();
    }
    const flick = Math.sin(t * 9) * 4 + Math.sin(t * 23) * 2;
    hole(P.x * T, P.y * T - 20, (has('torch') ? 170 : 60) + flick, 1);
    objects.forEach(function (o) {
      if (!inCaveArea(o.x, o.y)) return;
      if (o.kind === 'crystalBig') hole(o.x * T, o.y * T - 30, 120, 0.85);
      else if (o.kind === 'crystal' && !S.taken[o.uid]) hole(o.x * T, o.y * T - 12, 60, 0.7);
      else if (o.kind === 'mushroom') hole(o.x * T, o.y * T - 6, 26, 0.5);
      else if (o.kind === 'inscription' && !S.signs[o.idx]) hole(o.x * T, o.y * T - 17, 56, 0.7);
    });
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(dark, 0, 0, cv.width, cv.height); cx.restore();
  }
  let lastPrompt = '';
  function updatePrompt() {
    const label = current && !busy && !paused() ? current.label : '';
    if (label === lastPrompt) return;
    lastPrompt = label;
    const el = $('prompt');
    if (!label) { el.classList.add('hidden'); $('actBtn').classList.add('idle'); $('actLabel').textContent = ''; return; }
    el.innerHTML = isTouch ? esc(label) : '<span class="key">E</span>' + esc(label);
    el.classList.toggle('hidden', isTouch);
    $('actBtn').classList.remove('idle'); $('actLabel').textContent = label.replace(/ \(.*\)$/, '');
  }

  // ======================================================================
  // main loop
  // ======================================================================
  let last = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    try {
      if (S) update(dt); else now += dt;
      render();
    } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  }
  // Before a game starts, the island is drawn behind the title screen with an empty preview save.
  const PREVIEW = newSave('normal');
  const drawFrame = render;
  render = function () { const real = S; if (!S) S = PREVIEW; try { drawFrame(); } finally { S = real; } };
  async function boot() {
    requestAnimationFrame(frame);
    await loadProgress();
    titleScreen();
  }
  window.__LI = { get S() { return S; }, P: P, objects: objects, craft: craft, give: give, step: step, openGate: openGate, POOL: POOL, completeStep: completeStep, get lastQ() { return lastQ; } };
  boot();
})();
