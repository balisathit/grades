/* ระบบผลการเรียน โรงเรียนบาลีสาธิตศึกษา มจร วข.เชียงใหม่ — เซิร์ฟเวอร์ (Google Apps Script)
 * หน้าเว็บ: GitHub Pages · ทุกคำขอตรวจสิทธิ์ที่นี่ · ล็อกอินร่วมกับระบบลงเวลา NFC
 * ติดตั้ง: 1) เปิดชีต → ส่วนขยาย → Apps Script (บัญชี k.phetsamai) วางไฟล์นี้  2) เลือก setup → Run → อนุญาตสิทธิ์  3) Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone → เอาลิงก์ /exec ใส่ในหน้าเว็บ
 * สิทธิ์: แอดมิน NFC = ทุกอย่าง · ชื่อในแท็บ "สิทธิ์" = นำเข้า/แก้เกรด · ครูที่ล็อกอินแล้ว = ดูได้ทุกห้อง (บันทึก Log การดู)
 *
 * กติกานำเข้า (ไฟล์เดียวอัปกี่ครั้งก็ได้ ไม่ซ้อน ไม่ทับ)
 *   จับคู่ด้วย รหัสนักเรียน + ปี + เทอม + รหัสวิชา แล้วเทียบ 3 ค่า: ไฟล์ครั้งก่อน (f) · ในระบบตอนนี้ (g) · ไฟล์ครั้งนี้
 *   ช่องว่างในไฟล์ไม่ลบเกรด · เกรดที่แก้ในเว็บแล้ว ไฟล์ที่ยังเป็นค่าเดิมไม่ทับ · ต่างกันจริงให้คนตัดสิน · ไม่ลบแถวใครเพราะไม่มีในไฟล์ */
const VER = '2570-01-01b', TZ = 'Asia/Bangkok';
const SHEET_ID = '1pJnXP81wV0ERWgdbBY42-XPVvSY6pFP-iMTomLGTPLU';               // ชีตของเว็บใหม่
const OLD_SHEET = '1uLwuyjj2rikaiupnE7rUzf30YXq9toopQH9MHuF3ADQ';              // ชีตของเว็บเดิม อ่านอย่างเดียว
const BACKUP_FOLDER = '15aqxbxkrGUdTnxnKFUd-0uGGIQ5u0csw', BK_KEEP = 60;
const NFC_API = 'https://script.google.com/macros/s/AKfycbwCg4F2MIu7Ge8zfzWSkV4qe7f4RK8WrN6d89D5ZH4WZ4TePln5mbQ9XbBFiCxkZ2tF/exec';
const DB = 'GradesDB', IMP = 'การนำเข้า', HIS = 'ประวัติแถว', LOGE = 'Log การแก้ไข', LOGV = 'Log การดู', PERM = 'สิทธิ์', SNAP = 'กระจก';
const HEAD = {
  'กระจก': ['RecordID', 'FileID', 'StudentID', 'FirstName', 'LastName', 'Class', 'Year', 'Term', 'GradesJSON', 'HasIssue'],
  'GradesDB': ['RecordID', 'FileID', 'StudentID', 'FirstName', 'LastName', 'Class', 'Year', 'Term', 'GradesJSON', 'HasIssue'],
  'การนำเข้า': ['รหัส', 'เมื่อ', 'ผู้นำเข้า', 'ไฟล์', 'ห้อง/ปี', 'สรุป', 'สถานะ'],
  'ประวัติแถว': ['รหัสงาน', 'เมื่อ', 'ผู้ทำ', 'รหัสแถว', 'ก่อน', 'หลัง'],
  'Log การแก้ไข': ['เมื่อ', 'ผู้ทำ', 'ทำอะไร', 'รหัสนักเรียน', 'รายละเอียด'],
  'Log การดู': ['เมื่อ', 'ผู้ดู', 'ดูอะไร', 'รหัสนักเรียน'],
  'สิทธิ์': ['ชื่อ-สกุล (ตรงกับระบบลงเวลา)', 'หมายเหตุ']
};
const C = { ID: 0, FILE: 1, SID: 2, FN: 3, LN: 4, CLS: 5, Y: 6, T: 7, G: 8, BAD: 9 }, W = 10;
const NUM = ['4', '3.5', '3', '2.5', '2', '1.5', '1'], BADG = ['0', 'ร', 'มส'];

/* ========================= ติดตั้ง / สำรอง ========================= */
function setup() {
  Object.keys(HEAD).forEach(n => sh_(n));
  noTrig_(['nightlyBackup', 'mirrorTick']);
  ScriptApp.newTrigger('nightlyBackup').timeBased().everyDays(1).atHour(2).inTimezone(TZ).create();
  if (!live_()) { ScriptApp.newTrigger('mirrorTick').timeBased().everyMinutes(10).create(); if (!rows_(SNAP).length) reset_({}, { name: 'ติดตั้ง' }); }
  const n = backup_('ติดตั้ง');
  if (!rows_(PERM).length) Logger.log('อย่าลืมใส่ชื่อผู้นำเข้า/แก้เกรดในแท็บ สิทธิ์');
  Logger.log('พร้อมแล้ว · ' + rows_(DB).length + ' แถว · สำรองชุดแรก: ' + n);
}
function noTrig_(L) { ScriptApp.getProjectTriggers().forEach(t => { if (L.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); }); }
function backup_(why) {
  const s = sh_(DB), body = JSON.stringify({ at: now_(), why, db: s.getRange(1, 1, s.getLastRow(), W).getValues() });
  const f = DriveApp.getFolderById(BACKUP_FOLDER), name = 'ผลการเรียน ' + now_().replace(/:/g, '.') + ' ' + why + '.json';
  f.createFile(name, body, 'text/plain');
  return name;
}
function nightlyBackup() {
  if (!live_()) mirror_(true);
  const h = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(rows_(DB)), Utilities.Charset.UTF_8)), p = PropertiesService.getScriptProperties();
  if (p.getProperty('BK_HASH') === h) return;                                   // ไม่มีอะไรเปลี่ยน ไม่ต้องสำรองซ้ำ
  backup_('รายคืน'); p.setProperty('BK_HASH', h);
  const it = DriveApp.getFolderById(BACKUP_FOLDER).getFiles(), a = [];
  while (it.hasNext()) { const x = it.next(); if (/รายคืน\.json$/.test(x.getName())) a.push(x); }
  a.sort((x, y) => x.getName() < y.getName() ? 1 : -1).slice(BK_KEEP).forEach(x => x.setTrashed(true));
}

