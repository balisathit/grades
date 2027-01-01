// หน้าครู: ตารางของฉัน + ห้องที่เป็นครูประจำชั้น + ค้นหาห้อง/ครู · ดูอย่างเดียว ไม่แก้ข้อมูล
// ครูประจำชั้นมาจากระบบโฮมรูม · วันหยุด/วันพระมาจากระบบลงเวลา (คำสั่ง home ของ Timetable.gs)
const TV = { as: false, home: null, sec: 'me', room: '', kind: 'class', pick: { class: '', teacher: '' }, d: -1, key: '' };
/* จอแคบ หรือเครื่องที่ใช้นิ้วแตะเป็นหลัก (มือถือ ไอแพดทุกแนว) = แบบทีละวัน · คอมที่ใช้เมาส์ = ตารางเต็ม */
const tvNarrow = () => matchMedia('(max-width: 800px), (pointer: coarse)').matches, tvBKK = () => { const s = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }); return { iso: s.slice(0, 10), min: +s.slice(11, 13) * 60 + +s.slice(14, 16) }; };
let tvNow = tvBKK;                                                                     // ข้อทดสอบเปลี่ยนเวลาได้ที่นี่
const tvAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, tvDow = iso => new Date(iso + 'T12:00:00Z').getUTCDay();
const MTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], tvDate = iso => `${+iso.slice(8)} ${MTH[+iso.slice(5, 7) - 1]}`, tvWd = iso => tvDow(iso) === 6 ? 'เสาร์' : tvDow(iso) ? days[tvDow(iso) - 1] : 'อาทิตย์';
const tvT = (p, k) => { const [a, b] = periods.find(x => x.id === p).time.split('-')[k].split('.'); return +a * 60 + +b; }, tvHM = (p, k) => periods.find(x => x.id === p).time.split('-')[k];

/* วันนี้ใช้ตารางของวันไหน — กติกาเดียวกับ dayInfo_ ของระบบลงเวลา:
 * วันหยุด/วันพระ = หยุด · วันเสาร์เรียนเฉพาะสัปดาห์ที่มีวันพระตรงกับ จ.–ศ. และใช้ตารางของวันพระวันนั้น · "วันทำงาน…"/"วันกิจกรรม…" = มาโรงเรียน */
function tvDay(iso) {
    const H = (TV.home && TV.home.hol) || {}, h = H[iso] || '', w = tvDow(iso), force = /^(วันทำงาน|วันกิจกรรม)/.test(h); let sat = -1; if (w === 6) for (let i = 1; i <= 5; i++) if ((H[tvAdd(iso, -i)] || '').includes('วันพระ')) sat = 5 - i;
    if (h && !force) return { d: -1, why: h }; if (!force && ((TV.home && TV.home.brk) || []).some(b => iso >= b[0] && iso <= b[1])) return { d: -1, why: 'ปิดภาคเรียน' };
    if (w >= 1 && w <= 5) return { d: w - 1, why: force ? h : '' }; if (w === 6 && sat >= 0) return { d: sat, why: `เรียนชดเชยวันพระ ใช้ตารางวัน${days[sat]}`, sat: true };
    return { d: -1, why: w === 6 ? 'วันเสาร์' : 'วันอาทิตย์' };
}
function tvNext(iso) { for (let i = 1; i < 45; i++) { const x = tvAdd(iso, i), t = tvDay(x); if (t.d >= 0) return { iso: x, ...t }; } return null; }

