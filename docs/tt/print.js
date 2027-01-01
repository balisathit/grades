// หน้าพิมพ์: ให้เบราว์เซอร์พิมพ์ตารางเป็นตัวอักษรและเส้นจริง (เดิมแคปหน้าจอเป็นภาพ) · ฟอนต์และตราอยู่ในเว็บ ไม่ต้องอัปโหลด
// ค่าที่ปรับเก็บไปกับตารางของเทอมนั้น (data.print) เปิดเครื่องไหนก็เหมือนกัน
let PRT = {}, pMode = 'class', pId = '', pFonts = null;
const PDEF = { sub: 'โรงเรียนบาลีสาธิตศึกษามหาจุฬาลงกรณราชวิทยาลัย วิทยาเขตเชียงใหม่', fs: 16, ts: 22, ss: 20, ns: 15, ls: 27, la: 'left', lx: 22, num: true, room: false };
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
    const M = Array.from({ length: 5 }, () => Array(9).fill(null)), hl = pv('hl') || [], ln = (x, b) => x ? `<div class="ln"${b ? ' style="font-weight:bold"' : ''}>${PE(x)}</div>` : '';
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
        put(s.day, s.startPeriod, s.duration, ln(name, 1) + ln(s.subjectCode) + ln(who) + ln(place), bg);
    });
    activities.forEach(a => put(a.day, a.startPeriod, a.duration, `<div class="wr">${PE(a.name).replace(/\/\s*/g, '/<br/>')}</div>`, ''));
    const la = pv('la'), ls = pNum('ls', 10, 45), img = la === 'none' ? '' : `<img src="${logo || 'seal.png'}" alt="" class="${la === 'center' ? 'mid' : ''}" style="width:${ls}mm;${la === 'left' ? 'left:' + Math.min(200, Math.max(0, +pv('lx') || 0)) + 'mm' : ''}"/>`;
    const title = (PRT.titles || {})[mode + '|' + id] || autoTitle(mode, id);
    return `<div class="pg"><div class="ph">${img}<b class="ln" style="font-size:${pNum('ts', 12, 34)}pt">${PE(title)}</b><div style="font-size:${pNum('ss', 10, 30)}pt"><div class="ln">${PE(pv('sub'))}</div><div class="ln">${PE(pv('sem'))}</div></div></div>`
        + `<table><tr><th><div class="cr"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><line x1="0" y1="0" x2="100" y2="40" stroke="#000" stroke-width=".6"/></svg><i>เวลา</i><u>${pv('num') ? 'วัน/ตาราง' : 'วัน'}</u></div></th>${periods.map(p => `<th>${p.time}</th>`).join('')}</tr>`
        + days.map((d, i) => `<tr><td class="dd" style="font-size:16pt"><div class="bx">${pv('num') ? `วัน${d}/<br/>ตาราง ${i + 1}` : 'วัน' + d}</div></td>${periods.map(p => { if (p.isBreak) return i ? '' : '<td rowspan="5" class="br"><div>พักฉันภัตตาหารเพล</div></td>'; const c = M[i][p.id]; return c === 'x' ? '' : c ? `<td colspan="${c.n}"${c.bg ? ` style="background:${c.bg}"` : ''}><div class="bx" style="font-size:${pNum('fs', 9, 26)}pt">${c.h}</div></td>` : '<td></td>'; }).join('')}</tr>`).join('')
        + `</table><div class="pf" style="font-size:${pNum('ns', 8, 24)}pt">${PE(pv('note'))}</div></div>`;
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

