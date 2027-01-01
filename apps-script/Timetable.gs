/* ระบบตารางสอน (เว็บงานวิชาการ) โรงเรียนบาลีสาธิตศึกษา มจร วข.เชียงใหม่ — เซิร์ฟเวอร์ (Google Apps Script)
 * หน้าเว็บ: docs/tt/ · ล็อกอินร่วมกับระบบลงเวลา NFC · แยกจากระบบผลการเรียน (คนละชีต คนละโปรเจกต์)
 * ติดตั้ง: 1) เปิดชีต "งานวิชาการ — ตารางสอน" → ส่วนขยาย → Apps Script วางไฟล์นี้  2) เลือก setup → Run → อนุญาตสิทธิ์  3) Deploy → New deployment → Web app · Execute as: Me · Who has access: Anyone
 * สิทธิ์: แอดมิน NFC และชื่อในแท็บ "สิทธิ์" = จัดตาราง · ครูที่ล็อกอินแล้ว = ดูเฉพาะตารางที่ประกาศใช้
 *
 * ข้อมูล: 1 ตาราง = 1 ไฟล์ JSON ในโฟลเดอร์ DATA · แท็บ "ตาราง" เก็บชื่อ สถานะ และเลขรุ่น (rev)
 * เว็บเดิม: อ่านอย่างเดียวผ่าน old_() จุดเดียว คืนเฉพาะข้อความ จึงเขียนกลับไม่ได้ */
const TVER = '2570-01-01b', TTZ = 'Asia/Bangkok';
const T_SHEET = '1ZG9awS9f0nWCqasR_Q_OGz4fTGPl-D44UJtx3A_tGjA', T_DATA = '1aZYYXpFnXHKJixzFpyQPTv1hcU2fXCJv', T_BK = '1wGp_3MOLPf3mlIEUpScDP-MiiWKLt95g';
const OLD_DATA = '12v2FPDTXKui5eMB9YC-OOxh0FdwwMm2-';                            // โฟลเดอร์ของเว็บเดิม อ่านอย่างเดียว
const NFC = 'https://script.google.com/macros/s/AKfycbwCg4F2MIu7Ge8zfzWSkV4qe7f4RK8WrN6d89D5ZH4WZ4TePln5mbQ9XbBFiCxkZ2tF/exec';
const DUTY = '1etc_F3VG85EzOpzsI3yMlDDN5p71jqCm3_FZviwLtWg';                             // ชีตระบบเวร/โฮมรูม อ่านอย่างเดียว (ครูประจำชั้น)
const LIST = 'ตาราง', TLOG = 'Log', TPERM = 'สิทธิ์';
const THEAD = { 'ตาราง': ['รหัส', 'ชื่อ', 'สถานะ', 'รุ่น', 'แก้ล่าสุด', 'ผู้แก้', 'ไฟล์', 'สำรองล่าสุด'], 'Log': ['เมื่อ', 'ผู้ทำ', 'ทำอะไร', 'ตาราง', 'รายละเอียด'], 'สิทธิ์': ['ชื่อ-สกุล (ตรงกับระบบลงเวลา)', 'หมายเหตุ'] };
const L = { ID: 0, NAME: 1, ST: 2, REV: 3, AT: 4, BY: 5, FILE: 6, BK: 7 };         // สถานะ: ประกาศใช้ / ร่าง / ลบ
const BK_MIN = 10, BK_ALL = 3, BK_DAY = 120;                                      // สำรองไม่ถี่กว่า 10 นาที · เก็บทุกชุด 3 วัน · จากนั้นวันละชุด 120 วัน

/* ---------- ติดตั้ง ---------- */
function setup() {
  Object.keys(THEAD).forEach(n => sh_(n));
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'pruneBackups') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('pruneBackups').timeBased().everyDays(1).atHour(3).inTimezone(TTZ).create();
  let n = 0; if (!rows_(LIST).length) old_().forEach(o => { lock_(() => create_(o.name, clean_(JSON.parse(o.text)), 'ติดตั้ง', o.now ? 'ประกาศใช้' : 'ร่าง', 'คัดลอกจากเว็บเดิม')); n++; });
  if (!rows_(TPERM).length) Logger.log('อย่าลืมใส่ชื่อผู้จัดตารางในแท็บ สิทธิ์');
  Logger.log('พร้อมแล้ว · คัดลอกจากเว็บเดิม ' + n + ' ตาราง · มีทั้งหมด ' + rows_(LIST).length);
}

