/* Lastmark app: router, delegated events, sheets, forms glue, PWA hooks. */
(() => {
  'use strict';
  const LM = window.LM;
  const V = LM.views;
  const { esc, uid } = LM.util;
  const { sheet, item, createSheet } = LM.sheets;
  const ic = LM.icon;
  const t = LM.t;
  const app = document.getElementById('app');
  const overlay = document.getElementById('overlay');

  const ALIASES = { 'create-checkpoint': 'new-checkpoint', 'create-timestamp': 'new-timestamp' };
  const UNITS = ['Chapter', 'Page', 'Episode', 'Season', 'Minute', 'Hour', 'Level', 'Module', 'Custom'];
  const PREF = {
    dateFormat: { title: 'Date Format', options: [['MMM D, YYYY', 'MMM D, YYYY (Dec 16, 2026)'], ['D MMM YYYY', 'D MMM YYYY'], ['YYYY-MM-DD', 'YYYY-MM-DD']] },
    timeFormat: { title: 'Time Format', options: [['12h', '12-hour (2:30 PM)'], ['24h', '24-hour (14:30)']] },
    firstDay: { title: 'First Day of Week', options: [['Monday', 'Monday'], ['Sunday', 'Sunday']] },
    dashboardView: { title: 'Default Dashboard View', options: [['Mixed', 'Mixed'], ['Checkpoints', 'Checkpoints'], ['Timestamps', 'Timestamps']] },
    lang: { title: 'Language', options: [['id', 'Bahasa Indonesia'], ['en', 'English']] },
  };

  let current = null;
  const navStack = [];
  let navIdx = -1;
  let focusSearch = false;
  let deferredPrompt = null;
  let pendingRestore = null;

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
    let id = null;
    try { id = segs[1] ? decodeURIComponent(segs[1]) : null; } catch (err) { id = segs[1] || null; }
    return { name, id, params };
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
      ${item('open', 'open_in_new', t('Open details'), id)}
      ${item('pin', 'push_pin', e.pinned ? t('Unpin') : t('Pin to top'), id)}
      ${item('edit', 'edit', t('Edit'), id)}
      ${item('archive', e.archived ? 'unarchive' : 'archive', e.archived ? t('Unarchive') : t('Archive'), id)}
      ${item('ask-delete', 'delete', t('Delete'), id, true)}
    </div>`);
  }
  function histSheet(s) {
    const e = LM.entry(s.id);
    const h = e && e.history.find((x) => x.id === s.hid);
    if (!h) return '';
    const label = e.compound ? `${t('Season')} ${h.season}, ${t('Episode')} ${h.episode}` : `${t(e.unit)} ${h.value}`;
    return sheet(t('Update options'), `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-2">${esc(LM.fmt.long(h.at))} · ${esc(label)}</p>
      <div class="flex flex-col -mx-1">${item('delete-hist', 'delete', t('Delete this update'), `data-id="${esc(e.id)}" data-hid="${esc(h.id)}"`, true)}</div>`);
  }
  function occSheet(s) {
    const e = LM.entry(s.id);
    const o = e && e.occurrences.find((x) => x.id === s.oid);
    if (!o) return '';
    return sheet(t('Occurrence options'), `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-2">${esc(LM.fmt.long(o.at))}</p>
      <div class="flex flex-col -mx-1">${item('delete-occ', 'delete', t('Delete occurrence'), `data-id="${esc(e.id)}" data-oid="${esc(o.id)}"`, true)}</div>`);
  }
  function addOccSheet(s) {
    const e = LM.entry(s.id);
    if (!e) return '';
    const now = new Date();
    const inp = 'min-h-[44px] px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums w-full';
    return sheet(t('Add previous occurrence'), `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-2">${esc(e.title)}</p>
      <div class="grid grid-cols-2 gap-gutter-sm">
        <label class="flex flex-col gap-1"><span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${t('Date')}</span><input id="occ-date" type="date" value="${LM.fmt.dateInput(now)}" max="${LM.fmt.dateInput(now)}" class="${inp}"></label>
        <label class="flex flex-col gap-1"><span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${t('Time')}</span><input id="occ-time" type="time" value="${LM.fmt.timeInput(now)}" class="${inp}"></label>
      </div>
      <textarea id="occ-note" rows="2" placeholder="${esc(t('Note (optional)'))}" class="w-full px-gutter-md py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface"></textarea>
      <button type="button" data-act="occ-save" data-id="${esc(e.id)}" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">${t('Add Occurrence')}</button>`);
  }
  function reminderSheet() {
    const now = new Date();
    const def = new Date(now.getTime());
    def.setHours(now.getHours() + 1, 0, 0, 0);
    const inp = 'min-h-[44px] px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums w-full';
    const lbl = 'font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted';
    return sheet(t('New Reminder'), `<label class="flex flex-col gap-1"><span class="${lbl}">${t('Reminder title')}</span><input id="rem-title" type="text" placeholder="${esc(t('e.g., Call mom, Pay rent'))}" class="${inp}"></label>
      <div class="grid grid-cols-2 gap-gutter-sm">
        <label class="flex flex-col gap-1"><span class="${lbl}">${t('Date')}</span><input id="rem-date" type="date" value="${LM.fmt.dateInput(def)}" min="${LM.fmt.dateInput(now)}" class="${inp}"></label>
        <label class="flex flex-col gap-1"><span class="${lbl}">${t('Time')}</span><input id="rem-time" type="time" value="${LM.fmt.timeInput(def)}" class="${inp}"></label>
      </div>
      <button type="button" data-act="reminder-save" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">${t('Save Reminder')}</button>`);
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
    return sheet(t('Filter by month'), `<div class="flex flex-col -mx-1">${row('all', t('All time'))}${keys.map((k) => row(k, LM.monthLabel(k))).join('')}</div>`);
  }
  function prefSheet(s) {
    const def = PREF[s.key];
    if (!def) return '';
    const cur = LM.settings()[s.key];
    return sheet(t(def.title), `<div class="flex flex-col -mx-1">${def.options.map(([v, l]) => `<button type="button" data-act="pref-set" data-key="${s.key}" data-value="${esc(v)}" class="w-full min-h-[48px] px-3 flex items-center justify-between gap-3 rounded-md text-left font-body text-body-md ${cur === v ? 'text-light-on-primary-subtle dark:text-dark-on-primary-subtle' : 'text-light-on-surface dark:text-dark-on-surface'}"><span>${esc(t(l))}</span>${cur === v ? ic('check', 'text-[20px]') : ''}</button>`).join('')}</div>`);
  }
  function profileSheet() {
    const st = LM.settings();
    const inp = 'w-full min-h-[48px] px-gutter-md py-3 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary';
    return sheet(t('Edit Profile'), `<label class="flex flex-col gap-1.5"><span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">${t('Name')}</span><input id="profile-name" type="text" value="${esc(st.name)}" placeholder="${esc(t('Your name'))}" class="${inp}"></label>
      <label class="flex flex-col gap-1.5"><span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">${t('Email')}</span><input id="profile-email" type="email" value="${esc(st.email)}" placeholder="${esc(t('you@example.com'))}" class="${inp}"></label>
      <button type="button" data-act="profile-save" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">${t('Save Profile')}</button>`);
  }
  function confirmSheet(s) {
    let title = t('Are you sure?'), msg = '', btn = t('Confirm'), danger = true;
    if (s.action === 'delete-entry') {
      const e = LM.entry(s.id);
      if (!e) return '';
      title = t('Delete entry?'); msg = t('"{title}" and all of its history will be permanently removed.').replace('{title}', e.title); btn = t('Delete');
    } else if (s.action === 'restore-backup') {
      const v = pendingRestore && LM.validateBackup(pendingRestore);
      if (!v || !v.ok) return '';
      title = t('Restore this backup?');
      msg = `${t('Restoring replaces all current data. Your current data is saved automatically first.')} ${v.data.entries.length} ${t('Entries')} · ${v.data.reminders.length} ${t('Reminders')}`;
      btn = t('Restore'); danger = false;
    }
    return sheet(title, `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted -mt-1">${esc(msg)}</p>
      <div class="flex flex-col gap-2">
        <button type="button" data-act="confirm-ok" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm font-label text-label-lg ${danger ? 'bg-danger text-on-danger' : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'}">${btn}</button>
        <button type="button" data-act="close-sheet" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface font-label text-label-lg">${t('Cancel')}</button>
      </div>`);
  }
  function sheetFor(s) {
    if (!s) return current && current.name === 'new' ? createSheet() : '';
    switch (s.type) {
      case 'actions': return actionsSheet(s);
      case 'hist': return histSheet(s);
      case 'occ': return occSheet(s);
      case 'add-occ': return addOccSheet(s);
      case 'add-reminder': return reminderSheet();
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
    if (!title) { LM.toast(t('Title is required')); const el = document.getElementById('f-title'); if (el) el.focus(); return; }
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
      LM.toast(t('Checkpoint updated'));
      replaceRoute('#checkpoint/' + encodeURIComponent(entry.id));
    } else {
      entry = { id: uid('cp'), type: 'checkpoint', title, unit, value: compound ? episode : value, target: compound ? null : target, compound, cover, icon: '', description, tags, pinned: false, archived: false, createdAt: now, updatedAt: now, history: [] };
      if (compound) { entry.season = season; entry.episode = episode; entry.history.push({ id: uid('h'), at: now, season, episode, note: d.note.trim() }); }
      else entry.history.push({ id: uid('h'), at: now, value, note: d.note.trim() });
      LM.entries().push(entry);
      LM.save();
      LM.draft = null;
      LM.toast(t('Checkpoint created'));
      replaceRoute('#checkpoint/' + encodeURIComponent(entry.id));
    }
  }

  function saveTimestamp() {
    const d = LM.draft;
    if (!d) return;
    const title = d.title.trim();
    if (!title) { LM.toast(t('Activity name is required')); const el = document.getElementById('f-title'); if (el) el.focus(); return; }
    const repeatDays = d.repeat === 'none' ? null : Math.max(1, clampInt(d.repeat) || 14);
    const tags = parseTags(d.tags);
    if (d.editId) {
      const entry = LM.entry(d.editId);
      if (!entry) return;
      Object.assign(entry, { title, repeatDays, note: d.note.trim(), tags });
      LM.save();
      LM.draft = null;
      LM.toast(t('Timestamp updated'));
      replaceRoute('#timestamp/' + encodeURIComponent(entry.id));
    } else {
      let at = LM.util.parseLocalDate(d.date || LM.fmt.dateInput(new Date()));
      const timeStr = String(d.time || '');
      const parts = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr.split(':').map(Number) : null;
      at.setHours(parts ? parts[0] : 12, parts ? parts[1] : 0, 0, 0);
      const now = new Date();
      if (at > now) at = now;
      const entry = {
        id: uid('ts'), type: 'timestamp', title, icon: LM.autoIcon(title), repeatDays, note: '', tags,
        pinned: false, archived: false, createdAt: now.toISOString(),
        occurrences: [{ id: uid('oc'), at: at.toISOString(), note: d.note.trim() }],
      };
      LM.entries().push(entry);
      LM.save();
      LM.draft = null;
      LM.toast(t('Timestamp created'));
      replaceRoute('#timestamp/' + encodeURIComponent(entry.id));
    }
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
      try { cb(c.toDataURL('image/jpeg', 0.82)); } catch (err) { LM.toast(t('Could not process image')); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); LM.toast(t('Could not read image')); };
    img.src = url;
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
      if (LM.doneToday(e)) { LM.toast(t('Already marked done today')); return; }
      LM.markDone(e);
      LM.toast(`${e.title} · ${t('Done today')}`);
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
      LM.toast(`${t('Sorted')}: ${t(next[1])}`);
      rerender();
    },
    'month-sheet'() { LM.ui.sheet = { type: 'month' }; renderOverlay(); },
    'hist-month'(el) { LM.ui.historyMonth = el.dataset.value; LM.ui.sheet = null; rerender(); },

    'hist-sheet'(el) { LM.ui.sheet = { type: 'hist', id: el.dataset.id, hid: el.dataset.hid }; renderOverlay(); },
    'delete-hist'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      if (LM.deleteHistory(e, el.dataset.hid)) {
        LM.ui.sheet = null; rerender(); LM.toast(t('Update removed'));
      }
    },
    'occ-sheet'(el) { LM.ui.sheet = { type: 'occ', id: el.dataset.id, oid: el.dataset.oid }; renderOverlay(); },
    'delete-occ'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      if (!LM.removeOccurrence(e, el.dataset.oid)) { LM.toast(t('At least one occurrence is required')); return; }
      LM.ui.sheet = null; rerender(); LM.toast(t('Occurrence removed'));
    },
    'add-occ-sheet'(el) { LM.ui.sheet = { type: 'add-occ', id: el.dataset.id }; renderOverlay(); },
    'occ-save'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      const dateEl = document.getElementById('occ-date');
      const timeEl = document.getElementById('occ-time');
      const noteEl = document.getElementById('occ-note');
      const dateStr = dateEl ? dateEl.value : '';
      if (!dateStr) { LM.toast(t('Pick a date')); return; }
      const at = LM.util.parseLocalDate(dateStr);
      const timeStr = String((timeEl && timeEl.value) || '');
      const parts = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr.split(':').map(Number) : null;
      at.setHours(parts ? parts[0] : 12, parts ? parts[1] : 0, 0, 0);
      const now = new Date();
      if (at > now) at.setTime(now.getTime());
      LM.addOccurrence(e, at, noteEl ? noteEl.value : '');
      LM.ui.sheet = null; rerender(); LM.toast(t('Occurrence added'));
    },

    'reminder-new'() { LM.ui.sheet = { type: 'add-reminder' }; renderOverlay(); },
    'reminder-del'(el) { LM.removeReminder(el.dataset.id); rerender(); LM.toast(t('Reminder removed')); },
    'reminder-save'() {
      const titleEl = document.getElementById('rem-title');
      const dateEl = document.getElementById('rem-date');
      const timeEl = document.getElementById('rem-time');
      const title = titleEl ? titleEl.value.trim() : '';
      if (!title) { LM.toast(t('Reminder title is required')); if (titleEl) titleEl.focus(); return; }
      const dateStr = dateEl ? dateEl.value : '';
      const at = dateStr ? LM.util.parseLocalDate(dateStr) : new Date(NaN);
      const timeStr = (timeEl && timeEl.value) || '';
      const parts = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr.split(':').map(Number) : null;
      if (!isNaN(at.getTime())) at.setHours(parts ? parts[0] : 9, parts ? parts[1] : 0, 0, 0);
      if (isNaN(at.getTime()) || at.getTime() <= Date.now()) { LM.toast(t('Pick a future date and time')); return; }
      if (window.AndroidBridge && window.AndroidBridge.requestNotificationPermission) window.AndroidBridge.requestNotificationPermission();
      else if (window.Notification && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (err) { /* unsupported */ } }
      LM.addReminder(title, at);
      LM.ui.sheet = null; rerender(); LM.toast(t('Reminder set'));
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
      LM.toast(`${t('Updated')}: ${LM.progressLabel(e)}`);
    },
    'archive-entry'(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.archived = !e.archived; LM.save(); rerender();
      LM.toast(e.archived ? t('Entry archived') : t('Entry restored'));
    },
    archive(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.archived = !e.archived; LM.save(); LM.ui.sheet = null; rerender();
      LM.toast(e.archived ? t('Entry archived') : t('Entry restored'));
    },
    pin(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.pinned = !e.pinned; LM.save(); LM.ui.sheet = null; rerender();
      LM.toast(e.pinned ? t('Pinned to top') : t('Unpinned'));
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
      const key = el.dataset.key, value = el.dataset.value;
      LM.ui.sheet = null;
      if (key === 'lang') { LM.setLang(value); rerender(); LM.toast(t('Language updated')); return; }
      LM.settings()[key] = value;
      LM.save(); rerender(); LM.toast(t('Preference updated'));
    },
    'profile-sheet'() { LM.ui.sheet = { type: 'profile' }; renderOverlay(); },
    'profile-save'() {
      const nameEl = document.getElementById('profile-name');
      const emailEl = document.getElementById('profile-email');
      const name = nameEl ? nameEl.value.trim() : '';
      if (!name) { LM.toast(t('Name is required')); return; }
      const s = LM.settings();
      s.name = name; s.email = emailEl ? emailEl.value.trim() : s.email;
      LM.save(); LM.ui.sheet = null; rerender(); LM.toast(t('Profile updated'));
    },

    restore(el) {
      const e = LM.entry(el.dataset.id);
      if (!e) return;
      e.archived = false; LM.save(); rerender(); LM.toast(t('Entry restored'));
    },
    install() {
      if (!deferredPrompt) { LM.toast(t('Use browser menu → Install app')); return; }
      deferredPrompt.prompt();
      deferredPrompt.userChoice.finally(() => { deferredPrompt = null; LM.ui.canInstall = false; rerender(); });
    },
    'confirm-ok'(el) {
      const s = LM.ui.sheet;
      if (!s) return;
      if (s.action === 'restore-backup') {
        const obj = pendingRestore;
        if (!obj) { LM.ui.sheet = null; rerender(); return; }
        if (el) el.disabled = true;
        LM.restoreBackup(obj).then((res) => {
          pendingRestore = null;
          LM.ui.sheet = null;
          if (!res.ok) { rerender(); LM.toast(res.error || t('Could not read file')); return; }
          rerender(); LM.toast(t('Backup restored'));
        }).catch(() => { if (el) el.disabled = false; LM.toast(t('Backup failed')); });
        return;
      }
      if (s.action !== 'delete-entry') return;
      const e = LM.entry(s.id);
      LM.deleteEntry(s.id);
      LM.ui.sheet = null;
      if (e && current.name === (e.type === 'checkpoint' ? 'checkpoint' : 'timestamp') && current.id === e.id) {
        replaceRoute('#entries');
      } else { rerender(); LM.toast(t('Entry deleted')); }
    },
    'export-backup'() {
      try {
        const data = LM.backup();
        const name = `lastmark-backup-${data.createdAt.slice(0, 10)}.json`;
        const text = JSON.stringify(data, null, 2);
        if (window.AndroidBridge && window.AndroidBridge.saveFile) {
          window.AndroidBridge.saveFile(name, 'application/json', text);
        } else {
          const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
          const a = document.createElement('a');
          a.href = url; a.download = name;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        LM.toast(t('Backup downloaded'));
      } catch (err) { LM.toast(t('Backup failed')); }
    },
    'restore-backup'() {
      const inp = document.getElementById('backup-file');
      if (inp) { inp.value = ''; inp.click(); }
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
    if (el.id === 'backup-file') {
      const file = el.files && el.files[0];
      el.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        let obj;
        try { obj = JSON.parse(String(reader.result || '')); } catch (err) { LM.toast(t('Could not read file')); return; }
        const v = LM.validateBackup(obj);
        if (!v.ok) { LM.toast(v.error); return; }
        pendingRestore = obj;
        LM.ui.sheet = { type: 'confirm', action: 'restore-backup' };
        renderOverlay();
      };
      reader.onerror = () => LM.toast(t('Could not read file'));
      reader.readAsText(file);
      return;
    }
    if (el.dataset && el.dataset.f && LM.draft) {
      const key = el.dataset.f;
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
    LM.toast(t('Lastmark installed'));
    if (current && current.name === 'settings') rerender();
  });
  window.addEventListener('hashchange', () => onRoute());

  /* ---------------- first-run intro ---------------- */
  const intro = document.getElementById('intro');
  const INTRO = [
    { icon: 'bookmark_check', title: 'Welcome to Lastmark', text: 'Track where you left off and when things last happened — books, series, habits, chores, all in one place.' },
    { icon: 'auto_stories', title: 'Checkpoints', text: 'Save your place in anything you are working through. Tap +1 to move forward and keep a history of every step.' },
    { icon: 'schedule', title: 'Timestamps', text: 'Remember the last time you did something. Tap Done Today to log it, and set a repeat interval to see when it is next due.' },
    { icon: 'cloud_off', title: 'Private & offline', text: 'Everything stays on this device. No account needed, no internet required.' }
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
    intro.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(t('Welcome to Lastmark'))}" class="w-full max-w-[430px] h-full flex flex-col px-page-margin" style="padding-top:calc(16px + env(safe-area-inset-top,0px));padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))">
      <div class="flex items-center justify-between h-10">
        <div class="flex items-center gap-2">
          <img src="assets/logo-light.svg" alt="" class="lm-logo-light w-8 h-8"><img src="assets/logo-dark.svg" alt="" class="lm-logo-dark w-8 h-8">
          <span class="font-title text-title-md">Lastmark</span>
        </div>
        ${last ? '' : `<button type="button" data-intro="skip" class="min-h-[40px] px-3 -mr-3 font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">${t('Skip')}</button>`}
      </div>
      <div class="flex-1 flex flex-col items-center justify-center text-center lm-intro-step" style="gap:20px">
        <div class="rounded-full bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle flex items-center justify-center" style="width:104px;height:104px">
          <span class="material-symbols-outlined" style="font-size:52px;font-variation-settings:'FILL' 1">${s.icon}</span>
        </div>
        <h1 class="font-headline text-headline-lg">${t(s.title)}</h1>
        <p class="font-body text-body-md text-light-on-surface-muted dark:text-dark-on-surface-muted" style="max-width:310px">${esc(t(s.text))}</p>
      </div>
      <div class="flex flex-col" style="gap:16px">
        <div class="flex items-center justify-center text-light-primary dark:text-dark-primary" style="gap:6px">${dots}</div>
        <div class="flex items-center gap-3">
          ${introStep > 0 ? `<button type="button" data-intro="back" class="flex-1 min-h-[52px] px-gutter-lg py-3 rounded-card-sm border border-light-border dark:border-dark-border font-label text-label-lg">${t('Back')}</button>` : ''}
          <button type="button" data-intro="next" class="flex-1 min-h-[52px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg">${last ? t('Get Started') : t('Next')}</button>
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

  LM.ready.then(() => {
    LM.syncReminders();
    onRoute();
    startIntroIfNeeded();
  });
})();
