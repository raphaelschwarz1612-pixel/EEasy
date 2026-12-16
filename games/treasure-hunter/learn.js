// Treasure Hunter: English challenges.
// Words come from the EEasy word list (js/vocab.js). Words the player has not mastered yet,
// words they got wrong before and words they are still learning come up more often.
// Results are written into the shared progress object:
//   progress.wordStats[wordId] = { r: right answers, w: wrong answers, t: last seen (ms) }
//   progress.learning / progress.known (same as Flashcards and the Word list).

window.THLearn = (function () {
  const WORDS = window.WORDS || [];

  // ---------- grammar bank (rune stones that switch off traps) ----------
  // tier 1 = B1 basics, 2 = B1+, 3 = B2
  const GRAMMAR = [
    { t: 1, q: 'The explorers ___ the temple in 1923.', a: 'discovered', o: ['discovered', 'have discovered', 'discover', 'were discover'], why: 'Past simple for a finished action at a known time ("in 1923").' },
    { t: 1, q: 'Look! The torch ___ on the wall.', a: 'is burning', o: ['is burning', 'burns', 'burned', 'burning'], why: 'Present continuous for something happening right now ("Look!").' },
    { t: 1, q: 'This tunnel is ___ than the last one.', a: 'darker', o: ['darker', 'more dark', 'darkest', 'the darker'], why: 'Short adjectives make the comparative with -er: dark → darker.' },
    { t: 1, q: 'It is the ___ room in the whole temple.', a: 'biggest', o: ['biggest', 'bigger', 'most big', 'more bigger'], why: 'Superlative of a short adjective: big → the biggest (double the g).' },
    { t: 1, q: 'There ___ three golden statues in the hall.', a: 'are', o: ['are', 'is', 'be', 'has'], why: '"There are" with a plural noun (three statues).' },
    { t: 1, q: 'The key is ___ the box under the table.', a: 'in', o: ['in', 'at', 'on', 'of'], why: 'Use "in" for something inside a container.' },
    { t: 1, q: 'We ___ go inside. It is too dangerous.', a: "mustn't", o: ["mustn't", "don't have to", "needn't", "can"], why: '"Mustn\'t" means it is not allowed or a bad idea. "Don\'t have to" only means it is not necessary.' },
    { t: 1, q: 'She ___ in the jungle for two weeks last year.', a: 'stayed', o: ['stayed', 'has stayed', 'stays', 'is staying'], why: 'Past simple with a finished time ("last year").' },
    { t: 1, q: 'I can see ___ old map on the floor.', a: 'an', o: ['an', 'a', 'the a', 'some'], why: '"An" before a vowel sound: an old map.' },
    { t: 1, q: 'The professor ___ like snakes.', a: "doesn't", o: ["doesn't", "don't", "isn't", "not"], why: 'Present simple negative with he/she/it: doesn\'t + verb.' },
    { t: 1, q: 'How ___ coins did you find?', a: 'many', o: ['many', 'much', 'lot', 'more of'], why: '"How many" for things you can count (coins).' },
    { t: 1, q: 'The stairs go ___ to the cave.', a: 'down', o: ['down', 'under', 'below of', 'low'], why: '"Go down" describes moving to a lower place.' },
    { t: 2, q: 'We ___ the treasure yet.', a: "haven't found", o: ["haven't found", "didn't find", "don't find", "hadn't find"], why: 'Present perfect with "yet": the search is still going on.' },
    { t: 2, q: 'If you step on that stone, the trap ___.', a: 'will open', o: ['will open', 'would open', 'opens will', 'opened'], why: 'First conditional: if + present, will + verb (a real possibility).' },
    { t: 2, q: 'The temple ___ by an ancient people 2,000 years ago.', a: 'was built', o: ['was built', 'built', 'has built', 'is building'], why: 'Passive in the past: was/were + past participle. The temple did not build anything itself.' },
    { t: 2, q: 'I ___ explore caves when I was a child.', a: 'used to', o: ['used to', 'use to', 'was used to', 'am used to'], why: '"Used to + verb" for a past habit that is not true any more.' },
    { t: 2, q: 'She has been in the temple ___ three hours.', a: 'for', o: ['for', 'since', 'during', 'from'], why: '"For" + a length of time. "Since" + a starting point (since 9 o\'clock).' },
    { t: 2, q: 'The statue ___ we saw yesterday was made of gold.', a: 'that', o: ['that', 'who', 'what', 'where'], why: 'Relative pronoun "that" or "which" for things. "Who" is for people.' },
    { t: 2, q: 'You ___ touch the walls. They could be poisonous.', a: "shouldn't", o: ["shouldn't", "needn't", "don't must", "couldn't to"], why: '"Shouldn\'t" gives advice not to do something.' },
    { t: 2, q: 'The old bridge is not strong ___ to carry us both.', a: 'enough', o: ['enough', 'too', 'very', 'so'], why: 'Adjective + enough: strong enough. "Too" goes before the adjective (too weak).' },
    { t: 2, q: 'While we ___ through the tunnel, the lights went out.', a: 'were walking', o: ['were walking', 'walked', 'are walking', 'have walked'], why: 'Past continuous for a longer action that was interrupted by a short one.' },
    { t: 2, q: 'I am looking forward to ___ the treasure.', a: 'seeing', o: ['seeing', 'see', 'saw', 'have seen'], why: 'After "look forward to" we use the -ing form.' },
    { t: 2, q: 'Nobody knows ___ the temple was abandoned.', a: 'why', o: ['why', 'that why', 'for what', 'because'], why: 'Indirect question: "why" + normal word order (the temple was).' },
    { t: 2, q: 'The guide told us ___ quiet in the hall.', a: 'to be', o: ['to be', 'be', 'being', 'that be'], why: 'tell someone + to + verb: told us to be quiet.' },
    { t: 3, q: 'If I ___ the map, I would know where to go.', a: 'had', o: ['had', 'have', 'would have', 'will have'], why: 'Second conditional: if + past simple, would + verb (an unreal situation now).' },
    { t: 3, q: 'By the time we arrived, the thieves ___ the gold.', a: 'had stolen', o: ['had stolen', 'have stolen', 'stole', 'were stealing'], why: 'Past perfect for an action that happened before another past action.' },
    { t: 3, q: 'If they had read the warning, they ___ into the trap.', a: "wouldn't have fallen", o: ["wouldn't have fallen", "won't fall", "didn't fall", "wouldn't fall"], why: 'Third conditional: if + past perfect, would have + past participle (an imagined past).' },
    { t: 3, q: 'The door ___ opened for centuries.', a: "hasn't been", o: ["hasn't been", "didn't be", "wasn't being", "hasn't"], why: 'Present perfect passive: has/have been + past participle, with "for centuries" up to now.' },
    { t: 3, q: 'I wish I ___ a better torch with me.', a: 'had brought', o: ['had brought', 'brought', 'have brought', 'would bring'], why: '"I wish" + past perfect to talk about a past regret.' },
    { t: 3, q: 'The scroll is said ___ over a thousand years old.', a: 'to be', o: ['to be', 'being', 'that it is', 'be'], why: 'Passive reporting structure: is said + to + verb.' },
    { t: 3, q: 'Hardly ___ the chamber when the door closed behind us.', a: 'had we entered', o: ['had we entered', 'we had entered', 'we entered', 'did we entered'], why: 'After "hardly" at the start of a sentence, the word order is inverted: had we entered.' },
    { t: 3, q: 'You ___ have opened that chest. It was a trap!', a: "shouldn't", o: ["shouldn't", "mustn't", "couldn't", "needn't to"], why: '"Shouldn\'t have + past participle" criticises something that already happened.' },
    { t: 3, q: 'The more we explored, the ___ we became.', a: 'more curious', o: ['more curious', 'most curious', 'curiouser', 'much curious'], why: 'The + comparative, the + comparative: the more ..., the more curious.' },
    { t: 3, q: 'She suggested ___ the left tunnel first.', a: 'taking', o: ['taking', 'to take', 'take', 'that taking'], why: '"Suggest" is followed by the -ing form (or "that we take").' },
    { t: 3, q: 'Neither the map ___ the compass was useful in the dark.', a: 'nor', o: ['nor', 'or', 'and', 'neither'], why: '"Neither ... nor" joins two negative ideas.' },
    { t: 3, q: 'It\'s time we ___ back to the camp.', a: 'went', o: ['went', 'go', 'will go', 'have gone'], why: '"It\'s time + past simple" means we should do it now.' }
  ];

  // ---------- reading texts (murals that open secret passages) ----------
  const READING = [
    { t: 1, text: 'The people of the temple were farmers. In the morning they worked in the fields, and in the evening they climbed the stairs to pray to the sun.', q: 'When did the people climb the stairs?', a: 'In the evening', o: ['In the evening', 'In the morning', 'At midnight', 'Only in winter'] },
    { t: 1, text: 'The guards carried long spears and wore masks made of green stone. Only the king was allowed to wear a mask made of gold.', q: 'Who wore a golden mask?', a: 'The king', o: ['The king', 'The guards', 'The farmers', 'Everybody'] },
    { t: 1, text: 'Water was very important here. The builders made small channels in the floor, so rain water could run into a big pool under the temple.', q: 'Where did the rain water go?', a: 'Into a pool under the temple', o: ['Into a pool under the temple', 'Into the fields', 'Into the river', 'Onto the roof'] },
    { t: 2, text: 'Although the temple looks abandoned, the jaguar priests never really left. They hid their library behind a wall and only opened it when the moon was full.', q: 'Why might the library still exist?', a: 'It was hidden behind a wall', o: ['It was hidden behind a wall', 'The priests sold it', 'It was in the jungle', 'It burned down'] },
    { t: 2, text: 'Traders came from the coast with salt and shells. In return, they received cocoa beans, which were so valuable that people used them as money.', q: 'What did people use as money?', a: 'Cocoa beans', o: ['Cocoa beans', 'Salt', 'Shells', 'Gold coins'] },
    { t: 2, text: 'The builders did not use metal tools. Instead, they cut the huge stones with harder stones and moved them on wooden rollers pulled by many workers.', q: 'How were the stones moved?', a: 'On wooden rollers', o: ['On wooden rollers', 'With metal carts', 'By horses', 'On boats'] },
    { t: 2, text: 'A warning was carved above the gate: "Whoever enters with greed will lose their way. Whoever enters with respect will find the hidden path."', q: 'According to the warning, who finds the hidden path?', a: 'People who show respect', o: ['People who show respect', 'People who are greedy', 'Only the priests', 'Nobody'] },
    { t: 3, text: 'Historians once believed the city was destroyed by war. However, recent studies of the soil suggest that a long drought forced the people to leave gradually, generation by generation.', q: 'What do recent studies suggest?', a: 'A drought made people leave slowly', o: ['A drought made people leave slowly', 'A war destroyed the city', 'A flood covered the city', 'The people left in one night'] },
    { t: 3, text: 'The astronomers of the temple tracked the planet Venus so precisely that their calendar was only a few hours off after five hundred years, an accuracy European scholars reached much later.', q: 'What is surprising about their calendar?', a: 'It was extremely accurate', o: ['It was extremely accurate', 'It was based on the sun only', 'Europeans invented it', 'It was wrong by many years'] },
    { t: 3, text: 'Rather than burying their kings in the ground, the priests sealed them inside the walls of the temple, believing the stone would carry their spirits up towards the sky.', q: 'Why were kings sealed inside the walls?', a: 'So their spirits could rise to the sky', o: ['So their spirits could rise to the sky', 'Because the ground was too hard', 'To hide them from thieves', 'Because there was no space'] }
  ];

  const TOPIC_PREF = {
    l1: ['travel', 'environment'],
    l2: ['study', 'life'],
    l3: ['environment', 'health'],
    l4: ['work', 'tech', 'health'],
    l5: ['life', 'travel', 'study']
  };

  let progress = null;
  let levelId = 'l1';
  let difficulty = 'normal';
  const recent = [];          // ids used in this session (avoid repeats)
  const reviewQueue = [];     // { id, due } words answered wrong, come back after a few challenges
  let counter = 0;
  const usedGrammar = new Set();
  const usedReading = new Set();
  const session = { right: 0, wrong: 0, words: {}, mistakes: {} };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function setup(p, level, diff) {
    progress = p;
    levelId = level;
    difficulty = diff || 'normal';
    if (!progress.wordStats || typeof progress.wordStats !== 'object') progress.wordStats = {};
    if (!progress.known) progress.known = {};
    if (!progress.learning) progress.learning = {};
  }

  function tier() { return difficulty === 'easy' ? 1 : difficulty === 'hard' ? 3 : 2; }

  function weightOf(w) {
    const p = progress;
    const st = p.wordStats[w.id];
    let wt = 1;
    if (!p.known[w.id]) wt += 2;
    if (p.learning[w.id]) wt += 3;
    if (st) {
      wt += Math.max(0, st.w - st.r) * 2;
      if (st.r >= 3 && st.w === 0) wt *= 0.5;
    }
    if ((TOPIC_PREF[levelId] || []).indexOf(w.topic) >= 0) wt *= 1.6;
    const ri = recent.indexOf(w.id);
    if (ri >= 0) wt *= ri > recent.length - 12 ? 0.02 : 0.3;
    return wt;
  }

  function pickWord(filter) {
    counter++;
    // A word the player got wrong comes back after a few other challenges.
    for (let i = 0; i < reviewQueue.length; i++) {
      const r = reviewQueue[i];
      const w = WORDS.find(function (x) { return x.id === r.id; });
      if (counter >= r.due && w && (!filter || filter(w))) {
        reviewQueue.splice(i, 1);
        remember(w.id);
        return w;
      }
    }
    const pool = filter ? WORDS.filter(filter) : WORDS;
    const list = pool.length ? pool : WORDS;
    let total = 0;
    const weights = list.map(function (w) { const x = weightOf(w); total += x; return x; });
    let r = Math.random() * total;
    for (let i = 0; i < list.length; i++) {
      r -= weights[i];
      if (r <= 0) { remember(list[i].id); return list[i]; }
    }
    remember(list[list.length - 1].id);
    return list[list.length - 1];
  }

  function remember(id) {
    recent.push(id);
    if (recent.length > 60) recent.shift();
  }

  function distractors(word, n, key) {
    const same = WORDS.filter(function (x) { return x.id !== word.id && x.pos === word.pos && x[key] !== word[key]; });
    const other = WORDS.filter(function (x) { return x.id !== word.id && x.pos !== word.pos && x[key] !== word[key]; });
    const picked = shuffle(same).slice(0, n);
    if (picked.length < n) picked.push.apply(picked, shuffle(other).slice(0, n - picked.length));
    return picked;
  }

  function gapSentence(w) {
    const re = new RegExp('\\b' + w.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    return re.test(w.ex) ? w.ex.replace(re, '_____') : null;
  }

  // ---------- challenge builders ----------
  // Every challenge: { kind, title, prompt, sub, options:[text] | null, answer, input:bool, wordId, explain }

  function vocab(forceFormat) {
    const w = pickWord();
    const t = tier();
    let fmt = forceFormat || (t === 1 ? 'en-de' : t === 2 ? (Math.random() < 0.5 ? 'en-de' : 'def-en') : (Math.random() < 0.5 ? 'type' : 'def-en'));
    const n = t === 1 ? 2 : 3;
    const explain = wordExplain(w);
    if (fmt === 'en-de') {
      const opts = shuffle([w.de].concat(distractors(w, n, 'de').map(function (x) { return x.de; })));
      return { kind: 'vocab', prompt: 'What does "' + w.w + '" mean in German?', sub: w.pos, options: opts, answer: w.de, wordId: w.id, explain: explain };
    }
    if (fmt === 'def-en') {
      const opts = shuffle([w.w].concat(distractors(w, n, 'w').map(function (x) { return x.w; })));
      return { kind: 'vocab', prompt: 'Which word means: "' + w.def + '"?', sub: w.pos, options: opts, answer: w.w, wordId: w.id, explain: explain };
    }
    if (fmt === 'de-en') {
      const opts = shuffle([w.w].concat(distractors(w, n, 'w').map(function (x) { return x.w; })));
      return { kind: 'vocab', prompt: 'Translate into English: "' + w.de + '"', sub: w.pos, options: opts, answer: w.w, wordId: w.id, explain: explain };
    }
    // typed answer
    return { kind: 'vocab', prompt: 'Type the English word for "' + w.de + '"', sub: w.def + ' (' + w.pos + ', starts with "' + w.w.charAt(0) + '")', options: null, input: true, answer: w.w, wordId: w.id, explain: explain };
  }

  function gap() {
    const w = pickWord(function (x) { return !!gapSentence(x); });
    const s = gapSentence(w);
    const explain = wordExplain(w);
    if (tier() === 3 && Math.random() < 0.5) {
      return { kind: 'gap', prompt: s, sub: 'Type the missing word. Hint: "' + w.de + '", starts with "' + w.w.charAt(0) + '"', options: null, input: true, answer: w.w, wordId: w.id, explain: explain };
    }
    const n = tier() === 1 ? 2 : 3;
    const opts = shuffle([w.w].concat(distractors(w, n, 'w').map(function (x) { return x.w; })));
    return { kind: 'gap', prompt: s, sub: 'Choose the word that completes the sentence.', options: opts, answer: w.w, wordId: w.id, explain: explain };
  }

  function order() {
    const w = pickWord(function (x) { const n = x.ex.split(' ').length; return n >= 5 && n <= (tier() === 3 ? 11 : 8); });
    const tokens = w.ex.split(' ');
    let shuffled = shuffle(tokens);
    for (let k = 0; k < 5 && shuffled.join(' ') === tokens.join(' '); k++) shuffled = shuffle(tokens);
    return { kind: 'order', prompt: 'Put the words in the right order.', sub: 'The sentence uses the word "' + w.w + '" (' + w.de + ').', tokens: shuffled, answer: w.ex, wordId: w.id, explain: wordExplain(w) };
  }

  function grammar() {
    const t = tier();
    let pool = GRAMMAR.filter(function (g, i) { return g.t <= t && !usedGrammar.has(i); });
    if (t === 3) { const hi = pool.filter(function (g) { return g.t >= 2; }); if (hi.length) pool = hi; }
    if (!pool.length) { usedGrammar.clear(); pool = GRAMMAR.filter(function (g) { return g.t <= t; }); }
    const g = pool[Math.floor(Math.random() * pool.length)];
    usedGrammar.add(GRAMMAR.indexOf(g));
    let opts = g.o.slice();
    if (t === 1) opts = [g.a].concat(shuffle(g.o.filter(function (x) { return x !== g.a; })).slice(0, 2));
    return { kind: 'grammar', prompt: g.q, sub: 'Choose the correct words to fix the sentence on the rune.', options: shuffle(opts), answer: g.a, explain: { title: 'Grammar tip', lines: [g.q.replace('___', g.a), g.why] } };
  }

  function reading() {
    const t = tier();
    let pool = READING.filter(function (r, i) { return r.t <= t && !usedReading.has(i); });
    if (t === 3) { const hi = pool.filter(function (r) { return r.t >= 2; }); if (hi.length) pool = hi; }
    if (!pool.length) { usedReading.clear(); pool = READING.filter(function (r) { return r.t <= t; }); }
    const r = pool[Math.floor(Math.random() * pool.length)];
    usedReading.add(READING.indexOf(r));
    let opts = r.o.slice();
    if (t === 1) opts = [r.a].concat(shuffle(r.o.filter(function (x) { return x !== r.a; })).slice(0, 2));
    return { kind: 'reading', text: r.text, prompt: r.q, sub: 'Read the carving, then answer.', options: shuffle(opts), answer: r.a, explain: { title: 'Read it again', lines: [r.text, 'Answer: ' + r.a] } };
  }

  function wordExplain(w) {
    return { title: w.w + ' (' + w.pos + ')', lines: ['Meaning: ' + w.def, 'German: ' + w.de, 'Example: ' + w.ex] };
  }

  function normalize(s) {
    return String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
  }

  function check(ch, given) {
    return normalize(given) === normalize(ch.answer);
  }

  // Saves the result for the word. Returns XP earned for mastering a word (+5, same as Flashcards).
  function record(ch, correct) {
    if (correct) session.right++; else session.wrong++;
    if (!ch.wordId) return 0;
    const p = progress;
    const st = p.wordStats[ch.wordId] || { r: 0, w: 0, t: 0 };
    st.t = Date.now();
    session.words[ch.wordId] = true;
    let bonus = 0;
    if (correct) {
      st.r++;
      if (!p.known[ch.wordId] && st.r - st.w >= 3) {
        p.known[ch.wordId] = true;
        delete p.learning[ch.wordId];
        p.xp = (p.xp || 0) + 5;
        bonus = 5;
      }
    } else {
      st.w++;
      session.mistakes[ch.wordId] = true;
      if (!p.known[ch.wordId]) p.learning[ch.wordId] = true;
      reviewQueue.push({ id: ch.wordId, due: counter + 2 + Math.floor(Math.random() * 3) });
    }
    p.wordStats[ch.wordId] = st;
    return bonus;
  }

  function wordById(id) { return WORDS.find(function (w) { return w.id === id; }); }

  function resetSession() {
    session.right = 0; session.wrong = 0; session.words = {}; session.mistakes = {};
  }

  return {
    setup: setup, vocab: vocab, gap: gap, order: order, grammar: grammar, reading: reading,
    check: check, record: record, session: session, resetSession: resetSession, wordById: wordById,
    setDifficulty: function (d) { difficulty = d; },
    _GRAMMAR: GRAMMAR, _READING: READING
  };
})();