/* คาบของครู (t) หรือห้อง (c): รวมห้องนับครั้งเดียว · คืน { "วัน|คาบ": {n ชื่อวิชา, w ห้อง/ครู, l จำนวนคาบ} } */
function tvRows(k, id) {
    const o = {}, put = (d, p, x) => { const q = d + '|' + p; if (o[q]) { if (!o[q].w.includes(x.w)) o[q].w += ' · ' + x.w; o[q].l = Math.max(o[q].l, x.l); } else o[q] = x; };
    schedules.forEach(s => {
        if (s.day < 0 || (k === 'teacher' ? s.teacherId : s.classId) !== id) return; const m = subjectMapping.find(x => x.id === s.mappingId), g = m && m.groupedWithClassId, n = getSubjectDisplayName(s.mappingId) || s.subject;
        put(s.day, s.startPeriod, k === 'teacher' ? { n, w: (g ? [s.classId, g].sort() : [s.classId]).map(getShortName).join(' + '), l: s.duration, r: !!g } : { n, w: s.duration > 1 ? s.teacherId : getTeacherFirstName(s.teacherId), l: s.duration });
    });
    activities.forEach(a => put(a.day, a.startPeriod, { n: a.name.split('/')[0].trim(), w: 'ทุกห้อง', l: a.duration, a: true })); return o;
}
const tvOn = (o, d) => Object.keys(o).filter(q => +q.split('|')[0] === d).map(q => ({ p: +q.split('|')[1], ...o[q] })).sort((a, b) => a.p - b.p), tvCnt = L => L.reduce((a, x) => a + (x.a ? 0 : x.l), 0);
const tvCur = L => { const m = tvNow().min, i = L.findIndex(x => tvT(Math.min(8, x.p + x.l - 1), 1) > m); return i < 0 ? null : { x: L[i], on: tvT(L[i].p, 0) <= m }; };

/* ---------- ครูคนนี้คือใคร และประจำชั้นห้องไหน ---------- */
const tvMe = () => { const s = LSG('tt_me'); return s && teacherList.includes(s) ? s : mine_(); }, tvSame = (a, b) => { const f = s => nm_(String(s).replace(/^\s*น\.\s*ส\.\s*/, '').trim().split(/\s+/)[0]); return nm_(a) === nm_(b) || (f(a).length > 3 && f(a) === f(b)); };
/* ห้องประถม (ผู้ใช้กำหนด 1 ม.ค. 2570): ห้อง 1–2 สวนดอก · ห้อง 3 ดอนจั่น · แม่อีดไม่อยู่ในตารางสอน */
function tvRoomOf(r) { if (/^ประถม/.test(r.c)) { const k = { สวนดอก: /[12]$/, ดอนจั่น: /3$/ }[r.w]; return k ? classList.filter(c => /ประถม/.test(c.fullName) && k.test(c.fullName.trim())) : []; } return classList.filter(c => getShortName(c.fullName).replace(/\s/g, '') === r.c.replace(/\s/g, '')); }
const tvMyRooms = me => { const own = !me ? [ME.name] : me === mine_() ? [me, ME.name] : [me], a = [];   // ที่ปรึกษาที่ไม่มีคาบสอน: ใช้ชื่อที่ล็อกอิน
    ((TV.home && TV.home.hr) || []).forEach(r => { if (r.n.some(n => own.some(x => tvSame(n, x)))) tvRoomOf(r).forEach(c => a.includes(c.fullName) || a.push(c.fullName)); }); return a; };
const tvAdv = id => { const a = []; ((TV.home && TV.home.hr) || []).forEach(r => { if (tvRoomOf(r).some(c => c.fullName === id)) a.push(...r.n); }); return [...new Set(a)]; };