/* ---------- รับคำขอ ---------- */
const TACT = {
  list: { fn: (p, me) => ({ me, ver: TVER, list: list_(me) }) }, load: { fn: load_ }, home: { fn: home_ },
  save: { fn: save_, ed: 1 }, create: { fn: new_, ed: 1 }, rename: { fn: rename_, ed: 1 }, publish: { fn: publish_, ed: 1 }, remove: { fn: remove_, ed: 1 }, unremove: { fn: unremove_, ed: 1 },
  backups: { fn: backups_, ed: 1 }, restore: { fn: restore_, ed: 1 }, oldlist: { fn: () => ({ old: old_().map(o => ({ name: o.name, at: o.at })) }), ed: 1 }, oldcopy: { fn: oldcopy_, ed: 1 }
};
function doGet() { return ContentService.createTextOutput(TVER); }
function doPost(e) {
  let p = {};
  try {
    p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const a = Object.prototype.hasOwnProperty.call(TACT, p.action) ? TACT[p.action] : null; if (!a) throw new Error('ไม่รู้จักคำสั่งนี้');
    const me = who_(p); if (a.ed && !me.editor) throw new Error('เฉพาะผู้ดูแลระบบและหัวหน้าฝ่ายวิชาการ');
    return json_(Object.assign({ ok: true }, a.fn(p, me)));
  } catch (err) { if (err.name !== 'Error') console.error(p.action, err && err.stack); return json_(Object.assign({ ok: false, error: String(err.message || err), code: err.code || '' }, err.extra || {})); }
}

