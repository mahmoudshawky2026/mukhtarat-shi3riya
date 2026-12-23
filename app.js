/* «مختاراتي الشعرية» — التصميم النهائي المعتمد (نسخة GitHub) */
'use strict';

const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

const THEMES = {
  makhtuta: { name: 'المخطوطة', desc: 'ورق عاجي وحبر بني وذهب برونزي — كأنك تفتح ديواناً مخطوطاً', colors: ['#F5EDD8', '#3B2A1A', '#A67C2E'] },
  layl:     { name: 'الليل',     desc: 'سماء كحلية وقمر — استماع ليلي هادئ', colors: ['#0B1035', '#151B4D', '#AEB6D6'] },
  asri:     { name: 'عصري',     desc: 'أبيض دافئ وفحمي مع تراكوتا — حديث وبسيط', colors: ['#FAF6EF', '#1E1B16', '#C96F3B'] },
  dakin:    { name: 'داكن فاخر', desc: 'أخضر داكن وذهبي — ثيم ديوان العرب الفاخر', colors: ['#08231d', '#0e382e', '#c9a44c'] },
  'layl-dhahabi': { name: 'ليل ذهبي', desc: 'أسود وذهبي — ليل ديوان العرب', colors: ['#08080a', '#15151a', '#d4af37'] },
};
const FONTS = [
  { id: 'amiri', name: 'أميري' },
  { id: 'naskh', name: 'نسخي' },
  { id: 'ruqaa', name: 'رقعة' },
  { id: 'scheherazade', name: 'شهيرزاد' },
  { id: 'cairo', name: 'القاهرة' },
  { id: 'diwani', name: 'الديواني' },
];
const FONT_SIZES = [
  { id: 'small', name: 'صغير' },
  { id: 'medium', name: 'متوسط' },
  { id: 'large', name: 'كبير' },
  { id: 'xlarge', name: 'كبير جداً' },
];
const SPEEDS = ['0.75', '1', '1.25', '1.5'];
const SLEEP_OPTS = [
  { id: '0', name: 'متوقف', min: 0 },
  { id: '15', name: '15 دقيقة', min: 15 },
  { id: '30', name: '30 دقيقة', min: 30 },
  { id: '60', name: '60 دقيقة', min: 60 },
];
const THEME_KEY = 'mukhtarat-theme';
const PREFS_KEY = 'mukhtarat-prefs';
const FAVS_KEY = 'mukhtarat-favs';
const PLAYLISTS_KEY = 'mukhtarat-playlists';
const RESUME_KEY = 'mukhtarat-resume';
const TIMINGS_KEY = 'mukhtarat-timings';
const SITE_BASE = 'https://mahmoudshawky2026.github.io/mukhtarat-shi3riya/';

const state = {
  catalog: null, poems: null, mutanabbi: null, mutanabbiLoaded: false,
  miscSharh: null, miscSharhLoaded: false, // v1.8: شروح المعلقات والمتنوعات (data/muallaqat-misc.json)
  ignoredUpdate: null, // v1.8: كود آخر نسخة تجاهلها المستخدم في تنبيه التحديث (null = لا شيء)
  theme: 'makhtuta', font: 'amiri', fontSize: 'medium', speed: '1', sleepMin: 0,
  account: { name: 'Abo Zezo', photo: '' },
  favorites: new Set(), playlists: [], resume: null,
  currentCode: null, currentRec: null, currentVerses: [],
  boundaries: [], activeIdx: -1, explMode: 'text', // 'text' | 'expl'
  explVerseIdx: -1, explWasPlaying: false, queueOpen: false, repeatVerse: false,
  shuffle: false, // v1.4: وضع الخلط — يبقى عبر تغيير القصيدة (خلاف تكرار البيت الذي يُصفَّر مع كل قصيدة)
  audioReady: false, pendingSeek: null, sleepTimer: null,
  audioFor: null, audioRetried: false, // كود القصيدة التي حُمّلت بيانات صوتها فعلاً + هل جرّبنا البث بعد فشل المحلي
  verseImg: null, // معاينة صورة البيت الحالية {dataUrl, fileName}
  // مجلد صوتيات محلي يختاره المستخدم (ملفات File في الويب، أو مجلد SAF في الـ APK)
  localFolder: { enabled: false, name: '', files: {}, codes: [], treeUri: '', audioUri: '', invalid: false },
  localAudio: false, // التشغيل الحالي من ملف محلي
  // v1.4: تشغيل محلي عبر blob URL + تشخيص المجلد (انظر resolveAudioSrc)
  blobUrls: {}, // code -> blob: URL (ذاكرة مؤقتة، حدها 4 تسجيلات)
  lastAudioSource: '', // مصدر آخر تشغيل: محلي/بث (يُعرض في تشخيص الإعدادات)
  lastAudioError: null, // {code, text, source} لآخر خطأ تشغيل
  folderDiag: { readable: null, count: 0, lastError: '' }, // حالة المجلد المحفوظ
  // توقيتات الأبيات: code -> { times: number[], marked: number[] }
  timings: {}, bundledTimings: {},
  // v1.6: توقيتات حقيقية من ملف أبو زيزو (data/timings.json):
  // code -> { heard: [verse_id...], starts: [sec...], ends: [sec...], weak: [idx...] }
  realTimings: {},
  calibrating: false, calib: null, // calib: { code, marks: Map(idx -> seconds) }
};

const audio = $('#audio');

/* ================= التطبيق الأصلي (Capacitor) ================= */
function isNativeApp() {
  try {
    const N = window.MukhtaratNative;
    return !!(N && N.Capacitor && typeof N.Capacitor.isNativePlatform === 'function' && N.Capacitor.isNativePlatform());
  } catch (e) { return false; }
}
function native() { return window.MukhtaratNative || null; }

/* ================= أدوات ================= */
function norm(s) {
  return (s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();
}
function fmtTime(sec) {
  if (!isFinite(sec) || sec == null) return '0:00';
  sec = Math.max(0, Math.floor(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
/* نص الشرح كـ HTML آمن: «=» فاصل بين شطري بيت مقتبس داخل الشرح — يصبح
   سطراً جديداً فيعرض الشطران على سطرين منفصلين (v1.1).
   v1.9: أسطر النص (ومنها سطر ذيل «المصدر:» في الشروح الكاملة) تتحول
   إلى <br> — فالسطر الجديد في HTML ينهار بدونه، والذيل كان يلتصق بآخر
   فقرة الشرح. «\n\n» تصبح سطراً فارغاً كما أرادها النص. */
function explHtml(s) {
  return esc(s).replace(/=/g, '<br>').replace(/\n/g, '<br>');
}
async function loadJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error('تعذر تحميل ' + path);
  return r.json();
}
function lsGet(key, fallback) {
  try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
}
function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}
function toast(msg) {
  const t = $('#player-toast');
  if (t) { t.textContent = msg; t.classList.remove('hidden'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.add('hidden'), 2600); }
}
/* تنبيه عام يظهر فوق كل الشاشات (رسالة تأكيد الخروج مثلاً) — v1.2 */
function showAppToast(msg) {
  const t = $('#app-toast');
  if (!t) return;
  t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add('hidden'), 2000);
}
/* زر رجوع الهاتف (v1.2): MainActivity يفوّض كل ضغطة إلى هذه الدالة.
   ترجع 'handled' عند التراجع خطوة، و'exit' عند الضغطة الثانية المتتالية
   على الشاشة الرئيسية (أو عند أي خطأ، فيخرج التطبيق بدل أن يعلق). */
let lastBackAt = 0;
// v1.6: مقبض قراءة للاختبارات (jsdom/Playwright) — مرجع للحالة فقط،
// لا يغيّر السلوك ولا يُستعمل داخل التطبيق نفسه.
window.__mukhtaratState = state;
window.__mukhtaratBack = function () {
  try {
    const splash = document.getElementById('splash');
    if (splash && !splash.classList.contains('gone')) { splash.classList.add('gone'); return 'handled'; }
    // v1.8: نافذة تنبيه التحديث فوق كل شيء؛ الإلزامي لا يُغلق بزر الرجوع
    const upd = document.getElementById('update-modal');
    if (upd && !upd.classList.contains('hidden')) {
      if (!updateSheetLocked) closeUpdateAlert();
      return 'handled';
    }
    const vim = document.getElementById('verse-img-modal');
    if (vim && !vim.classList.contains('hidden')) { vim.classList.add('hidden'); return 'handled'; }
    const modal = document.getElementById('expl-modal');
    if (modal && !modal.classList.contains('hidden')) { modal.classList.add('hidden'); return 'handled'; }
    if (state.explMode === 'expl') { closeExpl(); return 'handled'; }
    if (state.queueOpen) { state.queueOpen = false; const p = document.getElementById('queue-panel'); if (p) p.classList.add('hidden'); return 'handled'; }
    const plc = document.getElementById('pl-chooser');
    if (plc && !plc.classList.contains('hidden')) { plc.classList.add('hidden'); return 'handled'; }
    if (state.calibrating) { stopCalibration(false); return 'handled'; }
    const view = (document.querySelector('.view.active') || {}).id || '';
    if (view === 'view-player') { showView('home'); return 'handled'; }
    if (view === 'view-diwan-poem') { showView('diwan'); return 'handled'; }
    if (view === 'view-diwan' || view === 'view-settings') { showView('home'); return 'handled'; }
    const now = Date.now();
    if (now - lastBackAt < 2000) return 'exit';
    lastBackAt = now;
    showAppToast('اضغط زر الرجوع مرة أخرى للخروج');
    return 'handled';
  } catch (e) { return 'exit'; }
};

/* ================= التفضيلات ================= */
function loadPrefs() {
  const p = lsGet(PREFS_KEY, {}) || {};
  state.theme = THEMES[p.theme] ? p.theme : 'makhtuta';
  state.font = FONTS.some(f => f.id === p.font) ? p.font : 'amiri';
  state.fontSize = FONT_SIZES.some(f => f.id === p.fontSize) ? p.fontSize : 'medium';
  state.speed = SPEEDS.includes(String(p.speed)) ? String(p.speed) : '1';
  state.sleepMin = Number(p.sleepMin) || 0;
  if (p.account) state.account = { name: p.account.name || 'Abo Zezo', photo: p.account.photo || '' };
  if (p.localFolder) state.localFolder = { enabled: !!p.localFolder.enabled, name: p.localFolder.name || '', files: {}, codes: [], treeUri: p.localFolder.treeUri || '', audioUri: '', invalid: !!p.localFolder.invalid };
  state.ignoredUpdate = (typeof p.ignoredUpdate === 'number') ? p.ignoredUpdate : null; // v1.8
  state.favorites = new Set(lsGet(FAVS_KEY, []) || []);
  state.playlists = lsGet(PLAYLISTS_KEY, []) || [];
  state.resume = lsGet(RESUME_KEY, null);
}
function savePrefs() {
  lsSet(PREFS_KEY, {
    theme: state.theme, font: state.font, fontSize: state.fontSize,
    speed: state.speed, sleepMin: state.sleepMin, account: state.account,
    ignoredUpdate: (typeof state.ignoredUpdate === 'number' ? state.ignoredUpdate : null), // v1.8
    localFolder: { enabled: state.localFolder.enabled, name: state.localFolder.name, treeUri: state.localFolder.treeUri, invalid: !!state.localFolder.invalid },
  });
  lsSet(FAVS_KEY, Array.from(state.favorites));
  lsSet(PLAYLISTS_KEY, state.playlists);
  lsSet(RESUME_KEY, state.resume);
}

/* ================= الثيم والخط ================= */
function applyTheme(name) {
  if (!THEMES[name]) name = 'makhtuta';
  state.theme = name;
  document.documentElement.setAttribute('data-theme', name);
  savePrefs();
  $$('.theme-card').forEach(c => c.classList.toggle('on', c.dataset.theme === name));
  // إعادة رسم المشغّل حسب الثيم النشط (دون قطع الصوت)
  if (state.currentCode) renderPlayer();
}
function applyFont(id) {
  if (!FONTS.some(f => f.id === id)) id = 'amiri';
  state.font = id;
  document.documentElement.setAttribute('data-font', id);
  savePrefs();
  $$('#font-list .glass-btn').forEach(b => b.classList.toggle('on', b.dataset.font === id));
}
function applyFontSize(id) {
  if (!FONT_SIZES.some(f => f.id === id)) id = 'medium';
  state.fontSize = id;
  document.documentElement.setAttribute('data-fontsize', id);
  savePrefs();
  $$('#font-size-list .glass-btn').forEach(b => b.classList.toggle('on', b.dataset.size === id));
}
function applySpeed(v) {
  state.speed = SPEEDS.includes(String(v)) ? String(v) : '1';
  try { audio.playbackRate = Number(state.speed); } catch (e) {}
  savePrefs();
  $$('#speed-list .glass-btn').forEach(b => b.classList.toggle('on', b.dataset.speed === state.speed));
}
function applySleep(min) {
  state.sleepMin = Number(min) || 0;
  clearTimeout(state.sleepTimer); state.sleepTimer = null;
  if (state.sleepMin > 0) {
    state.sleepTimer = setTimeout(() => {
      pauseAudio();
      state.sleepMin = 0; savePrefs(); renderSleepChips();
      toast('توقف التشغيل — انتهى مؤقت النوم');
    }, state.sleepMin * 60000);
  }
  savePrefs();
  renderSleepChips();
}
function renderSleepChips() {
  const box = $('#sleep-list');
  if (box) box.innerHTML = SLEEP_OPTS.map(o =>
    `<button class="glass-btn ${state.sleepMin === o.min ? 'on' : ''}" data-sleep="${o.min}">${o.name}</button>`).join('');
}

/* ================= التنقل بين العروض ================= */
function showView(name) {
  $$('.view').forEach(v => v.classList.remove('active'));
  const el = $('#view-' + name);
  if (el) el.classList.add('active');
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === name));
  // المشغّل شاشة ثابتة: اقفل تمرير الصفحة واجعل الإطار ينتهي فوق شريط التنقل
  document.body.classList.toggle('player-open', name === 'player');
  if (name !== 'player') pauseAudio();
  // v1.8: بطاقة فحص التحديث قد تكون قديمة إن اكتمل الفحص التلقائي أثناء
  // وجود المستخدم في شاشة أخرى — حدّثها عند كل دخول إلى الإعدادات.
  if (name === 'settings') { const ub = $('#update-block'); if (ub) ub.innerHTML = updateBlockHtml(); }
  if (name === 'home') renderHomeSections(); // تحديث بطاقة الاستئناف والمفضلة والقوائم
  window.scrollTo(0, 0);
}
function pauseAudio() {
  try { if (!audio.paused) audio.pause(); } catch (e) {}
  setPlayIcon('play');
  saveResume();
}

