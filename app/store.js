/* Lastmark storage: IndexedDB primary store. UI talks to LM only; LM talks to LMStore. */
(() => {
  'use strict';
  const DB_NAME = 'lastmark';
  const DB_VERSION = 1;
  const S = (window.LMStore = {});
  let db = null;
  let opening = null;

  const reqP = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });

  S.available = () => typeof indexedDB !== 'undefined';

  S.open = () => {
    if (db) return Promise.resolve(db);
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      if (!S.available()) { reject(new Error('IndexedDB unavailable')); return; }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('entries')) d.createObjectStore('entries', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('checkpoint_logs')) d.createObjectStore('checkpoint_logs', { keyPath: 'id' }).createIndex('entryId', 'entryId');
        if (!d.objectStoreNames.contains('event_logs')) d.createObjectStore('event_logs', { keyPath: 'id' }).createIndex('entryId', 'entryId');
        if (!d.objectStoreNames.contains('settings')) d.createObjectStore('settings', { keyPath: 'key' });
        if (!d.objectStoreNames.contains('reminders')) d.createObjectStore('reminders', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'key' });
        if (!d.objectStoreNames.contains('backups')) d.createObjectStore('backups', { keyPath: 'id' });
      };
      req.onsuccess = () => {
        db = req.result;
        db.onversionchange = () => { db.close(); db = null; };
        opening = null;
        resolve(db);
      };
      req.onerror = () => { opening = null; reject(req.error || new Error('Could not open storage')); };
    });
    return opening;
  };

  S.readAll = async () => {
    const d = await S.open();
    const tx = d.transaction(['entries', 'checkpoint_logs', 'event_logs', 'settings', 'reminders', 'meta'], 'readonly');
    const getAll = (name) => reqP(tx.objectStore(name).getAll());
    const [entries, checkpointLogs, eventLogs, settingsRows, reminders, metaRows] = await Promise.all([
      getAll('entries'), getAll('checkpoint_logs'), getAll('event_logs'), getAll('settings'), getAll('reminders'), getAll('meta')
    ]);
    const app = settingsRows.find((r) => r.key === 'app');
    return {
      entries, checkpointLogs, eventLogs,
      settings: app ? app.value : null,
      reminders,
      meta: Object.fromEntries(metaRows.map((r) => [r.key, r.value]))
    };
  };

  S.writeAll = (snap) => S.open().then((d) => new Promise((resolve, reject) => {
    const tx = d.transaction(['entries', 'checkpoint_logs', 'event_logs', 'settings', 'reminders'], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Could not save'));
    tx.onabort = () => reject(tx.error || new Error('Could not save'));
    try {
      const replace = (name, rows) => {
        const os = tx.objectStore(name);
        os.clear();
        (rows || []).forEach((r) => os.put(r));
      };
      replace('entries', snap.entries);
      replace('checkpoint_logs', snap.checkpointLogs);
      replace('event_logs', snap.eventLogs);
      replace('reminders', snap.reminders);
      const st = tx.objectStore('settings');
      st.clear();
      st.put({ key: 'app', value: snap.settings });
    } catch (err) {
      try { tx.abort(); } catch (e) {}
      reject(err);
    }
  }));

  S.setMeta = async (key, value) => {
    const d = await S.open();
    await new Promise((resolve, reject) => {
      const tx = d.transaction('meta', 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Could not write meta'));
      tx.onabort = () => reject(tx.error || new Error('Could not write meta'));
      tx.objectStore('meta').put({ key, value });
    });
  };

  S.putBackup = async (record) => {
    const d = await S.open();
    await new Promise((resolve, reject) => {
      const tx = d.transaction('backups', 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Could not write backup'));
      tx.onabort = () => reject(tx.error || new Error('Could not write backup'));
      tx.objectStore('backups').put(record);
    });
  };

  S.getBackup = async (id) => {
    const d = await S.open();
    const tx = d.transaction('backups', 'readonly');
    return reqP(tx.objectStore('backups').get(id));
  };
})();
