// Mystery Files: a detective game for EEasy.
// Uses the app's own accounts and progress (js/store.js) and word list (js/vocab.js).
// Saved in the shared progress row:
//   progress.xp, progress.coins          shared economy with the other EEasy games
//   progress.wordStats[wordId] = {r, w, t}  right / wrong answers and last time seen (all games)
//   progress.learning[wordId] = true     a word answered wrong goes back to the flashcards ("Still learning")
//   progress.games.mysteryFiles          this game's own save: difficulty and every case's state

(function () {
  'use strict';

  const CASES = window.MF_CASES || [];
  const WORDS = window.WORDS || [];
  const Store = window.Store;
  const GAME_ID = 'mysteryFiles';

  const DIFFS = {
    easy:   { label: 'Easy',   mult: 1,   hints: 99, opts: 3, typing: false, german: true,  about: '3 answer options, German help, unlimited hints.' },
    normal: { label: 'Normal', mult: 1.5, hints: 3,  opts: 4, typing: false, german: true,  about: '4 answer options, 3 hints per case. 1.5 × XP.' },
    hard:   { label: 'Hard',   mult: 2,   hints: 1,  opts: 4, typing: true,  german: false, about: 'Type missing words yourself, German only on request, 1 hint. 2 × XP.' }
  };
  const RANKS = ['Trainee', 'Junior Detective', 'Detective', 'Senior Detective', 'Inspector', 'Chief Inspector'];
  const TABS = [
    { id: 'brief', label: 'Case', icon: 'folder' },
    { id: 'places', label: 'Places', icon: 'pin' },
    { id: 'people', label: 'People', icon: 'users' },
    { id: 'board', label: 'Board', icon: 'board' },
    { id: 'solve', label: 'Solve', icon: 'target' }
  ];

  // ---------- icons (line SVG, no emojis) ----------
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
    board: '<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M7 9h4M7 13h6M14.5 8.5l3 5"/><circle cx="14.5" cy="8.5" r="1"/><circle cx="17.5" cy="13.5" r="1"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    safe: '<rect x="3.5" y="4" width="17" height="15" rx="2"/><circle cx="12" cy="11.5" r="3.5"/><path d="M12 8v1.2M15.5 11.5h-1.2M6 19v1.5M18 19v1.5"/>',
    window: '<rect x="4.5" y="3.5" width="15" height="17" rx="1.5"/><path d="M12 3.5v17M4.5 12h15"/>',
    cup: '<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2M11 3.5v2"/>',
    computer: '<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M9 20.5h6M12 16.5v4"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    drawer: '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 12h18M10 8.5h4M10 15.5h4"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    box: '<path d="M3.5 7.5L12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5L12 11.5l8.5-4M12 11.5v9"/>',
    mask: '<path d="M5 4.5h14v7a7 7 0 0 1-14 0z"/><path d="M8 10h2.5M13.5 10H16M10 15.5c1.3.8 2.7.8 4 0"/>',
    camera: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>',
    key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2.5"/>',
    frame: '<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><rect x="7" y="8" width="10" height="8"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    fire: '<path d="M12 3c.6 3 3.5 4.6 4.8 7.2A6 6 0 1 1 6 12.5c0-2 1-3.5 2.3-4.6.2 1.4.8 2.4 1.8 3-.4-3.3.6-6 1.9-7.9z"/>',
    door: '<path d="M6 21V4.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1V21M3.5 21h17"/><circle cx="15" cy="12.5" r=".9"/>',
    paper: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 11h7M9 14.5h7M9 18h4"/>',
    news: '<rect x="3" y="4.5" width="18" height="15" rx="1.5"/><path d="M7 8.5h10M7 12h4.5M7 15.5h4.5"/><rect x="13.5" y="11.5" width="3.5" height="4.5"/>',
    bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.2c-.5-.9-1.4-1.4-2.5-1.4-1.6 0-2.7.9-2.7 2.1 0 2.8 5.6 1.5 5.6 4.3 0 1.2-1.2 2.1-2.9 2.1-1.2 0-2.2-.6-2.7-1.5M12 6v1.8M12 16.3V18"/>',
    bulb: '<path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
    thread: '<path d="M4 18c4-1 5-11 8-11s3 9 8 8"/><circle cx="4" cy="18" r="1.8"/><circle cx="20" cy="15" r="1.8"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chat: '<path d="M4 5.5h16v10H9l-5 4z"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.5"/>'
  };
  function icon(name, size, cls) {
    const n = size || 20;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.search) + '</svg>';
  }
  function stars(n, size) {
    let s = '<span class="stars" aria-label="' + n + ' of 3 stars">';
    for (let i = 0; i < 3; i++) s += icon('star', size || 16, i < n ? 'star-on' : 'star-off');
    return s + '</span>';
  }

  // Simple line drawings for the places.
  const ART = {
    room: '<rect x="20" y="20" width="70" height="60" rx="3"/><path d="M55 20v60M20 50h70"/><path d="M120 100V70h110v30M120 82h110M135 70v-14h40v14"/><rect x="255" y="25" width="45" height="75" rx="3"/><path d="M277 25v75"/><rect x="262" y="55" width="10" height="9" rx="2" class="acc"/>',
    desk: '<path d="M30 100V62h170v38M30 74h170"/><rect x="70" y="22" width="60" height="38" rx="3"/><path d="M100 60v2"/><rect x="215" y="30" width="80" height="70" rx="3"/><path d="M215 55h80M215 78h80M245 42h20M245 66h20M245 89h20"/><circle cx="160" cy="50" r="6" class="acc"/>',
    hall: '<path d="M20 100h280M40 100V30M80 100V30M240 100V30M280 100V30M30 30h60M230 30h60"/><rect x="125" y="45" width="70" height="55" rx="3"/><path d="M140 100V75h40v25"/><circle cx="160" cy="62" r="7" class="acc"/>',
    library: '<rect x="20" y="18" width="110" height="82" rx="2"/><path d="M20 45h110M20 72h110M32 18v27M44 22v23M58 18v27M70 48v24M86 48v24M100 75v25M114 75v25"/><path d="M160 100V68h80v32M150 68h100"/><path d="M265 100V40a15 15 0 0 1 30 0v60"/><rect x="190" y="52" width="20" height="14" rx="2" class="acc"/>',
    lab: '<path d="M20 100h280M40 100V70h120v30"/><path d="M60 70V40h10v30M58 40h14M100 70V35h12v35M97 35h18"/><path d="M190 30h14M193 30v22l-16 30a5 5 0 0 0 4 8h32a5 5 0 0 0 4-8l-16-30V30"/><path d="M181 74h32" class="acc"/><rect x="245" y="25" width="50" height="40" rx="3"/><path d="M252 55l10-12 8 8 10-14 10 18"/>',
    gallery: '<path d="M20 100h280"/><rect x="25" y="25" width="60" height="45" rx="1"/><path d="M33 62l14-16 10 10 8-6 12 12"/><rect x="130" y="20" width="60" height="55" rx="1" class="acc"/><rect x="138" y="28" width="44" height="39" rx="1" stroke-dasharray="4 4"/><rect x="235" y="28" width="60" height="40" rx="1"/><circle cx="252" cy="42" r="5"/><path d="M243 62l16-12 12 8 16-10"/>',
    outdoor: '<path d="M10 100h300"/><path d="M40 100V60l35-25 35 25v40M60 100V78h30v22"/><path d="M150 100V50h60v50M165 60h10v10h-10zM185 60h10v10h-10zM170 100V84h20v16"/><path d="M180 50V30" class="acc"/><path d="M180 30h18l-4 6 4 6h-18" class="acc"/><circle cx="260" cy="65" r="22"/><path d="M260 87v13"/>'
  };
  function art(kind) {
    return '<svg class="place-art" viewBox="0 0 320 110" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ART[kind] || ART.hall) + '</svg>';
  }

  // ---------- helpers ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function gapRegex(w) { return new RegExp('\\b' + reEsc(w.w) + '\\b', 'i'); }
  function initials(name) {
    const parts = name.replace(/^(Dr|Prof|Mrs|Mr|Ms)\.?\s+/i, '').split(/\s+/);
    return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }
  function avatar(p, size) {
    return '<span class="avatar" style="--av:' + p.color + ';width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.38) + 'px">' + esc(initials(p.name)) + '</span>';
  }

  // Glossary: words from the EEasy word list are highlighted in every text. Tap one to see what it means.
  const WORD_BY_TERM = {};
  WORDS.forEach(function (w) { WORD_BY_TERM[w.w.toLowerCase()] = w; });
  const GLOSS_RE = (function () {
    const terms = Object.keys(WORD_BY_TERM).filter(function (t) { return /^[a-z][a-z -]*$/.test(t); })
      .sort(function (a, b) { return b.length - a.length; }).map(reEsc);
    return terms.length ? new RegExp('\\b(' + terms.join('|') + ')(s|es|d|ed|led|ing)?\\b', 'gi') : null;
  })();
  function rich(text) {
    const safe = esc(text);
    if (!GLOSS_RE) return safe;
    return safe.replace(GLOSS_RE, function (m, term) {
      const w = WORD_BY_TERM[term.toLowerCase()];
      return w ? '<button type="button" class="gloss" data-action="gloss" data-id="' + w.id + '">' + m + '</button>' : m;
    });
  }

  // ---------- progress ----------
  let P = null;          // the whole progress object (shared with the app)
  let G = null;          // P.games.mysteryFiles
  let guest = false;     // playing without an account: nothing is saved

  function emptyProgress() { return { known: {}, learning: {}, quizzes: [], xp: 0, streak: { last: null, count: 0 } }; }

  function prepare(p) {
    P = p;
    P.known = P.known || {};
    P.learning = P.learning || {};
    P.xp = Number(P.xp) || 0;
    P.coins = Number(P.coins) || 0;
    P.wordStats = P.wordStats || {};
    P.streak = P.streak || { last: null, count: 0 };
    P.games = P.games || {};
    G = P.games[GAME_ID] = Object.assign({ diff: 'normal', cases: {} }, P.games[GAME_ID]);
    if (!DIFFS[G.diff]) G.diff = 'normal';
  }

  function touchStreak() {
    const s = P.streak, today = dayKey();
    if (s.last === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    s.count = s.last === dayKey(y) ? (s.count || 0) + 1 : 1;
    s.last = today;
  }

  function save() {
    if (guest) return;
    touchStreak();
    try { Store.save(P); } catch (e) { toast('Could not save your progress.', 'bad'); }
  }

  function freshRun(diff) {
    return { diff: diff, ev: [], st: [], asked: [], ins: [], con: [], mis: 0, hints: 0, wrongSus: [], words: {}, solved: false };
  }
  function caseState(c) {
    let cs = G.cases[c.id];
    if (!cs) cs = G.cases[c.id] = Object.assign(freshRun(G.diff), { best: 0, solvedCount: 0 });
    return cs;
  }
  function isUnlocked(i) { return i === 0 || !!(G.cases[CASES[i - 1].id] && G.cases[CASES[i - 1].id].solvedCount); }
  function solvedCount() { return CASES.filter(function (c) { return G.cases[c.id] && G.cases[c.id].solvedCount; }).length; }

  function addXP(n) { n = Math.round(n); P.xp += n; ui.gain = (ui.gain || 0) + n; return n; }

  // ---------- words: pick the ones the player has not mastered yet ----------
  function wordScore(w) {
    const s = P.wordStats[w.id] || { r: 0, w: 0 };
    let score = (s.r || 0) - 2 * (s.w || 0);
    if (P.known[w.id]) score += 3;
    if (P.learning[w.id]) score -= 2;
    return score;
  }
  function mastered(w) { return wordScore(w) >= 3; }

  function pickWord(c, cs) {
    const used = ui.usedWords || (ui.usedWords = {});
    const caseWords = c.words.map(function (t) { return WORD_BY_TERM[t.toLowerCase()]; }).filter(Boolean);
    // Words the player got wrong before (in any game) come back, even from other topics.
    const troubled = WORDS.filter(function (w) {
      const s = P.wordStats[w.id];
      return s && s.w > s.r && gapRegex(w).test(w.ex);
    });
    let pool = caseWords.concat(troubled.filter(function (w) { return caseWords.indexOf(w) < 0; }))
      .filter(function (w) { return !used[w.id]; });
    if (!pool.length) { ui.usedWords = {}; pool = caseWords.length ? caseWords : WORDS; }
    pool = pool.map(function (w) {
      const bonus = troubled.indexOf(w) >= 0 ? -1 : 0;
      return { w: w, s: wordScore(w) + bonus + Math.random() * 2 };
    }).sort(function (a, b) { return a.s - b.s; });
    const w = pool[0].w;
    used[w.id] = true;
    return w;
  }

  function distractors(w, n) {
    const same = shuffle(WORDS.filter(function (x) { return x.id !== w.id && x.pos === w.pos && x.w.toLowerCase() !== w.w.toLowerCase(); }));
    const rest = shuffle(WORDS.filter(function (x) { return x.id !== w.id && x.pos !== w.pos; }));
    return same.concat(rest).slice(0, n);
  }

  function makeChallenge(lock, c, cs) {
    const d = DIFFS[cs.diff];
    if (lock.type === 'vocab') {
      const w = pickWord(c, cs);
      const canGap = gapRegex(w).test(w.ex);
      const kind = canGap && Math.random() < 0.65 ? 'gap' : 'def';
      const ch = { kind: 'vocab', mode: kind, word: w, frame: lock.frame };
      if (kind === 'gap') ch.prompt = w.ex.replace(gapRegex(w), '_____');
      else ch.prompt = 'Which word means “' + w.def + '”?';
      if (d.typing && kind === 'gap') {
        ch.typing = true;
      } else {
        ch.options = shuffle([w.w].concat(distractors(w, d.opts - 1).map(function (x) { return x.w; })));
        ch.answer = ch.options.indexOf(w.w);
      }
      return ch;
    }
    // story challenges written for the case
    let opts = lock.options.map(function (o, i) { return { t: o, ok: i === lock.answer }; });
    if (d.opts < opts.length) {
      const wrong = shuffle(opts.filter(function (o) { return !o.ok; })).slice(0, d.opts - 1);
      opts = opts.filter(function (o) { return o.ok; }).concat(wrong);
    }
    opts = shuffle(opts);
    return { kind: lock.type, prompt: lock.prompt, options: opts.map(function (o) { return o.t; }), answer: opts.findIndex(function (o) { return o.ok; }), explain: lock.explain };
  }

  function recordWord(cs, w, right) {
    const s = P.wordStats[w.id] || (P.wordStats[w.id] = { r: 0, w: 0, t: 0 });
    if (right) s.r = (s.r || 0) + 1; else s.w = (s.w || 0) + 1;
    s.t = Date.now();
    const rw = cs.words[w.id] || (cs.words[w.id] = [0, 0]);
    rw[right ? 0 : 1] += 1;
    if (!right) {
      // back to the flashcards
      P.learning[w.id] = true;
      delete P.known[w.id];
    }
  }

  // ---------- UI state ----------
  const ui = {
    screen: 'loading', caseId: null, tab: 'brief', place: null,
    sheet: null, sel: [], gloss: null, error: '', fresh: {}, gain: 0, usedWords: {}, result: null
  };

  function currentCase() { return CASES.find(function (c) { return c.id === ui.caseId; }); }
  function person(c, id) { return c.people.find(function (p) { return p.id === id; }); }
  function questionOwner(c, qid) {
    for (const p of c.people) for (const q of p.qs) if (q.id === qid) return { p: p, q: q };
    return null;
  }
  function objectOf(c, objId) {
    for (const pl of c.places) for (const o of pl.objects) if (o.id === objId) return { place: pl, o: o };
    return null;
  }
  function objectGiving(c, evId) {
    for (const pl of c.places) for (const o of pl.objects) if (o.gives === evId) return { place: pl, o: o };
    return null;
  }
  function have(cs, id) { return cs.ev.indexOf(id) >= 0 || cs.st.indexOf(id) >= 0; }
  function keyLinks(c) { return c.links.map(function (l, i) { return i; }).filter(function (i) { return c.links[i].key; }); }
  function keysFound(c, cs) { return keyLinks(c).filter(function (i) { return cs.con.indexOf(i) >= 0; }).length; }
  function totalEvidence(c) { return Object.keys(c.evidence).length; }
  function hintsLeft(cs) { return Math.max(0, DIFFS[cs.diff].hints - cs.hints); }

  function itemInfo(c, id) {
    if (c.evidence[id]) return { kind: 'evidence', title: c.evidence[id].title, text: c.evidence[id].text };
    const qo = questionOwner(c, id);
    if (qo) return { kind: 'statement', title: qo.p.name, text: qo.q.a, person: qo.p };
    return { kind: '?', title: id, text: '' };
  }

  // ---------- rendering ----------
  const $main = document.getElementById('mf-main');
  const $sheet = document.getElementById('mf-sheet');
  const $top = document.getElementById('mf-top-right');
  const $gloss = document.getElementById('mf-gloss');

  function render() {
    renderTop();
    let html = '';
    if (ui.screen === 'loading') html = '<div class="mf-center"><p>Opening the case files…</p></div>';
    else if (ui.screen === 'error') html = renderError();
    else if (ui.screen === 'signin') html = renderSignin();
    else if (ui.screen === 'home') html = renderHome();
    else if (ui.screen === 'case') html = renderCase();
    else if (ui.screen === 'result') html = renderResult();
    $main.innerHTML = html;
    document.body.classList.toggle('in-case', ui.screen === 'case');
    if (ui.screen === 'case' && ui.tab === 'board') requestAnimationFrame(drawThreads);
    ui.fresh = {};
  }

  function renderTop() {
    if (!P) { $top.innerHTML = ''; return; }
    $top.innerHTML = '<span class="chip" title="XP">' + icon('bolt', 16) + '<span class="num">' + P.xp + '</span></span>' +
      '<span class="chip" title="Coins">' + icon('coin', 16) + '<span class="num">' + P.coins + '</span></span>';
  }

  function renderError() {
    return '<div class="mf-center"><div class="panel narrow"><h2>The case files could not be opened</h2><p>' + esc(ui.error) + '</p>' +
      '<div class="row"><button class="btn" data-action="retry">' + icon('refresh', 18) + 'Try again</button><a class="btn btn-soft" href="../../">Back to EEasy</a></div></div></div>';
  }

  function renderSignin() {
    return '<div class="mf-center"><div class="panel narrow">' + icon('folder', 40, 'big-ic') +
      '<h2>Sign in to save your cases</h2><p>Your solved cases, XP and coins are saved in your EEasy account. Sign in on the EEasy start page with your username, then come back here.</p>' +
      '<div class="col"><a class="btn" href="../../">Sign in to EEasy</a><button class="btn btn-soft" data-action="guest">Play without saving</button></div></div></div>';
  }

  function renderHome() {
    const n = solvedCount();
    const totalStars = CASES.reduce(function (s, c) { return s + ((G.cases[c.id] && G.cases[c.id].best) || 0); }, 0);
    const name = Store && Store.online && Store.username ? Store.username : 'Detective';
    let html = '';
    if (guest) html += '<div class="note">You are playing without an account. Nothing is saved when you leave.</div>';
    html += '<section class="hero panel anim-up">' +
      '<div class="hero-badge">' + icon('target', 34) + '</div>' +
      '<div class="hero-text"><div class="eyebrow">' + esc(RANKS[Math.min(n, RANKS.length - 1)]) + '</div><h2>' + esc(name) + '</h2>' +
      '<p>Read the statements, collect evidence and find the lie. Every case trains your reading and your vocabulary.</p></div>' +
      '<div class="hero-stats"><div><strong class="num">' + n + '/' + CASES.length + '</strong><span>cases solved</span></div>' +
      '<div><strong class="num">' + totalStars + '/' + CASES.length * 3 + '</strong><span>stars</span></div></div></section>';

    html += '<section class="panel anim-up"><div class="panel-head"><h3>Difficulty</h3></div>' +
      '<div class="seg" role="radiogroup" aria-label="Difficulty">' + Object.keys(DIFFS).map(function (k) {
        return '<button role="radio" aria-checked="' + (G.diff === k) + '" class="seg-item' + (G.diff === k ? ' on' : '') + '" data-action="diff" data-diff="' + k + '">' + DIFFS[k].label + '</button>';
      }).join('') + '</div><p class="small">' + DIFFS[G.diff].about + ' A case keeps the difficulty it was started with.</p></section>';

    html += '<h3 class="list-title">Case files</h3><div class="cases">' + CASES.map(function (c, i) {
      const cs = G.cases[c.id];
      const open = isUnlocked(i);
      let status;
      if (!open) status = '<span class="tag">' + icon('lock', 14) + 'Solve case ' + i + ' first</span>';
      else if (cs && cs.solved) status = stars(cs.best) + '<span class="tag tag-good">Solved</span>';
      else if (cs && (cs.ev.length || cs.st.length)) status = (cs.best ? stars(cs.best) : '') + '<span class="tag tag-blue">In progress · ' + DIFFS[cs.diff].label + '</span>';
      else status = (cs && cs.best ? stars(cs.best) : '') + '<span class="tag tag-blue">New case</span>';
      return '<button class="case-card anim-up' + (open ? '' : ' locked') + '" style="animation-delay:' + (i * 60) + 'ms" data-action="open-case" data-id="' + c.id + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="case-no num">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="case-body"><span class="case-title">' + esc(c.title) + '</span><span class="case-tag">' + esc(c.tagline) + '</span>' +
        '<span class="case-status">' + status + '</span></span>' + '</button>';
    }).join('') + '</div>';

    const review = WORDS.filter(function (w) { const s = P.wordStats[w.id]; return s && s.w > s.r; })
      .sort(function (a, b) { return (P.wordStats[b.id].w - P.wordStats[b.id].r) - (P.wordStats[a.id].w - P.wordStats[a.id].r); }).slice(0, 6);
    if (review.length) {
      html += '<section class="panel anim-up"><div class="panel-head"><h3>Words that will come back</h3></div><p class="small">You had trouble with these words. They will appear again in your next cases and in your flashcards.</p>' +
        '<div class="word-list">' + review.map(function (w) {
          return '<div class="word-row"><strong>' + esc(w.w) + '</strong><span>' + esc(w.def) + '</span><span class="de">' + esc(w.de) + '</span></div>';
        }).join('') + '</div></section>';
    }
    return html;
  }

  function renderCase() {
    const c = currentCase(), cs = caseState(c);
    const k = keyLinks(c).length;
    let html = '<div class="case-head"><button class="btn-plain" data-action="home">' + icon('back', 18) + 'Case files</button>' +
      '<div class="case-head-title"><h2>' + esc(c.title) + '</h2><div class="meters">' +
      '<span>' + icon('search', 14) + 'Evidence <span class="num">' + cs.ev.length + '/' + totalEvidence(c) + '</span></span>' +
      '<span>' + icon('thread', 14) + 'Contradictions <span class="num">' + keysFound(c, cs) + '/' + k + '</span></span>' +
      '<span class="diff-tag">' + DIFFS[cs.diff].label + '</span></div></div></div>';
    html += '<nav class="tabbar" aria-label="Case sections">' + TABS.map(function (t) {
      const on = ui.tab === t.id;
      let badge = '';
      if (t.id === 'solve' && keysFound(c, cs) === k && !cs.solved) badge = '<span class="dot"></span>';
      return '<button class="tab' + (on ? ' on' : '') + '" data-action="tab" data-tab="' + t.id + '"' + (on ? ' aria-current="page"' : '') + '>' + icon(t.icon, 22) + '<span>' + t.label + '</span>' + badge + '</button>';
    }).join('') + '</nav>';
    html += '<div class="tab-body">';
    if (ui.tab === 'brief') html += renderBrief(c, cs);
    else if (ui.tab === 'places') html += renderPlaces(c, cs);
    else if (ui.tab === 'people') html += renderPeople(c, cs);
    else if (ui.tab === 'board') html += renderBoard(c, cs);
    else html += renderSolve(c, cs);
    return html + '</div>';
  }

  function renderBrief(c, cs) {
    const idx = CASES.indexOf(c);
    const asked = cs.asked.length, totalQ = c.people.reduce(function (s, p) { return s + p.qs.length; }, 0);
    const k = keyLinks(c).length, kf = keysFound(c, cs);
    function goal(done, text, tab) {
      return '<button class="goal' + (done ? ' done' : '') + '" data-action="tab" data-tab="' + tab + '"><span class="goal-ic">' + icon(done ? 'check' : 'search', 16) + '</span><span>' + text + '</span></button>';
    }
    return '<article class="file panel anim-up"><div class="file-stamp">Case file ' + String(idx + 1).padStart(2, '0') + '</div>' +
      '<div class="file-place">' + icon('pin', 16) + esc(c.place) + '</div>' +
      c.briefing.map(function (p) { return '<p>' + rich(p) + '</p>'; }).join('') +
      '<p class="small tip">Tip: tap an <span class="gloss demo">underlined word</span> to see what it means.</p></article>' +
      '<section class="panel anim-up"><div class="panel-head"><h3>Your tasks</h3></div><div class="goals">' +
      goal(cs.ev.length === totalEvidence(c), 'Search the places for evidence (' + cs.ev.length + '/' + totalEvidence(c) + ')', 'places') +
      goal(asked === totalQ, 'Interview the people (' + asked + '/' + totalQ + ' questions)', 'people') +
      goal(kf === k, 'Find the important contradictions on the board (' + kf + '/' + k + ')', 'board') +
      goal(cs.solved, 'Name the culprit and prove it', 'solve') + '</div></section>' +
      '<section class="panel anim-up"><div class="panel-head"><h3>People in this case</h3></div><div class="mini-people">' + c.people.map(function (p) {
        return '<button class="mini-person" data-action="talk" data-id="' + p.id + '">' + avatar(p, 40) + '<span><strong>' + esc(p.name) + '</strong><span>' + esc(p.role) + '</span></span></button>';
      }).join('') + '</div></section>';
  }

  function renderPlaces(c, cs) {
    if (!ui.place || !c.places.some(function (p) { return p.id === ui.place; })) ui.place = c.places[0].id;
    const pl = c.places.find(function (p) { return p.id === ui.place; });
    let html = '<div class="place-tabs">' + c.places.map(function (p) {
      const left = p.objects.filter(function (o) { return o.gives && cs.ev.indexOf(o.gives) < 0; }).length;
      return '<button class="place-tab' + (p.id === pl.id ? ' on' : '') + '" data-action="place" data-id="' + p.id + '">' + icon('pin', 16) + '<span>' + esc(p.name) + '</span>' +
        (left ? '<span class="count num">' + left + '</span>' : '<span class="count done">' + icon('check', 12) + '</span>') + '</button>';
    }).join('') + '</div>';
    html += '<section class="panel place anim-up"><div class="art-wrap">' + art(pl.art) + '</div><h3>' + esc(pl.name) + '</h3><p>' + rich(pl.text) + '</p>' +
      '<div class="objects">' + pl.objects.map(function (o, i) {
        const got = o.gives ? cs.ev.indexOf(o.gives) >= 0 : cs.ins.indexOf(o.id) >= 0;
        const state = got ? 'Checked' : o.lock ? 'Locked' : 'Inspect';
        return '<button class="object anim-up' + (got ? ' done' : '') + '" style="animation-delay:' + (i * 50) + 'ms" data-action="inspect" data-id="' + o.id + '">' +
          '<span class="obj-ic">' + icon(o.icon, 26) + '</span><span class="obj-name">' + esc(o.name) + '</span>' +
          '<span class="obj-state">' + icon(got ? 'check' : o.lock ? 'lock' : 'search', 14) + state + '</span></button>';
      }).join('') + '</div></section>';
    return html;
  }

  function availableQs(cs, p) {
    return p.qs.filter(function (q) { return !q.needs || cs.ev.indexOf(q.needs) >= 0; });
  }

  function renderPeople(c, cs) {
    return '<div class="people">' + c.people.map(function (p, i) {
      const av = availableQs(cs, p);
      const asked = p.qs.filter(function (q) { return cs.asked.indexOf(q.id) >= 0; }).length;
      const fresh = av.filter(function (q) { return cs.asked.indexOf(q.id) < 0; }).length;
      return '<button class="person panel anim-up" style="animation-delay:' + (i * 50) + 'ms" data-action="talk" data-id="' + p.id + '">' + avatar(p, 56) +
        '<span class="person-text"><span class="person-name">' + esc(p.name) + '</span><span class="person-role">' + esc(p.role) + '</span>' +
        '<span class="tag ' + (p.type === 'suspect' ? 'tag-red' : 'tag-blue') + '">' + (p.type === 'suspect' ? 'Suspect' : 'Witness') + '</span></span>' +
        '<span class="person-q">' + icon('chat', 16) + '<span class="num">' + asked + '/' + av.length + '</span>' + (fresh ? '<span class="dot"></span>' : '') + '</span></button>';
    }).join('') + '</div>';
  }

  function boardItems(cs) { return cs.ev.concat(cs.st); }

  function renderBoard(c, cs) {
    const items = boardItems(cs);
    let html = '<div class="board-help panel"><p><strong>Compare two cards.</strong> Tap two cards where the information does not match, then press Compare.</p>' +
      '<div class="board-actions"><button class="btn" data-action="compare"' + (ui.sel.length === 2 ? '' : ' disabled') + '>' + icon('thread', 18) + 'Compare' + (ui.sel.length ? ' (' + ui.sel.length + '/2)' : '') + '</button>' +
      '<button class="btn btn-soft" data-action="hint"' + (hintsLeft(cs) ? '' : ' disabled') + '>' + icon('bulb', 18) + 'Hint (' + (DIFFS[cs.diff].hints > 50 ? 'unlimited' : hintsLeft(cs) + ' left') + ')</button></div></div>';
    if (!items.length) {
      return html + '<div class="board empty"><div class="empty-msg">' + icon('board', 40, 'big-ic') + '<p>The board is empty. Inspect objects in the places and interview people. Everything you find is pinned here.</p>' +
        '<div class="row"><button class="btn" data-action="tab" data-tab="places">Go to places</button><button class="btn btn-soft" data-action="tab" data-tab="people">Talk to people</button></div></div></div>';
    }
    const f = ui.boardFilter || 'all';
    const counts = { all: items.length, evidence: cs.ev.length, statement: cs.st.length };
    html += '<div class="seg board-filter" role="radiogroup" aria-label="Show cards">' + [['all', 'All'], ['evidence', 'Evidence'], ['statement', 'Statements']].map(function (o) {
      return '<button role="radio" aria-checked="' + (f === o[0]) + '" class="seg-item' + (f === o[0] ? ' on' : '') + '" data-action="board-filter" data-f="' + o[0] + '">' + o[1] + ' <span class="num">' + counts[o[0]] + '</span></button>';
    }).join('') + '</div>';
    const shown = f === 'all' ? items : f === 'evidence' ? cs.ev : cs.st;
    html += '<div class="board" id="board"><svg class="threads" id="threads" aria-hidden="true"></svg><div class="pins">' + shown.map(function (id, i) {
      const it = itemInfo(c, id);
      const sel = ui.sel.indexOf(id) >= 0;
      const tilt = ((id.length * 7 + i * 13) % 5) - 2;
      return '<button class="pin-card ' + it.kind + (sel ? ' sel' : '') + (ui.fresh[id] ? ' drop' : '') + '" style="--tilt:' + tilt * 0.6 + 'deg" data-action="pick" data-id="' + id + '" data-item="' + id + '" aria-pressed="' + sel + '">' +
        '<span class="pin"></span><span class="pin-kind">' + (it.kind === 'evidence' ? icon('search', 13) + 'Evidence' : icon('chat', 13) + 'Statement') + '</span>' +
        '<span class="pin-title">' + (it.person ? avatar(it.person, 22) : '') + esc(it.title) + '</span><span class="pin-text">' + (it.kind === 'statement' ? '“' + esc(it.text) + '”' : esc(it.text)) + '</span></button>';
    }).join('') + '</div></div>';
    const found = cs.con.map(function (i) { return c.links[i]; });
    if (found.length) {
      html += '<section class="panel"><div class="panel-head"><h3>Contradictions found</h3></div>' + found.map(function (l) {
        return '<div class="found' + (l.key ? ' key' : '') + '">' + icon('thread', 18) + '<p>' + rich(l.text) + (l.key ? ' <span class="tag tag-red">Important</span>' : '') + '</p></div>';
      }).join('') + '</section>';
    }
    return html;
  }

  // red threads between cards that contradict each other
  function drawThreads() {
    const board = document.getElementById('board');
    const svg = document.getElementById('threads');
    if (!board || !svg) return;
    const c = currentCase(), cs = caseState(c);
    const br = board.getBoundingClientRect();
    svg.setAttribute('width', br.width); svg.setAttribute('height', br.height);
    svg.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
    let out = '';
    cs.con.forEach(function (i) {
      const l = c.links[i];
      const a = l.a.find(function (x) { return have(cs, x); }), b = l.b.find(function (x) { return have(cs, x); });
      const ea = a && board.querySelector('[data-item="' + a + '"] .pin');
      const eb = b && board.querySelector('[data-item="' + b + '"] .pin');
      if (!ea || !eb) return;
      const ra = ea.getBoundingClientRect(), rb = eb.getBoundingClientRect();
      const x1 = ra.left + ra.width / 2 - br.left, y1 = ra.top + ra.height / 2 - br.top;
      const x2 = rb.left + rb.width / 2 - br.left, y2 = rb.top + rb.height / 2 - br.top;
      const sag = Math.min(60, Math.abs(x2 - x1) * 0.15 + 20);
      out += '<path class="thread' + (ui.newThread === i ? ' new' : '') + '" d="M' + x1 + ' ' + y1 + ' Q' + (x1 + x2) / 2 + ' ' + (Math.max(y1, y2) + sag) + ' ' + x2 + ' ' + y2 + '"/>';
    });
    svg.innerHTML = out;
    ui.newThread = null;
  }

  function renderSolve(c, cs) {
    const k = keyLinks(c).length, kf = keysFound(c, cs);
    if (cs.solved) {
      return '<section class="panel anim-up"><div class="panel-head"><h3>Case closed</h3></div><p>' + rich(c.ending) + '</p>' +
        '<div class="row"><button class="btn" data-action="replay">' + icon('refresh', 18) + 'Play this case again</button><button class="btn btn-soft" data-action="home">Case files</button></div></section>';
    }
    if (kf < k) {
      return '<section class="panel anim-up solve-wait">' + icon('target', 40, 'big-ic') + '<h3>You need more proof</h3>' +
        '<p>A good detective doesn\'t guess. Find the important contradictions on the board first.</p>' +
        '<div class="meter"><div class="meter-fill" style="width:' + Math.round(kf / k * 100) + '%"></div></div><p class="num"><strong>' + kf + ' of ' + k + '</strong> important contradictions found</p>' +
        '<button class="btn" data-action="tab" data-tab="board">Open the evidence board</button></section>';
    }
    const suspects = c.people.filter(function (p) { return p.type === 'suspect'; });
    return '<section class="panel anim-up"><div class="panel-head"><h3>Who did it?</h3></div><p>You have the important contradictions. Choose the culprit.</p>' +
      '<div class="suspects">' + suspects.map(function (p) {
        const wrong = cs.wrongSus.indexOf(p.id) >= 0;
        return '<button class="suspect' + (wrong ? ' cleared' : '') + '" data-action="accuse" data-id="' + p.id + '"' + (wrong ? ' disabled' : '') + '>' + avatar(p, 64) +
          '<strong>' + esc(p.name) + '</strong><span>' + esc(p.role) + '</span>' + (wrong ? '<span class="tag tag-good">Innocent</span>' : '') + '</button>';
      }).join('') + '</div></section>';
  }

  function renderResult() {
    const r = ui.result, c = CASES.find(function (x) { return x.id === r.caseId; });
    const idx = CASES.indexOf(c), next = CASES[idx + 1];
    const words = Object.keys(r.words).map(function (id) { return { w: WORDS.find(function (x) { return x.id === id; }), rw: r.words[id] }; }).filter(function (x) { return x.w; });
    return '<section class="panel result anim-up"><div class="stamp">Solved</div><h2>' + esc(c.title) + '</h2>' + stars(r.stars, 34) +
      '<div class="rewards"><div>' + icon('bolt', 22) + '<strong class="num">+' + r.xp + '</strong><span>XP</span></div><div>' + icon('coin', 22) + '<strong class="num">+' + r.coins + '</strong><span>coins</span></div>' +
      '<div>' + icon('search', 22) + '<strong class="num">' + r.mis + '</strong><span>mistakes</span></div><div>' + icon('bulb', 22) + '<strong class="num">' + r.hints + '</strong><span>hints</span></div></div>' +
      '<h3>What really happened</h3><p>' + rich(c.ending) + '</p>' +
      (words.length ? '<h3>Words in this case</h3><div class="word-list">' + words.map(function (x) {
        const ok = x.rw[1] === 0;
        return '<div class="word-row"><span class="tag ' + (ok ? 'tag-good' : 'tag-red') + '">' + (ok ? 'Right' : 'Practise') + '</span><strong>' + esc(x.w.w) + '</strong><span>' + esc(x.w.def) + '</span><span class="de">' + esc(x.w.de) + '</span></div>';
      }).join('') + '</div><p class="small">Words you got wrong are now in your flashcards under "Still learning" and will come back in the next cases.</p>' : '') +
      '<div class="row">' + (next ? '<button class="btn" data-action="open-case" data-id="' + next.id + '">Next case: ' + esc(next.title) + '</button>' : '<a class="btn" href="../../#overview">See the leaderboard</a>') +
      '<button class="btn btn-soft" data-action="home">Case files</button></div></section>';
  }

  // ---------- sheets (object, interview, results of comparisons) ----------
  function openSheet(s) { ui.sheet = s; renderSheet(); }
  function closeSheet() {
    ui.sheet = null;
    $sheet.classList.remove('open');
    $sheet.innerHTML = '';
    document.body.classList.remove('sheet-open');
    render();
  }

  function renderSheet() {
    const s = ui.sheet;
    if (!s) return closeSheet();
    const c = currentCase(), cs = caseState(c);
    let body = '';
    if (s.type === 'object') body = sheetObject(c, cs, s);
    else if (s.type === 'talk') body = sheetTalk(c, cs, s);
    else if (s.type === 'compare') body = sheetCompare(c, cs, s);
    else if (s.type === 'hint') body = '<h3>' + icon('bulb', 22) + 'Hint</h3><p>' + rich(s.text) + '</p><button class="btn btn-block" data-action="close">Got it</button>';
    else if (s.type === 'accuse') body = sheetAccuse(c, cs, s);
    const wasOpen = $sheet.classList.contains('open');
    $sheet.innerHTML = '<div class="sheet-backdrop" data-action="close"></div><div class="sheet' + (wasOpen ? '' : ' enter') + '" role="dialog" aria-modal="true">' +
      '<button class="sheet-close" data-action="close" aria-label="Close">' + icon('close', 20) + '</button>' + body + '</div>';
    $sheet.classList.add('open');
    document.body.classList.add('sheet-open');
    const inp = $sheet.querySelector('input.answer');
    if (inp) setTimeout(function () { inp.focus(); }, 60);
  }

  function challengeHtml(ch, cs) {
    const d = DIFFS[cs.diff];
    let head = '';
    if (ch.kind === 'vocab') head = '<div class="ch-kind">' + icon('book', 16) + (ch.mode === 'gap' ? 'Complete the sentence' : 'Vocabulary') + '</div><p class="ch-frame">' + esc(ch.frame) + '</p>';
    else if (ch.kind === 'grammar') head = '<div class="ch-kind">' + icon('check', 16) + 'Grammar challenge</div><p class="ch-frame">Choose the correct form to read the information.</p>';
    else head = '<div class="ch-kind">' + icon('paper', 16) + 'Complete the sentence</div><p class="ch-frame">Some words are missing. Choose the one that makes sense.</p>';
    let html = head + '<div class="ch-prompt">' + esc(ch.prompt).replace('_____', '<span class="blank">_____</span>').replace('___', '<span class="blank">___</span>') + '</div>';
    if (ch.kind === 'vocab' && d.german && ch.mode === 'gap') html += '<p class="ch-help">German: <strong>' + esc(ch.word.de) + '</strong></p>';
    if (ch.typing) {
      html += '<form class="type-form" data-form="type"><label class="sr" for="ans">Your answer</label><input id="ans" class="answer" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type the missing word">' +
        '<p class="ch-help">Starts with <strong>' + esc(ch.word.w[0]) + '</strong>, ' + ch.word.w.length + ' characters.</p><button class="btn btn-block" type="submit">Check</button></form>';
    } else {
      html += '<div class="options">' + ch.options.map(function (o, i) {
        return '<button class="option" data-action="answer" data-i="' + i + '">' + esc(o) + '</button>';
      }).join('') + '</div>';
    }
    return html;
  }

  function feedbackHtml(fb) {
    let html = '<div class="feedback ' + (fb.ok ? 'good' : 'bad') + '"><strong>' + (fb.ok ? 'Correct.' : 'Not quite.') + '</strong> ';
    if (fb.word) {
      const w = fb.word;
      html += (fb.ok ? '' : 'The answer is <strong>' + esc(w.w) + '</strong>. ') + '<span class="fb-def">' + esc(w.w) + ' (' + esc(w.pos) + '): ' + esc(w.def) + ' · German: ' + esc(w.de) + '</span><span class="fb-ex">“' + esc(w.ex) + '”</span>';
    } else if (fb.explain) {
      html += (fb.ok ? '' : 'The answer is <strong>' + esc(fb.right) + '</strong>. ') + esc(fb.explain);
    }
    if (fb.xp) html += '<span class="xp-pop">' + icon('bolt', 14) + '+' + fb.xp + ' XP</span>';
    return html + '</div>';
  }

  function sheetObject(c, cs, s) {
    const ref = objectOf(c, s.objId), o = ref.o;
    let html = '<div class="sheet-head"><span class="obj-ic big">' + icon(o.icon, 30) + '</span><div><div class="eyebrow">' + esc(ref.place.name) + '</div><h3>' + esc(o.name) + '</h3></div></div>';
    html += '<p>' + rich(o.text) + '</p>';
    const got = o.gives && cs.ev.indexOf(o.gives) >= 0;
    if (s.phase === 'challenge') html += '<div class="challenge">' + challengeHtml(s.ch, cs) + '</div>';
    if (s.phase === 'wrong') html += feedbackHtml(s.fb) + '<button class="btn btn-block" data-action="retry-lock">Try again</button>';
    if (got) {
      const e = c.evidence[o.gives];
      if (s.fb && s.fb.ok) html += feedbackHtml(s.fb);
      html += '<div class="evidence-card' + (s.justGot ? ' drop' : '') + '"><span class="pin"></span><div class="eyebrow">' + icon('search', 13) + (s.justGot ? 'New evidence pinned to the board' : 'Evidence') + '</div><strong>' + esc(e.title) + '</strong><p>' + rich(e.text) + '</p></div>';
      if (s.unlocked && s.unlocked.length) html += '<p class="new-q">' + icon('chat', 16) + 'New question for ' + s.unlocked.map(esc).join(' and ') + '.</p>';
      html += '<div class="row"><button class="btn" data-action="close">Continue</button><button class="btn btn-soft" data-action="goto-board">Open the board</button></div>';
    } else if (!o.gives) {
      html += '<div class="row"><button class="btn" data-action="close">Continue</button></div>';
    }
    return html;
  }

  function sheetTalk(c, cs, s) {
    const p = person(c, s.personId);
    let html = '<div class="sheet-head">' + avatar(p, 52) + '<div><div class="eyebrow">' + (p.type === 'suspect' ? 'Suspect' : 'Witness') + ' · ' + esc(p.role) + '</div><h3>' + esc(p.name) + '</h3></div></div>' +
      '<p class="bio">' + rich(p.bio) + '</p><div class="chat" id="chat">';
    p.qs.forEach(function (q) {
      if (cs.asked.indexOf(q.id) < 0) return;
      const fresh = s.justAsked === q.id;
      html += '<div class="bubble me' + (fresh ? ' pop' : '') + '">' + esc(q.q) + '</div><div class="bubble them' + (fresh ? ' pop late' : '') + '">' + rich(q.a) + '</div>';
    });
    html += '</div>';
    if (s.phase === 'ask') {
      const q = p.qs.find(function (x) { return x.id === s.qid; });
      html += '<div class="challenge"><div class="ch-kind">' + icon('check', 16) + 'Grammar challenge</div><p class="ch-frame">' + esc(q.ask.text) + '</p><div class="options">' + s.ch.options.map(function (o, i) {
        return '<button class="option" data-action="ask-answer" data-i="' + i + '">' + esc(o) + '</button>';
      }).join('') + '</div></div>';
    } else if (s.phase === 'ask-wrong') {
      html += feedbackHtml(s.fb) + '<button class="btn btn-block" data-action="ask-retry">Try again</button>';
    } else {
      const left = availableQs(cs, p).filter(function (q) { return cs.asked.indexOf(q.id) < 0; });
      html += left.length ? '<div class="questions"><div class="eyebrow">Ask a question</div>' + left.map(function (q) {
        return '<button class="question" data-action="ask" data-id="' + q.id + '">' + icon('chat', 16) + '<span>' + esc(q.q) + '</span></button>';
      }).join('') + '</div>' : '<p class="small">You have asked everything for now. New evidence can give you new questions.</p>';
    }
    return html;
  }

  function sheetCompare(c, cs, s) {
    const a = itemInfo(c, s.a), b = itemInfo(c, s.b);
    function mini(it) {
      return '<div class="cmp-card"><div class="eyebrow">' + (it.kind === 'evidence' ? 'Evidence' : 'Statement') + '</div><strong>' + esc(it.title) + '</strong><p>' + (it.kind === 'statement' ? '“' + rich(it.text) + '”' : rich(it.text)) + '</p></div>';
    }
    let html = '<h3>' + (s.ok ? 'Contradiction found' : s.again ? 'Already on the board' : 'No contradiction') + '</h3><div class="cmp">' + mini(a) + '<div class="cmp-mid ' + (s.ok ? 'good' : '') + '">' + icon('thread', 22) + '</div>' + mini(b) + '</div>';
    if (s.ok) html += '<div class="feedback good">' + rich(s.link.text) + (s.link.key ? ' <span class="tag tag-red">Important</span>' : '') + '<span class="xp-pop">' + icon('bolt', 14) + '+' + s.xp + ' XP</span></div>';
    else if (s.again) html += '<p>You found this contradiction already.</p>';
    else html += '<div class="feedback bad">These two pieces of information can both be true at the same time. Read them again: look for places, times and people that don\'t match.</div>';
    const k = keyLinks(c).length;
    if (s.ok && keysFound(c, cs) === k) html += '<p class="new-q">' + icon('target', 16) + 'You have all the important contradictions. You can solve the case now.</p><div class="row"><button class="btn" data-action="goto-solve">Solve the case</button><button class="btn btn-soft" data-action="close">Keep looking</button></div>';
    else html += '<button class="btn btn-block" data-action="close">Back to the board</button>';
    return html;
  }

  function sheetAccuse(c, cs, s) {
    const p = person(c, s.personId);
    let html = '<div class="sheet-head">' + avatar(p, 52) + '<div><div class="eyebrow">Your accusation</div><h3>' + esc(p.name) + '</h3></div></div>';
    if (s.phase === 'innocent') {
      return html + '<div class="feedback bad"><strong>' + esc(p.name) + ' is innocent.</strong> ' + rich(c.innocent[p.id] || '') + '</div><button class="btn btn-block" data-action="close">Think again</button>';
    }
    if (s.phase === 'weak') {
      return html + '<div class="feedback bad"><strong>That is not proof.</strong> A judge needs facts: times, places and statements that don\'t match.</div><button class="btn btn-block" data-action="why-retry">Choose again</button>';
    }
    return html + '<p>' + esc(c.why.q) + '</p><div class="options">' + s.opts.map(function (o, i) {
      return '<button class="option" data-action="why" data-i="' + i + '">' + rich(o.t) + '</button>';
    }).join('') + '</div>';
  }

  // ---------- game actions ----------
  function openCase(id) {
    ui.caseId = id;
    const c = currentCase(), cs = caseState(c);
    if (cs.solved) ui.tab = 'solve';
    else ui.tab = cs.ev.length || cs.st.length ? 'places' : 'brief';
    ui.place = null; ui.sel = []; ui.usedWords = {}; ui.boardFilter = 'all';
    ui.screen = 'case';
    render();
    window.scrollTo(0, 0);
  }

  function inspect(objId) {
    const c = currentCase(), cs = caseState(c);
    const o = objectOf(c, objId).o;
    const got = o.gives && cs.ev.indexOf(o.gives) >= 0;
    if (got || !o.lock) {
      if (!got && o.gives) return gainEvidence(c, cs, o, null);
      if (cs.ins.indexOf(o.id) < 0) { cs.ins.push(o.id); save(); }
      return openSheet({ type: 'object', objId: objId, phase: 'view' });
    }
    openSheet({ type: 'object', objId: objId, phase: 'challenge', ch: makeChallenge(o.lock, c, cs) });
  }

  function gainEvidence(c, cs, o, fb) {
    cs.ev.push(o.gives);
    if (cs.ins.indexOf(o.id) < 0) cs.ins.push(o.id);
    ui.fresh[o.gives] = true;
    const unlocked = [];
    c.people.forEach(function (p) { if (p.qs.some(function (q) { return q.needs === o.gives; })) unlocked.push(p.name); });
    save();
    openSheet({ type: 'object', objId: o.id, phase: 'view', justGot: true, fb: fb, unlocked: unlocked });
    render();
  }

  function answerLock(value) {
    const s = ui.sheet, c = currentCase(), cs = caseState(c), d = DIFFS[cs.diff];
    const o = objectOf(c, s.objId).o, ch = s.ch;
    let ok;
    if (ch.typing) ok = String(value).trim().toLowerCase().replace(/\s+/g, ' ') === ch.word.w.toLowerCase();
    else ok = Number(value) === ch.answer;
    const fb = { ok: ok };
    if (ch.kind === 'vocab') {
      fb.word = ch.word;
      const wasMastered = mastered(ch.word);
      recordWord(cs, ch.word, ok);
      if (ok) fb.xp = addXP((wasMastered ? 4 : 10) * d.mult);
    } else {
      fb.explain = ch.explain; fb.right = ch.options[ch.answer];
      if (ok) fb.xp = addXP(8 * d.mult);
    }
    if (!ok) {
      cs.mis += 1;
      save();
      s.phase = 'wrong'; s.fb = fb;
      return renderSheet();
    }
    gainEvidence(c, cs, o, fb);
  }

  function ask(qid) {
    const c = currentCase(), cs = caseState(c);
    const qo = questionOwner(c, qid);
    if (!qo || cs.asked.indexOf(qid) >= 0) return;
    if (qo.q.ask) {
      const opts = shuffle(qo.q.ask.options.map(function (t, i) { return { t: t, ok: i === qo.q.ask.answer }; }));
      const d = DIFFS[cs.diff];
      const shown = d.opts < opts.length ? shuffle(opts.filter(function (x) { return x.ok; }).concat(opts.filter(function (x) { return !x.ok; }).slice(0, d.opts - 1))) : opts;
      ui.sheet.phase = 'ask'; ui.sheet.qid = qid;
      ui.sheet.ch = { options: shown.map(function (x) { return x.t; }), answer: shown.findIndex(function (x) { return x.ok; }) };
      return renderSheet();
    }
    doAsk(c, cs, qid);
  }

  function doAsk(c, cs, qid) {
    cs.asked.push(qid);
    cs.st.push(qid);
    ui.fresh[qid] = true;
    save();
    ui.sheet.phase = 'list'; ui.sheet.justAsked = qid;
    renderSheet();
    const chat = document.getElementById('chat');
    const last = chat && chat.lastElementChild;
    if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    render();
  }

  function askAnswer(i) {
    const s = ui.sheet, c = currentCase(), cs = caseState(c), d = DIFFS[cs.diff];
    const q = questionOwner(c, s.qid).q;
    if (i === s.ch.answer) {
      addXP(5 * d.mult);
      doAsk(c, cs, s.qid);
      toast('Well asked. +' + Math.round(5 * d.mult) + ' XP', 'good');
    } else {
      cs.mis += 1; save();
      s.phase = 'ask-wrong';
      s.fb = { ok: false, explain: q.ask.explain, right: q.ask.options[q.ask.answer] };
      renderSheet();
    }
  }

  function pick(id) {
    const i = ui.sel.indexOf(id);
    if (i >= 0) ui.sel.splice(i, 1);
    else { ui.sel.push(id); if (ui.sel.length > 2) ui.sel.shift(); }
    render();
  }

  function compare() {
    if (ui.sel.length !== 2) return;
    const c = currentCase(), cs = caseState(c), d = DIFFS[cs.diff];
    const x = ui.sel[0], y = ui.sel[1];
    const idx = c.links.findIndex(function (l) {
      return (l.a.indexOf(x) >= 0 && l.b.indexOf(y) >= 0) || (l.a.indexOf(y) >= 0 && l.b.indexOf(x) >= 0);
    });
    const s = { type: 'compare', a: x, b: y };
    if (idx >= 0 && cs.con.indexOf(idx) >= 0) s.again = true;
    else if (idx >= 0) {
      cs.con.push(idx);
      s.ok = true; s.link = c.links[idx];
      s.xp = addXP(15 * d.mult);
      ui.newThread = idx;
      ui.sel = [];
    } else {
      cs.mis += 1;
    }
    save();
    render();
    openSheet(s);
  }

  function hint() {
    const c = currentCase(), cs = caseState(c);
    if (!hintsLeft(cs)) return;
    const order = keyLinks(c).concat(c.links.map(function (l, i) { return i; }).filter(function (i) { return !c.links[i].key; }));
    const li = order.find(function (i) { return cs.con.indexOf(i) < 0; });
    let text;
    if (li === undefined) text = 'You have found every contradiction in this case. Go to Solve and name the culprit.';
    else {
      const l = c.links[li];
      const a = l.a.find(function (x) { return have(cs, x); });
      const b = l.b.find(function (x) { return have(cs, x); });
      const missing = !a ? l.a[0] : !b ? l.b[0] : null;
      if (missing) {
        if (c.evidence[missing]) {
          const ref = objectGiving(c, missing);
          text = 'You are missing a piece of evidence. Look at the ' + ref.o.name.toLowerCase() + ' in "' + ref.place.name + '".';
        } else {
          const qo = questionOwner(c, missing);
          text = 'Talk to ' + qo.p.name + '. Ask: "' + qo.q.q + '"' + (qo.q.needs && cs.ev.indexOf(qo.q.needs) < 0 ? ' To ask this, you first need more evidence.' : '');
        }
      } else {
        const it = itemInfo(c, a);
        text = 'Read this card again: ' + (it.kind === 'statement' ? it.title + ' said: "' + it.text + '"' : it.title + '.') + ' Which other card does not match it?';
      }
    }
    cs.hints += 1;
    save();
    render();
    openSheet({ type: 'hint', text: text });
  }

  function accuse(pid) {
    const c = currentCase(), cs = caseState(c);
    if (pid !== c.culprit) {
      cs.mis += 1;
      if (cs.wrongSus.indexOf(pid) < 0) cs.wrongSus.push(pid);
      save();
      return openSheet({ type: 'accuse', personId: pid, phase: 'innocent' });
    }
    openSheet({ type: 'accuse', personId: pid, phase: 'why', opts: shuffle(c.why.options.map(function (t, i) { return { t: t, ok: i === c.why.answer }; })) });
  }

  function why(i) {
    const s = ui.sheet, c = currentCase(), cs = caseState(c);
    if (!s.opts[i].ok) { cs.mis += 1; save(); s.phase = 'weak'; return renderSheet(); }
    solveCase(c, cs);
  }

  function solveCase(c, cs) {
    const d = DIFFS[cs.diff];
    const pen = cs.mis + cs.hints;
    const st = pen <= 2 ? 3 : pen <= 5 ? 2 : 1;
    const first = !cs.solvedCount;
    let xp = first ? (50 + st * 10) * d.mult : 15 * d.mult;
    let coins = first ? 10 + st * 10 : 5;
    if (!first && st > (cs.best || 0)) coins += (st - cs.best) * 10;
    xp = addXP(xp);
    coins = Math.round(coins);
    P.coins += coins;
    cs.solved = true;
    cs.solvedCount = (cs.solvedCount || 0) + 1;
    cs.best = Math.max(cs.best || 0, st);
    save();
    ui.result = { caseId: c.id, stars: st, xp: xp, coins: coins, mis: cs.mis, hints: cs.hints, words: cs.words };
    ui.sheet = null; $sheet.classList.remove('open'); $sheet.innerHTML = ''; document.body.classList.remove('sheet-open');
    ui.screen = 'result';
    render();
    window.scrollTo(0, 0);
  }

  function replay() {
    const c = currentCase(), cs = caseState(c);
    G.cases[c.id] = Object.assign(freshRun(G.diff), { best: cs.best || 0, solvedCount: cs.solvedCount || 0 });
    save();
    ui.tab = 'brief'; ui.sel = []; ui.place = null; ui.usedWords = {};
    render();
  }

  // ---------- glossary popup ----------
  function showGloss(el) {
    const w = WORDS.find(function (x) { return x.id === el.dataset.id; });
    if (!w) return;
    const d = DIFFS[(ui.caseId && G.cases[ui.caseId] && G.cases[ui.caseId].diff) || G.diff];
    $gloss.innerHTML = '<div class="gloss-card" role="dialog" aria-label="Word meaning"><button class="sheet-close" data-action="gloss-close" aria-label="Close">' + icon('close', 18) + '</button>' +
      '<div class="gloss-word">' + esc(w.w) + ' <span class="pos">' + esc(w.pos) + '</span></div><p>' + esc(w.def) + '</p>' +
      (d.german ? '<p class="de">German: <strong>' + esc(w.de) + '</strong></p>' : '<button class="btn btn-soft btn-small" data-action="gloss-de" data-id="' + w.id + '">Show German</button>') +
      '<p class="ex">“' + esc(w.ex) + '”</p></div>';
    $gloss.classList.add('open');
  }
  function hideGloss() { $gloss.classList.remove('open'); $gloss.innerHTML = ''; }

  // ---------- toast ----------
  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'mf-toast ' + (type || 'good');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2400);
  }

  // ---------- events ----------
  const actions = {
    retry: boot,
    guest: function () { guest = true; prepare(emptyProgress()); ui.screen = 'home'; render(); },
    diff: function (el) { G.diff = el.dataset.diff; save(); render(); },
    'open-case': function (el) {
      const i = CASES.findIndex(function (c) { return c.id === el.dataset.id; });
      if (i >= 0 && isUnlocked(i)) openCase(el.dataset.id);
    },
    home: function () { ui.screen = 'home'; ui.caseId = null; render(); window.scrollTo(0, 0); },
    tab: function (el) { if (ui.sheet) { ui.sheet = null; $sheet.classList.remove('open'); $sheet.innerHTML = ''; document.body.classList.remove('sheet-open'); } ui.tab = el.dataset.tab; render(); window.scrollTo(0, 0); },
    place: function (el) { ui.place = el.dataset.id; render(); },
    inspect: function (el) { inspect(el.dataset.id); },
    answer: function (el) { answerLock(el.dataset.i); },
    'retry-lock': function () {
      const c = currentCase(), cs = caseState(c), o = objectOf(c, ui.sheet.objId).o;
      ui.sheet.phase = 'challenge'; ui.sheet.ch = makeChallenge(o.lock, c, cs); ui.sheet.fb = null;
      renderSheet();
    },
    talk: function (el) { openSheet({ type: 'talk', personId: el.dataset.id, phase: 'list' }); },
    ask: function (el) { ask(el.dataset.id); },
    'ask-answer': function (el) { askAnswer(Number(el.dataset.i)); },
    'ask-retry': function () { const s = ui.sheet; s.phase = 'list'; s.fb = null; ask(s.qid); },
    pick: function (el) { pick(el.dataset.id); },
    'board-filter': function (el) { ui.boardFilter = el.dataset.f; render(); },
    compare: compare,
    hint: hint,
    accuse: function (el) { accuse(el.dataset.id); },
    why: function (el) { why(Number(el.dataset.i)); },
    'why-retry': function () { const s = ui.sheet; s.phase = 'why'; s.opts = shuffle(s.opts); renderSheet(); },
    replay: replay,
    close: closeSheet,
    'goto-board': function () { ui.tab = 'board'; closeSheet(); window.scrollTo(0, 0); },
    'goto-solve': function () { ui.tab = 'solve'; closeSheet(); window.scrollTo(0, 0); },
    gloss: showGloss,
    'gloss-close': hideGloss,
    'gloss-de': function (el) {
      const w = WORDS.find(function (x) { return x.id === el.dataset.id; });
      el.outerHTML = '<p class="de">German: <strong>' + esc(w.de) + '</strong></p>';
    }
  };

  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (el && !el.disabled && actions[el.dataset.action]) {
      if (el.dataset.action !== 'gloss' && el.dataset.action !== 'gloss-de' && !el.closest('#mf-gloss')) hideGloss();
      try { actions[el.dataset.action](el); } catch (err) { reportError(err); }
      return;
    }
    if (!e.target.closest('#mf-gloss')) hideGloss();
  });
  document.addEventListener('submit', function (e) {
    if (e.target.dataset.form === 'type') {
      e.preventDefault();
      const v = e.target.querySelector('input').value;
      if (!v.trim()) return;
      try { answerLock(v); } catch (err) { reportError(err); }
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($gloss.classList.contains('open')) hideGloss(); else if (ui.sheet) closeSheet(); }
  });
  let rt = null;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (ui.screen === 'case' && ui.tab === 'board') drawThreads(); }, 120); });

  function reportError(err) {
    console.error(err);
    toast('Something went wrong. Please try again.', 'bad');
  }

  if (Store && Store.setSaveErrorHandler) {
    Store.setSaveErrorHandler(function () { toast('Could not save your progress. Check your internet connection.', 'bad'); });
  }

  // ---------- start ----------
  async function boot() {
    if (!CASES.length || !WORDS.length || !Store) {
      ui.error = 'Some game files are missing. Reload the page.';
      ui.screen = 'error'; return render();
    }
    ui.screen = 'loading'; render();
    try {
      if (Store.online) {
        await Store.getSession();
        if (!Store.user) { ui.screen = 'signin'; return render(); }
      }
      prepare(await Store.load());
      ui.screen = 'home';
      const want = new URLSearchParams(location.search).get('case');
      const wi = CASES.findIndex(function (c) { return c.id === want; });
      if (wi >= 0 && isUnlocked(wi)) return openCase(want);
    } catch (err) {
      ui.error = (err && err.message ? err.message + '. ' : '') + 'Check your internet connection and try again.';
      ui.screen = 'error';
    }
    render();
  }

  // debug / test hook
  window.MysteryFiles = { ui: ui, get progress() { return P; }, CASES: CASES, render: render };

  boot();
})();