/* ================= الرئيسية ================= */
function groupLabel(g) {
  return g === 'المعلقات' ? 'المعلقات' : g === 'المتنبي' ? 'المتنبي' : 'متنوعات';
}
function recByCode(code) { return state.catalog.recordings.find(r => r.code === code); }
function isFav(code) { return state.favorites.has(code); }
function toggleFav(code) {
  if (state.favorites.has(code)) state.favorites.delete(code);
  else state.favorites.add(code);
  savePrefs();
  renderHomeSections();
  const heart = $('#tool-fav'); if (heart) { heart.classList.toggle('fav-on', isFav(code)); heart.textContent = isFav(code) ? '♥' : '♡'; }
  renderHomeRows();
}
function dailyRecording() {
  if (!state.catalog) return null;
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const day = Math.floor((now - start) / 86400000);
  return state.catalog.recordings[day % state.catalog.recordings.length];
}
function renderHomeSections() {
  if (!state.catalog) return;
  // تسجيلة اليوم
  const d = dailyRecording();
  $('#daily-card').innerHTML = d ? `<div class="hero-card">
    <div class="hc-label">🎧 تسجيلة اليوم</div>
    <div class="hc-title">${esc(d.title)}</div>
    <div class="hc-sub">${esc(d.poet)} • إلقاء ${esc(d.reciter)} • ${esc(d.duration)}</div>
    <button class="flat-btn" data-play="${d.code}">▶ استمع الآن</button>
  </div>` : '';
  // استئناف الاستماع
  const r = state.resume;
  const rec = r ? recByCode(r.code) : null;
  $('#resume-card').innerHTML = (rec && r.time > 5) ? `<div class="hero-card">
    <div class="hc-label">↩ استئناف الاستماع</div>
    <div class="hc-title">${esc(rec.title)}</div>
    <div class="hc-sub">توقفت عند ${fmtTime(r.time)} من ${esc(rec.duration)}</div>
    <button class="flat-btn" data-resume="${rec.code}">▶ أكمل من حيث توقفت</button>
  </div>` : '';
  // المفضلة
  const favs = Array.from(state.favorites).map(recByCode).filter(Boolean);
  $('#favs-section').innerHTML = favs.length ? `<div class="group-title"><h3>♥ المفضلة</h3><span class="count">${favs.length}</span></div>` +
    favs.map(rowHtml).join('') : '';
  // قوائم التشغيل
  $('#playlists-section').innerHTML = `<div class="group-title"><h3>قوائمي</h3><span class="count">${state.playlists.length}</span></div>` +
    state.playlists.map((pl, i) => `<div class="playlist-row" data-pl="${i}">
      <div class="pl-name">${esc(pl.name)}</div>
      <span class="pl-count">${pl.codes.length} تسجيلاً</span>
      <button class="mini-btn" data-pl-play="${i}">▶ تشغيل</button>
      <button class="mini-btn" data-pl-del="${i}">🗑</button>
    </div>`).join('') +
    `<div class="new-playlist">
      <input id="new-pl-name" type="text" placeholder="اسم قائمة جديدة…" aria-label="اسم قائمة جديدة">
      <button class="flat-btn" id="new-pl-add">＋ إنشاء</button>
    </div>`;
}
function rowHtml(r) {
  return `<div class="rec-row" data-code="${r.code}">
    <button class="play-btn" data-play="${r.code}" aria-label="تشغيل">▶</button>
    <div class="rec-info">
      <div class="rec-title">${esc(r.title)}</div>
      ${r.subtitle ? `<div class="rec-sub">${esc(r.subtitle)}</div>` : ''}
      <div class="rec-meta">${esc(r.poet)} • إلقاء ${esc(r.reciter)} • ${esc(r.duration)} • ${esc(r.meter)}</div>
    </div>
    <button class="fav-ico ${isFav(r.code) ? 'on' : ''}" data-fav="${r.code}" aria-label="مفضلة">${isFav(r.code) ? '♥' : '♡'}</button>
  </div>`;
}
function renderHomeRows() {
  const q = norm($('#home-search').value);
  const box = $('#home-groups');
  const groups = ['المعلقات', 'المتنبي', 'متنوعات'];
  let html = '';
  for (const g of groups) {
    const rows = state.catalog.recordings.filter(r =>
      r.group === g && (!q || norm(r.title + ' ' + (r.subtitle || '') + ' ' + r.poet + ' ' + r.reciter).includes(q)));
    if (!rows.length) continue;
    html += `<div class="group-title"><h3>${groupLabel(g)}</h3><span class="count">${rows.length} قصيدة</span></div>`;
    for (const r of rows) html += rowHtml(r);
  }
  box.innerHTML = html || '<p class="empty">لا نتائج مطابقة للبحث.</p>';
}
function renderHome() { renderHomeSections(); renderHomeRows(); }

/* ================= المشغّل ================= */
function poemVerses(rec) {
  const p = state.poems.poems[String(rec.poem_id)];
  return p ? p.verses : [];
}
/* v1.6: الأبيات المسموعة فعلاً في التسجيل بترتيب سماعها (من ملف
   التوقيتات الحقيقية) — لا القصيدة الكاملة بترتيب الديوان. تعيد null
   إن لم توجد توقيتات حقيقية لهذا التسجيل فيُعرض النص الكامل. */
function heardVerses(rec) {
  const rt = state.realTimings && state.realTimings[rec.code];
  if (!rt || !Array.isArray(rt.heard) || !rt.heard.length) return null;
  const p = state.poems.poems[String(rec.poem_id)];
  if (!p) return null;
  const byId = new Map(p.verses.map(v => [v.verse_id, v]));
  const out = [];
  for (const id of rt.heard) {
    const v = byId.get(id);
    if (!v) return null;
    out.push(v);
  }
  return out;
}
/* عدد الأبيات المعروضة في المشغّل: المسموعة إن وُجدت توقيتات حقيقية،
   وإلا أبيات القصيدة الكاملة (من البيانات). */
function playerVerseCount(code) {
  const rt = state.realTimings && state.realTimings[code];
  if (rt && Array.isArray(rt.heard)) return rt.heard.length;
  const rec = recByCode(code);
  return rec ? rec.verse_count : 0;
}
async function ensureMutanabbi() {
  if (state.mutanabbiLoaded) return;
  try {
    state.mutanabbi = await loadJSON('data/mutanabbi.json');
    state.mutanabbiLoaded = true;
  } catch (e) { state.mutanabbiLoaded = false; }
}
/* v1.8: شروح المعلقات والمتنوعات — تُحمَّل عند فتح تسجيل من غير المتنبي،
   بنفس شكل الاستهلاك (verse_id -> {type, text, source})؛ البيت المعلق
   قيمته null فيظهر «الشرح قيد الإعداد» كما في المتنبي. */
async function ensureMiscSharh() {
  if (state.miscSharhLoaded) return;
  try {
    state.miscSharh = await loadJSON('data/muallaqat-misc.json');
    state.miscSharhLoaded = true;
  } catch (e) { state.miscSharhLoaded = false; }
}
function explFor(poemId, verseId) {
  if (state.mutanabbiLoaded && state.mutanabbi) {
    const p = state.mutanabbi.poems.find(x => x.poem_id === poemId);
    if (p) {
      const v = p.verses.find(x => x.verse_id === verseId);
      if (v) return v.expl || null;
    }
  }
  // المعلقات والمتنوعات: بحث بالـ verse_id وحده (المجموعتان منفصلتان
  // عن أبيات المتنبي فلا تصادم) — يعيد null للبيت المعلق أو الغائب.
  if (state.miscSharhLoaded && state.miscSharh && state.miscSharh.verses) {
    const e = state.miscSharh.verses[String(verseId)];
    if (e) return { type: e.type, text: e.text, source: e.source };
  }
  return null;
}

/* --- التظليل التقديري للبيت المقروء ---
   لا توجد طوابع زمنية لكل بيت، فيُوزَّع زمن التسجيل على الأبيات تناسبياً مع
   طول كل بيت (عدد حروف الشطرين). التظليل تقديري وليس مزامنة دقيقة.
   في ثيم «عصري» لا تظليل — البيت يتحرك إلى منتصف الإطار تلقائياً. */
function verseDuration() {
  // مدة الصوت الموثوقة فقط عندما تكون بيانات القصيدة الحالية قد حُمّلت؛
  // قبل ذلك مدة القصيدة من البيانات (v1.2: كان audio.duration لقصيدة سابقة
  // يسمّم حدود الأبيات عندما يفشل تحميل الصوت أصلاً).
  const d = audio.duration;
  if (state.audioReady && state.audioFor === state.currentCode && isFinite(d) && d > 0) return d;
  return state.currentRec ? state.currentRec.duration_sec : 0;
}
function computeBoundaries() {
  const D = verseDuration();
  const vs = state.currentVerses;
  if (!D || !vs.length) { state.boundaries = []; return; }
  // أثناء المعايرة: الحدود من المراسي المسجلة (استيفاء خطي بينها)
  if (state.calibrating && state.calib && state.calib.code === state.currentCode) {
    state.boundaries = interpolateTimes(state.calib.marks, vs.length, D);
    return;
  }
  state.boundaries = effectiveBoundaries(state.currentCode);
}

/* --- توقيتات الأبيات: مضبوطة (معايرة يدوياً) أو تقديرية ---
   التخزين: state.timings[code] = { times: [بداية كل بيت بالثواني], marked: [أرقام الأبيات المضبوطة يدوياً] }
   تُحفظ في localStorage (mukhtarat-timings) وتُدمج فوق data/timings.json المضمّن. */
