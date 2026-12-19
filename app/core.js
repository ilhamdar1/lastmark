/* Lastmark core: state, persistence, dates, formatting, mutations. */
(() => {
  'use strict';
  const LM = (window.LM = window.LM || {});
  const KEY = 'lastmark.v1';
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const ID_MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const ID_MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const ID_WEEKDAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const HMS = 3600 * 1000;
  const DAY = 24 * HMS;

  /* UI strings keyed by their English text; Indonesian only. */
  const ID = {
    'Storage full — could not save': 'Penyimpanan penuh — gagal menyimpan',
    'Just now': 'Baru saja', 'min ago': 'mnt lalu', 'hour ago': 'jam lalu', 'hours ago': 'jam lalu',
    'Yesterday': 'Kemarin', 'Today': 'Hari ini', 'days ago': 'hari lalu', 'now': 'baru saja',
    'm ago': 'm lalu', 'h ago': 'j lalu', 'TODAY': 'HARI INI', 'YESTERDAY': 'KEMARIN', 'DAYS AGO': 'HARI LALU',
    'Good morning': 'Selamat pagi', 'Good afternoon': 'Selamat siang', 'Good evening': 'Selamat malam',
    'Completed': 'Selesai', 'Weekly': 'Mingguan', 'Monthly': 'Bulanan', 'Every': 'Setiap', 'days': 'hari', 'None': 'Tidak ada',
    'Every 14 days': 'Setiap 14 hari',
    'Chapter': 'Bab', 'Page': 'Halaman', 'Minute': 'Menit', 'Hour': 'Jam', 'Module': 'Modul', 'Custom': 'Kustom',
    'Season': 'Season', 'Episode': 'Episode', 'Level': 'Level',
    'Home': 'Beranda', 'Entries': 'Entri', 'History': 'Riwayat', 'Settings': 'Pengaturan',
    'Create new entry': 'Buat entri baru', 'Back': 'Kembali', 'Not found': 'Tidak ditemukan', 'not found': 'tidak ditemukan',
    'It may have been deleted. Go back to your entries.': 'Mungkin sudah dihapus. Kembali ke entri kamu.',
    'Back to entries': 'Kembali ke entri', 'Checkpoint': 'Checkpoint', 'Timestamp': 'Timestamp',
    'Updated': 'Diperbarui', 'Last done:': 'Terakhir:', 'Done Today': 'Selesai Hari Ini', 'Done Today ✓': 'Selesai Hari Ini ✓',
    'Nothing recorded yet.': 'Belum ada yang tercatat.', 'Active Entries': 'Entri Aktif', 'Checkpoints': 'Checkpoint',
    'Activities': 'Aktivitas', 'Continue Tracking': 'Lanjut Lacak', 'See all': 'Lihat semua',
    'No checkpoints yet': 'Belum ada checkpoint', 'Create a checkpoint to track where you left off.': 'Buat checkpoint untuk mencatat posisi terakhirmu.',
    'Last Done': 'Terakhir Dilakukan', 'No activities yet': 'Belum ada aktivitas',
    'Create a timestamp to remember when something last happened.': 'Buat timestamp untuk mengingat kapan terakhir suatu hal terjadi.',
    'Recently Updated': 'Baru Diperbarui', 'Archived': 'Diarsipkan',
    'No matching entries': 'Tidak ada entri yang cocok', 'Try another search term or create a new Checkpoint or Timestamp.': 'Coba kata kunci lain atau buat Checkpoint / Timestamp baru.',
    'All Entries': 'Semua Entri', 'Search titles, units, or tags': 'Cari judul, unit, atau tag',
    'All': 'Semua', 'Timestamps': 'Timestamp', 'Pinned': 'Disematkan', 'Archived: On': 'Diarsipkan: Ya',
    'Entry categories': 'Kategori entri', 'Entry actions for': 'Aksi entri untuk', 'Show archived entries': 'Tampilkan entri diarsipkan',
    'Sort entries': 'Urutkan entri', 'More actions': 'Aksi lainnya', 'Back': 'Kembali',
    'Checkpoint Updated': 'Checkpoint Diperbarui', 'Timestamp Recorded': 'Timestamp Tercatat', 'No history yet': 'Belum ada riwayat',
    'Updates to your checkpoints and timestamps will show up here.': 'Pembaruan checkpoint dan timestamp kamu akan muncul di sini.',
    "Everything you've recorded.": 'Semua yang sudah kamu catat.', 'All time': 'Sepanjang waktu',
    'Checkpoint Updates': 'Pembaruan Checkpoint', 'Timestamp Events': 'Kejadian Timestamp', 'Filter by date range': 'Filter rentang tanggal',
    'History event types': 'Jenis kejadian riwayat', 'No updates recorded yet.': 'Belum ada pembaruan tercatat.',
    'This entry is archived.': 'Entri ini diarsipkan.', 'Last updated:': 'Terakhir diperbarui:', 'Quick Update': 'Update Cepat',
    'Add an update note (optional)': 'Tambah catatan update (opsional)', 'Update Progress': 'Simpan Progres', 'Progress History': 'Riwayat Progres',
    'Details': 'Detail', 'Created:': 'Dibuat:', 'Unarchive Entry': 'Batal Arsipkan', 'Archive Entry': 'Arsipkan Entri',
    'Decrease episode': 'Kurangi episode', 'Increase episode': 'Tambah episode', 'History item options': 'Opsi riwayat',
    'Current progress': 'Progres saat ini', 'Last performed:': 'Terakhir dilakukan:', 'Repeat': 'Ulangi', 'Next due': 'Jatuh tempo',
    'Mark as Done Today': 'Tandai Selesai Hari Ini', 'Previous Occurrences': 'Kejadian Sebelumnya', '+ Add': '+ Tambah',
    'General Notes': 'Catatan Umum', 'No notes yet.': 'Belum ada catatan.', 'Occurrence options': 'Opsi kejadian',
    'Elapsed time': 'Waktu berlalu',
    'New Entry': 'Entri Baru', 'New Checkpoint': 'Checkpoint Baru', 'Track where you left off.': 'Catat posisi terakhirmu.',
    'New Timestamp': 'Timestamp Baru', 'Remember when something last happened.': 'Ingat kapan terakhir suatu hal terjadi.',
    'Close': 'Tutup', 'Edit Checkpoint': 'Edit Checkpoint', 'Title': 'Judul',
    'e.g., One Piece, The Hobbit, Elden Ring': 'mis. One Piece, The Hobbit, Elden Ring',
    'Compound (S / Ep)': 'Gabungan (S / Ep)', 'Value': 'Nilai', 'Target (optional)': 'Target (opsional)',
    'Progress unit': 'Satuan progres', 'Unit name (e.g., Chapter, Mile, Point)': 'Nama satuan (mis. Bab, Mil, Poin)',
    'Optional details': 'Detail opsional', 'Initial note': 'Catatan awal',
    'Where did you pause? e.g., Continued the Egghead arc.': 'Di mana kamu berhenti? mis. Lanjut arc Egghead.',
    'Description': 'Deskripsi', 'Short summary or source': 'Ringkasan singkat atau sumber', 'Tags': 'Tag',
    'manga, weekly, reading': 'manga, mingguan, bacaan', 'Cover preview': 'Pratinjau cover', 'Remove cover': 'Hapus cover',
    'Change cover image': 'Ganti gambar cover', 'Add cover image': 'Tambah gambar cover',
    'Save Changes': 'Simpan Perubahan', 'Save Checkpoint': 'Simpan Checkpoint', 'Edit Timestamp': 'Edit Timestamp',
    'Activity name': 'Nama aktivitas', 'e.g., Changed bedsheets, Serviced motorcycle': 'mis. Ganti sprei, Servis motor',
    'When did this last happen?': 'Kapan terakhir terjadi?', 'Pick date': 'Pilih tanggal', 'Date': 'Tanggal',
    'Time (optional)': 'Waktu (opsional)', 'Repeat interval': 'Interval ulang',
    'General notes (optional)': 'Catatan umum (opsional)', 'Note (optional)': 'Catatan (opsional)',
    'Wash on gentle cycle, spare in the drawer…': 'Cuci siklus lembut, cadangannya di laci…',
    'Add context for this occurrence': 'Tambah konteks untuk kejadian ini', 'Tags (optional)': 'Tag (opsional)',
    'home, chores, bedroom': 'rumah, tugas, kamar', 'Save Timestamp': 'Simpan Timestamp',
    'Guest': 'Tamu', 'No email added': 'Belum ada email', 'Edit profile': 'Edit profil',
    'Appearance': 'Tampilan', 'Light': 'Terang', 'Dark': 'Gelap', 'System': 'Sistem', 'Language': 'Bahasa',
    'Preferences': 'Preferensi', 'Date Format': 'Format Tanggal', 'Time Format': 'Format Waktu',
    'First Day of Week': 'Hari Pertama Minggu', 'Default Dashboard View': 'Tampilan Beranda',
    'Install App': 'Instal Aplikasi', 'Restore': 'Pulihkan', '12-hour': '12 jam', '24-hour': '24 jam',
    '12-hour (2:30 PM)': '12 jam (2:30 PM)', '24-hour (14:30)': '24 jam (14:30)',
    'Monday': 'Senin', 'Sunday': 'Minggu', 'Mixed': 'Campuran',
    'Update options': 'Opsi pembaruan', 'Delete this update': 'Hapus pembaruan ini', 'Delete occurrence': 'Hapus kejadian',
    'Add previous occurrence': 'Tambah kejadian sebelumnya', 'Time': 'Waktu', 'Add Occurrence': 'Tambah Kejadian',
    'Filter by month': 'Filter berdasarkan bulan', 'Edit Profile': 'Edit Profil', 'Name': 'Nama', 'Your name': 'Nama kamu',
    'Email': 'Email', 'Save Profile': 'Simpan Profil', 'Are you sure?': 'Yakin?', 'Confirm': 'Konfirmasi', 'Cancel': 'Batal',
    'Delete entry?': 'Hapus entri?', 'Delete': 'Hapus', 'Open details': 'Buka detail', 'Pin to top': 'Sematkan ke atas',
    'Unpin': 'Lepas sematan', 'Edit': 'Edit', 'Unarchive': 'Batal arsip', 'Archive': 'Arsipkan',
    '"{title}" and all of its history will be permanently removed.': '"{title}" dan seluruh riwayatnya akan dihapus permanen.',
    'Primary mobile navigation': 'Navigasi utama', 'User profile': 'Profil pengguna', 'cover': 'sampul',
    'Checkpoint not found': 'Checkpoint tidak ditemukan', 'Timestamp not found': 'Timestamp tidak ditemukan',
    'Increment': 'Tambah', 'Increase': 'Tambah', 'Decrease': 'Kurangi', 'Current': 'Nilai',
    'Search entries': 'Cari entri', 'Profile and settings': 'Profil dan pengaturan', 'Summary statistics': 'Ringkasan statistik',
    'Pick a date': 'Pilih tanggal',
    'Could not read image': 'Gagal membaca gambar',
    'Could not save changes': 'Gagal menyimpan perubahan',
    'Already marked done today': 'Sudah ditandai selesai hari ini', 'Done today': 'Selesai hari ini',
    'Recently updated': 'Terakhir diperbarui', 'Name (A–Z)': 'Nama (A–Z)', 'Pinned first': 'Disematkan dulu', 'Sorted': 'Diurutkan',
    'you@example.com': 'nama@contoh.com',
    'Update removed': 'Pembaruan dihapus', 'At least one occurrence is required': 'Minimal satu kejadian diperlukan',
    'Occurrence removed': 'Kejadian dihapus', 'Occurrence added': 'Kejadian ditambahkan', 'Entry archived': 'Entri diarsipkan',
    'Entry restored': 'Entri dipulihkan', 'Pinned to top': 'Disematkan ke atas', 'Unpinned': 'Sematan dilepas',
    'Entry deleted': 'Entri dihapus', 'Preference updated': 'Preferensi diperbarui', 'Name is required': 'Nama wajib diisi',
    'Profile updated': 'Profil diperbarui', 'Lastmark installed': 'Lastmark terpasang',
    'Use browser menu → Install app': 'Gunakan menu browser → Instal aplikasi', 'Language updated': 'Bahasa diperbarui',
    'Welcome to Lastmark': 'Selamat Datang di Lastmark',
    'Track where you left off and when things last happened — books, series, habits, chores, all in one place.': 'Catat posisi terakhir dan kapan terakhir suatu hal terjadi — buku, series, kebiasaan, tugas rumah, semua di satu tempat.',
    'Save your place in anything you are working through. Tap +1 to move forward and keep a history of every step.': 'Simpan posisi kamu di apa pun yang sedang dikerjakan. Tap +1 untuk maju dan simpan riwayat tiap langkah.',
    'Remember the last time you did something. Tap Done Today to log it, and set a repeat interval to see when it is next due.': 'Ingat kapan terakhir kamu melakukan sesuatu. Tap Selesai Hari Ini untuk mencatatnya, dan atur interval pengulangan untuk melihat kapan jatuh tempo berikutnya.',
    'Private & offline': 'Privat & offline',
    'Everything stays on this device. No account needed, no internet required.': 'Semua tersimpan di perangkat ini. Tanpa akun dan tanpa internet.',
    'Skip': 'Lewati', 'Get Started': 'Mulai', 'Next': 'Lanjut',
    'Remind Me': 'Ingatkan Aku', 'No reminders yet.': 'Belum ada pengingat.', 'Delete reminder': 'Hapus pengingat',
    'New Reminder': 'Pengingat Baru', 'Reminder title': 'Judul Pengingat', 'e.g., Call mom, Pay rent': 'mis. Telepon ibu, Bayar kos',
    'Save Reminder': 'Simpan Pengingat', 'Reminder title is required': 'Judul pengingat wajib diisi',
    'Pick a future date and time': 'Pilih tanggal dan waktu yang akan datang', 'Reminder set': 'Pengingat diatur',
    'Reminder removed': 'Pengingat dihapus', 'Reminder': 'Pengingat', 'Reminders': 'Pengingat',
    'Backup & Restore': 'Cadangkan & Pulihkan', 'Export backup': 'Ekspor cadangan', 'Restore from backup': 'Pulihkan dari cadangan',
    'Backup downloaded': 'Cadangan diunduh', 'Backup failed': 'Gagal membuat cadangan',
    'Not a Lastmark backup': 'Bukan cadangan Lastmark', 'Unsupported backup version': 'Versi cadangan tidak didukung',
    'Backup is damaged': 'Cadangan rusak', 'Restore this backup?': 'Pulihkan cadangan ini?',
    'Restoring replaces all current data. Your current data is saved automatically first.': 'Pemulihan mengganti semua data saat ini. Data saat ini disimpan otomatis dulu.',
    'Backup restored': 'Cadangan dipulihkan', 'Could not read file': 'Gagal membaca file',
  };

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
    theme: 'light', lang: 'id', dateFormat: 'MMM D, YYYY', timeFormat: '12h',
    firstDay: 'Monday', dashboardView: 'Mixed', name: '', email: '', onboarded: false,
  };

  LM.ui = {
    entriesFilter: 'all', entriesQuery: '', entriesSort: 'recent', showArchived: false,
    historyKind: 'all', historyMonth: 'all', sheet: null, pendingCover: undefined, returnTo: '#home',
    installed: false, canInstall: false,
  };
  LM.settings = () => state.settings;

  function fresh() {
    return { settings: clone(DEFAULT_SETTINGS), entries: [], deletedEntries: [], reminders: [] };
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
      data.reminders = Array.isArray(data.reminders) ? data.reminders.filter((r) => r && r.id && r.at) : [];
      data.deletedEntries = Array.isArray(data.deletedEntries) ? data.deletedEntries : [];
      return data;
    } catch (err) {
      try { const raw = localStorage.getItem(KEY); if (raw) localStorage.setItem(KEY + '.corrupt', raw); } catch (e) {}
      return fresh();
    }
  }

  const state = load();
  const isID = () => state.settings.lang === 'id';
  const T = (s) => (isID() ? ID[s] || s : s);
  LM.t = T;

  function applyLang() {
    const id = isID();
    MONTHS.splice(0, MONTHS.length, ...(id ? ID_MONTHS : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']));
    MONTHS_SHORT.splice(0, MONTHS_SHORT.length, ...(id ? ID_MONTHS_SHORT : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']));
    WEEKDAYS.splice(0, WEEKDAYS.length, ...(id ? ID_WEEKDAYS : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']));
    document.documentElement.lang = id ? 'id' : 'en';
  }
  function setLang(l) { state.settings.lang = l === 'en' ? 'en' : 'id'; save(); applyLang(); }
  LM.setLang = setLang;
  applyLang();

  const PREFS = 'lastmark.prefs';
  const store = window.LMStore;
  let saveChain = Promise.resolve();
  let storeReady = false;

  function snapshot() {
    const entries = state.entries.concat(state.deletedEntries);
    const checkpointLogs = [], eventLogs = [];
    entries.forEach((e) => {
      if (e.type === 'checkpoint') (e.history || []).concat(e.deletedHistory || []).forEach((h) => checkpointLogs.push(Object.assign({ entryId: e.id }, h)));
      else if (e.type === 'timestamp') (e.occurrences || []).concat(e.deletedOccurrences || []).forEach((o) => eventLogs.push(Object.assign({ entryId: e.id }, o)));
    });
    return { entries, checkpointLogs, eventLogs, reminders: state.reminders, settings: state.settings };
  }

  let saveFailed = false;
  function save() {
    try { localStorage.setItem(PREFS, JSON.stringify({ theme: state.settings.theme, lang: state.settings.lang })); } catch (err) { /* ignore */ }
    if (!storeReady) {
      // IndexedDB unavailable or migration failed: keep old localStorage path so nothing is lost
      try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; } catch (err) { saveFailed = true; LM.toast(T('Storage full — could not save')); }
      return saveChain;
    }
    const snap = JSON.parse(JSON.stringify(snapshot()));
    saveChain = saveChain.then(() => store.writeAll(snap)).then(() => { saveFailed = false; }, () => { saveFailed = true; LM.toast(T('Could not save changes')); });
    return saveChain;
  }
  LM.save = save;
  LM.entries = () => state.entries;
  LM.entry = (id) => state.entries.find((e) => e.id === id);

  /* ---------- formatting ---------- */
  function fmtDate(d, style) {
    d = new Date(d);
    const s = style || state.settings.dateFormat;
    if (isID()) {
      if (s === 'YYYY-MM-DD') return dateInputVal(d);
      return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
    }
    if (s === 'D MMM YYYY') return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
    if (s === 'YYYY-MM-DD') return dateInputVal(d);
    return `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  }
  const fmtLong = (d) => {
    d = new Date(d);
    return isID() ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  };
  const fmtMonthYear = (d) => { d = new Date(d); return `${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`; };
  function fmtDayMonth(d) {
    d = new Date(d);
    const base = isID() ? `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}` : `${MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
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
    if (ms < 60000) return T('Just now');
    const mins = Math.floor(ms / 60000);
    if (mins < 60) return `${mins} ${T('min ago')}`;
    const hrs = Math.floor(ms / HMS);
    if (sameDay(d, now)) return `${hrs} ${T(hrs === 1 ? 'hour ago' : 'hours ago')}`;
    const dd = dayDiff(now, d);
    if (dd === 1) return T('Yesterday');
    if (dd < 0) return T('Today');
    return `${dd} ${T('days ago')}`;
  }
  function fmtAgo(d, now) {
    now = now || new Date(); d = new Date(d);
    const dd = dayDiff(now, d);
    if (dd <= 0) return T('Today');
    if (dd === 1) return T('Yesterday');
    return `${dd} ${T('days ago')}`;
  }
  function fmtFeed(d, now) {
    now = now || new Date(); d = new Date(d);
    if (sameDay(d, now)) {
      const ms = now - d;
      if (ms < 60000) return T('now');
      if (ms < HMS) return `${Math.floor(ms / 60000)}${T('m ago')}`;
      return `${Math.floor(ms / HMS)}${T('h ago')}`;
    }
    const dd = dayDiff(now, d);
    if (dd === 1) return T('Yesterday');
    if (d.getFullYear() === now.getFullYear()) return `${isID() ? d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] : MONTHS_SHORT[d.getMonth()] + ' ' + d.getDate()}`;
    return `${isID() ? d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] : MONTHS_SHORT[d.getMonth()] + ' ' + d.getDate()}, ${d.getFullYear()}`;
  }
  function fmtGroupHeader(d, now) {
    now = now || new Date(); d = new Date(d);
    const base = isID() ? `${d.getDate()} ${MONTHS[d.getMonth()].toUpperCase()}` : `${MONTHS[d.getMonth()].toUpperCase()} ${d.getDate()}`;
    const dd = dayDiff(now, d);
    if (dd === 0) return `${T('TODAY')} — ${base}`;
    if (dd === 1) return `${T('YESTERDAY')} — ${base}`;
    if (d.getFullYear() === now.getFullYear()) return base;
    return `${base}, ${d.getFullYear()}`;
  }
  function greeting(now) {
    const h = (now || new Date()).getHours();
    if (h < 12) return T('Good morning');
    if (h < 18) return T('Good afternoon');
    return T('Good evening');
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
    if (e.compound) return `${T('Season')} ${e.season}, ${T('Episode')} ${e.episode}`;
    return `${T(e.unit)} ${e.value}`;
  }
  function progressShort(e) {
    if (e.compound) return `S${e.season}, Ep ${e.episode}`;
    return `${T(e.unit)} ${e.value}`;
  }
  const sortHistory = (e) => e.history.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
  const sortOcc = (e) => e.occurrences.slice().sort((a, b) => new Date(b.at) - new Date(a.at));
  const lastAt = (e) => { const o = sortOcc(e)[0]; return o ? o.at : e.createdAt; };
  const repeatShort = (days) => (days === 7 ? `7 ${T('days')}` : days === 30 ? `30 ${T('days')}` : days ? `${days} ${T('days')}` : T('None'));
  LM.progressLabel = progressLabel;
  LM.progressShort = progressShort;
  LM.sortHistory = sortHistory;
  LM.sortOcc = sortOcc;
  LM.lastAt = lastAt;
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
    const i = e.occurrences.findIndex((o) => o.id === occId);
    if (i < 0) return false;
    const [o] = e.occurrences.splice(i, 1);
    o.deletedAt = new Date().toISOString();
    (e.deletedOccurrences = e.deletedOccurrences || []).push(o);
    save();
    return true;
  }
  LM.removeOccurrence = removeOccurrence;

  function deleteHistory(e, hid) {
    const i = e.history.findIndex((h) => h.id === hid);
    if (i < 0) return false;
    const [h] = e.history.splice(i, 1);
    h.deletedAt = new Date().toISOString();
    (e.deletedHistory = e.deletedHistory || []).push(h);
    const latest = sortHistory(e)[0];
    if (latest) {
      if (e.compound) { e.season = latest.season != null ? latest.season : e.season; e.episode = latest.episode != null ? latest.episode : e.episode; e.value = e.episode; }
      else e.value = latest.value;
      e.updatedAt = latest.at;
    }
    save();
    return true;
  }
  LM.deleteHistory = deleteHistory;

  function deleteEntry(id) {
    const i = state.entries.findIndex((e) => e.id === id);
    if (i < 0) return;
    const [entry] = state.entries.splice(i, 1);
    entry.deletedAt = new Date().toISOString();
    state.deletedEntries.push(entry);
    save();
  }
  LM.deleteEntry = deleteEntry;

  function autoIcon(title) {
    const t = title.toLowerCase();
    const rules = [
      [/coffee|tea|drink|brew|kopi|teh|minum/, 'coffee'], [/bed|sheet|linen|laundry|pillow|sprei|cuci|jemur/, 'bed'], [/plant|water|garden|flower|tanaman|siram|bunga/, 'potted_plant'],
      [/motor|bike|vehicle|car|oil|tire|mobil|servis|oli|ban/, 'two_wheeler'], [/air|condition|ac\b/, 'ac_unit'], [/clean|vacuum|sweep|mop|dish|dust|bersih|sapu|pel|debu/, 'cleaning_services'],
      [/hair|cut|trim|groom|shave|rambut|cukur/, 'content_cut'], [/medicin|pill|vitamin|health|obat|sehat/, 'medication'], [/bill|pay|finance|tax|rent|tagihan|bayar|pajak|kos/, 'receipt_long'],
      [/workout|gym|run|exercise|stretch|olahraga|gym|lari|senam/, 'fitness_center'], [/shower|bath|wash|mandi|keramas/, 'shower'], [/book|read|study|baca|buku|belajar/, 'menu_book'], [/pet|cat|dog|feed|kucing|anjing|kandang/, 'pets'],
    ];
    for (const [re, name] of rules) if (re.test(t)) return name;
    return 'schedule';
  }
  LM.autoIcon = autoIcon;

  /* ---------- reminders ---------- */
  const reminderAt = (r) => new Date(r.at).getTime();
  const webTimers = {};
  function webNotify(r) {
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then((reg) => reg.showNotification(r.title, { body: 'Lastmark', tag: r.id })).catch(() => {});
      else new Notification(r.title, { body: 'Lastmark', tag: r.id });
    } catch (e) {}
  }
  function syncWebReminders(payload) {
    const now = Date.now();
    const ids = payload.map((r) => r.id);
    Object.keys(webTimers).forEach((id) => { if (!ids.includes(id)) { clearTimeout(webTimers[id]); delete webTimers[id]; } });
    payload.forEach((r) => {
      if (webTimers[r.id]) return;
      const delay = r.at - now;
      // shortcut: browser timers cap at ~24.8 days and only fire while the page is open; the APK schedules natively
      if (delay > 2147483647) return;
      webTimers[r.id] = setTimeout(() => { delete webTimers[r.id]; if (window.Notification && Notification.permission === 'granted') webNotify(r); }, Math.max(0, delay));
    });
  }
  function syncReminders() {
    const now = Date.now();
    const before = state.reminders.length;
    state.reminders = state.reminders.filter((r) => reminderAt(r) > now - DAY);
    if (state.reminders.length !== before) save();
    const payload = state.reminders.filter((r) => reminderAt(r) > now).map((r) => ({ id: r.id, title: r.title, at: reminderAt(r) }));
    if (window.AndroidBridge && window.AndroidBridge.scheduleReminders) {
      try { window.AndroidBridge.scheduleReminders(JSON.stringify(payload)); } catch (e) {}
    } else syncWebReminders(payload);
  }
  function addReminder(title, at) {
    state.reminders.push({ id: uid('rm'), title, at: iso(at) });
    save();
    syncReminders();
  }
  function removeReminder(id) {
    state.reminders = state.reminders.filter((r) => r.id !== id);
    save();
    syncReminders();
  }
  LM.reminders = () => state.reminders.slice().sort((a, b) => reminderAt(a) - reminderAt(b));
  LM.syncReminders = syncReminders;
  LM.addReminder = addReminder;
  LM.removeReminder = removeReminder;

  /* ---------- derived views ---------- */
  function events(onlyActive) {
    const out = [];
    state.entries.forEach((e) => {
      if (onlyActive && e.archived) return;
      if (e.type === 'checkpoint') {
        e.history.forEach((h) => {
          const label = e.compound ? `${T('Season')} ${h.season != null ? h.season : e.season}, ${T('Episode')} ${h.episode != null ? h.episode : e.episode}` : `${T(e.unit)} ${h.value}`;
          out.push({ kind: 'checkpoint', at: h.at, entry: e, title: `${e.title} → ${label}`, note: h.note || '' });
        });
      } else {
        e.occurrences.forEach((o) => {
          out.push({ kind: 'timestamp', at: o.at, entry: e, title: `${e.title} → ${T('Completed')}`, note: o.note || '' });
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

  /* ---------- IndexedDB load, one-time migration, backup/restore ---------- */
  function cleanSettings(raw) {
    const out = clone(DEFAULT_SETTINGS);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    Object.keys(out).forEach((k) => { if (typeof raw[k] === typeof out[k]) out[k] = raw[k]; });
    if (!['light', 'dark', 'system'].includes(out.theme)) out.theme = DEFAULT_SETTINGS.theme;
    if (!['id', 'en'].includes(out.lang)) out.lang = DEFAULT_SETTINGS.lang;
    return out;
  }

  function fromDb(db) {
    const entries = [], deletedEntries = [];
    (Array.isArray(db.entries) ? db.entries : []).forEach((e) => {
      if (!e || !e.id) return;
      if (e.deletedAt) deletedEntries.push(e); else entries.push(e);
    });
    return {
      settings: cleanSettings(db.settings),
      entries, deletedEntries,
      reminders: Array.isArray(db.reminders) ? db.reminders.filter((r) => r && r.id && r.at) : [],
    };
  }

  function applyData(d) {
    state.settings = d.settings; state.entries = d.entries;
    state.deletedEntries = d.deletedEntries; state.reminders = d.reminders;
  }

  function initStore() {
    if (!store || !store.available()) return Promise.resolve();
    return store.readAll().then((db) => {
      const migrated = !!(db.meta && db.meta.migratedFromLocalStorage);
      if (migrated || db.entries.length || db.settings || db.reminders.length) {
        applyData(fromDb(db));
        storeReady = true;
        return migrated ? null : store.setMeta('migratedFromLocalStorage', new Date().toISOString()).catch(() => {});
      }
      // one-time migration of localStorage data; old key is kept, never deleted
      const snap = JSON.parse(JSON.stringify(snapshot()));
      return store.writeAll(snap)
        .then(() => store.readAll())
        .then((check) => {
          if (check.entries.length !== snap.entries.length) throw new Error('Migration verification failed');
          return store.setMeta('migratedFromLocalStorage', new Date().toISOString());
        })
        .then(() => { storeReady = true; });
    }).catch(() => { /* keep localStorage fallback; next launch retries migration */ });
  }

  const validAt = (at) => typeof at === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(at) && !isNaN(Date.parse(at));
  const validNum = (v) => typeof v === 'number' && isFinite(v);
  const validId = (id) => typeof id === 'string' && id.length > 0 && id.length <= 100;
  const validHist = (e, h) => !!h && validId(h.id) && validAt(h.at) && (e.compound ? validNum(h.episode) && validNum(h.season == null ? e.season : h.season) : validNum(h.value)) && (h.deletedAt == null || validAt(h.deletedAt));
  const validOcc = (o) => !!o && validId(o.id) && validAt(o.at) && (o.deletedAt == null || validAt(o.deletedAt));
  function validEntry(e) {
    if (!e || typeof e !== 'object' || !validId(e.id) || typeof e.title !== 'string' || !e.title) return false;
    if (e.deletedAt != null && !validAt(e.deletedAt)) return false;
    if (e.type === 'checkpoint') {
      if (e.compound ? !(validNum(e.season) && validNum(e.episode)) : !validNum(e.value)) return false;
      if (!Array.isArray(e.history) || !e.history.every((h) => validHist(e, h))) return false;
      if (e.deletedHistory != null && (!Array.isArray(e.deletedHistory) || !e.deletedHistory.every((h) => validHist(e, h)))) return false;
      return true;
    }
    if (e.type === 'timestamp') {
      if (!Array.isArray(e.occurrences) || !e.occurrences.length || !e.occurrences.every(validOcc)) return false;
      if (e.deletedOccurrences != null && (!Array.isArray(e.deletedOccurrences) || !e.deletedOccurrences.every(validOcc))) return false;
      return true;
    }
    return false;
  }

  LM.backup = () => JSON.parse(JSON.stringify({
    app: 'Lastmark', backupVersion: 1, createdAt: new Date().toISOString(),
    data: { entries: state.entries.concat(state.deletedEntries), reminders: state.reminders, settings: state.settings },
  }));

  LM.validateBackup = function (obj) {
    if (!obj || typeof obj !== 'object' || obj.app !== 'Lastmark') return { ok: false, error: T('Not a Lastmark backup') };
    if (obj.backupVersion !== 1) return { ok: false, error: T('Unsupported backup version') };
    const d = obj.data;
    const damaged = { ok: false, error: T('Backup is damaged') };
    if (!d || typeof d !== 'object' || !Array.isArray(d.entries) || !d.entries.every(validEntry)) return damaged;
    if (new Set(d.entries.map((e) => e.id)).size !== d.entries.length) return damaged;
    if (d.reminders != null && !Array.isArray(d.reminders)) return damaged;
    const entries = [], deletedEntries = [];
    d.entries.forEach((e) => (e.deletedAt ? deletedEntries : entries).push(e));
    return {
      ok: true,
      data: {
        settings: cleanSettings(d.settings),
        entries, deletedEntries,
        reminders: (Array.isArray(d.reminders) ? d.reminders : []).filter((r) => r && validId(r.id) && typeof r.title === 'string' && validAt(r.at)),
      },
    };
  };

  LM.restoreBackup = function (obj) {
    const v = LM.validateBackup(obj);
    if (!v.ok) return Promise.resolve(v);
    const auto = { id: 'auto-' + Date.now(), at: new Date().toISOString(), backup: LM.backup() };
    let keep;
    if (storeReady && store) keep = store.putBackup(auto).catch(() => {});
    else { try { localStorage.setItem('lastmark.autobackup', JSON.stringify(auto)); } catch (e) {} keep = Promise.resolve(); }
    const prev = { settings: state.settings, entries: state.entries, deletedEntries: state.deletedEntries, reminders: state.reminders };
    return keep.then(() => {
      applyData(v.data);
      applyTheme(); applyLang();
      return save();
    }).then(() => {
      if (saveFailed) { applyData(prev); applyTheme(); applyLang(); return { ok: false, error: T('Backup failed') }; }
      syncReminders();
      return { ok: true };
    });
  };

  LM.ready = initStore().then(() => { applyTheme(); applyLang(); });
})();