/* ---------- หน้าจอ ---------- */
const pList = () => pMode === 'class' ? classList.map(c => c.fullName) : teacherList;
function openPrint() { if (!pList().includes(pId)) pId = pMode === 'teacher' ? document.getElementById('teacherSelector').value || teacherList[0] || '' : document.getElementById('classSelector').value || (classList[0] || {}).fullName || ''; drawBar(); drawSet(); drawSheet(); }
function drawBar() {
    const n = classList.length + teacherList.length;
    document.getElementById('ttPa').innerHTML = `<select id="pMode" aria-label="ชนิดตาราง"><option value="class">ตารางเรียน (ห้อง)</option><option value="teacher">ตารางสอน (ครู)</option></select><select id="pId" aria-label="เลือกใบ">${pList().map(x => `<option>${PE(x)}</option>`).join('')}</select><button class="tt-b" id="pPrev" aria-label="ใบก่อนหน้า">‹</button><button class="tt-b" id="pNext" aria-label="ใบถัดไป">›</button>
      <button class="tt-b p" id="pOne">พิมพ์ / PDF ใบนี้</button><button class="tt-b" id="pAll">พิมพ์ / PDF ${pMode === 'class' ? 'ทุกห้อง' : 'ทุกครู'} (${pList().length})</button><button class="tt-b" id="pEvery">ทั้งหมด (${n})</button><button class="tt-b" id="pPng">ภาพ PNG ใบนี้</button><button class="tt-b" id="pZip">ภาพทุกใบ (ZIP)</button>
      <div style="flex-basis:100%;font-size:13px;color:#54617a">ต้องการไฟล์ PDF: ในหน้าต่างพิมพ์ เลือกปลายทางเป็น “บันทึกเป็น PDF” ใช้ฟอนต์และตราในเว็บ ไม่ต้องอัปโหลด</div>`;
    const g = k => document.getElementById(k), step = d => { const a = pList(); pId = a[(a.indexOf(pId) + d + a.length) % a.length] || ''; g('pId').value = pId; drawSet(); drawSheet(); };
    g('pMode').value = pMode; g('pId').value = pId; g('pMode').onchange = e => { pMode = e.target.value; pId = ''; openPrint(); }; g('pId').onchange = e => { pId = e.target.value; drawSet(); drawSheet(); };
    g('pPrev').onclick = () => step(-1); g('pNext').onclick = () => step(1);
    const cur = () => [[pMode, pId]], all = m => (m === 'class' ? classList.map(c => c.fullName) : teacherList).map(x => [m, x]);
    g('pOne').onclick = () => doPrint(cur(), pFile(pMode, pId)); g('pAll').onclick = () => doPrint(all(pMode), (pMode === 'class' ? 'ตารางเรียนทุกห้อง ' : 'ตารางสอนทุกครู ') + CUR.name); g('pEvery').onclick = () => doPrint([...all('class'), ...all('teacher')], 'ตารางทั้งหมด ' + CUR.name);
    g('pPng').onclick = () => savePng(cur()); g('pZip').onclick = () => savePng([...all('class'), ...all('teacher')]);
    if (!pId) g('ttPa').querySelectorAll('.tt-b').forEach(b => { b.disabled = true; });
}
const pFile = (m, id) => ((m === 'class' ? 'ตารางเรียน ' : 'ตารางสอน ') + id).replace(/[\\/:*?"<>|]/g, '-');
async function drawSheet() {
    const el = document.getElementById('ttSheet'); if (!pId) { el.style.cssText = ''; el.innerHTML = '<p style="padding:30px;text-align:center">ยังไม่มีข้อมูลให้พิมพ์</p>'; return; }
    await fontsIn(); el.innerHTML = pageHTML(pMode, pId); const pg = el.firstElementChild; fitPage(pg); scaleSheet();
}
function scaleSheet() { const el = document.getElementById('ttSheet'), pg = el.querySelector('.pg'); if (!pg) return; const w = document.getElementById('ttView').clientWidth - 32, k = Math.min(1.25, w / pg.offsetWidth); if (k <= 0) return; pg.style.transform = `scale(${k})`; el.style.width = pg.offsetWidth * k + 'px'; el.style.height = pg.offsetHeight * k + 'px'; }
addEventListener('resize', scaleSheet);
function drawSet() {
    const el = document.getElementById('ttSet'); document.querySelector('.tt-pw').style.gridTemplateColumns = RO ? 'minmax(0,1fr)' : ''; el.hidden = RO; if (RO) return;
    const num = (k, t, a, b) => `<label>${t}<input type="number" data-k="${k}" min="${a}" max="${b}" step="0.5" value="${PE(pv(k))}"></label>`, hl = pv('hl') || [];
    el.innerHTML = `<h3>หัวเรื่องของใบนี้</h3><input id="pTitle" value="${PE((PRT.titles || {})[pMode + '|' + pId] || '')}" placeholder="${PE(autoTitle(pMode, pId))}" aria-label="หัวเรื่องของใบนี้"><p style="margin:4px 0 0;font-size:12.5px;color:#54617a">เว้นว่าง = ใช้หัวเรื่องอัตโนมัติ</p>
      <h3>ข้อความทุกใบ</h3><label>ชื่อโรงเรียน<textarea data-k="sub" style="min-height:58px">${PE(pv('sub'))}</textarea></label><label>ภาคเรียน<input data-k="sem" value="${PE(pv('sem'))}" placeholder="ภาคเรียนที่ 1 ปีการศึกษา 2570"></label><label>ท้ายตาราง<textarea data-k="note">${PE(pv('note'))}</textarea></label>
      <h3>ขนาดตัวอักษร (พอยต์)</h3><div class="tt-two">${num('fs', 'ในตาราง', 9, 26)}${num('ts', 'หัวเรื่อง', 12, 34)}${num('ss', 'ชื่อโรงเรียน', 10, 30)}${num('ns', 'ท้ายตาราง', 8, 24)}</div><p style="margin:6px 0 0;font-size:12.5px;color:#54617a">คำที่ยาวเกินช่อง ระบบย่อให้เฉพาะคำนั้น</p>
      <h3>ตราโรงเรียน</h3><div class="tt-two"><label>ตำแหน่ง<select data-k="la"><option value="left">ซ้าย</option><option value="center">กลาง</option><option value="none">ไม่แสดง</option></select></label>${num('ls', 'ขนาด (มม.)', 10, 45)}${num('lx', 'ห่างจากซ้าย (มม.)', 0, 200)}</div>
      <h3>แสดงในตาราง</h3><label class="ck"><input type="checkbox" data-k="num" ${pv('num') ? 'checked' : ''}>“ตาราง 1–5” ใต้ชื่อวัน</label><label class="ck"><input type="checkbox" data-k="room" ${pv('room') ? 'checked' : ''}>สถานที่เรียนในตารางครู</label>
      <h3>สีพื้นห้องในตารางครู</h3>${hl.map((r, i) => `<div class="tt-hl"><input type="color" data-hl="${i}" value="${pCol(r.k)}" aria-label="สี"><span>${PE(getShortName(r.c))}</span><button class="tt-b r" data-hx="${i}" style="padding:2px 9px">เอาออก</button></div>`).join('')}<label>เพิ่มห้อง<select id="pHl"><option value="">เลือกห้อง</option>${classList.filter(c => !hl.some(r => r.c === c.fullName)).map(c => `<option>${PE(c.fullName)}</option>`).join('')}</select></label>
      <div class="tt-acts" style="margin-top:16px"><button class="tt-b" id="pReset">กลับเป็นค่าตั้งต้น</button></div>`;
    const sv = re => { saveDataToServer(); if (re) drawSet(); drawSheet(); }, copy = () => (pv('hl') || []).map(r => ({ ...r }));
    el.querySelector('[data-k=la]').value = pv('la');
    el.querySelectorAll('[data-k]').forEach(x => { x.onchange = () => { const v = x.type === 'checkbox' ? x.checked : x.type === 'number' ? (x.value === '' ? undefined : +x.value) : x.value; if (v === undefined || v === '') delete PRT[x.dataset.k]; else PRT[x.dataset.k] = v; sv(v === undefined || v === ''); }; });
    document.getElementById('pTitle').onchange = e => { PRT.titles = PRT.titles || {}; const v = e.target.value.trim(), k = pMode + '|' + pId; if (v) PRT.titles[k] = v; else delete PRT.titles[k]; sv(); };
    el.querySelectorAll('[data-hl]').forEach(x => { x.onchange = () => { const a = copy(); a[+x.dataset.hl].k = x.value; PRT.hl = a; sv(); }; }); el.querySelectorAll('[data-hx]').forEach(x => { x.onclick = () => { const a = copy(); a.splice(+x.dataset.hx, 1); PRT.hl = a; sv(1); }; });
    document.getElementById('pHl').onchange = e => { if (!e.target.value) return; PRT.hl = [...copy(), { c: e.target.value, k: '#fdf58f' }]; sv(1); };
    document.getElementById('pReset').onclick = () => showConfirm('ล้างการปรับแต่งหน้าพิมพ์ของตารางนี้ทั้งหมด กลับเป็นค่าตั้งต้น?', () => { PRT = {}; sv(1); });
}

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
    const btn = document.getElementById(list.length > 1 ? 'pZip' : 'pPng'), was = btn.textContent; btn.disabled = true;
    try {
        await fontsIn(); if (list.length === 1) { btn.textContent = 'กำลังทำภาพ…'; pDown(await pngOf(...list[0]), pFile(...list[0]) + '.png'); return; }
        await lib('jszip.min.js', 'JSZip'); const z = new JSZip(); let i = 0; for (const x of list) { btn.textContent = `กำลังทำภาพ ${++i}/${list.length}`; z.file((x[0] === 'class' ? 'ตารางเรียน/' : 'ตารางสอน/') + pFile(...x) + '.png', await pngOf(...x)); }
        pDown(await z.generateAsync({ type: 'blob' }), ('ตาราง ' + CUR.name).replace(/[\\/:*?"<>|]/g, '-') + '.zip');
    } catch (e) { console.error(e); showAlert('ทำภาพไม่สำเร็จ: ' + (e.message || 'เบราว์เซอร์นี้ไม่รองรับ') + '\nใช้ปุ่มพิมพ์ / PDF แทนได้'); } finally { btn.disabled = false; btn.textContent = was; }
}