function validTimings(entry, verseCount, duration) {
  if (!entry || !Array.isArray(entry.times) || entry.times.length !== verseCount) return false;
  let prev = -1;
  for (const t of entry.times) {
    if (!isFinite(t) || t < 0 || t <= prev) return false;
    prev = t;
  }
  if (duration > 0 && entry.times[entry.times.length - 1] >= duration) return false;
  return true;
}
function timingsStatus(code) {
  const rec = recByCode(code);
  const n = playerVerseCount(code);
  const e = state.timings[code];
  if (e && Array.isArray(e.marked) && e.marked.length && validTimings(e, n, rec ? rec.duration_sec : 0)) {
    return e.marked.length >= n ? 'calibrated' : 'partial';
  }
  // v1.6: توقيتات حقيقية مدمجة من ملف أبو زيزو — كل الأبيات المعروضة
  // لها بداية حقيقية، فالحالة «مضبوطة» دون معايرة يدوية.
  const rt = state.realTimings && state.realTimings[code];
  if (rt && Array.isArray(rt.starts) && rt.starts.length) return 'calibrated';
  return 'estimated';
}
function timingBadgeText(code) {
  const s = timingsStatus(code);
  if (s === 'calibrated') return '⏱ التوقيتات: مضبوطة ✓';
  if (s === 'partial') return `⏱ التوقيتات: مضبوطة جزئياً (${state.timings[code].marked.length}/${playerVerseCount(code) || '؟'})`;
  return '⏱ التوقيتات: تقديرية';
}
function effectiveBoundaries(code) {
  const vs = state.currentVerses;
  const D = verseDuration();
  if (!vs.length || !D) return [];
  const e = state.timings[code];
  // v1.6: معايرة المستخدم فوق التوقيتات الحقيقية — صالحة فقط إن طابقت
  // طول قائمة الأبيات المعروضة (المسموعة). مراسي قديمة بطول القصيدة
  // الكاملة تُتجاهل تلقائياً (كانت على ترتيب الديوان لا ترتيب السماع).
  if (validTimings(e, vs.length, D)) return e.times.slice();
  // التوقيتات الحقيقية من ملف أبو زيزو — بدايات مسموعة فعلاً، لا تقدير.
  const rt = state.realTimings && state.realTimings[code];
  if (rt && Array.isArray(rt.starts) && rt.starts.length === vs.length) return rt.starts.slice();
  // تقدير تناسبي مع طول البيت (احتياطي عند غياب التوقيتات المضبوطة) — يُقاس
  // الطول بعد تجريد التشكيل والتطويل لأن كثافة التشكيل تختلف بين الأبيات
  // فتشوّه الأوزان (v1.2).
  const strip = s => (s || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  const weights = vs.map(v => Math.max(4, strip(v.h1).length + strip(v.h2).length));
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return weights.map(w => { const s = D * acc / total; acc += w; return s; });
}
// استيفاء خطي بين مراسي مضبوطة: البيت 0 يبدأ عند 0، وآخر مرساة افتراضية (n, D)
function interpolateTimes(marks, n, D) {
  if (!n || !D) return [];
  const anchors = [[0, 0]];
  const sorted = [...(marks || new Map()).entries()].sort((a, b) => a[0] - b[0]);
  for (const [i, t] of sorted) {
    if (i <= 0) { anchors[0][1] = t; continue; }
    if (i >= n || !isFinite(t)) continue;
    anchors.push([i, t]);
  }
  anchors.push([n, D]);
  for (const a of anchors) { a[1] = Math.min(Math.max(a[1], 0), D); } // لا مرساة خارج مدة التسجيل (v1.2)
  for (let k = 1; k < anchors.length; k++) {
    if (anchors[k][1] <= anchors[k - 1][1]) anchors[k][1] = anchors[k - 1][1] + 0.5;
  }
  const out = new Array(n);
  for (let a = 0; a < anchors.length - 1; a++) {
    const [i1, t1] = anchors[a];
    const [i2, t2] = anchors[a + 1];
    for (let i = i1; i < i2 && i < n; i++) out[i] = t1 + (t2 - t1) * (i - i1) / (i2 - i1);
  }
  return out;
}
function setTimings(code, times, marked) {
  state.timings[code] = { times: times.slice(), marked: (marked || []).slice().sort((a, b) => a - b) };
  saveTimings();
}
function saveTimings() {
  try { localStorage.setItem(TIMINGS_KEY, JSON.stringify(state.timings)); } catch (e) {}
}
function loadTimings() {
  const local = lsGet(TIMINGS_KEY, {}) || {};
  state.timings = Object.assign({}, state.bundledTimings || {}, local);
}

/* --- وضع ضبط التوقيتات (المعايرة) --- */
function startCalibration() {
  if (!state.currentRec) return;
  const saved = state.timings[state.currentCode];
  const marks = new Map();
  if (saved && Array.isArray(saved.marked)) {
    for (const i of saved.marked) {
      if (saved.times && isFinite(saved.times[i])) marks.set(i, saved.times[i]);
    }
  }
  state.calib = { code: state.currentCode, marks };
  state.calibrating = true;
  computeBoundaries();
  renderPlayer();
  toast('وضع ضبط التوقيتات: اضغط ⏭ عند بدء كل بيت، أو انقر البيت لضبط بدايته');
}
function stopCalibration(save) {
  if (!state.calibrating) return;
  if (save && state.calib) {
    const times = interpolateTimes(state.calib.marks, state.currentVerses.length, verseDuration());
    if (times.length) setTimings(state.calib.code, times, Array.from(state.calib.marks.keys()));
    toast('حُفظت توقيتات القصيدة');
  }
  state.calib = null;
  state.calibrating = false;
  computeBoundaries();
  renderPlayer();
}
function markVerseTime(idx) {
  if (!state.calibrating || !state.calib) return;
  const n = state.currentVerses.length;
  if (idx < 0 || idx >= n) return;
  const D = verseDuration();
  const t = audio.currentTime || 0;
  let lo = 0, hi = D || 1e9;
  for (const [i, mt] of state.calib.marks) {
    if (i < idx && mt + 0.5 > lo) lo = mt + 0.5;
    if (i > idx && mt - 0.5 < hi) hi = mt - 0.5;
  }
  state.calib.marks.set(idx, Math.min(Math.max(t, lo), hi));
  computeBoundaries();
  setActiveVerse(idx, true);
  renderCalibBar();
}
function markNextVerse() {
  if (!state.calibrating || !state.calib) return;
  const next = state.activeIdx < 0 ? 0 : state.activeIdx + 1;
  if (next >= state.currentVerses.length) { toast('هذه آخر الأبيات'); return; }
  markVerseTime(next);
}
function adjustVerseTime(idx, delta) {
  if (idx == null || idx < 0 || idx >= state.currentVerses.length) return;
  if (state.calibrating && state.calib && state.calib.code === state.currentCode) {
    const cur = state.boundaries[idx] ?? 0;
    const D = verseDuration();
    let lo = 0, hi = D || 1e9;
    for (const [i, mt] of state.calib.marks) {
      if (i < idx && mt + 0.5 > lo) lo = mt + 0.5;
      if (i > idx && mt - 0.5 < hi) hi = mt - 0.5;
    }
    state.calib.marks.set(idx, Math.min(Math.max(cur + delta, lo), hi));
    computeBoundaries();
    renderCalibBar();
    return;
  }
  // خارج وضع الضبط: عدّل من الحدود الحالية واحفظ فوراً
  if (!state.currentRec) return;
  const times = effectiveBoundaries(state.currentCode).slice();
  if (!times.length) return;
  const lo = idx > 0 ? times[idx - 1] + 0.5 : 0;
  const hi = idx < times.length - 1 ? times[idx + 1] - 0.5 : (verseDuration() || 1e9);
  times[idx] = Math.min(Math.max(times[idx] + delta, lo), hi);
  const saved = state.timings[state.currentCode];
  const marked = new Set(saved && Array.isArray(saved.marked) ? saved.marked : []);
  marked.add(idx);
  setTimings(state.currentCode, times, Array.from(marked));
  computeBoundaries();
}
function renderCalibBar() {
  const info = $('#calib-info');
  if (!info || !state.calib) return;
  const idx = state.activeIdx;
  const total = state.currentVerses.length;
  const t = idx >= 0 && state.boundaries[idx] != null ? state.boundaries[idx] : 0;
  info.textContent = `البيت الحالي: ${idx >= 0 ? idx + 1 : '—'}/${total} • يبدأ عند ${fmtTime(t)} • سُجّلت ${state.calib.marks.size} أبيات`;
}
function verseIndexAt(t) {
  const b = state.boundaries;
  if (!b.length) return -1;
  let idx = 0;
  for (let i = 0; i < b.length; i++) { if (t >= b[i]) idx = i; else break; }
  return idx;
}
function setActiveVerse(idx, scroll) {
  if (idx === state.activeIdx) return;
  state.activeIdx = idx;
  $$('.verse', $('#player-verses')).forEach((el, i) => el.classList.toggle('active', i === idx));
  if (scroll && idx >= 0) {
    const frame = $('#player-verses');
    const el = $$('.verse', frame)[idx];
    if (el && frame && typeof el.scrollIntoView === 'function') {
      // البيت الحالي في منتصف الإطار (المخطوطة خاصةً، وكل الثيمات)
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}
function updateHighlight() {
  if (state.explMode !== 'text') return;
  const idx = verseIndexAt(audio.currentTime || 0);
  if (idx >= 0) setActiveVerse(idx, true);
  if (state.calibrating) renderCalibBar();
}
function saveResume() {
  if (!state.currentRec) return;
  const t = audio.currentTime || 0;
  if (t > 5 && t < (verseDuration() - 5 || 0)) state.resume = { code: state.currentCode, time: Math.floor(t) };
  else if (t >= (verseDuration() - 5 || 0) && verseDuration() > 0) state.resume = null;
  lsSet(RESUME_KEY, state.resume);
}

/* --- الشرح داخل إطار الأبيات (قرار أبو زيزو 2026-12-18 20:31 EET):
   «الاطار اصبح الان كبير يستوعب الشرح» — بلا ستارة بملء الشاشة.
   محتوى الإطار يتبدل بين قائمة الأبيات وشرح البيت النشط؛ التشغيل
   يتوقف أثناء عرض الشرح ويُستأنف عند العودة إلى النص (كما كان). --- */
function frameExplHtml(idx) {
  const rec = state.currentRec;
  const v = state.currentVerses[idx];
  if (!v) return '';
  const e = explFor(rec.poem_id, v.verse_id);
  // v1.6 (أمر أبو زيزو 23:02 EET): الشرح وحده داخل الإطار — بلا نص
  // البيت؛ الترويسة «شرح البيت X من Y» تكفي للتعريف به.
  return `<div class="frame-expl">
    <div class="fexpl-head">شرح البيت ${idx + 1} من ${state.currentVerses.length}</div>
    ${e ? `<div class="fexpl-text">${explHtml(e.text)}</div>
           <span class="fexpl-type">${e.type === 'متصل' ? 'شرح متصل — الوساطة بين المتنبي وخصومه' : 'شرح قصير'}</span>`
        : `<div class="fexpl-text expl-none">الشرح قيد الإعداد</div>`}
    ${state.calibrating ? `<div class="fexpl-timing">⏱ بداية هذا البيت: <span class="ct-time">${fmtTime(state.boundaries[idx] || 0)}</span>
      <button class="mini-btn" data-timing-minus>−1ث</button>
      <button class="mini-btn" data-timing-plus>+1ث</button></div>` : ''}
    <div class="fexpl-nav">
      <button class="flat-btn" data-expl-prev ${idx <= 0 ? 'disabled' : ''}>‹ البيت السابق</button>
      <button class="flat-btn" data-expl-next ${idx >= state.currentVerses.length - 1 ? 'disabled' : ''}>البيت التالي ›</button>
    </div>
  </div>`;
}
function renderExplFrame() {
  const frame = $('#player-verses');
  if (!frame) return;
  frame.innerHTML = frameExplHtml(state.explVerseIdx);
  frame.scrollTop = 0;
}
/* محتوى الإطار: أبيات أو شرح البيت النشط حسب التبويب */
function renderFrame() {
  if (state.explMode === 'expl') renderExplFrame();
  else renderPlayerVerses();
}
function updateTabs() {
  $$('#player-tabs .flat-btn').forEach(b => b.classList.toggle('on', b.dataset.ptab === state.explMode));
}
/* خرطوشة الإطار (المخطوطة فقط): تسمية محتوى الإطار — النص أو الشرح */
function updateFrameLabel() {
  const fl = document.querySelector('.frame-label');
  if (!fl) return;
  fl.innerHTML = '<span class="fl">✦</span> ' + (state.explMode === 'expl' ? 'الشرح' : 'النص') + ' <span class="fl">✦</span>';
}
function openExpl(idx) {
  if (idx < 0 || idx >= state.currentVerses.length) return;
  state.explVerseIdx = idx;
  state.explMode = 'expl';
  // الشرح داخل الإطار يوقف التشغيل — فقط إن كان يعمل عند فتحه
  // (من أوقف الصوت بنفسه قبل فتح الشرح لا يفاجأ بتشغيله عند العودة).
  state.explWasPlaying = !audio.paused;
  pauseAudio();
  renderExplFrame();
  updateTabs();
  updateFrameLabel();
}
function closeExpl(resume) {
  state.explMode = 'text';
  renderFrame();
  updateTabs();
  updateFrameLabel();
  if (state.explVerseIdx >= 0) setActiveVerse(state.explVerseIdx, true);
  // الاستئناف عند العودة إلى النص — إلا لمن يتولى التشغيل بنفسه (زر
  // التشغيل يستأنف من البيت المعروض) أو يريد الإيقاف التام (زر ⏹):
  // يمرّر resume=false.
  const shouldResume = resume !== false && state.explWasPlaying;
  state.explWasPlaying = false;
  if (shouldResume) {
    // v1.6 (أمر أبو زيزو 23:02 EET): العودة من الشرح تستأنف من البيت
    // التالي المسموع — اقفز إلى بدايته الحقيقية ثم شغّل؛ وإن كان البيت
    // المعروض آخر بيت مسموع، أكمل من الموضع الحالي إلى نهاية المقطع.
    const next = state.explVerseIdx + 1;
    const t = (next < state.currentVerses.length) ? state.boundaries[next] : null;
    if (t != null) {
      try { audio.currentTime = t; } catch (e) {}
      const tc = $('#t-cur'); if (tc) tc.textContent = fmtTime(t);
      const sk = $('#seek'); if (sk) sk.value = Math.floor(t);
      setActiveVerse(next, true);
    }
    // الأيقونة تنقلب عند بدء التشغيل فعلاً (حدث playing) أو عند نجاح
    // play() — كما في togglePlay، لا تفاؤلاً قبل ذلك (v1.2).
    const p = audio.play();
    const btn = $('#btn-play');
    if (p && p.then) {
      p.then(() => { setPlayIcon('pause'); }).catch(() => { /* يبقى ▶؛ معالج error يعرض السبب */ });
    } else if (btn) {
      setPlayIcon('pause');
    }
  }
}

/* v1.4: أيقونات SVG بدل حروف ⏸/⏹/⏮/⏭/🔁 — تلك الحروف تُرسم كإيموجي
   (مربع برتقالي) على خط هاتف أبو زيزو وفي متصفح الاختبار، فظهر زر
   الإيقاف مربعاً برتقالياً كبيراً وقرص التشغيل بمربع برتقالي بداخله
   في لقطات v1.3، وظهر 🔁 مربعاً برتقالياً في لقطات v1.4 الأولى. الـ SVG
   يرسم الرمز نفسه في كل WebView. data-icon يحمل الحالة للاختبارات. */
const ICO_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
const ICO_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.6z" fill="currentColor"/></svg>';
const ICO_STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/></svg>';
const ICO_PREV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2.4v14H6zM20 5.5v13L9.5 12z" fill="currentColor"/></svg>';
const ICO_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.6 5H18v14h-2.4zM4 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
const ICO_SHUFFLE = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>';
const ICO_REPEAT = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
function setPlayIcon(name) {
  const btn = $('#btn-play');
  if (!btn) return;
  btn.innerHTML = name === 'pause' ? ICO_PAUSE : ICO_PLAY;
  btn.dataset.icon = name;
}

/* --- رسم المشغّل --- */
function renderPlayer() {
  const body = $('#player-body');
  const rec = state.currentRec;
  if (!body || !rec) return;
  const fav = isFav(rec.code);
  const hintText = state.theme === 'asri'
    ? 'البيت يتحرك إلى منتصف الإطار تلقائياً — اضغط أي بيت للانتقال إليه.'
    : 'التظليل يتبع البيت المقروء — اضغط أي بيت للانتقال إليه.';
  body.innerHTML = `
    <div class="player-card">
      <div class="player-topbar">
        <div class="top-icons">
          <button id="tool-fav" class="top-ico ${fav ? 'fav-on' : ''}" data-tip="مفضلة" title="مفضلة" aria-label="مفضلة">${fav ? '♥' : '♡'}</button>
          <button id="tool-share" class="top-ico" data-tip="صورة البيت" title="صورة البيت" aria-label="صورة البيت">🖼</button>
        </div>
        <div class="player-ornament" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="currentColor"/></svg></div>
        <div class="top-icons">
          <button id="btn-dl" class="top-ico" data-tip="تنزيل" title="تنزيل" aria-label="تنزيل">⬇</button>
          <button id="btn-add-pl" class="top-ico" data-tip="إضافة لقائمة" title="إضافة لقائمة" aria-label="إضافة لقائمة">＋</button>
          <button id="btn-calib" class="top-ico ${state.calibrating ? 'on' : ''}" data-tip="${state.calibrating ? 'حفظ وإنهاء ضبط التوقيتات' : 'ضبط التوقيتات'}" title="${state.calibrating ? 'حفظ وإنهاء' : 'ضبط التوقيتات'}" aria-label="ضبط التوقيتات">${state.calibrating ? '✓' : '⏱'}</button>
        </div>
      </div>
      <div class="player-title">${esc(rec.title)}</div>
      ${rec.subtitle ? `<div class="player-sub">${esc(rec.subtitle)}</div>` : ''}
      <div class="player-meta">${esc(rec.poet)} • إلقاء ${esc(rec.reciter)} • بحر ${esc(rec.meter)} • ${state.currentVerses.length} بيتاً</div>
      <div class="timing-badge" id="timing-badge">${esc(timingBadgeText(rec.code))}</div>
      <div class="player-controls">
        <button id="btn-prev" class="flat-ctrl" aria-label="السابق">${ICO_PREV}</button>
        <div class="play-stage"><button id="btn-play" class="play-btn big" aria-label="تشغيل / إيقاف" data-icon="${audio.paused ? 'play' : 'pause'}">${audio.paused ? ICO_PLAY : ICO_PAUSE}</button></div>
        <button id="btn-next" class="flat-ctrl" aria-label="التالي">${ICO_NEXT}</button>
      </div>
      <div class="seek-row">
        <span class="time" id="t-cur">${fmtTime(audio.currentTime || 0)}</span>
        <input id="seek" type="range" min="0" max="${rec.duration_sec}" step="1" value="${Math.floor(audio.currentTime || 0)}">
        <span class="time" id="t-total">${esc(rec.duration)}</span>
      </div>
      <div class="ctrl-secondary">
        <button id="tool-repeat" class="flat-ctrl ${state.repeatVerse ? 'on' : ''}" data-tip="تكرار البيت" title="تكرار البيت" aria-label="تكرار البيت">${ICO_REPEAT}</button>
        <button id="tool-queue" class="flat-ctrl" data-tip="القائمة" title="القائمة" aria-label="القائمة">☰</button>
        <button id="btn-shuffle" class="flat-ctrl ${state.shuffle ? 'on' : ''}" data-tip="خلط" title="خلط" aria-label="خلط">${ICO_SHUFFLE}</button>
        <button id="btn-stop" class="flat-ctrl" data-tip="إيقاف" title="إيقاف" aria-label="إيقاف">${ICO_STOP}</button>
      </div>
      ${state.calibrating && state.calib ? `
      <div class="calib-bar" id="calib-bar">
        <div class="calib-line"><span id="calib-info"></span></div>
        <div class="calib-line calib-hint">اضغط ⏭ عند بدء كل بيت، أو انقر البيت لضبط بدايته — ثم احفظ.</div>
        <div class="calib-row">
          <button class="mini-btn" data-calib-minus>−1ث</button>
          <button class="mini-btn" data-calib-plus>+1ث</button>
          <button class="flat-btn" id="btn-calib-save">✓ حفظ التوقيتات</button>
          <button class="flat-btn" id="btn-calib-cancel">✕ إلغاء</button>
        </div>
      </div>` : ''}
      <div id="audio-note"></div>
      <div id="player-toast" class="player-toast hidden"></div>
      <div id="queue-panel" class="queue-panel ${state.queueOpen ? '' : 'hidden'}"></div>
      <div id="pl-chooser" class="queue-panel hidden"></div>
      <div class="verses-wrap">
        ${state.theme === 'makhtuta' ? '<div class="frame-label" aria-hidden="true"><span class="fl">✦</span> ' + (state.explMode === 'expl' ? 'الشرح' : 'النص') + ' <span class="fl">✦</span></div>' : ''}
        <div id="player-verses" class="verses-frame"></div>
      </div>
      <div id="player-tabs" class="player-tabs-row">
        <button class="flat-btn mini-tab ${state.explMode === 'text' ? 'on' : ''}" data-ptab="text">النص</button>
        <p class="player-hint">${hintText}</p>
        <button class="flat-btn mini-tab ${state.explMode === 'expl' ? 'on' : ''}" data-ptab="expl">الشرح</button>
      </div>
    </div>`;
  renderFrame();
  if (state.queueOpen) renderQueue();
  wirePlayer();
  const an = $('#audio-note');
  if (an && state.localAudio) an.innerHTML = '<div class="audio-note">🎧 يُشغَّل هذا التسجيل من ملف محلي على الهاتف.</div>';
  if (state.calibrating) renderCalibBar();
}
function renderPlayerVerses() {
  const frame = $('#player-verses');
  if (!frame || !state.currentRec) return;
  frame.innerHTML = state.currentVerses.map((v, i) =>
    `<div class="verse${i === state.activeIdx ? ' active' : ''}" data-idx="${i}">
      <span class="v-text">${esc(v.h1)}<br>${esc(v.h2)}</span>
      <span class="v-num">${i + 1}</span></div>` +
    // v1.4: فاصل زخرفي ✦ (شرطة تراكوتا في عصري) بين كل بيتين — كما في النماذج
    ((i % 2 === 1 && i < state.currentVerses.length - 1) ? '<div class="verse-sep" aria-hidden="true"><span></span></div>' : '')
  ).join('');
  // بعد إعادة الرسم (تغيير ثيم مثلاً) أعد البيت النشط إلى وسط الإطار فوراً
  if (state.activeIdx >= 0) {
    const el = $$('.verse', frame)[state.activeIdx];
    if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'auto', block: 'center' });
  }
}
function renderQueue() {
  const panel = $('#queue-panel');
  if (!panel || !state.currentRec) return;
  const idx = state.catalog.recordings.findIndex(r => r.code === state.currentCode);
  const upcoming = state.catalog.recordings.slice(idx, idx + 12);
  panel.innerHTML = `<div class="q-head"><span>القائمة — التالي</span><button class="mini-btn" data-queue-close>✕ إغلاق</button></div>` +
    upcoming.map(r => `<div class="queue-row ${r.code === state.currentCode ? 'current' : ''}" data-qplay="${r.code}">
      <span class="q-title">${esc(r.title)}</span><span class="q-dur">${esc(r.duration)}</span>
    </div>`).join('');
}
function renderPlChooser() {
  const box = $('#pl-chooser');
  if (!box) return;
  if (!state.playlists.length) {
    box.innerHTML = `<div class="q-head"><span>لا قوائم بعد — أنشئ قائمة من الرئيسية أولاً</span><button class="mini-btn" data-plc-close>✕</button></div>`;
  } else {
    box.innerHTML = `<div class="q-head"><span>أضف «${esc(state.currentRec.title)}» إلى:</span><button class="mini-btn" data-plc-close>✕</button></div>` +
      state.playlists.map((pl, i) => `<div class="queue-row" data-plc-add="${i}">
        <span class="q-title">${esc(pl.name)}</span><span class="q-dur">${pl.codes.length} تسجيلاً</span>
      </div>`).join('');
  }
  box.classList.remove('hidden');
}

async function openPlayer(code, seekTo) {
  const rec = state.catalog.recordings.find(r => r.code === code);
  if (!rec) return;
  state.currentCode = code;
  state.currentRec = rec;
  // v1.6: المشغّل يعرض الأبيات المسموعة فقط بترتيب سماعها (من ملف
  // التوقيتات الحقيقية)؛ القصيدة الكاملة تبقى في تبويب الديوان كما هي.
  const hv = heardVerses(rec);
  state.currentVerses = hv || poemVerses(rec);
  state.activeIdx = -1;
  state.explMode = 'text';
  state.explVerseIdx = -1;
  state.explWasPlaying = false;
  state.queueOpen = false;
  state.repeatVerse = false;
  state.audioReady = false;
  state.audioFor = code;
  state.audioRetried = false;
  state.pendingSeek = (seekTo != null) ? seekTo : null;
  if (rec.group === 'المتنبي') await ensureMutanabbi();
  else await ensureMiscSharh(); // v1.8: المعلقات والمتنوعات لها شروحها
  audio.src = await resolveAudioSrc(rec);
  renderFolderDiag(); // مصدر التشغيل (محلي/بث) يظهر في تشخيص الإعدادات
  try { audio.load(); } catch (e) {}
  try { audio.playbackRate = Number(state.speed); } catch (e) {}
  computeBoundaries();
  renderPlayer();
  showView('player');
  if (state.pendingSeek != null) {
    try { audio.currentTime = state.pendingSeek; } catch (e) {}
    state.pendingSeek = null;
  }
}
function stepRecording(dir) {
  if (!state.catalog || !state.currentCode) return;
  // v1.4: الخلط مفعّل — «التالي» يختار قصيدة عشوائية غير الحالية
  if (dir === 1 && state.shuffle) {
    const code = randomCode();
    if (code) { openPlayer(code); return; }
  }
  const i = state.catalog.recordings.findIndex(r => r.code === state.currentCode);
  const n = state.catalog.recordings[(i + dir + state.catalog.recordings.length) % state.catalog.recordings.length];
  if (n) openPlayer(n.code);
}
function randomCode() {
  if (!state.catalog || !state.catalog.recordings.length) return null;
  const codes = state.catalog.recordings.map(r => r.code).filter(c => c !== state.currentCode);
  if (!codes.length) return state.currentCode;
  return codes[Math.floor(Math.random() * codes.length)];
}
function stopPlayback() {
  // زر الإيقاف ⏹ (v1.1): إيقاف تام والعودة إلى 0:00 والبيت الأول، ومسح
  // موضع الاستئناف المحفوظ — لا يمرّ عبر pauseAudio() لأنها تحفظ الاستئناف.
  // closeExpl(false): إيقاف تام يعني لا استئناف تلقائي عند العودة إلى النص.
  if (state.explMode === 'expl') closeExpl(false);
  try { audio.pause(); } catch (e) {}
  try { audio.currentTime = 0; } catch (e) {}
  setPlayIcon('play');
  const tc = $('#t-cur'); if (tc) tc.textContent = '0:00';
  const sk = $('#seek'); if (sk) sk.value = 0;
  state.resume = null; lsSet(RESUME_KEY, null);
  setActiveVerse(0, true);
}
function togglePlay() {
  // إن كان الشرح معروضاً داخل الإطار: العودة إلى «النص» والاستئناف من
  // البيت التالي المسموع (v1.6 — كما في closeExpl). closeExpl(false):
  // زر التشغيل يتولى التشغيل بنفسه بعد العودة — لو استأنف closeExpl
  // تلقائياً لانقلب audio.paused إلى false قبل فحصه أدناه فيوقف
  // togglePlay الصوت بدل تشغيله.
  if (state.explMode === 'expl') {
    const idx = state.explVerseIdx;
    closeExpl(false);
    const next = idx + 1;
    const t = (next < state.currentVerses.length) ? state.boundaries[next] : null;
    if (t != null) {
      try { audio.currentTime = t; } catch (e) {}
      const tc = $('#t-cur'); if (tc) tc.textContent = fmtTime(t);
      const sk = $('#seek'); if (sk) sk.value = Math.floor(t);
      setActiveVerse(next, true);
    }
  }
  const btn = $('#btn-play');
  if (!btn) return;
  if (audio.paused) {
    // v1.2: لا نقلب الأيقونة إلى ⏸ تفاؤلاً — التشغيل قد يرفض (ملف تالف،
    // شبكة) فيبقى المؤقت 0:00 والأيقونة كاذبة كما في لقطات v1.1. الأيقونة
    // تنقلب عند بدء التشغيل فعلاً (حدث playing) أو عند نجاح play().
    const p = audio.play();
    if (p && p.then) {
      p.then(() => { setPlayIcon('pause'); }).catch(() => { /* يبقى ▶؛ معالج error يعرض السبب */ });
    } else {
      setPlayIcon('pause');
    }
  } else {
    audio.pause();
    setPlayIcon('play');
    saveResume();
  }
}
function wirePlayer() {
  $('#btn-play').addEventListener('click', togglePlay);
  $('#btn-stop').addEventListener('click', stopPlayback);
  $('#btn-shuffle').addEventListener('click', e => {
    state.shuffle = !state.shuffle;
    e.currentTarget.classList.toggle('on', state.shuffle);
    toast(state.shuffle ? 'الخلط يعمل — «التالي» ونهاية التسجيل يختاران قصيدة عشوائية' : 'أُلغي الخلط');
  });
  $('#btn-prev').addEventListener('click', () => stepRecording(-1));
  $('#btn-next').addEventListener('click', () => { if (state.calibrating) markNextVerse(); else stepRecording(1); });
  const calibBtn = $('#btn-calib');
  if (calibBtn) calibBtn.addEventListener('click', () => { state.calibrating ? stopCalibration(true) : startCalibration(); });
  const calibSave = $('#btn-calib-save');
  if (calibSave) calibSave.addEventListener('click', () => stopCalibration(true));
  const calibCancel = $('#btn-calib-cancel');
  if (calibCancel) calibCancel.addEventListener('click', () => stopCalibration(false));
  const calibBar = $('#calib-bar');
  if (calibBar) calibBar.addEventListener('click', e => {
    if (e.target.closest('[data-calib-minus]')) { if (state.activeIdx >= 0) adjustVerseTime(state.activeIdx, -1); }
    else if (e.target.closest('[data-calib-plus]')) { if (state.activeIdx >= 0) adjustVerseTime(state.activeIdx, +1); }
  });
  $('#seek').addEventListener('input', e => {
    const t = Number(e.target.value);
    try { audio.currentTime = t; } catch (err) {}
    const tc = $('#t-cur'); if (tc) tc.textContent = fmtTime(t);
    if (state.explMode === 'text') setActiveVerse(verseIndexAt(t), true);
  });
  $('#btn-dl').addEventListener('click', () => downloadRecording(state.currentRec));
  $('#btn-add-pl').addEventListener('click', renderPlChooser);
  $('#player-verses').addEventListener('click', e => {
    if (e.target.closest('[data-expl-prev]')) { openExpl(state.explVerseIdx - 1); return; }
    if (e.target.closest('[data-expl-next]')) { openExpl(state.explVerseIdx + 1); return; }
    if (e.target.closest('[data-timing-minus]')) { adjustVerseTime(state.explVerseIdx, -1); renderExplFrame(); return; }
    if (e.target.closest('[data-timing-plus]')) { adjustVerseTime(state.explVerseIdx, +1); renderExplFrame(); return; }
    const v = e.target.closest('.verse');
    if (!v) return;
    const i = Number(v.dataset.idx);
    // في وضع الضبط: النقر على بيت يسجّل بدايته بالوقت الحالي
    if (state.calibrating) { markVerseTime(i); return; }
    const t = state.boundaries[i];
    if (t != null) {
      try { audio.currentTime = t; } catch (err) {}
      const tc = $('#t-cur'); if (tc) tc.textContent = fmtTime(t);
      const sk = $('#seek'); if (sk) sk.value = Math.floor(t);
      setActiveVerse(i, false);
    }
  });
  $('#tool-fav').addEventListener('click', () => toggleFav(state.currentCode));
  $('#tool-repeat').addEventListener('click', e => {
    state.repeatVerse = !state.repeatVerse;
    e.currentTarget.classList.toggle('on', state.repeatVerse);
    toast(state.repeatVerse ? 'تكرار البيت الحالي يعمل' : 'أُلغي تكرار البيت');
  });
  $('#tool-share').addEventListener('click', () => shareVerseImage(state.activeIdx >= 0 ? state.activeIdx : 0));
  $('#tool-queue').addEventListener('click', () => {
    state.queueOpen = !state.queueOpen;
    if (state.queueOpen) { pauseAudio(); renderQueue(); }
    const p = $('#queue-panel'); if (p) p.classList.toggle('hidden', !state.queueOpen);
  });
  $('#queue-panel').addEventListener('click', e => {
    if (e.target.closest('[data-queue-close]')) {
      state.queueOpen = false; $('#queue-panel').classList.add('hidden'); return;
    }
    const row = e.target.closest('[data-qplay]');
    if (row) openPlayer(row.dataset.qplay);
  });
  $('#pl-chooser').addEventListener('click', e => {
    if (e.target.closest('[data-plc-close]')) { $('#pl-chooser').classList.add('hidden'); return; }
    const row = e.target.closest('[data-plc-add]');
    if (!row) return;
    const pl = state.playlists[Number(row.dataset.plcAdd)];
    if (pl && !pl.codes.includes(state.currentCode)) {
      pl.codes.push(state.currentCode); savePrefs();
      toast('أُضيفت إلى قائمة «' + pl.name + '»');
    } else if (pl) toast('موجودة في القائمة بالفعل');
    $('#pl-chooser').classList.add('hidden');
  });
  $('#player-tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-ptab]');
    if (!b) return;
    if (b.dataset.ptab === 'expl') openExpl(state.activeIdx >= 0 ? state.activeIdx : 0);
    else closeExpl();
  });
  const an = $('#audio-note');
  if (an) an.addEventListener('click', e => {
    if (e.target.closest('[data-audio-retry]')) openPlayer(state.currentCode);
  });
}

