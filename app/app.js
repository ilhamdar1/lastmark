/* Lastmark app: router, delegated events, sheets, forms glue, PWA hooks. */
(() => {
  'use strict';
  const LM = window.LM;
  const V = LM.views;
  const { esc, clone, uid } = LM.util;
  const { sheet, item, createSheet } = LM.sheets;
  const ic = LM.icon;
  const app = document.getElementById('app');
  const overlay = document.getElementById('overlay');

  const ALIASES = { 'create-checkpoint': 'new-checkpoint', 'create-timestamp': 'new-timestamp' };
  const UNITS = ['Chapter', 'Page', 'Episode', 'Season', 'Minute', 'Hour', 'Level', 'Module', 'Custom'];
  const PREF = {
    dateFormat: { title: 'Date Format', options: ['MMM D, YYYY', 'D MMM YYYY', 'YYYY-MM-DD'].map((v) => [v, v === 'MMM D, YYYY' ? 'MMM D, YYYY (Dec 16, 2026)' : v]) },
    timeFormat: { title: 'Time Format', options: [['12h', '12-hour (2:30 PM)'], ['24h', '24-hour (14:30)']] },
    firstDay: { title: 'First Day of Week', options: [['Monday', 'Monday'], ['Sunday', 'Sunday']] },
    dashboardView: { title: 'Default Dashboard View', options: [['Mixed', 'Mixed'], ['Checkpoints', 'Checkpoints'], ['Timestamps', 'Timestamps']] },
    reminderTime: { title: 'Reminder Time', options: ['07:00', '08:00', '09:00', '12:00', '18:00', '20:00'].map((v) => [v, LM.h.fmtTimeShort(v)]) },
  };

  let current = null;
  const navStack = [];
  let navIdx = -1;
  let focusSearch = false;
  let deferredPrompt = null;
  let pendingImport = null;

  const parseTags = (str) => [...new Set(String(str || '').split(',').map((t) => t.trim()).filter(Boolean))];
  const iconOr = (x) => x.icon || (x.type === 'timestamp' ? LM.autoIcon(x.title) : 'bookmark');
  const clampInt = (v) => Math.max(0, Math.floor(Number(v) || 0));

  function parseHash(hash) {
    let raw = String(hash || '').replace(/^#/, '');
    if (!raw) raw = 'home';
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    const params = new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '');
    const segs = path.split('/').filter(Boolean);
    let name = segs[0] || 'home';
    if (ALIASES[name]) name = ALIASES[name];
    return { name, id: segs[1] ? decodeURIComponent(segs[1]) : null, params };
  }

  function viewFor(r) {
    switch (r.name) {
      case 'entries': return V.entries();
      case 'history': return V.history();
      case 'settings': return V.settings();
      case 'checkpoint': return V.checkpoint(r);
      case 'timestamp': return V.timestamp(r);
      case 'new-checkpoint': return V.checkpointForm(r);
      case 'new-timestamp': return V.timestampForm(r);
      case 'home': case 'new': default: return V.home();
    }
  }

  /* ---------------- sheets ---------------- */
  function actionsSheet(s) {
    const e = LM.entry(s.id);
    if (!e) return '';
    const id = `data-id="${esc(e.id)}"`;
    return sheet(e.title, `<div class="flex flex-col -mx-1">
      ${item('open', 'open_in_new', 'Open details', id)}
      ${item('pin', 'push_pin', e.pinned ? 'Unpin' : 'Pin to top', id)}
      ${item('edit', 'edit', 'Edit', id)}
      ${item('archive', e.archived ? 'unarchive' : 'archive', e.archived ? 'Unarchive' : 'Archive', id)}
      ${item('ask-delete', 'delete', 'Delete', id, true)}
    </div>`);
  }
  function histSheet(s) {
    const e = LM.entry(s.id);
    const h = e && e.history.find((x) => x.id === s.hid);
    if (!h) return '';
    const label = e.compound ? `Season ${h.season}, Episode ${h.episode}` : `${e.unit} ${h.value}`;
    return sheet('Update options', `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-2">${esc(LM.fmt.long(h.at))} · ${esc(label)}</p>
      <div class="flex flex-col -mx-1">${item('delete-hist', 'delete', 'Delete this update', `data-id="${esc(e.id)}" data-hid="${esc(h.id)}"`, true)}</div>`);
  }
  function occSheet(s) {
    const e = LM.entry(s.id);
    const o = e && e.occurrences.find((x) => x.id === s.oid);
    if (!o) return '';
    return sheet('Occurrence options', `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-2">${esc(LM.fmt.long(o.at))}</p>
      <div class="flex flex-col -mx-1">${item('delete-occ', 'delete', 'Delete occurrence', `data-id="${esc(e.id)}" data-oid="${esc(o.id)}"`, true)}</div>`);
  }
  function addOccSheet(s) {
    const e = LM.entry(s.id);
    if (!e) return '';
    const now = new Date();
    const inp = 'min-h-[44px] px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums w-full';
    return sheet('Add previous occurrence', `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-2">${esc(e.title)}</p>
      <div class="grid grid-cols-2 gap-gutter-sm">
        <label class="flex flex-col gap-1"><span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Date</span><input id="occ-date" type="date" value="${LM.fmt.dateInput(now)}" max="${LM.fmt.dateInput(now)}" class="${inp}"></label>
        <label class="flex flex-col gap-1"><span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Time</span><input id="occ-time" type="time" value="${LM.fmt.timeInput(now)}" class="${inp}"></label>
      </div>
      <textarea id="occ-note" rows="2" placeholder="Note (optional)" class="w-full px-gutter-md py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface"></textarea>
      <button type="button" data-act="occ-save" data-id="${esc(e.id)}" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Add Occurrence</button>`);
  }
  function monthSheet() {
    const keys = [];
    LM.events(false).forEach((ev) => {
      const d = new Date(ev.at);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!keys.includes(k)) keys.push(k);
    });
    const cur = LM.ui.historyMonth;
    const row = (v, l) => `<button type="button" data-act="hist-month" data-value="${v}" class="w-full min-h-[48px] px-3 flex items-center justify-between gap-3 rounded-md text-left font-body text-body-md ${cur === v ? 'text-light-on-primary-subtle dark:text-dark-on-primary-subtle' : 'text-light-on-surface dark:text-dark-on-surface'}"><span>${esc(l)}</span>${cur === v ? ic('check', 'text-[20px]') : ''}</button>`;
    return sheet('Filter by month', `<div class="flex flex-col -mx-1">${row('all', 'All time')}${keys.map((k) => row(k, LM.monthLabel(k))).join('')}</div>`);
  }
  function prefSheet(s) {
    const def = PREF[s.key];
    if (!def) return '';
    const cur = LM.settings()[s.key];
    return sheet(def.title, `<div class="flex flex-col -mx-1">${def.options.map(([v, l]) => `<button type="button" data-act="pref-set" data-key="${s.key}" data-value="${esc(v)}" class="w-full min-h-[48px] px-3 flex items-center justify-between gap-3 rounded-md text-left font-body text-body-md ${cur === v ? 'text-light-on-primary-subtle dark:text-dark-on-primary-subtle' : 'text-light-on-surface dark:text-dark-on-surface'}"><span>${esc(l)}</span>${cur === v ? ic('check', 'text-[20px]') : ''}</button>`).join('')}</div>`);
  }
  function profileSheet() {
    const st = LM.settings();
    const inp = 'w-full min-h-[48px] px-gutter-md py-3 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary';
    return sheet('Edit Profile', `<label class="flex flex-col gap-1.5"><span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Name</span><input id="profile-name" type="text" value="${esc(st.name)}" placeholder="Your name" class="${inp}"></label>
      <label class="flex flex-col gap-1.5"><span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Email</span><input id="profile-email" type="email" value="${esc(st.email)}" placeholder="you@example.com" class="${inp}"></label>
      <button type="button" data-act="profile-save" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">Save Profile</button>`);
  }
  function confirmSheet(s) {
    let title = 'Are you sure?', msg = '', btn = 'Confirm', danger = true;
    if (s.action === 'delete-entry') {
      const e = LM.entry(s.id);
      if (!e) return '';
      title = 'Delete entry?'; msg = `"${e.title}" and all of its history will be permanently removed.`; btn = 'Delete';
    } else if (s.action === 'signout') {
      title = 'Sign out?'; msg = 'This clears all your entries and resets Lastmark to a blank state.'; btn = 'Reset & Sign Out';
    } else if (s.action === 'import') {
      title = 'Restore backup?'; msg = `This replaces your current entries with ${s.count} entries from the backup file.`; btn = 'Restore';
    }
    return sheet(title, `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-1">${esc(msg)}</p>
      <div class="flex flex-col gap-2">
        <button type="button" data-act="confirm-ok" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm font-label text-label-lg ${danger ? 'bg-danger text-on-danger' : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'}">${btn}</button>
        <button type="button" data-act="close-sheet" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface font-label text-label-lg">Cancel</button>
      </div>`);
  }
  function sheetFor(s) {
    if (!s) return current && current.name === 'new' ? createSheet() : '';
    switch (s.type) {
      case 'actions': return actionsSheet(s);
      case 'hist': return histSheet(s);
      case 'occ': return occSheet(s);
      case 'add-occ': return addOccSheet(s);
      case 'month': return monthSheet();
      case 'pref': return prefSheet(s);
      case 'profile': return profileSheet();
      case 'confirm': return confirmSheet(s);
      default: return '';
    }
  }
  function renderOverlay() { overlay.innerHTML = sheetFor(LM.ui.sheet); }

  /* ---------------- render / router ---------------- */
  function rerender() {
    app.innerHTML = viewFor(current);
    renderOverlay();
  }
  function render(r, isRouteChange) {
    app.innerHTML = viewFor(r);
    const root = app.firstElementChild;
    if (root) root.classList.add('lm-enter');
    renderOverlay();
    if (isRouteChange) window.scrollTo(0, 0);
    if (r.name === 'entries' && focusSearch) {
      focusSearch = false;
      const inp = document.getElementById('entries-search');
      if (inp) { inp.focus(); inp.select(); }
    }
  }
  function replaceRoute(href) {
    if (navIdx >= 0) navStack[navIdx] = href;
    location.replace(href);
  }
  function goBack() {
    if (navIdx > 0) { history.back(); return; }
    const r = current || { name: 'home' };
    let target = '#home';
    if (r.name === 'checkpoint' || r.name === 'timestamp') target = '#entries';
    else if (r.name.startsWith('new-')) target = LM.ui.returnTo || '#home';
    history.replaceState(null, '', target);
    onRoute(true);
  }
  function onRoute(fromBack) {
    if (!location.hash || location.hash === '#') history.replaceState(null, '', '#home');
    const hash = location.hash;
    const r = parseHash(hash);
    if (r.name === 'back') { goBack(); return; }
    if (navIdx >= 0 && navStack[navIdx - 1] === hash) navIdx--;
    else if (navIdx >= 0 && navStack[navIdx] === hash) { /* same */ }
    else { navStack.length = navIdx + 1; navStack.push(hash); navIdx = navStack.length - 1; }
    const prev = current;
    current = r;
    LM.ui.sheet = null;
    if (prev && prev.name.startsWith('new-') && (r.name !== prev.name || r.id !== prev.id)) LM.draft = null;
    render(r, !fromBack || !prev);
  }

  /* ---------------- form save helpers ---------------- */
  function saveCheckpoint() {
    const d = LM.draft;
    if (!d) return;
    const title = d.title.trim();
    if (!title) { LM.toast('Title is required'); const el = document.getElementById('f-title'); if (el) el.focus(); return; }
    const compound = !!d.compound;
    const unit = compound ? 'Episode' : (d.unit === 'Custom' ? (d.customUnit.trim() || 'Custom') : d.unit);
    const value = clampInt(d.value);
    const target = String(d.target).trim() === '' ? null : clampInt(d.target);
    const season = clampInt(d.season);
    const episode = clampInt(d.episode);
    const tags = parseTags(d.tags);
    const description = d.description.trim();
    const cover = d.cover || null;
    const now = new Date().toISOString();
    let entry;
    if (d.editId) {
      entry = LM.entry(d.editId);
      if (!entry) return;
      Object.assign(entry, { title, unit, compound, cover, description, tags });
      if (compound) { entry.season = season; entry.episode = episode; entry.value = episode; entry.target = null; }
      else { entry.value = value; entry.target = target; }
      LM.save();
      LM.draft = null;
      LM.toast('Checkpoint updated');
      replaceRoute('#checkpoint/' + encodeURIComponent(entry.id));
    } else {
      entry = { id: uid('cp'), type: 'checkpoint', title, unit, value: compound ? episode : value, target: compound ? null : target, compound, cover, icon: '', description, tags, pinned: false, archived: false, createdAt: now, updatedAt: now, history: [] };
      if (compound) { entry.season = season; entry.episode = episode; entry.history.push({ id: uid('h'), at: now, season, episode, note: d.note.trim() }); }
      else entry.history.push({ id: uid('h'), at: now, value, note: d.note.trim() });
      LM.entries().push(entry);
      LM.save();
      LM.draft = null;
      LM.toast('Checkpoint created');
      replaceRoute('#checkpoint/' + encodeURIComponent(entry.id));
    }
  }

  function saveTimestamp() {
    const d = LM.draft;
    if (!d) return;
    const title = d.title.trim();
    if (!title) { LM.toast('Activity name is required'); const el = document.getElementById('f-title'); if (el) el.focus(); return; }
    const repeatDays = d.repeat === 'none' ? null : Math.max(1, clampInt(d.repeat) || 14);
    const tags = parseTags(d.tags);
    if (d.editId) {
      const entry = LM.entry(d.editId);
      if (!entry) return;
      Object.assign(entry, { title, repeatDays, reminder: !!d.reminder, note: d.note.trim(), tags });
      LM.save();
      LM.draft = null;
      LM.toast('Timestamp updated');
      replaceRoute('#timestamp/' + encodeURIComponent(entry.id));
    } else {
      let at = LM.util.parseLocalDate(d.date || LM.fmt.dateInput(new Date()));
      const parts = String(d.time || '').split(':').map(Number);
      at.setHours(Number.isFinite(parts[0]) ? parts[0] : 12, Number.isFinite(parts[1]) ? parts[1] : 0, 0, 0);
      const now = new Date();
      if (at > now) at = now;
      const entry = {
        id: uid('ts'), type: 'timestamp', title, icon: LM.autoIcon(title), repeatDays, reminder: !!d.reminder, note: '', tags,
        pinned: false, archived: false, createdAt: now.toISOString(),
        occurrences: [{ id: uid('oc'), at: at.toISOString(), note: d.note.trim() }],
      };
      LM.entries().push(entry);
      LM.save();
      LM.draft = null;
      LM.toast('Timestamp created');
      replaceRoute('#timestamp/' + encodeURIComponent(entry.id));
    }
  }

  function download(filename, text, mime) {
    if (window.AndroidBridge && window.AndroidBridge.saveFile) { window.AndroidBridge.saveFile(filename, mime, text); return; }
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const csvCell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  function exportJSON() {
    return JSON.stringify({ app: 'lastmark', version: 1, exportedAt: new Date().toISOString(), settings: LM.settings(), entries: LM.entries() }, null, 2);
  }
  function exportCSV() {
    const rows = [['Type', 'Title', 'Current Progress', 'Target', 'Unit', 'Repeat', 'Updated', 'Created', 'Tags', 'Notes']];
    LM.entries().forEach((e) => {
      if (e.type === 'checkpoint') {
        rows.push(['checkpoint', e.title, LM.progressLabel(e), e.compound ? '' : (e.target == null ? '' : e.target), e.compound ? '' : e.unit, '', LM.fmt.long(e.updatedAt), LM.fmt.long(e.createdAt), (e.tags || []).join('; '), e.description || '']);
      } else {
        rows.push(['timestamp', e.title, '', '', '', LM.repeatLabel(e.repeatDays), LM.fmt.long(LM.lastAt(e)), LM.fmt.long(e.createdAt), (e.tags || []).join('; '), e.note || '']);
      }
    });
    return '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  }

  function fileToCover(file, cb) {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxW = 480;
      const scale = Math.min(1, maxW / img.width, 640 / img.height);
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      try { cb(c.toDataURL('image/jpeg', 0.82)); } catch (err) { LM.toast('Could not process image'); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); LM.toast('Could not read image'); };
    img.src = url;
  }

  function sanitizeEntry(raw) {
    if (!raw || typeof raw !== 'object' || !raw.id || !raw.title) return null;
    const e = clone(raw);
    e.type = e.type === 'timestamp' ? 'timestamp' : 'checkpoint';
    e.title = String(e.title);
    e.tags = Array.isArray(e.tags) ? e.tags.map(String) : [];
    e.pinned = !!e.pinned; e.archived = !!e.archived;
    e.createdAt = e.createdAt || new Date().toISOString();
    if (e.type === 'checkpoint') {
      e.history = Array.isArray(e.history) ? e.history : [];
      e.unit = e.unit || 'Chapter'; e.value = clampInt(e.value); e.compound = !!e.compound;
      e.updatedAt = e.updatedAt || e.createdAt;
      if (e.compound) { e.season = clampInt(e.season); e.episode = clampInt(e.episode); }
    } else {
      e.occurrences = Array.isArray(e.occurrences) ? e.occurrences.filter((o) => o && o.id && o.at) : [];
      if (!e.occurrences.length) e.occurrences.push({ id: uid('oc'), at: e.createdAt, note: '' });
      e.icon = e.icon || LM.autoIcon(e.title);
      e.repeatDays = e.repeatDays == null ? null : clampInt(e.repeatDays) || null;
    }
    return e;
  }

  /* ---------------- actions ---------------- */
  const actions = {
    nav(el, e) {
      e.preventDefault();
      const href = el.getAttribute('href');
      if (!href) return;
      if (current && current.name === 'new') location.replace(href); else location.hash = href;
    },
    new() {
      LM.ui.returnTo = location.hash || '#home';
      if (current && current.name === 'new') return;
      location.hash = '#new';
    },
    back() { LM.draft = null; goBack(); },
    'close-sheet'() {
      if (LM.ui.sheet) { LM.ui.sheet = null; renderOverlay(); }
      else if (current && current.name === 'new') goBack();
    },
    'overlay-backdrop'(el, e) { if (e.target === el) actions['close-sheet'](); },

    open(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      location.hash = (e.type === 'checkpoint' ? '#checkpoint/' : '#timestamp/') + encodeURIComponent(e.id);
    },
    sheet(el) { LM.ui.sheet = { type: 'actions', id: el.dataset.id }; renderOverlay(); },
    search() { focusSearch = true; if (current.name === 'entries') rerender(); else location.hash = '#entries'; },

    inc(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      const label = LM.increment(e);
      LM.toast(`${e.title} → ${label}`);
      rerender();
    },
    done(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      if (LM.doneToday(e)) { LM.toast('Already marked done today'); return; }
      LM.markDone(e);
      LM.toast(`${e.title} · Done today`);
      rerender();
    },
    'mark-done'(el) { actions.done(el); },

    tab(el) { LM.ui.entriesFilter = el.dataset.tab; rerender(); },
    htab(el) { LM.ui.historyKind = el.dataset.kind; rerender(); },
    'archived-toggle'() { LM.ui.showArchived = !LM.ui.showArchived; rerender(); },
    'entries-sort'() {
      const order = [['recent', 'Recently updated'], ['name', 'Name (A–Z)'], ['pinned', 'Pinned first']];
      const i = order.findIndex(([k]) => k === LM.ui.entriesSort);
      const next = order[(i + 1) % order.length];
      LM.ui.entriesSort = next[0];
      LM.toast(`Sorted: ${next[1]}`);
      rerender();
    },
    'month-sheet'() { LM.ui.sheet = { type: 'month' }; renderOverlay(); },
    'hist-month'(el) { LM.ui.historyMonth = el.dataset.value; LM.ui.sheet = null; rerender(); },

    'hist-sheet'(el) { LM.ui.sheet = { type: 'hist', id: el.dataset.id, hid: el.dataset.hid }; renderOverlay(); },
    'delete-hist'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.history = e.history.filter((h) => h.id !== el.dataset.hid);
      const latest = LM.sortHistory(e)[0];
      if (latest) {
        if (e.compound) { e.season = latest.season != null ? latest.season : e.season; e.episode = latest.episode != null ? latest.episode : e.episode; e.value = e.episode; }
        else e.value = latest.value;
        e.updatedAt = latest.at;
      }
      LM.save(); LM.ui.sheet = null; rerender(); LM.toast('Update removed');
    },
    'occ-sheet'(el) { LM.ui.sheet = { type: 'occ', id: el.dataset.id, oid: el.dataset.oid }; renderOverlay(); },
    'delete-occ'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      if (!LM.removeOccurrence(e, el.dataset.oid)) { LM.toast('At least one occurrence is required'); return; }
      LM.ui.sheet = null; rerender(); LM.toast('Occurrence removed');
    },
    'add-occ-sheet'(el) { LM.ui.sheet = { type: 'add-occ', id: el.dataset.id }; renderOverlay(); },
    'occ-save'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      const dateEl = document.getElementById('occ-date');
      const timeEl = document.getElementById('occ-time');
      const noteEl = document.getElementById('occ-note');
      const dateStr = dateEl ? dateEl.value : '';
      if (!dateStr) { LM.toast('Pick a date'); return; }
      const at = LM.util.parseLocalDate(dateStr);
      const parts = String(timeEl && timeEl.value || '').split(':').map(Number);
      at.setHours(Number.isFinite(parts[0]) ? parts[0] : 12, Number.isFinite(parts[1]) ? parts[1] : 0, 0, 0);
      const now = new Date();
      if (at > now) at.setTime(now.getTime());
      LM.addOccurrence(e, at, noteEl ? noteEl.value : '');
      LM.ui.sheet = null; rerender(); LM.toast('Occurrence added');
    },

    step(el) {
      const delta = Number(el.dataset.delta) || 0;
      if (current.name === 'checkpoint') {
        const e = LM.entry(current.id);
        if (!e) return;
        const input = document.getElementById(e.compound ? 'p-episode' : 'progress-input');
        if (input) input.value = Math.max(0, (parseInt(input.value, 10) || 0) + delta);
      }
    },
    'commit-progress'() {
      const e = LM.entry(current.id);
      if (!e) return;
      const noteEl = document.getElementById('update-note-input');
      const note = noteEl ? noteEl.value.trim() : '';
      if (e.compound) {
        const sEl = document.getElementById('p-season');
        const epEl = document.getElementById('p-episode');
        const season = clampInt(sEl && sEl.value);
        const episode = clampInt(epEl && epEl.value);
        e.season = season; e.episode = episode; e.value = episode;
        LM.addHistory(e, { season, episode, note });
      } else {
        const vEl = document.getElementById('progress-input');
        const value = clampInt(vEl && vEl.value);
        e.value = value;
        LM.addHistory(e, { value, note });
      }
      rerender();
      LM.toast(`Updated: ${LM.progressLabel(e)}`);
    },
    'archive-entry'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.archived = !e.archived; LM.save(); rerender();
      LM.toast(e.archived ? 'Entry archived' : 'Entry restored');
    },
    archive(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.archived = !e.archived; LM.save(); LM.ui.sheet = null; rerender();
      LM.toast(e.archived ? 'Entry archived' : 'Entry restored');
    },
    pin(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.pinned = !e.pinned; LM.save(); LM.ui.sheet = null; rerender();
      LM.toast(e.pinned ? 'Pinned to top' : 'Unpinned');
    },
    edit(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      LM.ui.sheet = null;
      location.hash = (e.type === 'checkpoint' ? '#new-checkpoint?id=' : '#new-timestamp?id=') + encodeURIComponent(e.id);
    },
    'ask-delete'(el) { LM.ui.sheet = { type: 'confirm', action: 'delete-entry', id: el.dataset.id }; renderOverlay(); },

    'cp-unit'(el) { if (LM.draft) { LM.draft.unit = el.dataset.value; rerender(); } },
    'cp-compound'() { if (LM.draft) { LM.draft.compound = !LM.draft.compound; rerender(); } },
    'cover-pick'() { const el = document.getElementById('cover-file'); if (el) el.click(); },
    'cover-clear'() { if (LM.draft) { LM.draft.cover = ''; rerender(); } },
    'cp-save'() { saveCheckpoint(); },
    'ts-date'(el) { if (LM.draft) { LM.draft.date = el.dataset.value; rerender(); } },
    'pick-date'() {
      const el = document.getElementById('ts-date-input');
      if (!el) return;
      if (typeof el.showPicker === 'function') { try { el.showPicker(); return; } catch (err) { /* fall through */ } }
      el.focus(); el.click();
    },
    'ts-save'() { saveTimestamp(); },

    theme(el) { LM.setTheme(el.dataset.theme); rerender(); },
    pref(el) { LM.ui.sheet = { type: 'pref', key: el.dataset.key }; renderOverlay(); },
    'pref-set'(el) {
      const key = el.dataset.key;
      LM.settings()[key] = el.dataset.value;
      LM.save(); LM.ui.sheet = null; rerender(); LM.toast('Preference updated');
    },
    'profile-sheet'() { LM.ui.sheet = { type: 'profile' }; renderOverlay(); },
    'profile-save'() {
      const nameEl = document.getElementById('profile-name');
      const emailEl = document.getElementById('profile-email');
      const name = nameEl ? nameEl.value.trim() : '';
      if (!name) { LM.toast('Name is required'); return; }
      const s = LM.settings();
      s.name = name; s.email = emailEl ? emailEl.value.trim() : s.email;
      LM.save(); LM.ui.sheet = null; rerender(); LM.toast('Profile updated');
    },

    'export-csv'() { download('lastmark-entries.csv', exportCSV(), 'text/csv;charset=utf-8'); LM.toast('CSV exported'); },
    'export-json'() { download('lastmark-entries.json', exportJSON(), 'application/json'); LM.toast('JSON exported'); },
    backup() {
      download(`lastmark-backup-${LM.fmt.dateInput(new Date())}.json`, exportJSON(), 'application/json');
      LM.settings().backupLast = new Date().toISOString();
      LM.save(); rerender(); LM.toast('Backup downloaded');
    },
    'import-sheet'() { const el = document.getElementById('import-file'); if (el) el.click(); },
    restore(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.archived = false; LM.save(); rerender(); LM.toast('Entry restored');
    },
    install() {
      if (!deferredPrompt) { LM.toast('Use browser menu → Install app'); return; }
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(() => { deferredPrompt = null; LM.ui.canInstall = false; rerender(); });
    },
    signout() { LM.ui.sheet = { type: 'confirm', action: 'signout' }; renderOverlay(); },
    'confirm-ok'() {
      const s = LM.ui.sheet;
      if (!s) return;
      if (s.action === 'delete-entry') {
        const e = LM.entry(s.id);
        LM.deleteEntry(s.id);
        LM.ui.sheet = null;
        if (e && current.name === (e.type === 'checkpoint' ? 'checkpoint' : 'timestamp') && current.id === e.id) {
          replaceRoute('#entries');
        } else { rerender(); LM.toast('Entry deleted'); }
      } else if (s.action === 'signout') {
        LM.resetAll();
        LM.ui.sheet = null; LM.draft = null;
        if (location.hash === '#home' || !location.hash) location.reload();
        else location.hash = '#home';
      } else if (s.action === 'import' && pendingImport) {
        const list = pendingImport.entries.map(sanitizeEntry).filter(Boolean);
        const arr = LM.entries();
        arr.length = 0;
        list.forEach((e) => arr.push(e));
        if (pendingImport.settings && typeof pendingImport.settings === 'object') Object.assign(LM.settings(), pendingImport.settings);
        LM.applyTheme();
        LM.save();
        pendingImport = null;
        LM.ui.sheet = null;
        rerender();
        LM.toast(`Restored ${list.length} entries`);
      }
    },
  };

  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const el = target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT') return;
    const fn = actions[el.dataset.act];
    if (!fn) return;
    if (el.tagName !== 'DIV' || el.dataset.act === 'overlay-backdrop') e.preventDefault();
    fn(el, e);
  });

  /* ---------------- input / change ---------------- */
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!(el instanceof Element)) return;
    if (el.id === 'entries-search') {
      LM.ui.entriesQuery = el.value;
      const list = document.getElementById('entries-list');
      if (list) list.innerHTML = V.entriesInner();
      return;
    }
    if (el.dataset && el.dataset.f && LM.draft) {
      const key = el.dataset.f;
      if (el.type === 'checkbox') return;
      LM.draft[key] = el.value;
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!(el instanceof Element)) return;
    if (el.id === 'cover-file') {
      const file = el.files && el.files[0];
      el.value = '';
      if (!file || !LM.draft) return;
      fileToCover(file, (dataUrl) => { if (LM.draft) { LM.draft.cover = dataUrl; rerender(); } });
      return;
    }
    if (el.id === 'import-file') {
      const file = el.files && el.files[0];
      el.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result || ''));
          const list = Array.isArray(data) ? data : data && data.entries;
          if (!Array.isArray(list)) throw new Error('bad backup');
          const valid = list.map(sanitizeEntry).filter(Boolean);
          if (!valid.length) throw new Error('empty backup');
          pendingImport = { entries: valid, settings: data && data.settings };
          LM.ui.sheet = { type: 'confirm', action: 'import', count: valid.length };
          renderOverlay();
        } catch (err) {
          LM.toast('Invalid backup file');
        }
      };
      reader.onerror = () => LM.toast('Could not read file');
      reader.readAsText(file);
      return;
    }
    if (el.dataset && el.dataset.act === 'toggle-reminders' && el.type === 'checkbox') {
      LM.settings().reminders = el.checked;
      LM.save();
      LM.toast(el.checked ? 'Reminders enabled' : 'Reminders disabled');
      return;
    }
    if (el.dataset && el.dataset.f && LM.draft) {
      const key = el.dataset.f;
      if (el.type === 'checkbox') { LM.draft[key] = el.checked; return; }
      LM.draft[key] = el.value;
      if (key === 'date') rerender();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (LM.ui.sheet || (current && current.name === 'new'))) actions['close-sheet']();
  });

  /* ---------------- PWA hooks ---------------- */
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    LM.ui.canInstall = true;
    if (current && current.name === 'settings') rerender();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    LM.ui.canInstall = false;
    LM.toast('Lastmark installed');
    if (current && current.name === 'settings') rerender();
  });
  window.addEventListener('hashchange', () => onRoute());

  /* ---------------- first-run intro ---------------- */
  const intro = document.getElementById('intro');
  const INTRO = [
    { icon: 'bookmark_check', title: 'Welcome to Lastmark', text: 'Track where you left off and when things last happened — books, series, habits, chores, all in one place.' },
    { icon: 'auto_stories', title: 'Checkpoints', text: 'Save your place in anything you are working through. Tap +1 to move forward and keep a history of every step.' },
    { icon: 'schedule', title: 'Timestamps', text: 'Remember the last time you did something. Tap Done Today, and set a repeat interval to get reminded when it is due.' },
    { icon: 'cloud_off', title: 'Private & offline', text: 'Everything stays on this device. No account needed, no internet required, and you can back up or export anytime.' }
  ];
  let introStep = 0;
  function finishIntro() {
    LM.settings().onboarded = true;
    LM.save();
    intro.hidden = true;
    intro.className = '';
    intro.innerHTML = '';
  }
  function renderIntro() {
    const s = INTRO[introStep];
    const last = introStep === INTRO.length - 1;
    const dots = INTRO.map((_, i) => `<span style="width:${i === introStep ? 24 : 8}px;height:8px;border-radius:999px;background:currentColor;opacity:${i === introStep ? 1 : .3};transition:width .2s ease,opacity .2s ease"></span>`).join('');
    intro.className = 'fixed inset-0 flex justify-center bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface';
    intro.style.zIndex = '50';
    intro.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Welcome to Lastmark" class="w-full max-w-[430px] h-full flex flex-col px-page-margin" style="padding-top:calc(16px + env(safe-area-inset-top,0px));padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))">
      <div class="flex items-center justify-between h-10">
        <div class="flex items-center gap-2">
          <div class="w-7 h-7 rounded-sm bg-light-primary dark:bg-dark-primary flex items-center justify-center text-light-on-primary dark:text-dark-on-primary">${ic('bookmark_check', 'text-[18px]', true)}</div>
          <span class="font-title text-title-md">Lastmark</span>
        </div>
        ${last ? '' : '<button type="button" data-intro="skip" class="min-h-[40px] px-3 -mr-3 font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">Skip</button>'}
      </div>
      <div class="flex-1 flex flex-col items-center justify-center text-center lm-intro-step" style="gap:20px">
        <div class="rounded-full bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle flex items-center justify-center" style="width:104px;height:104px">
          <span class="material-symbols-outlined" style="font-size:52px;font-variation-settings:'FILL' 1">${s.icon}</span>
        </div>
        <h1 class="font-headline text-headline-lg">${s.title}</h1>
        <p class="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted" style="max-width:310px">${s.text}</p>
      </div>
      <div class="flex flex-col" style="gap:16px">
        <div class="flex items-center justify-center text-light-primary dark:text-dark-primary" style="gap:6px">${dots}</div>
        <div class="flex items-center gap-3">
          ${introStep > 0 ? '<button type="button" data-intro="back" class="flex-1 min-h-[52px] px-gutter-lg py-3 rounded-card-sm border border-light-border dark:border-dark-border font-label text-label-lg">Back</button>' : ''}
          <button type="button" data-intro="next" class="flex-1 min-h-[52px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">${last ? 'Get Started' : 'Next'}</button>
        </div>
      </div>
    </div>`;
  }
  intro.addEventListener('click', (e) => {
    const el = e.target.closest('[data-intro]');
    if (!el) return;
    const act = el.dataset.intro;
    if (act === 'skip') return finishIntro();
    if (act === 'back' && introStep > 0) { introStep--; return renderIntro(); }
    if (act === 'next') {
      if (introStep < INTRO.length - 1) { introStep++; renderIntro(); } else finishIntro();
    }
  });
  function startIntroIfNeeded() {
    if (LM.settings().onboarded) return;
    introStep = 0;
    renderIntro();
    intro.hidden = false;
  }

  LM.applyTheme();
  try {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (LM.settings().theme === 'system') LM.applyTheme();
    });
  } catch (err) { /* older browsers */ }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  onRoute();
  startIntroIfNeeded();
})();