/* ========================= รับคำขอ ========================= */
let SS_ = null;
const ACTIONS = {
  me: { fn: (p, me) => ({ me, ver: VER, live: live_(), sync: prop_('SYNC_AT'), syncErr: prop_('SYNC_ERR') }) }, boot: { fn: boot_ }, student: { fn: student_ }, track: { fn: track_ },
  preview: { fn: preview_, role: 'editor' }, commit: { fn: commit_, role: 'editor' }, imports: { fn: imports_, role: 'editor' }, undo: { fn: undo_, role: 'editor' }, edit: { fn: edit_, role: 'editor' },
  sync: { fn: () => mirror_(true), role: 'editor' }, reset: { fn: reset_, role: 'admin' },
  logs: { fn: logs_, role: 'editor' }, issues: { fn: () => issues_(), role: 'editor' }, home: { fn: home_, role: 'editor' }
};
function doGet() { return ContentService.createTextOutput(VER); }
function doPost(e) {
  SS_ = null; let p = {};
  try {
    p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const a = Object.prototype.hasOwnProperty.call(ACTIONS, p.action) ? ACTIONS[p.action] : null;
    if (!a) throw new Error('ไม่รู้จักคำสั่งนี้');
    const me = who_(p);
    if (a.role === 'editor' && !me.editor) throw new Error('เฉพาะผู้ดูแลระบบและหัวหน้าฝ่ายวิชาการ');
    if (a.role === 'admin' && !me.admin) throw new Error('เฉพาะผู้ดูแลระบบ');
    return json_(Object.assign({ ok: true }, a.fn(p, me)));
  } catch (err) {
    if (err.name !== 'Error') console.error(p.action, err && err.stack);
    return json_({ ok: false, error: String(err.message || err), code: err.code || '' });
  }
}

