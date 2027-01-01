// โหลด/บันทึกกับเซิร์ฟเวอร์ (apps-script/Timetable.gs) สิทธิ์ และการจัดการตารางแต่ละเทอม
const TT_VER = '2570-01-02a';
const TT_API = 'https://script.google.com/macros/s/AKfycbwfvIASShTBm-ON4K9LbuVMPZmVgSphL5teSqruUiHI-j64IsXrN1nC6iQpSshnyw34-Q/exec';   // ลิงก์ /exec ของ Timetable.gs
const NFC_LOGIN = 'https://balisathit.github.io/nfc-attendance/?next=grades&p=tt';
let RO = true, CUR = null, ME = null, LIST = [];
const $t = id => document.getElementById(id), LSG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, LSS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* โหมดส่วนตัว: แค่ไม่จำตารางล่าสุด */ } };
function lib(src, name) { if (window[name]) return Promise.resolve(); return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('โหลดส่วนเสริมไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่')); document.head.appendChild(s); }); }
async function api(action, p) {
    let r; try { r = await (await fetch(TT_API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...p, action, sess: LSG('nfc_sess') || '' }) })).json(); } catch (e) { const x = new Error('ติดต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ต'); x.code = 'net'; throw x; }
    if (!r.ok) { const x = new Error(r.error || 'เกิดข้อผิดพลาด'); x.code = r.code; x.t = r.t; throw x; } return r;
}

/* ---------- บันทึกอัตโนมัติ ----------
 * ทุกการแก้เรียก saveDataToServer() เหมือนเว็บเดิม แต่รวมเป็นครั้งเดียวหลังหยุดมือ ส่งทีละครั้ง และบอกผลเสมอ
 * ไม่มีทางบันทึกถ้าโหลดไม่สำเร็จ (CUR ว่าง) และเซิร์ฟเวอร์ไม่รับถ้าไม่ได้เริ่มจากรุ่นล่าสุด */
