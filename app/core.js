/* Lastmark core: state, persistence, dates, formatting, mutations. */
(() => {
  'use strict';
  const LM = (window.LM = window.LM || {});
  const KEY = 'lastmark.v1';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const HMS = 3600 * 1000;
  const DAY = 24 * HMS;

  const pad = (n) => String(n).padStart(2, '0');
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (v) => JSON.parse(JSON.stringify(v));
  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const iso = (d) => (d instanceof Date ? d : new Date(d)).toISOString();

  const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();
  const dayDiff = (a, b) => Math.round((startOfDay(a) - startOfDay(b)) / DAY);
  const dateInputVal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const timeInputVal = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const parseLocalDate = (str) => { const [y, m, d] = str.split('-').map(Number); return new Date(y, m - 1, d); };

  const DEFAULT_SETTINGS = {
    theme: 'light', reminders: true, reminderTime: '09:00', dateFormat: 'MMM D, YYYY', timeFormat: '12h',
    firstDay: 'Monday', dashboardView: 'Mixed', name: '', email: '', backupLast: null, onboarded: false,
  };

  LM.ui = {
    entriesFilter: 'all', entriesQuery: '', entriesSort: 'recent', showArchived: false,
    historyKind: 'all', historyMonth: 'all', sheet: null, pendingCover: undefined, returnTo: '#home',
    installed: false, canInstall: false,
  };
  LM.settings = () => state.settings;

  function fresh() {
    return { settings: clone(DEFAULT_SETTINGS), entries: [] };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return fresh();
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.entries)) return fresh();
      const hadSettings = data.settings || {};
      data.settings = Object.assign({}, DEFAULT_SETTINGS, hadSettings);
      if (hadSettings.onboarded == null && data.entries.length) data.settings.onboarded = true;
      data.entries.forEach((e) => {
        if (e.type === 'checkpoint') { e.history = Array.isArray(e.history) ? e.history : []; e.tags = e.tags || []; }
        if (e.type === 'timestamp') { e.occurrences = Array.isArray(e.occurrences) ? e.occurrences.sort((a, b) => new Date(b.at) - new Date(a.at)) : []; e.tags = e.tags || []; }
      });
      return data;
    } catch (err) {
      return fresh();
    }
  }

  const state = load();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) { LM.toast('Storage full â€” could not save'); }
  }
  LM.save = save;
  LM.entries = () => state.entries;
  LM.entry = (id) => state.entries.find((e) => e.id === id);

  /* ---------- formatting ---------- */
  const MONTH_INDEX = (d) => d.getMonth();
  function fmtDate(d, style) {
    d = new Date(d);
    const s = style || state.settings.dateFormat;
    if (s === 'D MMM YYYY') return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
    if (s === 'YYYY-MM-DD') return dateInputVal(d);
    return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  const fmtLong = (d) => { d = new Date(d); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
  const fmtMonthYear = (d) => { d = new Date(d); return `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`; };
  function fmtDayMonth(d) {
    d = new Date(d);
    const base = `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
    return d.getFullYear() === new Date().getFullYear() ? base : `${base}, ${d.getFullYear()}`;
  }
  function fmtTime(d) {
    d = new Date(d);
    const h = d.getHours(), m = pad(d.getMinutes());
    if (state.settings.timeFormat === '24h') return `${pad(h)}:${m}`;
    const ap = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${pad(h12)}:${m} ${ap}`;
  }
  function fmtRel(d, now) {
    now = now || new Date(); d = new Date(d);
    const ms = now - d;
    if (ms < 60000) return 'Just now';
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.floor(ms / HMS);
    if (sameDay(d, now)) return hrs === 1 ? '1 hour ago' : `${hrs} hours ago`;
    const dd = dayDiff(now, d);
    if (dd === 1) return 'Yesterday';
    if (dd < 0) return 'Today';
    return `${dd} days ago`;
  }
  function fmtAgo(d, now) {
    now = now || new Date(); d = new Date(d);
    const dd = dayDiff(now, d);
    if (dd <= 0) return 'Today';
    if (dd === 1) return 'Yesterday';
    return `${dd} days ago`;
  }
  function fmtFeed(d, now) {
    now = now || new Date(); d = new Date(d);
    if (sameDay(d, now)) {
      const ms = now - d;
      if (ms < 60000) return 'now';
      if (ms < HMS) return `${Math.floor(ms / 60000)}m ago`;
      return `${Math.floor(ms / HMS)}h ago`;
    }
    const dd = dayDiff(now, d);
    if (dd === 1) return 'Yesterday';
    if (d.getFullYear() === now.getFullYear()) return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
    return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  function fmtGroupHeader(d, now) {
    now = now || new Date(); d = new Date(d);
    const base = `${MONTHS[d.getMonth()].toUpperCase()} ${d.getDate()}`;
    const dd = dayDiff(now, d);
    if (dd === 0) return `TODAY â€” ${base}`;
    if (dd === 1) return `YESTERDAY â€” ${base}`;
    if (d.getFullYear() === now.getFullYear()) return base;
    return `${base}, ${d.getFullYear()}`;
  }
  function greeting(now) {
    const h = (now || new Date()).getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }
  LM.fmt = { date: fmtDate, long: fmtLong, monthYear: fmtMonthYear, dayMonth: fmtDayMonth, time: fmtTime, rel: fmtRel, ago: fmtAgo, feed: fmtFeed, group: fmtGroupHeader, dateInput: dateInputVal, timeInput: timeInputVal, greeting };
  LM.util = { pad, esc, clone, uid, iso, startOfDay, addDays, sameDay, dayDiff, parseLocalDate, MONTHS, MONTHS_SHORT, WEEKDAYS };

  /* ---------- theme ---------- */
  function applyTheme() {
    const t = state.settings.theme || 'light';
    const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#141619' : '#118256');
    if (window.AndroidBridge && window.AndroidBridge.setBars) try { window.AndroidBridge.setBars(dark); } catch (e) {}
    return dark;
  }
  function setTheme(t) { state.settings.theme = t; save(); applyTheme(); }
  LM.applyTheme = applyTheme;
  LM.setTheme = setTheme;

  /* ---------- toast ---------- */
  let toastTimer;
  LM.toast = function (msg) {
    const el = document.getElementById('toast');
    const label = document.getElementById('toast-message');
    if (!el || !label) return;
    label.textContent = msg;
    el.hidden = true; void el.offsetWidth; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  };

  /* ---------- entry helpers ---------- */
  const icon = (name, cls = '', fill = false) => `<span class="material-symbols-outlined ${cls}"${fill ? ` style="font-variation-settings: 'FILL' 1;"` : ''}>${name}</span>`;
  LM.icon = icon;

  function progressLabel(e) {
    if (e.compound) return `Season ${e.season}, Episode ${e.episode}`;
    return `${e.unit} ${e.value}`;
  }
  function progressShort(e) {
    if (e.compound) return `S${e.season}, Ep ${e.episode}`;
    return `${e.unit} ${e.value}`;
  }
  const sortHistory = (e) => e.history.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
  const sortOcc = (e) => e.occurrences.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
  const lastAt = (e) => { const o = sortOcc(e)[0]; return o ? o.at : e.createdAt; };
  const repeatLabel = (days) => (days === 7 ? 'Weekly' : days === 30 ? 'Monthly' : days ? `Every ${days} days` : 'None');
  const repeatShort = (days) => (days === 7 ? '7 days' : days === 30 ? '30 days' : days ? `${days} days` : 'None');
  LM.progressLabel = progressLabel;
  LM.progressShort = progressShort;
  LM.sortHistory = sortHistory;
  LM.sortOcc = sortOcc;
  LM.lastAt = lastAt;
  LM.repeatLabel = repeatLabel;
  LM.repeatShort = repeatShort;

  function addHistory(e, item) {
    const now = new Date().toISOString();
    if (e.compound) e.history.push({ id: uid('h'), at: now, season: item.season != null ? Number(item.season) : e.season, episode: item.episode != null ? Number(item.episode) : e.episode, note: item.note || '' });
    else e.history.push({ id: uid('h'), at: now, value: Number(item.value), note: item.note || '' });
    e.updatedAt = now;
    save();
  }
  LM.addHistory = addHistory;

  function increment(e) {
    if (e.compound) { e.episode = Number(e.episode) + 1; addHistory(e, { season: e.season, episode: e.episode, note: '' }); }
    else { e.value = Number(e.value) + 1; addHistory(e, { value: e.value, note: '' }); }
    return progressLabel(e);
  }
  LM.increment = increment;

  function ensureTodayOccurrence(e) {
    const list = sortOcc(e);
    return list[0] && sameDay(new Date(list[0].at), new Date());
  }
  function markDone(e, note) {
    if (ensureTodayOccurrence(e)) return false;
    e.occurrences.push({ id: uid('oc'), at: new Date().toISOString(), note: note || '' });
    e.occurrences.sort((a, b) => new Date(b.at) - new Date(a.at));
    save();
    return true;
  }
  LM.markDone = markDone;
  LM.doneToday = (e) => !!ensureTodayOccurrence(e);

  function addOccurrence(e, atDate, note) {
    e.occurrences.push({ id: uid('oc'), at: iso(atDate), note: (note || '').trim() });
    e.occurrences.sort((a, b) => new Date(b.at) - new Date(a.at));
    save();
  }
  LM.addOccurrence = addOccurrence;

  function removeOccurrence(e, occId) {
    if (e.occurrences.length <= 1) return false;
    e.occurrences = e.occurrences.filter((o) => o.id !== occId);
    save();
    return true;
  }
  LM.removeOccurrence = removeOccurrence;

  function deleteEntry(id) {
    state.entries = state.entries.filter((e) => e.id !== id);
    save();
  }
  LM.deleteEntry = deleteEntry;

  function autoIcon(title) {
    const t = title.toLowerCase();
    const rules = [
      [/coffee|tea|drink|brew/, 'coffee'], [/bed|sheet|linen|laundry|pillow/, 'bed'], [/plant|water|garden|flower/, 'potted_plant'],
      [/motor|bike|vehicle|car|oil|tire/, 'two_wheeler'], [/air|condition|ac\b/, 'ac_unit'], [/clean|vacuum|sweep|mop|dish|dust/, 'cleaning_services'],
      [/hair|cut|trim|groom|shave/, 'content_cut'], [/medicin|pill|vitamin|health/, 'medication'], [/bill|pay|finance|tax|rent/, 'receipt_long'],
      [/workout|gym|run|exercise|stretch/, 'fitness_center'], [/shower|bath|wash/, 'shower'], [/book|read|study/, 'menu_book'], [/pet|cat|dog|feed/, 'pets'],
    ];
    for (const [re, name] of rules) if (re.test(t)) return name;
    return 'schedule';
  }
  LM.autoIcon = autoIcon;

  /* ---------- derived views ---------- */
  function events(onlyActive) {
    const out = [];
    state.entries.forEach((e) => {
      if (onlyActive && e.archived) return;
      if (e.type === 'checkpoint') {
        e.history.forEach((h) => {
          const label = e.compound ? `Season ${h.season != null ? h.season : e.season}, Episode ${h.episode != null ? h.episode : e.episode}` : `${e.unit} ${h.value}`;
          out.push({ kind: 'checkpoint', at: h.at, entry: e, title: `${e.title} â†’ ${label}`, note: h.note || '' });
        });
      } else {
        e.occurrences.forEach((o) => {
          out.push({ kind: 'timestamp', at: o.at, entry: e, title: `${e.title} â†’ Completed`, note: o.note || '' });
        });
      }
    });
    out.sort((a, b) => new Date(b.at) - new Date(a.at));
    return out;
  }
  LM.events = events;

  function sortEntries(list, mode) {
    const m = mode || LM.ui.entriesSort;
    const arr = list.slice();
    if (m === 'name') return arr.sort((a, b) => a.title.localeCompare(b.title));
    if (m === 'pinned') return arr.sort((a, b) => (b.pinned - a.pinned) || entryTime(b) - entryTime(a));
    return arr.sort((a, b) => (b.pinned - a.pinned) || entryTime(b) - entryTime(a));
  }
  function entryTime(e) { return new Date(e.type === 'checkpoint' ? e.updatedAt : lastAt(e)).getTime(); }
  LM.sortEntries = sortEntries;
  LM.entryTime = entryTime;

  LM.resetAll = () => { const s = fresh(); state.settings = s.settings; state.entries = s.entries; save(); };
})();