/* ================= مصدر الصوت: محلي أو بث ================= */
function codeFromFileName(name) {
  const m = String(name || '').match(/^(.+)\.mp3$/i);
  if (!m) return null;
  const base = m[1];
  if (!state.catalog) return null;
  const exact = state.catalog.recordings.find(r => r.code === base);
  if (exact) return exact.code;
  const ci = state.catalog.recordings.find(r => r.code.toLowerCase() === base.toLowerCase());
  return ci ? ci.code : null;
}
/* v1.4: التشغيل المحلي عبر blob URL — المسار الأساسي. البايتات تُقرأ
   من النسخة المنسوخة في files/audio/ عبر Filesystem.readFile (base64)
   ثم تُبنى Blob ويُنشأ لها object URL — فيتجاوز التشغيل content://
   و_capacitor_file_ معاً (كلاهما يعتمد على WebView في فك الترميز أو
   الخدمة، وكلاهما فشل على هاتف أبو زيزو في نسخة ما). أي فشل هنا يعيد
   null فيستدعي المتصل المسار الاحتياطي. */
function b64ToBlob(b64, type) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: type || 'audio/mpeg' });
}
const BLOB_CACHE_MAX = 4; // حد الذاكرة المؤقتة — أقدم URL يُلغى عند تجاوزه
function cacheBlobUrl(code, url) {
  state.blobUrls[code] = url;
  const keys = Object.keys(state.blobUrls);
  if (keys.length > BLOB_CACHE_MAX) {
    const oldest = keys[0];
    try { URL.revokeObjectURL(state.blobUrls[oldest]); } catch (e) {}
    delete state.blobUrls[oldest];
  }
  return url;
}
function revokeAllBlobUrls() {
  for (const code of Object.keys(state.blobUrls)) {
    try { URL.revokeObjectURL(state.blobUrls[code]); } catch (e) {}
  }
  state.blobUrls = {};
}
/* اقرأ نسخة محلية (مجلد أو تنزيل) في files/audio/ كـ blob URL — بعد
   التحقق من حجمها (تنزيل/نسخ منقطع يترك ملفاً فارغاً أو جزئياً يجب
   تجاهله لا تشغيله ولا إعادة استخدامه). */