const SV = { last: '', t: 0, busy: null, err: '', stop: false, lost: '' };
const snapNow = () => JSON.stringify({ teacherList, classList, subjectMapping, schedules, activities, print: PRT });
const isDirty = () => !RO && !!CUR && !SV.stop && snapNow() !== SV.last;
function saveDataToServer() { if (RO || !CUR || SV.stop) return; clearTimeout(SV.t); if (snapNow() === SV.last) { if (!SV.busy) st_('บันทึกแล้ว', 'okk'); return; } st_('กำลังบันทึก…'); SV.t = setTimeout(flush, 1200); }
function st_(t, c) { const e = $t('ttSt'); e.textContent = t; e.className = 'tt-st ed ' + (c || ''); }
async function flush() {
    clearTimeout(SV.t); while (SV.busy) await SV.busy; if (!isDirty()) return !SV.err;
    const body = snapNow(), cur = CUR; st_('กำลังบันทึก…');
    SV.busy = (async () => {
        try { const r = await api('save', { id: cur.id, rev: cur.rev, data: JSON.parse(body) }); done_(cur, r.t, body); return true; }
        catch (e) {
            if (e.code === 'net') SV.lost = body;
            if (e.code === 'conflict') {
                // คำตอบครั้งก่อนหายกลางทาง แต่เซิร์ฟเวอร์บันทึกไปแล้ว: เทียบเนื้อหาก่อน ไม่เตือนผิด
                if (SV.lost && e.t && e.t.rev === cur.rev + 1) { try { const r = await api('load', { id: cur.id }), d = r.data; if (JSON.stringify({ teacherList: d.teacherList, classList: d.classList, subjectMapping: d.subjectMapping, schedules: d.schedules, activities: d.activities, print: d.print || {} }) === SV.lost) { done_(cur, r.t, SV.lost); return true; } } catch (x) { console.error(x); } }
                SV.stop = true; st_('มีการแก้จากเครื่องอื่น', 'bad'); conflict_(e.t, body); return false;
            }
            SV.err = e.message; st_((e.code === 'login' ? 'หมดเวลาเข้าสู่ระบบ ยังไม่บันทึก · กดเพื่อเข้าสู่ระบบ' : 'ยังไม่บันทึก: ' + e.message + ' · กดเพื่อลองใหม่'), 'bad'); $t('ttSt').dataset.go = e.code === 'login' ? 'login' : ''; if (e.code === 'net') SV.t = setTimeout(flush, 8000); return false;
        }
    })();
    const ok = await SV.busy; SV.busy = null; if (ok && isDirty()) return flush(); return ok;
}
function done_(cur, t, body) { Object.assign(cur, t); SV.last = body; SV.err = ''; SV.lost = ''; st_('บันทึกแล้ว ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.', 'okk'); }
function conflict_(t, body) {
    const d = $t('ttDlg'); d.oncancel = e => e.preventDefault();
    d.innerHTML = `<h2>ตารางนี้ถูกแก้จากเครื่องอื่น</h2><p>${PE(t ? t.by + ' บันทึกเมื่อ ' + thAt(t.at) : '')}<br>งานที่เพิ่งทำในเครื่องนี้ยังไม่ถูกบันทึก เพื่อไม่ให้ทับงานอีกเครื่อง</p><div class="tt-acts"><button class="tt-b p" id="cNew">เก็บงานเครื่องนี้เป็นตารางใหม่</button><button class="tt-b r" id="cOld">ทิ้งงานเครื่องนี้ เปิดของล่าสุด</button></div><p id="cMsg" style="color:#b91c1c"></p>`; if (!d.open) d.showModal();
    const end = id => { d.oncancel = null; d.close(); return loadList(id); };
    $t('cOld').onclick = () => end(CUR.id);
    $t('cNew').onclick = async e => { e.target.disabled = true; try { const r = await api('create', { name: CUR.name + ' (งานที่ชน ' + new Date().toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ')', data: JSON.parse(body) }); await end(r.t.id); } catch (x) { $t('cMsg').textContent = x.message; e.target.disabled = false; } };
}
addEventListener('beforeunload', e => { if (isDirty() || SV.busy || SV.stop) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('storage', e => { if (e.key === 'nfc_sess' && e.newValue && SV.err) flush(); });
$t('ttSt').onclick = () => { if (!SV.err) return; if ($t('ttSt').dataset.go === 'login') window.open(NFC_LOGIN, '_blank'); else flush(); };

/* ---------- เปิดตาราง ---------- */
function showProjectLoading(n, l) { $t('projectLoadingName').textContent = n || ''; $t('projectLoadingLabel').textContent = l || 'กำลังเปิดตาราง'; $t('projectLoadingOverlay').classList.add('active'); }
function hideProjectLoading() { $t('projectLoadingOverlay').classList.remove('active'); }
function gate(h) { $t('ttGate').innerHTML = h; $t('ttGate').hidden = false; $t('ttApp').hidden = $t('ttBar').hidden = true; }
const nm_ = s => String(s || '').replace(/[\s\u200b-\u200d]/g, '').replace(/\u0E4D\u0E32/g, '\u0E33').replace(/^พม\./, 'พระมหา').replace(/^(ครู|อาจารย์|อ\.)/, '').replace(/^(นางสาว|น\.ส\.|นาง|นาย)/, '');
function mine_() { const n = nm_(ME.name), f = nm_(String(ME.name).trim().split(/\s+/)[0]); const a = teacherList.find(t => nm_(t) === n); if (a) return a; const b = teacherList.filter(t => nm_(t.trim().split(/\s+/)[0]) === f); return b.length === 1 && f.length > 3 ? b[0] : ''; }
async function loadList(want) {
    const r = await api('list'); ME = r.me; LIST = r.list; RO = !ME.editor; document.body.classList.toggle('ro', RO); $t('ttMe').textContent = ME.name; $t('ttGate').hidden = true; $t('ttBar').hidden = false; tvMode(RO);
    const live = LIST.filter(t => t.st !== 'ลบ'), s = $t('ttSel'), opt = a => a.map(t => `<option value="${PE(t.id)}">${PE(t.name)}</option>`).join(''), grp = (n, a) => a.length ? `<optgroup label="${n}">${opt(a)}</optgroup>` : '';
    s.innerHTML = RO ? opt(live) : grp('ประกาศใช้แล้ว ครูทุกท่านเห็น', live.filter(t => t.st === 'ประกาศใช้')) + grp('ร่าง เห็นเฉพาะผู้จัดตาราง', live.filter(t => t.st !== 'ประกาศใช้'));
    if (!live.length) { CUR = null; if (RO) gate('<p>ยังไม่มีตารางที่ประกาศใช้</p>'); else { $t('ttApp').hidden = true; $t('ttGate').innerHTML = '<p>ยังไม่มีตาราง กด “+ สร้างโปรเจกต์ใหม่” เพื่อเริ่ม</p>'; $t('ttGate').hidden = false; } return; }
    const last = LSG('tt_cur'), t = live.find(x => x.id === want) || live.find(x => x.id === last) || live[0]; s.value = t.id; await openT(t.id);
}
async function openT(id) {
    const t = LIST.find(x => x.id === id); showProjectLoading(t ? t.name : '');
    try {
        const r = await api('load', { id }), d = r.data, first = !CUR, old = { c: $t('classSelector').value, t: $t('teacherSelector').value };
        CUR = r.t; SV.stop = false; SV.err = ''; SV.lost = ''; clearTimeout(SV.t);
        teacherList = d.teacherList; classList = d.classList.map(migrateClassItem); subjectMapping = d.subjectMapping; schedules = d.schedules; activities = d.activities; PRT = d.print && typeof d.print === 'object' ? d.print : {};
        apOff(); _undoStack = []; _redoStack = []; _updateUndoRedoBtns(); SV.last = snapNow(); st_(RO ? '' : 'บันทึกแล้ว', 'okk'); LSS('tt_cur', id); $t('ttSel').value = id;
        $t('ttApp').hidden = false; $t('ttGate').hidden = true; syncAllDropdowns(); if (first || !teacherList.includes(old.t)) { const m = mine_(); if (m) { $t('teacherSelector').value = m; pMode = RO ? 'teacher' : pMode; } } pId = ''; pSel.clear();
        $t('ttPub').innerHTML = RO || CUR.st === 'ประกาศใช้' ? '' : '<p class="tt-note">โปรเจกต์นี้เป็นร่าง ครูท่านอื่นยังไม่เห็น ประกาศใช้ได้ที่ “จัดการโปรเจกต์นี้”</p>';
        switchTab(document.querySelector('.tt-tabs .active').id.slice(4)); tvLoad();
    } catch (e) { CUR = null; if (e.code === 'login') return toLogin(); $t('ttApp').hidden = true; $t('ttGate').innerHTML = `<p>เปิดตารางไม่สำเร็จ: ${PE(e.message)}</p><button class="tt-b p" id="gRe">ลองใหม่</button>`; $t('ttGate').hidden = false; $t('gRe').onclick = () => openT(id); } finally { hideProjectLoading(); }
}
$t('ttSel').onchange = async e => { const id = e.target.value; if (CUR && !(await leave_())) { e.target.value = CUR.id; return; } openT(id); };
async function leave_() { if (RO || !CUR) return true; if (SV.busy || isDirty()) await flush(); if (isDirty()) { showAlert('งานล่าสุดยังบันทึกไม่สำเร็จ จึงยังไม่เปลี่ยนตาราง\n' + SV.err); return false; } return !SV.stop; }

/* ---------- จัดการตาราง ---------- */
const thAt = s => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d:\d\d)/.exec(s || ''); return m ? `${+m[3]}/${+m[2]}/${+m[1] + 543} ${m[4]} น.` : s || ''; };
const bkTxt = k => `${+k.slice(6, 8)}/${+k.slice(4, 6)}/${+k.slice(0, 4) + 543} เวลา ${k.slice(8, 10)}:${k.slice(10, 12)} น.`;
function manageT(first) {
    const d = $t('ttDlg'), del = LIST.filter(t => t.st === 'ลบ'), on = CUR && CUR.st === 'ประกาศใช้';
    d.innerHTML = `<h2>${CUR ? PE(CUR.name) : 'จัดการโปรเจกต์'}</h2>${CUR ? `<p style="margin:0;color:#54617a;font-size:14px">${on ? 'ประกาศใช้แล้ว ครูทุกท่านเห็น' : 'ร่าง ครูท่านอื่นยังไม่เห็น'} · แก้ล่าสุด ${PE(thAt(CUR.at))} โดย ${PE(CUR.by)}</p>
      <div class="tt-acts"><button class="tt-b ${on ? '' : 'p'}" data-a="pub">${on ? 'เลิกประกาศใช้' : 'ประกาศใช้'}</button><button class="tt-b" data-a="dup">ทำสำเนา</button><button class="tt-b" data-a="ren">เปลี่ยนชื่อ</button><button class="tt-b" data-a="bk">ชุดสำรอง</button>${on ? '' : '<button class="tt-b r" data-a="del">ลบ</button>'}</div>` : ''}
      <h3>เพิ่มโปรเจกต์</h3><div class="tt-acts"><button class="tt-b" data-a="new">สร้างโปรเจกต์ใหม่</button><button class="tt-b" data-a="old">คัดลอกจากเว็บเดิม</button></div>
      ${del.length ? '<h3>โปรเจกต์ที่ลบแล้ว (กู้คืนได้)</h3>' + del.map(t => `<div class="tt-row"><span>${PE(t.name)}</span><button class="tt-b" data-un="${PE(t.id)}">กู้คืน</button></div>`).join('') : ''}<div id="mMore"></div><p id="mMsg" role="status" style="color:#b91c1c"></p><div class="tt-acts" style="justify-content:flex-end"><button class="tt-b" data-a="x">ปิด</button></div>`;
    if (first === 'new') d.querySelectorAll('.tt-acts, h3, h2 + p').forEach(x => { if (!x.querySelector('[data-a=x]')) x.hidden = true; });
    if (first === 'new') d.querySelector('h2').textContent = 'สร้างโปรเจกต์ใหม่';
    if (!d.open) d.showModal();
    const run = async (fn) => { $t('mMsg').textContent = 'กำลังทำ…'; d.querySelectorAll('button').forEach(b => { b.disabled = true; }); try { await fn(); } catch (e) { $t('mMsg').textContent = e.message; d.querySelectorAll('button').forEach(b => { b.disabled = false; }); } };
    const ask = (t, v, fn) => { $t('mMore').innerHTML = `<h3>${t}</h3><div class="tt-acts"><input id="mIn" value="${PE(v)}" style="flex:1" aria-label="${t}"><button class="tt-b p" id="mOk">ตกลง</button></div>`; $t('mIn').focus(); $t('mIn').select(); $t('mOk').onclick = () => run(() => fn($t('mIn').value)); $t('mIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $t('mOk').click(); } }; };
    const sure = (t, b, fn) => { $t('mMore').innerHTML = `<h3>${t}</h3><div class="tt-acts"><button class="tt-b r" id="mOk">${b}</button></div>`; $t('mOk').onclick = () => run(fn); };
    const re = async id => { d.close(); await loadList(id); };
    const go = async () => { if (!(await leave_())) throw new Error('งานล่าสุดยังบันทึกไม่สำเร็จ'); };
    const act = {
        x: () => d.close(),
        pub: () => run(async () => { await go(); await api('publish', { id: CUR.id, on: !on }); await re(CUR.id); }),
        dup: () => ask('ชื่อโปรเจกต์สำเนา', CUR.name + ' สำเนา', async n => { await go(); const r = await api('create', { name: n, from: CUR.id }); await re(r.t.id); }),
        ren: () => ask('ชื่อใหม่', CUR.name, async n => { await go(); await api('rename', { id: CUR.id, name: n }); await re(CUR.id); }),
        new: () => { ask('ชื่อโปรเจกต์ใหม่ เช่น ตารางสอน 1/2570', '', async n => { const from = ($t('mFrom') || {}).value || ''; await go(); const r = await api('create', from ? { name: n, from } : { name: n, data: { teacherList: [], classList: [], subjectMapping: [], schedules: [], activities: [{ id: uid_('act_'), ...STD_ACT }] } }); await re(r.t.id); });
            $t('mOk').textContent = 'สร้าง'; $t('mOk').parentElement.insertAdjacentHTML('afterend', `<label style="display:block;margin-top:10px;font-weight:600;font-size:14px">เริ่มจาก <select id="mFrom"><option value="">ว่างเปล่า</option>${LIST.filter(t => t.st !== 'ลบ').map(t => `<option value="${PE(t.id)}">คัดลอกจาก ${PE(t.name)}</option>`).join('')}</select></label>`); },
        del: () => sure('ลบ “' + PE(CUR.name) + '”? กู้คืนได้ภายหลัง', 'ลบโปรเจกต์นี้', async () => { await go(); await api('remove', { id: CUR.id }); await re(); }),
        bk: () => run(async () => { const r = await api('backups', { id: CUR.id }); d.querySelectorAll('button').forEach(b => { b.disabled = false; }); $t('mMsg').textContent = ''; $t('mMore').innerHTML = '<h3>ชุดสำรอง</h3>' + (r.bk.map(b => `<div class="tt-row"><span>${bkTxt(b.k)} · ${PE(b.tag)}</span><button class="tt-b" data-k="${PE(b.k)}">ย้อนกลับไปชุดนี้</button></div>`).join('') || '<p>ยังไม่มีชุดสำรอง</p>'); $t('mMore').querySelectorAll('[data-k]').forEach(b => { b.onclick = () => sure('ย้อนกลับไปชุด ' + bkTxt(b.dataset.k) + '? ระบบสำรองของปัจจุบันไว้ก่อน', 'ย้อนกลับ', async () => { await go(); await api('restore', { id: CUR.id, k: b.dataset.k }); await re(CUR.id); }); }); }),
        old: () => run(async () => { const r = await api('oldlist'); d.querySelectorAll('button').forEach(b => { b.disabled = false; }); $t('mMsg').textContent = ''; $t('mMore').innerHTML = '<h3>ตารางในเว็บเดิม (อ่านอย่างเดียว)</h3>' + r.old.map((o, i) => `<div class="tt-row"><span>${PE(o.name)}<br><small>แก้ล่าสุด ${PE(thAt(o.at))}</small></span><button class="tt-b" data-o="${i}">คัดลอกมาเป็นร่าง</button></div>`).join(''); $t('mMore').querySelectorAll('[data-o]').forEach(b => { b.onclick = () => run(async () => { await go(); const x = await api('oldcopy', { name: r.old[+b.dataset.o].name }); await re(x.t.id); }); }); })
    };
    d.querySelectorAll('[data-a]').forEach(b => { b.onclick = act[b.dataset.a]; }); d.querySelectorAll('[data-un]').forEach(b => { b.onclick = () => run(async () => { await go(); await api('unremove', { id: b.dataset.un }); await re(b.dataset.un); }); });
    if (first) act[first]();
}
$t('ttMan').onclick = () => manageT(); $t('ttNew').onclick = () => manageT('new');

/* ---------- ผู้ดูอย่างเดียว: ลาก/แยกกล่องไม่ได้ (เซิร์ฟเวอร์ปฏิเสธซ้ำอีกชั้น) ---------- */
['dragstart', 'dblclick'].forEach(k => document.addEventListener(k, e => { if (RO && e.target.closest && e.target.closest('.schedule-block')) { e.preventDefault(); e.stopPropagation(); } }, true));

function toLogin() { gate(`<h2 style="border:0;padding:0">เข้าสู่ระบบก่อนดูตารางสอน</h2><p>สำหรับครูและบุคลากร ใช้บัญชี LINE เดียวกับระบบลงเวลา</p><a class="tt-b p" id="ttLi" href="${NFC_LOGIN}">เข้าสู่ระบบด้วย LINE</a>`); }
async function start() {
    if (!TT_API) return gate('<p>ระบบตารางสอนกำลังติดตั้ง ยังเปิดใช้ไม่ได้</p>'); if (!LSG('nfc_sess')) return toLogin();
    try { await loadList(); } catch (e) { if (e.code === 'login') return toLogin(); gate(`<p>${PE(e.message)}</p><button class="tt-b p" id="gRe">ลองใหม่</button>`); $t('gRe').onclick = () => { gate('<p>กำลังเปิดระบบ…</p>'); start(); }; }
}
start();
