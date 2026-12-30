// Shared sample data and fake sign-in/preferences for the mockups. Not production code.
const MOCK = (() => {
  // OSRS Wiki prices, snapshot 29 Dec 2026. Actions per hour (aph) are placeholder estimates.
  const FE = ['Feather', 3, 30000], BS = ['Bow string', 138, 13000];
  const raw = [
    // id, name, level, xp/action, ticks, style, actions/h, inputs [name, price, limit], qty per action, sell price
    ['yewu', 'Yew longbow (u)', 70, 75, 3, 'afk', 1700, [['Yew logs', 84, 12000]], 1, 240],
    ['yew', 'Yew longbow', 70, 75, 2, 'relaxed', 2400, [['Yew longbow (u)', 249, 10000], BS], 1, 501],
    ['magu', 'Magic longbow (u)', 85, 91.5, 3, 'afk', 1700, [['Magic logs', 697, 12000]], 1, 743],
    ['mag', 'Magic longbow', 85, 91.5, 2, 'relaxed', 2400, [['Magic longbow (u)', 750, 10000], BS], 1, 1142],
    ['maple', 'Maple longbow', 55, 58.2, 2, 'relaxed', 2400, [['Maple longbow (u)', 101, 10000], BS], 1, 257],
    ['headless', 'Headless arrow', 1, 15, 2, 'afk', 2700, [['Arrow shaft', 2, 7000], FE], 15, 11],
    ['broad', 'Broad bolts', 55, 30, 0, 'intense', 4000, [['Unfinished broad bolts', 55, 7000], FE], 10, 50],
    ['mith', 'Mithril dart', 52, 112, 0, 'intense', 4000, [['Mithril dart tip', 107, 20000], FE], 10, 5],
    ['addy', 'Adamant dart', 67, 150, 0, 'intense', 4000, [['Adamant dart tip', 193, 20000], FE], 10, 28],
    ['rune', 'Rune dart', 81, 188, 0, 'intense', 4000, [['Rune dart tip', 1188, 11000], FE], 10, 200],
    ['ame', 'Amethyst dart', 90, 210, 0, 'intense', 4000, [['Amethyst dart tip', 338, 11000], FE], 10, 178],
  ];
  const STYLES = { any: 'Any', afk: 'AFK', relaxed: 'Relaxed', intense: 'Click-heavy' };
  const SORTS = { gp: 'Profit', xp: 'XP', gpxp: 'GP per XP' };
  const methods = raw.map(([id, name, lvl, xp, ticks, style, aph, ins, qty, sell]) => {
    const cost = ins.reduce((s, i) => s + i[1] * qty, 0);
    const tax = sell >= 50 ? Math.floor(sell * 0.02) : 0; // 2% GE tax, items under 50 gp exempt
    const gp = (sell - tax) * qty - cost;
    const limitActions = Math.min(...ins.map(i => i[2] / qty)); // per 4 hour window
    return { id, name, lvl, xp, ticks, style, aph, ins, qty, sell, tax: tax * qty, cost, gp, gph: gp * aph, xph: xp * aph, gpxp: gp / xp,
      limitActions, limited: limitActions < aph * 4, limitMin: Math.round(limitActions / aph * 60),
      tick: ticks ? ticks + '-tick' : 'No delay' };
  });
  const KEY = 'osrs-mock-v1';
  const defaults = { player: 'Sample player', level: 78, goal: 90, style: 'any', sort: 'gp', hours: 2, budget: 2000000, hideLocked: false, alerts: true, user: null };
  let p = { ...defaults };
  try { p = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
  let draw = () => {};
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const k = (n, sign) => { const a = Math.abs(n), s = n < 0 ? '-' : sign && n > 0 ? '+' : '';
    return s + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e4 ? Math.round(a / 1e3) + 'k' : a >= 100 ? Math.round(a).toLocaleString('en-US') : (+a.toFixed(1)).toString()); };
  const xpAt = L => { let t = 0; for (let i = 1; i < L; i++) t += Math.floor(i + 300 * 2 ** (i / 7)); return Math.floor(t / 4); };
  const val = m => p.sort === 'gp' ? m.gph : p.sort === 'xp' ? m.xph : m.gpxp;
  const rows = () => methods.filter(m => (p.style === 'any' || m.style === p.style) && !(p.hideLocked && m.lvl > p.level))
    .sort((a, b) => (a.lvl > p.level) - (b.lvl > p.level) || val(b) - val(a));
  // Best method for each level band between the current level and the goal
  const plan = () => { const out = [];
    for (let L = p.level; L < p.goal; L++) {
      const m = methods.filter(x => x.lvl <= L && (p.style === 'any' || x.style === p.style)).sort((a, b) => val(b) - val(a))[0];
      const need = xpAt(L + 1) - xpAt(L), last = out.at(-1);
      if (last && last.m === m) { last.to = L + 1; last.xp += need; } else out.push({ m, from: L, to: L + 1, xp: need });
    }
    return out.map(s => s.m ? { ...s, hours: s.xp / s.m.xph, gp: s.xp * s.m.gpxp } : { ...s, hours: 0, gp: 0 }); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };
  const set = o => { Object.assign(p, o);
    p.level = Math.min(99, Math.max(1, +p.level || 1)); p.goal = Math.min(99, Math.max(1, +p.goal || 99));
    p.hours = Math.min(24, Math.max(0.5, +p.hours || 1)); p.budget = Math.max(0, +p.budget || 0); save(); sync(); draw(); };
  const G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.500c0-1.600-.2-3.100-.4-4.500H24v9h12.900c-.6 3-2.300 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.500z"/><path fill="#FBBC05" d="M10.500 28.600a14.500 14.500 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';
  const A = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M16.400 12.700c0-2.500 2-3.700 2.100-3.800-1.200-1.700-3-1.900-3.600-2-1.500-.2-3 .9-3.700.9-.8 0-2-.9-3.200-.9-1.700 0-3.200 1-4.100 2.400-1.700 3-.4 7.500 1.300 10 .8 1.200 1.800 2.500 3.100 2.500 1.200-.1 1.700-.8 3.200-.8s1.900.8 3.200.8 2.200-1.200 3-2.400c1-1.400 1.300-2.700 1.400-2.800-.1 0-2.700-1-2.700-3.900zM14 5.400c.7-.8 1.100-2 1-3.100-1 0-2.200.7-2.900 1.500-.6.700-1.200 1.900-1 3 1.100.1 2.200-.6 2.900-1.400z"/></svg>';
  const loginButtons = apple => `${apple ? `<button type="button" class="sso apple" data-login="Apple">${A}Sign in with Apple</button>` : ''}
    <button type="button" class="sso google" data-login="Google">${G}Sign in with Google</button>
    <button type="button" class="sso mail" data-login="email">Continue with email</button>`;
  const opts = o => Object.entries(o).map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
  const prefFields = `
    <label>RuneScape name<input data-pref="player" maxlength="12" autocomplete="off"></label>
    <div class="two"><label>Fletching level<input data-pref="level" type="number" min="1" max="99"></label>
    <label>Goal level<input data-pref="goal" type="number" min="2" max="99"></label></div>
    <div class="two"><label>Play style<select data-pref="style">${opts(STYLES)}</select></label>
    <label>Rank by<select data-pref="sort">${opts(SORTS)}</select></label></div>
    <div class="two"><label>Session hours<input data-pref="hours" type="number" min="0.5" max="24" step="0.5"></label>
    <label>Budget (gp)<input data-pref="budget" type="number" min="0" step="100000"></label></div>
    <label class="chk"><input data-pref="hideLocked" type="checkbox">Hide methods above my level</label>
    <label class="chk"><input data-pref="alerts" type="checkbox">Tell me when my method stops being profitable</label>`;
  const sync = () => {
    document.querySelectorAll('[data-pref]').forEach(e => { if (e === document.activeElement && e.type !== 'checkbox') return;
      e.type === 'checkbox' ? e.checked = p[e.dataset.pref] : e.value = p[e.dataset.pref]; });
    document.querySelectorAll('[data-seg] button').forEach(b => b.setAttribute('aria-pressed', p[b.parentNode.dataset.seg] === b.value));
    document.querySelectorAll('[data-auth]').forEach(e => e.innerHTML =
      `<button type="button" class="btn" data-open="prefs">Preferences</button>` + (p.user
        ? `<button type="button" class="btn" data-logout title="Signed in with ${p.user}">Sign out</button>`
        : `<button type="button" class="btn main" data-open="signin">Sign in</button>`));
  };
  const init = fn => { draw = fn;
    document.body.insertAdjacentHTML('beforeend', `
      <dialog id="signin" aria-labelledby="si"><form method="dialog"><h2 id="si">Save your setup</h2>
        <p>Sign in to keep your preferences on every device.</p>${loginButtons(document.body.dataset.ios)}
        <p class="fine">Mockup only: no account is created and nothing is sent.</p><button class="btn">Not now</button></form></dialog>
      <dialog id="prefs" aria-labelledby="pr"><form method="dialog"><h2 id="pr">Preferences</h2>${prefFields}
        <p class="fine">Changes apply straight away.</p><button class="btn main">Done</button></form></dialog>`);
    document.querySelectorAll('[data-seg]').forEach(e => { e.setAttribute('role', 'group');
      e.innerHTML = Object.entries(e.dataset.seg === 'style' ? STYLES : SORTS).map(([v, t]) => `<button type="button" value="${v}">${t}</button>`).join(''); });
    document.querySelectorAll('[data-prefs-here]').forEach(e => e.innerHTML = prefFields);
    document.querySelectorAll('[data-login-here]').forEach(e => e.innerHTML = loginButtons(document.body.dataset.ios));
    document.addEventListener('change', e => { const d = e.target.dataset.pref; if (d) { set({ [d]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); e.target.type !== 'checkbox' && (e.target.value = p[d]); } });
    document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.open) document.getElementById(b.dataset.open).showModal();
      if (b.dataset.login) { document.getElementById('signin').close(); set({ user: b.dataset.login }); }
      if ('logout' in b.dataset) set({ user: null });
      if (b.parentNode?.dataset?.seg) set({ [b.parentNode.dataset.seg]: b.value }); });
    sync(); draw(); };
  return { p, methods, rows, plan, k, esc, xpAt, set, init, STYLES, SORTS, val };
})();