async function localCopyBlobUrl(rec) {
  if (!isNativeApp()) return null;
  try {
    const st = await native().Filesystem.stat({ path: 'audio/' + rec.audio, directory: native().Directory.Data });
    if (!st || st.size === 0) return null;
    const cached = state.blobUrls[rec.code];
    if (cached) return cached;
    const rd = await native().Filesystem.readFile({ path: 'audio/' + rec.audio, directory: native().Directory.Data, encoding: 'base64' });
    const b64 = typeof rd === 'string' ? rd : (rd && rd.data);
    if (!b64) return null;
    return cacheBlobUrl(rec.code, URL.createObjectURL(b64ToBlob(b64, 'audio/mpeg')));
  } catch (e) { return null; }
}
async function resolveAudioSrc(rec) {
  // 1) ملف محلي من مجلد مختار
  if (state.localFolder.enabled) {
    const url = localObjectUrl(rec.code);
    if (url) { state.localAudio = true; state.lastAudioSource = 'محلي (مجلد الهاتف)'; return url; }
    if (isNativeApp() && state.localFolder.treeUri && state.localFolder.codes.includes(rec.code)) {
      try {
        // v1.3: لا تمرير content:// URI مباشرة إلى <audio> — WebView لا
        // يستطيع فك ترميزه فيُبلَّغ «صيغة غير مدعومة» (هذا ما قتل التشغيل
        // المحلي في v1.0–v1.2 رغم قراءة المجلد والملفات صحيحاً). البلجن
        // ينسخ الملف إلى files/audio/ داخل مخزن التطبيق. getAudioUri بقي
        // في البلجن للتوافق لكن JS لم يعد يستدعيه إطلاقاً.
        // v1.6: النسخ من مجلد الصوت الفعلي (audioUri المشتق)، لا من
        // المجلد الأصلي المختار مباشرة.
        const res = await native().MukhtaratFolder.copyLocalAudio({ uri: state.localFolder.audioUri || state.localFolder.treeUri, name: rec.audio });
        const uri = typeof res === 'string' ? res : (res && res.uri);
        if (uri) {
          // v1.4: المسار الأساسي blob URL — اقرأ النسخة المنسوخة كبايتات
          // (بعد التحقق من حجمها) بدل الاعتماد على _capacitor_file_.
          const blob = await localCopyBlobUrl(rec);
          if (blob) { state.localAudio = true; state.lastAudioSource = 'محلي (مجلد الهاتف)'; return blob; }
          // احتياطي: آلية v1.3 (convertFileSrc) إن تعذر بناء الـ blob
          state.localAudio = true; state.lastAudioSource = 'محلي (مجلد الهاتف)'; return native().Capacitor.convertFileSrc(uri);
        }
      } catch (e) { state.folderDiag.lastError = 'نسخ ' + rec.code + ': ' + (e && e.message ? String(e.message).slice(0, 80) : 'خطأ'); }
    }
  }
  // 2) (APK) نسخة نزّلها التطبيق إلى بياناته — blob URL أولاً (نفس
  // المسار الأكثر متانة)، ثم _capacitor_file_ احتياطياً. تجاهل الملفات
  // الفارغة (تنزيل منقطع يترك ملفاً بحجم صفر فيفشل التشغيل رغم وجوده)
  if (isNativeApp()) {
    const blob = await localCopyBlobUrl(rec);
    if (blob) { state.localAudio = true; state.lastAudioSource = 'محلي (تنزيل)'; return blob; }
    try {
      const st = await native().Filesystem.stat({ path: 'audio/' + rec.audio, directory: native().Directory.Data });
      if (st && st.uri && (st.size == null || st.size > 0)) { state.localAudio = true; state.lastAudioSource = 'محلي (تنزيل)'; return native().Capacitor.convertFileSrc(st.uri); }
    } catch (e) {}
  }
  // 3) البث من الإنترنت — بعنوان مطلق دائماً: المسار النسبي كان يُحلّ في
  // WebView الـ APK إلى capacitor://localhost فيفشل التحميل (v1.1)
  state.localAudio = false;
  state.lastAudioSource = 'بث من الإنترنت';
  return SITE_BASE + rec.audio;
}
/* نتائج بلجن SAF: البلجن يعيد كائنات ({files:[...]} و{uri}) لا مصفوفات
   أو سلاسل نصية — اقبل الشكلين دفاعياً (v1.2). */
function safFileList(res) {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.files)) return res.files;
  return [];
}

/* ================= مجلد الصوتيات المحلي ================= */
function setLocalFolderFromFiles(files, folderName) {
  const map = {};
  const codes = [];
  for (const f of files || []) {
    const code = codeFromFileName(f.name);
    if (code && !map[code]) { map[code] = f; codes.push(code); }
  }
  for (const code of Object.keys(state.localFolder.files)) {
    const old = state.localFolder.files[code] && state.localFolder.files[code]._url;
    if (old) { try { URL.revokeObjectURL(old); } catch (e) {} }
  }
  revokeAllBlobUrls(); // ملفات المجلد القديم لم تعد صالحة
  state.localFolder = { enabled: codes.length > 0, name: folderName || '', files: map, codes, treeUri: '', audioUri: '', invalid: false };
  state.folderDiag = { readable: true, count: codes.length, lastError: '' };
  savePrefs();
  renderLocalFolderStatus();
  return codes.length;
}
function localObjectUrl(code) {
  const f = state.localFolder.files[code];
  if (!f) return null;
  if (!f._url) { try { f._url = URL.createObjectURL(f); } catch (e) { return null; } }
  return f._url;
}
function clearLocalFolder() {
  for (const code of Object.keys(state.localFolder.files)) {
    const old = state.localFolder.files[code] && state.localFolder.files[code]._url;
    if (old) { try { URL.revokeObjectURL(old); } catch (e) {} }
  }
  revokeAllBlobUrls();
  state.localFolder = { enabled: false, name: '', files: {}, codes: [], treeUri: '', audioUri: '', invalid: false };
  state.folderDiag = { readable: null, count: 0, lastError: '' };
  savePrefs();
  renderLocalFolderStatus();
  toast('عُدنا إلى البث من الإنترنت');
}
function renderLocalFolderStatus() {
  const el = $('#local-folder-status');
  if (!el) return;
  const lf = state.localFolder;
  if (lf.enabled && lf.name) {
    el.textContent = `المجلد المختار: ${lf.name} — ${lf.codes.length} ملفاً مطابقاً. تُستخدم الملفات المحلية عند توفرها، والبث احتياطياً عند غيابها.`;
  } else if (lf.enabled) {
    el.textContent = `مجلد محلي مفعّل — ${lf.codes.length} ملفاً مطابقاً.`;
  } else if (lf.invalid && lf.name) {
    // v1.4: المجلد المحفوظ بطل (غالباً بعد إعادة تسميته) — رسالة صريحة
    // بدل التعطيل الصامت الذي كان يخفي السبب في v1.2–v1.3.
    el.textContent = `⚠️ المجلد المحفوظ «${lf.name}» غير صالح — أعد اختياره بزر «اختيار مجلد الصوتيات من الهاتف» أعلاه. التشغيل الآن من الإنترنت.`;
  } else {
    el.textContent = 'لم يُختر مجلد بعد — التشغيل من الإنترنت.';
  }
  renderFolderDiag();
}
/* تشخيص ظاهر في الإعدادات (v1.4): هل المجلد مقروء؟ كم mp3 وُجد؟ ما
   مصدر آخر تشغيل؟ وما آخر خطأ (رمزه ورسالته ومصدره)؟ — حتى يخبرنا
   اختبار الهاتف التالي بالضبط أين ينكسر التشغيل المحلي. */
function renderFolderDiag() {
  const el = $('#local-folder-diag');
  if (!el) return;
  const d = state.folderDiag || {};
  const parts = [];
  if (d.readable === true) parts.push(`المجلد مقروء — ${d.count} ملف mp3 مطابق`);
  else if (d.readable === false) parts.push(`المجلد غير مقروء${d.lastError ? ' — ' + d.lastError : ''}`);
  else parts.push('المجلد لم يُفحص بعد');
  parts.push('مصدر آخر تشغيل: ' + (state.lastAudioSource || '—'));
  if (state.lastAudioError) parts.push(`آخر خطأ: رمز ${state.lastAudioError.code} — ${state.lastAudioError.text} (المصدر: ${state.lastAudioError.source})`);
  el.textContent = 'تشخيص: ' + parts.join(' • ');
}
/* v1.6: مهلة على منتقي المجلد — إن لم يجب البلجن خلال 60 ثانية يظهر
   خطأ صريح بدل التعليق الصامت (في v1.5 كان الوعد يعلق دون أثر في
   التشخيص لأن نتيجة المنتقي لم تصل أصلاً — نقص requestCodes في
   البلجن). تُستعمل للاختبار أيضاً بمهلة قصيرة. */
function pickFolderWithTimeout(ms) {
  const N = native();
  let settled = false;
  const done = N.MukhtaratFolder.pickFolder().then(
    (r) => { settled = true; return r; },
    (e) => { settled = true; throw e; }
  );
  const timer = new Promise((_, reject) => setTimeout(() => {
    if (!settled) reject(new Error('انتهت مهلة اختيار المجلد — أعد المحاولة'));
  }, ms || 60000));
  return Promise.race([done, timer]);
}
/* v1.6: حلّ مجلد الصوت الفعلي من المجلد الأصلي المختار: إن حوى المختار
   ملفات mp3 فهو نفسه مجلد الصوت؛ وإلا اشتق mukhtarat-shi3riya/audio
   بداخله (إنشاء ما غاب). المجلد الأصلي وحده يُحفظ؛ المشتق يُعاد
   اشتقاقه كل إقلاع. */
async function resolveAudioTreeUri(treeUri) {
  const N = native();
  let listErr = null;
  try {
    const list = safFileList(await N.MukhtaratFolder.listAudio({ uri: treeUri }));
    if (list.length) return { audioUri: treeUri, files: list };
  } catch (e) { listErr = e; /* تابع إلى الاشتقاق */ }
  try {
    const res = await N.MukhtaratFolder.ensureAudioFolder({ uri: treeUri });
    const u = typeof res === 'string' ? res : (res && res.uri);
    if (u) {
      const list2 = safFileList(await N.MukhtaratFolder.listAudio({ uri: u }));
      return { audioUri: u, files: list2 };
    }
  } catch (e) { /* يبقى المختار نفسه */ }
  // v1.6: إن فشلت القراءة والاشتقاق معاً فالمجلد بطل فعلاً — لا يُعامل
  // «فارغاً صالحاً» بصمت، بل يُرمى الخطأ ليُبلَّغ المستخدم بإعادة
  // الاختيار (كما في v1.2–v1.5). أما قراءة ناجحة فارغة مع اشتقاق
  // فاشل فتُعامل مجلداً فارغاً صالحاً كما قبل.
  if (listErr) throw listErr;
  return { audioUri: treeUri, files: [] };
}
async function pickLocalFolderNative() {
  const N = native();
  if (!N || !N.MukhtaratFolder) { toast('اختيار المجلد غير متاح في هذه النسخة'); return; }
  try {
    const picked = await pickFolderWithTimeout();
    if (!picked || !picked.uri) return;
    // v1.6: خزّن المجلد الأصلي المختار كما هو؛ مجلد الصوت الفعلي
    // يُشتق منه (ولا يُخزَّن). ملاحظة: لا يمكن اختيار مجلد Download
    // نفسه — أندرويد 11+ يمنعه؛ اختر المجلد الفرعي audio أو أي مجلد
    // فيه ملفاتك.
    const { audioUri, files } = await resolveAudioTreeUri(picked.uri);
    const codes = [];
    for (const item of files) {
      const code = codeFromFileName(item.name);
      if (code && !codes.includes(code)) codes.push(code);
    }
    state.localFolder = { enabled: codes.length > 0, name: picked.name || 'مجلد مختار', files: {}, codes, treeUri: picked.uri, audioUri, invalid: false };
    state.folderDiag = { readable: true, count: codes.length, lastError: '' };
    savePrefs();
    renderLocalFolderStatus();
    toast(codes.length ? `اختير المجلد — ${codes.length} ملفاً مطابقاً` : 'المجلد لا يحوي ملفات مطابقة');
  } catch (e) {
    state.folderDiag = { readable: false, count: 0, lastError: (e && e.message) ? String(e.message).slice(0, 120) : 'تعذّر اختيار المجلد' };
    renderFolderDiag();
    toast('تعذر اختيار المجلد');
  }
}
async function restoreNativeFolder() {
  // عند بدء التطبيق (APK): تحقق من صلاحية المجلد المحفوظ — لا تعطيل
  // صامت. يُحاوَل listAudio كلما وُجد treeUri محفوظ (حتى لو كان
  // enabled=false من قبل — فالمجلد قد يعود صالحاً، أو يُكتشف بطله).
  // v1.6: المجلد المحفوظ هو الأصلي المختار؛ مجلد الصوت يُشتق منه كل
  // إقلاع (لا يُخزَّن المشتق). والتحقق من الإذن الدائم أولاً.
  if (!isNativeApp()) return;
  const lf = state.localFolder;
  if (!lf.treeUri) return;
  try {
    if (native().MukhtaratFolder.hasPersistedPermission) {
      let permOk = true;
      try {
        const chk = await native().MukhtaratFolder.hasPersistedPermission({ uri: lf.treeUri });
        permOk = !(chk && chk.granted === false);
      } catch (e) { permOk = true; /* خطأ الفحص نفسه لا يمنع محاولة القراءة */ }
      if (!permOk) throw new Error('انتهى الإذن الدائم على المجلد المحفوظ — أعد اختياره');
    }
    const { audioUri, files } = await resolveAudioTreeUri(lf.treeUri);
    const codes = [];
    for (const item of files) {
      const code = codeFromFileName(item.name);
      if (code && !codes.includes(code)) codes.push(code);
    }
    state.localFolder.codes = codes;
    state.localFolder.audioUri = audioUri;
    state.localFolder.enabled = codes.length > 0;
    state.localFolder.invalid = false;
    state.folderDiag = { readable: true, count: codes.length, lastError: '' };
    savePrefs();
    renderLocalFolderStatus();
  } catch (e) {
    // المجلد المحفوظ بطل (نُقل أو حُذف أو انتهى إذنه). تصحيح لتشخيص
    // v1.4: إعادة التسمية وحدها لا تُبطله — معرّف شجرة SAF مبني على
    // المعرّف لا المسار؛ وما كان يحدث في v1.5 أن المجلد لم يُحفظ أصلاً
    // (نتيجة المنتقي لم تصل — نقص requestCodes في البلجن، أُصلح في v1.6).
    // احتفظ بالاسم ليظهر في الرسالة، وعطّل التشغيل المحلي، وأخبر
    // المستخدم صراحة أن يعيد الاختيار (مرة واحدة) بدل الفشل الصامت ثم
    // السقوط إلى بث يفشل بلا VPN فيظهر «صيغة غير مدعومة».
    state.localFolder.enabled = false;
    state.localFolder.invalid = true;
    state.folderDiag = { readable: false, count: 0, lastError: (e && e.message) ? String(e.message).slice(0, 120) : 'تعذّر قراءة المجلد' };
    savePrefs();
    renderLocalFolderStatus();
    toast('⚠️ المجلد المحفوظ غير صالح — أعد اختيار مجلد الصوتيات من الإعدادات');
  }
}

