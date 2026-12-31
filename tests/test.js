// ข้อมูลสมมติทั้งหมด
const fs = require('fs'), path = require('path'); require('./mock.js');
const SRC = fs.readFileSync(path.join(__dirname, '../apps-script/Grades.gs'), 'utf8');
let bad = 0; const ok = (n, c, x) => { console.log((c ? '✓ ' : '✗ ') + n + (c ? '' : ' → ' + JSON.stringify(x))); bad += !c; };
const H = ['RecordID', 'FileID', 'StudentID', 'FirstName', 'LastName', 'Class', 'Year', 'Term', 'GradesJSON', 'HasIssue'];
const S1 = [' ท 21101', ' ค 21101', ' ว 21101'], S2 = [' ท 21102', ' ค 21102', ' ว 21102'], sid = i => '1000000' + i, FN = ['', 'สามเณรหนึ่ง', 'สามเณรสอง', 'สามเณรสาม', 'พระสี่'], LN = ['', 'ใจดี', 'มีสุขยิ่ง', 'รักเรียน', 'กล้าหาญ'];
const row = (id, i, t, g) => [id, 'old', Number(sid(i)), FN[i], LN[i], 'ม.1/1', 2569, t, JSON.stringify(g), 'No'], G = (S, v) => S.map((s, i) => ({ s, c: 1, g: v[i] }));
const seed = () => { const c = G(S1, [4, '2', 3]); c[1].g_orig = 'ร'; return [H, row('a1', 1, 1, c), row('a2', 2, 1, G(S1, ['ร', 3, 2.5])), row('a3', 3, 1, G(S1, [4, 4, 4])), row('b1', 1, 2, G(S2, ['', '', ''])), row('b2', 2, 2, G(S2, ['', '', '']))]; };
const U = { a: { key: 'T1', name: 'พระแอดมิน', role: 'admin' }, b: { key: 'T2', name: 'นางวิชาการ ใจงาม', role: 'teacher' }, c: { key: 'T3', name: 'นายครู ทั่วไป', role: 'teacher' }, d: { key: 'T4', name: 'ผู้บริหาร หนึ่ง', role: 'exec' } };
let g, A; const fresh = d => { g = makeGas({ GradesDB: d || seed(), 'สิทธิ์': [['ชื่อ', 'หมายเหตุ'], ['นางวิชาการ ใจงาม', '']] }, p => ({ ok: true, me: U[p.sess[0]] || null })); A = loadGas(SRC, g.env); };
const call = (u, action, p) => JSON.parse(A.doPost({ postData: { contents: JSON.stringify({ ...p, action, sess: u ? u.repeat(48) : '' }) } }));
console.error = () => {};
const file = (t1, t2) => ({ file: 'เกรดม.1.1.xls', terms: [t1, t2].map((m, k) => m && ({ y: '2569', t: String(k + 1), cls: 'ม.1/1', rows: Object.keys(m).map(i => ({ no: i, sid: sid(i), fn: FN[i], ln: LN[i], g: G(k ? S2 : S1, m[i]) })) })).filter(Boolean) });
const db = () => g.S.GradesDB.d.slice(1).filter(r => r[0]), cell = (id, k) => JSON.parse(db().find(r => r[0] === id)[8])[k], B = ['', '', ''];
const go = (f, ch, u = 'a') => { const v = call(u, 'preview', f); return { v, r: call(u, 'commit', { ...f, sig: v.sig, ch }) }; };
fresh();
ok('ไม่ล็อกอิน เข้าไม่ได้', call('', 'student', { sid: sid(1) }).code === 'login'); ok('session ปลอม เข้าไม่ได้', call('e', 'student', { sid: sid(1) }).code === 'login');
['preview', 'commit', 'undo', 'edit', 'imports'].forEach(x => { ok('ครูทั่วไปเรียก ' + x + ' ไม่ได้', /เฉพาะ/.test(call('c', x, {}).error)); ok('ผู้บริหารเรียก ' + x + ' ไม่ได้', /เฉพาะ/.test(call('d', x, {}).error)); });
ok('หัวหน้าฝ่ายวิชาการนำเข้าได้', call('b', 'imports').ok); ok('ครูดูเกรดได้และลง Log', call('c', 'student', { sid: sid(1) }).rows.length === 1 && g.S['Log การดู'].d[1][1] === 'นายครู ทั่วไป'); ok('คำสั่งแปลกปลอมไม่ทำงาน', !call('a', 'constructor').ok && !call('a', 'put_').ok);
{ const b = call('c', 'boot'); ok('ครูเห็นรายชื่อ ไม่มีเกรดรายวิชาในรายการรวม', b.ok && b.list.length === 3 && !JSON.stringify(b.list).includes('21101') && !b.me.editor, b); ok('เทอมที่ว่างทั้งเทอมไม่ทำให้เกรดเฉลี่ยหาย', b.list[0].x === '3.00' && b.list[0].t.length === 1, b.list[0]); ok('ค้าง ร บอกจำนวน', b.list[1].w === 'ค้าง 1 วิชา' && b.list[1].t[0][4] === 1, b.list[1]);
  const t = call('c', 'track', { lv: 'ม.1', y: '2569' }); ok('รายงานติดตาม', t.all === 3 && t.list.length === 1 && t.list[0].s[0][3] === 'ท21101', t); ok('เกรดที่แก้แล้วแสดงค่าเดิม', call('c', 'student', { sid: sid(1) }).rows[0].g[1].o === 'ร');
  ['logs', 'issues', 'sync', 'reset'].forEach(x => ok('ครูทั่วไปเรียก ' + x + ' ไม่ได้', /เฉพาะ/.test(call('c', x, {}).error))); ok('ดู Log ได้', call('b', 'logs', { k: 'view' }).list.length === 4, call('b', 'logs', { k: 'view' })); ok('ตรวจข้อมูลผิดปกติ', call('b', 'issues').noid.length === 0); }
{ const d = seed(); d.push(row('p1', 4, 1, G(S1, [3, 3, 3])), row('p2', 4, 2, G(S2, ['มส', 'มส', 'มส'])), ['p3', 'o', 10000008, 'สามเณรแปด', 'มีเกรด', 'ม.1/1', 2569, 2, JSON.stringify(G(S2, [2, 2, 2])), '']); const f = ['ร', 'ร', 'มส']; d.push(['q1', 'o', 10000005, 'สามเณรกลับมา', 'เรียนต่อ', 'ม.1/1', 2568, 2, JSON.stringify(G(S1, f)), ''], ['q2', 'o', 10000005, 'สามเณรกลับมา', 'เรียนต่อ', 'ม.2/1', 2569, 1, JSON.stringify(G(S1, [4, 4, 4])), ''], ['z1', 'o', 10000005 + 1, 'สามเณรซ้ำ', 'หนึ่ง', 'ม.1/1', 2569, 1, JSON.stringify(G(S1, [4, 0, 'ร'])), ''], ['z2', 'o', 10000005 + 1, 'พระต่างองค์', 'สองคน', 'ม.5/2', 2569, 1, JSON.stringify(G(S1, [1, 1, 1])), '']); fresh(d);
  const b = call('c', 'boot').list, X = i => b.find(x => x.i === String(i)); ok('ติดทั้งเทอมล่าสุด = พัก เฉลี่ยคิดจากเทอมที่เรียน', X(sid(4)).k === 1 && X(sid(4)).x === '3.00' && X(sid(4)).t[1][7] === 2, X(sid(4))); ok('ติดทั้งเทอมแล้วกลับมาเรียน ยังนับว่าค้าง', X(10000005).k === 0 && X(10000005).t[0][7] === 1 && X(10000005).w === 'ค้าง 3 วิชา', X(10000005)); ok('รหัสเดียวสองคนในเทอมเดียวกัน มีป้าย', X(10000006).d === 1 && X(sid(1)).d === 0);
  const t = call('c', 'track', { lv: 'ม.1', y: '2569' }); ok('รายงานติดตามแยกคนพัก', t.off.length === 1 && t.off[0].from === '2/2569' && !t.list.some(x => x.i === sid(4)), t.off); fresh(); }
{ const mk = done => { const d = seed(); d.push(row('u1', 4, 1, G(S1, [3, 3, 3])), row('u2', 4, 2, G(S2, ['มส', 'มส', 'มส'])), row('u3', 5, 2, G(S2, done ? [4, 4, 4] : ['', '', '']))); fresh(d); return call('c', 'boot').list.find(x => x.i === String(sid(4))); };
  const a = mk(false); ok('เทอมที่ห้องยังไม่อัปโหลด ร/มส ค้างไม่นับและไม่ขึ้นพัก', a.k === 0 && a.t.length === 1 && a.x === '3.00', a); const b = mk(true); ok('อัปโหลดเทอมนั้นแล้ว จึงขึ้นพัก', b.k === 1 && b.t.length === 2, b); fresh(); }