/* ========================= ตัวช่วย ========================= */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ss_() { if (SHEET_ID === OLD_SHEET) throw new Error('ห้ามเขียนชีตเดิม'); return SS_ || (SS_ = SpreadsheetApp.openById(SHEET_ID)); }
function sh_(n) {
  let s = ss_().getSheetByName(n);
  if (!s) { s = ss_().insertSheet(n); s.getRange(1, 1, 1, HEAD[n].length).setValues([HEAD[n]]).setFontWeight('bold'); s.setFrozenRows(1); }
  return s;
}
function rows_(n) { const s = sh_(n), k = s.getLastRow(); return k < 2 ? [] : s.getRange(2, 1, k - 1, HEAD[n].length).getValues().map(r => r.map(str_)); }
function str_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss') : String(v == null ? '' : v).replace(/^'=/, '='); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function txt_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u200b-\u200d\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 200); }
function safe_(v) { return typeof v === 'string' && v[0] === '=' ? "'" + v : v; }      // ช่องเป็นข้อความล้วน (@) กันเฉพาะสูตร · นามสกุล "-" ต้องคงเดิม
function ln_(v) { v = String(v || '').trim(); return /^([-–.\s]*|\(?ไม่มี(ชื่อ|นาม)?สกุล\)?)$/.test(v) ? '' : v; }   // "-" / "ไม่มีชื่อสกุล" = ไม่มีนามสกุล
function nm_(r) { return (r[C.FN].trim() + ' ' + ln_(r[C.LN])).trim(); }
/* คนเดียวกันไหม: ชื่อคล้ายกันทั้งชื่อ หรือชื่อตัวตรงกันโดยมีแถวหนึ่งยังไม่มีนามสกุล (เติมทีหลังเป็นเรื่องปกติ) */
function samep_(a, b) { return same_(nm_(a), nm_(b)) || (norm_(a[C.FN]) !== '' && norm_(a[C.FN]) === norm_(b[C.FN]) && (!ln_(a[C.LN]) || !ln_(b[C.LN]))); }
function lock_(fn) { const l = LockService.getScriptLock(); l.waitLock(30000); try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function norm_(s) { return String(s || '').replace(/[\s\u200b-\u200d\ufeff]/g, '').replace(/\u0E4D\u0E32/g, '\u0E33').replace(/^(นางสาว|น\.ส\.|นาง|นาย)/, ''); }
function add_(n, list) { if (!list.length) return; const s = sh_(n), k = s.getLastRow() + 1; if (k + list.length > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), list.length + 200); s.getRange(k, 1, list.length, list[0].length).setNumberFormat('@').setValues(list.map(r => r.map(safe_))); }
function key_(s) { return String(s).replace(/\s/g, ''); }                        // " ท 21101" = "ท21101"
function val_(v) { v = String(v == null ? '' : v).replace(/\s/g, ''); if (/^\d+(\.\d+)?$/.test(v)) return String(Number(v)); return v === 'ร.' ? 'ร' : v === 'ม.ส.' || v === 'มส.' ? 'มส' : v; }
function okG_(v) { return v === '' || NUM.indexOf(v) >= 0 || BADG.indexOf(v) >= 0; }
function parse_(r) { let g = []; try { g = JSON.parse(r[C.G] || '[]'); } catch (e) { throw new Error('แถวข้อมูล ' + r[C.ID] + ' อ่านไม่ได้'); } return Array.isArray(g) ? g : Object.keys(g).map(k => ({ s: k, c: 0, g: g[k] })); }
function pack_(r, g) { const o = r.slice(); o[C.G] = JSON.stringify(g); o[C.BAD] = g.some(x => BADG.indexOf(val_(x.g)) >= 0) ? 'Yes' : 'No'; return o; }
function base_(x) { return val_('f' in x ? x.f : 'g_orig' in x ? x.g_orig : x.g); }  // ค่าที่ไฟล์ครั้งก่อนให้มา
function lev_(a, b) { let p = []; for (let j = 0; j <= b.length; j++) p[j] = j; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
function same_(a, b) { a = norm_(a); b = norm_(b); return 1 - lev_(a, b) / Math.max(a.length, b.length, 1) >= 0.7; }

/* ========================= ระบบแฝด (ช่วงทดสอบ) =========================
 * ทางเดียวเสมอ: ชีตเดิม → ชีตใหม่ · ในไฟล์นี้ชีตเดิมเปิดผ่าน old_() จุดเดียว และคืนเฉพาะค่าที่อ่าน จึงไม่มีทางเขียนกลับ
 * แท็บ "กระจก" = ชีตเดิมที่เห็นครั้งล่าสุด · เทียบแล้วส่งต่อเฉพาะช่องที่เว็บเดิมเปลี่ยน ช่องอื่นที่กำลังทดสอบในเว็บใหม่ไม่ถูกรบกวน
 * ช่องเดียวกันเปลี่ยนทั้งสองเว็บ → ยึดเว็บเดิม (ข้อมูลจริง) */
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function setP_(k, v) { PropertiesService.getScriptProperties().setProperty(k, String(v)); }
function live_() { return prop_('MODE') === 'live'; }
function old_(tab) {
  const s = SpreadsheetApp.openById(OLD_SHEET).getSheetByName(tab); if (!s) throw new Error('ไม่พบแท็บ ' + tab + ' ในชีตเดิม');
  const v = s.getDataRange().getValues().map(r => r.map(str_));
  if (tab !== DB) return v;
  if (HEAD[DB].some((h, i) => v[0][i] !== h)) throw new Error('หัวตารางของชีตเดิมเปลี่ยนไป');
  const L = v.slice(1).map(r => r.slice(0, W)).filter(r => r[C.ID]); if (!L.length) throw new Error('ชีตเดิมว่าง ไม่ดึงข้อมูล');
  return L;
}
function mirrorTick() { mirror_(false); }
function mirror_(force) {
  if (live_()) throw new Error('เปิดใช้เว็บใหม่จริงแล้ว ไม่ดึงจากเว็บเดิมอีก');
  try {
    const mod = String(DriveApp.getFileById(OLD_SHEET).getLastUpdated().getTime());
    if (!force && mod === prop_('OLD_MOD')) { setP_('SYNC_AT', now_()); setP_('SYNC_ERR', ''); return { same: true }; }
    const o = lock_(() => mirrorNow_()); setP_('OLD_MOD', mod); setP_('SYNC_AT', now_()); setP_('SYNC_ERR', '');
    return o;
  } catch (e) { setP_('SYNC_ERR', now_() + ' ' + e.message); console.error('mirror', e && e.stack); if (force) throw e; return {}; }
}
function mirrorNow_() {
  const src = old_(DB), snap = rows_(SNAP), all = rows_(DB); if (!snap.length) throw new Error('ยังไม่ได้ติดตั้งระบบแฝด ให้ Run setup');
  if (src.length < snap.length * 0.8) throw new Error('ชีตเดิมเหลือ ' + src.length + ' จาก ' + snap.length + ' แถว ผิดปกติ จึงยังไม่ดึง (ถ้าลบจริง ให้ใช้ ล้างผลทดสอบ)');
  const by = L => { const m = {}; L.forEach((r, i) => { m[r[C.ID]] = i; }); return m; }, S = by(snap), D = by(all), N = by(src), at = now_();
  const upd = [], neu = [], del = [], his = []; let cells = 0;
  const h = (id, a, b) => his.push(['กระจก', at, 'เว็บเดิม', id, a ? JSON.stringify(a) : '', b ? JSON.stringify(b) : '']);
  src.forEach(r => {
    const id = r[C.ID], i = D[id], was = id in S ? snap[S[id]] : null;
    if (was && JSON.stringify(was) === JSON.stringify(r)) return;
    if (i === undefined) {                                                        // แถวใหม่จากเว็บเดิม แทนแถวที่เกิดจากการทดสอบ (รหัส+ปี+เทอม+ห้องเดียวกัน)
      if (/^\d{8}$/.test(r[C.SID])) all.forEach((q, j) => { if (!(q[C.ID] in N) && !(q[C.ID] in S) && q[C.SID] === r[C.SID] && q[C.Y] === r[C.Y] && q[C.T] === r[C.T] && del.indexOf(j) < 0) { del.push(j); h(q[C.ID], q, null); } });
      neu.push(r); h(id, null, r); cells += parse_(r).length; return;
    }
    const cur = all[i], a = was ? parse_(was) : [], b = parse_(r), g = parse_(cur), f = (L, s) => L.filter(x => x.s === s)[0], j = x => JSON.stringify(x || null);
    b.forEach(x => { if (j(f(a, x.s)) === j(x)) return; cells++; const k = g.findIndex(z => z.s === x.s); if (k < 0) g.push(x); else g[k] = x; });
    const out = g.filter(x => !(f(a, x.s) && !f(b, x.s))), r2 = pack_(cur, out);
    [C.FILE, C.SID, C.FN, C.LN, C.CLS, C.Y, C.T].forEach(k => { if (!was || was[k] !== r[k]) r2[k] = r[k]; });
    if (j(r2) !== j(cur)) { upd.push([i, r2]); h(id, cur, r2); }
  });
  snap.forEach(r => { const id = r[C.ID]; if (!(id in N) && id in D) { del.push(D[id]); h(id, all[D[id]], null); } });
  add_(HIS, his); put_(upd); del.sort((a, b) => b - a).forEach(i => sh_(DB).deleteRow(i + 2)); add_(DB, neu);
  if (JSON.stringify(src) !== JSON.stringify(snap)) whole_(SNAP, src);
  oldTabs_();
  if (his.length) add_(LOGE, [[at, 'เว็บเดิม', 'ดึงจากเว็บเดิม', '', 'เปลี่ยน ' + upd.length + ' แถว · เพิ่ม ' + neu.length + ' · ลบ ' + del.length]]);
  return { rows: upd.length, added: neu.length, removed: del.length, cells };
}
function whole_(n, L) {                                                          // เขียนทั้งแท็บ แล้วค่อยล้างส่วนเกิน (ไม่ล้างก่อนเขียน)
  const s = sh_(n), k = s.getLastRow(), w = L[0].length; if (L.length + 1 > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), L.length + 200 - s.getMaxRows());
  s.getRange(2, 1, L.length, w).setNumberFormat('@').setValues(L.map(r => r.map(safe_))); if (k > L.length + 1) s.getRange(L.length + 2, 1, k - L.length - 1, w).clearContent();
}
function oldTabs_() {                                                             // ประวัติของเว็บเดิม: คัดลอกมาไว้ดู เว็บใหม่ไม่เขียนสองแท็บนี้
  ['EditLogs', 'UploadedFiles'].forEach(n => { const v = old_(n), s = ss_().getSheetByName(n) || ss_().insertSheet(n), k = s.getLastRow(), w = v[0].length; if (k === v.length && n === 'EditLogs') return; s.getRange(1, 1, v.length, w).setNumberFormat('@').setValues(v.map(r => r.map(safe_))); if (k > v.length) s.getRange(v.length + 1, 1, k - v.length, w).clearContent(); });
}
/* ล้างผลทดสอบ: ชีตใหม่กลับไปเหมือนชีตเดิมทุกแถว ทำได้เฉพาะก่อนเปิดใช้จริง */
function reset_(p, me) {
  if (live_()) throw new Error('เปิดใช้จริงแล้ว ล้างไม่ได้');
  return lock_(() => {
    const src = old_(DB); if (rows_(DB).length) backup_('ก่อนล้างผลทดสอบ');
    whole_(DB, src); whole_(SNAP, src); oldTabs_();
    if (JSON.stringify(rows_(DB)) !== JSON.stringify(src)) throw new Error('คัดลอกแล้วไม่ตรงกับชีตเดิม ให้ลองอีกครั้ง');
    const s = sh_(IMP); rows_(IMP).forEach((r, i) => { if (r[6] === 'ใช้งาน') s.getRange(i + 2, 7).setValue('ล้างแล้ว (ช่วงทดสอบ)'); });
    setP_('SYNC_AT', now_()); setP_('SYNC_ERR', ''); add_(LOGE, [[now_(), me.name, 'ล้างผลทดสอบ', '', 'เหมือนเว็บเดิม ' + src.length + ' แถว']]);
    return { rows: src.length };
  });
}
/* วันเปิดใช้จริง: 1) ปิดเว็บเดิมก่อน  2) Run goLive ในหน้า Apps Script → ล้างผลทดสอบ ดึงข้อมูลล่าสุด ตรวจว่าตรงทุกแถว แล้วเลิกดึงถาวร */
function goLive() {                                                             // ต้อง Run 2 ครั้งภายใน 10 นาที กันกดพลาด
  if (live_()) throw new Error('เปิดใช้จริงไปแล้ว');
  if (Date.now() - Number(prop_('LIVE_ASK') || 0) > 600000) { setP_('LIVE_ASK', Date.now()); Logger.log('ยังไม่ได้เปิดใช้จริง · ถ้าปิดเว็บเดิมแล้วและแน่ใจ ให้ Run goLive อีกครั้งภายใน 10 นาที'); return; }
  const r = reset_({}, { name: 'เปิดใช้จริง' }); setP_('MODE', 'live'); noTrig_(['mirrorTick']); backup_('วันเปิดใช้จริง');
  Logger.log('เปิดใช้จริงแล้ว · ' + r.rows + ' แถว ตรงกับชีตเดิมทุกแถว · จากนี้เว็บใหม่เป็นตัวจริง ห้ามแก้ในเว็บเดิม');
}

