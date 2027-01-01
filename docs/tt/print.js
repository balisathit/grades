// หน้าพิมพ์: ให้เบราว์เซอร์พิมพ์ตารางเป็นตัวอักษรและเส้นจริง (เดิมแคปหน้าจอเป็นภาพ) · ฟอนต์และตราอยู่ในเว็บ ไม่ต้องอัปโหลด
// ค่าที่ปรับเก็บไปกับตารางของเทอมนั้น (data.print) เปิดเครื่องไหนก็เหมือนกัน
let PRT = {}, pMode = 'class', pId = '', pFonts = null;
const PDEF = { sub: 'โรงเรียนบาลีสาธิตศึกษามหาจุฬาลงกรณราชวิทยาลัย วิทยาเขตเชียงใหม่', fs: 16, ts: 22, ss: 20, ns: 15, ls: 27, la: 'left', lx: 22, num: true, room: false, x_title: 'b', x_sub: 'n', x_sem: 'n', x_note: 'n', x_subj: 'b', x_code: 'n', x_who: 'n', x_act: 'n', x_day: 'n', x_time: 'b' };   // x_… หนา/เอียง: b หนา · i เอียง · bi ทั้งคู่ · n ปกติ
const PE = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pTerm = () => { const m = /(\d)\s*\/\s*(25\d\d)/.exec(CUR ? CUR.name : ''); return m ? { t: m[1], y: m[2] } : null; };
function pv(k) {
    if (PRT[k] !== undefined && PRT[k] !== '') return PRT[k];
    const t = pTerm();
    if (k === 'sem') return t ? `ภาคเรียนที่ ${t.t} ปีการศึกษา ${t.y}` : '';
    if (k === 'note') return `หมายเหตุ\n  – ตารางจัดกิจกรรมนี้อาจมีการเปลี่ยนแปลงตามความเหมาะสม\n  – ${t ? 'ในปีการศึกษา ' + t.y + ' นี้ ' : ''}กำหนดให้หยุดเรียนวันพระและวันอาทิตย์ **วันไหนตรงกับวันพระให้ยกตารางวันนั้นไปเรียนวันเสาร์**`;
    if (k === 'hl') return classList.filter(c => /ดอนจั่น/.test(c.fullName + c.roomName)).map(c => ({ c: c.fullName, k: '#fdf58f' }));
    return PDEF[k];
}
const pFx = k => { const v = String(pv(k)); return `font-weight:${v.includes('b') ? 'bold' : 'normal'};font-style:${v.includes('i') ? 'italic' : 'normal'}`; };
const pNum = (k, a, b) => Math.min(b, Math.max(a, +pv(k) || PDEF[k])), pCol = k => /^#[0-9a-f]{6}$/i.test(k) ? k : '#fdf58f';
const fullMonk = s => String(s || '').replace(/^พม\.\s*/, 'พระมหา');
function autoTitle(mode, id) {
    if (mode === 'teacher') return 'ตารางจัดกิจกรรมการเรียนรู้ ' + fullMonk(id);
    const c = classList.find(x => x.fullName === id) || { shortName: id, roomName: '' }, m = /^ม\.\s*(.+)/.exec(c.shortName);
    return m ? 'ตารางจัดกิจกรรมการเรียนรู้ ชั้นมัธยมศึกษาปีที่ ' + m[1] + (c.roomName ? ' (' + c.roomName + ')' : '') : 'ตารางจัดกิจกรรมการเรียนรู้ ' + id;
}
const PCSS = `.pg,.pg *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:297mm;height:209.5mm;padding:12mm 15mm 7mm;overflow:hidden;position:relative;font-family:SRB,sans-serif;color:#000;background:#fff;text-align:center}
.pg .ph{position:relative;min-height:27mm;line-height:1.22}.pg .ph img{position:absolute;top:-1mm}.pg .ph img.mid{position:static;display:block;margin:-3mm auto 1mm}.pg .ph b{display:block}
.pg table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:3mm}.pg td,.pg th{border:.3mm solid #000;text-align:center;vertical-align:middle;padding:0 .8mm;overflow:hidden;line-height:1.08}
.pg th{height:12mm;font-size:15pt;padding:0}.pg .cr{position:relative;height:12mm;font-size:14pt}.pg .cr svg{position:absolute;left:0;top:0;width:100%;height:100%}.pg .cr i,.pg .cr u{position:absolute;font-style:normal;text-decoration:none}.pg .cr i{right:2mm;top:0}.pg .cr u{left:1.5mm;bottom:0}
.pg .ln{white-space:nowrap}.pg .wr{overflow-wrap:anywhere}.pg .br div{white-space:nowrap;writing-mode:vertical-rl;transform:rotate(180deg);margin:auto;font-weight:bold;font-size:20pt;letter-spacing:.5mm;line-height:1.2}
.pg .pf{text-align:left;white-space:pre-wrap;line-height:1.2;margin-top:3mm}.pg .pf::first-line{font-weight:bold}`;
document.head.insertAdjacentHTML('beforeend', `<style>@font-face{font-family:SRB;src:url(fonts/THSarabun.ttf)}@font-face{font-family:SRB;font-weight:bold;src:url(fonts/THSarabun-Bold.ttf)}@page{size:A4 landscape;margin:0}@media print{.pg{break-after:page}.pg:last-child{break-after:auto}}${PCSS}</style>`);