/* ---------- วาด ---------- */
const tvWeek = () => { const t = tvNow().iso, mon = tvAdd(t, 1 - (tvDow(t) || 7)), nx = tvDay(t).d < 0 ? tvNext(t) : null; return nx && nx.iso > tvAdd(mon, 6) ? tvAdd(mon, 7) : mon; };   // วันจันทร์ของสัปดาห์ที่แสดง · สัปดาห์นี้หยุดหมดแล้ว = สัปดาห์หน้า
const tvOff = d => { const x = tvDay(tvAdd(tvWeek(), d)); return x.d < 0 ? x.why : ''; };
function tvGrid(o) {
    const td = tvDay(tvNow().iso);
    const cur = td.d >= 0 ? tvCur(tvOn(o, td.d)) : null, P = periods.filter(p => !p.isBreak), brk = periods.find(p => p.isBreak).id;
    return `<div style="overflow-x:auto"><table class="tv-g"><thead><tr><th></th>${periods.map(p => p.isBreak ? '<th class="bk"></th>' : `<th><b>คาบ ${pNo(p.id)}</b><small>${p.time}</small></th>`).join('')}</tr></thead><tbody>${days.map((dn, d) => {
        const h = tvOff(d), now = td.d === d; let skip = 0;
        return `<tr class="${now ? 'now0' : h ? 'off' : ''}"><th class="d" scope="row">${dn}<small>${now ? (td.sat ? 'เรียนวันนี้ (ชดเชย)' : 'วันนี้') : h ? PE(h.includes('วันพระ') ? 'วันพระ เรียนเสาร์' : 'หยุด') : ''}</small></th>${periods.map(p => {
            if (p.id === brk) return d ? '' : `<td class="bk" rowspan="5">พักฉันเพล</td>`; if (skip) { skip--; return ''; } const x = o[d + '|' + p.id]; if (!x) return '<td></td>'; skip = x.l - 1;
            return `<td colspan="${x.l}"><div class="tv-c ${x.a ? 'a' : x.r ? 'r' : ''} ${now && cur && cur.x.p === p.id ? 'now' : ''}" title="${PE(x.n + ' · ' + x.w)}"><b>${PE(x.n)}</b><span>${PE(x.w)}</span></div></td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>`;
}
function tvList(o) {
    const td = tvDay(tvNow().iso), nx = tvNext(tvNow().iso), d = TV.d >= 0 ? TV.d : td.d >= 0 ? td.d : nx ? nx.d : 0, now = d === td.d, L = tvOn(o, d), cur = now ? tvCur(L) : null, m = tvNow().min; let h = '', p = 1;
    while (p <= 8) {
        if (periods.find(x => x.id === p).isBreak) { h += `<div class="tv-l bk">${periods.find(x => x.id === p).time} พักฉันเพล</div>`; p++; continue; } const x = o[d + '|' + p]; if (!x) { h += `<div class="tv-l fr"><span>${tvHM(p, 0)}</span>ว่าง</div>`; p++; continue; }
        const e = Math.min(8, p + x.l - 1), on = cur && cur.x.p === p; h += `<div class="tv-l ${on ? 'now' : now && tvT(e, 1) <= m ? 'past' : ''}"><span><b>${tvHM(p, 0)}</b>${tvHM(e, 1)}</span><div><b>${PE(x.n)}</b><small>${PE(x.w)} · คาบ ${pNo(p)}${e > p ? '–' + pNo(e) : ''}</small></div>${on ? `<em>${cur.on ? 'ตอนนี้' : 'คาบต่อไป'}</em>` : ''}</div>`; p = e + 1;
    }
    const off = now ? '' : tvOff(d); if (off) h = `<p class="tv-mu" style="color:#a33c0b;font-weight:600;padding:4px 6px 8px">${tvDate(tvAdd(tvWeek(), d))} ${PE(off)}${off.includes('วันพระ') ? ' ไปเรียนวันเสาร์แทน' : ''}</p>` + h;
    return `<div class="tv-dy" role="group" aria-label="เลือกวัน">${days.map((n, i) => `<button type="button" data-d="${i}" aria-pressed="${i === d}" aria-label="วัน${n}${i === td.d ? ' วันนี้' : ''}">${['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.'][i]}${i === td.d ? '<i></i>' : ''}</button>`).join('')}</div>${h}`;
}
const tvTable = (k, id) => { const o = tvRows(k, id); return tvNarrow() ? tvList(o) : tvGrid(o); };
function tvTop(o) {
    const t = tvNow(), td = tvDay(t.iso), all = tvCnt(Object.values(o)), wk = `<p class="tv-mu">ทั้งสัปดาห์สอน ${all} คาบ</p>`, warn = TV.home && TV.home.holErr ? '<p class="tv-mu" style="color:#a33c0b">ดึงปฏิทินวันหยุดไม่ได้ชั่วคราว วันหยุดอาจไม่แสดง</p>' : '';
    if (td.d < 0) { const n = tvNext(t.iso), L = n ? tvOn(o, n.d) : [], f = L.find(x => !x.a); return `<div class="tv-cd tv-top"><div><h2>วันนี้หยุด</h2><p class="tv-mu">วัน${tvWd(t.iso)}ที่ ${tvDate(t.iso)}${/^วัน(เสาร์|อาทิตย์)$/.test(td.why) ? '' : ' · ' + PE(td.why)}</p>${warn}</div>${n ? `<div class="tv-nx"><small>วันเรียนถัดไป วัน${tvWd(n.iso)}ที่ ${tvDate(n.iso)}${n.sat ? ' (ชดเชยวันพระ)' : ''}</small><b>${tvCnt(L) ? 'สอน ' + tvCnt(L) + ' คาบ' : 'ไม่มีสอน'}</b>${f ? ` · เริ่ม ${tvHM(f.p, 0)} น. ${PE(f.n)} ${PE(f.w)}` : ''}</div>` : ''}</div>`; }
    const L = tvOn(o, td.d), n = tvCnt(L), c = tvCur(L);
    return `<div class="tv-cd tv-top"><div><h2>วัน${tvWd(t.iso)} · ${n ? 'สอน ' + n + ' คาบ' : 'ไม่มีสอน'}</h2><p class="tv-mu">${tvDate(t.iso)}${td.why ? ' · ' + PE(td.why) : ''}</p>${wk}${warn}</div>${c ? `<div class="tv-nx"><small>${c.on ? 'ตอนนี้ ถึง ' + tvHM(Math.min(8, c.x.p + c.x.l - 1), 1) : 'คาบต่อไป ' + tvHM(c.x.p, 0)} น.</small><b>${PE(c.x.n)}</b> · ${PE(c.x.w)}</div>` : n ? '<div class="tv-nx ok"><small>วันนี้สอนครบแล้ว</small></div>' : ''}</div>`;
}
const tvPr = (k, id, t) => `<button type="button" class="tt-b" data-pr="${k}" data-id="${PE(id)}">${t}</button>`;
const TVI = { me: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M9 10v10M8 3v4M16 3v4"/></svg>', rm: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/></svg>', find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' };
function tvDraw() {
    if (!CUR || !document.body.classList.contains('tv')) return; document.body.classList.toggle('tv-n', tvNarrow()); const me = tvMe(), R = tvMyRooms(me), el = $t('view-mine'), find = $t('nav-find').classList.contains('active'), nar = tvNarrow(); if (!R.includes(TV.room)) TV.room = R[0] || ''; if (!R.length || !nar) TV.sec = 'me';
    const tm = pTerm(); $t('tvTerm').textContent = document.body.classList.contains('tv-one') && tm ? `ภาคเรียนที่ ${tm.t}/${tm.y}` : '';
    const nav = $t('tvNav'), on = find ? 'find' : TV.sec; nav.hidden = !nar; nav.innerHTML = [['me', 'ตารางของฉัน'], ...(R.length ? [['rm', 'ห้องประจำชั้น']] : []), ['find', 'ค้นหา']].map(x => `<button type="button" data-n="${x[0]}" ${x[0] === on ? 'aria-current="page"' : ''}>${TVI[x[0]]}${x[1]}</button>`).join('');
    nav.querySelectorAll('button').forEach(b => { b.onclick = () => { TV.d = -1; if (b.dataset.n === 'find') return tvGo('find'); TV.sec = b.dataset.n; tvGo('mine'); }; });
    if (find) return tvFind();
    const ask = `<div class="tv-cd"><div class="tv-hh" style="margin:0"><h2>ท่านคือครูท่านไหนในตารางนี้</h2><select id="tvWho" aria-label="เลือกชื่อของท่าน"><option value="">เลือกชื่อของท่าน</option>${teacherList.map(t => `<option ${t === me ? 'selected' : ''}>${PE(t)}</option>`).join('')}</select></div><p class="tv-mu" style="margin-top:8px">${me ? '' : 'ชื่อที่ล็อกอินไม่ตรงกับชื่อในตาราง '}เลือกครั้งเดียว เครื่องนี้จะจำไว้${me ? '' : ' · ถ้าไม่มีคาบสอนภาคเรียนนี้ไม่ต้องเลือก'}</p></div>`;
    const room = TV.room ? `<section class="tv-cd"><div class="tv-hh"><h2>${nar ? 'ห้องประจำชั้น' : 'ห้องที่เป็นครูประจำชั้น'}</h2><div class="tv-ch">${R.map(c => `<button type="button" data-r="${PE(c)}" aria-pressed="${c === TV.room}">${PE(getShortName(c))}</button>`).join('')}</div><span class="tv-sp"></span>${tvPr('class', TV.room, 'พิมพ์ตารางห้อง')}</div>${tvTable('class', TV.room)}</section>` : TV.home && TV.home.hrErr ? '<p class="tv-mu">ดึงข้อมูลครูประจำชั้นจากโฮมรูมไม่ได้ชั่วคราว</p>' : '';
    if (!me) { el.innerHTML = nar && TV.sec === 'rm' ? room : ask + (nar && R.length ? '' : room); } else if (nar && TV.sec === 'rm') el.innerHTML = room;
    else el.innerHTML = (TV.ask ? ask : '') + tvTop(tvRows('teacher', me)) + `<section class="tv-cd"><div class="tv-hh"><h2>ตารางสอนของฉัน</h2><span class="tv-mu">${PE(me)}</span>${LSG('tt_me') || TV.as ? '<button type="button" class="pp-lk" id="tvChg">เปลี่ยนชื่อ</button>' : ''}<span class="tv-sp"></span>${tvPr('teacher', me, 'พิมพ์ตารางของฉัน')}</div>${tvTable('teacher', me)}</section>${nar ? '' : room}`;
    if ($t('tvWho')) $t('tvWho').onchange = e => { const v = e.target.value; if (v === mine_() || !v) { try { localStorage.removeItem('tt_me'); } catch (x) { console.error(x); } } else LSS('tt_me', v); TV.ask = false; TV.room = ''; tvDraw(); };
    if ($t('tvChg')) $t('tvChg').onclick = () => { TV.ask = !TV.ask; tvDraw(); }; tvBind(el);
}
function tvFind() {
    const el = $t('view-find'), k = TV.kind, A = k === 'class' ? classList.map(c => c.fullName) : teacherList; if (!A.includes(TV.pick[k])) TV.pick[k] = A[0] || ''; const id = TV.pick[k], adv = k === 'class' && id ? tvAdv(id) : [];
    el.innerHTML = `<section class="tv-cd"><div class="tv-f"><div class="pp-sg" role="group" aria-label="ค้นหาอะไร"><button type="button" data-k="class" aria-pressed="${k === 'class'}">ห้อง</button><button type="button" data-k="teacher" aria-pressed="${k === 'teacher'}">ครู</button></div><select id="tvPick" aria-label="${k === 'class' ? 'เลือกห้อง' : 'เลือกครู'}">${A.map(x => `<option ${x === id ? 'selected' : ''}>${PE(x)}</option>`).join('')}</select></div>${id ? `<div class="tv-hh"><div><h2>${PE(id)}</h2>${adv.length ? `<p class="tv-mu">ครูประจำชั้น ${adv.map(PE).join(', ')}</p>` : k === 'teacher' ? `<p class="tv-mu">ทั้งสัปดาห์สอน ${tvCnt(Object.values(tvRows(k, id)))} คาบ</p>` : ''}</div><span class="tv-sp"></span>${tvPr(k, id, 'พิมพ์ใบนี้')}</div>${tvTable(k, id)}` : '<p class="tv-mu">ยังไม่มีข้อมูล</p>'}</section>`;
    el.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { TV.kind = b.dataset.k; tvDraw(); }; }); $t('tvPick').onchange = e => { TV.pick[k] = e.target.value; tvDraw(); }; tvBind(el);
}
function tvBind(el) {
    el.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { TV.d = +b.dataset.d; tvDraw(); }; }); el.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { TV.room = b.dataset.r; tvDraw(); }; });
    el.querySelectorAll('[data-pr]').forEach(b => { b.onclick = () => doPrint([[b.dataset.pr, b.dataset.id]], pFile(b.dataset.pr, b.dataset.id)); });
}
function tvGo(p) { switchTab(p); scrollTo(0, 0); }