/* ========================= สิทธิ์ ========================= */
function needLogin_(m) { const e = new Error(m); e.code = 'login'; return e; }
function who_(p) {
  const tok = String(p.sess || '');
  if (!/^[a-f0-9]{40,80}$/i.test(tok)) throw needLogin_('กรุณาเข้าสู่ระบบด้วย LINE');
  const c = CacheService.getScriptCache(), k = 'w:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok));
  let u = JSON.parse(c.get(k) || 'null');
  if (!u) {
    let r; try { r = JSON.parse(UrlFetchApp.fetch(NFC_API, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'whoami', sess: tok }), muteHttpExceptions: true }).getContentText()); }
    catch (e) { throw new Error('ติดต่อระบบลงเวลาไม่ได้ชั่วคราว ลองใหม่อีกครั้ง'); }
    if (!r || !r.ok) throw new Error('ระบบลงเวลาตอบกลับไม่สำเร็จ');
    if (!r.me || !r.me.key) throw needLogin_('หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบด้วย LINE อีกครั้ง');
    u = { name: String(r.me.name), role: String(r.me.realRole || r.me.role) }; c.put(k, JSON.stringify(u), 300);
  }
  if (p.as === 't') return { name: u.name, admin: false, editor: false };           // ดูมุมมองครู: ลดสิทธิ์ของคำขอนี้จริง ไม่ใช่แค่ซ่อนปุ่ม
  const admin = u.role === 'admin', n = norm_(u.name);
  return { name: u.name, admin, editor: admin || (n.length > 3 && rows_(PERM).some(r => norm_(r[0]) === n)) };
}

/* ========================= อ่านข้อมูล ========================= */
/* เกรดเฉลี่ยคิดด้วยจำนวนเต็ม (กันเศษคลาด) ตัดเศษ 2 ตำแหน่งแบบเดิม · เทอมที่ว่างทั้งเทอมไม่นับ
 * คืน { v: '3.25' } หรือ { v: '', w: เหตุผลที่ยังคิดไม่ได้ } */
function gpa_(terms) {
  let T = 0, N = 0, bad = 0, gap = 0, odd = 0, any = 0;
  terms.forEach(g => {
    if (!g.some(x => val_(x.g) !== '')) return; any = 1;
    g.forEach(x => { const v = val_(x.g), c = Math.round(Number(x.c) * 2) || 0; if (v === '') gap++; else if (BADG.indexOf(v) >= 0) bad++; else if (NUM.indexOf(v) < 0) odd++; else { T += Number(v) * 2 * c; N += c; } });
  });
  if (!any) return { v: '', w: 'ยังไม่มีเกรด' }; if (bad) return { v: '', w: 'ค้าง ' + bad + ' วิชา' }; if (odd) return { v: '', w: 'มีเกรดผิดรูปแบบ' }; if (gap) return { v: '', w: 'เกรดยังไม่ครบ' };
  return N ? { v: (Math.floor(100 * T / (2 * N)) / 100).toFixed(2), w: '' } : { v: '', w: 'ไม่มีหน่วยกิต' };
}
function lvl_(cls) { return /^ม\.[1-3]/.test(cls) ? 'L' : 'U'; }
function real_(g) { return g.some(x => val_(x.g) !== ''); }
function group_(rows) {                                                              // รวมแถวเป็นรายรูปด้วยรหัส เรียงตามปี/เทอม
  const m = {}; (rows || rows_(DB)).forEach(r => { if (!/^\d{8}$/.test(r[C.SID])) return; (m[r[C.SID]] = m[r[C.SID]] || []).push({ r, g: parse_(r) }); });
  split_(m); unsent_(m); Object.keys(m).forEach(k => park_(m[k].sort((a, b) => a.r[C.Y] + a.r[C.T] < b.r[C.Y] + b.r[C.T] ? -1 : 1))); return m;
}
/* รหัสเดียวกัน เทอมเดียวกัน แต่คนละชื่อ = สองคนใช้รหัสเดียว → แยกเป็นคนละรายการ (รหัส, รหัส~2, …) ไม่ให้ใครหายจากห้อง
 * คนที่มีประวัติเก่าสุดได้รหัสเปล่า · แยกตอนแสดงผลเท่านั้น ไม่แก้ชีต */
function split_(m) {
  Object.keys(m).forEach(sid => {
    const L = m[sid], at = x => x.r[C.Y] + x.r[C.T], P = [];
    if (!L.some((a, i) => L.some((b, j) => j > i && at(a) === at(b) && !samep_(a.r, b.r)))) return;
    L.slice().sort((a, b) => at(a) + a.r[C.ID] < at(b) + b.r[C.ID] ? -1 : 1).forEach(x => { const q = P.filter(z => z.some(w => samep_(w.r, x.r)))[0]; if (q) q.push(x); else P.push([x]); });
    P.forEach((q, i) => { q.dup = true; m[i ? sid + '~' + (i + 1) : sid] = q; });
  });
}
/* ห้อง+เทอมที่ยังไม่มีใครได้เกรดเลย และยังมีคนที่ว่างทั้งแถว = ยังไม่อัปโหลดผลเทอมนั้น
 * ร/มส ที่ติดมากับโครงแถว (ไฟล์ พ.ย. 2569) ไม่ใช่ผลจริง → ถือว่าว่างตอนแสดงผล ไม่แก้ชีต */