/* กระดาษ 1 ใบ: คืน HTML ของตารางห้อง (class) หรือครู (teacher) */
function pageHTML(mode, id, logo) {
    const M = Array.from({ length: 5 }, () => Array(9).fill(null)), hl = pv('hl') || [], ln = (x, k) => x ? `<div class="ln" style="${pFx(k)}">${PE(x)}</div>` : '';
    const put = (d, p, n, html, bg) => { if (d < 0 || d > 4 || p < 1 || p > 8) return; if (M[d][p] && M[d][p] !== 'x') { M[d][p].h += html; M[d][p].n = Math.max(M[d][p].n, n); } else M[d][p] = { h: html, n, bg }; for (let i = 1; i < n && p + i < 9; i++) M[d][p + i] = 'x'; };
    const seen = new Set();
    schedules.forEach(s => {
        if (s.day < 0 || (mode === 'class' ? s.classId : s.teacherId) !== id) return;
        const m = subjectMapping.find(q => q.id === s.mappingId), name = getSubjectDisplayName(s.mappingId) || s.subject; let who, place = '', bg = '';
        if (mode === 'class') { who = s.duration > 1 ? s.teacherId : getTeacherFirstName(s.teacherId); }
        else {
            const g = m && m.groupedWithClassId, both = g ? [s.classId, g].sort() : [s.classId], key = s.day + '|' + s.startPeriod + '|' + s.subject + '|' + both.join('|'); if (seen.has(key)) return; seen.add(key);
            who = both.map(getShortName).join(' + '); place = pv('room') ? getRoomName(s.classId) || (g ? getRoomName(g) : '') : ''; const r = hl.find(x => both.includes(x.c)); if (r) bg = pCol(r.k);
        }
        put(s.day, s.startPeriod, s.duration, ln(name, 'x_subj') + ln(s.subjectCode, 'x_code') + ln(who, 'x_who') + ln(place, 'x_who'), bg);
    });
    activities.forEach(a => put(a.day, a.startPeriod, a.duration, `<div class="wr" style="${pFx('x_act')}">${PE(a.name).replace(/\/\s*/g, '/<br/>')}</div>`, ''));
    const la = pv('la'), ls = pNum('ls', 10, 45), img = la === 'none' ? '' : `<img data-e="logo" src="${logo || 'seal.png'}" alt="" class="${la === 'center' ? 'mid' : ''}" style="width:${ls}mm;${la === 'left' ? 'left:' + Math.min(200, Math.max(0, +pv('lx') || 0)) + 'mm' : ''}"/>`;
    const title = (PRT.titles || {})[mode + '|' + id] || autoTitle(mode, id);
    return `<div class="pg"><div class="ph">${img}<b class="ln" data-e="title" style="font-size:${pNum('ts', 12, 34)}pt;${pFx('x_title')}">${PE(title)}</b><div data-e="head" style="font-size:${pNum('ss', 10, 30)}pt"><div class="ln" style="${pFx('x_sub')}">${PE(pv('sub'))}</div><div class="ln" style="${pFx('x_sem')}">${PE(pv('sem'))}</div></div></div>`
        + `<table data-e="table"><tr><th style="${pFx('x_time')}"><div class="cr"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><line x1="0" y1="0" x2="100" y2="40" stroke="#000" stroke-width=".6"/></svg><i>เวลา</i><u>${pv('num') ? 'วัน/ตาราง' : 'วัน'}</u></div></th>${periods.map(p => `<th style="${pFx('x_time')}">${p.time}</th>`).join('')}</tr>`
        + days.map((d, i) => `<tr><td class="dd" style="font-size:16pt;${pFx('x_day')}"><div class="bx">${pv('num') ? `วัน${d}/<br/>ตาราง ${i + 1}` : 'วัน' + d}</div></td>${periods.map(p => { if (p.isBreak) return i ? '' : '<td rowspan="5" class="br"><div>พักฉันภัตตาหารเพล</div></td>'; const c = M[i][p.id]; return c === 'x' ? '' : c ? `<td colspan="${c.n}"${c.bg ? ` style="background:${c.bg}"` : ''}><div class="bx" style="font-size:${pNum('fs', 9, 26)}pt">${c.h}</div></td>` : '<td></td>'; }).join('')}</tr>`).join('')
        + `</table><div class="pf" data-e="note" style="font-size:${pNum('ns', 8, 24)}pt;${pFx('x_note')}">${PE(pv('note'))}</div></div>`;
}
/* ย่อเฉพาะตัวหนังสือที่ยาวเกินช่อง และจัดความสูงแถวให้พอดีกระดาษเสมอ */
function fitPage(pg) {
    const mm = pg.offsetWidth / 297, pt = mm * 25.4 / 72, tb = pg.querySelector('table'), rows = [...tb.rows].slice(1);
    const used = pg.querySelector('.ph').offsetHeight + pg.querySelector('.pf').offsetHeight + 12 * mm + 6 * mm + 19 * mm + 1.5 * mm, h = Math.max(13 * mm, Math.min(22 * mm, (pg.offsetHeight - used) / 5));
    rows.forEach(r => { r.style.height = h / mm + 'mm'; });
    pg.querySelectorAll('.ph .ln').forEach(e => { let z = parseFloat(getComputedStyle(e).fontSize) / pt; while (e.scrollWidth > e.clientWidth && z > 9) { z -= .5; e.style.fontSize = z + 'pt'; } });
    pg.querySelectorAll('.bx').forEach(b => {
        let z = parseFloat(getComputedStyle(b).fontSize) / pt; while (b.offsetHeight > h - mm * .6 && z > 7) { z -= .5; b.style.fontSize = z + 'pt'; }
        b.querySelectorAll('.ln').forEach(e => { let y = z; while (e.scrollWidth > e.clientWidth && y > 7) { y -= .5; e.style.fontSize = y + 'pt'; } });
    });
    const br = pg.querySelector('.br div'); if (br) { let z = 20; while (br.offsetHeight > h * 5 - 2 * mm && z > 10) { z -= 1; br.style.fontSize = z + 'pt'; } }
}
const fontsIn = () => Promise.all([document.fonts.load('16px SRB', 'กa'), document.fonts.load('bold 16px SRB', 'กa')]);