/* ---------- เปิด/ปิดหน้าครู ---------- */
function tvMode(on) {
    const b = document.body.classList, act = document.querySelector('.tt-tabs .active'); b.toggle('tv', on); b.toggle('tv-one', on && LIST.filter(t => t.st !== 'ลบ').length < 2); b.toggle('tv-n', on && tvNarrow()); if (!on) { $t('tvNav').hidden = true; TV.as = false; } $t('tvAsb').hidden = !TV.as;
    const want = on ? (/mine|find|export/.test(act.id) ? '' : 'nav-mine') : /mine|find/.test(act.id) ? 'nav-home' : ''; if (want) { act.classList.remove('active'); $t(want).classList.add('active'); }
}
async function tvLoad() {
    if (!document.body.classList.contains('tv') || !CUR) return; const id = CUR.id; if (TV.key === id && TV.home) return tvDraw();
    try { const r = await api('home', { id }); if (!CUR || CUR.id !== id) return; TV.home = r; TV.key = id; } catch (e) { if (e.message === 'ไม่รู้จักคำสั่งนี้') TV.home = {}; else { console.error(e); TV.home = { hrErr: 1, holErr: 1 }; } TV.key = ''; }
    tvDraw();
}
async function tvAs(on) {
    if (on) { if (AP.pv || !(await leave_())) return; RO = true; TV.as = true; document.body.classList.add('ro'); $t('ttPub').innerHTML = CUR && CUR.st !== 'ประกาศใช้' ? '<p class="tt-note">โปรเจกต์นี้เป็นร่าง ครูท่านอื่นยังไม่เห็น</p>' : ''; }
    else { RO = !ME.editor; TV.as = false; document.body.classList.toggle('ro', RO); try { localStorage.removeItem('tt_me'); } catch (e) { console.error(e); } TV.ask = false; if (!RO) st_('บันทึกแล้ว', 'okk'); }
    tvMode(on); if (CUR) switchTab(document.querySelector('.tt-tabs .active').id.slice(4)); scrollTo(0, 0); if (on) tvLoad();
}
pG('tvAs').onclick = () => tvAs(true); pG('tvAsx').onclick = () => tvAs(false);   // pG จาก print.js ($t อยู่ใน sync.js ซึ่งโหลดทีหลัง)
let tvW = tvNarrow(), tvMin = ''; addEventListener('resize', () => { if (tvW !== tvNarrow()) { tvW = tvNarrow(); tvDraw(); } });
setInterval(() => { const t = tvNow(), k = t.iso + t.min; if (k === tvMin || document.hidden) return; tvMin = k; const a = document.activeElement; if (a && /SELECT|INPUT/.test(a.tagName)) return; tvDraw(); }, 20000);   // คาบต่อไปเดินตามเวลา ไม่วาดทับระหว่างเลือกชื่อ
