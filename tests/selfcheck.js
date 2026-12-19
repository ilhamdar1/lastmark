/* Node self-check for core.js: migration, soft-delete, backup validation, restore. Run: node tests/selfcheck.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'app', 'core.js'), 'utf8');
const ID = (tag) => `${tag}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;

function memStorage(seed) {
  const m = Object.assign(Object.create(null), seed || {});
  return {
    getItem: (k) => (k in m ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
    removeItem: (k) => { delete m[k]; },
    _m: m,
  };
}

function fakeStore(initial) {
  const db = {
    entries: [], checkpoint_logs: [], event_logs: [], settings: null, reminders: [], meta: {}, backups: {},
    ...(initial || {}),
  };
  return {
    _db: db,
    available: () => true,
    readAll: async () => ({
      entries: db.entries.map((x) => JSON.parse(JSON.stringify(x))),
      checkpointLogs: db.checkpoint_logs.slice(), eventLogs: db.event_logs.slice(),
      settings: db.settings && JSON.parse(JSON.stringify(db.settings)),
      reminders: db.reminders.slice(), meta: { ...db.meta },
    }),
    writeAll: async (snap) => {
      db.entries = JSON.parse(JSON.stringify(snap.entries));
      db.checkpoint_logs = JSON.parse(JSON.stringify(snap.checkpointLogs));
      db.event_logs = JSON.parse(JSON.stringify(snap.eventLogs));
      db.settings = JSON.parse(JSON.stringify(snap.settings));
      db.reminders = JSON.parse(JSON.stringify(snap.reminders));
    },
    setMeta: async (k, v) => { db.meta[k] = v; },
    putBackup: async (rec) => { db.backups[rec.id] = JSON.parse(JSON.stringify(rec)); },
    getBackup: async (id) => db.backups[id],
  };
}

function boot(storage, store, lang) {
  const toasts = [];
  const doc = {
    documentElement: { lang: 'id', classList: { toggle() {} } },
    querySelector: () => null,
    getElementById: (id) => (id === 'toast-message' ? { textContent: '' } : id === 'toast' ? { hidden: true, offsetWidth: 0 } : null),
  };
  const win = {
    matchMedia: () => ({ matches: false }),
    LMStore: store || undefined,
  };
  const sandbox = {
    window: win, document: doc, localStorage: storage,
    setTimeout, clearTimeout, console, JSON, Date, Math, Promise, Object, Array, Set, Number, String, isFinite, isNaN, encodeURIComponent,
  };
  vm.runInNewContext(SRC, sandbox, { filename: 'core.js' });
  win.LM.toast = (m) => toasts.push(m);
  return { LM: win.LM, toasts };
}

const legacy = {
  settings: { theme: 'dark', lang: 'id', dateFormat: 'D MMM YYYY', timeFormat: '24h', firstDay: 'Monday', dashboardView: 'Mixed', name: 'Ilham', email: '', onboarded: true },
  entries: [
    { id: 'cp1', type: 'checkpoint', title: 'One Piece', tags: [], pinned: false, archived: false, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z', compound: true, unit: 'Episode', season: 1, episode: 12, value: 12, history: [{ id: 'h1', at: '2026-01-01T00:00:00.000Z', season: 1, episode: 11, note: '' }, { id: 'h2', at: '2026-01-02T00:00:00.000Z', season: 1, episode: 12, note: '' }] },
    { id: 'ts1', type: 'timestamp', title: 'Water plants', tags: [], pinned: false, archived: false, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', occurrences: [{ id: 'o1', at: '2026-01-03T00:00:00.000Z', note: '' }, { id: 'o2', at: '2026-01-01T00:00:00.000Z', note: '' }], repeatDays: 7 },
    { id: 'cp2', type: 'checkpoint', title: 'Dune', tags: [], pinned: false, archived: false, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', compound: false, unit: 'Page', value: 50, history: [{ id: 'h3', at: '2026-01-01T00:00:00.000Z', value: 50, note: '' }] },
  ],
  reminders: [{ id: 'r1', title: 'Water plants', at: new Date(Date.now() + 86400000).toISOString() }],
};

(async () => {
  /* 1. one-time migration localStorage -> IndexedDB, verified, old key kept */
  {
    const storage = memStorage({ 'lastmark.v1': JSON.stringify(legacy) });
    const store = fakeStore();
    const first = boot(storage, store);
    await first.LM.ready;
    const db = store._db;
    assert.strictEqual(db.entries.length, 3, 'migrated entries');
    assert.strictEqual(db.checkpoint_logs.length, 3, 'checkpoint_logs derived from history');
    assert.strictEqual(db.event_logs.length, 2, 'event_logs derived from occurrences');
    assert.strictEqual(db.reminders.length, 1, 'reminders migrated');
    assert.strictEqual(db.settings.lang, 'id');
    assert.ok(db.meta.migratedFromLocalStorage, 'migration flag stored');
    assert.ok(storage.getItem('lastmark.v1'), 'old localStorage data kept');
    assert.deepStrictEqual(first.toasts, []);

    /* 2. reopen: load from IndexedDB, no duplication */
    const second = boot(storage, store);
    await second.LM.ready;
    assert.strictEqual(store._db.entries.length, 3, 'no duplicate entries on reopen');
    assert.strictEqual(store._db.checkpoint_logs.length, 3, 'no duplicate logs on reopen');
    assert.strictEqual(second.LM.entries().length, 3);
    assert.strictEqual(second.LM.settings().name, 'Ilham');

    /* 3. soft-delete keeps history append-only */
    const LM = second.LM;
    const cp1 = LM.entry('cp1');
    assert.strictEqual(LM.deleteHistory(cp1, 'h2'), true);
    assert.strictEqual(cp1.history.length, 1);
    assert.strictEqual(cp1.deletedHistory.length, 1);
    assert.strictEqual(cp1.deletedHistory[0].id, 'h2');
    assert.ok(cp1.deletedHistory[0].deletedAt);
    assert.strictEqual(cp1.value, 11, 'progress recomputed from remaining history');
    assert.strictEqual(cp1.episode, 11, 'compound episode follows remaining history');

    const ts1 = LM.entry('ts1');
    assert.strictEqual(LM.removeOccurrence(ts1, 'o2'), true);
    assert.strictEqual(ts1.occurrences.length, 1);
    assert.strictEqual(ts1.deletedOccurrences.length, 1);
    assert.strictEqual(LM.removeOccurrence(ts1, 'o1'), false, 'last occurrence cannot be removed');
    assert.strictEqual(LM.events().length, 3, 'active events only: cp1 history + ts1 occurrence + cp2 history');
    assert.strictEqual(LM.events().some((ev) => ev.title.includes('Water plants') && new Date(ev.at).toISOString() === '2026-01-01T00:00:00.000Z'), false, 'deleted occurrence hidden from events');

    LM.deleteEntry('cp2');
    assert.strictEqual(LM.entries().length, 2);
    assert.strictEqual(LM.entry('cp2'), undefined);
    assert.strictEqual(LM.events().length, 2, 'soft-deleted entry hidden from events');
    await LM.save();
    const db2 = store._db;
    assert.strictEqual(db2.entries.length, 3, 'deleted entry still persisted for history');
    assert.ok(db2.entries.find((e) => e.id === 'cp2').deletedAt);
    assert.strictEqual(db2.checkpoint_logs.filter((h) => h.entryId === 'cp1').length, 2, 'history + deleted history logged');
    assert.strictEqual(db2.event_logs.filter((o) => o.entryId === 'ts1').length, 2, 'occurrences + deleted occurrences logged');
    assert.ok(db2.event_logs.some((o) => o.id === 'o2' && o.deletedAt), 'deleted occurrence kept in log');

    /* 4. backup shape + validation */
    const backup = LM.backup();
    assert.strictEqual(backup.app, 'Lastmark');
    assert.strictEqual(backup.backupVersion, 1);
    assert.ok(!isNaN(Date.parse(backup.createdAt)));
    assert.deepStrictEqual(Object.keys(backup.data).sort(), ['entries', 'reminders', 'settings']);
    assert.strictEqual(backup.data.entries.length, 3, 'backup includes soft-deleted entry');
    assert.ok(LM.validateBackup(JSON.parse(JSON.stringify(backup))).ok, 'own backup validates');

    const bad = [
      [null, 'Bukan cadangan Lastmark'],
      [{ app: 'Other', backupVersion: 1, data: { entries: [] } }, 'Bukan cadangan Lastmark'],
      [{ app: 'Lastmark', backupVersion: 99, data: { entries: [] } }, 'Versi cadangan tidak didukung'],
      [{ app: 'Lastmark', backupVersion: 1, data: null }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: {} } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [legacy.entries[0], legacy.entries[0]] } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [{ ...legacy.entries[2], value: '50' }] } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [{ ...legacy.entries[2], value: NaN }] } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [{ ...legacy.entries[2], history: [{ id: 'h', at: '2026-01-01', value: 1 }] }] } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [{ ...legacy.entries[2], deletedAt: 'yesterday' }] } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [{ ...legacy.entries[1], occurrences: [] }] } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [{ ...legacy.entries[1], occurrences: [{ id: 'x', at: 'not-a-date' }] }] } }, 'Cadangan rusak'],
      [{ app: 'Lastmark', backupVersion: 1, data: { entries: [], reminders: 'x' } }, 'Cadangan rusak'],
    ];
    for (const [obj, msg] of bad) {
      const v = LM.validateBackup(obj);
      assert.strictEqual(v.ok, false, 'should reject ' + JSON.stringify(obj && obj.app));
      assert.strictEqual(v.error, msg);
    }

    /* 5. restore: auto-backup first, then replace state */
    const earlier = JSON.parse(JSON.stringify(backup));
    earlier.data.entries = earlier.data.entries.filter((e) => e.id !== 'cp2').map((e) => { const c = JSON.parse(JSON.stringify(e)); delete c.deletedAt; return c; });
    earlier.data.reminders = [];
    const prevCount = store._db.entries.length;
    const res = await LM.restoreBackup(earlier);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(LM.entries().length, 2, 'active entries after restore');
    assert.strictEqual(LM.reminders().length, 0, 'reminders replaced');
    const autos = Object.values(store._db.backups);
    assert.strictEqual(autos.length, 1, 'auto backup saved before restore');
    assert.strictEqual(autos[0].backup.data.entries.length, prevCount, 'auto backup holds pre-restore data');
    assert.strictEqual(store._db.entries.length, 2, 'restored data persisted to IDB');
    assert.ok(JSON.parse(storage.getItem('lastmark.prefs')).theme, 'prefs mirrored');
    assert.strictEqual((await LM.restoreBackup({ app: 'x' })).ok, false, 'corrupt restore rejected');

    /* 6. backup round-trip after restore keeps deleted history */
    assert.ok(LM.validateBackup(LM.backup()).ok);
  }

  /* 7. fallback to localStorage when IndexedDB is unavailable */
  {
    const storage = memStorage();
    const { LM } = boot(storage, null);
    await LM.ready;
    const draftId = ID('cp');
    LM.save();
    const before = storage.getItem('lastmark.v1');
    assert.ok(before && JSON.parse(before).entries.length === 0, 'fresh fallback boot saves empty state');
    const b = LM.backup();
    assert.strictEqual(LM.validateBackup(b).ok, true);
    const res = await LM.restoreBackup(b);
    assert.strictEqual(res.ok, true, 'restore works in fallback mode');
    assert.ok(storage.getItem('lastmark.autobackup'), 'fallback auto backup kept in localStorage');
    assert.strictEqual(JSON.parse(storage.getItem('lastmark.v1')).entries.length, 0, 'fallback state saved');
    void draftId;
  }

  /* 8. corrupt lastmark.v1 is copied aside and app starts clean */
  {
    const storage = memStorage({ 'lastmark.v1': '{oops' });
    const { LM } = boot(storage, null);
    await LM.ready;
    assert.strictEqual(storage.getItem('lastmark.v1.corrupt'), '{oops');
    assert.deepStrictEqual(LM.backup().data.entries, []);
  }

  console.log('selfcheck: all assertions passed');
})().catch((err) => { console.error(err); process.exit(1); });