/* ---------- หน้าจอ (แบบ ข): ซ้ายเลือกใบ ขวากระดาษเต็มใบ กดบนกระดาษเพื่อแก้ ---------- */
const pSel = new Set(), pG = k => document.getElementById(k), pKey = () => pMode + '|' + pId;
const pList = m => { const a = (m || pMode) === 'class' ? classList.map(c => c.fullName) : teacherList.slice(); if ((m || pMode) === 'teacher' && RO) { const me = mine_(); if (me) a.sort((x, y) => (y === me) - (x === me)); } return a; };
const pFile = (m, id) => ((m === 'class' ? 'ตารางเรียน ' : 'ตารางสอน ') + id).replace(/[\\/:*?"<>|]/g, '-');
const pPick = () => pSel.size ? ['class', 'teacher'].flatMap(m => pList(m).filter(x => pSel.has(m + '|' + x)).map(x => [m, x])) : pId ? [[pMode, pId]] : [];
function openPrint() {
    [...pSel].forEach(k => { const [m, ...r] = k.split('|'); if (!pList(m).includes(r.join('|'))) pSel.delete(k); });
    if (!pList().includes(pId)) pId = pMode === 'teacher' ? pG('teacherSelector').value || pList()[0] || '' : pG('classSelector').value || pList()[0] || '';
    closePop(); pG('ppQ').value = ''; drawList(); drawBar(); drawSheet();
}
function drawList() {
    const q = pG('ppQ').value.replace(/\s/g, ''), a = pList().filter(x => !q || (x + getShortName(x)).replace(/\s/g, '').includes(q)), on = a.filter(x => pSel.has(pMode + '|' + x)).length, all = pG('ppAll');
    document.querySelectorAll('[data-pm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pm === pMode));
    all.checked = a.length > 0 && on === a.length; all.indeterminate = on > 0 && on < a.length; all.disabled = !a.length; pG('ppAllT').textContent = q ? 'เลือกที่ค้นเจอ' : pMode === 'class' ? 'เลือกทุกห้อง' : 'เลือกครูทุกท่าน';
    pG('ppList').innerHTML = a.map(x => `<div class="pp-it${x === pId ? ' on' : ''}"><input type="checkbox" data-c="${PE(x)}" aria-label="เลือกพิมพ์ ${PE(x)}" ${pSel.has(pMode + '|' + x) ? 'checked' : ''}><button type="button" data-v="${PE(x)}" ${x === pId ? 'aria-current="true"' : ''}>${PE(x)}</button></div>`).join('') || `<p style="padding:8px;color:#54617a">${q ? 'ไม่พบชื่อนี้' : 'ยังไม่มีข้อมูล'}</p>`;
    all.onchange = () => { a.forEach(x => pSel[all.checked ? 'add' : 'delete'](pMode + '|' + x)); drawList(); drawBar(); };
    pG('ppList').querySelectorAll('[data-c]').forEach(e => { e.onchange = () => { pSel[e.checked ? 'add' : 'delete'](pMode + '|' + e.dataset.c); const t = pG('ppList').scrollTop; drawList(); drawBar(); pG('ppList').scrollTop = t; }; });
    pG('ppList').querySelectorAll('[data-v]').forEach(e => { e.onclick = () => { pId = e.dataset.v; closePop(); pG('ppList').querySelectorAll('.pp-it').forEach(r => r.classList.toggle('on', r.contains(e))); drawBar(); drawSheet(); }; });
}
function drawBar() {
    const n = pSel.size, g = pG('ppGo'), i = pG('ppImg'), w = n ? `ที่เลือก (${n})` : 'ใบนี้'; g.textContent = 'พิมพ์ / PDF ' + w; i.textContent = 'บันทึกภาพ ' + w; g.disabled = i.disabled = !n && !pId; pG('ppClr').hidden = !n;
    pG('ppTip').textContent = RO ? '' : 'กดที่หัวเรื่อง ตรา ตาราง หรือหมายเหตุบนกระดาษเพื่อแก้'; pG('ppLogo').hidden = RO || pv('la') !== 'none';
}
document.querySelectorAll('[data-pm]').forEach(b => { b.onclick = () => { if (pMode === b.dataset.pm) return; pMode = b.dataset.pm; pId = ''; openPrint(); }; });
pG('ppQ').oninput = drawList; pG('ppClr').onclick = () => { pSel.clear(); drawList(); drawBar(); };
pG('ppLogo').onclick = () => { PRT.la = 'left'; pSave(); drawBar(); };
pG('ppGo').onclick = () => { const a = pPick(); doPrint(a, a.length === 1 ? pFile(...a[0]) : 'ตาราง ' + a.length + ' ใบ ' + CUR.name); };
pG('ppImg').onclick = () => savePng(pPick());
const pSave = () => { saveDataToServer(); return drawSheet(); };

async function drawSheet() {
    const el = pG('ttSheet'); if (!pId) { el.style.cssText = ''; el.innerHTML = '<p style="padding:30px;text-align:center">ยังไม่มีข้อมูลให้พิมพ์ เพิ่มห้องหรือครูที่ “ข้อมูลครู ห้อง วิชา” ก่อน</p>'; return; }
    const k = pKey(); await fontsIn(); if (k !== pKey()) return; el.innerHTML = pageHTML(pMode, pId); fitPage(el.firstElementChild); scaleSheet();
    if (!RO) el.querySelectorAll('[data-e]').forEach(z => { z.tabIndex = 0; z.setAttribute('role', 'button'); z.setAttribute('aria-label', 'แก้' + PZ[z.dataset.e][0]); z.classList.toggle('pick', z.dataset.e === pOpen); z.onclick = () => openPop(z.dataset.e); z.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); openPop(z.dataset.e); } }; });
}
function scaleSheet() {
    const el = pG('ttSheet'), pg = el.querySelector('.pg'), st = pG('ttView'), pp = pG('ppWrap'); if (!pg || !st.clientWidth) return;
    const wide = innerWidth > 1100; pp.style.height = wide ? Math.max(460, innerHeight - (pp.getBoundingClientRect().top + scrollY) - 18) + 'px' : '';
    const k = Math.min((st.clientWidth - 28) / pg.offsetWidth, wide ? (st.clientHeight - 28) / pg.offsetHeight : 9); if (k <= 0) return; pg.style.transform = `scale(${k})`; el.style.width = pg.offsetWidth * k + 'px'; el.style.height = pg.offsetHeight * k + 'px';
}
addEventListener('resize', () => { scaleSheet(); placePop(); });

