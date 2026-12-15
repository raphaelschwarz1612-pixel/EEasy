// Accounts and saved progress.
// Online mode uses Supabase (one row per user in the "progress" table).
// Demo mode (no keys in config.js) keeps progress in this browser only.

window.Store = (function () {
  const cfg = window.APP_CONFIG || {};
  const online = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
  const client = online ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
  const LOCAL_KEY = 'eeasy-progress-v1';

  let user = null;
  let username = '';
  let saveTimer = null;
  let onSaveError = function () {};

  function emptyProgress() {
    return { known: {}, learning: {}, quizzes: [], xp: 0, streak: { last: null, count: 0 } };
  }

  function normalize(p) {
    return Object.assign(emptyProgress(), p || {});
  }

  function nameFor(u) {
    return (u.user_metadata && u.user_metadata.username) || u.email.split('@')[0];
  }

  async function getSession() {
    if (!online) return null;
    const { data } = await client.auth.getSession();
    user = data.session ? data.session.user : null;
    if (user) username = nameFor(user);
    return user;
  }

  // Username-only accounts (no email, no password for now).
  // Behind the scenes each username gets a Supabase account with a made-up address and a fixed password,
  // so the same username opens the same progress on any device. To add real passwords later,
  // ask for one in the form and pass it here instead of secretFor().
  const USER_DOMAIN = 'users.raphaelschwarz1612-pixel.github.io';

  function emailFor(name) { return name.toLowerCase() + '@' + USER_DOMAIN; }
  function secretFor(name) { return 'eeasy-no-password-' + name.toLowerCase(); }

  async function enter(name) {
    const email = emailFor(name);
    const password = secretFor(name);
    let res = await client.auth.signInWithPassword({ email, password });
    let isNew = false;
    if (res.error) {
      if (!/invalid login credentials/i.test(res.error.message || '')) throw res.error;
      res = await client.auth.signUp({ email, password, options: { data: { username: name } } });
      if (res.error) throw res.error;
      if (!res.data.session) throw new Error('This username could not be created. Please try another one.');
      isNew = true;
    }
    user = res.data.user;
    username = nameFor(user);
    return { isNew };
  }

  async function signOut() {
    clearTimeout(saveTimer);
    await client.auth.signOut();
    user = null;
    username = '';
  }

  async function load() {
    if (!online) {
      try { return normalize(JSON.parse(localStorage.getItem(LOCAL_KEY))); } catch (e) { return emptyProgress(); }
    }
    const { data, error } = await client.from('progress').select('data').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (data) return normalize(data.data);
    const fresh = emptyProgress();
    const ins = await client.from('progress').insert({ user_id: user.id, username, xp: 0, data: fresh });
    if (ins.error) throw ins.error;
    return fresh;
  }

  function save(p) {
    if (!online) {
      try { localStorage.setItem(LOCAL_KEY, JSON.stringify(p)); } catch (e) { /* storage blocked */ }
      return;
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async function () {
      if (!user) return;
      const { error } = await client.from('progress').upsert({
        user_id: user.id, username, xp: p.xp, data: p, updated_at: new Date().toISOString()
      });
      if (error) onSaveError(error);
    }, 600);
  }

  async function leaderboard() {
    if (!online || !user) return null;
    const { data, error } = await client.from('progress').select('user_id, username, xp').order('xp', { ascending: false }).limit(10);
    return error ? [] : data;
  }

  return {
    online, getSession, enter, signOut, load, save, leaderboard,
    setSaveErrorHandler: function (fn) { onSaveError = fn; },
    get user() { return user; },
    get username() { return username; }
  };
})();