/* ================= التنزيل والحفظ في الـ APK ================= */
async function nativeSaveAndShare(fileName, base64Data) {
  const N = native();
  const w = await N.Filesystem.writeFile({ path: 'exports/' + fileName, directory: N.Directory.Cache, data: base64Data, recursive: true });
  await N.Share.share({ files: [w.uri] });
  return true;
}
/* حفظ حقيقي عبر منتقي حفظ النظام (SAF ACTION_CREATE_DOCUMENT) — v1.1:
   يختار المستخدم المكان والاسم ويُحفظ الملف فعلياً، بلا شاشة مشاركة. */
async function nativeSaveDocument(fileName, content, mimeType) {
  const N = native();
  if (!N || !N.MukhtaratFolder || !N.MukhtaratFolder.saveDocument) throw new Error('save picker unavailable');
  return N.MukhtaratFolder.saveDocument({ fileName, mimeType: mimeType || 'application/json', content });
}
/* مجلد audio/ داخل بيانات التطبيق لا يُنشئ نفسه — وهذا ما كان يكسر كل
   تنزيل: Filesystem.downloadFile (عكس writeFile) لا يقبل recursive ولا
   ينشئ المجلدات الأب؛ فـ new FileOutputStream على files/audio/m1.mp3
   يرمي FileNotFoundException «No such file or directory» لأن audio/
   غير موجود أصلاً، فيرفض البلجن النداء ويظهر «تعذر تنزيل التسجيل».
   (تحققنا من مصدر البلجن نفسه: Filesystem.java getFileObject ينشئ
   مجلد البيانات الأساسي فقط، لا المجلدات الفرعية في المسار.)
   أنشئ المجلد أولاً — بجهد أفضل: mkdir يرفض إن كان موجوداً فنتجاهل. */
async function ensureAudioDir() {
  try {
    await native().Filesystem.mkdir({ path: 'audio', directory: native().Directory.Data, recursive: true });
  } catch (e) {}
}
/* هل توجد نسخة محلية صالحة؟ (ملف موجود وحجمه > 0 — تنزيل منقطع يترك
   ملفاً فارغاً يجب إعادة تنزيله، لا تخطّيه ولا تشغيله) */
async function hasGoodCopy(rec) {
  try {
    const st = await native().Filesystem.stat({ path: 'audio/' + rec.audio, directory: native().Directory.Data });
    return !!st && (st.size == null || st.size > 0);
  } catch (e) { return false; }
}
/* ================= v1.6: التنزيل إلى المجلد العام عبر MediaStore ================= */
/* التنزيلات تُحفظ في Download/mukhtarat-shi3riya/audio (مجلد أبو زيزو
   نفسه) بدل مخزن التطبيق الخاص files/audio/ الذي لا يراه مدير الملفات
   ولا يستطيع النسخ إليه. الكتابة عبر MediaStore.Downloads (لا منتقي،
   لا SAF): الملف يظهر في مدير الملفات مباشرة، بعيداً عن مخزن النظام.
   النسخة الخاصة تبقى في مكانها كمصدر احتياطي للتشغيل (تنزيلات v1.4/v1.5
   لا تترك يتيمة). مجلد SAF في الإعدادات يبقى للقراءة فقط: ملفات mp3
   ينسخها أبو زيزو بنفسه إلى مجلده. */
const PUBLIC_AUDIO_PATH = 'Download/mukhtarat-shi3riya/audio';
/* انسخ نسخة التنزيل الخاصة إلى MediaStore. تعيد true إن وصل الملف إلى
   المجلد العام، false عند الفشل — عندها تبقى النسخة الخاصة مصدراً
   احتياطياً للتشغيل، ويُخبَر المستخدم صراحة بذلك (لا عودة صامتة). */
async function saveToMediaStore(rec) {
  if (!isNativeApp() || !rec) return false;
  const N = native();
  if (!N.MukhtaratFolder || !N.MukhtaratFolder.saveToMediaStore) return false;
  try {
    await N.MukhtaratFolder.saveToMediaStore({ name: rec.audio });
    return true;
  } catch (e) {
    state.folderDiag.lastError = 'حفظ MediaStore: ' + (e && e.message ? String(e.message).slice(0, 80) : 'خطأ');
    renderFolderDiag();
    return false;
  }
}
async function downloadRecording(rec) {
  if (!rec) return;
  if (isNativeApp()) {
    // موجود أصلاً في المجلد العام؟ لا تنزيل من الإنترنت إذن — يُشغَّل محلياً.
    if (state.localFolder.enabled && state.localFolder.codes.includes(rec.code)) {
      toast('التسجيل موجود في مجلدك أصلاً — يُشغَّل محلياً');
      return;
    }
    try {
      toast('جارٍ تنزيل التسجيل…');
      // نزّل إلى الخاص أولاً (المسار الموثوق)، ثم انسخ إلى العام —
      // فلا يفشل التنزيل لغياب المجلد، ولا تُترك النسخة يتيمة.
      if (!(await hasGoodCopy(rec))) {
        await ensureAudioDir();
        await native().Filesystem.downloadFile({ path: 'audio/' + rec.audio, directory: native().Directory.Data, url: SITE_BASE + rec.audio, progress: true });
        if (!(await hasGoodCopy(rec))) throw new Error('file missing after download');
      }
      // v1.6: إلى المجلد العام عبر MediaStore — لا منتقي ولا عودة صامتة
      // إلى الخاص؛ وعند الفشل يُخبَر المستخدم صراحة بمكان الحفظ.
      const pub = await saveToMediaStore(rec);
      toast(pub ? 'حُفظ التسجيل في مجلدك — ' + PUBLIC_AUDIO_PATH + '/' + rec.audio + ' — وسيُشغَّل محلياً'
                : 'حُفظ التسجيل في مخزن التطبيق الخاص — تعذّر الحفظ في المجلد العام (' + (state.folderDiag.lastError || 'خطأ غير معروف') + ')');
    } catch (e) { toast('تعذر تنزيل التسجيل' + (e && e.message ? ' — ' + String(e.message).slice(0, 100) : '')); }
    return;
  }
  const a = document.createElement('a');
  a.href = rec.audio; a.download = rec.audio;
  document.body.appendChild(a); a.click(); a.remove();
  toast('بدأ تنزيل التسجيل');
}