function unsent_(m) {
  const c = {}, all = [].concat.apply([], Object.keys(m).map(k => m[k])), key = x => [x.r[C.Y], x.r[C.T], x.r[C.CLS]].join('|');
  all.forEach(x => { const q = c[key(x)] = c[key(x)] || { blank: 0, done: 0 }; if (!real_(x.g)) q.blank = 1; else if (x.g.some(o => ['', 'ร', 'มส'].indexOf(val_(o.g)) < 0)) q.done = 1; });
  all.forEach(x => { const q = c[key(x)]; if (q.blank && !q.done) x.g = x.g.map(o => Object.assign({}, o, { g: '' })); });
}
/* ติด ร/มส ครบทุกวิชาทั้งเทอม (ผู้ใช้ตัดสิน 31 ธ.ค. 2569: สันนิษฐานว่าพักการเรียน)
 * ต่อเนื่องถึงเทอมล่าสุด = พัก (park) ไม่นับเป็นวิชาค้างและไม่คิดในเฉลี่ยสะสม · ติดทั้งเทอมแล้วกลับมาเรียนต่อ = full ยังนับว่าค้าง เพราะต้องแก้จริง */
function park_(L) {
  L.forEach(x => { x.full = x.g.length > 0 && x.g.every(o => ['ร', 'มส'].indexOf(val_(o.g)) >= 0); });
  for (let i = L.length - 1; i >= 0; i--) { if (!real_(L[i].g)) continue; if (!L[i].full) break; L[i].park = true; }
}
/* 1 = รหัสเดียวหลายแถวในเทอมเดียวกัน · 2 = ปีก่อนๆ เป็นคนละชื่อ (อาจเปลี่ยนชื่อ หรือกรอกรหัสผิด) */
function dup_(L) { if (L.dup) return 1; const z = last_(L), k = {}, on = L.filter(x => real_(x.g)); if (on.some(x => { const q = x.r[C.Y] + x.r[C.T], d = k[q]; k[q] = 1; return d; })) return 1; return on.some(x => !samep_(x.r, z)) ? 2 : 0; }
const PARK_G = { v: '', w: 'พักการเรียน' };
function acc_(L, lv) { const a = L.filter(x => lvl_(x.r[C.CLS]) === lv), b = a.filter(x => !x.park); return b.some(x => real_(x.g)) || !a.some(x => x.park) ? gpa_(b.map(x => x.g)) : PARK_G; }
function last_(L) { const a = L.filter(x => real_(x.g)); return (a.length ? a : L).slice(-1)[0].r; }
/* รายชื่อ + สรุปรายเทอม (ไม่ส่งเกรดรายวิชา) · t: [ปี, เทอม, ห้อง, GPA, จำนวน ร, 0, มส, 2 = พัก / 1 = ติดทั้งเทอมแต่กลับมาเรียน] เฉพาะเทอมที่มีเกรดแล้ว · k: ตอนนี้พัก · d: รหัสซ้ำ/ชื่อไม่ตรงกัน */
function fixed_(o) { const v = val_(o.g); return 'g_orig' in o && BADG.indexOf(val_(o.g_orig)) >= 0 && v !== '' && BADG.indexOf(v) < 0; }  // เคยติด แล้วแก้ผ่าน
function boot_(p, me) {
  const m = group_(), c = CacheService.getScriptCache(), k = 'in:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, me.name, Utilities.Charset.UTF_8));
  if (!c.get(k)) { add_(LOGV, [[now_(), me.name, 'เข้าใช้ระบบ', '']]); c.put(k, '1', 21600); }
  const list = Object.keys(m).map(sid => {
    const L = m[sid], z = last_(L), cnt = (g, v) => g.filter(x => val_(x.g) === v).length, now = acc_(L, lvl_(z[C.CLS])), on = L.filter(x => real_(x.g));
    return { i: sid, n: nm_(z), c: z[C.CLS], y: z[C.Y], x: now.v, w: now.w, k: on.length && on[on.length - 1].park ? 1 : 0, d: dup_(L), t: on.map(x => [x.r[C.Y], x.r[C.T], x.r[C.CLS], gpa_([x.g]).v, cnt(x.g, 'ร'), cnt(x.g, '0'), cnt(x.g, 'มส'), x.park ? 2 : x.full ? 1 : 0, x.g.filter(fixed_).length]) };
  });
  return { ver: VER, me, live: live_(), sync: prop_('SYNC_AT'), syncErr: me.editor ? prop_('SYNC_ERR') : '', list };
}
function student_(p, me) {
  const sid = String(p.sid || ''); if (!/^\d{8}(~\d)?$/.test(sid)) throw new Error('รหัสนักเรียนไม่ถูกต้อง');
  const L = group_()[sid]; if (!L) throw new Error('ไม่พบรหัสนี้');
  add_(LOGV, [[now_(), me.name, p.print ? 'พิมพ์ผลการเรียน' : 'เปิดดูเกรด', sid]]);
  const z = last_(L), q = k => { const a = L.filter(x => lvl_(x.r[C.CLS]) === k); return a.length ? acc_(L, k) : null; };
  return { sid, n: nm_(z), c: z[C.CLS], y: z[C.Y], L: q('L'), U: q('U'),
           rows: L.filter(x => real_(x.g)).map(x => ({ id: x.r[C.ID], n: nm_(x.r), cls: x.r[C.CLS], y: x.r[C.Y], t: x.r[C.T], gpa: x.park ? PARK_G : gpa_([x.g]), park: !!x.park, full: !!x.full, other: !samep_(x.r, z), g: x.g.map(o => ({ s: key_(o.s), c: Number(o.c) || 0, g: val_(o.g), o: 'g_orig' in o ? val_(o.g_orig) : null })) })) };
}
/* รายงานติดตาม: ผู้ที่เรียนชั้นนั้นในปีนั้น และวิชาที่ยังค้างทุกเทอมที่ผ่านมา */
function track_(p, me) {
  const lv = String(p.lv || ''), y = String(p.y || ''); if (!/^ม\.[1-6]$/.test(lv) || !/^25\d\d$/.test(y)) throw new Error('เลือกชั้นและปีก่อน');
  const m = group_(), out = [], off = []; let all = 0;
  Object.keys(m).forEach(sid => {
    const L = m[sid], here = L.filter(x => x.r[C.Y] === y && x.r[C.CLS].indexOf(lv + '/') === 0); if (!here.length) return; all++;
    const s = [], z = here.slice(-1)[0].r, pk = L.filter(x => x.park && x.r[C.Y] <= y); if (pk.length) off.push({ i: sid, n: nm_(z), c: z[C.CLS], from: pk[0].r[C.T] + '/' + pk[0].r[C.Y] });
    L.forEach(x => x.g.forEach(o => { if (!x.park && real_(x.g) && x.r[C.Y] <= y && BADG.indexOf(val_(o.g)) >= 0) s.push([x.r[C.Y], x.r[C.T], x.r[C.CLS], key_(o.s), Number(o.c) || 0, val_(o.g)]); }));
    if (s.length) out.push({ i: sid, n: nm_(z), c: z[C.CLS], s, k: pk.length ? 1 : 0 });
  });
  add_(LOGV, [[now_(), me.name, 'รายงานติดตาม ' + lv + ' ปี ' + y, '']]);
  return { lv, y, all, off, list: out.sort((a, b) => a.c === b.c ? (a.i < b.i ? -1 : 1) : a.c < b.c ? -1 : 1) };
}
function logs_(p) {
  const L = p.k === 'view' ? rows_(LOGV).map(r => [r[0], r[1], r[2], r[3], '']) : p.k === 'old' ? (() => { const s = ss_().getSheetByName('EditLogs'), n = s ? s.getLastRow() : 0; return n < 2 ? [] : s.getRange(2, 1, n - 1, 4).getValues().map(r => r.map(str_)).filter(r => r[1] !== 'SYSTEM').map(r => [r[0], 'เว็บเดิม', 'แก้เกรด', r[1], r[3]]); })() : rows_(LOGE).map(r => r.slice(0, 5));
  const q = txt_(p.q, 40); return { list: L.filter(r => !q || r.join(' ').indexOf(q) >= 0).reverse().slice(0, 200), total: L.length };
}
/* ข้อมูลที่ควรแก้ในทะเบียน/SGS */
/* หน้าแรกของผู้มีสิทธิ์แก้: วิชาที่ติดเยอะ + ข้อมูลที่ต้องแก้ไข · ครูทั่วไปเรียกไม่ได้ (เห็นแล้วรู้ว่าเป็นวิชาของใคร) */
function home_(p) {
  const y = String(p.y || ''); if (!/^25\d\d$/.test(y)) throw new Error('เลือกปีก่อน');
  const all = rows_(DB), m = group_(all), sub = {}, term = {}, noid = [];
  Object.keys(m).forEach(sid => m[sid].forEach(x => {
    if (x.r[C.Y] !== y) return; const c = x.r[C.CLS]; if (!real_(x.g) || x.park) return;
    x.g.forEach(o => { const v = val_(o.g); if (v === '') return; const q = key_(o.s) + '|' + c, z = sub[q] = sub[q] || { s: key_(o.s), c, n: 0, ids: [] }; z.n++; if (BADG.indexOf(v) >= 0) z.ids.push(sid); });
  }));
  all.forEach(r => {
    if (r[C.Y] !== y) return; const n = nm_(r), c = r[C.CLS], k = r[C.T] + '|' + c;
    term[k] = term[k] || parse_(r).some(o => ['', 'ร', 'มส'].indexOf(val_(o.g)) < 0);
    if (n && !/^\d{8}$/.test(r[C.SID]) && !noid.some(z => z[1] === c && same_(z[0], n))) noid.push([n, c]);   // ชื่อเดียวกันสะกดต่างกันคนละเทอม = คนเดียว
  });
  const i = issues_(all);
  return { y, sub: Object.keys(sub).map(k => sub[k]), wait: Object.keys(term).filter(k => !term[k]).sort().map(k => k.split('|')), noid, dup: i.dup.filter(d => d[0].slice(-4) === y), odd: i.odd, multi: i.multi };
}
function issues_(rows) {
  const all = rows || rows_(DB), noid = [], odd = [], by = {}, nm = {};
  all.forEach(r => {
    const g = parse_(r), n = nm_(r), at = r[C.CLS] + ' เทอม ' + r[C.T] + '/' + r[C.Y];
    if (!/^\d{8}$/.test(r[C.SID])) { if (n) noid.push([n, at]); return; }
    g.forEach(x => { if (!okG_(val_(x.g))) odd.push([r[C.SID] + ' ' + n, at + ' · ' + key_(x.s) + ' = ' + x.g]); });
    if (!real_(g)) return;
    const k = r[C.SID] + '|' + r[C.Y] + '|' + r[C.T]; (by[k] = by[k] || []).push(n + ' (' + r[C.CLS] + ')');
    const z = norm_(n); nm[z] = nm[z] || { n, ids: [] }; if (nm[z].ids.indexOf(r[C.SID]) < 0) nm[z].ids.push(r[C.SID]);
  });
  return { noid, odd, dup: Object.keys(by).filter(k => by[k].length > 1).map(k => { const a = k.split('|'); return [a[0] + ' เทอม ' + a[2] + '/' + a[1], by[k].join(' กับ ')]; }), multi: Object.keys(nm).filter(k => nm[k].ids.length > 1).map(k => [nm[k].n, nm[k].ids.join(', ')]) };
}