/* ---------- ตัวช่วย ---------- */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function sh_(n) { const b = SpreadsheetApp.openById(T_SHEET); let s = b.getSheetByName(n); if (!s) { s = b.insertSheet(n); s.getRange(1, 1, 1, THEAD[n].length).setValues([THEAD[n]]).setFontWeight('bold'); s.setFrozenRows(1); } return s; }
function str_(v) { return v instanceof Date ? Utilities.formatDate(v, TTZ, 'yyyy-MM-dd HH:mm:ss') : String(v == null ? '' : v); }
function rows_(n) { const s = sh_(n), k = s.getLastRow(); return k < 2 ? [] : s.getRange(2, 1, k - 1, THEAD[n].length).getValues().map(r => r.map(str_)); }
function put_(n, i, r) { const s = sh_(n); i = i || s.getLastRow() + 1; if (i > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 200); s.getRange(i, 1, 1, r.length).setNumberFormat('@').setValues([r.map(v => typeof v === 'string' && /^[=+]/.test(v) ? "'" + v : v)]); }
function now_() { return Utilities.formatDate(new Date(), TTZ, 'yyyy-MM-dd HH:mm:ss'); }
function lock_(fn) { const l = LockService.getScriptLock(); l.waitLock(30000); try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function norm_(s) { return String(s || '').replace(/[\s\u200b-\u200d\ufeff]/g, '').replace(/\u0E4D\u0E32/g, '\u0E33').replace(/^(นางสาว|น\.ส\.|นาง|นาย)/, ''); }
function log_(me, what, t, more) { put_(TLOG, 0, [now_(), me.name, what, t, String(more || '').slice(0, 500)]); }
function err_(m, code, extra) { const e = new Error(m); e.code = code; e.extra = extra; return e; }
function name_(v) { const s = String(v || '').replace(/[\u0000-\u001f<>"'`&\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); if (!s) throw new Error('ใส่ชื่อตารางก่อน'); return s; }
function who_(p) {
  const tok = String(p.sess || ''); if (!/^[a-f0-9]{40,80}$/i.test(tok)) throw err_('กรุณาเข้าสู่ระบบด้วย LINE', 'login');
  const c = CacheService.getScriptCache(), k = 'w:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok)); let u = JSON.parse(c.get(k) || 'null');
  if (!u) {
    let r; try { r = JSON.parse(UrlFetchApp.fetch(NFC, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'whoami', sess: tok }), muteHttpExceptions: true }).getContentText()); } catch (e) { throw new Error('ติดต่อระบบลงเวลาไม่ได้ชั่วคราว ลองใหม่อีกครั้ง'); }
    if (!r || !r.ok) throw new Error('ระบบลงเวลาตอบกลับไม่สำเร็จ'); if (!r.me || !r.me.key) throw err_('หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบด้วย LINE อีกครั้ง', 'login');
    u = { name: String(r.me.name), role: String(r.me.realRole || r.me.role) }; c.put(k, JSON.stringify(u), 300);
  }
  const admin = u.role === 'admin', n = norm_(u.name);
  return { name: u.name, admin, editor: admin || (n.length > 3 && rows_(TPERM).some(r => norm_(r[0]) === n)) };
}

/* ---------- หน้าครู: ครูประจำชั้นจากโฮมรูม + วันหยุด/วันพระจากระบบลงเวลา (อ่านอย่างเดียวทั้งคู่) ----------
 * ส่วนไหนดึงไม่ได้ บอกหน้าเว็บตรงๆ (hrErr/holErr) ตารางยังเปิดได้ */
function home_(p) {
  const f = find_(p.id), m = /(\d)\s*\/\s*(25\d\d)/.exec(f.r[L.NAME]), o = { hr: [], hol: {}, brk: [] };
  try { if (m) o.hr = memo_('hr:' + m[2] + m[1], 300, () => homeroom_(String(m[2] - 543), m[1])); } catch (e) { console.error('home hr', e && e.stack); o.hrErr = 1; }
  try { const h = memo_('hol', 600, holidays_); o.hol = h.hol; o.brk = h.brk; } catch (e) { console.error('home hol', e && e.stack); o.holErr = 1; }
  return o;
}
/* จำไว้สั้นๆ · ต้นทางล่มชั่วคราวใช้ค่าล่าสุดที่เคยได้ (ไม่เกิน 6 ชม.) */
function memo_(k, sec, fn) {
  const c = CacheService.getScriptCache(), a = c.get(k); if (a) return JSON.parse(a);
  try { const v = JSON.stringify(fn()); c.put(k, v, sec); c.put(k + ':old', v, 21600); return JSON.parse(v); } catch (e) { const b = c.get(k + ':old'); if (b) { console.error('ใช้ค่าเดิมแทน ' + k, e); return JSON.parse(b); } throw e; }
}
function homeroom_(y, t) {
  const b = SpreadsheetApp.openById(DUTY), get = (n, w) => { const s = b.getSheetByName(n); if (!s) throw new Error('ไม่พบแท็บ ' + n); const k = s.getLastRow(); return k < 2 ? [] : s.getRange(2, 1, k - 1, w).getValues().map(r => r.map(str_)); };
  const who = {}; get('บุคคล', 3).forEach(r => { who[r[0]] = (r[1] + ' ' + r[2]).trim(); });
  return get('ห้องโฮมรูม', 8).filter(r => r[1] === y && r[2] === t).map(r => ({ c: r[3], w: r[4], n: [r[6] || who[r[5]]].concat(r[7].split(',').map(x => who[x.trim()])).filter(Boolean) }));
}
function holidays_() {
  const d = n => Utilities.formatDate(new Date(Date.now() + n * 864e5), TTZ, 'yyyy-MM-dd');
  const r = JSON.parse(UrlFetchApp.fetch(NFC, { method: 'post', contentType: 'text/plain', payload: JSON.stringify({ action: 'holidays', from: d(-14), to: d(60) }), muteHttpExceptions: true }).getContentText()); if (!r || !r.ok) throw new Error('ระบบลงเวลาไม่ส่งวันหยุด');
  const o = { hol: {}, brk: [] }; (r.holidays || []).forEach(x => { o.hol[x.date] = String(x.name); }); (r.academic || []).forEach(x => { if (x.type === 'ปิดภาค') o.brk.push([x.from, x.to]); }); return o;
}

/* ---------- ข้อมูลตาราง ---------- */
/* รับเฉพาะโครงที่รู้จัก ตัดอักขระที่ใช้แทรกโค้ดในหน้าเว็บ และไม่ยอมรับข้อมูลที่ขาดส่วนหลัก (กันหน้าเว็บที่โหลดไม่เสร็จมาทับ) */
function clean_(d) {
  const A = ['teacherList', 'classList', 'subjectMapping', 'schedules', 'activities']; if (!d || A.some(k => !Array.isArray(d[k]))) throw new Error('ข้อมูลตารางไม่ครบ จึงไม่บันทึก');
  const walk = (v, n) => { if (n > 6) return null; if (typeof v === 'string') return v.replace(/[<>"`]/g, '').slice(0, 2000); if (typeof v === 'number') return isFinite(v) ? v : 0; if (Array.isArray(v)) return v.slice(0, 5000).map(x => walk(x, n + 1)); if (v && typeof v === 'object') { const o = {}; Object.keys(v).slice(0, 300).forEach(k => { o[String(k).replace(/[<>"`]/g, '')] = walk(v[k], n + 1); }); return o; } return typeof v === 'boolean' ? v : null; };
  const o = {}; A.concat('print').forEach(k => { if (k in d) o[k] = walk(d[k], 0); }); return o;
}
function find_(id) { const a = rows_(LIST), i = a.findIndex(r => r[L.ID] === String(id)); if (i < 0) throw new Error('ไม่พบตารางนี้ อาจถูกลบไปแล้ว'); return { r: a[i], i: i + 2, all: a }; }
function pub_(r) { return { id: r[L.ID], name: r[L.NAME], st: r[L.ST], rev: +r[L.REV], at: r[L.AT], by: r[L.BY] }; }
function list_(me) { return rows_(LIST).filter(r => me.editor || r[L.ST] === 'ประกาศใช้').map(pub_).sort((a, b) => (b.st === 'ประกาศใช้') - (a.st === 'ประกาศใช้') || (a.at < b.at ? 1 : -1)); }
function load_(p, me) { const f = find_(p.id); if (!me.editor && f.r[L.ST] !== 'ประกาศใช้') throw new Error('ตารางนี้ยังไม่ประกาศใช้'); return { t: pub_(f.r), data: JSON.parse(DriveApp.getFileById(f.r[L.FILE]).getBlob().getDataAsString('UTF-8')) }; }
function create_(name, data, by, st, why) {
  if (rows_(LIST).some(r => r[L.ST] !== 'ลบ' && r[L.NAME] === name)) throw new Error('มีตารางชื่อ ' + name + ' อยู่แล้ว');
  const id = 't' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), f = DriveApp.getFolderById(T_DATA).createFile(id + '.json', JSON.stringify(data), 'text/plain');
  const r = [id, name, st || 'ร่าง', '1', now_(), by, f.getId(), '']; put_(LIST, 0, r); log_({ name: by }, 'สร้าง', name, why); return r;
}
function snap_(r, tag) {
  const at = now_(); DriveApp.getFolderById(T_BK).createFile(r[L.ID] + '_' + at.replace(/[-: ]/g, '') + '_' + tag + '.json', DriveApp.getFileById(r[L.FILE]).getBlob().getDataAsString('UTF-8'), 'text/plain'); return at;
}
function write_(f, data, me, why, force) {
  const r = f.r, last = r[L.BK] ? new Date(r[L.BK].replace(' ', 'T') + '+07:00').getTime() : 0;
  if (force || Date.now() - last > BK_MIN * 60000) r[L.BK] = snap_(r, force ? 'ก่อนกู้คืน' : 'อัตโนมัติ');
  DriveApp.getFileById(r[L.FILE]).setContent(JSON.stringify(data)); r[L.REV] = String(+r[L.REV] + 1); r[L.AT] = now_(); r[L.BY] = me.name; put_(LIST, f.i, r); if (why) log_(me, why, r[L.NAME]); return { t: pub_(r) };
}
/* บันทึกได้ต่อเมื่อเริ่มจากรุ่นล่าสุด: เปิดสองเครื่องพร้อมกัน เครื่องที่มาทีหลังจะถูกเตือน ไม่ทับงานอีกเครื่อง */
function save_(p, me) {
  const data = clean_(p.data);
  return lock_(() => { const f = find_(p.id); if (f.r[L.ST] === 'ลบ') throw new Error('ตารางนี้ถูกลบแล้ว'); if (+f.r[L.REV] !== +p.rev) throw err_('มีการแก้จากเครื่องอื่น', 'conflict', { t: pub_(f.r) }); return write_(f, data, me); });
}
function new_(p, me) {
  const name = name_(p.name);
  return lock_(() => { let d = { teacherList: [], classList: [], subjectMapping: [], schedules: [], activities: [] }; if (p.data) d = clean_(p.data); else if (p.from) d = JSON.parse(DriveApp.getFileById(find_(p.from).r[L.FILE]).getBlob().getDataAsString('UTF-8')); return { t: pub_(create_(name, d, me.name, 'ร่าง', p.from ? 'ทำสำเนา' : '')) }; });
}
function meta_(p, me, what, fn) { return lock_(() => { const f = find_(p.id), was = f.r[L.NAME]; fn(f); put_(LIST, f.i, f.r); log_(me, what, was, f.r[L.NAME] !== was ? '→ ' + f.r[L.NAME] : f.r[L.ST]); return { t: pub_(f.r) }; }); }
function rename_(p, me) { const n = name_(p.name); return meta_(p, me, 'เปลี่ยนชื่อ', f => { if (f.all.some(r => r[L.ID] !== f.r[L.ID] && r[L.ST] !== 'ลบ' && r[L.NAME] === n)) throw new Error('มีตารางชื่อ ' + n + ' อยู่แล้ว'); f.r[L.NAME] = n; }); }
function publish_(p, me) { return meta_(p, me, 'ประกาศใช้', f => { if (f.r[L.ST] === 'ลบ') throw new Error('ตารางนี้ถูกลบแล้ว'); f.r[L.ST] = p.on ? 'ประกาศใช้' : 'ร่าง'; }); }
function remove_(p, me) { return meta_(p, me, 'ลบ', f => { if (f.r[L.ST] === 'ประกาศใช้') throw new Error('ตารางนี้ประกาศใช้อยู่ ให้เลิกประกาศก่อนจึงลบได้'); f.r[L.ST] = 'ลบ'; }); }   // ไฟล์ยังอยู่ กู้คืนได้
function unremove_(p, me) { return meta_(p, me, 'กู้คืนตารางที่ลบ', f => { if (f.all.some(r => r[L.ID] !== f.r[L.ID] && r[L.ST] !== 'ลบ' && r[L.NAME] === f.r[L.NAME])) f.r[L.NAME] += ' (กู้คืน)'; f.r[L.ST] = 'ร่าง'; }); }

/* ---------- สำรอง / กู้คืน ---------- */
function files_(folder) { const it = DriveApp.getFolderById(folder).getFiles(), a = []; while (it.hasNext()) a.push(it.next()); return a; }
function bk_(f) { const m = /^(t[0-9a-z]+)_(\d{14})_(.*)\.json$/.exec(f.getName()); return m ? { f, id: m[1], at: m[2], tag: m[3] } : null; }
function backups_(p) { const id = find_(p.id).r[L.ID]; return { bk: files_(T_BK).map(bk_).filter(b => b && b.id === id).sort((a, b) => a.at < b.at ? 1 : -1).slice(0, 200).map(b => ({ k: b.at, tag: b.tag })) }; }
function restore_(p, me) {
  return lock_(() => { const f = find_(p.id), b = files_(T_BK).map(bk_).filter(x => x && x.id === f.r[L.ID] && x.at === String(p.k))[0]; if (!b) throw new Error('ไม่พบชุดสำรองนี้'); const d = clean_(JSON.parse(b.f.getBlob().getDataAsString('UTF-8'))); return write_(f, d, me, 'กู้คืนชุด ' + p.k, true); });
}
function keep_(list, now) { const day = {}; return list.slice().sort((a, b) => a.at < b.at ? 1 : -1).filter(b => { const t = new Date(b.at.replace(/(....)(..)(..)(..)(..)(..)/, '$1-$2-$3T$4:$5:$6+07:00')).getTime(), age = (now - t) / 864e5, k = b.id + b.at.slice(0, 8); if (age < BK_ALL) return true; if (age > BK_DAY || day[k]) return false; return day[k] = true; }); }
function pruneBackups() { const a = files_(T_BK).map(bk_).filter(Boolean), last = {}; a.forEach(b => { if (!last[b.id] || last[b.id] < b.at) last[b.id] = b.at; }); const k = keep_(a, Date.now()); a.forEach(b => { if (k.indexOf(b) < 0 && b.at !== last[b.id]) b.f.setTrashed(true); }); }

/* ---------- เว็บเดิม (อ่านอย่างเดียว) ---------- */
function old_() { return files_(OLD_DATA).map(f => { const m = /^TimetableDB_(.+)\.json$/.exec(f.getName()); return m ? { name: m[1].replace(/_/g, ' ').replace(/^ตารางสอน (\d) (\d{4})/, 'ตารางสอน $1/$2'), raw: m[1], at: str_(f.getLastUpdated()), text: f.getBlob().getDataAsString('UTF-8') } : null; }).filter(o => o && o.text.length > 5).map(o => { if (/2_2569.*ใช้ตัวนี้/.test(o.raw)) o.now = 1; return o; }); }
function oldcopy_(p, me) { const o = old_().filter(x => x.name === p.name)[0]; if (!o) throw new Error('ไม่พบตารางนี้ในเว็บเดิม'); return lock_(() => ({ t: pub_(create_(name_(o.name + ' (เว็บเดิม ' + now_().slice(5, 16) + ')'), clean_(JSON.parse(o.text)), me.name, 'ร่าง', 'คัดลอกจากเว็บเดิม')) })); }
