/* «مختاراتي الشعرية» — التصميم النهائي المعتمد (نسخة GitHub) */
'use strict';

const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

const THEMES = {
  makhtuta: { name: 'المخطوطة', desc: 'ورق عاجي وحبر بني وذهب برونزي — كأنك تفتح ديواناً مخطوطاً', colors: ['#F5EDD8', '#3B2A1A', '#A67C2E'] },
  layl:     { name: 'الليل',     desc: 'سماء كحلية وقمر — استماع ليلي هادئ', colors: ['#0B1035', '#151B4D', '#AEB6D6'] },
  asri:     { name: 'عصري',     desc: 'أبيض دافئ وفحمي مع تراكوتا — حديث وبسيط', colors: ['#FAF6EF', '#1E1B16', '#C96F3B'] },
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

const state = {
  catalog: null, poems: null, mutanabbi: null, mutanabbiLoaded: false,
  theme: 'makhtuta', font: 'amiri', fontSize: 'medium', speed: '1', sleepMin: 0,
  account: { name: 'Abo Zezo', photo: '' },
  favorites: new Set(), playlists: [], resume: null,
  currentCode: null, currentRec: null, currentVerses: [],
  boundaries: [], activeIdx: -1, explMode: 'text', // 'text' | 'expl'
  curtainVerseIdx: -1, queueOpen: false, repeatVerse: false,
  audioReady: false, pendingSeek: null, sleepTimer: null,
};

const audio = $('#audio');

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

/* ================= التفضيلات ================= */
function loadPrefs() {
  const p = lsGet(PREFS_KEY, {}) || {};
  state.theme = THEMES[p.theme] ? p.theme : 'makhtuta';
  state.font = FONTS.some(f => f.id === p.font) ? p.font : 'amiri';
  state.fontSize = FONT_SIZES.some(f => f.id === p.fontSize) ? p.fontSize : 'medium';
  state.speed = SPEEDS.includes(String(p.speed)) ? String(p.speed) : '1';
  state.sleepMin = Number(p.sleepMin) || 0;
  if (p.account) state.account = { name: p.account.name || 'Abo Zezo', photo: p.account.photo || '' };
  state.favorites = new Set(lsGet(FAVS_KEY, []) || []);
  state.playlists = lsGet(PLAYLISTS_KEY, []) || [];
  state.resume = lsGet(RESUME_KEY, null);
}
function savePrefs() {
  lsSet(PREFS_KEY, {
    theme: state.theme, font: state.font, fontSize: state.fontSize,
    speed: state.speed, sleepMin: state.sleepMin, account: state.account,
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
  if (name !== 'player') pauseAudio();
  if (name === 'home') renderHomeSections(); // تحديث بطاقة الاستئناف والمفضلة والقوائم
  window.scrollTo(0, 0);
}
function pauseAudio() {
  try { if (!audio.paused) audio.pause(); } catch (e) {}
  const btn = $('#btn-play'); if (btn) btn.textContent = '▶';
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
    <button class="glass-btn" data-play="${d.code}">▶ استمع الآن</button>
  </div>` : '';
  // استئناف الاستماع
  const r = state.resume;
  const rec = r ? recByCode(r.code) : null;
  $('#resume-card').innerHTML = (rec && r.time > 5) ? `<div class="hero-card">
    <div class="hc-label">↩ استئناف الاستماع</div>
    <div class="hc-title">${esc(rec.title)}</div>
    <div class="hc-sub">توقفت عند ${fmtTime(r.time)} من ${esc(rec.duration)}</div>
    <button class="glass-btn" data-resume="${rec.code}">▶ أكمل من حيث توقفت</button>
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
      <button class="glass-btn" id="new-pl-add">＋ إنشاء</button>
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
async function ensureMutanabbi() {
  if (state.mutanabbiLoaded) return;
  try {
    state.mutanabbi = await loadJSON('data/mutanabbi.json');
    state.mutanabbiLoaded = true;
  } catch (e) { state.mutanabbiLoaded = false; }
}
function explFor(poemId, verseId) {
  if (!state.mutanabbiLoaded || !state.mutanabbi) return null;
  const p = state.mutanabbi.poems.find(x => x.poem_id === poemId);
  if (!p) return null;
  const v = p.verses.find(x => x.verse_id === verseId);
  return v ? (v.expl || null) : null;
}

/* --- التظليل التقديري للبيت المقروء ---
   لا توجد طوابع زمنية لكل بيت، فيُوزَّع زمن التسجيل على الأبيات تناسبياً مع
   طول كل بيت (عدد حروف الشطرين). التظليل تقديري وليس مزامنة دقيقة.
   في ثيم «عصري» لا تظليل — البيت يتحرك إلى منتصف الإطار تلقائياً. */
function verseDuration() {
  const d = audio.duration;
  if (isFinite(d) && d > 0) return d;
  return state.currentRec ? state.currentRec.duration_sec : 0;
}
function computeBoundaries() {
  const D = verseDuration();
  const vs = state.currentVerses;
  if (!D || !vs.length) { state.boundaries = []; return; }
  const weights = vs.map(v => Math.max(1, (v.h1 + v.h2).length));
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  state.boundaries = weights.map(w => {
    const start = D * acc / total;
    acc += w;
    return start;
  });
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
}
function saveResume() {
  if (!state.currentRec) return;
  const t = audio.currentTime || 0;
  if (t > 5 && t < (verseDuration() - 5 || 0)) state.resume = { code: state.currentCode, time: Math.floor(t) };
  else if (t >= (verseDuration() - 5 || 0) && verseDuration() > 0) state.resume = null;
  lsSet(RESUME_KEY, state.resume);
}

/* --- ستارة الشرح (بيت واحد + السابق/التالي) --- */
function curtainHtml(idx) {
  const rec = state.currentRec;
  const v = state.currentVerses[idx];
  if (!v) return '';
  const e = explFor(rec.poem_id, v.verse_id);
  return `<div class="curtain-head">
      <span>شرح البيت ${idx + 1} من ${state.currentVerses.length}</span>
      <button class="curtain-close" data-curtain-close aria-label="إغلاق">✕</button>
    </div>
    <div class="curtain-body">
      <div class="curtain-verse">${esc(v.h1)}<br>${esc(v.h2)}</div>
      ${e ? `<div class="curtain-expl">${esc(e.text)}</div>
             <span class="curtain-type">${e.type === 'متصل' ? 'شرح متصل — الوساطة بين المتنبي وخصومه' : 'شرح قصير'}</span>`
          : `<div class="curtain-expl expl-none">الشرح قيد الإعداد</div>`}
    </div>
    <div class="curtain-nav">
      <button class="glass-btn" data-curtain-prev ${idx <= 0 ? 'disabled' : ''}>‹ البيت السابق</button>
      <button class="glass-btn" data-curtain-next ${idx >= state.currentVerses.length - 1 ? 'disabled' : ''}>البيت التالي ›</button>
    </div>`;
}
function openCurtain(idx) {
  if (idx < 0 || idx >= state.currentVerses.length) return;
  state.curtainVerseIdx = idx;
  state.explMode = 'expl';
  pauseAudio();
  const c = $('#expl-curtain');
  if (c) { c.innerHTML = curtainHtml(idx); c.classList.remove('hidden'); }
  $$('#player-tabs .glass-btn').forEach(b => b.classList.toggle('on', b.dataset.ptab === 'expl'));
}
function closeCurtain() {
  state.explMode = 'text';
  const c = $('#expl-curtain');
  if (c) c.classList.add('hidden');
  $$('#player-tabs .glass-btn').forEach(b => b.classList.toggle('on', b.dataset.ptab === 'text'));
  if (state.curtainVerseIdx >= 0) setActiveVerse(state.curtainVerseIdx, true);
}

/* --- رسم المشغّل --- */
function renderPlayer() {
  const body = $('#player-body');
  const rec = state.currentRec;
  if (!body || !rec) return;
  const fav = isFav(rec.code);
  const hintText = state.theme === 'asri'
    ? 'البيت يتحرك إلى منتصف الإطار تلقائياً أثناء الاستماع — اضغط أي بيت للانتقال إليه في التسجيل.'
    : 'التظليل يتبع البيت المقروء تلقائياً (تقديري حسب زمن التشغيل) — اضغط أي بيت للانتقال إليه في التسجيل.';
  body.innerHTML = `
    <div class="player-card">
      <div class="player-moon" aria-hidden="true"></div>
      <div class="player-medallion" aria-hidden="true">❧</div>
      <div class="player-title">${esc(rec.title)}</div>
      ${rec.subtitle ? `<div class="player-sub">${esc(rec.subtitle)}</div>` : ''}
      <div class="player-meta">${esc(rec.poet)} • إلقاء ${esc(rec.reciter)} • بحر ${esc(rec.meter)} • ${rec.verse_count} بيتاً</div>
      <div class="player-controls">
        <button id="btn-prev" class="glass-btn ctrl-btn" aria-label="السابق">⏮</button>
        <button id="btn-play" class="play-btn big" aria-label="تشغيل / إيقاف">${audio.paused ? '▶' : '⏸'}</button>
        <button id="btn-next" class="glass-btn ctrl-btn" aria-label="التالي">⏭</button>
      </div>
      <div class="seek-row">
        <span class="time" id="t-cur">${fmtTime(audio.currentTime || 0)}</span>
        <input id="seek" type="range" min="0" max="${rec.duration_sec}" step="1" value="${Math.floor(audio.currentTime || 0)}">
        <span class="time" id="t-total">${esc(rec.duration)}</span>
      </div>
      <div class="player-actions">
        <button id="btn-dl" class="glass-btn">⬇ تنزيل هذا التسجيل</button>
        <button id="btn-add-pl" class="glass-btn">＋ إضافة إلى قائمة</button>
      </div>
      <div id="audio-note"></div>
      <div id="player-toast" class="player-toast hidden"></div>
      <div id="queue-panel" class="queue-panel ${state.queueOpen ? '' : 'hidden'}"></div>
      <div id="pl-chooser" class="queue-panel hidden"></div>
      <div class="verses-wrap">
        <div class="side-icons">
          <button id="tool-fav" class="glass-btn side-ico ${fav ? 'fav-on' : ''}" title="مفضلة" aria-label="مفضلة">${fav ? '♥' : '♡'}</button>
          <button id="tool-repeat" class="glass-btn side-ico ${state.repeatVerse ? 'on' : ''}" title="تكرار البيت" aria-label="تكرار البيت">🔁</button>
        </div>
        <div id="player-verses" class="verses-frame"></div>
        <div class="side-icons">
          <button id="tool-share" class="glass-btn side-ico" title="صورة البيت" aria-label="صورة البيت">🖼</button>
          <button id="tool-queue" class="glass-btn side-ico" title="القائمة" aria-label="القائمة">☰</button>
        </div>
        <div id="expl-curtain" class="expl-curtain ${state.explMode === 'expl' ? '' : 'hidden'}">${state.explMode === 'expl' ? curtainHtml(state.curtainVerseIdx) : ''}</div>
      </div>
      <div id="player-tabs" class="player-tabs">
        <button class="glass-btn ${state.explMode === 'text' ? 'on' : ''}" data-ptab="text">النص</button>
        <button class="glass-btn ${state.explMode === 'expl' ? 'on' : ''}" data-ptab="expl">الشرح</button>
      </div>
      <p class="player-hint">${hintText}</p>
    </div>`;
  renderPlayerVerses();
  if (state.queueOpen) renderQueue();
  wirePlayer();
}
function renderPlayerVerses() {
  const frame = $('#player-verses');
  if (!frame || !state.currentRec) return;
  frame.innerHTML = state.currentVerses.map((v, i) =>
    `<div class="verse${i === state.activeIdx ? ' active' : ''}" data-idx="${i}">
      <span class="v-text">${esc(v.h1)}<br>${esc(v.h2)}</span>
      <span class="v-num">${i + 1}</span></div>`).join('');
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
  state.currentVerses = poemVerses(rec);
  state.activeIdx = -1;
  state.explMode = 'text';
  state.curtainVerseIdx = -1;
  state.queueOpen = false;
  state.repeatVerse = false;
  state.audioReady = false;
  state.pendingSeek = (seekTo != null) ? seekTo : null;
  if (rec.group === 'المتنبي') await ensureMutanabbi();
  audio.src = rec.audio;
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
  const i = state.catalog.recordings.findIndex(r => r.code === state.currentCode);
  const n = state.catalog.recordings[(i + dir + state.catalog.recordings.length) % state.catalog.recordings.length];
  if (n) openPlayer(n.code);
}
function togglePlay() {
  // إن كانت ستارة الشرح مفتوحة: إغلاقها والاستئناف من البيت المعروض
  if (state.explMode === 'expl') {
    const idx = state.curtainVerseIdx;
    closeCurtain();
    const t = state.boundaries[idx];
    if (t != null) {
      try { audio.currentTime = t; } catch (e) {}
      const tc = $('#t-cur'); if (tc) tc.textContent = fmtTime(t);
      const sk = $('#seek'); if (sk) sk.value = Math.floor(t);
    }
  }
  const btn = $('#btn-play');
  if (!btn) return;
  if (audio.paused) {
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
    btn.textContent = '⏸';
  } else {
    audio.pause();
    btn.textContent = '▶';
    saveResume();
  }
}
function wirePlayer() {
  $('#btn-play').addEventListener('click', togglePlay);
  $('#btn-prev').addEventListener('click', () => stepRecording(-1));
  $('#btn-next').addEventListener('click', () => stepRecording(1));
  $('#seek').addEventListener('input', e => {
    const t = Number(e.target.value);
    try { audio.currentTime = t; } catch (err) {}
    const tc = $('#t-cur'); if (tc) tc.textContent = fmtTime(t);
    if (state.explMode === 'text') setActiveVerse(verseIndexAt(t), true);
  });
  $('#btn-dl').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = state.currentRec.audio;
    a.download = state.currentRec.audio;
    document.body.appendChild(a); a.click(); a.remove();
    toast('بدأ تنزيل التسجيل');
  });
  $('#btn-add-pl').addEventListener('click', renderPlChooser);
  $('#player-verses').addEventListener('click', e => {
    const v = e.target.closest('.verse');
    if (!v) return;
    const i = Number(v.dataset.idx);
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
    if (b.dataset.ptab === 'expl') openCurtain(state.activeIdx >= 0 ? state.activeIdx : 0);
    else closeCurtain();
  });
  $('#expl-curtain').addEventListener('click', e => {
    if (e.target.closest('[data-curtain-close]')) { closeCurtain(); return; }
    if (e.target.closest('[data-curtain-prev]')) { openCurtain(state.curtainVerseIdx - 1); return; }
    if (e.target.closest('[data-curtain-next]')) { openCurtain(state.curtainVerseIdx + 1); return; }
  });
}

/* --- مشاركة البيت كصورة بتوقيع «Abo Zezo» --- */
function shareVerseImage(idx) {
  const rec = state.currentRec;
  const v = state.currentVerses[idx];
  if (!rec || !v) return;
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1080;
  const x = c.getContext('2d');
  const bg = { makhtuta: '#F5EDD8', layl: '#0B1035', asri: '#FAF6EF' }[state.theme] || '#F5EDD8';
  const ink = { makhtuta: '#3B2A1A', layl: '#F2F4FF', asri: '#1E1B16' }[state.theme] || '#3B2A1A';
  const acc = { makhtuta: '#A67C2E', layl: '#AEB6D6', asri: '#C96F3B' }[state.theme] || '#A67C2E';
  x.fillStyle = bg; x.fillRect(0, 0, 1080, 1080);
  x.strokeStyle = acc; x.lineWidth = 6; x.strokeRect(40, 40, 1000, 1000);
  x.strokeStyle = acc; x.lineWidth = 2; x.strokeRect(60, 60, 960, 960);
  x.fillStyle = acc; x.font = 'bold 54px "Amiri", serif'; x.textAlign = 'center';
  x.fillText('مختاراتي الشعرية', 540, 150);
  x.fillStyle = ink; x.font = '64px "Amiri", serif';
  const lines = (v.h1 + '\n' + v.h2).split('\n');
  let y = 470;
  for (const ln of lines) { x.fillText(ln, 540, y); y += 100; }
  x.fillStyle = acc; x.font = '44px "Amiri", serif';
  x.fillText(rec.poet + ' — ' + (rec.subtitle || rec.title), 540, y + 60);
  x.font = 'bold 52px "Amiri", serif';
  x.fillText('Abo Zezo', 540, 950);
  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = 'verse-' + rec.code + '-' + (idx + 1) + '.png';
  document.body.appendChild(a); a.click(); a.remove();
  toast('حُفظت صورة البيت');
}

/* أحداث الصوت */
audio.addEventListener('loadedmetadata', () => {
  state.audioReady = true;
  const d = audio.duration;
  if (isFinite(d) && d > 0) {
    const tt = $('#t-total'); if (tt) tt.textContent = fmtTime(d);
    const sk = $('#seek'); if (sk) sk.max = Math.floor(d);
  }
  computeBoundaries();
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
  const btn = $('#btn-play'); if (btn) btn.textContent = '▶';
  setActiveVerse(-1, false);
  state.resume = null; lsSet(RESUME_KEY, null);
});
audio.addEventListener('error', () => {
  const n = $('#audio-note');
  if (n) n.innerHTML = '<div class="audio-note">⚠️ ملف الصوت غير متوفر بعد في هذه النسخة — سيعمل التشغيل بعد رفع المقاطع الصوتية إلى الاستضافة. النص والشرح متاحان الآن.</div>';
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
    ? `<div class="expl-text">${esc(e.text)}</div>
       <span class="expl-type">${e.type === 'متصل' ? 'شرح متصل — الوساطة بين المتنبي وخصومه' : 'شرح قصير'}</span>`
    : `<div class="expl-text expl-none">الشرح قيد الإعداد</div>`;
  el.after(curtain);
  el.classList.add('open');
}

/* ================= الإعدادات ================= */
function renderSettings() {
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
function downloadFile(name, content, type) {
  const blob = new Blob([content], { type: type || 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function saveBackup() {
  const data = {
    app: 'مختاراتي الشعرية', version: 1,
    prefs: lsGet(PREFS_KEY, {}),
    favorites: Array.from(state.favorites),
    playlists: state.playlists,
    resume: state.resume,
  };
  downloadFile('mukhtarat-backup.json', JSON.stringify(data, null, 2));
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
      if (data.resume !== undefined) lsSet(RESUME_KEY, data.resume);
      loadPrefs();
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
  renderHome();

  $('#splash-enter').addEventListener('click', () => $('#splash').classList.add('gone'));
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
  $('#guide-btn').addEventListener('click', () => { $('#guide-note').hidden = false; });
  $('#modal-close').addEventListener('click', () => $('#expl-modal').classList.add('hidden'));
  $('#expl-modal').addEventListener('click', e => {
    if (e.target.id === 'expl-modal') $('#expl-modal').classList.add('hidden');
  });
  // حفظ موضع الاستماع دورياً أثناء التشغيل
  setInterval(() => { if (state.currentRec && !audio.paused) saveResume(); }, 5000);
}

document.addEventListener('DOMContentLoaded', init);
// jsdom / بيئات الاختبار: قد لا يُطلق DOMContentLoaded بالشكل المعتاد
if (document.readyState !== 'loading') init();