/* ========================= นำเข้า ========================= */
function check_(p) {
  const T = Array.isArray(p.terms) ? p.terms : [];
  if (!T.length || T.length > 2) throw new Error('ไม่พบแผ่นเกรดในไฟล์');
  T.forEach(t => {
    if (!/^25\d\d$/.test(t.y) || !/^[12]$/.test(t.t) || !/^ม\.[1-6]\/\d{1,2}$/.test(t.cls)) throw new Error('อ่านห้อง ปี หรือเทอมจากหัวตารางไม่ได้');
    if (!Array.isArray(t.rows) || t.rows.length > 100) throw new Error('จำนวนนักเรียนในไฟล์ผิดปกติ');
  });
  if (T.length === 2 && (T[0].cls !== T[1].cls || T[0].y !== T[1].y || T[0].t === T[1].t)) throw new Error('สองแผ่นในไฟล์นี้ไม่ใช่ห้องหรือปีเดียวกัน');
  return T;
}
/* เทียบไฟล์กับฐานข้อมูล · item.k: new เพิ่ม · fix ร/0/มส มีผลใหม่ · chg เกรดเปลี่ยน · conf ชนกับที่แก้ในเว็บ · cr หน่วยกิตเปลี่ยน · name ชื่อไม่ตรงรหัส
 * on = ค่าเริ่มต้นว่าจะบันทึกหรือไม่ · ผู้นำเข้าติ๊กเปลี่ยนได้ */
