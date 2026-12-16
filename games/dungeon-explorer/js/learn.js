// Picks words and builds the English challenges.
// Uses the app's word list (window.WORDS) and the shared progress:
//   progress.known / progress.learning  (same as Flashcards)
//   progress.wordStats[id] = { r: right, w: wrong, t: last seen ms } (shared by all EEasy games)
// Words the player has not mastered, and words with mistakes, come up much more often.

DX.Learn = (function () {
  let P = null;
  let GS = {}; // grammar results, kept in this game's own save
  const recent = [];
  const recentGrammar = [];

  function init(progress, save) {
    P = progress;
    GS = save.grammar || (save.grammar = {});
    P.known = P.known || {};
    P.learning = P.learning || {};
    P.wordStats = P.wordStats || {};
  }

  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function weighted(items, weightFn) {
    let sum = 0;
    const ws = items.map(function (it) { const w = Math.max(0.01, weightFn(it)); sum += w; return w; });
    let r = Math.random() * sum;
    for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
    return items[items.length - 1];
  }

  function stat(id) { return P.wordStats[id] || { r: 0, w: 0, t: 0 }; }

  // How much a word needs practice: learning words and mistakes first, known words rarely.
  function need(w) {
    const s = stat(w.id);
    let x = P.known[w.id] ? 0.6 : P.learning[w.id] ? 4 : 2.2;
    x += Math.max(0, s.w - s.r * 0.5) * 1.6;
    if (s.t && Date.now() - s.t > 3 * 864e5 && s.w > 0) x += 1.5; // old mistakes come back
    if (recent.indexOf(w.id) >= 0) x *= 0.03;
    return x;
  }

  function remember(id) {
    recent.push(id);
    if (recent.length > 12) recent.shift();
  }

  function pickWord(filter) {
    const pool = window.WORDS.filter(filter || function () { return true; });
    const w = weighted(pool, need);
    remember(w.id);
    return w;
  }

  // Wrong answers that make sense: same part of speech, prefer the same topic, never the same meaning.
  function distractors(w, n, key) {
    const used = {}; used[w[key].toLowerCase()] = true;
    const out = [];
    function take(list) {
      shuffle(list).forEach(function (x) {
        const v = x[key].toLowerCase();
        if (out.length >= n || used[v] || x.id === w.id) return;
        used[v] = true; out.push(x);
      });
    }
    const all = window.WORDS;
    take(all.filter(function (x) { return x.pos === w.pos && x.topic === w.topic; }));
    take(all.filter(function (x) { return x.pos === w.pos; }));
    take(all);
    return out.slice(0, n);
  }

  function gapRegex(w) {
    return new RegExp('\\b' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
  }

  function choice(correct, wrongs) {
    const opts = shuffle([correct].concat(wrongs));
    return { options: opts, answer: opts.indexOf(correct) };
  }

  // type: en_de | de_en | gap | def | grammar | order
  function question(type, nOptions, level) {
    nOptions = nOptions || 4;
    let w;
    if (type === 'grammar') return grammarQ(nOptions, level || 1);
    if (type === 'gap') {
      w = pickWord(function (x) { return gapRegex(x).test(x.ex); });
      const c = choice(w.w, distractors(w, nOptions - 1, 'w').map(function (x) { return x.w; }));
      return Object.assign({ type: type, word: w, title: 'Complete the sentence', prompt: w.ex.replace(gapRegex(w), '_____'), hint: w.de,
        explain: w.ex }, c);
    }
    if (type === 'order') {
      w = pickWord(function (x) { const n = x.ex.split(' ').length; return n >= 4 && n <= 9; });
      const tokens = w.ex.split(' ');
      let mixed = shuffle(tokens);
      for (let i = 0; i < 5 && mixed.join(' ') === tokens.join(' '); i++) mixed = shuffle(tokens);
      return { type: type, word: w, title: 'Put the words in the right order', prompt: 'Tap the words to build the sentence.', tokens: tokens, mixed: mixed, explain: w.ex, hint: w.w + ' = ' + w.de };
    }
    w = pickWord();
    if (type === 'de_en') {
      const c = choice(w.w, distractors(w, nOptions - 1, 'w').map(function (x) { return x.w; }));
      return Object.assign({ type: type, word: w, title: 'What is this in English?', prompt: w.de, explain: w.de + ' = ' + w.w }, c);
    }
    if (type === 'def') {
      const c = choice(w.w, distractors(w, nOptions - 1, 'w').map(function (x) { return x.w; }));
      return Object.assign({ type: type, word: w, title: 'Which word matches?', prompt: w.def, explain: w.w + ': ' + w.def }, c);
    }
    // en_de (default): the monster shows an English word
    const c = choice(w.de, distractors(w, nOptions - 1, 'de').map(function (x) { return x.de; }));
    return Object.assign({ type: 'en_de', word: w, title: 'Translate to attack', prompt: w.w, explain: w.w + ' = ' + w.de + '. ' + w.ex }, c);
  }

  function grammarQ(nOptions, level) {
    const G = DX.GRAMMAR;
    const g = GS;
    const idxs = G.map(function (_, i) { return i; }).filter(function (i) { return G[i].lvl <= level + 1; });
    const i = weighted(idxs, function (k) {
      const s = g[k] || { r: 0, w: 0 };
      let x = 1 + Math.max(0, s.w - s.r * 0.5) * 1.5 + (G[k].lvl === level ? 1 : 0);
      if (recentGrammar.indexOf(k) >= 0) x *= 0.03;
      return x;
    });
    recentGrammar.push(i); if (recentGrammar.length > 8) recentGrammar.shift();
    const item = G[i];
    const c = choice(item.o[0], shuffle(item.o.slice(1)).slice(0, nOptions - 1));
    return Object.assign({ type: 'grammar', gi: i, title: 'Grammar', prompt: item.q, explain: item.q.replace('___', item.o[0]) + ' ' + item.tip }, c);
  }

  // Saves the result. Returns { mastered: true } when a word just became "known".
  function record(q, correct) {
    if (q.type === 'grammar') {
      const s = GS[q.gi] || (GS[q.gi] = { r: 0, w: 0 });
      if (correct) s.r += 1; else s.w += 1;
      return {};
    }
    const w = q.word;
    if (!w) return {};
    const s = P.wordStats[w.id] || (P.wordStats[w.id] = { r: 0, w: 0, t: 0 });
    s.t = Date.now();
    if (correct) s.r += 1; else s.w += 1;
    if (!correct) {
      P.learning[w.id] = true;
      delete P.known[w.id];
      return {};
    }
    if (!P.known[w.id] && s.r >= s.w + 3) {
      P.known[w.id] = true;
      delete P.learning[w.id];
      P.xp = (P.xp || 0) + 5; // same reward as "I know it" in Flashcards
      return { mastered: true };
    }
    return {};
  }

  function hardestWords(n) {
    return window.WORDS.filter(function (w) { const s = stat(w.id); return s.w > 0; })
      .sort(function (a, b) { const sa = stat(a.id), sb = stat(b.id); return (sb.w - sb.r * 0.5) - (sa.w - sa.r * 0.5); })
      .slice(0, n);
  }

  return { init: init, question: question, record: record, hardestWords: hardestWords, shuffle: shuffle, stat: stat };
})();