/* กล่องแก้: เปิดข้างจุดที่กด แก้แล้วกระดาษเปลี่ยนทันทีและบันทึกเอง */
let pOpen = '';
const PZ = { title: ['หัวเรื่อง', 'เฉพาะใบนี้ · ขนาดใช้กับทุกใบ'], head: ['ชื่อโรงเรียนและภาคเรียน', 'ใช้กับทุกใบ'], logo: ['ตราโรงเรียน', 'ใช้กับทุกใบ'], note: ['หมายเหตุท้ายตาราง', 'ใช้กับทุกใบ'], table: ['ตาราง', 'ใช้กับทุกใบ'] };
const PR_ = { title: ['ts', 'x_title'], head: ['sub', 'sem', 'ss', 'x_sub', 'x_sem'], logo: ['la', 'ls', 'lx'], note: ['note', 'ns', 'x_note'], table: ['fs', 'num', 'room', 'hl', 'x_subj', 'x_code', 'x_who', 'x_act', 'x_day', 'x_time'] };
function openPop(z) {
    pOpen = z; const d = pG('ppPop'), st = (k, t, a, b, s) => `<div class="pp-st"><span>${t}</span><button type="button" class="tt-b" data-s="${k}" data-d="${-s}" data-a="${a}" data-b="${b}" aria-label="ลด${t}">−</button><b data-n="${k}">${pv(k)}</b><button type="button" class="tt-b" data-s="${k}" data-d="${s}" data-a="${a}" data-b="${b}" aria-label="เพิ่ม${t}">+</button></div>`;
    const bi = (k, t) => `<span class="pp-bi">${[['b', 'หนา', 'B'], ['i', 'เอียง', 'I']].map(x => `<button type="button" class="${x[0]}" data-x="${k}" data-f="${x[0]}" aria-pressed="${String(pv(k)).includes(x[0])}" aria-label="${t} ตัว${x[1]}" title="ตัว${x[1]}">${x[2]}</button>`).join('')}</span>`, br = (k, t) => `<div class="pp-br"><span>${t}</span>${bi(k, t)}</div>`;
    const tx = (k, t, r) => `<div class="pp-tx">${bi('x_' + k, t)}<label>${t}<textarea data-t="${k}" rows="${r}">${PE(pv(k))}</textarea></label></div>`, ck = (k, t) => `<label class="ck"><input type="checkbox" data-k="${k}" ${pv(k) ? 'checked' : ''}>${t}</label>`, hl = pv('hl') || [];
    const body = {
        title: () => `<textarea id="pTitle" rows="2" aria-label="หัวเรื่อง" placeholder="${PE(autoTitle(pMode, pId))}">${PE((PRT.titles || {})[pKey()] || autoTitle(pMode, pId))}</textarea>${st('ts', 'ขนาด', 12, 34, 1)}${br('x_title', 'ตัวหนังสือ')}`,
        head: () => tx('sub', 'ชื่อโรงเรียน', 2) + tx('sem', 'ภาคเรียน', 1) + st('ss', 'ขนาด', 10, 30, 1),
        logo: () => `<div class="pp-sg">${[['left', 'ซ้าย'], ['center', 'กลาง'], ['none', 'ไม่แสดง']].map(x => `<button type="button" data-l="${x[0]}" aria-pressed="${pv('la') === x[0]}">${x[1]}</button>`).join('')}</div>${st('ls', 'ขนาด', 10, 45, 1)}${pv('la') === 'left' ? st('lx', 'เลื่อนซ้าย–ขวา', 0, 200, 3) : ''}`,
        note: () => tx('note', 'ข้อความ', 5) + st('ns', 'ขนาด', 8, 24, 1),
        table: () => st('fs', 'ขนาดตัวอักษร', 9, 26, 1) + `<p class="pp-h">หนา / เอียง</p><div class="pp-g2">${br('x_subj', 'ชื่อวิชา')}${br('x_time', 'เวลา')}${br('x_code', 'รหัสวิชา')}${br('x_day', 'วัน')}${br('x_who', pMode === 'class' ? 'ครู' : 'ห้อง')}${br('x_act', 'กิจกรรม')}</div>` + ck('num', '“ตาราง 1–5” ใต้ชื่อวัน') + (pMode === 'class' ? '' : ck('room', 'แสดงสถานที่เรียน') + `<p class="pp-h">สีพื้นตามห้อง</p>${hl.map((r, i) => `<div class="tt-hl"><input type="color" data-hl="${i}" value="${pCol(r.k)}" aria-label="สีของ ${PE(getShortName(r.c))}"><span>${PE(getShortName(r.c))}</span><button type="button" class="pp-x" data-hx="${i}" aria-label="เอาสี ${PE(getShortName(r.c))} ออก">✕</button></div>`).join('')}<select id="pHl" aria-label="เพิ่มสีให้ห้อง"><option value="">+ เพิ่มห้อง</option>${classList.filter(c => !hl.some(r => r.c === c.fullName)).map(c => `<option>${PE(c.fullName)}</option>`).join('')}</select>`)
    };
    d.innerHTML = `<div class="pp-ph"><div><b>${PZ[z][0]}</b><small>${PZ[z][1]}</small></div><button type="button" class="pp-x" id="ppX" aria-label="ปิด">✕</button></div>${body[z]()}<button type="button" class="pp-lk" id="ppRe">คืนค่าเดิม</button>`;
    d.hidden = false; placePop(); pG('ttSheet').querySelectorAll('[data-e]').forEach(x => x.classList.toggle('pick', x.dataset.e === z)); const f = d.querySelector('textarea'); if (f) f.focus({ preventScroll: true });
    const set = (k, v) => { if (v === '' || v === undefined) delete PRT[k]; else PRT[k] = v; }, copy = () => (pv('hl') || []).map(r => ({ ...r })); let tm = 0; const soon = () => { clearTimeout(tm); tm = setTimeout(pSave, 250); };
    pG('ppX').onclick = closePop;
    pG('ppRe').onclick = () => { PR_[z].forEach(k => delete PRT[k]); if (z === 'title' && PRT.titles) delete PRT.titles[pKey()]; pSave(); openPop(z); };
    d.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { const k = b.dataset.s, v = Math.min(+b.dataset.b, Math.max(+b.dataset.a, (+pv(k) || 0) + +b.dataset.d)); PRT[k] = v; d.querySelector(`[data-n=${k}]`).textContent = v; pSave(); }; });
    d.querySelectorAll('[data-x]').forEach(b => { b.onclick = () => { const k = b.dataset.x, f = b.dataset.f, v = String(pv(k)), on = !v.includes(f); PRT[k] = ['b', 'i'].filter(c => c === f ? on : v.includes(c)).join('') || 'n'; b.setAttribute('aria-pressed', on); pSave(); }; });
    d.querySelectorAll('[data-t]').forEach(t => { t.oninput = () => { set(t.dataset.t, t.value.trim() ? t.value : ''); soon(); }; });
    d.querySelectorAll('[data-k]').forEach(t => { t.onchange = () => { PRT[t.dataset.k] = t.checked; pSave(); }; }); d.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { PRT.la = b.dataset.l; pSave(); drawBar(); if (PRT.la === 'none') closePop(); else openPop('logo'); }; });
    d.querySelectorAll('[data-hl]').forEach(x => { x.onchange = () => { const a = copy(); a[+x.dataset.hl].k = x.value; PRT.hl = a; pSave(); }; }); d.querySelectorAll('[data-hx]').forEach(x => { x.onclick = () => { const a = copy(); a.splice(+x.dataset.hx, 1); PRT.hl = a; pSave(); openPop('table'); }; });
    if (pG('pHl')) pG('pHl').onchange = e => { if (!e.target.value) return; PRT.hl = [...copy(), { c: e.target.value, k: '#fdf58f' }]; pSave(); openPop('table'); };
    if (pG('pTitle')) { const key = pKey(); pG('pTitle').oninput = e => { const v = e.target.value.trim().replace(/\s*\n\s*/g, ' '); PRT.titles = PRT.titles || {}; if (v && v !== autoTitle(...key.split(/\|(.*)/s))) PRT.titles[key] = v; else delete PRT.titles[key]; soon(); }; }
}
function placePop() {
    const d = pG('ppPop'); if (d.hidden) return; d.style.cssText = ''; if (innerWidth <= 1100) return;   // จอเล็ก: อยู่ใต้กระดาษตาม CSS
    const z = pG('ttSheet').querySelector(`[data-e=${pOpen}]`), S = pG('ttView').getBoundingClientRect(); if (!z) return; const r = z.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
    let x = pOpen === 'logo' ? r.right + 16 : S.right - w - 14, y = pOpen === 'note' ? r.top - h - 14 : pOpen === 'table' ? r.top + 20 : r.top; d.style.left = Math.max(8, Math.min(x, S.right - w - 8) - S.left) + 'px'; d.style.top = Math.max(8, Math.min(y, S.bottom - h - 8) - S.top) + 'px';
}
function closePop() { pOpen = ''; const d = pG('ppPop'); d.hidden = true; pG('ttSheet').querySelectorAll('.pick').forEach(x => x.classList.remove('pick')); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && pOpen) closePop(); });
pG('ttView').addEventListener('pointerdown', e => { if (pOpen && !e.target.closest('#ppPop,[data-e]')) closePop(); });