function diff_(T, all) {
  const ix = {}; all.forEach((r, i) => { if (/^\d{8}$/.test(r[C.SID])) { const k = r[C.SID] + '|' + r[C.Y] + '|' + r[C.T]; (ix[k] = ix[k] || []).push(i); } });
  /* ห้อง+เทอมที่ยังไม่มีใครได้ผลจริง = ลงเกรดครั้งแรก · ร/มส ที่ค้างมากับโครงแถวไม่ใช่ผลที่ต้องแก้ จึงลงทับได้เลย ไม่ถาม และไม่จำว่า "เคยติด" */
  const sent = {}, rk = r => [r[C.Y], r[C.T], r[C.CLS]].join('|'); all.forEach(r => { const q = sent[rk(r)] = sent[rk(r)] || { blank: 0, done: 0 }, g = parse_(r); if (!real_(g)) q.blank = 1; else if (g.some(o => ['', 'ร', 'มส'].indexOf(val_(o.g)) < 0)) q.done = 1; });
  const first = r => { const q = sent[rk(r)]; return q.blank && !q.done; };
  const items = [], stop = [], plan = [], n = { cells: 0, same: 0, kept: 0, blank: 0, fresh: 0, people: 0, idle: 0 }, miss = [];
  T.forEach(t => {
    const seen = {};
    t.rows.forEach(x => {
      const sid = String(x.sid || '').trim(), who = []; who[C.FN] = txt_(x.fn, 80); who[C.LN] = txt_(x.ln, 80); const name = nm_(who), at = 'เทอม ' + t.t + ' ลำดับ ' + txt_(x.no, 5);
      if (!name.trim() && !/^\d{8}$/.test(sid)) return;
      if (!/^\d{8}$/.test(sid)) { stop.push({ at, name, why: 'ไม่มีรหัสประจำตัว หรือรหัสไม่ครบ 8 หลัก' }); return; }
      if (seen[sid]) { stop.push({ at, name, sid, why: 'รหัสซ้ำกันในไฟล์' }); return; } seen[sid] = 1;
      const g = (x.g || []).map(c => ({ s: txt_(c.s, 20), c: Number(c.c) || 0, g: val_(c.g) })).filter(c => c.s);
      const odd = g.filter(c => !okG_(c.g)); if (odd.length) { stop.push({ at, name, sid, why: 'เกรดผิดรูปแบบ: ' + odd.map(c => c.s + ' = "' + txt_(c.g, 10) + '"').join(', ') }); return; }
      n.cells += g.length; const has = g.some(c => c.g !== '');
      let hit = ix[sid + '|' + t.y + '|' + t.t] || [];
      if (hit.length > 1) { const h = hit.filter(i => all[i][C.CLS] === t.cls && samep_(all[i], who)); if (h.length !== 1) { stop.push({ at, name, sid, why: 'ในระบบมีรหัสนี้มากกว่าหนึ่งแถวในเทอมเดียวกัน ต้องแก้ทะเบียนก่อน' }); return; } hit = h; }
      if (!hit.length) {
        if (!has) { n.idle++; return; }                                          // เทอมที่ยังไม่มีเกรด ไม่สร้างแถวว่าง
        n.people++; n.fresh += g.filter(c => c.g !== '').length; plan.push({ add: 1, t, sid, x, g }); return;
      }
      if (!has) { n.idle++; return; }
      const i = hit[0], r = all[i], cur = parse_(r), pl = { i, set: [], t, sid };
      if (!samep_(r, who)) { const id = 'N' + sid + t.t; items.push({ id, k: 'name', sid, name, t: t.t, a: nm_(r), b: name, on: false }); pl.need = id; }
      g.forEach(c => {
        const o = cur.filter(q => key_(q.s) === key_(c.s))[0], id = sid + t.t + key_(c.s);
        if (!o) { if (c.g !== '') { n.fresh++; pl.set.push({ s: c.s, c: c.c, v: c.g, neu: 1 }); } else n.blank++; return; }
        const now = val_(o.g), was = base_(o), it = (k, on) => { items.push({ id, k, sid, name, t: t.t, s: key_(c.s), a: now, b: c.g, on }); pl.set.push({ s: o.s, v: c.g, id, k }); };
        if (c.c > 0 && Number(o.c) !== c.c) { items.push({ id: 'C' + id, k: 'cr', sid, name, t: t.t, s: key_(c.s), a: String(o.c), b: String(c.c), on: false }); pl.set.push({ s: o.s, cr: c.c, id: 'C' + id }); }
        if (c.g === '') { n.blank++; return; }
        if (c.g === now) { n.same++; if (was !== c.g) pl.set.push({ s: o.s, seen: c.g, quiet: 1 }); return; }
        if (now === '' || (first(r) && !('g_orig' in o) && (now === 'ร' || now === 'มส'))) { n.fresh++; pl.set.push({ s: o.s, v: c.g, fill: 1 }); return; }
        if ('g_orig' in o || was !== now) { if (c.g === was || c.g === val_(o.g_orig)) { n.kept++; return; } it('conf', false); return; }   // ไฟล์ยังเป็นค่าเก่า → คงผลที่แก้ไว้
        if (BADG.indexOf(now) >= 0 && NUM.indexOf(c.g) >= 0) it('fix', true); else it('chg', false);
      });
      if (pl.set.length) plan.push(pl);
    });
    all.forEach(r => { if (r[C.Y] === t.y && r[C.T] === t.t && r[C.CLS] === t.cls && /^\d{8}$/.test(r[C.SID]) && !seen[r[C.SID]]) miss.push({ sid: r[C.SID], name: nm_(r), t: t.t }); });
  });
  return { items, stop, plan, n, miss };
}
function sig_(d) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify([d.items, d.stop, d.n, d.plan.map(x => [x.i, x.sid, x.set])]), Utilities.Charset.UTF_8)); }
function preview_(p) { const T = check_(p), d = diff_(T, rows_(DB)); return { cls: T[0].cls, y: T[0].y, items: d.items, stop: d.stop, n: d.n, miss: d.miss, sig: sig_(d) }; }
function commit_(p, me) {
  const T = check_(p), ch = p.ch && typeof p.ch === 'object' ? p.ch : {};
  return lock_(() => {
    const all = rows_(DB), d = diff_(T, all);
    if (sig_(d) !== p.sig) throw new Error('ข้อมูลในระบบเปลี่ยนไประหว่างตรวจ กรุณาเลือกไฟล์แล้วตรวจอีกครั้ง');
    const yes = {}; d.items.forEach(x => { yes[x.id] = Object.prototype.hasOwnProperty.call(ch, x.id) ? ch[x.id] === true : x.on; });
    const id = Utilities.getUuid(), at = now_(), upd = [], neu = [], his = []; let k = 0;
    d.plan.forEach(pl => {
      if (pl.add) {
        const r = pack_([Utilities.getUuid(), id, pl.sid, txt_(pl.x.fn, 80), txt_(pl.x.ln, 80), pl.t.cls, pl.t.y, pl.t.t, '', ''], pl.g);
        neu.push(r); his.push([id, at, me.name, r[C.ID], '', JSON.stringify(r)]); k += pl.g.filter(c => c.g !== '').length; return;
      }
      if (pl.need && !yes[pl.need]) return;                                       // ชื่อไม่ตรงและไม่ได้ยืนยัน ไม่แตะแถวนี้เลย
      const r = all[pl.i], g = parse_(r); let dirty = 0;
      pl.set.forEach(q => {
        if (q.neu) { g.push({ s: q.s, c: q.c, g: q.v }); dirty++; k++; return; }
        const o = g.filter(z => z.s === q.s)[0];
        if (q.cr) { if (yes[q.id]) { o.c = q.cr; dirty++; } return; }
        if (q.quiet) { o.f = q.seen; dirty++; return; }
        if (q.fill) { o.g = q.v; if ('f' in o || 'g_orig' in o) o.f = q.v; dirty++; k++; return; }
        if (!yes[q.id]) { if (q.k === 'conf') { o.f = q.v; dirty++; } return; }     // เลือกคงของเว็บ: จำไว้ว่าเห็นค่านี้แล้ว ไม่ถามซ้ำ
        if (!('g_orig' in o)) o.g_orig = o.g;
        o.g = q.v; o.f = q.v; dirty++; k++;
      });
      if (!dirty) return;
      const r2 = pack_(r, g); upd.push([pl.i, r2]); his.push([id, at, me.name, r[C.ID], JSON.stringify(r), JSON.stringify(r2)]);
    });
    if (!his.length) return { id: '', cells: 0, rows: 0, added: 0 };
    const bk = CacheService.getScriptCache(); if (!bk.get('bk')) { backup_('ก่อนนำเข้า ' + T[0].cls.replace('/', '-') + ' ' + T[0].y); bk.put('bk', '1', 900); }   // อัปหลายห้องติดกันใช้ชุดเดียว · ย้อนรายห้องใช้ประวัติแถว
    const sum = 'บันทึก ' + k + ' ช่อง · รูปใหม่ ' + neu.length + ' · คงผลที่แก้ไว้ ' + d.n.kept;
    add_(HIS, his); add_(IMP, [[id, at, me.name, txt_(p.file, 120), T[0].cls + ' ปี ' + T[0].y, sum, 'ใช้งาน']]);   // จดประวัติก่อนเขียนจริง
    put_(upd); add_(DB, neu);
    add_(LOGE, [[at, me.name, 'นำเข้าไฟล์', '', T[0].cls + ' ปี ' + T[0].y + ' · ' + sum]]);
    return { id, cells: k, rows: upd.length, added: neu.length, kept: d.n.kept };
  });
}
function put_(list) {                                                            // เขียนเฉพาะแถวที่เปลี่ยน รวมแถวติดกันเป็นชุด
  const s = sh_(DB); list.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < list.length;) { let j = i + 1; while (j < list.length && list[j][0] === list[j - 1][0] + 1) j++; s.getRange(list[i][0] + 2, 1, j - i, W).setNumberFormat('@').setValues(list.slice(i, j).map(x => x[1].map(safe_))); i = j; }
}
function imports_() { return { list: rows_(IMP).reverse().slice(0, 200).map(r => ({ id: r[0], at: r[1], by: r[2], file: r[3], cls: r[4], sum: r[5], st: r[6] })) }; }

