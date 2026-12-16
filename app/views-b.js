/* Lastmark views B: create sheets, forms, settings, sheets. */
(() => {
  'use strict';
  const LM = window.LM;
  const V = (LM.views = LM.views || {});
  const esc = LM.util.esc;
  const ic = LM.icon;
  const { page, nav, backBtn, iconFor, inputCls } = LM.h;

  const areaCls = 'w-full px-gutter-md py-2.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-light-primary';
  const numCls = 'w-full min-h-[48px] px-3 py-2.5 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-mono text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-light-primary';
  const selectCls = 'min-h-[40px] px-3 py-1.5 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface';
  const primaryBtn = 'w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label flex items-center justify-center gap-2 transition-colors duration-state-change active:scale-[0.98]';
  const footerSave = (label, act) =>
    `<footer class="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-light-background dark:bg-dark-background border-t border-light-border dark:border-dark-border px-page-margin pt-3 pb-6"><button type="button" data-act="${act}" class="${primaryBtn}"><span class="text-label-lg">${label}</span></button></footer>`;

  /* ---------------- Sheets ---------------- */
  const sheet = (title, body, opt = {}) =>
    `<div data-act="overlay-backdrop" class="fixed inset-0 z-40 bg-light-on-surface/40 dark:bg-black/60 flex items-end justify-center">
      <section role="dialog" aria-modal="true" aria-label="${esc(title)}" class="w-full max-w-[430px] bg-light-surface dark:bg-dark-surface rounded-t-sheet border-t border-light-border dark:border-dark-border px-page-margin pt-3 pb-8 flex flex-col gap-gutter-md max-h-[88vh] overflow-y-auto shadow-sm">
        <div class="w-10 h-1 rounded-full bg-light-border dark:bg-dark-border mx-auto shrink-0"></div>
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${esc(title)}</h2>
          <button type="button" data-act="close-sheet" aria-label="Close" class="inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0">${ic('close', 'text-[20px]')}</button>
        </div>
        ${body}
      </section>
    </div>`;

  const item = (act, name, label, extra = '', danger = false) =>
    `<button type="button" data-act="${act}" ${extra} class="w-full min-h-[48px] px-3 flex items-center gap-3 rounded-md text-left font-body text-body-md active:bg-light-surface-elevated dark:active:bg-dark-surface-elevated ${danger ? 'text-danger' : 'text-light-on-surface dark:text-dark-on-surface'}">${ic(name, 'text-[20px] ' + (danger ? 'text-danger' : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'))}<span class="flex-1 truncate">${esc(label)}</span></button>`;

  const createSheet = () =>
    sheet('New Entry', `<div class="flex flex-col gap-gutter-sm">
      <a href="#new-checkpoint" data-act="nav" class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-gutter-md active:border-light-primary dark:active:border-dark-primary">
        <div class="flex items-center gap-gutter-md min-w-0">
          <div class="w-11 h-11 rounded-md bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle flex items-center justify-center shrink-0">${ic('bookmark', 'text-[22px]', true)}</div>
          <div class="min-w-0">
            <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">New Checkpoint</h3>
            <p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Track where you left off.</p>
          </div>
        </div>
        ${ic('chevron_right', 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0')}
      </a>
      <a href="#new-timestamp" data-act="nav" class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-gutter-md active:border-light-primary dark:active:border-dark-primary">
        <div class="flex items-center gap-gutter-md min-w-0">
          <div class="w-11 h-11 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated text-light-on-surface dark:text-dark-on-surface flex items-center justify-center shrink-0">${ic('schedule', 'text-[22px]')}</div>
          <div class="min-w-0">
            <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">New Timestamp</h3>
            <p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Remember when something last happened.</p>
          </div>
        </div>
        ${ic('chevron_right', 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0')}
      </a>
    </div>`);

  const UNITS = ['Chapter', 'Page', 'Episode', 'Season', 'Minute', 'Hour', 'Level', 'Module', 'Custom'];
  const REPEATS = [['14', 'Every 14 days'], ['7', 'Weekly'], ['30', 'Monthly'], ['none', 'None']];

  /* ---------------- Checkpoint form ---------------- */
  V.checkpointForm = (route) => {
    const editId = route.params.get('id');
    const ex = editId ? LM.entry(editId) : null;
    if (editId && (!ex || ex.type !== 'checkpoint')) return LM.h.notFound('Checkpoint');
    const key = 'cp:' + (editId || 'new');
    if (!LM.draft || LM.draft._key !== key) {
      LM.draft = ex
        ? {
            _key: key, editId: ex.id, title: ex.title, compound: !!ex.compound, unit: UNITS.includes(ex.unit) && ex.unit !== 'Custom' ? ex.unit : 'Custom',
            customUnit: UNITS.includes(ex.unit) && ex.unit !== 'Custom' ? '' : ex.unit || '', value: String(ex.value ?? 0), target: ex.target != null ? String(ex.target) : '',
            season: String(ex.season ?? 1), episode: String(ex.episode ?? 0), note: '', description: ex.description || '', tags: (ex.tags || []).join(', '), cover: ex.cover || '',
          }
        : {
            _key: key, editId: null, title: '', compound: false, unit: 'Chapter', customUnit: '', value: '', target: '', season: '1', episode: '1',
            note: '', description: '', tags: '', cover: '',
          };
    }
    const d = LM.draft;
    const unit = d.unit === 'Custom' ? d.customUnit.trim() || 'Custom' : d.unit;

    const chips = UNITS.map((u) => {
      const on = d.unit === u;
      return `<button type="button" data-act="cp-unit" data-value="${u}" aria-pressed="${on}" class="min-h-8 px-3 py-1 rounded-full font-label text-label-sm ${on ? 'bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-background' : 'bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted'}">${u}</button>`;
    }).join('');

    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin py-3 flex items-center justify-between gap-3">
      ${backBtn()}
      <h1 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${ex ? 'Edit Checkpoint' : 'New Checkpoint'}</h1>
      <div class="w-10"></div>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-gutter-md">
      <label class="flex flex-col gap-1.5">
        <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Title</span>
        <input id="f-title" data-f="title" type="text" value="${esc(d.title)}" placeholder="e.g., One Piece, The Hobbit, Elden Ring" class="${inputCls}">
      </label>
      <div class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2">
          <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Current progress</span>
          <button type="button" data-act="cp-compound" aria-pressed="${d.compound}" class="font-label text-label-sm py-1 px-2 rounded-sm ${d.compound ? 'bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-background' : 'bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle'}">Compound (S / Ep)</button>
        </div>
        <div id="single-progress"${d.compound ? ' hidden' : ''} class="grid grid-cols-2 gap-gutter-sm">
          <label class="flex flex-col gap-1">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Value (${esc(unit)})</span>
            <input data-f="value" type="number" inputmode="numeric" min="0" value="${esc(d.value)}" placeholder="0" class="${numCls}">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Target (optional)</span>
            <input data-f="target" type="number" inputmode="numeric" min="0" placeholder="e.g., 1200" value="${esc(d.target)}" class="${numCls}">
          </label>
        </div>
        <div id="compound-progress"${d.compound ? '' : ' hidden'} class="grid grid-cols-2 gap-gutter-sm">
          <label class="flex flex-col gap-1">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Season</span>
            <input data-f="season" type="number" inputmode="numeric" min="0" value="${esc(d.season)}" class="${numCls}">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Episode</span>
            <input data-f="episode" type="number" inputmode="numeric" min="0" value="${esc(d.episode)}" class="${numCls}">
          </label>
        </div>
        <div class="flex flex-col gap-1.5"${d.compound ? ' hidden' : ''}>
          <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Progress unit</span>
          <div class="flex flex-wrap gap-1.5">${chips}</div>
          ${d.unit === 'Custom' ? `<input data-f="customUnit" type="text" value="${esc(d.customUnit)}" placeholder="Unit name (e.g., Chapter, Mile, Point)" class="${inputCls} mt-1">` : ''}
        </div>
      </div>
      <div class="flex flex-col gap-gutter-sm">
        <span class="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted">Optional details</span>
        ${ex ? '' : `<label class="flex flex-col gap-1.5">
          <span class="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">Initial note</span>
          <textarea data-f="note" rows="2" placeholder="Where did you pause? e.g., Continued the Egghead arc." class="${areaCls}">${esc(d.note)}</textarea>
        </label>`}
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">Description</span>
          <input data-f="description" type="text" value="${esc(d.description)}" placeholder="Short summary or source" class="${areaCls} min-h-[44px]">
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">Tags</span>
          <input data-f="tags" type="text" value="${esc(d.tags)}" placeholder="manga, weekly, reading" class="${areaCls} min-h-[44px]">
        </label>
        <div class="flex flex-col gap-2">
          ${d.cover ? `<div class="flex items-center gap-3">
            <img src="${esc(d.cover)}" alt="Cover preview" class="w-12 h-16 rounded-sm object-cover border border-light-border dark:border-dark-border">
            <button type="button" data-act="cover-clear" class="font-label text-label-md text-danger py-2 px-2">Remove cover</button>
          </div>` : ''}
          <button type="button" data-act="cover-pick" class="min-h-[48px] px-gutter-md py-3 rounded-md bg-light-surface dark:bg-dark-surface border border-dashed border-light-border dark:border-dark-border flex items-center justify-center gap-2 text-light-on-surface-muted dark:text-dark-on-surface-muted">
            ${ic('add_photo_alternate', 'text-[20px]')}<span class="font-label text-label-md">${d.cover ? 'Change cover image' : 'Add cover image'}</span>
          </button>
          <input id="cover-file" type="file" accept="image/*" class="sr-only" tabindex="-1" aria-hidden="true">
        </div>
      </div>
    </main>
    ${footerSave(ex ? 'Save Changes' : 'Save Checkpoint', 'cp-save')}`;
    return page(inner, 'pb-24');
  };

  /* ---------------- Timestamp form ---------------- */
  V.timestampForm = (route) => {
    const editId = route.params.get('id');
    const ex = editId ? LM.entry(editId) : null;
    if (editId && (!ex || ex.type !== 'timestamp')) return LM.h.notFound('Timestamp');
    const key = 'ts:' + (editId || 'new');
    const now = new Date();
    if (!LM.draft || LM.draft._key !== key) {
      LM.draft = ex
        ? {
            _key: key, editId: ex.id, title: ex.title, date: LM.fmt.dateInput(now), time: LM.fmt.timeInput(now),
            repeat: ex.repeatDays == null ? 'none' : String(ex.repeatDays), reminder: ex.reminder !== false,
            note: ex.note || '', tags: (ex.tags || []).join(', '),
          }
        : {
            _key: key, editId: null, title: '', date: LM.fmt.dateInput(now), time: LM.fmt.timeInput(now),
            repeat: '14', reminder: true, note: '', tags: '',
          };
    }
    const d = LM.draft;
    const todayStr = LM.fmt.dateInput(now);
    const yestStr = LM.fmt.dateInput(LM.util.addDays(now, -1));
    const chipCls = (on) => `min-h-[36px] px-3 py-1.5 rounded-full font-label text-label-sm ${on ? 'bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-background' : 'bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted'}`;
    const repOpts = REPEATS.map(([v, l]) => `<option value="${v}"${d.repeat === v ? ' selected' : ''}>${l}</option>`);
    if (!REPEATS.some(([v]) => v === d.repeat)) repOpts.unshift(`<option value="${esc(d.repeat)}" selected>Every ${esc(d.repeat)} days</option>`);

    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin py-3 flex items-center justify-between gap-3">
      ${backBtn()}
      <h1 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${ex ? 'Edit Timestamp' : 'New Timestamp'}</h1>
      <div class="w-10"></div>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-gutter-md">
      <label class="flex flex-col gap-1.5">
        <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Activity name</span>
        <input id="f-title" data-f="title" type="text" value="${esc(d.title)}" placeholder="e.g., Changed bedsheets, Serviced motorcycle" class="${inputCls}">
      </label>
      ${ex ? '' : `<div class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col gap-3">
        <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">When did this last happen?</span>
        <div class="flex items-center gap-2">
          <button type="button" data-act="ts-date" data-value="${todayStr}" class="${chipCls(d.date === todayStr)}">Today</button>
          <button type="button" data-act="ts-date" data-value="${yestStr}" class="${chipCls(d.date === yestStr)}">Yesterday</button>
          <button type="button" data-act="pick-date" class="${chipCls(![todayStr, yestStr].includes(d.date))}">Pick date</button>
        </div>
        <div class="grid grid-cols-2 gap-gutter-sm">
          <label class="flex flex-col gap-1">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Date</span>
            <input id="ts-date-input" data-f="date" type="date" value="${esc(d.date)}" max="${todayStr}" class="min-h-[44px] px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
          </label>
          <label class="flex flex-col gap-1">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Time (optional)</span>
            <input data-f="time" type="time" value="${esc(d.time)}" class="min-h-[44px] px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
          </label>
        </div>
      </div>`}
      <div class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col gap-3">
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">Repeat interval</span>
            <p class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">Optional cadence for reminders</p>
          </div>
          <select data-f="repeat" aria-label="Repeat interval" class="${selectCls} shrink-0">${repOpts.join('')}</select>
        </div>
        <div class="pt-3 border-t border-light-border dark:border-dark-border flex items-center justify-between gap-3">
          <label for="ts-reminder" class="flex items-center gap-2.5 min-w-0">
            ${ic('notifications', 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0')}
            <span class="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">Remind me when due</span>
          </label>
          <input id="ts-reminder" data-f="reminder" type="checkbox"${d.reminder ? ' checked' : ''} class="w-5 h-5 rounded-sm text-light-primary focus:ring-light-primary border-light-border dark:border-dark-border">
        </div>
      </div>
      <div class="flex flex-col gap-gutter-sm">
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">${ex ? 'General notes (optional)' : 'Note (optional)'}</span>
          <textarea data-f="note" rows="2" placeholder="${ex ? 'Wash on gentle cycle, spare in the drawer…' : 'Add context for this occurrence'}" class="${areaCls}">${esc(d.note)}</textarea>
        </label>
        <label class="flex flex-col gap-1.5">
          <span class="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">Tags (optional)</span>
          <input data-f="tags" type="text" value="${esc(d.tags)}" placeholder="home, chores, bedroom" class="${areaCls} min-h-[44px]">
        </label>
      </div>
    </main>
    ${footerSave(ex ? 'Save Changes' : 'Save Timestamp', 'ts-save')}`;
    return page(inner, 'pb-24');
  };

  /* ---------------- Settings ---------------- */
  V.settings = () => {
    const s = LM.settings();
    const archived = LM.entries().filter((e) => e.archived);
    const tbtn = (mode, name, label) => {
      const on = s.theme === mode;
      return `<button type="button" data-act="theme" data-theme="${mode}" aria-pressed="${on}" class="theme-btn min-h-[40px] rounded-sm font-label text-label-md flex items-center justify-center gap-1.5 ${on ? 'bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-background' : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'}">${ic(name, 'text-[16px]')}<span>${label}</span></button>`;
    };
    const prefRow = (key, name, label, value, control = '') =>
      `<button type="button" data-act="pref" data-key="${key}" class="w-full min-h-[52px] px-gutter-md py-3 flex items-center justify-between gap-3 text-left">
        <div class="flex items-center gap-3 min-w-0">${ic(name, 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0')}<span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">${label}</span></div>
        <div class="flex items-center gap-1 text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0">${control || `<span class="font-label text-label-md tabular-nums">${esc(value)}</span>${ic('chevron_right', 'text-[18px]')}`}</div>
      </button>`;
    const checkRow = (act, name, label, sub, checked) =>
      `<div class="min-h-[52px] px-gutter-md py-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${ic(name, 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0')}
          <div class="min-w-0">
            <p class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">${label}</p>
            ${sub ? `<p class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${sub}</p>` : ''}
          </div>
        </div>
        <input type="checkbox" data-act="${act}" aria-label="${esc(label)}"${checked ? ' checked' : ''} class="w-5 h-5 rounded-sm text-light-primary focus:ring-light-primary border-light-border dark:border-dark-border shrink-0">
      </div>`;
    const dataRow = (act, name, label, right, extra = '') =>
      `<button type="button" data-act="${act}" ${extra} class="w-full min-h-[52px] px-gutter-md py-3 flex items-center justify-between gap-3 text-left">
        <div class="flex items-center gap-3">${ic(name, 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted')}<span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">${label}</span></div>
        ${right || ic('chevron_right', 'text-[18px] text-light-on-surface-muted dark:text-dark-on-surface-muted')}
      </button>`;
    const sectionTitle = (id, text) =>
      `<h2 id="${id}" class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted uppercase tracking-wide px-1">${text}</h2>`;
    const card = (inner) => `<div class="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">${inner}</div>`;
    const backupLabel = s.backupLast ? `Last: ${esc(LM.fmt.date(s.backupLast))}` : 'Never';
    const sampleDate = LM.fmt.date(new Date(), s.dateFormat);

    const archivedHtml = archived.length
      ? `<section aria-labelledby="sec-archived" class="flex flex-col gap-gutter-xs">
          ${sectionTitle('sec-archived', `Archived (${archived.length})`)}
          ${card(archived.map((x) => `<div class="min-h-[52px] px-gutter-md py-3 flex items-center justify-between gap-3">
            <button type="button" data-act="open" data-id="${esc(x.id)}" class="flex items-center gap-3 min-w-0 flex-1 text-left">
              ${ic(iconFor(x), 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0')}
              <span class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(x.title)}</span>
            </button>
            <button type="button" data-act="restore" data-id="${esc(x.id)}" class="shrink-0 min-h-[36px] px-3 py-1.5 rounded-full bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle font-label text-label-sm">Restore</button>
          </div>`).join(''))}
        </section>`
      : '';

    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin pt-4 pb-3">
      <h1 class="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">Settings</h1>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-section">
      <button type="button" data-act="profile-sheet" aria-label="Edit profile" class="w-full p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-3 text-left">
        <div class="flex items-center gap-3 min-w-0">
          ${s.name ? `<img src="assets/avatar.webp" alt="${esc(s.name)}" class="w-12 h-12 rounded-full object-cover border border-light-border dark:border-dark-border shrink-0">` : `<span class="w-12 h-12 rounded-full border border-light-border dark:border-dark-border bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle flex items-center justify-center shrink-0">${ic('person', 'text-[26px]')}</span>`}
          <div class="min-w-0">
            <h2 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(s.name || 'Guest')}</h2>
            <p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">${esc(s.email || 'No email added')}</p>
          </div>
        </div>
        ${ic('chevron_right', 'text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0')}
      </button>
      <section aria-labelledby="sec-appearance" class="flex flex-col gap-gutter-xs">
        ${sectionTitle('sec-appearance', 'Appearance')}
        <div class="p-1.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border grid grid-cols-3 gap-1">
          ${tbtn('light', 'light_mode', 'Light')}
          ${tbtn('dark', 'dark_mode', 'Dark')}
          ${tbtn('system', 'smartphone', 'System')}
        </div>
      </section>
      <section aria-labelledby="sec-preferences" class="flex flex-col gap-gutter-xs">
        ${sectionTitle('sec-preferences', 'Preferences')}
        ${card(
          prefRow('dateFormat', 'calendar_month', 'Date Format', sampleDate) +
          prefRow('timeFormat', 'schedule', 'Time Format', s.timeFormat === '24h' ? '24-hour' : '12-hour') +
          prefRow('firstDay', 'today', 'First Day of Week', s.firstDay) +
          prefRow('dashboardView', 'dashboard', 'Default Dashboard View', s.dashboardView)
        )}
      </section>
      <section aria-labelledby="sec-notifications" class="flex flex-col gap-gutter-xs">
        ${sectionTitle('sec-notifications', 'Notifications')}
        ${card(
          checkRow('toggle-reminders', 'notifications', 'Enable Reminders', 'Alert when repeat intervals are due', s.reminders) +
          prefRow('reminderTime', 'tune', 'Reminder Preferences', LM.h.fmtTimeShort(s.reminderTime))
        )}
      </section>
      ${archivedHtml}
      <section aria-labelledby="sec-data" class="flex flex-col gap-gutter-xs">
        ${sectionTitle('sec-data', 'Data Management')}
        ${card(
          dataRow('export-csv', 'table_view', 'Export CSV') +
          dataRow('backup', 'cloud_upload', 'Backup', `<span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${backupLabel}</span>`) +
          dataRow('import-sheet', 'restore', 'Restore', '') +
          (LM.ui.canInstall ? dataRow('install', 'install_mobile', 'Install App') : '')
        )}
        <input id="import-file" type="file" accept="application/json,.json" class="sr-only" tabindex="-1" aria-hidden="true">
      </section>
      <section aria-label="Sign out" class="pb-4">
        <button type="button" data-act="signout" class="w-full min-h-[48px] px-gutter-md py-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-danger font-label text-label-lg flex items-center justify-center gap-2">
          ${ic('logout', 'text-[20px]')}<span>Sign out</span>
        </button>
      </section>
    </main>
    ${nav('settings')}`;
    return page(inner);
  };

  LM.sheets = { sheet, item, createSheet };
})();
