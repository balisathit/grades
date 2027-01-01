// หน้า "ตั้งต้นเทอม": กี่ห้อง กี่ครู ห้องไหนเรียนวิชาอะไรกี่ชั่วโมง กิจกรรมพัฒนาผู้เรียน (แบบ ข ตารางใหญ่ วิชา × ห้อง)
// ข้อมูลโครงเดิมทั้งหมด: classList, teacherList, subjectMapping (1 รายการ = 1 วิชาของ 1 ห้อง), activities
const STD_ACT = { name: 'กิจกรรมพัฒนาผู้เรียน/ กิจกรรมลดเวลาเรียนเพิ่มเวลารู้', day: 4, startPeriod: 7, duration: 2 };
const LV = ['ประถม', 'ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'];
const su = k => document.getElementById(k), txt_ = v => String(v || '').replace(/[<>"`]/g, '').replace(/\s+/g, ' ').trim(), uid_ = p => p + Date.now() + Math.floor(Math.random() * 1e6);
const lvOf = c => { const m = /^ม\.\s*([1-6])/.exec(c.fullName) || /^ม\.\s*([1-6])/.exec(c.shortName || ''); return m ? 'ม.' + m[1] : /ประถม/.test(c.fullName) ? 'ประถม' : 'อื่น ๆ'; };
const roomTag = c => { const s = c.shortName || c.fullName, m = /^ม\.\s*\d+\s*(\/.+)$/.exec(s); return m ? m[1] : s.replace(/^ประถม\s*/, '').replace(/^ห้อง\s*/, '/') || s; };
const byLv = () => { const g = {}; classList.forEach(c => (g[lvOf(c)] = g[lvOf(c)] || []).push(c)); return [...LV, 'อื่น ๆ'].filter(n => g[n]).map(n => [n, g[n]]); };
const maps = (cid, name) => subjectMapping.filter(m => m.classId === cid && m.subject === name), hrs = a => a.reduce((s, m) => s + (+m.hours || 0), 0), roomHrs = cid => hrs(subjectMapping.filter(m => m.classId === cid));
const capOf = () => { const x = new Set(); activities.forEach(a => { for (let i = 0; i < a.duration; i++) x.add(a.day + '|' + (+a.startPeriod + i)); }); return 5 * periods.filter(p => !p.isBreak).length - x.size; };
let sOrd = [], sOrdFor = '', sCode = false;
/* ลำดับวิชา: วิชาที่เรียนหลายห้องอยู่บน จำไว้ตลอดที่เปิดหน้านี้ แถวจึงไม่กระโดดระหว่างแก้ */
function rowsOf() {
    const n = {}; subjectMapping.forEach(m => { n[m.subject] = (n[m.subject] || 0) + 1; }); const key = CUR ? CUR.id : '';
    if (sOrdFor !== key) { sOrd = []; sOrdFor = key; } if (!sOrd.length) sOrd = Object.keys(n).sort((a, b) => n[b] - n[a]);
    Object.keys(n).forEach(x => { if (!sOrd.includes(x)) sOrd.push(x); }); return sOrd.filter(x => n[x] || sNew.has(x));
}
const sNew = new Set();   // วิชาที่เพิ่งเพิ่ม ยังไม่ใส่ชั่วโมงให้ห้องไหน

/* ---------- แก้ข้อมูล (ทุกอย่างย้อนกลับได้) ---------- */
function done_s(full) { syncAllDropdowns(); renderAll(); saveDataToServer(); if (full) renderManageView(); else totals(); }
/* ชั่วโมงเปลี่ยน: เพิ่ม = เติมกล่องในรอจัด · ลด = เอาจากรอจัดก่อน แล้วจึงเอาคาบที่วางไว้ออก */
function overPlaced(m, h) { const s = schedules.filter(x => x.mappingId === m.id), pool = s.filter(x => x.day < 0).reduce((a, x) => a + x.duration, 0), all = s.reduce((a, x) => a + x.duration, 0); return Math.max(0, all - h - pool); }
function setHrs(m, h) {
    m.hours = h; const mine = () => schedules.filter(x => x.mappingId === m.id); let d = h - mine().reduce((a, x) => a + x.duration, 0);
    if (d > 0 && m.teacherId) for (let i = 0; i < d; i++) schedules.push(makePoolCard(m.id, m.classId, m.teacherId, m.subject, m.code));
    while (d < 0) { const a = mine(), x = a.find(q => q.day < 0) || a.sort((p, q) => q.day - p.day || q.startPeriod - p.startPeriod)[0]; if (!x) break; if (x.duration > 1) x.duration--; else schedules = schedules.filter(q => q !== x); d++; }
}
function dropMap(m) { ungroup(m); subjectMapping = subjectMapping.filter(x => x !== m); schedules = schedules.filter(x => x.mappingId !== m.id); }
function ungroup(m) { if (m.groupedWithClassId) { subjectMapping.forEach(x => { if (x.classId === m.groupedWithClassId && x.subject === m.subject && x.groupedWithClassId === m.classId) x.groupedWithClassId = ''; }); m.groupedWithClassId = ''; } }
function addMap(cid, name, h) {   // รหัสวิชาเอาตามห้องอื่นในระดับเดียวกัน
    const lv = lvOf(classList.find(c => c.fullName === cid)), same = subjectMapping.filter(m => m.subject === name), like = same.find(m => m.classId !== cid && classList.some(c => c.fullName === m.classId && lvOf(c) === lv));
    const m = { id: uid_('m_'), classId: cid, subject: name, shortName: ((like || same[0]) || {}).shortName || '', code: like ? like.code : '', hours: h, teacherId: '', groupedWithClassId: '' }; subjectMapping.push(m); return m;
}
async function setCell(cid, name, h, quiet) {   // คืน false ถ้าผู้ใช้ยกเลิก
    const a = maps(cid, name), m = a[0]; if (a.length > 1) return false; if ((m ? +m.hours : 0) === h) return true;
    const cut = m ? (h ? overPlaced(m, h) : schedules.filter(x => x.mappingId === m.id && x.day >= 0).reduce((s, x) => s + x.duration, 0)) : 0;
    if (cut && !quiet && !(await sure_(`${getShortName(cid)} ${name}: จัดลงตารางไว้แล้ว ${h ? 'เกินชั่วโมงใหม่ ' : ''}${cut} คาบ จะถูกเอาออกจากตาราง`, h ? 'ลดชั่วโมง' : 'เอาวิชานี้ออกจากห้อง'))) return false;
    if (!quiet) pushUndoState(); if (!m) addMap(cid, name, h); else if (!h) dropMap(m); else setHrs(m, h); if (!h) sNew.add(name); return true;
}

/* ---------- หน้าจอ ---------- */
function renderManageView() {
    const g = byLv(), rows = rowsOf(), cols = g.flatMap(([, a]) => a.map((c, i) => [c, !i]));
    su('suRooms').textContent = classList.length + ' ห้อง'; su('suTeach').textContent = teacherList.length + ' ท่าน'; su('suAct').innerHTML = activities.length ? activities.map(a => `<b>${PE(a.name.split('/')[0].trim())}</b> <span>วัน${days[a.day]} คาบ ${pNo(a.startPeriod)}${a.duration > 1 ? '–' + pNo(+a.startPeriod + a.duration - 1) : ''} ทุกห้อง</span>`).join('<br>') : 'ยังไม่ได้ตั้งกิจกรรม';
    su('suBar').hidden = true; su('suUndo').disabled = !_undoStack.length; su('suCode').checked = sCode;
    const t = su('suGrid'), top = t.parentElement.scrollTop, left = t.parentElement.scrollLeft;
    if (!classList.length) { t.innerHTML = '<tbody><tr><td style="padding:34px;text-align:center;width:auto">เริ่มจากข้อ 1 เพิ่มห้องเรียนก่อน แล้วตารางวิชาจะขึ้นที่นี่</td></tr></tbody>'; su('suAdd').disabled = true; return; } su('suAdd').disabled = false;
    t.innerHTML = `<thead><tr><th></th>${g.map(([n, a]) => `<th class="g" colspan="${a.length}">${PE(n)}</th>`).join('')}</tr><tr><th>วิชา</th>${cols.map(([c, f]) => `<th class="${f ? 'g' : ''}" title="${PE(c.fullName)}">${PE(roomTag(c))}</th>`).join('')}</tr></thead><tbody>`
        + rows.map((n, r) => `<tr><th scope="row"><button type="button" class="su-n" data-sub="${PE(n)}">${PE(n)}</button></th>${cols.map(([c, f], i) => `<td class="${f ? 'g' : ''}">${cellHTML(c, n, r, i)}</td>`).join('')}</tr>`).join('')
        + `</tbody><tfoot><tr><th>รวมต่อสัปดาห์</th>${cols.map(([c, f]) => `<td class="${f ? 'g' : ''}" data-tot="${PE(c.fullName)}"></td>`).join('')}</tr></tfoot>`;
    t.parentElement.scrollTop = top; t.parentElement.scrollLeft = left; totals();
}
function cellHTML(c, n, r, i) {
    const a = maps(c.fullName, n), h = hrs(a), lab = PE(getShortName(c.fullName) + ' ' + n), tip = a.length ? PE(a.map(m => [m.code, m.teacherId || 'ยังไม่กำหนดครู'].filter(Boolean).join(' · ')).join('\n')) : '';
    return (a.length > 1 ? `<button type="button" class="su-c two" data-two="${PE(c.fullName)}" data-n="${PE(n)}" title="แบ่งครูสอน ${a.length} ท่าน กดเพื่อดู\n${tip}" aria-label="${lab} รวม ${h} ชั่วโมง มี ${a.length} รายการ">${a.map(m => m.hours).join('+')}</button>` : `<input class="su-c" inputmode="numeric" maxlength="2" autocomplete="off" data-r="${r}" data-i="${i}" data-cl="${PE(c.fullName)}" data-n="${PE(n)}" value="${h || ''}" title="${tip}" aria-label="${lab} ชั่วโมงต่อสัปดาห์">`) + (sCode && a.length ? `<small>${PE(a.map(m => m.code).join(', '))}</small>` : '');
}
function totals() { const cap = capOf(); su('suUndo').disabled = !_undoStack.length; document.querySelectorAll('[data-tot]').forEach(e => { const h = roomHrs(e.dataset.tot), o = h > cap; e.textContent = h || ''; e.classList.toggle('over', o); e.title = o ? `เกินจำนวนคาบที่มี (${cap} คาบต่อสัปดาห์ หักกิจกรรมแล้ว)` : ''; }); }
function redrawCell(inp) { const td = inp.closest('td'), c = classList.find(x => x.fullName === inp.dataset.cl), had = document.activeElement === inp; td.innerHTML = cellHTML(c, inp.dataset.n, inp.dataset.r, inp.dataset.i); if (had) { const q = td.querySelector('.su-c'); q.focus(); if (q.select) q.select(); } }
su('suGrid').addEventListener('focusin', e => { if (e.target.matches('input.su-c')) e.target.select(); });
su('suGrid').addEventListener('keydown', e => {
    const x = e.target; if (!x.matches('input.su-c')) return; const d = { Enter: [1, 0], ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }[e.key]; if (e.key === 'Escape') { x.value = x.defaultValue; x.select(); return; } if (!d) return; e.preventDefault();
    let r = +x.dataset.r, i = +x.dataset.i, q; for (let k = 0; k < 60 && !q; k++) { r += d[0]; i += d[1]; if (r < 0 || i < 0) break; q = su('suGrid').querySelector(`input[data-r="${r}"][data-i="${i}"]`); if (d[1] && i > 60) break; } if (q) q.focus(); else x.blur();
});
su('suGrid').addEventListener('change', async e => {
    const x = e.target; if (!x.matches('input.su-c')) return; const v = x.value.trim(), h = v === '' ? 0 : /^\d{1,2}$/.test(v) ? +v : -1; if (h < 0 || h > 15) { x.value = x.defaultValue; return say('ใส่ตัวเลข 0–15'); }
    const cid = x.dataset.cl, n = x.dataset.n; if (!(await setCell(cid, n, h))) { x.value = x.defaultValue; return; } redrawCell(x); done_s();
    const c = classList.find(q => q.fullName === cid), lv = lvOf(c), oth = classList.filter(q => q !== c && lvOf(q) === lv && maps(q.fullName, n).length < 2 && hrs(maps(q.fullName, n)) !== h);
    if (oth.length) say(`${getShortName(cid)} ${n} = ${h || 'ไม่เรียน'}${h ? ' ชม.' : ''}`, `ใช้กับ ${lv} ทุกห้อง`, () => allLv(oth, n, h)); else su('suBar').hidden = true;
});
async function allLv(list, n, h) {
    const cut = list.reduce((s, c) => { const m = maps(c.fullName, n)[0]; return s + (m ? (h ? overPlaced(m, h) : schedules.filter(x => x.mappingId === m.id && x.day >= 0).reduce((a, x) => a + x.duration, 0)) : 0); }, 0);
    if (cut && !(await sure_(`${list.map(c => getShortName(c.fullName)).join(', ')} จัดลงตารางไว้แล้ว ${cut} คาบ จะถูกเอาออกจากตาราง`, 'ใช้กับทุกห้อง'))) return;
    pushUndoState(); for (const c of list) await setCell(c.fullName, n, h, 1); done_s(1);
}
function say(t, b, fn) { su('suBar').hidden = false; su('suMsg').textContent = t; const k = su('suDo'); k.hidden = !b; k.textContent = b || ''; k.onclick = () => { su('suBar').hidden = true; fn(); }; }
su('suGrid').addEventListener('click', e => { const s = e.target.closest('[data-sub]'), w = e.target.closest('[data-two]'); if (s) subjDlg(s.dataset.sub); if (w) twoDlg(w.dataset.two, w.dataset.n); });
su('suUndo').onclick = () => { undoAction(); renderManageView(); }; su('suCode').onchange = e => { sCode = e.target.checked; renderManageView(); };
su('suRoomB').onclick = () => roomsDlg(); su('suTeachB').onclick = () => teachDlg(); su('suAdd').onclick = () => addSubj(); su('suActB').onclick = () => actDlg(); su('suXl').onclick = () => xlDlg();

/* ---------- หน้าต่าง ---------- */
function sure_(t, b) { return new Promise(ok => { const d = su('ttAsk'); let r = false; d.innerHTML = `<p style="margin:0 0 16px;font-size:16px;line-height:1.6">${PE(t)}</p><div class="tt-acts" style="justify-content:flex-end"><button class="tt-b" id="akN">ยกเลิก</button><button class="tt-b dg" id="akY">${PE(b)}</button></div>`; su('akN').onclick = () => d.close(); su('akY').onclick = () => { r = true; d.close(); }; d.onclose = () => ok(r); d.showModal(); }); }
function dlg_(title, body) { const d = su('ttDlg'); d.oncancel = null; d.innerHTML = `<div class="pp-ph"><h2>${title}</h2><button type="button" class="pp-x" data-x aria-label="ปิด">✕</button></div>${body}<p id="dMsg" role="status" style="color:#b91c1c;margin:8px 0 0"></p>`; d.querySelector('[data-x]').onclick = () => d.close(); if (!d.open) d.showModal(); return d; }
const dErr = t => { su('dMsg').textContent = t; };

function nextRoom(lv) {
    const a = classList.filter(c => lvOf(c) === lv), nums = a.map(c => +(/(\d+)\s*$/.exec(c.shortName || '') || [0, 0])[1]), n = Math.max(0, ...nums) + 1; return lv === 'ประถม' ? { fullName: 'ชั้นประถมศึกษา ห้อง ' + n, shortName: 'ประถม ห้อง ' + n, roomName: '' } : { fullName: lv + '/' + n, shortName: lv + '/' + n, roomName: '' };
}
function addRoom(c, lv) {   // ห้องใหม่ได้ชุดวิชาของห้องแรกในระดับเดียวกัน (ยังไม่มีครู)
    if (classList.some(x => x.fullName === c.fullName)) return dErr('มีห้อง ' + c.fullName + ' แล้ว'); pushUndoState(); const a = classList.filter(x => lvOf(x) === lv), src = a.find(x => roomHrs(x.fullName)), ord = [...LV, 'อื่น ๆ'];
    let at = classList.length; if (a.length) at = classList.indexOf(a[a.length - 1]) + 1; else { const k = classList.findIndex(x => ord.indexOf(lvOf(x)) > ord.indexOf(lv)); if (k >= 0) at = k; } classList.splice(at, 0, c);
    if (src) subjectMapping.filter(m => m.classId === src.fullName).forEach(m => subjectMapping.push({ ...m, id: uid_('m_'), classId: c.fullName, teacherId: '', groupedWithClassId: '' })); done_s(1); roomsDlg(src ? `เพิ่ม ${c.shortName} แล้ว ใช้ชุดวิชาเดียวกับ ${src.shortName}` : `เพิ่ม ${c.shortName} แล้ว`);
}
function roomsDlg(note) {
    const g = {}; classList.forEach(c => (g[lvOf(c)] = g[lvOf(c)] || []).push(c));
    const d = dlg_(`ห้องเรียน ${classList.length} ห้อง`, `<p class="su-h">กด + เพื่อเพิ่มห้องในระดับนั้น กดที่ห้องเพื่อแก้หรือลบ</p>${[...LV, ...(g['อื่น ๆ'] ? ['อื่น ๆ'] : [])].map(n => `<div class="su-lv"><b>${n}</b><div>${(g[n] || []).map(c => `<button type="button" class="tt-b" data-rm="${PE(c.fullName)}">${PE(c.shortName)}${c.roomName ? ` <small>${PE(c.roomName)}</small>` : ''}</button>`).join('')}${n === 'อื่น ๆ' ? '' : `<button type="button" class="tt-b su-p" data-ad="${n}" aria-label="เพิ่มห้อง ${n}">+</button>`}</div></div>`).join('')}<p id="dOk" role="status" style="color:#166534;font-weight:600">${PE(note || '')}</p>`);
    d.querySelectorAll('[data-ad]').forEach(b => { b.onclick = () => addRoom(nextRoom(b.dataset.ad), b.dataset.ad); }); d.querySelectorAll('[data-rm]').forEach(b => { b.onclick = () => roomDlg(b.dataset.rm); });
}
function roomDlg(id) {
    const c = classList.find(x => x.fullName === id), same = classList.filter(x => lvOf(x) === lvOf(c)), at = same.indexOf(c), f = (k, t, v) => `<label class="su-f">${t}<input id="${k}" value="${PE(v)}"></label>`;
    dlg_(PE(c.shortName), f('rF', 'ชื่อเต็ม', c.fullName) + f('rS', 'ชื่อย่อ (แสดงในตาราง)', c.shortName) + f('rR', 'สถานที่เรียน ถ้าไม่ใช่ที่โรงเรียน', c.roomName) + `<div class="tt-acts"><button class="tt-b p" id="rOk">บันทึก</button><button class="tt-b" id="rB">กลับ</button><span style="flex:1"></span><button class="tt-b" id="rL" ${at ? '' : 'disabled'}>เลื่อนขึ้นก่อน</button><button class="tt-b r" id="rD">ลบห้อง</button></div>`); su('rB').onclick = () => roomsDlg();
    su('rOk').onclick = () => {
        const n = txt_(su('rF').value), s = txt_(su('rS').value) || n, r = txt_(su('rR').value); if (!n) return dErr('ใส่ชื่อห้องก่อน'); if (n !== id && classList.some(x => x.fullName === n)) return dErr('มีห้องชื่อนี้แล้ว'); pushUndoState();
        classList[classList.indexOf(c)] = { fullName: n, shortName: s, roomName: r };
        if (n !== id) { subjectMapping.forEach(m => { if (m.classId === id) m.classId = n; if (m.groupedWithClassId === id) m.groupedWithClassId = n; }); schedules.forEach(x => { if (x.classId === id) x.classId = n; }); reName('class', id, n); (PRT.hl || []).forEach(h => { if (h.c === id) h.c = n; }); } done_s(1); roomsDlg('บันทึกแล้ว');
    };
    su('rL').onclick = () => { pushUndoState(); const i = classList.indexOf(c), j = classList.indexOf(same[at - 1]); classList.splice(i, 1); classList.splice(j, 0, c); done_s(1); roomDlg(id); };
    su('rD').onclick = async () => { const p = schedules.filter(x => x.classId === id && x.day >= 0).length; if (!(await sure_(`ลบ ${c.fullName} พร้อมวิชาทั้งหมดของห้องนี้${p ? ` และตารางที่จัดไว้ ${p} รายการ` : ''}`, 'ลบห้อง'))) return; pushUndoState(); classList = classList.filter(x => x !== c); subjectMapping.filter(m => m.classId === id).forEach(ungroup); subjectMapping = subjectMapping.filter(m => m.classId !== id); schedules = schedules.filter(x => x.classId !== id); done_s(1); roomsDlg(`ลบ ${c.shortName} แล้ว`); };
}
function reName(k, a, b) { const A = PRT.auto; if (A && k === 'teacher' && A.off && A.off[a]) { A.off[b] = A.off[a]; delete A.off[a]; } if (A && k === 'class' && A.lock) A.lock = A.lock.map(x => x === a ? b : x); const t = PRT.titles; if (t && t[k + '|' + a]) { t[k + '|' + b] = t[k + '|' + a]; delete t[k + '|' + a]; } }

function teachDlg(note) {
    const d = dlg_(`ครู ${teacherList.length} ท่าน`, `<label class="su-f">เพิ่มครู (วางได้ทีละหลายชื่อ บรรทัดละ 1 ท่าน)<textarea id="tN" rows="2" placeholder="เช่น ครูสมใจ ใจดี"></textarea></label><div class="tt-acts"><button class="tt-b p" id="tA">เพิ่ม</button><span id="dOk" role="status" style="color:#166534;font-weight:600;align-self:center">${PE(note || '')}</span></div><p class="su-h" style="margin-top:16px">กดที่ชื่อเพื่อแก้หรือลบ</p><div class="su-tl">${teacherList.map((t, i) => `<button type="button" data-te="${i}"><i>${i + 1}</i>${PE(t)}</button>`).join('')}</div>`);
    su('tA').onclick = () => { const all = su('tN').value.split('\n').map(txt_).filter(Boolean), a = [...new Set(all)].filter(x => !teacherList.includes(x)); if (!all.length) return dErr('พิมพ์ชื่อก่อน'); if (!a.length) return dErr('มีชื่อนี้อยู่แล้ว'); pushUndoState(); teacherList.push(...a); done_s(1); teachDlg(`เพิ่ม ${a.length} ท่านแล้ว${all.length > a.length ? ` (ข้ามชื่อซ้ำ ${all.length - a.length})` : ''}`); };
    d.querySelectorAll('[data-te]').forEach(b => { b.onclick = () => oneTeach(teacherList[+b.dataset.te]); });
}
function oneTeach(t) {
    const i = teacherList.indexOf(t); dlg_(PE(t), `<label class="su-f">ชื่อ-สกุล<input id="tE" value="${PE(t)}"></label><div class="tt-acts"><button class="tt-b p" id="tOk">บันทึก</button><button class="tt-b" id="tB">กลับ</button><span style="flex:1"></span><button class="tt-b" id="tU" ${i ? '' : 'disabled'}>เลื่อนขึ้น</button><button class="tt-b" id="tV" ${i < teacherList.length - 1 ? '' : 'disabled'}>เลื่อนลง</button><button class="tt-b r" id="tD">ลบ</button></div>`); su('tB').onclick = () => teachDlg();
    su('tOk').onclick = () => { const n = txt_(su('tE').value); if (!n) return dErr('ใส่ชื่อก่อน'); if (n === t) return teachDlg(); if (teacherList.includes(n)) return dErr('มีชื่อนี้อยู่แล้ว'); pushUndoState(); teacherList[i] = n; subjectMapping.concat(schedules).forEach(x => { if (x.teacherId === t) x.teacherId = n; }); reName('teacher', t, n); done_s(1); teachDlg('บันทึกแล้ว'); };
    const mv = k => { pushUndoState(); teacherList.splice(i, 1); teacherList.splice(i + k, 0, t); done_s(1); oneTeach(t); }; su('tU').onclick = () => mv(-1); su('tV').onclick = () => mv(1);
    su('tD').onclick = async () => { const p = schedules.filter(x => x.teacherId === t && x.day >= 0).reduce((s, x) => s + x.duration, 0), k = subjectMapping.filter(m => m.teacherId === t).length; if (!(await sure_(`ลบ ${t}${k ? ` วิชาที่สอนอยู่ ${k} รายการจะกลับเป็น “ยังไม่กำหนดครู”` : ''}${p ? ` และ ${p} คาบที่จัดไว้จะถูกเอาออกจากตาราง` : ''}`, 'ลบ'))) return; pushUndoState(); subjectMapping.filter(m => m.teacherId === t).forEach(m => { ungroup(m); m.teacherId = ''; }); teacherList.splice(i, 1); schedules = schedules.filter(x => x.teacherId !== t); done_s(1); teachDlg('ลบแล้ว'); };
}

function addSubj() {
    dlg_('เพิ่มวิชา', `<label class="su-f">ชื่อวิชา<input id="sN"></label><p class="su-h" style="margin-top:12px">ชั่วโมงต่อสัปดาห์และรหัส ใส่เฉพาะระดับที่เรียน ใช้กับทุกห้องในระดับนั้น แล้วค่อยปรับรายห้องในตารางได้</p>${byLv().map(([n]) => `<div class="su-sl"><b>${PE(n)}</b><input inputmode="numeric" maxlength="2" data-h="${PE(n)}" placeholder="ชม." aria-label="ชั่วโมง ${PE(n)}"><input data-q="${PE(n)}" placeholder="รหัสวิชา" aria-label="รหัสวิชา ${PE(n)}"></div>`).join('')}<div class="tt-acts"><button class="tt-b p" id="sOk">เพิ่มวิชา</button></div>`); su('sN').focus();
    su('sOk').onclick = () => {
        const n = txt_(su('sN').value), a = [...su('ttDlg').querySelectorAll('[data-h]')].map(x => [x.dataset.h, x.value.trim(), txt_(su('ttDlg').querySelector(`[data-q="${x.dataset.h}"]`).value)]); if (!n) return dErr('ใส่ชื่อวิชาก่อน'); if (sOrd.includes(n) && rowsOf().includes(n)) return dErr('มีวิชานี้ในตารางแล้ว'); if (a.some(x => x[1] && !(+x[1] >= 0 && +x[1] <= 15))) return dErr('ชั่วโมงต้องเป็นตัวเลข 0–15');
        pushUndoState(); sNew.add(n); sOrd = sOrd.filter(x => x !== n); sOrd.push(n); a.forEach(([lv, h, q]) => { if (+h) classList.filter(c => lvOf(c) === lv).forEach(c => { addMap(c.fullName, n, +h).code = q; }); }); su('ttDlg').close(); done_s(1); const r = su('suGrid').querySelector(`[data-sub="${n}"]`); if (r) r.scrollIntoView({ block: 'center' });
    };
}
function subjDlg(n) {
    const all = subjectMapping.filter(m => m.subject === n), sh = (all[0] || {}).shortName || '', g = byLv().map(([lv, a]) => [lv, all.filter(m => a.some(c => c.fullName === m.classId))]).filter(x => x[1].length);
    dlg_(PE(n), `<label class="su-f">ชื่อวิชา<input id="jN" value="${PE(n)}"></label><label class="su-f">ชื่อย่อในตาราง (เว้นว่าง = ใช้ชื่อเต็ม)<input id="jS" value="${PE(sh)}"></label>${g.length ? '<p class="su-h" style="margin-top:12px">รหัสวิชา</p>' : ''}${g.map(([lv, a]) => { const same = a.every(m => (m.code || '') === (a[0].code || '')); return same ? `<div class="su-sl"><b>${PE(lv)}</b><input data-cd="${PE(a.map(m => m.id).join(' '))}" value="${PE(a[0].code)}" aria-label="รหัส ${PE(lv)}"><span>${a.length} ห้อง</span></div>` : a.map(m => `<div class="su-sl"><b>${PE(getShortName(m.classId))}</b><input data-cd="${PE(m.id)}" value="${PE(m.code)}" aria-label="รหัส ${PE(getShortName(m.classId))}"><span></span></div>`).join(''); }).join('')}
      <div class="tt-acts"><button class="tt-b p" id="jOk">บันทึก</button><span style="flex:1"></span><button class="tt-b r" id="jD">ลบวิชานี้ทุกห้อง</button></div>`);
    su('jOk').onclick = async () => {
        const v = txt_(su('jN').value), s = txt_(su('jS').value), cd = [...su('ttDlg').querySelectorAll('[data-cd]')].map(x => [x.dataset.cd.split(' '), txt_(x.value)]); if (!v) return dErr('ใส่ชื่อวิชาก่อน');
        if (v !== n && rowsOf().includes(v) && !(await sure_(`มีวิชา ${v} อยู่แล้ว ต้องการรวม ${n} เข้าเป็นแถวเดียวกัน`, 'รวมวิชา'))) return; pushUndoState();
        all.forEach(m => { m.subject = v; m.shortName = s; }); cd.forEach(([ids, c]) => ids.forEach(id => { const m = all.find(q => q.id === id); if (m) m.code = c; })); schedules.forEach(x => { const m = all.find(q => q.id === x.mappingId); if (m) { x.subject = m.subject; x.subjectCode = m.code; } });
        if (v !== n) { if (sOrd.includes(v)) sOrd = sOrd.filter(x => x !== n); else sOrd[sOrd.indexOf(n)] = v; if (sNew.delete(n)) sNew.add(v); } su('ttDlg').close(); done_s(1);
    };
    su('jD').onclick = async () => { const p = schedules.filter(x => x.day >= 0 && all.some(m => m.id === x.mappingId)).reduce((a, x) => a + x.duration, 0); if (all.length && !(await sure_(`ลบ ${n} ออกจาก ${all.length} ห้อง${p ? ` และเอา ${p} คาบที่จัดไว้ออกจากตาราง` : ''}`, 'ลบวิชา'))) return; pushUndoState(); all.forEach(dropMap); sNew.delete(n); sOrd = sOrd.filter(x => x !== n); su('ttDlg').close(); done_s(1); };
}
/* ห้องเดียวมีวิชาชื่อเดียวกัน 2 รายการ = ชั่วโมงเยอะจึงแบ่งครู 2 ท่าน (ผู้ใช้ยืนยัน): แก้แยกทีละรายการ ไม่รวมให้เอง */
function twoDlg(cid, n) {
    const d = dlg_(`${PE(getShortName(cid))} ${PE(n)}`, `<p class="su-h">วิชานี้แบ่งครูสอน ${maps(cid, n).length} ท่าน แก้ชั่วโมงของแต่ละท่านได้ ใส่ 0 = เอาออก</p>${maps(cid, n).map(m => `<div class="su-2"><label>ชื่อวิชา<input data-a="${m.id}" value="${PE(m.subject)}"></label><label>รหัส<input data-b="${m.id}" value="${PE(m.code)}"></label><label>ชม.<input inputmode="numeric" data-d="${m.id}" value="${m.hours}"></label><small>${PE(m.teacherId || 'ยังไม่กำหนดครู')}</small></div>`).join('')}<div class="tt-acts"><button class="tt-b p" id="wOk">บันทึก</button></div>`);
    su('wOk').onclick = async () => {
        const a = maps(cid, n).map(m => { const q = k => d.querySelector(`[data-${k}="${m.id}"]`).value; return [m, txt_(q('a')), txt_(q('b')), q('d').trim()]; }); if (a.some(x => !x[1] || !/^\d{1,2}$/.test(x[3]) || +x[3] > 15)) return dErr('ใส่ชื่อและชั่วโมงให้ครบ (0 = เอาออก)');
        const cut = a.reduce((s, x) => s + overPlaced(x[0], +x[3]), 0); if (cut && !(await sure_(`${cut} คาบที่จัดไว้จะถูกเอาออกจากตาราง`, 'บันทึก'))) return; pushUndoState(); a.forEach(([m, s, c, h]) => { if (m.subject !== s) ungroup(m); m.subject = s; m.code = c; if (!+h) return dropMap(m); setHrs(m, +h); schedules.forEach(x => { if (x.mappingId === m.id) { x.subject = s; x.subjectCode = c; } }); }); d.close(); done_s(1);
    };
}
function actDlg() {
    const o = (a, v) => a.map(x => `<option value="${x[0]}" ${+x[0] === +v ? 'selected' : ''}>${x[1]}</option>`).join(''), L = activities.length ? activities : [STD_ACT];
    const d = dlg_('กิจกรรมพัฒนาผู้เรียน', `<p class="su-h">ขึ้นในตารางของทุกห้องและทุกครู โปรเจกต์ใหม่ตั้งเป็นวันศุกร์ คาบ 6–7 ให้เอง</p>${L.map((a, i) => `<div class="su-ac" data-ac="${i}"><label style="grid-column:1/-1">ชื่อ<input data-f="name" value="${PE(a.name)}"></label><label>วัน<select data-f="day">${o(days.map((x, k) => [k, x]), a.day)}</select></label><label>เริ่มคาบ<select data-f="startPeriod">${o(periods.filter(p => !p.isBreak).map(p => [p.id, pNo(p.id) + ' (' + p.time + ')']), a.startPeriod)}</select></label><label>กี่คาบ<select data-f="duration">${o([[1, 1], [2, 2], [3, 3]], a.duration)}</select></label>${activities.length ? `<button type="button" class="tt-b r" data-dl="${i}">ลบ</button>` : ''}</div>`).join('')}<div class="tt-acts"><button class="tt-b p" id="aOk">บันทึก</button><button class="tt-b" id="aN" ${activities.length ? '' : 'hidden'}>+ เพิ่มกิจกรรมอื่น</button></div>`);
    const read = () => L.map((a, i) => { const g = k => d.querySelector(`[data-ac="${i}"] [data-f=${k}]`).value; return { ...a, id: a.id || uid_('act_'), name: txt_(g('name')), day: +g('day'), startPeriod: +g('startPeriod'), duration: +g('duration') }; });
    const save = a => { pushUndoState(); activities = a; d.close(); done_s(1); const hit = schedules.filter(s => s.day >= 0 && a.some(x => x.day === s.day && s.startPeriod < x.startPeriod + x.duration && x.startPeriod < s.startPeriod + s.duration)); if (hit.length) say(`มี ${hit.length} รายการในตารางทับกับเวลากิจกรรม ต้องย้ายที่หน้าตาราง`); };
    su('aOk').onclick = () => { const a = read(); if (a.some(x => !x.name)) return dErr('ใส่ชื่อกิจกรรมก่อน'); if (a.some(x => x.startPeriod + x.duration > 9 || hasBreakInRange(x.startPeriod, x.duration))) return dErr('ช่วงเวลาคร่อมพักเพลหรือเกินคาบ 7'); save(a); };
    su('aN').onclick = () => { activities = [...activities, { id: uid_('act_'), name: '', day: 0, startPeriod: 1, duration: 1 }]; const k = activities.length - 1; actDlg(); const x = su('ttDlg'), clean = () => { activities = activities.filter(q => q.name); x.removeEventListener('close', clean); }; x.addEventListener('close', clean); x.querySelector(`[data-ac="${k}"] input`).focus(); };
    d.querySelectorAll('[data-dl]').forEach(b => { b.onclick = async () => { const a = activities[+b.dataset.dl]; if (a.name && !(await sure_(`ลบ ${a.name} ออกจากตารางทุกห้อง`, 'ลบกิจกรรม'))) return; save(activities.filter(x => x !== a && x.name)); }; });
}
function xlDlg() { const d = dlg_('Excel', `<h3>ดาวน์โหลด</h3><p class="su-h">ครู ห้อง และวิชาของโปรเจกต์นี้ ใช้เป็นแม่แบบกรอกได้</p><button class="tt-b" id="xD">ดาวน์โหลดไฟล์ Excel</button><h3>นำเข้า</h3><p class="su-h">เพิ่มเฉพาะรายการที่ยังไม่มี ไม่ลบและไม่ทับของเดิม</p><div class="tt-acts"><input type="file" id="excelUpload" accept=".xlsx,.xls"><button class="tt-b p" id="xU">นำเข้า</button></div>`); su('xD').onclick = () => exportTemplate().catch(e => dErr(e.message)); su('xU').onclick = () => { if (!su('excelUpload').files.length) return dErr('เลือกไฟล์ก่อน'); d.close(); importExcel(); }; }