/* ---------- พิมพ์ / ภาพ ---------- */
async function doPrint(list, name) {
    await fontsIn(); const el = document.getElementById('ttPrint'), was = document.title; el.style.cssText = 'display:block;position:absolute;left:-9999px;top:0;width:297mm'; el.innerHTML = list.map(x => pageHTML(...x)).join('');
    el.querySelectorAll('.pg').forEach(fitPage); await Promise.all([...el.querySelectorAll('img')].map(i => i.decode().catch(e => { console.error('ตราโรงเรียนโหลดไม่ได้', e); }))); el.style.cssText = '';
    document.title = name.replace(/[\\/:*?"<>|]/g, '-'); window.print(); setTimeout(() => { document.title = was; }, 1500);
}
const b64 = async u => { const r = await fetch(u); if (!r.ok) throw new Error('โหลด ' + u + ' ไม่ได้'); const b = await r.blob(); return new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); }); };
async function pngOf(mode, id) {
    if (!pFonts) pFonts = await Promise.all(['fonts/THSarabun.ttf', 'fonts/THSarabun-Bold.ttf', 'seal.png'].map(b64));
    const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-9999px;top:0'; document.body.appendChild(box);
    try {
        box.innerHTML = pageHTML(mode, id, pFonts[2]); const pg = box.firstElementChild; await pg.querySelector('img')?.decode(); fitPage(pg); const w = pg.offsetWidth, h = pg.offsetHeight, k = 2.5;
        const css = `@font-face{font-family:SRB;src:url(${pFonts[0]})}@font-face{font-family:SRB;font-weight:bold;src:url(${pFonts[1]})}` + PCSS.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${css}</style>${new XMLSerializer().serializeToString(pg)}</div></foreignObject></svg>`;
        const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); await new Promise(r => setTimeout(r, 60));
        const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
        return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('สร้างภาพไม่ได้')), 'image/png'));
    } finally { box.remove(); }
}
const pDown = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
async function savePng(list) {
    const btn = pG('ppImg'), was = btn.textContent; btn.disabled = true;
    try {
        await fontsIn(); if (list.length === 1) { btn.textContent = 'กำลังทำภาพ…'; pDown(await pngOf(...list[0]), pFile(...list[0]) + '.png'); return; }
        await lib('jszip.min.js', 'JSZip'); const z = new JSZip(); let i = 0; for (const x of list) { btn.textContent = `กำลังทำภาพ ${++i}/${list.length}`; z.file((x[0] === 'class' ? 'ตารางเรียน/' : 'ตารางสอน/') + pFile(...x) + '.png', await pngOf(...x)); }
        pDown(await z.generateAsync({ type: 'blob' }), ('ตาราง ' + CUR.name).replace(/[\\/:*?"<>|]/g, '-') + '.zip');
    } catch (e) { console.error(e); showAlert('ทำภาพไม่สำเร็จ: ' + (e.message || 'เบราว์เซอร์นี้ไม่รองรับ') + '\nใช้ปุ่มพิมพ์ / PDF แทนได้'); } finally { btn.disabled = false; btn.textContent = was; drawBar(); }
}