/* --- مشاركة البيت كصورة بتوقيع «Abo Zezo» --- */
async function shareVerseImage(idx) {
  const rec = state.currentRec;
  const v = state.currentVerses[idx];
  if (!rec || !v) return;
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1080;
  const x = c.getContext('2d');
  const bg = { makhtuta: '#F5EDD8', layl: '#0B1035', asri: '#FAF6EF' }[state.theme] || '#F5EDD8';
  const ink = { makhtuta: '#3B2A1A', layl: '#F2F4FF', asri: '#1E1B16' }[state.theme] || '#3B2A1A';
  const acc = { makhtuta: '#A67C2E', layl: '#AEB6D6', asri: '#C96F3B' }[state.theme] || '#A67C2E';
  const vf = state.font === 'diwani' ? '"Gulzar"' : '"Amiri"'; // صورة البيت بنفس خط العرض — الديواني = Gulzar (مثل ديوان العرب)
  x.fillStyle = bg; x.fillRect(0, 0, 1080, 1080);
  x.strokeStyle = acc; x.lineWidth = 6; x.strokeRect(40, 40, 1000, 1000);
  x.strokeStyle = acc; x.lineWidth = 2; x.strokeRect(60, 60, 960, 960);
  x.fillStyle = acc; x.font = 'bold 54px ' + vf + ', serif'; x.textAlign = 'center';
  x.fillText('مختاراتي الشعرية', 540, 150);
  x.fillStyle = ink; x.font = '64px ' + vf + ', serif';
  const lines = (v.h1 + '\n' + v.h2).split('\n');
  let y = 470;
  for (const ln of lines) { x.fillText(ln, 540, y); y += 100; }
  x.fillStyle = acc; x.font = '44px ' + vf + ', serif';
  x.fillText(rec.poet + ' — ' + (rec.subtitle || rec.title), 540, y + 60);
  x.font = 'bold 52px ' + vf + ', serif';
  x.fillText('Abo Zezo', 540, 950);
  const fileName = 'verse-' + rec.code + '-' + (idx + 1) + '.png';
  // v1.2: معاينة أولاً (كما في النسخة السابقة) ثم حفظ حقيقي كإجراء أساسي
  // والمشاركة ثانوية فقط — لا شاشة مشاركة مباشرة بعد الآن.
  state.verseImg = { dataUrl: c.toDataURL('image/png'), fileName };
  const modal = $('#verse-img-modal');
  const img = $('#vim-img');
  if (modal && img) { img.src = state.verseImg.dataUrl; modal.classList.remove('hidden'); }
}
async function nativeSaveImage(fileName, base64) {
  const N = native();
  if (!N || !N.MukhtaratFolder || !N.MukhtaratFolder.saveImage) throw new Error('save image unavailable');
  return N.MukhtaratFolder.saveImage({ fileName, mimeType: 'image/png', base64 });
}
async function saveVerseImage() {
  const vi = state.verseImg;
  if (!vi) return;
  if (isNativeApp()) {
    // حفظ حقيقي بمنتقي حفظ النظام (SAF) — كالنسخة الاحتياطية في v1.1
    try {
      await nativeSaveImage(vi.fileName, vi.dataUrl.split(',')[1]);
      toast('حُفظت صورة البيت');
    } catch (e) {
      const msg = String((e && e.message) || e || '');
      toast(msg.includes('cancelled') ? 'أُلغي الحفظ' : 'تعذر حفظ صورة البيت');
    }
    return;
  }
  const a = document.createElement('a');
  a.href = vi.dataUrl; a.download = vi.fileName;
  document.body.appendChild(a); a.click(); a.remove();
  toast('حُفظت صورة البيت');
}
async function shareVerseImageFile() {
  const vi = state.verseImg;
  if (!vi) return;
  if (isNativeApp()) {
    try {
      await nativeSaveAndShare(vi.fileName, vi.dataUrl.split(',')[1]);
      toast('شارك صورة البيت');
    } catch (e) { toast('تعذر مشاركة صورة البيت'); }
    return;
  }
  try {
    if (navigator.share && navigator.canShare) {
      const blob = await (await fetch(vi.dataUrl)).blob();
      const file = new File([blob], vi.fileName, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
    }
  } catch (e) {}
  const a = document.createElement('a');
  a.href = vi.dataUrl; a.download = vi.fileName;
  document.body.appendChild(a); a.click(); a.remove();
  toast('حُفظت صورة البيت');
}

/* أحداث الصوت */
audio.addEventListener('loadedmetadata', () => {
  state.audioReady = true;
  state.audioFor = state.currentCode;
  const d = audio.duration;
  if (isFinite(d) && d > 0) {
    const tt = $('#t-total'); if (tt) tt.textContent = fmtTime(d);
    const sk = $('#seek'); if (sk) sk.max = Math.floor(d);
  }
  computeBoundaries();
});
/* v1.2: أيقونة التشغيل تعكس الحالة الحقيقية — تُقلب عند بدء التشغيل فعلاً
   لا عند الضغط؛ فلا تظهر ⏸ والمؤقت 0:00 بعد اليوم. */
audio.addEventListener('playing', () => { setPlayIcon('pause'); });
audio.addEventListener('pause', () => { setPlayIcon('play'); });
function audioErrorText(err) {
  const code = err ? err.code : 0;
  if (code === 2) return 'تعذّر تحميل الصوت — تحقق من الاتصال بالإنترنت ثم أعد المحاولة.';
  if (code === 3) return 'تعذّر تشغيل هذا الملف الصوتي (ملف تالف أو غير مكتمل).';
  if (code === 4) return 'صيغة ملف الصوت غير مدعومة على هذا الهاتف.';
  return 'لم يُعثر على ملف الصوت — اختر مجلد الصوتيات من الإعدادات، أو تحقق من الاتصال بالإنترنت ثم أعد المحاولة.';
}
audio.addEventListener('error', () => {
  const err = audio.error;
  if (err && err.code === 1) return; // MEDIA_ERR_ABORTED — تغيير المصدر أثناء التحميل، ليس خطأً حقيقياً
  // v1.4: سجّل آخر خطأ مع مصدره لتشخيص الإعدادات (حتى لا يُسمّى خطأ
  // شبكة/بث باسم «صيغة غير مدعومة» دون أن نعرف المصدر الحقيقي).
  state.lastAudioError = { code: err ? err.code : 0, text: audioErrorText(err), source: state.localAudio ? 'محلي' : 'بث' };
  renderFolderDiag();
  // ملف محلي تعذّر؟ جرّب البث مرة واحدة تلقائياً ثم أعد المحاولة بالضغط
  if (state.localAudio && !state.audioRetried && state.currentRec) {
    state.audioRetried = true;
    state.localAudio = false;
    audio.src = SITE_BASE + state.currentRec.audio;
    try { audio.load(); } catch (e) {}
    const n0 = $('#audio-note');
    if (n0) n0.innerHTML = ''; // امسح تلميح «ملف محلي» — لم يعد صحيحاً بعد التبديل إلى البث
    toast('تعذّر الملف المحلي — التبديل إلى البث من الإنترنت');
    return;
  }
  // v1.2: نص صادق يصف المشكلة الحقيقية مع زر إعادة محاولة — لا نص
  // «ارفع الصوتيات إلى الاستضافة» الخاطئ (الملفات مرفوعة أصلاً).
  const n = $('#audio-note');
  if (n) n.innerHTML = '<div class="audio-note">⚠️ ' + esc(audioErrorText(err)) + ' <button class="mini-btn" data-audio-retry>↻ إعادة المحاولة</button></div>';
});
audio.addEventListener('timeupdate', () => {
  const t = audio.currentTime || 0;
  const tc = $('#t-cur'); if (tc) tc.textContent = fmtTime(t);
  const sk = $('#seek'); if (sk) sk.value = Math.floor(t);
  // تكرار بيت واحد: إعادة البيت الحالي عند انتهائه
  if (state.repeatVerse && state.activeIdx >= 0) {
    const end = state.boundaries[state.activeIdx + 1] ?? verseDuration();
    if (t >= end) { try { audio.currentTime = state.boundaries[state.activeIdx] || 0; } catch (e) {} }
  }
  updateHighlight();
});
audio.addEventListener('ended', () => {
  // v1.4: الخلط مفعّل — نهاية التسجيل تفتح قصيدة عشوائية وتشغّلها
  if (state.shuffle) {
    const code = randomCode();
    if (code) {
      openPlayer(code).then(() => { try { audio.play(); } catch (e) {} });
      return;
    }
  }
  setPlayIcon('play');
  setActiveVerse(-1, false);
  state.resume = null; lsSet(RESUME_KEY, null);
});
/* ================= ديوان المتنبي ================= */
async function openDiwan() {
  await ensureMutanabbi();
  renderDiwan();
  showView('diwan');
}
function renderDiwan() {
  const q = norm($('#diwan-search').value);
  const list = $('#diwan-list');
  if (!state.mutanabbi) { list.innerHTML = '<p class="empty">تعذر تحميل الديوان.</p>'; return; }
  const rows = state.mutanabbi.poems.filter(p => !q || norm(p.matla).includes(q));
  if (!rows.length) { list.innerHTML = '<p class="empty">لا نتائج مطابقة للبحث.</p>'; return; }
  list.innerHTML = rows.map(p => {
    const cov = p.explained_count > 0
      ? `<span class="has-expl">شرح: ${p.explained_count} من ${p.verse_count}</span>`
      : 'بلا شرح';
    return `<div class="diwan-row" data-poem="${p.poem_id}">
      <div class="d-matla">${esc(p.matla)}</div>
      <div class="d-meta">${p.verse_count} بيتاً<br>${cov}</div>
    </div>`;
  }).join('');
}
function openDiwanPoem(poemId) {
  const p = state.mutanabbi.poems.find(x => x.poem_id === poemId);
  if (!p) return;
  const rec = state.catalog.recordings.find(r => r.poem_id === poemId);
  let html = `<div class="diwan-poem-head">
    <h3>${esc(p.matla)}</h3>
    <p class="view-sub">المتنبي • ${p.verse_count} بيتاً • شرح: ${p.explained_count} من ${p.verse_count} بيتاً</p>
    ${rec ? `<button class="listen-btn" data-listen="${rec.code}">▶ استمع إلى القصيدة — ${esc(rec.reciter)}</button>` : ''}
  </div>`;
  for (const v of p.verses) {
    html += `<div class="d-verse" data-verse="${v.verse_id}">${esc(v.h1)}<br>${esc(v.h2)}</div>`;
  }
  $('#diwan-poem-body').innerHTML = html;
  $('#diwan-poem-body').dataset.poem = poemId;
  showView('diwan-poem');
}
function toggleDiwanVerse(el) {
  const body = $('#diwan-poem-body');
  const poemId = Number(body.dataset.poem);
  const verseId = Number(el.dataset.verse);
  const p = state.mutanabbi.poems.find(x => x.poem_id === poemId);
  const v = p ? p.verses.find(x => x.verse_id === verseId) : null;
  if (!v) return;
  const next = el.nextElementSibling;
  // إن كانت الستارة مفتوحة على هذا البيت: إغلاقها
  if (next && next.classList.contains('d-expl') && el.classList.contains('open')) {
    next.remove(); el.classList.remove('open'); return;
  }
  // إغلاق أي ستارة أخرى مفتوحة
  $$('.d-expl', body).forEach(d => d.remove());
  $$('.d-verse.open', body).forEach(d => d.classList.remove('open'));
  const e = v.expl;
  const curtain = document.createElement('div');
  curtain.className = 'd-expl';
  curtain.innerHTML = e
    ? `<div class="expl-text">${explHtml(e.text)}</div>
       <span class="expl-type">${e.type === 'متصل' ? 'شرح متصل — الوساطة بين المتنبي وخصومه' : 'شرح قصير'}</span>`
    : `<div class="expl-text expl-none">الشرح قيد الإعداد</div>`;
  el.after(curtain);
  el.classList.add('open');
}

/* ================= الإعدادات ================= */
function renderSettings() {
  const ub = $('#update-block'); // v1.8: بطاقة فحص التحديث داخل «الدعم»
  if (ub) ub.innerHTML = updateBlockHtml();
  $('#theme-list').innerHTML = Object.entries(THEMES).map(([key, t]) => `
    <button class="theme-card ${state.theme === key ? 'on' : ''}" data-theme="${key}">
      <span class="swatches">${t.colors.map(c => `<span class="sw" style="background:${c}"></span>`).join('')}</span>
      <span><span class="t-name">${t.name}</span><br><span class="t-desc">${t.desc}</span></span>
    </button>`).join('');
  $('#font-list').innerHTML = FONTS.map(f =>
    `<button class="glass-btn ${state.font === f.id ? 'on' : ''}" data-font="${f.id}">${f.name}</button>`).join('');
  $('#font-size-list').innerHTML = FONT_SIZES.map(f =>
    `<button class="glass-btn ${state.fontSize === f.id ? 'on' : ''}" data-size="${f.id}">${f.name}</button>`).join('');
  $('#speed-list').innerHTML = SPEEDS.map(s =>
    `<button class="glass-btn ${state.speed === s ? 'on' : ''}" data-speed="${s}">${s}×</button>`).join('');
  renderSleepChips();
  const nameInput = $('#account-name');
  if (nameInput && document.activeElement !== nameInput) nameInput.value = state.account.name || '';
  const img = $('#account-photo-img');
  const fb = $('#account-photo-fallback');
  if (state.account.photo) { img.src = state.account.photo; img.style.display = 'block'; if (fb) fb.style.display = 'none'; }
  else { img.src = 'founder.jpg'; if (fb) fb.style.display = 'none'; }
}
/* ================= فحص التحديث (v1.8 — منقول من «دواجني» v1.5–v1.7) =================
   الزر داخل بطاقة «الدعم» في الإعدادات (updateBlockHtml)، وبجانبه رقم النسخة
   المثبتة. version.json على GitHub Pages:
   {versionCode, versionName, apkUrl, notes, mandatory} — وmandatory منطقي
   يفترض false إن غاب. قبل v1.8 لم يكن في التطبيق أي كود لفحص التحديثات أصلاً.
   - فحص تلقائي عند الإطلاق إن كان هناك إنترنت، وعند عودة الاتصال (online) —
     مرة واحدة لكل تشغيل، دون إزعاج؛ الصامت لا يظهر شيئاً إن لم يوجد تحديث.
   - إلزامي (mandatory: true): تنبيه بلا زر تجاهل ولا «لاحقاً»، ولا يُغلق
     بالخلفية ولا بزر الرجوع، ويظهر مجدداً عند كل تشغيل حتى يُحدَّث التطبيق.
   - اختياري: تنبيه فيه «تجاهل» / «لاحقاً»؛ تجاهل نسخة يُحفَظ في
     state.ignoredUpdate (ضمن التفضيلات) فلا ينبّه لتلك النسخة مجدداً، لكن
     نسخة أحدث تنبّه من جديد. الفحص اليدوي يعرض النتيجة دائماً حتى للنسخة
     المُتجاهَلة.
   - عند تعذّر الوصول (لا إنترنت، 404، JSON غير صالح) تكون النتيجة «تعذّر
     الوصول إلى خادم التحديثات» — ولا يُقال أبداً «لا يوجد تحديث» عند فشل
     الاتصال. حتى نشر version.json على GitHub Pages يظهر الفحص «تعذّر الوصول»
     بصدق، وهذا متوقع.
   - التنزيل رابط مباشر (anchor target=_blank) — نفس آلية زر «تنزيل دليل
     الاستخدام»؛ لا يوجد في MukhtaratFolder نية ACTION_VIEW خارجية كما في
     دواجني، والرابط هو apkUrl من version.json نفسه. */
const APP_VERSION_CODE = 10;
const APP_VERSION_NAME = '1.9';
const UPDATE_URL = 'https://mahmoudshawky2026.github.io/mukhtarat-shi3riya/version.json';
const UPDATE_TIMEOUT_MS = 8000;
let updateState = { status: 'idle', remote: null }; // idle|checking|uptodate|available|unreachable
let updateAutoChecked = false; // الفحص التلقائي مرة واحدة لكل تشغيل
let updateSheetLocked = false; // نافذة التحديث الإلزامي لا تُغلق إلا بالتحديث
function fetchWithTimeout(url, ms) {
  return new Promise((resolve, reject) => {
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; reject(new Error('timeout')); } }, ms);
    fetch(url, { cache: 'no-store' }).then(r => {
      if (!done) { done = true; clearTimeout(t); resolve(r); }
    }, e => { if (!done) { done = true; clearTimeout(t); reject(e); } });
  });
}
function parseUpdateInfo(j) {
  if (!j || typeof j !== 'object') return null;
  const vc = +j.versionCode;
  if (!vc || vc <= 0 || isNaN(vc)) return null;
  return {
    versionCode: vc,
    versionName: String(j.versionName || ('v' + vc)),
    apkUrl: String(j.apkUrl || ''),
    notes: String(j.notes || ''),
    mandatory: j.mandatory === true // يفترض false إن غاب الحقل
  };
}
function isUpdateIgnored(info) {
  return !!info && typeof state.ignoredUpdate === 'number' && state.ignoredUpdate >= info.versionCode;
}
async function checkForUpdate(opts) {
  opts = opts || {};
  const manual = !!opts.manual;
  updateState = { status: 'checking', remote: updateState.remote };
  if (manual) renderSettings();
  try {
    const r = await fetchWithTimeout(UPDATE_URL, UPDATE_TIMEOUT_MS);
    if (!r || !r.ok) throw new Error('http-' + (r && r.status));
    const info = parseUpdateInfo(await r.json());
    if (!info) throw new Error('bad-json');
    updateState = { status: info.versionCode > APP_VERSION_CODE ? 'available' : 'uptodate', remote: info };
  } catch (e) {
    updateState = { status: 'unreachable', remote: null };
  }
  // أظهر النتيجة في بطاقة الدعم إن كانت الإعدادات مفتوحة (يدوياً أو تلقائياً)
  const settingsOpen = (document.querySelector('.view.active') || {}).id === 'view-settings';
  if (manual || settingsOpen) renderSettings();
  maybeShowUpdateAlert(manual);
  return updateState;
}
function maybeAutoCheckUpdate() {
  if (updateAutoChecked) return;
  let online = true;
  try { online = navigator.onLine !== false; } catch (e) {}
  if (!online) return; // دون إنترنت: ينتظر حدث online
  updateAutoChecked = true;
  checkForUpdate({ manual: false });
}
function maybeShowUpdateAlert(manual) {
  if (updateState.status !== 'available' || !updateState.remote) return;
  const info = updateState.remote;
  if (!manual && !info.mandatory && isUpdateIgnored(info)) return; // متجاهَلة: لا تنبيه تلقائي
  showUpdateAlert(info);
}
function showUpdateAlert(info) {
  const mand = !!info.mandatory;
  const notes = info.notes ? `<p style="margin:8px 0 0">${esc(info.notes)}</p>` : '';
  const dl = info.apkUrl
    ? `<div style="margin-top:14px"><a class="flat-btn" href="${esc(info.apkUrl)}" target="_blank" rel="noopener">⬇️ تنزيل التحديث</a></div>`
    : `<p style="margin:8px 0 0">رابط التنزيل غير متوفر في ملف التحديث.</p>`;
  const body = $('#update-modal-body');
  if (!body) return;
  body.innerHTML = `<h3>${mand ? '⬆️ تحديث إلزامي متوفر' : '⬆️ يتوفر تحديث جديد'}</h3>`
    + `<p style="margin:8px 0 0">النسخة الجديدة: <b dir="ltr">${esc(info.versionName)}</b> — وأنت على النسخة <b dir="ltr">${APP_VERSION_NAME}</b>.</p>`
    + notes
    + (mand ? '<p style="margin:8px 0 0"><b>هذا التحديث إلزامي — لن يختفي التنبيه حتى تُحدِّث التطبيق.</b></p>' : '')
    + dl
    + (mand ? ''
      : '<div style="margin-top:8px"><button class="flat-btn" data-action="ignore-update">تجاهل هذه النسخة</button></div>'
      + '<div style="margin-top:8px"><button class="flat-btn" data-action="update-later">لاحقاً</button></div>');
  $('#update-modal').classList.remove('hidden');
  updateSheetLocked = mand; // الإلزامي فقط: يُقفل النافذة حتى التحديث
}
function closeUpdateAlert() {
  const m = $('#update-modal');
  if (m) m.classList.add('hidden');
  updateSheetLocked = false;
}
function ignoreUpdateVersion() {
  const info = updateState.remote;
  if (info) { state.ignoredUpdate = info.versionCode; savePrefs(); }
  closeUpdateAlert();
  showAppToast('تم تجاهل هذه النسخة — سننبّهك عند صدور نسخة أحدث');
}
function updateBlockHtml() {
  const s = updateState.status;
  let line = '';
  if (s === 'checking') line = '<p class="hint" style="margin:8px 0 0">جارٍ التحقق من وجود تحديث…</p>';
  else if (s === 'uptodate') line = `<p class="hint" style="margin:8px 0 0">✓ لديك أحدث نسخة (${APP_VERSION_NAME})</p>`;
  else if (s === 'available' && updateState.remote) {
    const info = updateState.remote;
    const ignored = !info.mandatory && isUpdateIgnored(info);
    line = `<p style="margin:8px 0 0">يتوفر تحديث: <b dir="ltr">${esc(info.versionName)}</b>`
      + (info.mandatory ? ' <b>إلزامي</b>' : '')
      + (ignored ? ' <span class="hint">(تم تجاهلها)</span>' : '') + '</p>'
      + (info.notes ? `<p class="hint" style="margin:4px 0 0">${esc(info.notes)}</p>` : '')
      + (info.apkUrl ? `<div style="margin-top:10px"><a class="glass-btn link-btn" href="${esc(info.apkUrl)}" target="_blank" rel="noopener">⬇️ تنزيل التحديث</a></div>` : '')
      + ((!info.mandatory && !ignored) ? '<div style="margin-top:8px"><button class="glass-btn" data-action="ignore-update">تجاهل هذه النسخة</button></div>' : '');
  } else if (s === 'unreachable') line = '<p class="hint" style="margin:8px 0 0">تعذّر الوصول إلى خادم التحديثات — تحقق من الاتصال وحاول لاحقاً.</p>';
  return '<div class="update-block"><div class="update-head"><span>⬆️ تحديث التطبيق</span> <b dir="ltr">v' + APP_VERSION_NAME + '</b></div>'
    + `<p class="hint" style="margin:6px 0 0">النسخة الحالية المثبتة: <b dir="ltr">${APP_VERSION_NAME}</b> (كود ${APP_VERSION_CODE})</p>`
    + line
    + `<div style="margin-top:10px"><button class="glass-btn" id="checkUpdateBtn" data-action="check-update"${s === 'checking' ? ' disabled' : ''}>🔄 التحقق من وجود تحديث</button></div></div>`;
}
function resetUpdateCheck() {
  updateState = { status: 'idle', remote: null };
  updateAutoChecked = false;
  updateSheetLocked = false;
  closeUpdateAlert();
}
function downloadFile(name, content, type) {
  const blob = new Blob([content], { type: type || 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function saveBackup() {
  const data = {
    app: 'مختاراتي الشعرية', version: 1,
    prefs: lsGet(PREFS_KEY, {}),
    favorites: Array.from(state.favorites),
    playlists: state.playlists,
    timings: state.timings,
    resume: state.resume,
  };
  const text = JSON.stringify(data, null, 2);
  if (isNativeApp()) {
    // v1.1: حفظ حقيقي بمنتقي النظام — لا شاشة مشاركة إطلاقاً
    try {
      await nativeSaveDocument('mukhtarat-backup.json', text);
      toast('حُفظت النسخة الاحتياطية');
    } catch (e) {
      const msg = String((e && e.message) || e || '');
      toast(msg.includes('cancelled') ? 'أُلغي الحفظ' : 'تعذر حفظ النسخة الاحتياطية');
    }
    return;
  }
  downloadFile('mukhtarat-backup.json', text);
  toast('حُفظت النسخة الاحتياطية');
}
function restoreBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.prefs) { lsSet(PREFS_KEY, data.prefs); }
      if (Array.isArray(data.favorites)) lsSet(FAVS_KEY, data.favorites);
      if (Array.isArray(data.playlists)) lsSet(PLAYLISTS_KEY, data.playlists);
      if (data.timings && typeof data.timings === 'object') lsSet(TIMINGS_KEY, data.timings);
      if (data.resume !== undefined) lsSet(RESUME_KEY, data.resume);
      loadPrefs();
      loadTimings();
      applyTheme(state.theme); applyFont(state.font); applyFontSize(state.fontSize); applySpeed(state.speed);
      renderSettings(); renderHome();
      toast('تمت استعادة النسخة الاحتياطية');
    } catch (e) { toast('ملف النسخة غير صالح'); }
  };
  reader.readAsText(file);
}
function downloadAll() {
  if (!state.catalog) return;
  const status = $('#download-all-status');
  const recs = state.catalog.recordings;
  if (isNativeApp()) {
    // في الـ APK: تنزيل فعلي إلى بيانات التطبيق ليُشغَّل محلياً دون إنترنت
    (async () => {
      let done = 0, ok = 0, failed = 0, pubOk = 0;
      // v1.6: لا منتقي هنا — كل ملف يُنسخ إلى MediaStore بعد تنزيله؛
      // الفشل في النسخ لا يمنع التنزيل الخاص ولا يُخفى في سطر الحالة.
      await ensureAudioDir();
      for (const r of recs) {
        if (state.localFolder.enabled && state.localFolder.codes.includes(r.code)) { ok++; pubOk++; }
        else if (await hasGoodCopy(r)) { ok++; if (await saveToMediaStore(r)) pubOk++; }
        else {
          try {
            await native().Filesystem.downloadFile({ path: 'audio/' + r.audio, directory: native().Directory.Data, url: SITE_BASE + r.audio });
            if (await hasGoodCopy(r)) { ok++; if (await saveToMediaStore(r)) pubOk++; } else failed++;
          } catch (err) { failed++; }
        }
        done++;
        if (status) status.textContent = 'جارٍ تنزيل المقاطع… (' + done + '/' + recs.length + ')';
      }
      // v1.2: عدد صادق — لا «اكتمل 64» عندما فشل التنزيل كله بصمت (كان
      // الـ catch فارغاً في v1.0/v1.1 فيُعلن الاكتمال دون ملف واحد)
      if (status) status.textContent = failed === 0
        ? 'اكتمل تنزيل ' + recs.length + ' تسجيلاً.' + (pubOk === recs.length ? ' حُفظت في مجلدك.' : ' ' + (recs.length - pubOk) + ' منها في مخزن التطبيق الخاص فقط — تعذّر حفظها في المجلد العام.')
        : 'نُزّل ' + ok + ' تسجيلاً، وتعذّر ' + failed + ' — تحقق من الاتصال ثم أعد المحاولة.';
      toast(failed === 0 ? 'اكتمل تحميل الكل' : 'تعذّر تنزيل ' + failed + ' تسجيلاً');
    })();
    return;
  }
  let i = 0;
  if (status) status.textContent = 'جارٍ تنزيل المقاطع… (0/' + recs.length + ')';
  const step = () => {
    if (i >= recs.length) {
      if (status) status.textContent = 'اكتمل تنزيل ' + recs.length + ' تسجيلاً.';
      toast('اكتمل تحميل الكل'); return;
    }
    const r = recs[i];
    const a = document.createElement('a');
    a.href = r.audio; a.download = r.audio;
    document.body.appendChild(a); a.click(); a.remove();
    i++;
    if (status) status.textContent = 'جارٍ تنزيل المقاطع… (' + i + '/' + recs.length + ')';
    setTimeout(step, 500);
  };
  step();
}