// รอบปลายเทอม 1: ไฟล์มีเทอม 2 ว่าง
const F1 = file({ 1: [4, 'ร', 3], 2: ['ร', 3, 2.5], 3: [4, 4, 4], 4: [3, 3, 3] }, { 1: B, 2: B, 3: B, 4: B });
let x = go(F1); ok('อัปซ้ำ: เกรดที่แก้แล้วไม่ถูกไฟล์เก่าทับ', cell('a1', 1).g === '2' && x.v.n.kept === 1 && x.r.kept === 1, x); ok('รูปใหม่เพิ่มแถวเดียว เทอม 2 ว่างไม่สร้างแถว', x.r.added === 1 && db().length === 6, x.r);
x = go(F1); ok('อัปไฟล์เดิมอีกครั้ง ไม่มีอะไรเปลี่ยน', x.r.id === '' && db().length === 6, x.r);
// รอบปลายปี: ไฟล์เดิมทั้งปี เทอม 2 มีเกรด · เทอม 1 มีผลแก้ใหม่
const F2 = file({ 1: [4, 'ร', 3], 2: [2, 3, 2.5], 3: [4, 3.5, 4], 4: [3, 3, 3] }, { 1: [0, 'ร', 4], 2: [1, 2, 3], 3: [4, 4, 4], 4: ['มส', 2, 2] });
x = go(F2, null, 'b'); ok('เทอม 2 เติมในแถวว่างเดิม ไม่ซ้อน', db().length === 8 && new Set(db().map(r => r[2] + '|' + r[7])).size === 8, db().length); ok('เกรด 0 ไม่หาย', cell('b1', 0).g === '0' && db().find(r => r[0] === 'b1')[9] === 'Yes', cell('b1', 0));
ok('ร ที่ไฟล์มีผลใหม่ ปรับให้และจำค่าเดิม', cell('a2', 0).g === '2' && cell('a2', 0).g_orig === 'ร', cell('a2', 0)); ok('เกรดปกติที่เปลี่ยน ไม่ทับจนกว่าจะติ๊ก', cell('a3', 1).g === 4 && x.v.items.some(i => i.k === 'chg' && i.a === '4' && i.b === '3.5' && !i.on), x.v.items); ok('เทอม 1 ที่แก้ในเว็บยังอยู่', cell('a1', 1).g === '2');
x = go(F2, { [sid(3) + '1ค21101']: true }); ok('ติ๊กแล้วจึงเปลี่ยน', cell('a3', 1).g === '3.5');
x = go(F1); ok('เผลออัปไฟล์เก่า ไม่ถอยเกรด', cell('a2', 0).g === '2' && cell('a3', 1).g === '3.5' && cell('b1', 2).g === '4' && x.v.items.length === 0, x.v.items);
// ชนกันจริง
let e = call('b', 'edit', { id: 'b1', s: 'ค21102', old: 'ร', v: '1.5' }); ok('แก้เกรดในเว็บ', e.ok && cell('b1', 1).g === '1.5' && cell('b1', 1).g_orig === 'ร', e); ok('แก้จากค่าเก่าไม่ได้', /ไปก่อน/.test(call('a', 'edit', { id: 'b1', s: 'ค21102', old: 'ร', v: '2' }).error)); ok('เกรดผิดรูปแบบไม่รับ', !call('a', 'edit', { id: 'b1', s: 'ค21102', old: '1.5', v: '2.4' }).ok);
const F3 = file(null, { 1: [0, 3, 4] }); x = go(F3); ok('เว็บกับไฟล์ต่างกัน ถามก่อน และคงของเว็บ', x.v.items.length === 1 && x.v.items[0].k === 'conf' && cell('b1', 1).g === '1.5', x.v.items); ok('ตอบแล้วไม่ถามซ้ำ', call('a', 'preview', F3).items.length === 0); ok('คนที่ไม่อยู่ในไฟล์ แจ้งแต่ไม่ลบ', x.v.miss.length === 3 && db().length === 8, x.v.miss);
// ย้อน
fresh(); const before = JSON.stringify(db().map(r => r[8])); x = go(F2); let u = call('a', 'undo', { id: x.r.id }); ok('ย้อนแล้วกลับเหมือนเดิมทุกช่อง', u.ok && JSON.stringify(db().map(r => r[8])) === before, u); ok('ย้อนซ้ำไม่ได้', !call('a', 'undo', { id: x.r.id }).ok);
fresh(); x = go(F2); call('a', 'edit', { id: 'b2', s: 'ท21102', old: '1', v: '4' }); u = call('a', 'undo', { id: x.r.id }); ok('ย้อนไม่แตะช่องที่มีคนแก้ภายหลัง', cell('b2', 0).g === '4' && cell('b2', 1).g === '' && u.skip === 1, u);
ok('สำรองก่อนนำเข้าและก่อนย้อน', Object.values(g.files).filter(f => /ก่อน/.test(f.name)).length === 2);
// ข้อมูลผิดปกติ
fresh(); let q = file({ 1: [4, 2.4, 3] }); ok('เกรด 2.4 ถูกกันไว้', /ผิดรูปแบบ/.test(call('a', 'preview', q).stop[0].why)); q = file({ 1: [4, 1, 3] }); q.terms[0].rows[0].sid = ''; ok('ไม่มีรหัส ถูกกันไว้', call('a', 'preview', q).stop.length === 1);
q = file({ 1: [4, 'ร', 1], 2: ['ร', 3, 2.5] }); q.terms[0].rows[1].fn = 'พระอื่นไกล'; q.terms[0].rows[1].ln = 'คนละองค์'; q.terms[0].rows[1].g[0].g = '3'; x = go(q); ok('ชื่อไม่ตรงรหัส ไม่แตะจนกว่ายืนยัน', cell('a2', 0).g === 'ร' && x.v.items.some(i => i.k === 'name'), x.v.items);
let v = call('a', 'preview', F2); call('a', 'edit', { id: 'a2', s: 'ท21101', old: 'ร', v: '1' }); ok('มีคนแก้ระหว่างตรวจ ต้องตรวจใหม่', /เปลี่ยนไป/.test(call('a', 'commit', { ...F2, sig: v.sig }).error));
// ระบบแฝด
const OLD = () => ({ GradesDB: seed(), EditLogs: [['Timestamp', 'StudentID', 'StudentName', 'LogDetail']], UploadedFiles: [['FileID', 'FileName', 'Class', 'Year', 'UploadDate']], mod: 1 });
const twin = () => { const o = OLD(); g = makeGas({ 'สิทธิ์': [['ชื่อ', 'หมายเหตุ'], ['นางวิชาการ ใจงาม', '']] }, p => ({ ok: true, me: U[p.sess[0]] || null }), o); A = loadGas(SRC, g.env); A.setup(); return o; };
const oset = (o, id, k, c) => { const r = o.GradesDB.find(z => z[0] === id), G2 = JSON.parse(r[8]); G2[k] = { ...G2[k], ...c }; r[8] = JSON.stringify(G2); o.mod++; }, eq = o => JSON.stringify(db().map(r => r.slice(0, 9).map(String))) === JSON.stringify(o.GradesDB.slice(1).map(r => r.slice(0, 9).map(String)));
let o = twin(); ok('ติดตั้งแล้วเหมือนเว็บเดิม', eq(o) && g.trig.length === 2, db().length);
let keep = JSON.stringify(o); call('a', 'edit', { id: 'a2', s: 'ค21101', old: '3', v: '4' }); go(F2); ok('ทดสอบในเว็บใหม่ ชีตเดิมไม่เปลี่ยน', JSON.stringify(o) === keep && !eq(o));
oset(o, 'a2', 0, { g: '1', g_orig: 'ร' }); A.mirrorTick(); ok('แก้ในเว็บเดิม เว็บใหม่เปลี่ยนตาม', cell('a2', 0).g === '1'); ok('ช่องที่กำลังทดสอบอยู่ไม่ถูกรบกวน', cell('a2', 1).g === '4' && cell('b2', 0).g === '1', cell('a2', 1));
o.GradesDB.push(row('n4', 4, 1, G(S1, [1, 1, 1]))); o.mod++; A.mirrorTick(); ok('เว็บเดิมอัปไฟล์: เพิ่มตาม ไม่ซ้อนกับแถวทดสอบ', db().filter(r => String(r[2]) === sid(4) && r[7] == 1).length === 1 && cell('n4', 0).g === 1, db().filter(r => String(r[2]) === sid(4)));
o.GradesDB.splice(3, 1); o.mod++; A.mirrorTick(); ok('เว็บเดิมลบ: ลบตาม และเก็บประวัติ', !db().some(r => r[0] === 'a3') && g.S['ประวัติแถว'].d.some(r => r[0] === 'กระจก' && r[3] === 'a3' && r[4])); ok('ไม่มีอะไรเปลี่ยน ไม่ทำอะไร', call('a', 'sync').rows === 0);
let hold = db().length, full = o.GradesDB; o.GradesDB = full.slice(0, 3); o.mod++; A.mirrorTick(); ok('ชีตเดิมหายผิดปกติ ไม่ลบตาม และแจ้งเตือน', db().length === hold && /ผิดปกติ/.test(call('a', 'me').syncErr)); o.GradesDB = [full[0]]; ok('ชีตเดิมว่าง ไม่ดึง', !call('a', 'sync').ok && !call('a', 'reset').ok && db().length === hold); o.GradesDB = full;
ok('ครูและหัวหน้าฝ่ายล้างผลทดสอบไม่ได้', !call('c', 'reset').ok && !call('b', 'reset').ok && !call('c', 'sync').ok); ok('ล้างผลทดสอบ = เหมือนเว็บเดิม', call('a', 'reset').ok && eq(o));
call('a', 'edit', { id: 'a2', s: 'ค21101', old: '3', v: '4' }); A.goLive(); ok('Run goLive ครั้งแรกแค่เตือน', !call('a', 'me').live && !eq(o)); A.goLive(); ok('เปิดใช้จริง: ผลทดสอบหาย ตรงกับเว็บเดิม เลิกดึง', eq(o) && call('a', 'me').live && g.trig.length === 1); oset(o, 'a2', 2, { g: '1' }); ok('หลังเปิดใช้จริง เว็บเดิมไม่มีผลอีก', !call('a', 'sync').ok && !call('a', 'reset').ok && cell('a2', 2).g === 2.5);
process.exit(bad ? 1 : 0);
