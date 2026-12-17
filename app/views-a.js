/* Lastmark views A: shared components, home, entries, history, detail pages. */
(() => {
  'use strict';
  const LM = window.LM;
  const V = (LM.views = LM.views || {});
  const esc = LM.util.esc;
  const { WEEKDAYS, MONTHS_SHORT, pad } = LM.util;
  const ic = LM.icon;
  const t = LM.t;

  const iconFor = (x) => x.icon || (x.type === 'timestamp' ? LM.autoIcon(x.title) : 'bookmark');
  const chipCls = (active) =>
    'min-h-[36px] px-3.5 py-1.5 rounded-full font-label whitespace-nowrap ' +
    (active
      ? 'bg-light-on-surface dark:bg-dark-on-surface text-light-surface dark:text-dark-background'
      : 'bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface-muted dark:text-dark-on-surface-muted');
  const chip = (label, active, attrs) =>
    `<button type="button" role="tab" aria-selected="${active ? 'true' : 'false'}" ${attrs} class="${chipCls(active)}"><span class="text-label-md">${label}</span></button>`;

  const page = (inner, padCls = 'lm-page-pad') =>
    `<div class="min-h-dvh w-full max-w-[430px] mx-auto bg-light-background dark:bg-dark-background flex flex-col relative ${padCls}">${inner}</div>`;

  const nav = (active) => {
    const item = (href, key, name, label) => {
      const on = active === key;
      return `<a href="${href}"${on ? ' aria-current="page"' : ''} class="flex flex-col items-center justify-center py-1 ${on ? 'text-light-on-primary-subtle dark:text-dark-on-primary-subtle' : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'}">${ic(name, '', on)}<span class="font-label text-label-sm">${t(label)}</span></a>`;
    };
    return `<nav aria-label="${esc(t('Primary mobile navigation'))}" class="lm-nav fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border px-2 pt-2 pb-5">
      <div class="grid grid-cols-5 items-center">
        ${item('#home', 'home', 'home', 'Home')}
        ${item('#entries', 'entries', 'inventory_2', 'Entries')}
        <div class="flex items-center justify-center"><button type="button" data-act="new" aria-label="${esc(t('Create new entry'))}" class="lm-fab w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-sm transition-transform duration-state-change active:scale-95">${ic('add', '')}</button></div>
        ${item('#history', 'history', 'history', 'History')}
        ${item('#settings', 'settings', 'settings', 'Settings')}
      </div>
    </nav>`;
  };

  const backBtn = () =>
    `<button type="button" data-act="back" aria-label="${esc(t('Back'))}" class="w-10 h-10 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0">${ic('arrow_back', 'text-[20px]')}</button>`;

  const emptyBlock = (icon, title, text) =>
    `<div class="py-12 px-6 flex flex-col items-center text-center gap-3">
      <div class="w-12 h-12 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted">${ic(icon, 'text-[24px]')}</div>
      <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${title}</h3>
      <p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-[260px]">${text}</p>
    </div>`;

  const notFound = (what) =>
    page(`<header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin py-3 flex items-center gap-3">${backBtn()}<h1 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Not found'))}</h1></header>
    <main class="flex-1 px-page-margin pt-gutter-md">${emptyBlock('search_off', esc(t(`${what} not found`)), esc(t('It may have been deleted. Go back to your entries.')))}
    <a href="#entries" class="block w-full min-h-[44px] rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg flex items-center justify-center">${esc(t('Back to entries'))}</a></main>${nav('entries')}`);

  const inputCls = 'w-full min-h-[48px] px-gutter-md py-3 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary';
  LM.h = { page, nav, backBtn, emptyBlock, notFound, chipCls, chip, iconFor, inputCls };
  LM.h.fmtTimeShort = (hhmm) => {
    const [h, m] = String(hhmm || '09:00').split(':').map(Number);
    if (LM.settings().timeFormat === '24h') return `${pad(h)}:${pad(m)}`;
    const ap = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}${m ? ':' + pad(m) : ''} ${ap}`;
  };

  /* ---------------- Home ---------------- */
  V.home = () => {
    const now = new Date();
    const s = LM.settings();
    const active = LM.entries().filter((x) => !x.archived);
    const cps = LM.sortEntries(active.filter((x) => x.type === 'checkpoint'), 'recent');
    const tss = LM.sortEntries(active.filter((x) => x.type === 'timestamp'), 'recent');
    const view = s.dashboardView || 'Mixed';
    const dateLabel = `${WEEKDAYS[now.getDay()]}, ${MONTHS_SHORT[now.getMonth()]} ${now.getDate()}`;

    const cpRow = (x) => `<article class="p-3.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-3">
      <button type="button" data-act="open" data-id="${esc(x.id)}" class="flex items-center gap-3 min-w-0 flex-1 text-left">
        ${x.cover
          ? `<img src="${esc(x.cover)}" alt="${esc(x.title)} ${esc(t('cover'))}" class="w-12 h-16 rounded-sm object-cover border border-light-border dark:border-dark-border shrink-0">`
          : `<div class="w-12 h-12 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0">${ic(iconFor(x), 'text-[22px]')}</div>`}
        <div class="min-w-0 flex flex-col gap-0.5">
          <span class="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted truncate">${esc(x.title)}</span>
          <p class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums truncate">${esc(LM.progressLabel(x))}</p>
          <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">${esc(t('Updated'))} ${esc(LM.fmt.rel(x.updatedAt))}</span>
        </div>
      </button>
      <button type="button" data-act="inc" data-id="${esc(x.id)}" aria-label="${esc(t('Increment'))} ${esc(x.title)}" class="shrink-0 min-h-[44px] px-3.5 py-2 rounded-md bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle font-label transition-colors duration-state-change active:scale-95"><span class="text-label-lg tabular-nums">+1</span></button>
    </article>`;

    const tsRow = (x) => {
      const last = LM.lastAt(x);
      const done = LM.doneToday(x);
      return `<article class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-3">
        <button type="button" data-act="open" data-id="${esc(x.id)}" class="flex items-center gap-3 min-w-0 flex-1 text-left">
          <div class="w-11 h-11 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0">${ic(iconFor(x), 'text-[20px]')}</div>
          <div class="min-w-0 flex flex-col gap-0.5">
            <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(x.title)}</h3>
            <p class="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">${esc(LM.fmt.rel(last))}</p>
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">${esc(t('Last done:'))} ${esc(LM.fmt.long(last))}</span>
          </div>
        </button>
        <button type="button" data-act="done" data-id="${esc(x.id)}" class="shrink-0 min-h-[40px] px-3 py-2 rounded-md border font-label transition-colors duration-state-change active:scale-95 ${done
          ? 'bg-light-primary-subtle dark:bg-dark-primary-subtle border-transparent text-light-on-primary-subtle dark:text-dark-on-primary-subtle'
          : 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface'}"><span class="text-label-md whitespace-nowrap">${esc(done ? t('Done Today ✓') : t('Done Today'))}</span></button>
      </article>`;
    };

    const recent = LM.events(true).slice(0, 4);
    const recentRows = recent.length
      ? recent.map((ev) => `<div class="px-gutter-md py-3 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            ${ic(ev.kind === 'checkpoint' ? 'bookmark' : 'schedule', 'text-[18px] shrink-0 ' + (ev.kind === 'checkpoint' ? 'text-light-on-primary-subtle dark:text-dark-on-primary-subtle' : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'))}
            <div class="min-w-0"><p class="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">${esc(ev.title)}</p></div>
          </div>
          <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums shrink-0">${esc(LM.fmt.feed(ev.at))}</span>
        </div>`).join('')
      : `<div class="px-gutter-md py-4"><p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t('Nothing recorded yet.'))}</p></div>`;

    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin pt-4 pb-3">
      <div class="flex items-center justify-between gap-gutter-sm mb-2">
        <a href="#home" class="flex items-center gap-2">
          <img src="assets/logo-light.svg" alt="" class="lm-logo-light w-9 h-9"><img src="assets/logo-dark.svg" alt="" class="lm-logo-dark w-9 h-9">
          <span class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tracking-tight">Lastmark</span>
        </a>
        <div class="flex items-center gap-gutter-sm">
          <button type="button" data-act="reminder-new" aria-label="${esc(t('Remind Me'))}" class="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change ease-state-change active:scale-95">${ic('notifications', 'text-[20px]')}</button>
          <button type="button" data-act="search" aria-label="${esc(t('Search entries'))}" class="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change ease-state-change active:scale-95">${ic('search', 'text-[20px]')}</button>
          <a href="#settings" aria-label="${esc(t('Profile and settings'))}" class="block w-10 h-10 rounded-full overflow-hidden border border-light-border dark:border-dark-border shrink-0">${LM.settings().name ? `<img src="assets/avatar.webp" alt="${esc(t('User profile'))}" class="w-full h-full object-cover">` : `<span class="w-full h-full flex items-center justify-center bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle">${ic('person', 'text-[20px]')}</span>`}</a>
        </div>
      </div>
      <div class="flex items-baseline justify-between gap-gutter-sm">
        <h1 class="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">${esc(LM.fmt.greeting(now))}</h1>
        <span class="font-label text-label-md text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">${esc(dateLabel)}</span>
      </div>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-section">
      <section aria-label="${esc(t('Summary statistics'))}" class="grid grid-cols-3 gap-gutter-sm items-stretch">
        <article class="h-full p-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col justify-between gap-1">
          <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t('Active Entries'))}</span>
          <span class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${active.length}</span>
        </article>
        <article class="h-full p-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col justify-between gap-1">
          <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t('Checkpoints'))}</span>
          <span class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${cps.length}</span>
        </article>
        <article class="h-full p-3 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col justify-between gap-1">
          <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t('Activities'))}</span>
          <span class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${tss.length}</span>
        </article>
      </section>
      ${view !== 'Timestamps' ? `<section aria-labelledby="section-continue-tracking" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between">
          <h2 id="section-continue-tracking" class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Continue Tracking'))}</h2>
          <a href="#entries" class="font-label text-label-md text-light-on-primary-subtle dark:text-dark-on-primary-subtle py-1 px-2 rounded-sm">${esc(t('See all'))}</a>
        </div>
        <div class="flex flex-col gap-gutter-sm">
          ${cps.length ? cps.slice(0, 3).map(cpRow).join('') : emptyBlock('bookmark', esc(t('No checkpoints yet')), esc(t('Create a checkpoint to track where you left off.')))}
        </div>
      </section>` : ''}
      ${view !== 'Checkpoints' ? `<section aria-labelledby="section-last-done" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between">
          <h2 id="section-last-done" class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Last Done'))}</h2>
          <a href="#entries" class="font-label text-label-md text-light-on-primary-subtle dark:text-dark-on-primary-subtle py-1 px-2 rounded-sm">${esc(t('See all'))}</a>
        </div>
        <div class="flex flex-col gap-gutter-sm">
          ${tss.length ? tss.slice(0, 3).map(tsRow).join('') : emptyBlock('schedule', esc(t('No activities yet')), esc(t('Create a timestamp to remember when something last happened.')))}
        </div>
      </section>` : ''}
      <section aria-labelledby="section-recently-updated" class="flex flex-col gap-gutter-sm pb-4">
        <div class="flex items-center justify-between">
          <h2 id="section-recently-updated" class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Recently Updated'))}</h2>
          <a href="#history" class="font-label text-label-md text-light-on-primary-subtle dark:text-dark-on-primary-subtle py-1 px-2 rounded-sm">${esc(t('History'))}</a>
        </div>
        <div class="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">${recentRows}</div>
      </section>
    </main>
    ${nav('home')}`;
    return page(inner);
  };

  /* ---------------- Entries ---------------- */
  const entryCard = (x) => {
    const isCp = x.type === 'checkpoint';
    const media = isCp && x.cover
      ? `<img src="${esc(x.cover)}" alt="${esc(x.title)} ${esc(t('cover'))}" class="w-11 h-14 rounded-sm object-cover border border-light-border dark:border-dark-border shrink-0">`
      : `<div class="w-11 h-11 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0">${ic(iconFor(x), 'text-[20px]')}</div>`;
    const main = isCp ? esc(LM.progressLabel(x)) : esc(LM.fmt.rel(LM.lastAt(x)));
    const sub = isCp ? `${esc(t('Updated'))} ${esc(LM.fmt.rel(x.updatedAt))}` : esc(LM.fmt.date(LM.lastAt(x)));
    return `<article class="entry-card p-3.5 rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-3">
      <button type="button" data-act="open" data-id="${esc(x.id)}" class="flex items-center gap-3 min-w-0 flex-1 text-left">
        ${media}
        <div class="min-w-0 flex flex-col gap-0.5">
          <div class="flex items-center gap-1.5 min-w-0">
            <h2 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(x.title)}</h2>
            ${x.pinned ? ic('push_pin', 'text-[15px] text-light-on-primary-subtle dark:text-dark-on-primary-subtle shrink-0', true) : ''}
            ${x.archived ? `<span class="font-label text-label-sm text-warning shrink-0">${esc(t('Archived'))}</span>` : ''}
          </div>
          <p class="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums truncate">${main}</p>
          <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums truncate">${sub}</span>
        </div>
      </button>
      <button type="button" data-act="sheet" data-id="${esc(x.id)}" aria-label="${esc(t('Entry actions for'))} ${esc(x.title)}" class="w-10 h-10 rounded-md flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0">${ic('more_vert', 'text-[20px]')}</button>
    </article>`;
  };

  function entriesInner() {
    const ui = LM.ui;
    const q = (ui.entriesQuery || '').trim().toLowerCase();
    const list = LM.entries().filter((x) => {
      if (x.archived && !ui.showArchived) return false;
      if ((ui.entriesFilter === 'checkpoint' || ui.entriesFilter === 'timestamp') && x.type !== ui.entriesFilter) return false;
      if (ui.entriesFilter === 'pinned' && !x.pinned) return false;
      if (q) {
        const hay = [x.title, x.unit || '', LM.progressLabel(x), (x.tags || []).join(' '), x.type].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const sorted = LM.sortEntries(list, ui.entriesSort);
    return sorted.map(entryCard).join('') +
      `<div id="empty-state"${sorted.length ? ' hidden' : ''} class="py-16 px-6 flex flex-col items-center text-center gap-3">
        <div class="w-12 h-12 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted">${ic('search_off', 'text-[24px]')}</div>
        <h3 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${esc(t('No matching entries'))}</h3>
        <p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted max-w-[260px]">${esc(t('Try another search term or create a new Checkpoint or Timestamp.'))}</p>
      </div>`;
  }
  V.entriesInner = entriesInner;

  V.entries = () => {
    const ui = LM.ui;
    const iconBtn = 'inline-flex items-center justify-center w-10 h-10 rounded-md border shrink-0';
    const onBtn = 'bg-light-primary-subtle dark:bg-dark-primary-subtle border-transparent text-light-on-primary-subtle dark:text-dark-on-primary-subtle';
    const offBtn = 'bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface';
    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin pt-4 pb-3 flex flex-col gap-3">
      <div class="flex items-center justify-between gap-gutter-sm">
        <h1 class="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">${esc(t('All Entries'))}</h1>
        <div class="flex items-center gap-gutter-sm">
          <button type="button" data-act="archived-toggle" aria-label="${esc(t('Show archived entries'))}" aria-pressed="${ui.showArchived ? 'true' : 'false'}" class="${iconBtn} ${ui.showArchived ? onBtn : offBtn}">${ic('tune', 'text-[20px]')}</button>
          <button type="button" data-act="entries-sort" aria-label="${esc(t('Sort entries'))}" class="${iconBtn} ${ui.entriesSort === 'name' ? onBtn : offBtn}">${ic('swap_vert', 'text-[20px]')}</button>
        </div>
      </div>
      <label class="relative flex items-center w-full">
        <span aria-hidden="true" class="material-symbols-outlined text-[20px] text-light-on-surface-muted dark:text-dark-on-surface-muted absolute left-3.5 pointer-events-none">search</span>
        <input id="entries-search" type="search" value="${esc(ui.entriesQuery)}" placeholder="${esc(t('Search titles, units, or tags'))}" class="w-full min-h-[44px] pl-10 pr-gutter-md py-2 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus:ring-1 focus:ring-light-primary dark:focus:ring-dark-primary">
      </label>
      <div>
        <div role="tablist" aria-label="${esc(t('Entry categories'))}" class="flex items-center gap-gutter-sm overflow-x-auto pb-0.5 no-scrollbar">
          ${chip(esc(t('All')), ui.entriesFilter === 'all', 'data-act="tab" data-tab="all"')}
          ${chip(esc(t('Checkpoints')), ui.entriesFilter === 'checkpoint', 'data-act="tab" data-tab="checkpoint"')}
          ${chip(esc(t('Timestamps')), ui.entriesFilter === 'timestamp', 'data-act="tab" data-tab="timestamp"')}
          ${chip(esc(t('Pinned')), ui.entriesFilter === 'pinned', 'data-act="tab" data-tab="pinned"')}
          ${chip(esc(t(ui.showArchived ? 'Archived: On' : 'Archived')), ui.showArchived, 'data-act="archived-toggle"')}
        </div>
      </div>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-gutter-sm" id="entries-list">${entriesInner()}</main>
    ${nav('entries')}`;
    return page(inner);
  };

  /* ---------------- History ---------------- */
  const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  LM.monthLabel = (key) => {
    const [y, m] = key.split('-').map(Number);
    return `${LM.util.MONTHS_SHORT[m - 1]} ${y}`;
  };

  V.history = () => {
    const ui = LM.ui;
    const all = LM.events(false);
    let evs = all.filter((ev) => ui.historyKind === 'all' || ev.kind === ui.historyKind);
    if (ui.historyMonth !== 'all') evs = evs.filter((ev) => monthKey(new Date(ev.at)) === ui.historyMonth);
    const groups = [];
    evs.forEach((ev) => {
      const d = new Date(ev.at);
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      const g = groups[groups.length - 1];
      if (g && g.key === key) g.items.push(ev); else groups.push({ key, at: d, items: [ev] });
    });

    const groupsHtml = groups.length ? groups.map((g) => `<section class="flex flex-col gap-gutter-sm">
      <h2 class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tracking-wide uppercase tabular-nums">${esc(LM.fmt.group(g.at))}</h2>
      <div class="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">
        ${g.items.map((ev) => `<button type="button" data-act="open" data-id="${esc(ev.entry.id)}" class="w-full text-left hist-row p-gutter-md flex items-start gap-3">
          <div class="w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${ev.kind === 'checkpoint' ? 'bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle' : 'bg-light-surface-elevated dark:bg-dark-surface-elevated text-light-on-surface dark:text-dark-on-surface'}">${ic(ev.kind === 'checkpoint' ? 'bookmark' : 'schedule', 'text-[18px]')}</div>
          <div class="flex-1 min-w-0 flex flex-col gap-0.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-sm ${ev.kind === 'checkpoint' ? 'text-light-on-primary-subtle dark:text-dark-on-primary-subtle' : 'text-light-on-surface-muted dark:text-dark-on-surface-muted'}">${esc(t(ev.kind === 'checkpoint' ? 'Checkpoint Updated' : 'Timestamp Recorded'))}</span>
              <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">${esc(LM.fmt.time(ev.at))}</span>
            </div>
            <p class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface break-words">${esc(ev.title)}</p>
            ${ev.note ? `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted break-words">&ldquo;${esc(ev.note)}&rdquo;</p>` : ''}
          </div>
        </button>`).join('')}
      </div>
    </section>`).join('') : emptyBlock('history', esc(t('No history yet')), esc(t('Updates to your checkpoints and timestamps will show up here.')));

    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin pt-4 pb-3 flex flex-col gap-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <h1 class="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">${esc(t('History'))}</h1>
          <p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t("Everything you've recorded."))}</p>
        </div>
        <button type="button" data-act="month-sheet" aria-label="${esc(t('Filter by date range'))}" class="min-h-[40px] px-3 py-1.5 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center gap-1.5 text-light-on-surface dark:text-dark-on-surface shrink-0">
          ${ic('calendar_today', 'text-[18px]')}
          <span class="font-label text-label-sm">${ui.historyMonth === 'all' ? esc(t('All time')) : esc(LM.monthLabel(ui.historyMonth))}</span>
        </button>
      </div>
      <div role="tablist" aria-label="${esc(t('History event types'))}" class="flex items-center gap-gutter-sm overflow-x-auto pb-0.5 no-scrollbar">
        ${chip(esc(t('All')), ui.historyKind === 'all', 'data-act="htab" data-kind="all"')}
        ${chip(esc(t('Checkpoint Updates')), ui.historyKind === 'checkpoint', 'data-act="htab" data-kind="checkpoint"')}
        ${chip(esc(t('Timestamp Events')), ui.historyKind === 'timestamp', 'data-act="htab" data-kind="timestamp"')}
      </div>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-section">${groupsHtml}</main>
    ${nav('history')}`;
    return page(inner);
  };

  /* ---------------- Checkpoint detail ---------------- */
  V.checkpoint = (route) => {
    const x = LM.entry(route.id);
    if (!x || x.type !== 'checkpoint') return notFound('Checkpoint');
    const hist = LM.sortHistory(x);
    const heroMedia = x.cover
      ? `<img src="${esc(x.cover)}" alt="${esc(x.title)} ${esc(t('cover'))}" class="w-16 h-[88px] rounded-sm object-cover border border-light-border dark:border-dark-border shrink-0">`
      : `<div class="w-16 h-16 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0">${ic(iconFor(x), 'text-[28px]')}</div>`;
    const stepBtn = (delta, name, label) =>
      `<button type="button" data-act="step" data-delta="${delta}" aria-label="${label}" class="w-12 h-12 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0 active:scale-95">${ic(name, 'text-[22px]')}</button>`;
    const unitLabel = t(x.unit);
    const controls = x.compound
      ? `${stepBtn(-1, 'remove', esc(t('Decrease episode')))}
         <div class="flex-1 min-w-0 grid grid-cols-2 gap-2">
           <input id="p-season" type="number" inputmode="numeric" min="0" value="${Number(x.season)}" aria-label="${esc(t('Season'))}" class="min-w-0 min-h-[48px] text-center rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-light-primary">
           <input id="p-episode" type="number" inputmode="numeric" min="0" value="${Number(x.episode)}" aria-label="${esc(t('Episode'))}" class="min-w-0 min-h-[48px] text-center rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-light-primary">
         </div>
         ${stepBtn(1, 'add', esc(t('Increase episode')))}`
      : `${stepBtn(-1, 'remove', `${esc(t('Decrease'))} ${esc(unitLabel)}`)}
         <input id="progress-input" type="number" inputmode="numeric" min="0" value="${Number(x.value)}" aria-label="${esc(t('Current'))} ${esc(unitLabel)}" class="flex-1 min-w-0 min-h-[48px] text-center rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border font-mono text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-light-primary">
         ${stepBtn(1, 'add', `${esc(t('Increase'))} ${esc(unitLabel)}`)}`;

    const rows = hist.length ? hist.map((h, i) => `<div class="p-gutter-md flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${i === 0 ? 'bg-light-primary dark:bg-dark-primary' : 'bg-light-border dark:bg-dark-border'}"></div>
          <div class="flex flex-col gap-0.5 min-w-0">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">${esc(LM.fmt.long(h.at))}</span>
            <p class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums break-words">${esc(x.compound ? `${t('Season')} ${h.season != null ? h.season : x.season}, ${t('Episode')} ${h.episode != null ? h.episode : x.episode}` : `${unitLabel} ${h.value}`)}</p>
            ${h.note ? `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted break-words">&ldquo;${esc(h.note)}&rdquo;</p>` : ''}
          </div>
        </div>
        <button type="button" data-act="hist-sheet" data-id="${esc(x.id)}" data-hid="${esc(h.id)}" aria-label="${esc(t('History item options'))}" class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0">${ic('more_vert', 'text-[18px]')}</button>
      </div>`).join('')
      : `<div class="p-gutter-md"><p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t('No updates recorded yet.'))}</p></div>`;

    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin py-3 flex items-center justify-between gap-3">
      ${backBtn()}
      <h1 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(x.title)}</h1>
      <button type="button" data-act="sheet" data-id="${esc(x.id)}" aria-label="${esc(t('More actions'))}" class="w-10 h-10 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0">${ic('more_horiz', 'text-[20px]')}</button>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-section">
      ${x.archived ? `<div class="px-gutter-md py-2.5 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center gap-2 text-light-on-surface-muted dark:text-dark-on-surface-muted">${ic('archive', 'text-[18px]')}<span class="font-label text-label-md">${esc(t('This entry is archived.'))}</span></div>` : ''}
      <section aria-label="${esc(t('Current progress'))}" class="p-gutter-md rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center gap-4">
        ${heroMedia}
        <div class="flex flex-col gap-1 min-w-0">
          <span class="font-label text-label-sm text-light-on-primary-subtle dark:text-dark-on-primary-subtle">${esc(t('Checkpoint'))}</span>
          <p id="main-progress-display" class="font-display ${x.compound ? 'text-headline-lg' : 'text-display-lg-mobile'} text-light-on-surface dark:text-dark-on-surface tabular-nums break-words">${esc(LM.progressLabel(x))}</p>
          <span id="main-updated-display" class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">${esc(t('Last updated:'))} ${esc(LM.fmt.rel(x.updatedAt))}</span>
        </div>
      </section>
      <section aria-labelledby="section-quick-update" class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col gap-3">
        <h2 id="section-quick-update" class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Quick Update'))}</h2>
        <div class="flex items-center gap-gutter-sm">${controls}</div>
        <input id="update-note-input" type="text" placeholder="${esc(t('Add an update note (optional)'))}" class="w-full min-h-[44px] px-3 py-2 rounded-md bg-light-background dark:bg-dark-background border border-light-border dark:border-dark-border text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-muted dark:placeholder:text-dark-on-surface-muted focus:outline-none focus:border-light-primary dark:focus:border-dark-primary focus-visible:ring-2 focus-visible:ring-light-primary">
        <button type="button" data-act="commit-progress" data-id="${esc(x.id)}" class="w-full min-h-[48px] px-gutter-lg py-3 rounded-card-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label flex items-center justify-center gap-2 transition-colors duration-state-change active:scale-[0.98]">
          <span class="text-label-lg">${esc(t('Update Progress'))}</span>
        </button>
      </section>
      <section aria-labelledby="section-progress-history" class="flex flex-col gap-gutter-sm">
        <h2 id="section-progress-history" class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Progress History'))}</h2>
        <div id="history-timeline" class="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">${rows}</div>
      </section>
      <section aria-labelledby="section-additional-info" class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col gap-3">
        <h2 id="section-additional-info" class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Details'))}</h2>
        ${x.description ? `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(x.description)}</p>` : ''}
        ${(x.tags || []).length ? `<div class="flex flex-wrap gap-1.5">${x.tags.map((tg) => `<span class="font-label text-label-sm px-2.5 py-1 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated text-light-on-surface dark:text-dark-on-surface">${esc(tg)}</span>`).join('')}</div>` : ''}
        <div class="pt-2 border-t border-light-border dark:border-dark-border flex items-center justify-between text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
          <span>${esc(t('Created:'))} ${esc(LM.fmt.date(x.createdAt))}</span>
          <span>${esc(t('Updated'))}: ${esc(LM.fmt.date(x.updatedAt))}</span>
        </div>
        <button type="button" data-act="archive-entry" data-id="${esc(x.id)}" class="mt-1 w-full min-h-[44px] rounded-md border border-light-border dark:border-dark-border text-light-on-surface dark:text-dark-on-surface font-label text-label-md flex items-center justify-center gap-2">
          ${ic(x.archived ? 'unarchive' : 'archive', 'text-[18px]')}
          <span>${esc(t(x.archived ? 'Unarchive Entry' : 'Archive Entry'))}</span>
        </button>
      </section>
    </main>
    ${nav('entries')}`;
    return page(inner);
  };

  /* ---------------- Timestamp detail ---------------- */
  LM.elapsedUpper = (last) => {
    const dd = LM.util.dayDiff(new Date(), last);
    if (dd <= 0) return t('TODAY');
    if (dd === 1) return t('YESTERDAY');
    return `${dd} ${t('DAYS AGO')}`;
  };

  V.timestamp = (route) => {
    const x = LM.entry(route.id);
    if (!x || x.type !== 'timestamp') return notFound('Timestamp');
    const occ = LM.sortOcc(x);
    const last = LM.lastAt(x);
    const done = LM.doneToday(x);
    const nextDue = x.repeatDays && occ.length ? LM.util.addDays(last, x.repeatDays) : null;

    const rows = occ.map((o, i) => `<div class="p-gutter-md flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${i === 0 ? 'bg-light-primary dark:bg-dark-primary' : 'bg-light-border dark:bg-dark-border'}"></div>
          <div class="flex flex-col gap-0.5 min-w-0">
            <p class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${esc(LM.fmt.long(o.at))}</p>
            ${o.note ? `<p class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted break-words">${esc(o.note)}</p>` : ''}
          </div>
        </div>
        <button type="button" data-act="occ-sheet" data-id="${esc(x.id)}" data-oid="${esc(o.id)}" aria-label="${esc(t('Occurrence options'))}" class="w-8 h-8 rounded-sm flex items-center justify-center text-light-on-surface-muted dark:text-dark-on-surface-muted shrink-0">${ic('more_vert', 'text-[18px]')}</button>
      </div>`).join('');

    const inner = `
    <header class="sticky top-0 z-20 bg-light-background dark:bg-dark-background border-b border-light-border dark:border-dark-border px-page-margin py-3 flex items-center justify-between gap-3">
      ${backBtn()}
      <h1 class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(x.title)}</h1>
      <button type="button" data-act="sheet" data-id="${esc(x.id)}" aria-label="${esc(t('More actions'))}" class="w-10 h-10 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-center text-light-on-surface dark:text-dark-on-surface shrink-0">${ic('more_horiz', 'text-[20px]')}</button>
    </header>
    <main class="flex-1 px-page-margin pt-gutter-md flex flex-col gap-section">
      ${x.archived ? `<div class="px-gutter-md py-2.5 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center gap-2 text-light-on-surface-muted dark:text-dark-on-surface-muted">${ic('archive', 'text-[18px]')}<span class="font-label text-label-md">${esc(t('This entry is archived.'))}</span></div>` : ''}
      <section aria-label="${esc(t('Elapsed time'))}" class="p-gutter-lg rounded-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col items-center text-center gap-2">
        <div class="w-12 h-12 rounded-md bg-light-surface-elevated dark:bg-dark-surface-elevated flex items-center justify-center text-light-on-surface dark:text-dark-on-surface mb-1">${ic(iconFor(x), 'text-[24px]')}</div>
        <p id="elapsed-hero" class="font-display text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tracking-tight tabular-nums">${esc(LM.elapsedUpper(last))}</p>
        <p id="last-performed-hero" class="font-body text-body-sm text-light-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">${esc(t('Last performed:'))} ${esc(LM.fmt.long(last))}</p>
        <div class="w-full pt-3 mt-2 border-t border-light-border dark:border-dark-border grid grid-cols-2 gap-2 text-center">
          <div class="flex flex-col gap-0.5">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t('Repeat'))}</span>
            <span class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">${esc(LM.repeatShort(x.repeatDays))}</span>
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="font-label text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted">${esc(t('Next due'))}</span>
            <span id="next-due-hero" class="font-label text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">${nextDue ? esc(LM.fmt.dayMonth(nextDue)) : '—'}</span>
          </div>
        </div>
      </section>
      <button type="button" data-act="mark-done" data-id="${esc(x.id)}" class="w-full min-h-[52px] px-gutter-lg py-3.5 rounded-card-sm font-label flex items-center justify-center gap-2 transition-colors duration-state-change active:scale-[0.98] ${done
        ? 'bg-light-primary-subtle dark:bg-dark-primary-subtle text-light-on-primary-subtle dark:text-dark-on-primary-subtle border border-light-border dark:border-dark-border'
        : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'}">
        ${ic('check_circle', 'text-[20px]')}
        <span class="text-label-lg">${esc(done ? t('Done Today') : t('Mark as Done Today'))}</span>
      </button>
      <section aria-labelledby="section-occurrences" class="flex flex-col gap-gutter-sm">
        <div class="flex items-center justify-between">
          <h2 id="section-occurrences" class="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">${esc(t('Previous Occurrences'))}</h2>
          <button type="button" data-act="add-occ-sheet" data-id="${esc(x.id)}" class="font-label text-label-md text-light-on-primary-subtle dark:text-dark-on-primary-subtle py-1 px-2">${esc(t('+ Add'))}</button>
        </div>
        <div id="occurrence-list" class="rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border divide-y divide-light-border dark:divide-dark-border">${rows}</div>
      </section>
      <section aria-labelledby="section-general-notes" class="p-gutter-md rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col gap-2">
        <h2 id="section-general-notes" class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">${esc(t('General Notes'))}</h2>
        <p class="font-body text-body-sm ${x.note ? 'text-light-on-surface-muted dark:text-dark-on-surface-muted' : 'text-light-on-surface-muted/70 dark:text-dark-on-surface-muted/70'}">${x.note ? esc(x.note) : esc(t('No notes yet.'))}</p>
        ${(x.tags || []).length ? `<div class="flex flex-wrap gap-1.5 pt-1">${x.tags.map((tg) => `<span class="font-label text-label-sm px-2.5 py-1 rounded-full bg-light-surface-elevated dark:bg-dark-surface-elevated text-light-on-surface dark:text-dark-on-surface">${esc(tg)}</span>`).join('')}</div>` : ''}
      </section>
    </main>
    ${nav('entries')}`;
    return page(inner);
  };
})();
