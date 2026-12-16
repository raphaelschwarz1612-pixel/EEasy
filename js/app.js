(function () {
  const TOPICS = window.TOPICS;
  const WORDS = window.WORDS;
  const Store = window.Store;
  const QUIZ_LENGTH = 10;
  const TABS = [
    { id: 'overview', label: 'Overview', desc: 'Your progress at a glance', icon: 'home' },
    { id: 'cards', label: 'Flashcards', desc: 'Learn new words', icon: 'cards' },
    { id: 'quiz', label: 'Quiz', desc: '10 short questions', icon: 'check' },
    { id: 'words', label: 'Word list', desc: 'Search all words', icon: 'list' },
    { id: 'party', label: 'Party game', desc: 'Play with 1–4 friends', icon: 'party' }
  ];

  // Simple line icons (SVG), so the app looks the same on every phone.
  const ICON_PATHS = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    cards: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    party: '<rect x="2" y="7" width="20" height="11" rx="4"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="12" r="1"/><circle cx="18" cy="14" r="1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>'
  };
  function icon(name, size) {
    const n = size || 20;
    return '<svg class="icon" width="' + n + '" height="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON_PATHS[name] + '</svg>';
  }

  const state = {
    tab: TABS.some(function (t) { return '#' + t.id === location.hash; }) ? location.hash.slice(1) : 'overview',
    progress: null,
    loadError: '',
    board: null,
    auth: { mode: 'signin', msg: '', msgType: 'error', busy: false },
    cards: { topic: 'all', hideKnown: true, deck: [], i: 0, flipped: false, built: false },
    quizTopic: 'all',
    quiz: null,
    list: { q: '', topic: 'all' },
    menu: null
  };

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

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return dayKey(d);
  }

  function topicName(id) {
    const t = TOPICS.find(function (t) { return t.id === id; });
    return t ? t.name : 'All topics';
  }

  function wordsFor(topic) {
    return topic === 'all' ? WORDS : WORDS.filter(function (w) { return w.topic === topic; });
  }

  function topicOptions(selected) {
    return '<option value="all"' + (selected === 'all' ? ' selected' : '') + '>All topics</option>' +
      TOPICS.map(function (t) {
        return '<option value="' + t.id + '"' + (selected === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>';
      }).join('');
  }

  function statusOf(w) {
    const p = state.progress;
    if (p.known[w.id]) return { key: 'known', label: 'Known', cls: 'status-good' };
    if (p.learning[w.id]) return { key: 'learning', label: 'Learning', cls: 'status-warning' };
    return { key: 'new', label: 'New', cls: 'status-new' };
  }

  function gapRegex(w) {
    return new RegExp('\\b' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
  }

  function currentStreak() {
    const s = state.progress.streak;
    return (s.last === dayKey() || s.last === yesterdayKey()) ? s.count : 0;
  }

  // Counts today as a learning day for the streak.
  function touch() {
    const s = state.progress.streak;
    const today = dayKey();
    if (s.last === today) return;
    s.count = s.last === yesterdayKey() ? s.count + 1 : 1;
    s.last = today;
  }

  function commit() {
    Store.save(state.progress);
  }

  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'success');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }

  // ---------- header ----------

  function renderHeader() {
    let right = '';
    if (!Store.online) {
      right = '<span class="chip">Demo mode</span>';
    } else if (Store.user) {
      const open = state.menu === 'account';
      right = '<div class="dropdown">' +
        '<button class="menu-button" data-action="toggle-menu" data-menu="account" aria-haspopup="true" aria-expanded="' + open + '">' +
          icon('user', 18) + '<span>' + esc(Store.username) + '</span>' + icon('chevron', 16) + '</button>' +
        (open ? '<div class="menu menu-right" role="menu">' +
          '<div class="menu-note">Signed in as <strong>' + esc(Store.username) + '</strong></div>' +
          '<button class="menu-item" role="menuitem" data-action="signout">Sign out</button></div>' : '') +
      '</div>';
    }
    document.getElementById('account').innerHTML = right;
  }

  // ---------- auth screen ----------

  function renderAuth() {
    const a = state.auth;
    return '<div class="auth-wrap"><div class="form-section auth-card">' +
      '<h3>Welcome to EEasy</h3>' +
      '<p class="muted">Just pick a username. Use the same username on any phone or laptop to continue where you stopped.</p>' +
      (a.msg ? '<div class="alert ' + a.msgType + '">' + esc(a.msg) + '</div>' : '') +
      '<form id="auth-form" novalidate>' +
        '<div class="form-group"><label for="auth-name">Username</label><input id="auth-name" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="e.g. lena_19" required></div>' +
        '<button type="submit" class="btn-block"' + (a.busy ? ' disabled' : '') + '>' + (a.busy ? 'Please wait…' : 'Start learning') + '</button>' +
      '</form>' +
      '<div class="auth-or"><span>or</span></div>' +
      '<button class="btn-block btn-secondary" data-action="open-game">Play Word Party (no account needed)</button>' +
    '</div></div>';
  }

  async function submitAuth() {
    const a = state.auth;
    const name = document.getElementById('auth-name').value.trim();

    if (!/^[A-Za-z0-9_.-]{3,20}$/.test(name)) {
      return setAuthMsg('Choose a username with 3 to 20 letters, numbers, dots, dashes or underscores.');
    }

    a.busy = true; a.msg = ''; render();
    try {
      await Store.enter(name);
      a.busy = false;
      await afterLogin();
    } catch (err) {
      a.busy = false;
      setAuthMsg(err.message || 'Something went wrong. Check your connection and try again.');
    }
  }

  function setAuthMsg(msg, type) {
    state.auth.msg = msg;
    state.auth.msgType = type || 'error';
    render();
  }

  async function afterLogin() {
    try {
      state.progress = await Store.load();
      state.loadError = '';
    } catch (err) {
      state.loadError = 'Your progress could not be loaded (' + (err.message || 'unknown error') + '). If you set up the app yourself, check that you ran supabase/setup.sql.';
    }
    state.board = null;
    render();
    loadBoard();
  }

  async function loadBoard() {
    if (!Store.online || !Store.user) return;
    state.board = await Store.leaderboard();
    if (state.tab === 'overview') render();
  }

  // ---------- overview ----------

  function renderOverview() {
    const p = state.progress;
    const known = Object.keys(p.known).length;
    const learning = Object.keys(p.learning).length;
    const quizzes = p.quizzes;
    const avg = quizzes.length
      ? Math.round(quizzes.reduce(function (s, q) { return s + q.score / q.total; }, 0) / quizzes.length * 100)
      : null;
    const streak = currentStreak();

    const seed = dayKey().split('-').join('');
    const wotd = WORDS[Number(seed) % WORDS.length];

    let html = renderLeaderboard() + '<div class="grid">' +
      metric('Words known', known, 'of ' + WORDS.length, learning + ' still learning') +
      metric('Quiz average', avg === null ? '—' : avg + '%', '', quizzes.length + ' quiz' + (quizzes.length === 1 ? '' : 'zes') + ' taken') +
      streakCard(streak) +
      metric('XP', p.xp, 'points', '+5 per known word, +10 per correct answer') +
    '</div>';

    html += '<div class="two-col even">';

    html += '<div class="chart-container"><div class="chart-title">Progress by topic</div>' +
      TOPICS.map(function (t) {
        const tw = wordsFor(t.id);
        const k = tw.filter(function (w) { return p.known[w.id]; }).length;
        const pct = Math.round(k / tw.length * 100);
        return '<div class="topic-row"><div class="topic-head"><span>' + esc(t.name) + '</span>' +
          '<span class="num">' + k + ' / ' + tw.length + '</span></div>' +
          '<div class="bar"><div class="bar-fill" style="width:' + pct + '%"></div></div></div>';
      }).join('') + '</div>';

    html += '<div class="chart-container wotd"><div class="chart-title">Word of the day</div><div class="wotd-body">' +
      '<div class="wotd-word">' + esc(wotd.w) + ' <span class="pos">' + esc(wotd.pos) + '</span></div>' +
      '<div class="wotd-def">' + esc(wotd.def) + '</div>' +
      '<div class="wotd-de">German: ' + esc(wotd.de) + '</div>' +
      '<div class="wotd-ex">“' + esc(wotd.ex) + '”</div></div></div>';

    html += '</div>';

    return html;
  }

  /* Leaderboard on top: medal colours for the first three, animated XP bars, your row highlighted */
  function renderLeaderboard() {
    let rows = state.board;
    if (!Store.online) rows = [{ user_id: 'local', username: 'You', xp: state.progress.xp }];
    let html = '<div class="chart-container leaderboard"><div class="chart-title">Leaderboard</div>';
    if (!rows) return html + '<p>Loading…</p></div>';
    if (!rows.length) return html + '<p>Nobody has earned XP yet. Be the first.</p></div>';
    const max = Math.max(1, rows[0].xp || 0);
    html += '<div class="lb-list">' + rows.map(function (r, i) {
      const me = !Store.online || (Store.user && r.user_id === Store.user.id);
      const medal = i < 3 ? ' lb-' + (i + 1) : '';
      const pct = Math.max(4, Math.round((r.xp || 0) / max * 100));
      return '<div class="lb-row' + medal + (me ? ' me' : '') + '" style="animation-delay:' + (i * 70) + 'ms">' +
        '<span class="lb-rank">' + (i + 1) + '</span>' +
        '<span class="lb-name">' + esc(r.username) + (me && Store.online ? ' (you)' : '') + '</span>' +
        '<span class="lb-bar"><span class="lb-fill" style="--w:' + pct + '%;animation-delay:' + (150 + i * 70) + 'ms"></span></span>' +
        '<strong class="lb-xp num">' + (r.xp || 0) + ' XP</strong></div>';
    }).join('') + '</div></div>';
    return html;
  }

  /* Day streak with a flame that grows and changes colour the longer the streak runs */
  function streakLevel(n) { return n <= 0 ? 0 : n < 3 ? 1 : n < 7 ? 2 : n < 14 ? 3 : n < 30 ? 4 : 5; }
  function streakCard(streak) {
    const lv = streakLevel(streak), size = [30, 34, 40, 46, 52, 58][lv];
    const flame = '<svg class="flame" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path class="flame-outer" d="M12 2c.6 3.2 3 5 4.6 7.3A7.6 7.6 0 0 1 18 13.6 6 6 0 0 1 6 13.6c0-2.3 1-4 2.3-5.4.2 1.6.9 2.8 2 3.4C10 8.4 10.6 5 12 2z"/>' +
      '<path class="flame-inner" d="M12 10.5c.4 1.6 1.6 2.4 2.2 3.6a3 3 0 0 1-.3 3.3A2.6 2.6 0 0 1 9.5 16c0-1.1.5-1.9 1.2-2.6.1.7.5 1.2 1 1.4-.3-1.6-.1-3 .3-4.3z"/></svg>';
    return '<div class="card metric-card streak-card streak-' + lv + '"><div class="metric-label">Day streak</div>' +
      '<div class="streak-row"><div class="metric-value num">' + streak + ' <span class="metric-unit">' + (streak === 1 ? 'day' : 'days') + '</span></div>' + flame + '</div>' +
      '<div class="metric-meta">' + (streak ? 'Learn today to keep it going' : 'Learn today to start one') + '</div></div>';
  }

  function metric(label, value, unit, meta) {
    return '<div class="card metric-card"><div class="metric-label">' + label + '</div>' +
      '<div class="metric-value num">' + value + (unit ? ' <span class="metric-unit">' + unit + '</span>' : '') + '</div>' +
      '<div class="metric-meta">' + meta + '</div></div>';
  }

  // ---------- flashcards ----------

  function buildDeck() {
    const c = state.cards;
    let pool = wordsFor(c.topic);
    if (c.hideKnown) pool = pool.filter(function (w) { return !state.progress.known[w.id]; });
    c.deck = shuffle(pool);
    c.i = 0;
    c.flipped = false;
    c.built = true;
  }

  function renderCards() {
    const c = state.cards;
    if (!c.built) buildDeck();
    let html = '<div class="toolbar">' +
      '<div class="form-group"><label for="cards-topic">Topic</label><select id="cards-topic" data-change="cards-topic">' + topicOptions(c.topic) + '</select></div>' +
      '<label class="check"><input id="cards-hide" type="checkbox" data-change="cards-hide"' + (c.hideKnown ? ' checked' : '') + '> Hide words I know</label>' +
    '</div>';

    if (!c.deck.length) {
      return html + '<div class="chart-container empty-state"><h3>You know every word here</h3><p>Pick another topic, or untick “Hide words I know” to practise them again.</p></div>';
    }
    if (c.i >= c.deck.length) {
      return html + '<div class="chart-container empty-state"><h3>Deck finished</h3><p>You went through all ' + c.deck.length + ' cards. Shuffle them to go again.</p><button data-action="cards-restart">Shuffle and restart</button></div>';
    }

    const w = c.deck[c.i];
    const st = statusOf(w);
    html += '<div class="deck-meta"><span class="num">Card ' + (c.i + 1) + ' of ' + c.deck.length + '</span><span class="status-badge ' + st.cls + '">' + st.label + '</span></div>' +
      '<div class="bar thin"><div class="bar-fill" style="width:' + Math.round(c.i / c.deck.length * 100) + '%"></div></div>' +
      '<button class="flashcard' + (c.flipped ? ' flipped' : '') + '" data-action="cards-flip" aria-label="Flip card">' +
        (c.flipped
          ? '<span class="fc-word small-word">' + esc(w.w) + '</span>' +
            '<span class="fc-def">' + esc(w.def) + '</span>' +
            '<span class="fc-de">German: ' + esc(w.de) + '</span>' +
            '<span class="fc-ex">“' + esc(w.ex) + '”</span>'
          : '<span class="fc-topic">' + topicName(w.topic) + '</span>' +
            '<span class="fc-word">' + esc(w.w) + '</span>' +
            '<span class="pos">' + esc(w.pos) + '</span>' +
            '<span class="fc-hint">Tap to see the meaning</span>') +
      '</button>' +
      '<div class="button-group">' +
        '<button class="btn-secondary" data-action="cards-learning">Still learning</button>' +
        '<button class="btn-success" data-action="cards-known">I know it</button>' +
      '</div>';
    return html;
  }

  function cardAnswer(knowIt) {
    const c = state.cards;
    const w = c.deck[c.i];
    const p = state.progress;
    if (knowIt) {
      if (!p.known[w.id]) p.xp += 5;
      p.known[w.id] = true;
      delete p.learning[w.id];
    } else {
      p.learning[w.id] = true;
      delete p.known[w.id];
    }
    touch();
    commit();
    c.i += 1;
    c.flipped = false;
    render();
  }

  // ---------- quiz ----------

  function makeQuestion(w, pool) {
    const types = ['def', 'de'];
    if (gapRegex(w).test(w.ex)) types.push('gap', 'gap');
    const type = types[Math.floor(Math.random() * types.length)];
    let prompt;
    if (type === 'def') prompt = 'Which word means <em>“' + esc(w.def) + '”</em>?';
    else if (type === 'de') prompt = 'What is the English word for <em>“' + esc(w.de) + '”</em>?';
    else prompt = 'Fill the gap: <em>“' + esc(w.ex.replace(gapRegex(w), '_____')) + '”</em>';
    const others = shuffle(pool.filter(function (x) { return x.id !== w.id; })).slice(0, 3);
    return { word: w, type: type, prompt: prompt, options: shuffle([w].concat(others)), picked: null };
  }

  function startQuiz() {
    const pool = wordsFor(state.quizTopic);
    const picks = shuffle(pool).slice(0, QUIZ_LENGTH);
    state.quiz = {
      topic: state.quizTopic,
      qs: picks.map(function (w) { return makeQuestion(w, pool); }),
      i: 0,
      score: 0,
      done: false
    };
    render();
  }

  function renderQuiz() {
    const z = state.quiz;
    if (!z) {
      return '<div class="form-section quiz-start"><h3>Short quiz</h3>' +
        '<p class="muted">' + QUIZ_LENGTH + ' quick questions: meanings, gap sentences and German translations. You get 10 XP for every right answer.</p>' +
        '<div class="form-group"><label for="quiz-topic">Topic</label><select id="quiz-topic" data-change="quiz-topic">' + topicOptions(state.quizTopic) + '</select></div>' +
        '<button data-action="quiz-start">Start quiz</button></div>';
    }

    if (z.done) {
      const wrong = z.qs.filter(function (q) { return q.options[q.picked].id !== q.word.id; });
      const pct = Math.round(z.score / z.qs.length * 100);
      const msg = pct === 100 ? 'Perfect score!' : pct >= 70 ? 'Great work!' : pct >= 40 ? 'Good effort. Keep practising.' : 'Keep going. Try the flashcards first.';
      return '<div class="form-section quiz-result"><div class="metric-label">' + topicName(z.topic) + '</div>' +
        '<div class="result-score num">' + z.score + ' / ' + z.qs.length + '</div>' +
        '<p>' + msg + ' You earned <strong>' + (z.score * 10) + ' XP</strong>.</p>' +
        (wrong.length ? '<div class="chart-title">Words to review</div>' + wrong.map(function (q) {
          return '<div class="list-item"><div><strong>' + esc(q.word.w) + '</strong><br><span class="muted small">' + esc(q.word.def) + ' · ' + esc(q.word.de) + '</span></div></div>';
        }).join('') : '') +
        '<div class="button-group"><button data-action="quiz-start">Try another quiz</button><button class="btn-secondary" data-action="quiz-reset">Change topic</button></div></div>';
    }

    const q = z.qs[z.i];
    const answered = q.picked !== null;
    return '<div class="deck-meta"><span class="num">Question ' + (z.i + 1) + ' of ' + z.qs.length + '</span><span class="num">Score: ' + z.score + '</span></div>' +
      '<div class="bar thin"><div class="bar-fill" style="width:' + Math.round(z.i / z.qs.length * 100) + '%"></div></div>' +
      '<div class="form-section"><div class="quiz-prompt">' + q.prompt + '</div>' +
      '<div class="options">' + q.options.map(function (o, idx) {
        let cls = 'option';
        if (answered) {
          if (o.id === q.word.id) cls += ' correct';
          else if (idx === q.picked) cls += ' wrong';
        }
        return '<button class="' + cls + '" data-action="quiz-pick" data-idx="' + idx + '"' + (answered ? ' disabled' : '') + '>' + esc(o.w) + '</button>';
      }).join('') + '</div>' +
      (answered
        ? '<div class="feedback ' + (q.options[q.picked].id === q.word.id ? 'good' : 'bad') + '">' +
            (q.options[q.picked].id === q.word.id ? 'Correct!' : 'Not quite. The answer is <strong>' + esc(q.word.w) + '</strong>.') +
            ' <span class="muted">“' + esc(q.word.ex) + '”</span></div>' +
          '<div class="button-group"><button data-action="quiz-next">' + (z.i + 1 < z.qs.length ? 'Next question' : 'See result') + '</button></div>'
        : '') +
      '</div>';
  }

  function quizPick(idx) {
    const z = state.quiz;
    const q = z.qs[z.i];
    if (q.picked !== null) return;
    q.picked = idx;
    if (q.options[idx].id === q.word.id) z.score += 1;
    render();
  }

  function quizNext() {
    const z = state.quiz;
    z.i += 1;
    if (z.i >= z.qs.length) {
      z.done = true;
      const p = state.progress;
      p.quizzes.push({ date: dayKey(), topic: z.topic, score: z.score, total: z.qs.length });
      p.quizzes = p.quizzes.slice(-50);
      p.xp += z.score * 10;
      touch();
      commit();
    }
    render();
  }

  // ---------- word list ----------

  function renderWords() {
    const l = state.list;
    return '<div class="toolbar">' +
      '<div class="form-group grow"><label for="list-q">Search</label><input id="list-q" type="search" data-input="list-q" placeholder="Search English or German…" value="' + esc(l.q) + '"></div>' +
      '<div class="form-group"><label for="list-topic">Topic</label><select id="list-topic" data-change="list-topic">' + topicOptions(l.topic) + '</select></div>' +
    '</div><div class="chart-container" id="list-body">' + renderWordRows() + '</div>';
  }

  function renderWordRows() {
    const l = state.list;
    const q = l.q.trim().toLowerCase();
    const rows = wordsFor(l.topic).filter(function (w) {
      return !q || w.w.toLowerCase().includes(q) || w.de.toLowerCase().includes(q) || w.def.toLowerCase().includes(q);
    });
    if (!rows.length) return '<div class="empty-state"><h3>No words found</h3><p>Try a different search or topic.</p></div>';
    return '<div class="muted small list-hint">' + rows.length + ' words · tap a badge to change its status</div>' +
      rows.map(function (w) {
        const st = statusOf(w);
        return '<div class="list-item word-row"><div class="word-text"><strong>' + esc(w.w) + '</strong> <span class="pos">' + esc(w.pos) + '</span><br>' +
          '<span class="small">' + esc(w.def) + '</span><br><span class="muted small">German: ' + esc(w.de) + '</span></div>' +
          '<button class="status-badge ' + st.cls + '" data-action="word-cycle" data-id="' + w.id + '" aria-label="Change status of ' + esc(w.w) + '">' + st.label + '</button></div>';
      }).join('');
  }

  function cycleWord(id) {
    const p = state.progress;
    if (p.known[id]) {
      delete p.known[id];
    } else if (p.learning[id]) {
      delete p.learning[id];
      p.known[id] = true;
      p.xp += 5;
    } else {
      p.learning[id] = true;
    }
    touch();
    commit();
    document.getElementById('list-body').innerHTML = renderWordRows();
  }

  // ---------- main render ----------

  function render() {
    renderHeader();
    const main = document.getElementById('main');

    if (Store.online && !Store.user) {
      main.innerHTML = renderAuth();
      return;
    }
    if (state.loadError) {
      main.innerHTML = '<div class="alert error">' + esc(state.loadError) + '</div>';
      return;
    }
    if (!state.progress) {
      main.innerHTML = '<p class="muted">Loading…</p>';
      return;
    }

    let html = '';
    if (!Store.online) {
      html += '<div class="alert warning">Demo mode: your progress is saved on this device only. To turn on accounts, add your Supabase keys in <code>js/config.js</code> (see README).</div>';
    }
    html += renderNav();

    if (state.tab === 'overview') html += renderOverview();
    else if (state.tab === 'cards') html += renderCards();
    else if (state.tab === 'quiz') html += renderQuiz();
    else if (state.tab === 'party') html += renderParty();
    else html += renderWords();

    main.innerHTML = html;
  }

  // ---------- start tiles (everything reachable from the main tab) ----------

  /* Always-visible navigation: a segmented bar on wide screens, an Apple-style tab bar at the bottom on phones */
  function renderNav() {
    return '<nav class="tab-nav" aria-label="Sections">' + TABS.map(function (t) {
      const on = t.id === state.tab;
      return '<button class="tab-nav-item' + (on ? ' active' : '') + '" data-action="tab" data-tab="' + t.id + '"' + (on ? ' aria-current="page"' : '') + '>' +
        icon(t.icon) + '<span>' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  // ---------- start tiles (everything reachable from the main tab) ----------

  function renderStartTiles() {
    return '<div class="start-tiles">' + TABS.filter(function (t) { return t.id !== 'overview'; }).map(function (t) {
      const act = 'data-action="tab" data-tab="' + t.id + '"';
      return '<button class="start-tile" ' + act + '><span class="start-ico">' + icon(t.icon, 26) + '</span>' +
        '<span class="start-name">' + t.label + '</span><span class="start-desc">' + t.desc + '</span></button>';
    }).join('') + '</div>';
  }

  // ---------- party game ----------
  // Word Party lives in game/index.html (its own full-screen page, works offline).

  /* small pictures for the game tiles (inline SVG, no image files) */
  const GAME_ART = {
    golf: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#5E8D47"/><rect x="40" width="40" height="80" fill="#000" opacity=".05"/>' +
      '<circle cx="86" cy="30" r="15" fill="#F2F2F7"/><circle cx="34" cy="58" r="9" fill="#000" opacity=".25"/><circle cx="32" cy="55" r="8" fill="#fff"/>' +
      '<path d="M32 55 Q 55 10 86 30" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/><circle cx="86" cy="30" r="17" fill="none" stroke="#FF3B30" stroke-width="2.5"/></svg>',
    sling: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#B59A73"/><circle cx="20" cy="18" r="3" fill="#8E8378"/><circle cx="98" cy="66" r="2.5" fill="#756B60"/>' +
      '<path d="M44 74 L44 52 L32 36 M44 52 L56 36" fill="none" stroke="#6B4A2B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M32 36 L40 50 L56 36" fill="none" stroke="#007AFF" stroke-width="2.5"/><circle cx="40" cy="50" r="5" fill="#8E8378"/>' +
      '<path d="M58 30 L94 14" stroke="#fff" stroke-width="2" stroke-dasharray="2 5" stroke-linecap="round"/><circle cx="96" cy="20" r="13" fill="#F2F2F7"/></svg>',
    kahoot: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#B88B5E"/>' +
      '<rect x="14" y="12" width="44" height="26" rx="7" fill="#FF3B30"/><rect x="62" y="12" width="44" height="26" rx="7" fill="#007AFF"/>' +
      '<rect x="14" y="42" width="44" height="26" rx="7" fill="#FFCC00"/><rect x="62" y="42" width="44" height="26" rx="7" fill="#34C759"/>' +
      '<path d="M30 25 l6 -8 l6 8 z" fill="#fff"/><circle cx="84" cy="25" r="5" fill="#fff"/><rect x="31" y="50" width="10" height="10" fill="#1C1C1E"/><path d="M84 47 l2.5 5 5 .7 -3.7 3.5 .9 5 -4.7 -2.4 -4.7 2.4 .9 -5 -3.7 -3.5 5 -.7z" fill="#fff"/></svg>',
    cars: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#47484B"/><path d="M60 0 V80 M0 40 H120" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-dasharray="10 9"/>' +
      '<rect x="34" y="4" width="52" height="11" rx="5" fill="#F2F2F7"/><g transform="rotate(-30 56 50)"><rect x="40" y="42" width="32" height="18" rx="6" fill="#FF3B30"/><rect x="60" y="45" width="7" height="12" rx="2" fill="#fff" opacity=".75"/></g>' +
      '<g transform="rotate(20 88 60)"><rect x="76" y="53" width="26" height="14" rx="5" fill="#007AFF"/></g></svg>',
    mystery: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#C8B79A"/>' +
      '<rect x="14" y="14" width="34" height="26" rx="2" fill="#fff" transform="rotate(-4 31 27)"/><rect x="70" y="40" width="36" height="28" rx="2" fill="#FFF3C4" transform="rotate(3 88 54)"/>' +
      '<path d="M31 18 Q 60 60 88 44" fill="none" stroke="#D70015" stroke-width="2"/><circle cx="31" cy="18" r="3.5" fill="#D70015"/><circle cx="88" cy="44" r="3.5" fill="#D70015"/>' +
      '<circle cx="62" cy="30" r="11" fill="none" stroke="#1C1C1E" stroke-width="4"/><path d="M70 38 l10 10" stroke="#1C1C1E" stroke-width="5" stroke-linecap="round"/></svg>',
    dungeon: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#2B2A38"/><rect y="46" width="120" height="34" fill="#4B4A5C"/>' +
      '<path d="M44 46V26a16 16 0 0 1 32 0v20z" fill="#7A4A22"/><circle cx="60" cy="34" r="5" fill="none" stroke="#7FDBFF" stroke-width="2"/>' +
      '<rect x="18" y="58" width="22" height="14" rx="3" fill="#7A4A8C"/><rect x="18" y="62" width="22" height="2.5" fill="#F2C14E"/>' +
      '<circle cx="92" cy="54" r="8" fill="#ECE6D6"/><rect x="86" y="61" width="12" height="11" rx="3" fill="#ECE6D6"/><circle cx="89" cy="53" r="2" fill="#2C2C3A"/><circle cx="95" cy="53" r="2" fill="#2C2C3A"/>' +
      '<path d="M104 30l-12 12" stroke="#C9CED6" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="18" r="4" fill="#FF9F0A"/></svg>',
    island: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#2E8FD0"/><ellipse cx="60" cy="58" rx="44" ry="13" fill="#F3D7A0"/>' +
      '<path d="M58 58c-2-14 0-26 6-34" stroke="#9C6B3F" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M64 24c-10-6-20-3-26 4M64 24c8-8 18-8 26-3M64 24c10 0 16 6 18 12M64 24c-9 3-13 9-13 16" stroke="#4FB257" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<circle cx="96" cy="18" r="7" fill="#FFD23F"/><path d="M14 66 q8 -4 16 0 M86 70 q8 -4 16 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    lastcity: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#F6B26B"/><circle cx="92" cy="22" r="10" fill="#FFE08A"/>' +
      '<path d="M0 80V50h14V34h12v16h8V24h18v56zM56 80V40h14V28h16v20h10V36h24v44z" fill="#2C3E50"/>' +
      '<g fill="#FFD60A"><rect x="18" y="40" width="4" height="5"/><rect x="40" y="32" width="4" height="5"/><rect x="74" y="36" width="4" height="5"/><rect x="104" y="46" width="4" height="5"/></g>' +
      '<rect x="0" y="66" width="120" height="14" fill="#4A5160"/><circle cx="44" cy="60" r="6" fill="#9CCC65"/><rect x="39" y="65" width="10" height="9" rx="3" fill="#5E81AC"/>' +
      '<circle cx="72" cy="60" r="6" fill="#E8B98D"/><rect x="67" y="65" width="10" height="9" rx="3" fill="#007AFF"/></svg>',
    temple: '<svg viewBox="0 0 120 80" aria-hidden="true"><rect width="120" height="80" rx="14" fill="#6EC6F0"/><path d="M0 52 Q30 38 60 50 T120 46 V80 H0z" fill="#3F8F5A"/>' +
      '<g fill="#A88B63"><rect x="34" y="48" width="52" height="8"/><rect x="40" y="40" width="40" height="8"/><rect x="46" y="32" width="28" height="8"/><rect x="52" y="24" width="16" height="8"/></g>' +
      '<path d="M55 56v-8a5 5 0 0 1 10 0v8z" fill="#2B1B12"/><rect y="64" width="120" height="16" fill="#8E8B7A"/><rect y="62" width="120" height="3" fill="#5DBB3F"/>' +
      '<rect x="88" y="54" width="16" height="10" rx="2" fill="#7A4E2D"/><rect x="88" y="57" width="16" height="2" fill="#FFCC00"/><circle cx="96" cy="50" r="6" fill="#FFD60A" opacity=".35"/></svg>'
  };

  /* Party tab: one tile per game, a tap starts that game straight away */
  function renderParty() {
    const games = [['golf', 'Golf'], ['sling', 'Slingshot'], ['kahoot', 'Quiz'], ['cars', 'Car Rumble'], ['mystery', 'Mystery Files'], ['dungeon', 'Dungeon Explorer'], ['island', 'Lost Island'], ['lastcity', 'Last City'], ['temple', 'Treasure Hunter']];
    return '<div class="game-tiles">' + games.map(function (g) {
      return '<button class="game-tile" data-action="open-game" data-game="' + g[0] + '">' +
        '<span class="game-art">' + GAME_ART[g[0]] + '</span><span class="game-name">' + g[1] + '</span></button>';
    }).join('') + '</div>';
  }

  // ---------- events ----------

  const actions = {
    'toggle-menu': function (el) {
      state.menu = state.menu === el.dataset.menu ? null : el.dataset.menu;
      render();
    },
    tab: function (el) {
      state.menu = null;
      state.tab = el.dataset.tab;
      try { history.replaceState(null, '', '#' + state.tab); } catch (e) { /* ignore */ }
      if (state.tab === 'overview') loadBoard();
      render();
      window.scrollTo(0, 0);
    },
    'auth-mode': function (el) { state.auth.mode = el.dataset.mode; state.auth.msg = ''; render(); },
    signout: async function () {
      state.menu = null;
      await Store.signOut();
      state.progress = null; state.quiz = null; state.board = null; state.cards.deck = []; state.cards.built = false;
      state.auth = { mode: 'signin', msg: '', msgType: 'error', busy: false };
      render();
    },
    'cards-flip': function () { state.cards.flipped = !state.cards.flipped; render(); },
    'cards-known': function () { cardAnswer(true); },
    'cards-learning': function () { cardAnswer(false); },
    'cards-restart': function () { buildDeck(); render(); },
    'quiz-start': startQuiz,
    'quiz-reset': function () { state.quiz = null; render(); },
    'quiz-pick': function (el) { quizPick(Number(el.dataset.idx)); },
    'quiz-next': quizNext,
    'word-cycle': function (el) { cycleWord(el.dataset.id); },
    'open-game': function (el) {
      const g = el && el.dataset.game;
      // games with their own folder in games/; the others are Word Party games in game/
      const own = { mystery: 'games/mystery-files/', dungeon: 'games/dungeon-explorer/', island: 'games/lost-island/', lastcity: 'games/last-city/', temple: 'games/treasure-hunter/' };
      window.location.href = own[g] || ('game/' + (g ? '?game=' + g : ''));
    }
  };

  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-action]');
    if (el && actions[el.dataset.action]) { actions[el.dataset.action](el); return; }
    // A click anywhere outside an open menu closes it.
    if (state.menu && !e.target.closest('.menu')) { state.menu = null; render(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.menu) { state.menu = null; render(); }
  });

  document.addEventListener('change', function (e) {
    const key = e.target.dataset.change;
    if (key === 'cards-topic') { state.cards.topic = e.target.value; buildDeck(); render(); }
    if (key === 'cards-hide') { state.cards.hideKnown = e.target.checked; buildDeck(); render(); }
    if (key === 'quiz-topic') { state.quizTopic = e.target.value; }
    if (key === 'list-topic') { state.list.topic = e.target.value; document.getElementById('list-body').innerHTML = renderWordRows(); }
  });

  document.addEventListener('input', function (e) {
    if (e.target.dataset.input === 'list-q') {
      state.list.q = e.target.value;
      document.getElementById('list-body').innerHTML = renderWordRows();
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id === 'auth-form') { e.preventDefault(); submitAuth(); }
  });

  Store.setSaveErrorHandler(function () {
    toast('Could not save your progress. Check your internet connection.', 'error');
  });

  // ---------- start ----------

  async function boot() {
    render();
    if (Store.online) {
      try { await Store.getSession(); } catch (e) { /* show sign-in */ }
      if (Store.user) { await afterLogin(); } else { render(); }
    } else {
      state.progress = await Store.load();
      render();
    }
  }

  boot();
})();
