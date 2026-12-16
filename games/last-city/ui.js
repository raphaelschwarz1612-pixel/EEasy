// Last City – screens, HUD, English challenges, controls and start-up.
(function (LC) {
  'use strict';
  const D = LC.D, T = LC.T, G = LC.G, M = LC.Missions;
  const $ = function (s) { return document.querySelector(s); };
  const esc = LC.esc, svg = LC.svg;

  const UI = LC.UI = { nearAction: null, current: null, queue: [], touch: false };

  // ---------- modal windows (one at a time, others wait in a queue) ----------
  UI.modalOpen = function () { return !!UI.current || !!UI.screenOpen; };
  UI.show = function (view) {
    if (UI.current) { UI.queue.push(view); return; }
    UI.current = view;
    const root = $('#modal-root');
    root.innerHTML = '<div class="backdrop"></div><div class="sheet ' + (view.cls || '') + '" role="dialog" aria-modal="true"></div>';
    root.hidden = false;
    view.el = root.querySelector('.sheet');
    if (view.closable !== false) root.querySelector('.backdrop').onclick = function () { UI.close(); };
    view.render(view.el);
    requestAnimationFrame(function () { root.classList.add('open'); });
    LC.Input.clear();
  };
  UI.rerender = function () { if (UI.current) UI.current.render(UI.current.el); };
  UI.close = function (silent) {
    const v = UI.current;
    if (!v) return;
    UI.current = null;
    const root = $('#modal-root');
    root.classList.remove('open');
    root.innerHTML = '';
    root.hidden = true;
    if (v.onClose && !silent) v.onClose();
    if (!UI.current && UI.queue.length) UI.show(UI.queue.shift());
  };
  function head(title, icon, closable) {
    return '<div class="sheet-head">' + (icon ? '<span class="head-ic">' + svg(icon, 20) + '</span>' : '') + '<h2>' + esc(title) + '</h2>' +
      (closable === false ? '' : '<button class="icon-btn" data-close aria-label="Close">' + svg('close', 20) + '</button>') + '</div>';
  }
  function bindClose(el) { el.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = function () { UI.close(); }; }); }

  UI.toast = function (msg, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    const box = $('#toasts');
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(function () { el.classList.add('out'); }, 2800);
    setTimeout(function () { el.remove(); }, 3300);
  };
  UI.banner = function (title, sub) {
    const el = $('#banner');
    el.innerHTML = '<strong>' + esc(title) + '</strong><span>' + esc(sub || '') + '</span>';
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  };
  UI.message = function (title, text, cb) {
    UI.show({ render: function (el) {
      el.innerHTML = head(title, 'flag') + '<p class="body-text">' + LC.highlight(text) + '</p><div class="actions"><button class="btn primary" data-close>OK</button></div>';
      bindClose(el);
    }, onClose: cb });
  };
  UI.confirm = function (title, text, okLabel, cb) {
    UI.show({ render: function (el) {
      el.innerHTML = head(title, 'flag') + '<p class="body-text">' + LC.highlight(text) + '</p><div class="actions"><button class="btn" data-close>Not yet</button><button class="btn primary" data-ok>' + esc(okLabel) + '</button></div>';
      bindClose(el);
      el.querySelector('[data-ok]').onclick = function () { UI.close(true); cb(); };
    } });
  };
  UI.fade = function (cb) {
    const f = $('#fade');
    f.classList.add('on');
    UI.screenOpen = true;
    setTimeout(function () { cb(); f.classList.remove('on'); UI.screenOpen = false; }, 700);
  };

  // ---------- portraits ----------
  function portrait(id) {
    if (id === 'narrator') return '<span class="portrait narrator">' + svg('book', 26) + '</span>';
    if (id === 'radio') return '<span class="portrait radio">' + svg('radio', 26) + '</span>';
    const d = D.NPCS[id];
    if (!d) return '';
    let hair = '';
    if (d.hairStyle === 'long') hair = '<path d="M14 26c0-12 6-18 18-18s18 6 18 18v18h-6V28c-4-4-20-4-24 0v16h-6z" fill="' + d.hair + '"/>';
    else if (d.hairStyle === 'pony') hair = '<path d="M15 27c0-12 6-18 17-18s17 6 17 18c-6-6-28-6-34 0z" fill="' + d.hair + '"/><ellipse cx="51" cy="34" rx="5" ry="11" fill="' + d.hair + '"/>';
    else if (d.hairStyle === 'bun') hair = '<path d="M15 27c0-12 6-18 17-18s17 6 17 18c-6-6-28-6-34 0z" fill="' + d.hair + '"/><circle cx="32" cy="8" r="7" fill="' + d.hair + '"/>';
    else hair = '<path d="M15 26c0-11 6-16 17-16s17 5 17 16c-6-5-28-5-34 0z" fill="' + d.hair + '"/>';
    const cap = d.cap ? '<path d="M14 24c0-10 7-15 18-15s18 5 18 15z" fill="' + d.cap + '"/><rect x="30" y="21" width="24" height="5" rx="2.5" fill="' + d.cap + '"/>' : '';
    return '<span class="portrait"><svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">' +
      '<rect x="12" y="44" width="40" height="24" rx="12" fill="' + d.shirt + '" stroke="rgba(0,0,0,0.1)"/>' +
      '<circle cx="32" cy="30" r="16" fill="' + d.skin + '"/>' + hair + cap +
      '<circle cx="26" cy="32" r="2" fill="#1C1C1E"/><circle cx="38" cy="32" r="2" fill="#1C1C1E"/>' +
      '<path d="M28 38q4 3 8 0" stroke="#1C1C1E" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg></span>';
  }
  function speakerName(line) {
    const id = line[0];
    if (id === 'narrator') return '';
    if (id === 'radio') return 'Radio';
    const d = D.NPCS[id];
    return d.name + (line[2] === 'radio' ? ' (walkie-talkie)' : '');
  }

  // ---------- dialogue ----------
  UI.dialogue = function (lines, cb) {
    if (!lines || !lines.length) { if (cb) cb(); return; }
    let i = 0;
    UI.show({ cls: 'dialogue', closable: false, render: function (el) {
      const line = lines[i];
      const name = speakerName(line);
      el.innerHTML = '<div class="dlg">' + portrait(line[2] === 'radio' && line[0] !== 'radio' ? line[0] : line[0]) +
        '<div class="dlg-body">' + (name ? '<div class="dlg-name">' + esc(name) + '</div>' : '') +
        '<p class="dlg-text' + (line[0] === 'narrator' ? ' narr' : '') + '">' + LC.highlight(line[1]) + '</p>' +
        '<div class="dlg-foot"><span class="dlg-hint">Tap a blue word to see what it means.</span><button class="btn primary" data-next>' + (i < lines.length - 1 ? 'Next' : 'Continue') + '</button></div></div></div>';
      el.querySelector('[data-next]').onclick = next;
      el.querySelector('[data-next]').focus();
      if (!/class="vw"/.test(el.innerHTML)) el.querySelector('.dlg-hint').textContent = '';
    }, key: function (k) { if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') next(); }, onClose: cb });
    function next() {
      LC.Sound.play('tap');
      i++;
      if (i >= lines.length) UI.close(); else UI.rerender();
    }
  };

  // ---------- reading questions ----------
  UI.read = function (m, o) {
    const wrong = {};
    let order = LC.shuffle(o.options.map(function (t, i) { return i; }));
    let msg = '';
    UI.show({ cls: 'challenge', closable: false, render: function (el) {
      const passage = m.intro.map(function (l) { const n = speakerName(l); return '<p>' + (n ? '<strong>' + esc(n) + ':</strong> ' : '') + LC.highlight(l[1]) + '</p>'; }).join('');
      el.innerHTML = head('Did you understand?', 'book', false) +
        '<div class="passage">' + passage + '</div>' +
        '<div class="q-prompt">' + esc(o.q) + '</div>' +
        (msg ? '<div class="alert">' + msg + '</div>' : '') +
        '<div class="options">' + order.map(function (idx, k) {
          return '<button class="opt' + (wrong[idx] ? ' wrong' : '') + '" data-i="' + idx + '"' + (wrong[idx] ? ' disabled' : '') + '><span class="opt-k">' + (k + 1) + '</span>' + esc(o.options[idx]) + '</button>';
        }).join('') + '</div>';
      el.querySelectorAll('.opt').forEach(function (b) { b.onclick = function () { answer(Number(b.dataset.i)); }; });
    }, key: function (k) { const n = Number(k); if (n >= 1 && n <= order.length) answer(order[n - 1]); } });
    function answer(idx) {
      if (wrong[idx]) return;
      if (idx === o.a) {
        LC.Sound.play('right');
        const first = !Object.keys(wrong).length;
        UI.close();
        LC.addXP(first ? 10 : 5);
        if (first) LC.addFocus(1);
        G.save.right++;
        UI.toast(first ? 'Correct! The place is now marked for you.' : 'Correct. The place is now marked for you.', 'good');
        M.advance();
      } else {
        LC.Sound.play('wrong');
        wrong[idx] = true;
        G.save.wrong++;
        msg = 'Not quite. Read the text again and look for the small details, like left or right, top or bottom.';
        UI.rerender();
      }
    }
  };

  // ---------- English challenges (vocabulary from the word list) ----------
  // opts: { title, intro, topics, count, all (every word must be solved), training }
  UI.challenge = function (opts) {
    return new Promise(function (resolve) {
      const diff = G.save.diff;
      const st = { i: 0, stage: 'q', passed: 0, first: 0, failed: [], used: [], q: null, word: null, picked: null, typed: '' };
      function newWord() {
        st.word = LC.Learn.pick(opts.topics, st.used);
        st.used.push(st.word.id);
        st.q = LC.Learn.question(st.word, diff);
        st.stage = 'q'; st.picked = null; st.typed = '';
      }
      newWord();
      let done = false;
      function finish(cancel) {
        if (done) return; done = true;
        LC.persist();
        resolve({ passed: st.passed, total: opts.count, first: st.first, ok: !cancel && (opts.all ? st.passed === opts.count : st.passed > 0), cancelled: !!cancel });
      }
      UI.show({ cls: 'challenge', closable: false, render: render, key: key, onClose: function () { finish(st.stage !== 'end'); } });

      function render(el) {
        const w = st.word, q = st.q;
        let body = '';
        const prog = opts.count > 1 ? '<div class="q-steps">' + Array.from({ length: opts.count }).map(function (_, k) { return '<span class="' + (k < st.i ? 'done' : k === st.i ? 'now' : '') + '"></span>'; }).join('') + '</div>' : '';
        if (st.stage === 'q' || st.stage === 'q2') {
          body = (st.stage === 'q2' ? '<div class="second">Second chance: same word, new question.</div>' : (opts.intro && st.i === 0 ? '<p class="body-text">' + esc(opts.intro) + '</p>' : '')) +
            '<div class="q-prompt">' + q.prompt + '</div>' + (q.sub ? '<div class="q-sub">' + q.sub + '</div>' : '');
          if (q.typed) {
            body += '<form class="typed" data-typed><input id="typed-in" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Type the English word" value="' + esc(st.typed) + '"><button class="btn primary" type="submit">Check</button></form>';
          } else {
            body += '<div class="options">' + q.options.map(function (o, k) {
              return '<button class="opt" data-k="' + k + '"><span class="opt-k">' + (k + 1) + '</span>' + esc(o.text) + '</button>';
            }).join('') + '</div>';
          }
        } else if (st.stage === 'right' || st.stage === 'right2') {
          body = '<div class="result good">' + svg('check', 28) + '<div><strong>Correct!</strong><span>' + (st.stage === 'right' ? '+10 XP · +3 coins · +1 focus' : '+5 XP · +1 coin') + (st.mastered ? ' · Word mastered: you know “' + esc(w.w) + '” now (+5 XP)' : '') + '</span></div></div>' +
            wordCard(w) + '<div class="actions"><button class="btn primary" data-next>Continue</button></div>';
        } else if (st.stage === 'learn') {
          body = '<div class="result bad">' + svg('x', 28) + '<div><strong>Not this time.</strong><span>Learn the word, then try once more.</span></div></div>' +
            wordCard(w) + '<div class="actions"><button class="btn primary" data-retry>Try again</button></div>';
        } else if (st.stage === 'failed') {
          body = '<div class="result bad">' + svg('x', 28) + '<div><strong>Still not right.</strong><span>The answer was “' + esc(answerText(st.q)) + '”. This word will come back later, so you can practise it again.</span></div></div>' +
            wordCard(w) + '<div class="actions"><button class="btn primary" data-next>Continue</button></div>';
        } else if (st.stage === 'end') {
          const good = opts.all ? st.passed === opts.count : st.passed > 0;
          body = '<div class="result ' + (good ? 'good' : 'bad') + '">' + svg(good ? 'unlock' : 'lock', 28) + '<div><strong>' + esc(good ? (opts.winText || 'Well done!') : (opts.failText || 'Not this time.')) + '</strong><span>' + st.passed + ' of ' + opts.count + ' words solved.</span></div></div>' +
            '<div class="actions"><button class="btn primary" data-end>Continue</button></div>';
        }
        el.innerHTML = head(opts.title, opts.icon || 'lock', false) + prog + body;
        el.querySelectorAll('.opt').forEach(function (b) { b.onclick = function () { pick(Number(b.dataset.k)); }; });
        const f = el.querySelector('[data-typed]');
        if (f) {
          const inp = f.querySelector('input');
          setTimeout(function () { inp.focus(); }, 60);
          inp.oninput = function () { st.typed = inp.value; };
          f.onsubmit = function (e) { e.preventDefault(); checkTyped(inp.value); };
        }
        const nb = el.querySelector('[data-next]'); if (nb) { nb.onclick = nextWord; setTimeout(function () { nb.focus(); }, 30); }
        const rb = el.querySelector('[data-retry]'); if (rb) { rb.onclick = retry; setTimeout(function () { rb.focus(); }, 30); }
        const eb = el.querySelector('[data-end]'); if (eb) { eb.onclick = function () { UI.close(); }; setTimeout(function () { eb.focus(); }, 30); }
      }
      function answerText(q) { return q.typed ? q.answer : q.options.find(function (o) { return o.ok; }).text; }
      function wordCard(w) {
        return '<div class="word-card"><div class="wc-top"><strong>' + esc(w.w) + '</strong><span class="pos">' + esc(w.pos) + '</span></div>' +
          '<div>German: <strong>' + esc(w.de) + '</strong></div><div>' + esc(w.def) + '</div><div class="ex">“' + esc(w.ex) + '”</div></div>';
      }
      function result(ok) {
        const w = st.word;
        const rec = LC.Learn.record(w, ok);
        st.mastered = !!rec.mastered;
        if (ok) {
          LC.Sound.play('right');
          st.passed++;
          G.save.right++;
          if (st.stage === 'q') {
            st.first++;
            LC.addXP(10, false); LC.addCoins(3, false); LC.addFocus(1);
            st.stage = 'right';
          } else {
            LC.addXP(5, false); LC.addCoins(1, false);
            st.stage = 'right2';
          }
          if (rec.mastered) LC.UI.hud();
        } else {
          LC.Sound.play('wrong');
          G.save.wrong++;
          LC.addFocus(-2);
          st.stage = st.stage === 'q' ? 'learn' : 'failed';
          if (st.stage === 'failed') st.failed.push(w.id);
        }
        UI.rerender();
      }
      function pick(k) {
        if (st.stage !== 'q' && st.stage !== 'q2') return;
        const o = st.q.options[k];
        if (!o) return;
        result(o.ok);
      }
      function checkTyped(v) {
        if (!String(v || '').trim()) return;
        result(LC.Learn.checkTyped(st.q, v));
      }
      function retry() {
        st.q = LC.Learn.question(st.word, diff, st.q.type);
        st.stage = 'q2';
        UI.rerender();
      }
      function nextWord() {
        st.i++;
        if (st.i >= opts.count) { st.stage = 'end'; UI.rerender(); return; }
        newWord();
        UI.rerender();
      }
      function key(k) {
        if (st.stage === 'q' || st.stage === 'q2') { const n = Number(k); if (n >= 1 && n <= 4 && !st.q.typed) pick(n - 1); }
        else if (k === 'Enter') {
          if (st.stage === 'learn') retry(); else if (st.stage === 'end') UI.close(); else nextWord();
        }
      }
    });
  };

  // crates, gates and training use the challenge
  UI.openCrate = function (c) {
    UI.challenge({ title: 'Locked supply crate', icon: 'lock', intro: 'The crate has a word lock. Solve it to open the crate.', topics: c.topics, count: 1, winText: 'The lock opens!', failText: 'The crate stays locked.' }).then(function (r) {
      if (r.cancelled) return;
      if (!r.ok) { UI.toast('The crate stays locked. Try again: the word will come back soon.', 'info'); return; }
      G.save.taken.k[c.id] = G.save.day;
      const got = c.loot.slice();
      if (Math.random() < 0.5) got.push(LC.pick(['coins', 'bandage', 'can']));
      const names = [];
      got.forEach(function (id) {
        if (id === 'coins') { LC.addCoins(8, false); names.push('8 coins'); }
        else { LC.give(id, 1); names.push('1 ' + LC.itemName(id, 1).toLowerCase()); }
      });
      LC.Sound.play('pickup');
      LC.puff(c.x * T, c.y * T - 14, 8, 'rgba(255,230,160,', false);
      UI.toast('Crate opened: ' + names.join(', '), 'good');
      LC.persist();
    });
  };
  UI.openGate = function (g) {
    const o = M.obj();
    if (M.chapter() < g.chapter && !G.save.done && !(o && o.t === 'gate' && o.g === g.id)) {
      UI.message(g.name, 'A heavy chain and a code lock. You can\'t open this gate yet. Follow your missions to get here later.');
      return;
    }
    const district = D.DISTRICTS.find(function (d) { return d.chapter === g.chapter || (g.id === 'G2' && d.id === 'C') || (g.id === 'G5' && d.id === 'E'); });
    UI.challenge({ title: g.name, icon: 'lock', intro: 'The code lock shows ' + g.questions + ' English questions. Solve all of them to open the gate. If you get one wrong, you get a second chance.', topics: null, count: g.questions, all: true, winText: 'The gate is open!', failText: 'The lock stays closed.' }).then(function (r) {
      if (r.cancelled) return;
      if (!r.ok) { UI.toast('The gate stays locked. Try again: you will get new questions.', 'info'); return; }
      G.save.gates[g.id] = true;
      LC.World.dirty = true;
      LC.Sound.play('door');
      LC.puff((g.x + g.w / 2) * T, (g.y + g.h / 2) * T, 14, 'rgba(230,230,230,', true);
      const dn = LC.World.districtAt((g.x + g.w / 2 + (g.w > g.h ? 0 : 1.5)) * T, (g.y + g.h / 2 + (g.w > g.h ? -1.5 : 0)) * T);
      const other = D.DISTRICTS.find(function (d) { return d.id === dn; });
      UI.banner('Area unlocked', other ? other.name : (district ? district.name : 'New area'));
      LC.persist();
      M.onGate(g.id);
    });
  };
  UI.training = function () {
    UI.challenge({ title: 'Radio practice', icon: 'radio', intro: 'Practise five words. Words you got wrong before come first. Every correct answer fills your focus, and focus makes your attacks stronger.', topics: null, count: 5, training: true, winText: 'Practice finished!', failText: 'Practice finished.' }).then(function (r) {
      if (!r.cancelled) UI.toast('Practice done: ' + r.passed + ' of 5 correct. Focus: ' + G.save.focus + ' of 5.', 'good');
    });
  };

  // ---------- searching a building ----------
  UI.search = function (b, prev) {
    const found = prev || {};
    if (!prev) LC.Sound.play('door');
    UI.show({ render: function (el) {
      let html = head(b.name, 'search') + '<p class="body-text small">Choose where you want to look. Every search makes a little noise.</p>';
      b.rooms.forEach(function (room, ri) {
        html += '<div class="room"><div class="room-name">' + esc(room.name) + '</div>';
        room.containers.forEach(function (c, ci) {
          const key = ri + ':' + ci;
          const searched = LC.containerSearched(b, ri, ci) && !M.findHere(b.id, c.name);
          const res = found[key];
          let right;
          if (res) right = '';
          else if (searched) right = '<span class="tag">' + svg('check', 16) + 'Searched</span>';
          else if (c.locked) right = '<button class="btn small" data-c="' + key + '">' + svg('lock', 16) + 'Unlock</button>';
          else right = '<button class="btn small primary" data-c="' + key + '">' + svg('search', 16) + 'Search</button>';
          html += '<div class="cont"><div class="cont-row"><span class="cont-name">' + esc(c.name) + '</span>' + right + '</div>' + (res ? '<div class="found">' + res + '</div>' : '') + '</div>';
        });
        html += '</div>';
      });
      html += '<div class="actions"><button class="btn" data-close>Leave the building</button></div>';
      el.innerHTML = html;
      bindClose(el);
      el.querySelectorAll('[data-c]').forEach(function (btn) {
        btn.onclick = function () {
          const parts = btn.dataset.c.split(':').map(Number);
          const c = b.rooms[parts[0]].containers[parts[1]];
          if (c.locked && !LC.containerSearched(b, parts[0], parts[1])) {
            UI.close(true);
            UI.challenge({ title: c.name, icon: 'lock', intro: 'It is locked. Solve the word to open it.', topics: b.topics, count: 1, winText: 'It opens!', failText: 'It stays locked.' }).then(function (r) {
              if (r.ok) { found[btn.dataset.c] = describe(LC.openContainer(b, parts[0], parts[1])); }
              UI.search(b, found);
            });
            return;
          }
          found[btn.dataset.c] = describe(LC.openContainer(b, parts[0], parts[1]));
          UI.rerender();
        };
      });
    } });
  };
  function describe(res) {
    let parts = res.items.map(function (e) { return '<span class="got">' + LC.itemIcon(e[0], 24) + e[1] + ' ' + esc(LC.itemName(e[0], e[1]).toLowerCase()) + '</span>'; });
    if (res.coins) parts.push('<span class="got">' + svg('coin', 18) + res.coins + ' coins</span>');
    let html = parts.length ? 'You found: ' + parts.join('') : 'Nothing useful here.';
    if (res.rescue) html = '<strong>You found ' + esc(D.NPCS[res.rescue].name) + '!</strong> She is following you now.';
    if (res.noise) html += '<div class="noise">' + svg('eye', 16) + 'You made some noise. Something is coming.</div>';
    LC.Sound.play(parts.length ? 'pickup' : 'tap');
    return html;
  }

  // ---------- bag: items, building, skills, words ----------
  UI.bag = function (tab) {
    let t = tab || 'items';
    UI.show({ cls: 'wide', render: function (el) {
      const tabs = [['items', 'Bag', 'bag'], ['build', 'Build', 'hammer'], ['skills', 'Skills', 'star'], ['words', 'Words', 'book']];
      let html = head('Inventory', 'bag') + '<div class="seg">' + tabs.map(function (x) { return '<button class="' + (t === x[0] ? 'on' : '') + '" data-tab="' + x[0] + '">' + svg(x[2], 16) + x[1] + '</button>'; }).join('') + '</div>';
      if (t === 'items') html += itemsTab();
      if (t === 'build') html += buildTab();
      if (t === 'skills') html += skillsTab();
      if (t === 'words') html += wordsTab();
      el.innerHTML = html;
      bindClose(el);
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { t = b.dataset.tab; UI.rerender(); }; });
      el.querySelectorAll('[data-use]').forEach(function (b) { b.onclick = function () { useItem(b.dataset.use); }; });
      el.querySelectorAll('[data-equip]').forEach(function (b) { b.onclick = function () { G.save.weapon = b.dataset.equip; LC.Sound.play('tap'); LC.persist(); UI.rerender(); }; });
      el.querySelectorAll('[data-build]').forEach(function (b) { b.onclick = function () { if (LC.Base.build(b.dataset.build)) { UI.toast(D.STRUCTURES[b.dataset.build].name + ' built!', 'good'); UI.rerender(); } }; });
      el.querySelectorAll('[data-craft]').forEach(function (b) { b.onclick = function () { const r = D.RECIPES.find(function (x) { return x.id === b.dataset.craft; }); if (LC.Base.craft(r)) { UI.toast('You made: ' + LC.itemName(r.makes, 1), 'good'); UI.rerender(); } }; });
      el.querySelectorAll('[data-skill]').forEach(function (b) { b.onclick = function () { if (LC.skillPoints() > 0 && G.save.skills[b.dataset.skill] < 5) { G.save.skills[b.dataset.skill]++; G.save.spent++; if (b.dataset.skill === 'tough') G.player.hp += 15; LC.Sound.play('level'); LC.persist(); UI.hud(); UI.rerender(); } }; });
    } });
  };
  function useItem(id) {
    const it = D.ITEMS[id], p = G.player;
    if (!LC.count(id)) return;
    if (it.kind === 'food') {
      if (p.energy >= 99) { UI.toast("You're not hungry right now.", 'info'); return; }
      p.energy = Math.min(100, p.energy + it.energy);
      LC.take(id, 1); LC.Sound.play('pickup'); UI.toast('You ate: ' + it.name + ' (+' + it.energy + ' energy)', 'good');
    } else if (it.kind === 'heal') {
      if (p.hp >= LC.maxHp()) { UI.toast('Your health is already full.', 'info'); return; }
      p.hp = Math.min(LC.maxHp(), p.hp + it.heal);
      LC.take(id, 1); LC.Sound.play('pickup'); UI.toast('You used: ' + it.name + ' (+' + it.heal + ' health)', 'good');
    }
    LC.persist(); UI.hud(); UI.rerender();
  }
  function costHtml(cost) {
    return '<div class="cost">' + Object.keys(cost).map(function (k) {
      const have = LC.count(k), need = cost[k];
      return '<span class="' + (have >= need ? 'ok' : 'miss') + '">' + LC.itemIcon(k, 22) + Math.min(have, need) + '/' + need + ' ' + esc(LC.itemName(k, need).toLowerCase()) + '</span>';
    }).join('') + '</div>';
  }
  function itemsTab() {
    const inv = G.save.inv;
    const ids = Object.keys(inv).filter(function (k) { return inv[k] > 0 && D.ITEMS[k]; });
    const weapons = ids.filter(function (k) { return D.ITEMS[k].kind === 'weapon'; });
    const rest = ids.filter(function (k) { return D.ITEMS[k].kind !== 'weapon'; });
    let html = '<div class="sec-title">Weapon</div><div class="item-grid">';
    html += '<div class="item ' + (!G.save.weapon ? 'eq' : '') + '"><span class="item-ic" style="background:#8E8E93;width:34px;height:34px">' + svg('hand', 20) + '</span><div class="item-info"><strong>Fists</strong><span>Damage 1</span></div>' + (!G.save.weapon ? '<span class="tag">Equipped</span>' : '<button class="btn small" data-equip="">Equip</button>') + '</div>';
    weapons.forEach(function (k) {
      const it = D.ITEMS[k];
      html += '<div class="item ' + (G.save.weapon === k ? 'eq' : '') + '">' + LC.itemIcon(k) + '<div class="item-info"><strong>' + esc(it.name) + '</strong><span>Damage ' + it.dmg + '</span></div>' +
        (G.save.weapon === k ? '<span class="tag">Equipped</span>' : '<button class="btn small" data-equip="' + k + '">Equip</button>') + '</div>';
    });
    html += '</div><div class="sec-title">Supplies</div>';
    if (!rest.length) html += '<p class="body-text small">Your bag is empty. Search buildings and pick up things on the street.</p>';
    html += '<div class="item-grid">';
    rest.forEach(function (k) {
      const it = D.ITEMS[k];
      let act = '';
      if (it.kind === 'food') act = '<button class="btn small primary" data-use="' + k + '">Eat +' + it.energy + '</button>';
      if (it.kind === 'heal') act = '<button class="btn small primary" data-use="' + k + '">Use +' + it.heal + '</button>';
      html += '<div class="item">' + LC.itemIcon(k) + '<div class="item-info"><strong>' + inv[k] + ' × ' + esc(it.name) + '</strong><span>' + ({ food: 'Food: gives energy', heal: 'Heals you', mat: 'Material for building', quest: 'Mission item' })[it.kind] + '</span></div>' + act + '</div>';
    });
    return html + '</div>';
  }
  function nearBench() { const b = D.BASE.bench; return Math.hypot((b.x + b.w / 2) * T - G.player.x, (b.y + b.h / 2) * T - G.player.y) < 3.2 * T; }
  function buildTab() {
    if (!M.baseOpen()) return '<p class="body-text">You don\'t have a safe place yet. Follow your missions to find one. Then you can build there.</p>';
    const near = nearBench();
    let html = near ? '' : '<div class="alert">Go to the workbench in the fire station yard to build and craft. Here you can only check what you need.</div>';
    html += '<div class="sec-title">Safehouse</div>';
    Object.keys(D.STRUCTURES).forEach(function (k) {
      const s = D.STRUCTURES[k], cs = LC.Base.canBuild(k);
      const built = G.save.built[k];
      html += '<div class="build ' + (built ? 'built' : '') + '"><div class="build-top"><strong>' + esc(s.name) + '</strong>' +
        (built ? '<span class="tag">' + svg('check', 16) + 'Built</span>' : '<button class="btn small primary" data-build="' + k + '"' + (cs.ok && near ? '' : ' disabled') + '>' + svg('hammer', 16) + 'Build</button>') + '</div>' +
        '<p>' + esc(s.desc) + '</p>' + (built ? '' : costHtml(s.cost) + (cs.ok || cs.why === 'Missing materials' ? '' : '<p class="why">' + esc(cs.why) + '</p>')) + '</div>';
    });
    html += '<div class="sec-title">Craft</div>';
    D.RECIPES.forEach(function (r) {
      const cs = LC.Base.recipeState(r);
      html += '<div class="build"><div class="build-top"><span class="row">' + LC.itemIcon(r.makes, 28) + '<strong>' + esc(LC.itemName(r.makes, 1)) + '</strong></span><button class="btn small primary" data-craft="' + r.id + '"' + (cs.ok && near ? '' : ' disabled') + '>Make</button></div>' +
        '<p>' + esc(r.desc) + '</p>' + costHtml(r.cost) + (cs.ok || cs.why === 'Missing materials' ? '' : '<p class="why">' + esc(cs.why) + '</p>') + '</div>';
    });
    return html;
  }
  function skillsTab() {
    const lvl = LC.level(), into = G.save.gxp % 100;
    const pts = LC.skillPoints();
    let html = '<div class="lvl"><div class="lvl-top"><strong>Level ' + lvl + '</strong><span>' + into + ' / 100 XP to level ' + (lvl + 1) + '</span></div><div class="bar"><i style="width:' + into + '%"></i></div>' +
      '<p class="body-text small">You earn XP by answering English questions and finishing missions. Every new level gives you one skill point.' + (pts ? ' <strong>You have ' + pts + ' point' + (pts > 1 ? 's' : '') + ' to spend.</strong>' : '') + '</p></div>';
    [['str', 'Strength', 'Your attacks do 15% more damage per point.'], ['tough', 'Toughness', '+15 maximum health per point.'], ['speed', 'Speed', 'You run a little faster.']].forEach(function (s) {
      const v = G.save.skills[s[0]];
      html += '<div class="build"><div class="build-top"><strong>' + s[1] + '</strong><span class="pips">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < v ? 'on' : '') + '"></i>'; }).join('') + '</span>' +
        '<button class="btn small primary" data-skill="' + s[0] + '"' + (pts > 0 && v < 5 ? '' : ' disabled') + '>' + svg('plus', 16) + '</button></div><p>' + s[2] + '</p></div>';
    });
    html += '<div class="build"><div class="build-top"><strong>Focus</strong><span class="pips">' + [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < G.save.focus ? 'on blue' : '') + '"></i>'; }).join('') + '</span></div>' +
      '<p>Each correct first answer gives 1 focus (up to 5). Every focus point makes your hits 8% stronger. With 3 focus you can use the power attack (Q). A wrong answer costs 2 focus.</p></div>';
    return html;
  }
  function wordsTab() {
    const p = LC.Profile.p;
    const hard = LC.Learn.hardest(10);
    let html = '<div class="stat-row"><div><strong>' + G.save.right + '</strong><span>correct answers</span></div><div><strong>' + G.save.wrong + '</strong><span>wrong answers</span></div><div><strong>' + Object.keys(p.known).length + '</strong><span>words known</span></div></div>';
    html += '<div class="sec-title">Words to practise</div>';
    if (!hard.length) html += '<p class="body-text small">No difficult words yet. Words you get wrong will show up here, and they come back more often in the game.</p>';
    hard.forEach(function (x) {
      const w = x[0], s = x[1];
      html += '<div class="wrow"><div><strong>' + esc(w.w) + '</strong> · ' + esc(w.de) + '<div class="small">' + esc(w.def) + '</div></div><span class="tag">' + s.r + ' right · ' + s.w + ' wrong</span></div>';
    });
    html += '<p class="body-text small">These words also appear in EEasy under Flashcards ("Still learning"). Practise them at the radio in the safehouse.</p>';
    return html;
  }

  // ---------- Maya's shop ----------
  UI.shop = function () {
    UI.show({ render: function (el) {
      const coins = LC.Profile.p.coins;
      let html = head("Maya's supplies", 'bag') + '<p class="body-text small">You have <strong>' + coins + ' coins</strong>.</p><div class="item-grid">';
      D.SHOP.forEach(function (k) {
        const it = D.ITEMS[k];
        html += '<div class="item">' + LC.itemIcon(k) + '<div class="item-info"><strong>' + esc(it.name) + '</strong><span>You have ' + LC.count(k) + '</span></div><button class="btn small primary" data-buy="' + k + '"' + (coins >= it.price ? '' : ' disabled') + '>' + svg('coin', 16) + it.price + '</button></div>';
      });
      el.innerHTML = html + '</div><div class="actions"><button class="btn" data-close>Done</button></div>';
      bindClose(el);
      el.querySelectorAll('[data-buy]').forEach(function (b) {
        b.onclick = function () {
          const it = D.ITEMS[b.dataset.buy];
          if (LC.Profile.p.coins < it.price) return;
          LC.addCoins(-it.price, false); LC.give(b.dataset.buy, 1); LC.Sound.play('coin'); LC.persist(); UI.rerender();
        };
      });
    } });
  };

  // ---------- map ----------
  UI.map = function () {
    UI.show({ cls: 'wide map-sheet', render: function (el) {
      const o = M.obj();
      el.innerHTML = head('City map', 'map') + '<div class="map-wrap"><canvas id="map-cv"></canvas></div>' +
        '<div class="legend"><span><i style="background:#007AFF"></i>You</span><span><i style="background:#FF9500"></i>Goal (if marked)</span><span><i style="background:#34C759"></i>Open gate</span><span><i style="background:#FF3B30"></i>Locked gate</span><span><i class="sq"></i>Safehouse</span></div>' +
        (o ? '<p class="body-text small"><strong>Goal:</strong> ' + LC.highlight(o.text) + '</p>' : '');
      bindClose(el);
      const cv = el.querySelector('#map-cv');
      const wrap = el.querySelector('.map-wrap');
      const w = Math.min(wrap.clientWidth || 600, 900);
      const k = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * k); cv.height = Math.round(w * D.H / D.W * k);
      cv.style.width = w + 'px'; cv.style.height = Math.round(w * D.H / D.W) + 'px';
      LC.Render.drawMap(cv);
    } });
  };

  // ---------- pause menu ----------
  UI.menu = function () {
    UI.show({ render: function (el) {
      const d = G.save.diff;
      el.innerHTML = head('Menu', 'menu') +
        '<div class="sec-title">Difficulty</div><div class="seg">' + ['easy', 'normal', 'hard'].map(function (x) { return '<button class="' + (d === x ? 'on' : '') + '" data-diff="' + x + '">' + x[0].toUpperCase() + x.slice(1) + '</button>'; }).join('') + '</div>' +
        '<p class="body-text small">' + diffText(d) + '</p>' +
        '<div class="sec-title">Controls</div><div class="controls-help">' +
        '<div><kbd>W A S D</kbd> or arrows<span>Move</span></div><div><kbd>Space</kbd><span>Attack</span></div><div><kbd>E</kbd><span>Talk, search, open</span></div><div><kbd>Q</kbd><span>Power attack (3 focus)</span></div><div><kbd>I</kbd><span>Bag</span></div><div><kbd>M</kbd><span>Map</span></div>' +
        '<div><kbd>1–4</kbd><span>Answer questions</span></div></div>' +
        '<p class="body-text small">On a phone: drag on the left side to move, use the buttons on the right to attack and interact.</p>' +
        '<div class="actions col"><button class="btn" data-sound>' + svg(LC.Sound.muted ? 'mute' : 'sound', 18) + (LC.Sound.muted ? 'Sound is off' : 'Sound is on') + '</button>' +
        '<button class="btn" data-save>' + svg('check', 18) + 'Save now</button>' +
        '<a class="btn" href="../../">' + svg('back', 18) + 'Back to EEasy</a>' +
        '<button class="btn danger" data-reset>Start a new game</button>' +
        '<button class="btn primary" data-close>Resume</button></div>';
      bindClose(el);
      el.querySelectorAll('[data-diff]').forEach(function (b) { b.onclick = function () { G.save.diff = b.dataset.diff; LC.persist(); UI.rerender(); }; });
      el.querySelector('[data-sound]').onclick = function () { LC.Sound.muted = !LC.Sound.muted; localStorage.setItem('lc_muted', LC.Sound.muted ? '1' : '0'); UI.rerender(); };
      el.querySelector('[data-save]').onclick = function () { LC.persist(); UI.toast('Game saved.', 'good'); };
      el.querySelector('[data-reset]').onclick = function () {
        UI.close(true);
        UI.confirm('Start a new game?', 'Your Last City story starts again from chapter 1. Your XP, coins and learned words in EEasy stay.', 'Start again', function () { UI.newGamePicker(); });
      };
    } });
  };
  function diffText(d) {
    if (d === 'easy') return 'German and English words, 3 answers to choose from, weaker zombies.';
    if (d === 'hard') return 'Meanings, gap sentences and typing the word yourself, stronger zombies.';
    return 'Translations, meanings and gap sentences with 4 answers.';
  }

  UI.knockedOut = function () {
    if (UI.koOpen) return;
    UI.koOpen = true;
    UI.show({ closable: false, render: function (el) {
      el.innerHTML = head('You were knocked out', 'heart', false) + '<p class="body-text">Everything went black. ' + (G.save.checkpoint === 'base' ? 'Your friends found you and carried you back to the fire station.' : 'You woke up in front of your apartment.') + ' You keep everything in your bag.</p><div class="actions"><button class="btn primary" data-close>Get up</button></div>';
      bindClose(el);
    }, onClose: function () { UI.koOpen = false; LC.respawn(); UI.hud(); LC.persist(); } });
  };

  // ---------- big screens (title, chapter, ending) ----------
  function screen(html, cls) {
    const s = $('#screen');
    s.className = 'screen ' + (cls || '');
    s.innerHTML = html;
    s.hidden = false;
    UI.screenOpen = true;
    return s;
  }
  function closeScreen() { const s = $('#screen'); s.hidden = true; s.innerHTML = ''; UI.screenOpen = false; }
  const SKYLINE = '<svg class="skyline" viewBox="0 0 600 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
    '<path d="M0 160V96h40V60h30v36h20V40h44v56h16V74h36v86z" fill="#2C3E50"/><path d="M186 160V50h50v20h24V30h40v130z" fill="#34495E"/>' +
    '<path d="M300 160V80h30V54h44v40h26V20h46v140z" fill="#2C3E50"/><path d="M446 160V70h34V44h40v60h30V84h50v76z" fill="#34495E"/>' +
    '<g fill="#FFD60A" opacity=".85"><rect x="50" y="70" width="6" height="8"/><rect x="104" y="50" width="6" height="8"/><rect x="118" y="66" width="6" height="8"/><rect x="200" y="62" width="6" height="8"/><rect x="272" y="44" width="6" height="8"/><rect x="420" y="34" width="6" height="8"/><rect x="430" y="60" width="6" height="8"/><rect x="494" y="56" width="6" height="8"/></g></svg>';

  UI.title = function (state) {
    const P = LC.Profile;
    const sv = P.p && P.p.games && P.p.games.lastCity;
    let who = '';
    if (state === 'loading') who = '<p class="who">Loading your profile…</p>';
    else if (state === 'error') who = '<div class="alert">Your progress could not be loaded (' + esc(P.error) + '). Check your internet connection.</div>';
    else if (P.mode === 'online') who = '<p class="who">' + svg('user', 16) + 'Playing as <strong>' + esc(P.name) + '</strong>. XP, coins and learned words are saved to your EEasy account.</p>';
    else if (P.mode === 'local') who = '<p class="who">' + svg('user', 16) + 'EEasy demo mode: your game is saved on this device.</p>';
    else who = '<p class="who">' + svg('user', 16) + 'You are not signed in. The game is saved on this device only. <a href="../../">Sign in on EEasy</a> to save XP and coins to your account.</p>';
    let buttons = '';
    if (state === 'error') buttons = '<button class="btn primary big" data-retry>Try again</button><button class="btn big" data-guest>Play without an account</button>';
    else if (state !== 'loading') {
      if (sv && sv.v) {
        const m = D.MISSIONS[sv.mission];
        buttons = '<button class="btn primary big" data-continue>' + svg('gamepad', 20) + 'Continue' + (m ? '<small>Chapter ' + m.ch + ': ' + esc(D.CHAPTERS[m.ch - 1].title) + '</small>' : '<small>Free play</small>') + '</button>' +
          '<button class="btn big" data-new>New game</button>';
      } else buttons = '<button class="btn primary big" data-new>' + svg('gamepad', 20) + 'Start the story</button>';
    }
    const s = screen('<div class="title-card">' + SKYLINE +
      '<div class="title-inner"><div class="logo">LAST CITY</div><p class="tagline">A survival story in English. Explore the city, help survivors, rebuild a safe home, and use your English to survive.</p>' +
      who + '<div class="title-buttons">' + buttons + '</div><a class="back-link" href="../../">' + svg('back', 16) + 'Back to EEasy</a></div></div>', 'title');
    const c = s.querySelector('[data-continue]'); if (c) c.onclick = function () { LC.Sound.init(); closeScreen(); LC.startGame(sv, false); };
    const n = s.querySelector('[data-new]'); if (n) n.onclick = function () { LC.Sound.init(); if (sv && sv.v) UI.confirmNew(); else UI.newGamePicker(); };
    const r = s.querySelector('[data-retry]'); if (r) r.onclick = function () { LC.boot(); };
    const g = s.querySelector('[data-guest]'); if (g) g.onclick = function () { LC.Profile.useGuest(); UI.title(); };
  };
  UI.confirmNew = function () {
    const s = $('#screen .title-buttons');
    s.innerHTML = '<p class="who">Start again from chapter 1? Your current story will be replaced. Your XP, coins and learned words stay.</p><button class="btn danger big" data-yes>Yes, start again</button><button class="btn big" data-no>Cancel</button>';
    s.querySelector('[data-yes]').onclick = function () { UI.newGamePicker(); };
    s.querySelector('[data-no]').onclick = function () { UI.title(); };
  };
  UI.newGamePicker = function () {
    const s = screen('<div class="title-card">' + SKYLINE + '<div class="title-inner"><div class="logo small">Choose a difficulty</div><p class="tagline">You can change it later in the menu.</p><div class="diff-list">' +
      ['easy', 'normal', 'hard'].map(function (d) { return '<button class="diff-card" data-d="' + d + '"><strong>' + d[0].toUpperCase() + d.slice(1) + '</strong><span>' + diffText(d) + '</span></button>'; }).join('') +
      '</div><button class="btn" data-back>' + svg('back', 16) + 'Back</button></div></div>', 'title');
    s.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { LC.Sound.init(); closeScreen(); LC.startGame(LC.newSave(b.dataset.d), true); }; });
    s.querySelector('[data-back]').onclick = function () { UI.title(); };
  };
  UI.chapterCard = function (n, cb) {
    const ch = D.CHAPTERS[n - 1];
    const s = screen('<div class="chapter"><div class="ch-num">Chapter ' + n + '</div><div class="ch-title">' + esc(ch.title) + '</div><p>' + esc(ch.sub) + '</p><button class="btn primary big" data-go>Continue</button></div>', 'chapter-screen');
    const go = function () { closeScreen(); document.removeEventListener('keydown', kd); if (cb) cb(); };
    const kd = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
    s.querySelector('[data-go]').onclick = go;
    setTimeout(function () { document.addEventListener('keydown', kd); }, 300);
  };
  UI.victory = function () {
    const sv = G.save;
    const mins = Math.round(sv.time / 60);
    const s = screen('<div class="chapter"><div class="ch-num">The end</div><div class="ch-title">The city is safe</div>' +
      '<div class="stat-row light"><div><strong>' + sv.right + '</strong><span>correct answers</span></div><div><strong>' + sv.kills + '</strong><span>zombies defeated</span></div><div><strong>' + mins + '</strong><span>minutes</span></div></div>' +
      '<p>You can keep playing: crates and buildings get new supplies every day, the bell starts a night watch, and the radio is always ready for practice.</p>' +
      '<div class="title-buttons"><button class="btn primary big" data-go>Keep playing</button><a class="btn big" href="../../">Back to EEasy</a></div></div>', 'chapter-screen');
    s.querySelector('[data-go]').onclick = function () { closeScreen(); UI.hud(); };
  };

  // ---------- HUD ----------
  let hudBuilt = false;
  UI.hud = function () {
    if (!G.save || !G.player) return;
    const hud = $('#hud');
    if (!hudBuilt) {
      hudBuilt = true;
      $('#btn-bag').innerHTML = svg('bag', 22); $('#btn-map').innerHTML = svg('map', 22); $('#btn-menu').innerHTML = svg('menu', 22);
      $('#btn-attack').innerHTML = svg('swing', 30); $('#btn-power').innerHTML = svg('spark', 24);
      $('#btn-bag').onclick = function () { UI.bag(); }; $('#btn-map').onclick = function () { UI.map(); }; $('#btn-menu').onclick = function () { UI.menu(); };
    }
    hud.hidden = false;
    const p = G.player, mx = LC.maxHp();
    $('#hp-fill').style.width = Math.max(0, p.hp / mx * 100) + '%';
    $('#hp-fill').className = p.hp / mx < 0.3 ? 'low' : '';
    $('#hp-num').textContent = Math.max(0, Math.round(p.hp));
    $('#en-fill').style.width = p.energy + '%';
    $('#en-fill').className = p.energy < 20 ? 'low' : '';
    $('#en-num').textContent = Math.round(p.energy);
    $('#coins').innerHTML = svg('coin', 16) + LC.Profile.p.coins;
    $('#level').innerHTML = svg('star', 16) + 'Lv ' + LC.level() + (LC.skillPoints() > 0 ? '<i class="dot"></i>' : '');
    $('#focus').innerHTML = [0, 1, 2, 3, 4].map(function (i) { return '<i class="' + (i < G.save.focus ? 'on' : '') + '"></i>'; }).join('');
    $('#btn-power').classList.toggle('ready', G.save.focus >= 3);
    // quest panel
    const m = M.cur(), o = M.obj();
    const q = $('#quest');
    if (!m) {
      q.innerHTML = '<div class="q-ch">Free play</div><div class="q-text">Explore the city, open crates, practise at the radio and ring the bell for a night watch.</div>';
    } else {
      const key = m.id + ':' + G.save.obj + ':' + G.save.marker + ':' + (o ? o.text : '') + ':' + M.progressText() + ':' + !!G.night;
      if (q.dataset.key !== key) {
        q.dataset.key = key;
        q.innerHTML = '<div class="q-ch">Chapter ' + m.ch + ' · ' + esc(m.title) + '</div>' +
          '<div class="q-text">' + (o ? LC.highlight(o.text) : '') + '</div>' +
          (M.progressText() ? '<div class="q-prog">' + esc(M.progressText()) + '</div>' : '') +
          (M.hintable() ? '<button class="q-hint" id="q-hint">' + svg('target', 15) + 'Show me' + (LC.Profile.p.coins >= 5 ? ' (5 coins)' : '') + '</button>' : '') +
          (o && o.t === 'read' && !UI.current ? '<button class="q-hint" id="q-read">' + svg('book', 15) + 'Answer the question</button>' : '');
        const h = $('#q-hint'); if (h) h.onclick = function () { M.hint(); };
        const rd = $('#q-read'); if (rd) rd.onclick = function () { LC.UI.read(M.cur(), M.obj()); };
      }
    }
    const warn = $('#warn');
    const w = p.energy <= 0 ? 'You are starving and losing health. Eat something from your bag.' : p.energy < 20 ? 'You are hungry. Eat something from your bag.' : p.hp / mx < 0.3 ? 'Low health. Use a bandage or go to the safehouse.' : '';
    warn.textContent = w; warn.hidden = !w;
  };

  // ---------- word help (tap a blue word) ----------
  document.addEventListener('click', function (e) {
    const b = e.target.closest('.vw');
    const tip = $('#tip');
    if (!b) { tip.hidden = true; return; }
    e.stopPropagation();
    const w = LC.wordById(b.dataset.word);
    if (!w) return;
    tip.innerHTML = '<strong>' + esc(w.w) + '</strong> = ' + esc(w.de) + '<span>' + esc(w.def) + '</span>';
    tip.hidden = false;
    const r = b.getBoundingClientRect();
    const tw = Math.min(280, window.innerWidth - 20);
    tip.style.width = tw + 'px';
    tip.style.left = LC.clamp(r.left + r.width / 2 - tw / 2, 10, window.innerWidth - tw - 10) + 'px';
    tip.style.top = Math.max(10, r.top - 8) + 'px';
  }, true);

  // ---------- controls ----------
  const Input = LC.Input = { keys: {}, joy: { x: 0, y: 0, id: null, ox: 0, oy: 0 } };
  Input.clear = function () { Input.keys = {}; Input.joy.x = 0; Input.joy.y = 0; Input.joy.id = null; $('#joy').hidden = true; };
  Input.vector = function () {
    const k = Input.keys;
    let x = (k.ArrowRight || k.d || k.D ? 1 : 0) - (k.ArrowLeft || k.a || k.A ? 1 : 0);
    let y = (k.ArrowDown || k.s || k.S ? 1 : 0) - (k.ArrowUp || k.w || k.W ? 1 : 0);
    if (Input.joy.id !== null) { x += Input.joy.x; y += Input.joy.y; }
    return { x: x, y: y };
  };
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
      if (e.key === 'Escape') e.target.blur();
      return;
    }
    if (UI.current) {
      if (e.key === 'Escape' && UI.current.closable !== false) { UI.close(); e.preventDefault(); return; }
      if (UI.current.key) {
        if (/^[1-4]$/.test(e.key) || e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') {
          const focusBtn = document.activeElement && document.activeElement.tagName === 'BUTTON' && UI.current.el.contains(document.activeElement);
          if ((e.key === 'Enter' || e.key === ' ') && focusBtn && !document.activeElement.classList.contains('opt')) return;   // the focused button handles it
          e.preventDefault(); UI.current.key(e.key);
        }
      }
      return;
    }
    if (UI.screenOpen || !G.running) return;
    Input.keys[e.key] = true;
    if (e.key === ' ') { e.preventDefault(); LC.attack(); }
    else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') { e.preventDefault(); UI.act(); }
    else if (e.key === 'q' || e.key === 'Q') LC.power();
    else if (e.key === 'i' || e.key === 'I' || e.key === 'b' || e.key === 'B' || e.key === 'Tab') { e.preventDefault(); UI.bag(); }
    else if (e.key === 'm' || e.key === 'M') UI.map();
    else if (e.key === 'Escape') UI.menu();
    if (e.key.indexOf('Arrow') === 0) e.preventDefault();
  });
  document.addEventListener('keyup', function (e) { delete Input.keys[e.key]; });
  window.addEventListener('blur', function () { Input.clear(); });

  UI.act = function () {
    const a = UI.nearAction;
    if (a && G.running && !UI.modalOpen()) { LC.Sound.play('tap'); a.run(); }
  };

  function setupTouch() {
    const zone = $('#joy-zone'), joy = $('#joy'), knob = $('#joy-knob');
    zone.addEventListener('pointerdown', function (e) {
      if (UI.modalOpen()) return;
      UI.touchMode(true);
      Input.joy.id = e.pointerId; Input.joy.ox = e.clientX; Input.joy.oy = e.clientY;
      joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.hidden = false;
      knob.style.transform = 'translate(-50%,-50%)';
      zone.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    zone.addEventListener('pointermove', function (e) {
      if (e.pointerId !== Input.joy.id) return;
      let dx = e.clientX - Input.joy.ox, dy = e.clientY - Input.joy.oy;
      const d = Math.hypot(dx, dy), max = 46;
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      Input.joy.x = dx / max; Input.joy.y = dy / max;
      knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    });
    const end = function (e) { if (e.pointerId !== Input.joy.id) return; Input.joy.id = null; Input.joy.x = 0; Input.joy.y = 0; joy.hidden = true; };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    let holdT = null;
    $('#btn-attack').addEventListener('pointerdown', function (e) {
      e.preventDefault(); UI.touchMode(true); LC.attack();
      clearInterval(holdT); holdT = setInterval(LC.attack, 120);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { $('#btn-attack').addEventListener(ev, function () { clearInterval(holdT); }); });
    $('#btn-power').addEventListener('pointerdown', function (e) { e.preventDefault(); LC.power(); });
    $('#btn-act').addEventListener('click', function () { UI.act(); });
    window.addEventListener('touchstart', function () { UI.touchMode(true); }, { passive: true, once: true });
  }
  UI.touchMode = function (on) {
    if (UI.touch === on) return;
    UI.touch = on;
    document.body.classList.toggle('touch', on);
  };

  let lastAct = '';
  UI.updatePrompt = function () {
    const a = UI.nearAction;
    const label = a && !UI.modalOpen() ? a.label : '';
    if (label === lastAct) return;
    lastAct = label;
    const btn = $('#btn-act'), pr = $('#prompt');
    if (label) {
      btn.innerHTML = svg(a.icon, 20) + '<span>' + esc(label) + '</span>'; btn.hidden = false;
      pr.innerHTML = '<kbd>E</kbd>' + esc(label); pr.hidden = false;
    } else { btn.hidden = true; pr.hidden = true; }
  };

  // ---------- game loop and start-up ----------
  let last = 0, nearT = 0, hudT = 0;
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    if (G.running) {
      LC.update(dt, Input.vector());
      nearT -= dt;
      if (nearT <= 0) { nearT = 0.1; UI.nearAction = LC.World.nearbyAction(); UI.updatePrompt(); }
      hudT -= dt;
      if (hudT <= 0) { hudT = 0.25; UI.hud(); }
      LC.Render.draw();
    }
    requestAnimationFrame(loop);
  }

  let groundReady = false;
  LC.startGame = function (save, fresh) {
    G.save = save;
    if (!save.inv) save.inv = {};
    LC.Profile.p.games.lastCity = save;
    LC.startWorld();
    if (!groundReady) { LC.Render.buildGround(); groundReady = true; }
    LC.Render.cam.x = G.player.x - LC.Render.vw / 2; LC.Render.cam.y = G.player.y - LC.Render.vh / 2;
    UI.hud();
    LC.persist();
    if (fresh) UI.chapterCard(1, function () { LC.Missions.start(0); });
    else if (!save.done) LC.Missions.resume();
  };

  LC.boot = async function () {
    UI.title('loading');
    try {
      await LC.Profile.init();
      UI.title();
    } catch (err) {
      LC.Profile.error = (err && err.message) || 'unknown error';
      UI.title('error');
    }
  };

  window.addEventListener('DOMContentLoaded', function () {
    LC.Render.init($('#game'));
    setupTouch();
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) UI.touchMode(true);
    if (window.Store && window.Store.setSaveErrorHandler) window.Store.setSaveErrorHandler(function () { UI.toast('Could not save your progress. Check your internet connection.', 'bad'); });
    window.addEventListener('pagehide', function () { if (G.running) LC.persist(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && G.running) LC.persist(); });
    requestAnimationFrame(loop);
    LC.boot();
  });
  window.LastCity = LC;   // handy for debugging
})(window.LC);