/* ================= بدء التشغيل ================= */
let initDone = false;
async function init() {
  if (initDone) return;
  initDone = true;
  loadPrefs();
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-font', state.font);
  document.documentElement.setAttribute('data-fontsize', state.fontSize);
  try { audio.playbackRate = Number(state.speed); } catch (e) {}
  renderSettings();
  try {
    state.catalog = await loadJSON('data/catalog.json');
    state.poems = await loadJSON('data/poems.json');
  } catch (e) {
    $('#home-groups').innerHTML = '<p class="empty">تعذر تحميل بيانات التطبيق. تأكد من وجود مجلد data بجانب index.html.</p>';
    return;
  }
  // v1.6: توقيتات الأبيات المسموعة الحقيقية من ملف أبو زيزو — تُقرأ
  // منفصلة عن معايرات المستخدم (state.timings) فلا تُمحى بزر المسح.
  try { state.realTimings = await loadJSON('data/timings.json'); } catch (e) { state.realTimings = {}; }
  state.bundledTimings = {};
  loadTimings();
  renderLocalFolderStatus();
  restoreNativeFolder(); // APK: استعد قائمة ملفات المجلد المحفوظ (دون انتظار)
  renderHome();

  // v1.1: تأكيد ظهور شاشة البداية — أعد التمرير للأعلى بعد الإقلاع حتى لا
  // تبدأ الصفحة من موضع منزاح (WebView قديم) يخفي الشاشة عن العين.
  try { window.scrollTo(0, 0); } catch (e) {}
  const sp = $('#splash'); if (sp) sp.classList.remove('gone');
  $('#splash-enter').addEventListener('click', () => { $('#splash').classList.add('gone'); maybeAutoCheckUpdate(); });
  // v1.2: النقر في أي مكان على شاشة البداية يغلقها (مثل معاينة الويب)
  if (sp) sp.addEventListener('click', () => { sp.classList.add('gone'); maybeAutoCheckUpdate(); });
  // v1.2: معاينة صورة البيت — إغلاق، حفظ حقيقي، مشاركة (ثانوية)
  const vim = $('#verse-img-modal');
  if (vim) {
    $('#vim-close').addEventListener('click', () => vim.classList.add('hidden'));
    $('#vim-save').addEventListener('click', saveVerseImage);
    $('#vim-share').addEventListener('click', shareVerseImageFile);
    vim.addEventListener('click', e => { if (e.target === vim) vim.classList.add('hidden'); });
  }
  $('#home-search').addEventListener('input', renderHomeRows);
  $('#diwan-search').addEventListener('input', renderDiwan);
  $('#home-groups').addEventListener('click', e => {
    const fav = e.target.closest('[data-fav]');
    if (fav) { toggleFav(fav.dataset.fav); return; }
    const btn = e.target.closest('[data-play]');
    const row = e.target.closest('.rec-row');
    const code = btn ? btn.dataset.play : (row ? row.dataset.code : null);
    if (code) openPlayer(code);
  });
  $('#daily-card').addEventListener('click', e => {
    const b = e.target.closest('[data-play]');
    if (b) openPlayer(b.dataset.play);
  });
  $('#resume-card').addEventListener('click', e => {
    const b = e.target.closest('[data-resume]');
    if (b) {
      const r = state.resume;
      openPlayer(b.dataset.resume, r ? r.time : 0);
    }
  });
  $('#favs-section').addEventListener('click', e => {
    const fav = e.target.closest('[data-fav]');
    if (fav) { toggleFav(fav.dataset.fav); return; }
    const btn = e.target.closest('[data-play]');
    const row = e.target.closest('.rec-row');
    const code = btn ? btn.dataset.play : (row ? row.dataset.code : null);
    if (code) openPlayer(code);
  });
  $('#playlists-section').addEventListener('click', e => {
    if (e.target.closest('#new-pl-add')) {
      const inp = $('#new-pl-name');
      const name = (inp.value || '').trim();
      if (!name) { toast('اكتب اسم القائمة أولاً'); return; }
      state.playlists.push({ name, codes: [] });
      savePrefs(); renderHomeSections();
      return;
    }
    const del = e.target.closest('[data-pl-del]');
    if (del) {
      state.playlists.splice(Number(del.dataset.plDel), 1);
      savePrefs(); renderHomeSections(); return;
    }
    const play = e.target.closest('[data-pl-play]');
    if (play) {
      const pl = state.playlists[Number(play.dataset.plPlay)];
      if (pl && pl.codes.length) openPlayer(pl.codes[0]);
      else toast('القائمة فارغة — أضف تسجيلات من المشغّل');
    }
  });
  $$('.nav-btn').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.nav === 'diwan') openDiwan();
    else showView(b.dataset.nav);
  }));
  $$('[data-back]').forEach(b => b.addEventListener('click', () => {
    showView(b.dataset.back === 'diwan' ? 'diwan' : 'home');
  }));
  $('#diwan-list').addEventListener('click', e => {
    const row = e.target.closest('.diwan-row');
    if (row) openDiwanPoem(Number(row.dataset.poem));
  });
  $('#diwan-poem-body').addEventListener('click', e => {
    const b = e.target.closest('[data-listen]');
    if (b) { openPlayer(b.dataset.listen); return; }
    const v = e.target.closest('.d-verse');
    if (v) toggleDiwanVerse(v);
  });
  $('#theme-list').addEventListener('click', e => {
    const card = e.target.closest('.theme-card');
    if (card) { applyTheme(card.dataset.theme); renderSettings(); }
  });
  $('#font-list').addEventListener('click', e => {
    const b = e.target.closest('[data-font]');
    if (b) { applyFont(b.dataset.font); renderSettings(); }
  });
  $('#font-size-list').addEventListener('click', e => {
    const b = e.target.closest('[data-size]');
    if (b) { applyFontSize(b.dataset.size); renderSettings(); }
  });
  $('#speed-list').addEventListener('click', e => {
    const b = e.target.closest('[data-speed]');
    if (b) applySpeed(b.dataset.speed);
  });
  $('#sleep-list').addEventListener('click', e => {
    const b = e.target.closest('[data-sleep]');
    if (b) applySleep(b.dataset.sleep);
  });
  $('#account-name').addEventListener('change', e => {
    state.account.name = (e.target.value || '').trim() || 'Abo Zezo';
    savePrefs();
  });
  $('#account-photo-input').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { state.account.photo = r.result; savePrefs(); renderSettings(); };
    r.readAsDataURL(f);
  });
  $('#backup-save').addEventListener('click', saveBackup);
  $('#backup-restore').addEventListener('click', () => $('#backup-file').click());
  $('#backup-file').addEventListener('change', e => {
    if (e.target.files && e.target.files[0]) restoreBackup(e.target.files[0]);
    e.target.value = '';
  });
  $('#download-all').addEventListener('click', downloadAll);
  $('#local-folder-pick').addEventListener('click', () => {
    if (isNativeApp()) pickLocalFolderNative();
    else $('#local-folder-input').click();
  });
  $('#local-folder-input').addEventListener('change', e => {
    const files = e.target.files;
    if (!files || !files.length) return;
    const first = files[0];
    const rel = first.webkitRelativePath || '';
    const folderName = rel ? rel.split('/')[0] : 'مجلد مختار';
    const n = setLocalFolderFromFiles(files, folderName);
    toast(n ? `اختير المجلد — ${n} ملفاً مطابقاً` : 'المجلد لا يحوي ملفات mp3 مطابقة');
    e.target.value = '';
  });
  $('#local-folder-clear').addEventListener('click', clearLocalFolder);
  $('#timings-clear').addEventListener('click', () => {
    state.timings = {}; saveTimings();
    if (state.currentRec) { computeBoundaries(); renderPlayer(); }
    toast('مُسحت التوقيتات المضبوطة يدوياً');
  });
  $('#modal-close').addEventListener('click', () => $('#expl-modal').classList.add('hidden'));
  $('#expl-modal').addEventListener('click', e => {
    if (e.target.id === 'expl-modal') $('#expl-modal').classList.add('hidden');
  });
  wireTopIcoTips();
  // حفظ موضع الاستماع دورياً أثناء التشغيل
  setInterval(() => { if (state.currentRec && !audio.paused) saveResume(); }, 5000);
}

/* تلميح الضغط المطوّل على رموز الشريط العلوي (v1.1): ضغطة مطوّلة ~0.55ث
   تُظهر فقاعة صغيرة بنص الوظيفة تحت الرمز، وتختفي عند رفع الإصبع. */
let icoTipTimer = null;
function hideIcoTip() {
  if (icoTipTimer) { clearTimeout(icoTipTimer); icoTipTimer = null; }
  const t = document.getElementById('ico-tip');
  if (t) t.classList.add('hidden');
}
function wireTopIcoTips() {
  let tip = document.getElementById('ico-tip');
  if (!tip) {
    tip = document.createElement('div');
    tip.id = 'ico-tip'; tip.className = 'ico-tip hidden';
    document.body.appendChild(tip);
  }
  document.addEventListener('pointerdown', e => {
    const ico = e.target && e.target.closest ? e.target.closest('.top-ico') : null;
    hideIcoTip();
    if (!ico || !ico.dataset.tip) return;
    icoTipTimer = setTimeout(() => {
      tip.textContent = ico.dataset.tip;
      tip.classList.remove('hidden');
      const r = ico.getBoundingClientRect();
      const tw = tip.offsetWidth || 90, th = tip.offsetHeight || 28;
      let left = r.left + r.width / 2 - tw / 2;
      left = Math.max(8, Math.min(left, window.innerWidth - tw - 8));
      tip.style.left = left + 'px';
      tip.style.top = Math.min(r.bottom + 6, window.innerHeight - th - 8) + 'px';
    }, 550);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => document.addEventListener(ev, hideIcoTip));
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.top-ico')) hideIcoTip(); }, true);
  document.addEventListener('scroll', hideIcoTip, true);
  // v1.8: فحص التحديث — أزرار بطاقة الدعم (تُعاد كتابتها مع كل renderSettings)
  // ونافذة التنبيه (محتواها ديناميكي)، بتفويض النقر لا بربط مباشر.
  const updModal = $('#update-modal');
  if (updModal) {
    updModal.addEventListener('click', e => {
      if (e.target === updModal) { if (!updateSheetLocked) closeUpdateAlert(); return; }
      const b = e.target.closest('[data-action]');
      if (!b) return;
      if (b.dataset.action === 'ignore-update') ignoreUpdateVersion();
      else if (b.dataset.action === 'update-later') closeUpdateAlert();
    });
  }
  const settingsView = $('#view-settings');
  if (settingsView) {
    settingsView.addEventListener('click', e => {
      const b = e.target.closest('[data-action]');
      if (!b) return;
      if (b.dataset.action === 'check-update') checkForUpdate({ manual: true });
      else if (b.dataset.action === 'ignore-update') ignoreUpdateVersion();
    });
  }
  window.addEventListener('online', maybeAutoCheckUpdate); // v1.8: عودة الاتصال تفعّل الفحص التلقائي (مرة واحدة لكل تشغيل)
  maybeAutoCheckUpdate(); // v1.8: الفحص التلقائي عند الإطلاق
}

document.addEventListener('DOMContentLoaded', init);
// jsdom / بيئات الاختبار: قد لا يُطلق DOMContentLoaded بالشكل المعتاد
if (document.readyState !== 'loading') init();
// v1.8: مقبض اختبار لفحص التحديث (على نمط __mukhtaratState) — قراءة
// واستدعاء للاختبارات فقط، لا يُستعمل داخل التطبيق نفسه.
window.__mukhtaratUpdate = {
  APP_VERSION_CODE, APP_VERSION_NAME, UPDATE_URL, UPDATE_TIMEOUT_MS,
  checkForUpdate, maybeAutoCheckUpdate, maybeShowUpdateAlert, showUpdateAlert,
  closeUpdateAlert, ignoreUpdateVersion, isUpdateIgnored, parseUpdateInfo,
  updateBlockHtml, resetUpdateCheck,
  getUpdateState: () => updateState,
  isUpdateAutoChecked: () => updateAutoChecked,
  isUpdateSheetLocked: () => updateSheetLocked,
};