/* ย้อนการนำเข้า: คืนทีละช่อง เฉพาะช่องที่ยังเป็นค่าที่การนำเข้านั้นใส่ไว้ ช่องที่มีคนแก้หลังจากนั้นไม่แตะ */
function undo_(p, me) {
  return lock_(() => {
    const s = sh_(IMP), L = rows_(IMP), q = L.findIndex(r => r[0] === String(p.id)); if (q < 0 || !p.id) throw new Error('ไม่พบการนำเข้านี้');
    if (L[q][6] !== 'ใช้งาน') throw new Error('การนำเข้านี้ย้อนไปแล้ว');
    const all = rows_(DB), ix = {}; all.forEach((r, i) => { ix[r[C.ID]] = i; });
    const upd = [], del = [], his = [], at = now_(), uid = 'ย้อน ' + p.id; let skip = 0;
    rows_(HIS).filter(h => h[0] === String(p.id)).forEach(h => {
      const i = ix[h[3]]; if (i === undefined) { skip++; return; }
      const cur = all[i], aft = JSON.parse(h[5]);
      if (!h[4]) { if (cur[C.G] === aft[C.G]) { del.push(i); his.push([uid, at, me.name, h[3], JSON.stringify(cur), '']); } else skip++; return; }
      const bg = parse_(JSON.parse(h[4])), ag = parse_(aft), cg = parse_(cur), out = [];
      cg.forEach(x => {
        const a = ag.filter(z => z.s === x.s)[0], b = bg.filter(z => z.s === x.s)[0];
        if (!a || JSON.stringify(a) !== JSON.stringify(x)) { if (a && JSON.stringify(a) !== JSON.stringify(b)) skip++; out.push(x); } else if (b) out.push(b);
      });
      const r2 = pack_(cur, out); if (r2[C.G] !== cur[C.G]) { upd.push([i, r2]); his.push([uid, at, me.name, h[3], JSON.stringify(cur), JSON.stringify(r2)]); }
    });
    backup_('ก่อนย้อนการนำเข้า'); add_(HIS, his); put_(upd);
    del.sort((a, b) => b - a).forEach(i => sh_(DB).deleteRow(i + 2));
    s.getRange(q + 2, 7).setValue('ย้อนแล้ว ' + at + ' โดย ' + me.name);
    add_(LOGE, [[at, me.name, 'ย้อนการนำเข้า', '', L[q][4] + ' · คืน ' + (upd.length + del.length) + ' แถว · ไม่แตะเพราะแก้ภายหลัง ' + skip]]);
    return { rows: upd.length, removed: del.length, skip };
  });
}

/* ========================= แก้เกรดในเว็บ ========================= */
function edit_(p, me) {
  const v = val_(p.v); if (v === '' || !okG_(v)) throw new Error('เกรดต้องเป็น 0 ร มส หรือ 1 ถึง 4');
  return lock_(() => {
    const all = rows_(DB), i = all.findIndex(r => r[C.ID] === String(p.id)); if (i < 0) throw new Error('ไม่พบข้อมูลแถวนี้');
    const r = all[i], g = parse_(r), o = g.filter(x => key_(x.s) === key_(p.s))[0]; if (!o) throw new Error('ไม่พบรายวิชานี้');
    const now = val_(o.g); if (now !== val_(p.old)) throw new Error('มีคนแก้วิชานี้ไปก่อนแล้ว ให้เปิดดูใหม่');
    if (now === v) throw new Error('เกรดเหมือนเดิม');
    if (!('f' in o)) o.f = base_(o);
    if (!('g_orig' in o)) o.g_orig = o.g;
    o.g = v; const r2 = pack_(r, g), at = now_();
    add_(HIS, [['แก้เกรด', at, me.name, r[C.ID], JSON.stringify(r), JSON.stringify(r2)]]); put_([[i, r2]]);
    add_(LOGE, [[at, me.name, 'แก้เกรด', r[C.SID], 'เทอม ' + r[C.T] + '/' + r[C.Y] + ' ' + key_(o.s) + ' จาก ' + (now || 'ว่าง') + ' เป็น ' + v]]);
    return { g };
  });
}
