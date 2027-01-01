// หน้าจัดตาราง: ยกมาจากเว็บเดิม v100 วิธีจัดเหมือนเดิมทุกอย่าง · การโหลด/บันทึกอยู่ใน sync.js · การพิมพ์อยู่ใน print.js
// 1. ตัวแปรและข้อมูลหลัก
// ==========================================
const periods = [
    { id: 1, time: '08.40-09.30', isBreak: false },
    { id: 2, time: '09.30-10.20', isBreak: false },
    { id: 3, time: '10.20-11.10', isBreak: false },
    { id: 4, time: '11.10-12.30', isBreak: true, name: 'พักเพล' },
    { id: 5, time: '12.30-13.20', isBreak: false },
    { id: 6, time: '13.20-14.10', isBreak: false },
    { id: 7, time: '14.10-15.00', isBreak: false },
    { id: 8, time: '15.00-15.50', isBreak: false }
];
const BREAK_IDS = new Set(periods.filter(p => p.isBreak).map(p => p.id));
const days = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์'];

let teacherList = [];
let classList = [];
let subjectMapping = [];
let schedules = [];
let activities = [];
const MAX_UNDO = 20;
let _undoStack = [];
let _redoStack = [];

function _cloneState() {
    return {
        schedules:      schedules.map(s => ({ ...s })),
        classList:      classList.map(c => ({ ...c })),
        teacherList:    [...teacherList],
        subjectMapping: subjectMapping.map(s => ({ ...s })),
        activities:     activities.map(a => ({ ...a }))
    };
}
function pushUndoState() {
    _undoStack.push(_cloneState());
    if (_undoStack.length > MAX_UNDO) _undoStack.shift();
    _redoStack = [];
    _updateUndoRedoBtns();
}
function _restoreState(state) {
    schedules      = state.schedules;
    classList      = state.classList;
    teacherList    = state.teacherList;
    subjectMapping = state.subjectMapping;
    activities     = state.activities;
    syncAllDropdowns(); renderAll(); saveDataToServer();
}
function undoAction() {
    if (!_undoStack.length) return;
    _redoStack.push(_cloneState());
    _restoreState(_undoStack.pop());
    _updateUndoRedoBtns();
}
function redoAction() {
    if (!_redoStack.length) return;
    _undoStack.push(_cloneState());
    _restoreState(_redoStack.pop());
    _updateUndoRedoBtns();
}
function _updateUndoRedoBtns() {
    const u = document.getElementById('btnUndo');
    const r = document.getElementById('btnRedo');
    if (u) u.disabled = _undoStack.length === 0;
    if (r) r.disabled = _redoStack.length === 0;
}
document.addEventListener('keydown', function(e) {
    if (RO || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') { e.preventDefault(); undoAction(); }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) { e.preventDefault(); redoAction(); }
});

// ==========================================
// Modal
// ==========================================
function openModal(title, contentHtml, saveCallback) {
    document.getElementById('modalTitle').innerHTML = title;
    document.getElementById('modalBody').innerHTML = contentHtml;
    document.getElementById('modalSaveBtn').onclick = saveCallback;
    document.getElementById('customModal').classList.add('active');
}
function closeModal() { document.getElementById('customModal').classList.remove('active'); }

function _closeDialog() { document.getElementById('dialogModal').classList.remove('active'); }

function showAlert(message, onOk) {
    document.getElementById('dialogIcon').textContent = 'ℹ️';
    document.getElementById('dialogTitle').textContent = 'แจ้งเตือน';
    document.getElementById('dialogMessage').textContent = message;
    const cancelBtn = document.getElementById('dialogCancelBtn');
    const okBtn     = document.getElementById('dialogOkBtn');
    cancelBtn.style.display = 'none';
    okBtn.className = 'btn-primary btn-success';
    okBtn.textContent = 'ตกลง';
    okBtn.onclick = () => { _closeDialog(); if (onOk) onOk(); };
    document.getElementById('dialogModal').classList.add('active');
}

function showConfirm(message, onConfirm, onCancel) {
    document.getElementById('dialogIcon').textContent = '❓';
    document.getElementById('dialogTitle').textContent = 'ยืนยัน';
    document.getElementById('dialogMessage').textContent = message;
    const cancelBtn = document.getElementById('dialogCancelBtn');
    const okBtn     = document.getElementById('dialogOkBtn');
    cancelBtn.style.display = '';
    cancelBtn.textContent = 'ยกเลิก';
    okBtn.className = 'btn-primary btn-success';
    okBtn.textContent = 'ยืนยัน';
    cancelBtn.onclick = () => { _closeDialog(); if (onCancel) onCancel(); };
    okBtn.onclick     = () => { _closeDialog(); if (onConfirm) onConfirm(); };
    document.getElementById('dialogModal').classList.add('active');
}

function showConfirmDanger(icon, title, message, confirmLabel, onConfirm) {
    document.getElementById('dialogIcon').textContent = icon || '⚠️';
    document.getElementById('dialogTitle').textContent = title || 'ยืนยัน';
    document.getElementById('dialogMessage').textContent = message;
    const cancelBtn = document.getElementById('dialogCancelBtn');
    const okBtn     = document.getElementById('dialogOkBtn');
    cancelBtn.style.display = '';
    cancelBtn.textContent = 'ยกเลิก';
    okBtn.className = 'btn-primary btn-danger';
    okBtn.textContent = confirmLabel || 'ลบ';
    cancelBtn.onclick = () => { _closeDialog(); };
    okBtn.onclick     = () => { _closeDialog(); if (onConfirm) onConfirm(); };
    document.getElementById('dialogModal').classList.add('active');
}

function showPrompt(icon, title, desc, placeholder, onConfirm, defaultValue) {
    document.getElementById('promptIcon').textContent  = icon  || '📁';
    document.getElementById('promptTitle').textContent = title || 'กรอกข้อมูล';
    document.getElementById('promptDesc').textContent  = desc  || '';
    const input = document.getElementById('promptInput');
    input.placeholder = placeholder || 'ระบุชื่อ...';
    input.value = defaultValue || '';
    document.getElementById('promptCancelBtn').onclick = () => {
        document.getElementById('promptModal').classList.remove('active');
    };
    const doConfirm = () => {
        const val = input.value.trim();
        document.getElementById('promptModal').classList.remove('active');
        if (onConfirm) onConfirm(val);
    };
    document.getElementById('promptOkBtn').onclick = doConfirm;
    input.onkeydown = (e) => { if (e.key === 'Enter') doConfirm(); };
    document.getElementById('promptModal').classList.add('active');
    setTimeout(() => input.focus(), 80);
}

// ==========================================
// 2. Navigation
// ==========================================
function switchTab(tabId) {
    ['home', 'export', 'manage'].forEach(t => {
        document.getElementById('view-' + t).classList.add('hidden');
        document.getElementById('nav-' + t).classList.remove('active');
    });
    document.getElementById('view-' + tabId).classList.remove('hidden');
    document.getElementById('nav-' + tabId).classList.add('active');
    if (tabId === 'home') { syncAllDropdowns(); renderAll(); }
    if (tabId === 'export') openPrint();
    if (tabId === 'manage') { syncAllDropdowns(); renderManageView(); }
}

function syncAllDropdowns() {
    const hClass = document.getElementById('classSelector');
    const mClass = document.getElementById('manageSubjectClassSelector');
    const hTeacher = document.getElementById('teacherSelector');
    const curHClass = hClass.value, curMClass = mClass.value, curHTeach = hTeacher.value;

    hClass.innerHTML = ''; mClass.innerHTML = '';
    classList.forEach(c => { hClass.add(new Option(c.fullName, c.fullName)); mClass.add(new Option(c.fullName, c.fullName)); });
    if (classList.some(c => c.fullName === curHClass)) hClass.value = curHClass;
    if (classList.some(c => c.fullName === curMClass)) mClass.value = curMClass;

    hTeacher.innerHTML = '<option value="">-- เลือกครูผู้สอน --</option>';
    teacherList.forEach(t => hTeacher.add(new Option(t, t)));
    if (teacherList.includes(curHTeach)) hTeacher.value = curHTeach;
}

function renderManageView() { renderClasses(); renderTeachers(); renderSubjects(); renderActivities(); }
function getTeacherFirstName(fullName) {
    if (!fullName) return '';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) return parts[0] || '';
    const titles = ['นาย', 'นาง', 'นางสาว', 'ดร.', 'ผศ.', 'รศ.', 'ศ.', 'อ.', 'พระ', 'พระอาจารย์'];
    return titles.includes(parts[0]) ? (parts[1] || parts[0]) : parts[0];
}


function getSubjectDisplayName(mappingId) {
    const m = subjectMapping.find(m => m.id === mappingId);
    if (!m) return '';
    return (m.shortName && m.shortName.trim()) ? m.shortName.trim() : m.subject;
}

function migrateClassItem(c) {
    if (typeof c === 'string') {
        const parenMatch = c.match(/^(.+?)\s*\((.+)\)$/);
        if (parenMatch) {
            return { fullName: c, shortName: parenMatch[1].trim(), roomName: parenMatch[2].trim() };
        }
        const autoShort = c.replace(
            /^ชั้นประถมศึกษา\s+วัด(\S+)(?:\s+ห้อง\s*(\d+))?$/,
            (_, place, room) => 'ประถม' + place + (room ? ' ' + room : '')
        );
        return { fullName: c, shortName: autoShort, roomName: '' };
    }
    return { fullName: c.fullName || '', shortName: c.shortName || c.fullName || '', roomName: c.roomName || '' };
}

function getShortName(classId) {
    const found = classList.find(c => c.fullName === classId);
    return found ? (found.shortName || found.fullName) : (classId || '');
}
function getRoomName(classId) {
    const found = classList.find(c => c.fullName === classId);
    return found ? (found.roomName || '') : '';
}

function shortenClassId(id) {
    return getShortName(id);
}


// ==========================================
// 3. จัดการชั้นเรียน
// ==========================================
let _dragSrcIdx  = null;
let _dragSrcType = null;

function _onDragStart(e, idx, type) {
    _dragSrcIdx  = idx;
    _dragSrcType = type;
    e.dataTransfer.effectAllowed = 'move';
}
function _onDragOver(e, el) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    document.querySelectorAll('.list-item.drag-over').forEach(x => x.classList.remove('drag-over'));
    el.classList.add('drag-over');
}
function _onDragDrop(e, targetIdx) {
    e.preventDefault();
    if (_dragSrcIdx === null || _dragSrcIdx === targetIdx) return;
    pushUndoState();
    const arr = _dragSrcType === 'class' ? classList : teacherList;
    const [item] = arr.splice(_dragSrcIdx, 1);
    arr.splice(targetIdx, 0, item);
    syncAllDropdowns();
    if (_dragSrcType === 'class') renderClasses(); else renderTeachers();
    saveDataToServer();
    _dragSrcIdx = null;
}
function _onDragEnd() {
    document.querySelectorAll('.list-item.drag-over, .list-item.dragging')
        .forEach(x => x.classList.remove('drag-over', 'dragging'));
    _dragSrcIdx = null;
}
function _makeDraggable(el, idx, type) {
    el.draggable = true;
    el.addEventListener('dragstart', e => { el.classList.add('dragging'); _onDragStart(e, idx, type); });
    el.addEventListener('dragover',  e => _onDragOver(e, el));
    el.addEventListener('drop',      e => _onDragDrop(e, idx));
    el.addEventListener('dragend',   _onDragEnd);
}

function renderClasses() {
    const container = document.getElementById('classListContainer');
    container.innerHTML = '';
    classList.forEach((c, idx) => {
        const div = document.createElement('div');
        div.className = 'list-item';
        const shortLabel = c.shortName && c.shortName !== c.fullName ? ` | ย่อ: ${c.shortName}` : '';
        const roomLabel  = c.roomName ? ` | ห้อง: ${c.roomName}` : '';
        div.innerHTML = `
            <span class="drag-handle" title="ลากเพื่อเรียงลำดับ">⠿</span>
            <div class="list-item-info"><div class="list-item-title">${c.fullName}${shortLabel}${roomLabel}</div></div>
            <div class="list-actions">
                <button class="btn-primary btn-warning" onclick="editClass(${idx})">แก้ไข</button>
                <button class="btn-primary btn-danger" onclick="deleteClass(${idx})">ลบ</button>
            </div>`;
        _makeDraggable(div, idx, 'class');
        container.appendChild(div);
    });
}
function addClass() {
    const fullName  = document.getElementById('newClassFullName').value.trim();
    const shortName = document.getElementById('newClassShortName').value.trim() || fullName;
    const roomName  = document.getElementById('newClassRoomName').value.trim();
    if (!fullName) return;
    if (classList.some(c => c.fullName === fullName)) return showAlert('มีชั้นเรียนนี้แล้ว');
    pushUndoState();
    classList.push({ fullName, shortName, roomName });
    document.getElementById('newClassFullName').value = '';
    document.getElementById('newClassShortName').value = '';
    document.getElementById('newClassRoomName').value = '';
    syncAllDropdowns(); renderClasses(); saveDataToServer();
}
function editClass(idx) {
    const old = classList[idx];
    openModal('📝 แก้ไขชั้นเรียน',
        `<div class="form-group"><label>ชื่อเต็ม</label><input type="text" id="modalClassFull" value="${old.fullName}"></div>
         <div class="form-group"><label>ชื่อย่อ (บรรทัด 3 ในตาราง)</label><input type="text" id="modalClassShort" value="${old.shortName}"></div>
         <div class="form-group"><label>ชื่อห้อง/สถานที่ (บรรทัด 4 ในตาราง)</label><input type="text" id="modalClassRoom" value="${old.roomName}"></div>`,
        () => {
            const newFull  = document.getElementById('modalClassFull').value.trim();
            const newShort = document.getElementById('modalClassShort').value.trim() || newFull;
            const newRoom  = document.getElementById('modalClassRoom').value.trim();
            if (!newFull) { closeModal(); return; }
            if (newFull !== old.fullName && classList.some(c => c.fullName === newFull)) { showAlert('มีชั้นเรียนนี้แล้ว!'); return; }
            pushUndoState();
            classList[idx] = { fullName: newFull, shortName: newShort, roomName: newRoom };
            if (newFull !== old.fullName) {
                subjectMapping.forEach(s => { if (s.classId === old.fullName) s.classId = newFull; if (s.groupedWithClassId === old.fullName) s.groupedWithClassId = newFull; });
                schedules.forEach(s => { if (s.classId === old.fullName) s.classId = newFull; });
            }
            syncAllDropdowns(); renderClasses(); renderSubjects(); renderAll(); saveDataToServer();
            closeModal();
        });
}
function deleteClass(idx) {
    const cName = classList[idx].fullName;
    showConfirm(`ต้องการลบชั้นเรียน ${cName} และวิชาเรียนทั้งหมดของห้องนี้หรือไม่?`, () => {
        pushUndoState();
        classList.splice(idx, 1);
        subjectMapping = subjectMapping.filter(s => s.classId !== cName);
        subjectMapping.forEach(s => { if (s.groupedWithClassId === cName) s.groupedWithClassId = ''; });
        schedules = schedules.filter(s => s.classId !== cName);
        syncAllDropdowns(); renderClasses(); renderSubjects(); renderAll(); saveDataToServer();
    });
}

// ==========================================
// 4. จัดการครู
// ==========================================
function renderTeachers() {
    const container = document.getElementById('teacherListContainer');
    container.innerHTML = '';
    teacherList.forEach((t, idx) => {
        const div = document.createElement('div');
        div.className = 'list-item';
        div.innerHTML = `
            <span class="drag-handle" title="ลากเพื่อเรียงลำดับ">⠿</span>
            <div class="list-item-info"><div class="list-item-title">👨‍🏫 ${t}</div></div>
            <div class="list-actions">
                <button class="btn-primary btn-warning" onclick="editTeacher(${idx})">แก้ไข</button>
                <button class="btn-primary btn-danger" onclick="deleteTeacher(${idx})">ลบ</button>
            </div>`;
        _makeDraggable(div, idx, 'teacher');
        container.appendChild(div);
    });
}
function addTeacher() {
    const val = document.getElementById('newTeacherName').value.trim();
    if (!val) return; if (teacherList.includes(val)) return showAlert('มีรายชื่อนี้แล้ว');
    pushUndoState(); teacherList.push(val); document.getElementById('newTeacherName').value = '';
    syncAllDropdowns(); renderTeachers(); renderAll(); saveDataToServer();
}
function editTeacher(idx) {
    const oldVal = teacherList[idx];
    openModal('👨‍🏫 แก้ไขชื่อครูผู้สอน',
        `<div class="form-group"><label>ชื่อ-นามสกุลครูผู้สอน</label><input type="text" id="modalInputTeacher" value="${oldVal}"></div>`,
        () => {
            const newVal = document.getElementById('modalInputTeacher').value.trim();
            if (newVal && newVal !== oldVal) {
                if (teacherList.includes(newVal)) { showAlert('มีรายชื่อครูนี้แล้ว!'); return; }
                pushUndoState(); teacherList[idx] = newVal;
                subjectMapping.forEach(s => { if (s.teacherId === oldVal) s.teacherId = newVal; });
                schedules.forEach(s => { if (s.teacherId === oldVal) s.teacherId = newVal; });
                syncAllDropdowns(); renderTeachers(); renderSubjects(); renderAll(); saveDataToServer();
            }
            closeModal();
        });
}
function deleteTeacher(idx) {
    showConfirm(`ต้องการลบครู ${teacherList[idx]} หรือไม่?`, () => {
        pushUndoState();
        const tName = teacherList[idx];
        teacherList.splice(idx, 1);
        subjectMapping.forEach(s => { if (s.teacherId === tName) s.teacherId = ""; });
        schedules = schedules.filter(s => s.teacherId !== tName);
        syncAllDropdowns(); renderTeachers(); renderSubjects(); renderAll(); saveDataToServer();
    });
}

// ==========================================
// 5. จัดการวิชา
// ==========================================
function renderSubjects() {
    const classId = document.getElementById('manageSubjectClassSelector').value;
    const container = document.getElementById('subjectListContainer');
    container.innerHTML = '';
    if (!classId) return;
    subjectMapping.filter(s => s.classId === classId).forEach(s => {
        container.innerHTML += `<div class="list-item">
            <div class="list-item-info">
                <div class="list-item-title">📘 ${s.subject} ${s.code ? `(${s.code})` : ''}</div>
                <div class="list-item-sub">⏱ ${s.hours} ชม./สัปดาห์${s.shortName ? ` · ชื่อย่อ: <b>${s.shortName}</b>` : ''}</div>
            </div>
            <div class="list-actions">
                <button class="btn-primary btn-warning" onclick="editSubject('${s.id}')">แก้ไข</button>
                <button class="btn-primary btn-danger" onclick="deleteSubject('${s.id}')">ลบ</button>
            </div></div>`;
    });
}
function copySubjectsFromClass() {
    const targetClassId = document.getElementById('manageSubjectClassSelector').value;
    if (!targetClassId) return showAlert('กรุณาเลือกชั้นเรียนปลายทางก่อน');

    const sources = classList.filter(c => c.fullName !== targetClassId);
    if (!sources.length) return showAlert('ไม่มีห้องเรียนอื่นให้คัดลอก');

    const opts = sources.map((c, i) =>
        `<option value="${c.fullName}">${c.fullName}</option>`
    ).join('');

    openModal('📋 คัดลอกวิชาจากห้องอื่น',
        `<div class="form-group">
            <label>คัดลอกจากห้อง</label>
            <select id="copySourceClass" style="width:100%">${opts}</select>
        </div>
        <div class="form-group" style="margin-top:10px;">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                <input type="checkbox" id="copyOverwrite"> เขียนทับวิชาที่ชื่อซ้ำ (ถ้าไม่เลือก จะข้ามวิชาที่มีอยู่แล้ว)
            </label>
        </div>`,
        () => {
            const sourceClassId = document.getElementById('copySourceClass').value;
            const overwrite     = document.getElementById('copyOverwrite').checked;
            const sourceSubs    = subjectMapping.filter(s => s.classId === sourceClassId);
            if (!sourceSubs.length) { showAlert('ห้องต้นทางไม่มีวิชาให้คัดลอก'); return; }

            pushUndoState();
            let added = 0, skipped = 0;
            sourceSubs.forEach(s => {
                const exists = subjectMapping.find(
                    m => m.classId === targetClassId && m.subject === s.subject && (m.code || '') === (s.code || '')
                );
                if (exists) {
                    if (overwrite) {
                        exists.shortName = s.shortName;
                        exists.hours     = s.hours;
                        skipped++;
                    } else {
                        skipped++;
                    }
                    return;
                }
                subjectMapping.push({
                    id: 'm_' + Date.now() + Math.floor(Math.random() * 1000) + added,
                    classId:  targetClassId,
                    subject:  s.subject,
                    shortName: s.shortName,
                    code:     s.code,
                    hours:    s.hours,
                    teacherId: '',
                    groupedWithClassId: ''
                });
                added++;
            });
            renderSubjects(); saveDataToServer(); closeModal();
            showAlert(`✅ คัดลอกสำเร็จ\nเพิ่ม ${added} วิชา${skipped ? ` · ข้าม/อัปเดต ${skipped} วิชา` : ''}`);
        }
    );
}

function addSubject() {
    const classId = document.getElementById('manageSubjectClassSelector').value;
    const name = document.getElementById('newSubName').value.trim();
    const shortName = document.getElementById('newSubShortName').value.trim();
    const code = document.getElementById('newSubCode').value.trim();
    const hours = parseInt(document.getElementById('newSubHours').value);
    if (!classId) return showAlert('กรุณาเลือกชั้นเรียนก่อน');
    if (!name) return showAlert('กรุณาระบุชื่อวิชา');
    if (subjectMapping.some(s => s.classId === classId && s.subject === name && (s.code||'') === code)) return showAlert('มีวิชานี้ในชั้นเรียนนี้แล้ว');
    pushUndoState(); subjectMapping.push({ id: 'm_' + Date.now() + Math.floor(Math.random()*1000), classId, subject: name, shortName, code, hours, teacherId: "", groupedWithClassId: "" });
    document.getElementById('newSubName').value = '';
    document.getElementById('newSubShortName').value = '';
    document.getElementById('newSubCode').value = '';
    renderSubjects(); saveDataToServer();
}
function editSubject(mappingId) {
    const sub = subjectMapping.find(s => s.id === mappingId);
    if (!sub) return;
    openModal('📘 แก้ไขรายวิชา', `
        <div class="form-group"><label>ชื่อวิชา</label><input type="text" id="modalSubName" value="${sub.subject}"></div>
        <div class="form-group"><label>ชื่อย่อ <span style="font-weight:normal;color:#64748b;">(แสดงในตาราง)</span></label><input type="text" id="modalSubShortName" placeholder="ถ้าว่างจะใช้ชื่อเต็ม" value="${sub.shortName || ''}"></div>
        <div class="form-group"><label>รหัสวิชา</label><input type="text" id="modalSubCode" value="${sub.code || ''}"></div>
        <div class="form-group"><label>จำนวน ชม./สัปดาห์</label>
            <select id="modalSubHours">${[1,2,3,4,5].map(h=>`<option value="${h}" ${sub.hours===h?'selected':''}>${h} ชม./สัปดาห์</option>`).join('')}</select>
        </div>`,
        () => {
            const newName = document.getElementById('modalSubName').value.trim();
            const newShortName = document.getElementById('modalSubShortName').value.trim();
            const newCode = document.getElementById('modalSubCode').value.trim();
            const newHours = parseInt(document.getElementById('modalSubHours').value);
            if (!newName) { showAlert('กรุณาระบุชื่อวิชา'); return; }
            pushUndoState();
            const oldHours = sub.hours;
            sub.subject = newName; sub.shortName = newShortName; sub.code = newCode; sub.hours = newHours;

            // อัปเดตชื่อ/รหัสในทุก schedule
            schedules.forEach(s => {
                if (s.mappingId === mappingId) { s.subject = newName; s.subjectCode = newCode; }
            });

            // ปรับจำนวนกล่องหากชั่วโมงเปลี่ยน และมีครูแล้ว
            if (sub.teacherId && newHours !== oldHours) {
                const existing = schedules.filter(s => s.mappingId === mappingId);
                const totalScheduled = existing.reduce((sum, s) => sum + s.duration, 0);
                const diff = newHours - totalScheduled;
                if (diff > 0) {
                    for (let i = 0; i < diff; i++) {
                        schedules.push(makePoolCard(mappingId, sub.classId, sub.teacherId, newName, newCode));
                    }
                } else if (diff < 0) {
                    let toRemove = -diff;
                    // ลบกล่องในพูลก่อน
                    for (const c of [...existing].filter(s => s.day === -1)) {
                        if (toRemove <= 0) break;
                        schedules = schedules.filter(s => s.id !== c.id);
                        toRemove -= c.duration;
                    }
                }
            }
            renderSubjects(); renderAll(); saveDataToServer(); closeModal();
        });
}
function deleteSubject(mappingId) {
    showConfirm('ต้องการลบวิชานี้และตารางสอนที่จัดไว้หรือไม่?', () => {
        pushUndoState();
        subjectMapping = subjectMapping.filter(s => s.id !== mappingId);
        schedules = schedules.filter(s => s.mappingId !== mappingId);
        renderSubjects(); renderAll(); saveDataToServer();
    });
}

// ==========================================
// 5.5 กำหนดครูผู้สอน
// ==========================================
function makePoolCard(mappingId, classId, teacherId, subject, subjectCode) {
    return {
        id: 's_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
        mappingId, classId, teacherId, subject, subjectCode,
        day: -1, startPeriod: -1, duration: 1
    };
}

function renderTeacherAssignmentPanel() {
    const classId = document.getElementById('classSelector').value;
    const tbody = document.getElementById('teacherAssignmentList');
    const titleSpan = document.getElementById('assignTeacherTitle');
    tbody.innerHTML = '';
    if (!classId) { titleSpan.innerText = ""; return; }
    titleSpan.innerText = `(${classId})`;

    const subs = subjectMapping.filter(s => s.classId === classId);
    if (subs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 20px; color: #64748b;">ยังไม่มีรายวิชาสำหรับชั้นเรียนนี้</td></tr>`;
        return;
    }
    subs.forEach((s, idx) => {
        let teacherOpts = `<option value="">-- เลือกครูผู้สอน --</option>`;
        teacherList.forEach(t => { teacherOpts += `<option value="${t}" ${s.teacherId===t?'selected':''}>${t}</option>`; });

        // รวมห้อง: คลาสที่มีวิชาเดียวกัน + ครูเดียวกัน (ยกเว้นห้องตัวเอง)
        const groupCandidates = s.teacherId
            ? subjectMapping.filter(m => m.id !== s.id && m.subject === s.subject && m.teacherId === s.teacherId)
            : [];
        let groupOpts = `<option value="">-- ไม่รวม --</option>`;
        if (groupCandidates.length > 0) {
            groupCandidates.forEach(m => { groupOpts += `<option value="${m.classId}" ${(s.groupedWithClassId||'')=== m.classId?'selected':''}>${m.classId}</option>`; });
        } else {
            groupOpts += `<option value="" disabled style="color:#94a3b8;">ไม่มีห้องที่ตรงกัน</option>`;
        }
        const groupBorderColor = s.groupedWithClassId ? '#10b981' : groupCandidates.length > 0 ? '#f59e0b' : '#cbd5e1';

        tbody.innerHTML += `<tr>
            <td style="text-align:center;">${idx+1}</td>
            <td>${s.subject}</td>
            <td>${s.code || '-'}</td>
            <td style="text-align:center;">${s.hours}</td>
            <td><select onchange="setGroupedClass('${s.id}', this.value)" style="width:100%; border-color:${groupBorderColor};">${groupOpts}</select></td>
            <td><select onchange="assignTeacherToSubject('${s.id}', this.value)" style="width:100%; border-color:${s.teacherId?'#10b981':'#cbd5e1'};">${teacherOpts}</select></td>
        </tr>`;
    });
}

function assignTeacherToSubject(mappingId, teacherName) {
    const sub = subjectMapping.find(s => s.id === mappingId);
    if (!sub) return;
    pushUndoState();

    const existingForMapping = schedules.filter(s => s.mappingId === mappingId);
    // ยกเลิก รวมห้อง เมื่อเปลี่ยนครู
    if (sub.teacherId !== teacherName && sub.groupedWithClassId) {
        const prev = subjectMapping.find(m =>
            m.classId === sub.groupedWithClassId && m.subject === sub.subject
        );
        if (prev) prev.groupedWithClassId = '';
        sub.groupedWithClassId = '';
    }
    sub.teacherId = teacherName;

    if (teacherName !== "") {
        if (existingForMapping.length > 0) {
            // อัปเดตครูในกล่องที่มีอยู่แล้ว
            existingForMapping.forEach(s => s.teacherId = teacherName);
        } else {
            // สร้างกล่องใหม่ N กล่องตามจำนวนชั่วโมง
            for (let i = 0; i < sub.hours; i++) {
                schedules.push(makePoolCard(mappingId, sub.classId, teacherName, sub.subject, sub.code));
            }
        }
    } else {
        schedules = schedules.filter(s => s.mappingId !== mappingId);
    }
    renderAll(); saveDataToServer();
}

function setGroupedClass(mappingId, targetClassId) {
    const sub = subjectMapping.find(s => s.id === mappingId);
    if (!sub) return;
    pushUndoState();
    // ยกเลิกการเชื่อมโยงเก่า (two-way)
    if (sub.groupedWithClassId) {
        const prev = subjectMapping.find(m =>
            m.classId === sub.groupedWithClassId && m.subject === sub.subject && m.teacherId === sub.teacherId
        );
        if (prev) prev.groupedWithClassId = '';
    }
    sub.groupedWithClassId = targetClassId;
    // เชื่อมโยงฝั่งตรงข้าม
    if (targetClassId) {
        const partner = subjectMapping.find(m =>
            m.classId === targetClassId && m.subject === sub.subject && m.teacherId === sub.teacherId
        );
        if (partner) partner.groupedWithClassId = sub.classId;
    }
    renderAll(); saveDataToServer();
}

// ==========================================
// 6. หน้าจัดตาราง
// ==========================================
function areGrouped(s1, s2) {
    const m1 = subjectMapping.find(m => m.id === s1.mappingId);
    const m2 = subjectMapping.find(m => m.id === s2.mappingId);
    if (!m1 || !m2) return false;
    return (m1.groupedWithClassId && m1.groupedWithClassId === s2.classId) ||
           (m2.groupedWithClassId && m2.groupedWithClassId === s1.classId);
}

function checkConflicts() {
    const conflictMap = new Map();
    function addInfo(id, type, value) {
        if (!conflictMap.has(id)) conflictMap.set(id, { classes: [], teachers: [] });
        const info = conflictMap.get(id);
        if (type === 'class' && !info.classes.includes(value)) info.classes.push(value);
        if (type === 'teacher' && !info.teachers.includes(value)) info.teachers.push(value);
    }
    for (let i = 0; i < schedules.length; i++) {
        for (let j = i + 1; j < schedules.length; j++) {
            const s1 = schedules[i], s2 = schedules[j];
            if (s1.day >= 0 && s1.day === s2.day) {
                const overlap = (s1.startPeriod < s2.startPeriod + s2.duration) &&
                                (s2.startPeriod < s1.startPeriod + s1.duration);
                if (overlap) {
                    if (s1.classId === s2.classId) {
                        addInfo(s1.id, 'teacher', s2.teacherId);
                        addInfo(s2.id, 'teacher', s1.teacherId);
                    }
                    if (s1.teacherId === s2.teacherId && !areGrouped(s1, s2)) {
                        addInfo(s1.id, 'class', s2.classId);
                        addInfo(s2.id, 'class', s1.classId);
                    }
                }
            }
        }
    }
    return conflictMap;
}

function buildGridHTML() {
    let html = '<div class="cell cell-header">วัน/คาบ</div>';
    periods.forEach(p => {
        if (p.isBreak) html += `<div class="cell cell-header break-col"><span class="break-text">${p.name}</span></div>`;
        else html += `<div class="cell cell-header"><div>คาบ ${p.id}</div><small>${p.time}</small></div>`;
    });
    days.forEach((day, dIndex) => {
        html += `<div class="cell cell-time">${day}</div>`;
        periods.forEach(p => {
            if (p.isBreak) html += `<div class="cell break-col"></div>`;
            else html += `<div class="cell drop-zone" data-day="${dIndex}" data-period="${p.id}"></div>`;
        });
    });
    return html;
}

function renderAll() {
    const classId = document.getElementById('classSelector').value;
    const teacherId = document.getElementById('teacherSelector').value;

    document.getElementById('classTitle').innerText = `ตารางเรียน: ${classId || 'ไม่ได้เลือก'}`;
    document.getElementById('teacherTitle').innerText = `ตารางสอน: ${teacherId || 'ไม่ได้เลือก'}`;

    const classGrid = document.getElementById('classGrid');
    const teacherGrid = document.getElementById('teacherGrid');
    const pool = document.getElementById('unassignedPool');

    classGrid.innerHTML = buildGridHTML();
    teacherGrid.innerHTML = buildGridHTML();
    pool.innerHTML = '';

    if (!classId) return;

    const conflicts = checkConflicts();

    schedules.forEach(schedule => {
        if (schedule.day === -1 && schedule.classId === classId) {
            renderBlock(schedule, pool, 'student', null, true);
        } else if (schedule.day >= 0 && schedule.classId === classId) {
            renderBlock(schedule, classGrid, 'student', conflicts.get(schedule.id) || null, false);
        }
    });

    if (teacherId) {
        const teacherScheds = schedules.filter(s => s.teacherId === teacherId && s.day >= 0);
        const renderedIds = new Set();
        teacherScheds.forEach(sch => {
            if (renderedIds.has(sch.id)) return;
            const mapping = subjectMapping.find(m => m.id === sch.mappingId);
            const groupedClassId = mapping?.groupedWithClassId;
            if (groupedClassId) {
                const partner = teacherScheds.find(s =>
                    s.classId === groupedClassId &&
                    s.day === sch.day &&
                    s.startPeriod === sch.startPeriod &&
                    !renderedIds.has(s.id)
                );
                if (partner) {
                    renderedIds.add(sch.id);
                    renderedIds.add(partner.id);
                    renderCombinedBlock([sch, partner], teacherGrid);
                    return;
                }
            }
            renderedIds.add(sch.id);
            renderBlock(sch, teacherGrid, 'teacher', conflicts.get(sch.id) || null, false);
        });
    }

    // กิจกรรมแสดงในทุกตาราง
    activities.forEach(act => {
        renderActivityBlock(act, classGrid);
        if (teacherId) renderActivityBlock(act, teacherGrid);
    });

    setupDragAndDrop();
    renderTimetableSummary(classId, teacherId);
    renderTeacherAssignmentPanel();
}

function renderTimetableSummary(classId, teacherId) {
    const classSummaryEl   = document.getElementById('classSummary');
    const teacherSummaryEl = document.getElementById('teacherSummary');

    // --- ตารางนักเรียน ---
    if (classSummaryEl) {
        classSummaryEl.innerHTML = '';
        if (classId) {
            const classMappings = subjectMapping.filter(m => m.classId === classId);
            const scheduled = new Map();
            schedules.forEach(s => {
                if (s.classId === classId && s.day >= 0) {
                    scheduled.set(s.mappingId, (scheduled.get(s.mappingId) || 0) + s.duration);
                }
            });
            let totalSched = 0, totalReq = 0;
            const pills = classMappings.map(m => {
                const done = scheduled.get(m.id) || 0;
                const req  = m.hours || 0;
                totalSched += done; totalReq += req;
                const cls  = done >= req && req > 0 ? 'complete' : done > 0 ? 'partial' : '';
                const name = (m.shortName && m.shortName.trim()) ? m.shortName.trim() : m.subject;
                return `<span class="summary-pill ${cls}">${name} ${done}/${req}</span>`;
            });
            classSummaryEl.innerHTML = pills.join('') +
                `<span class="summary-total">รวม ${totalSched}/${totalReq} คาบ</span>`;
        }
    }

    // --- ตารางครู ---
    if (teacherSummaryEl) {
        teacherSummaryEl.innerHTML = '';
        if (teacherId) {
            const teacherMappings = subjectMapping.filter(m => m.teacherId === teacherId);
            const scheduled = new Map();
            schedules.forEach(s => {
                if (s.teacherId === teacherId && s.day >= 0) {
                    const key = s.mappingId + '|' + s.classId;
                    scheduled.set(key, (scheduled.get(key) || 0) + s.duration);
                }
            });
            let totalSched = 0, totalReq = 0;
            const pills = teacherMappings.map(m => {
                const key  = m.id + '|' + m.classId;
                const done = scheduled.get(key) || 0;
                const req  = m.hours || 0;
                totalSched += done; totalReq += req;
                const cls  = done >= req && req > 0 ? 'complete' : done > 0 ? 'partial' : '';
                const name = (m.shortName && m.shortName.trim()) ? m.shortName.trim() : m.subject;
                return `<span class="summary-pill ${cls}">${name} · ${shortenClassId(m.classId)} : ${done}/${req}</span>`;
            });
            teacherSummaryEl.innerHTML = pills.join('') +
                `<span class="summary-total">รวม ${totalSched}/${totalReq} คาบ</span>`;
        }
    }
}

function getFirstName(fullName) {
    if (!fullName) return '';
    return fullName.split(' ')[0];
}

function renderBlock(schedule, containerEl, viewType, conflictInfo, isInPool) {
    let targetZone = containerEl;
    if (!isInPool) {
        targetZone = containerEl.querySelector(`.drop-zone[data-day="${schedule.day}"][data-period="${schedule.startPeriod}"]`);
        if (!targetZone) return;
    }

    const isConflict = conflictInfo != null;
    const isMerged = schedule.duration > 1;
    const block = document.createElement('div');
    block.className = `schedule-block ${isConflict ? 'conflict' : ''} ${isMerged ? 'is-merged' : ''} ${isInPool ? 'in-pool' : ''}`.trim();
    block.draggable = true;
    block.dataset.id = schedule.id;

    if (isInPool) {
        const displayName = getSubjectDisplayName(schedule.mappingId) || schedule.subject;
        block.innerHTML = `
            <div class="block-title">${displayName}</div>
            ${schedule.subjectCode ? `<div class="block-code">${schedule.subjectCode}</div>` : ''}
            <div class="block-detail">${schedule.teacherId}</div>
        `;
    } else {
        block.style.width = `calc(${schedule.duration * 100}% + ${schedule.duration - 1}px)`;
        const isTeacherView = viewType !== 'student';
        const subtitle = isTeacherView
            ? getShortName(schedule.classId)
            : (schedule.duration === 1 ? getFirstName(schedule.teacherId) : schedule.teacherId);
        const roomLine = isTeacherView ? getRoomName(schedule.classId) : '';

        let conflictLines = '';
        if (isConflict) {
            if (conflictInfo.classes.length > 0) {
                conflictLines += `
                    <span class="conflict-text">⚠ ซ้ำห้องเรียน</span>
                    <span class="conflict-detail">${conflictInfo.classes.slice(0, 2).map(getShortName).join(', ')}</span>`;
            }
            if (conflictInfo.teachers.length > 0) {
                conflictLines += `
                    <span class="conflict-text">⚠ ซ้ำครูสอน</span>
                    <span class="conflict-detail">${conflictInfo.teachers.slice(0, 2).join(', ')}</span>`;
            }
        }

        if (isMerged) {
            block.title = `ดับเบิลคลิกเพื่อแยกเป็น ${schedule.duration} คาบ`;
        }

        const displayName = getSubjectDisplayName(schedule.mappingId) || schedule.subject;
        block.innerHTML = `
            <div class="block-title">${displayName}</div>
            ${isConflict ? conflictLines : `
                ${schedule.subjectCode ? `<div class="block-code">${schedule.subjectCode}</div>` : ''}
                <div class="block-detail">${subtitle}</div>
                ${roomLine ? `<div class="block-room">${roomLine}</div>` : ''}
            `}
            ${isMerged ? `<span class="merge-badge">${schedule.duration}คาบ</span>` : ''}
            <button class="btn-return-pool" title="ดึงกลับไปที่รอจัด">✕</button>
        `;

        block.querySelector('.btn-return-pool').addEventListener('click', (e) => {
            e.stopPropagation();
            returnToPool(schedule.id);
        });

        // ดับเบิลคลิกเพื่อแยกกล่อง
        if (isMerged) {
            block.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                block.classList.add('splitting');
                block.style.pointerEvents = 'none';
                setTimeout(() => splitBlock(schedule.id), 280);
            });
        }
    }

    block.addEventListener('mouseenter', () => highlightRelated(schedule.id, true));
    block.addEventListener('mouseleave', () => highlightRelated(schedule.id, false));
    targetZone.appendChild(block);
}

function returnToPool(id) {
    const sch = schedules.find(s => s.id === id);
    if (!sch) return;
    pushUndoState();

    if (sch.duration > 1) {
        // แยกกล่องที่ merge ออกเป็นกล่อง 1 คาบ แล้วส่งทุกกล่องกลับ pool
        const dur = sch.duration;
        sch.duration = 1; sch.day = -1; sch.startPeriod = -1;
        for (let i = 1; i < dur; i++) {
            schedules.push(makePoolCard(sch.mappingId, sch.classId, sch.teacherId, sch.subject, sch.subjectCode));
        }
    } else {
        sch.day = -1; sch.startPeriod = -1;
    }
    renderAll(); saveDataToServer();
}

function renderCombinedBlock(schedList, gridEl) {
    const first = schedList[0];
    const targetZone = gridEl.querySelector(`.drop-zone[data-day="${first.day}"][data-period="${first.startPeriod}"]`);
    if (!targetZone) return;
    const maxDuration = Math.max(...schedList.map(s => s.duration));
    const classNames = schedList.map(s => shortenClassId(s.classId)).sort().join('-');
    const block = document.createElement('div');
    block.className = 'schedule-block is-grouped';
    block.style.width = `calc(${maxDuration * 100}% + ${maxDuration - 1}px)`;
    block.title = `สอนรวมห้อง: ${classNames}`;
    const combinedDisplayName = getSubjectDisplayName(first.mappingId) || first.subject;
    block.innerHTML = `
        <div class="block-title">${combinedDisplayName}</div>
        ${first.subjectCode ? `<div class="block-code">${first.subjectCode}</div>` : ''}
        <div class="block-detail">รวมห้อง: ${classNames}</div>
    `;
    targetZone.appendChild(block);
}

function renderActivityBlock(activity, gridEl) {
    const zone = gridEl.querySelector(`.drop-zone[data-day="${activity.day}"][data-period="${activity.startPeriod}"]`);
    if (!zone) return;
    const block = document.createElement('div');
    block.className = 'schedule-block is-activity';
    block.draggable = false;
    block.style.width = `calc(${activity.duration * 100}% + ${activity.duration - 1}px)`;
    block.title = `กิจกรรม: ${activity.name}`;
    block.innerHTML = `
        <div class="block-title">${activity.name}</div>
        <div class="block-detail">กิจกรรมทุกห้อง | ${activity.duration} คาบ</div>
    `;
    zone.appendChild(block);
}

// ==========================================
// จัดการกิจกรรม
// ==========================================
function renderActivities() {
    const container = document.getElementById('activityListContainer');
    if (!container) return;
    container.innerHTML = '';
    if (activities.length === 0) {
        container.innerHTML = `<div style="color:#94a3b8; font-size:13px; padding: 8px;">ยังไม่มีกิจกรรม</div>`;
        return;
    }
    activities.forEach((act, idx) => {
        container.innerHTML += `<div class="list-item">
            <div class="list-item-info">
                <div class="list-item-title">🎯 ${act.name}</div>
                <div class="list-item-sub">${days[act.day]} | คาบ ${act.startPeriod} | ${act.duration} คาบ</div>
            </div>
            <div class="list-actions">
                <button class="btn-primary btn-danger" onclick="deleteActivity(${idx})">ลบ</button>
            </div></div>`;
    });
}

function addActivity() {
    const name = document.getElementById('newActName').value.trim();
    const duration = parseInt(document.getElementById('newActDuration').value);
    const day = parseInt(document.getElementById('newActDay').value);
    const startPeriod = parseInt(document.getElementById('newActPeriod').value);
    if (!name) return showAlert('กรุณาระบุชื่อกิจกรรม');
    if (startPeriod + duration - 1 > 8) return showAlert('กิจกรรมเกินคาบสุดท้าย (คาบ 8)');
    pushUndoState();
    activities.push({ id: 'act_' + Date.now(), name, duration, day, startPeriod });
    document.getElementById('newActName').value = '';
    renderActivities(); renderAll(); saveDataToServer();
}

function deleteActivity(idx) {
    pushUndoState();
    activities.splice(idx, 1);
    renderActivities(); renderAll(); saveDataToServer();
}

// ==========================================
// Conflict prediction for drag-over warning
// ==========================================
function wouldCauseConflict(draggedSch, targetDay, targetPeriod) {
    const dragEnd = targetPeriod + draggedSch.duration - 1;
    for (const s of schedules) {
        if (s.id === draggedSch.id || s.day !== targetDay || s.day < 0) continue;
        const sEnd = s.startPeriod + s.duration - 1;
        const overlap = targetPeriod <= sEnd && s.startPeriod <= dragEnd;
        if (!overlap) continue;
        if (s.classId === draggedSch.classId) return true;
        if (s.teacherId === draggedSch.teacherId && !areGrouped(s, draggedSch)) return true;
    }
    return false;
}

function highlightRelated(id, isHighlight) {
    document.querySelectorAll(`.schedule-block[data-id="${id}"]`).forEach(el => {
        el.classList.toggle('highlight-related', isHighlight);
    });
}

// ==========================================
// Auto-Schedule
// ==========================================
function openAutoScheduleModal() {
    const poolCards = schedules.filter(s => s.day < 0);
    if (poolCards.length === 0) {
        return showAlert('ไม่มีวิชาในช่อง "รอจัด"\nกรุณาย้ายวิชาออกจากตารางก่อน หรือเพิ่มวิชาใหม่');
    }
    const unassigned = poolCards.filter(s => !s.teacherId);
    const warningEl = document.getElementById('autoSchedWarning');
    if (unassigned.length > 0) {
        warningEl.textContent = `⚠ มี ${unassigned.length} วิชาที่ยังไม่ระบุครู — วิชาเหล่านี้จะถูกข้ามไป`;
        warningEl.style.display = 'block';
    } else {
        warningEl.style.display = 'none';
    }
    // Populate subject checkboxes — only subjects with ≥2 pool cards (can be paired)
    const assignedPool = poolCards.filter(c => c.teacherId);
    const countByKey = {};
    assignedPool.forEach(c => {
        const key = `${c.subject}|||${c.classId}`;
        countByKey[key] = (countByKey[key] || 0) + 1;
    });
    const uniqueKeys = Object.keys(countByKey).filter(k => countByKey[k] >= 2);
    const listEl = document.getElementById('consecSubjectList');
    listEl.innerHTML = uniqueKeys.length > 0
        ? uniqueKeys.map(key => {
            const [subj, cls] = key.split('|||');
            return `<label style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:3px 0;font-size:13px;">
                <input type="checkbox" class="consec-subject-check" value="${key}" style="accent-color:var(--primary);">
                <span>${subj} <span style="color:#94a3b8;">(${cls})</span></span>
            </label>`;
          }).join('')
        : `<span style="color:#94a3b8;font-size:12px;">ไม่มีวิชาที่มี 2 คาบขึ้นไปในช่อง "รอจัด"</span>`;
    document.getElementById('autoSchedUseConsecSubject').checked = false;
    toggleConsecSubjectList();
    document.getElementById('autoSchedModal').classList.add('active');
}

function closeAutoScheduleModal() {
    document.getElementById('autoSchedModal').classList.remove('active');
}

function clearClassSchedule() {
    const classId = document.getElementById('classSelector').value;
    if (!classId) return;
    const count = schedules.filter(s => s.classId === classId && s.day >= 0).length;
    if (count === 0) return showAlert(`ห้อง ${classId} ยังไม่มีวิชาในตาราง`);
    showConfirm(`ยืนยันการยกเลิกการจัดตารางทั้งหมดของ ${classId}?\n(${count} วิชาจะกลับไปอยู่ในช่อง "รอจัด")`, () => {
        pushUndoState();
        schedules.forEach(s => {
            if (s.classId === classId && s.day >= 0) {
                s.day = -1;
                s.startPeriod = -1;
            }
        });
        renderAll();
        saveDataToServer();
    });
}

function clearTeacherAssignments() {
    const classId = document.getElementById('classSelector').value;
    if (!classId) return;
    const subs = subjectMapping.filter(s => s.classId === classId && s.teacherId);
    if (subs.length === 0) return showAlert(`ห้อง ${classId} ยังไม่มีการกำหนดครูสอน`);
    showConfirm(`ยืนยันการยกเลิกกำหนดครูสอนทั้งหมดของ ${classId}?\n(${subs.length} วิชาจะถูกล้างข้อมูลครู และตารางที่จัดไว้จะถูกลบ)`, () => {
        pushUndoState();
        subs.forEach(s => {
            if (s.groupedWithClassId) {
                const partner = subjectMapping.find(m =>
                    m.classId === s.groupedWithClassId && m.subject === s.subject && m.teacherId === s.teacherId
                );
                if (partner) partner.groupedWithClassId = '';
            }
            schedules = schedules.filter(sc => sc.mappingId !== s.id);
            s.teacherId = '';
            s.groupedWithClassId = '';
        });
        syncAllDropdowns(); renderManageView(); renderAll(); saveDataToServer();
    });
}

function toggleConsecInput() {
    const enabled = document.getElementById('autoSchedUseConsec').checked;
    const row = document.getElementById('consecInputRow');
    row.style.opacity = enabled ? '1' : '0.4';
    row.style.pointerEvents = enabled ? 'auto' : 'none';
}

function toggleConsecSubjectList() {
    const enabled = document.getElementById('autoSchedUseConsecSubject').checked;
    document.getElementById('consecSubjectList').style.display = enabled ? 'block' : 'none';
}

function buildAutoOccMap() {
    const occ = {};
    for (let d = 0; d < 5; d++) {
        occ[d] = {};
        for (let p = 1; p <= 8; p++) {
            occ[d][p] = { classes: new Set(), teachers: new Set() };
        }
    }
    schedules.forEach(s => {
        if (s.day < 0) return;
        for (let p = s.startPeriod; p < s.startPeriod + s.duration; p++) {
            if (occ[s.day] && occ[s.day][p]) {
                if (s.classId) occ[s.day][p].classes.add(s.classId);
                if (s.teacherId) occ[s.day][p].teachers.add(s.teacherId);
            }
        }
    });
    activities.forEach(act => {
        if (act.day < 0) return;
        for (let p = act.startPeriod; p < act.startPeriod + act.duration; p++) {
            if (occ[act.day] && occ[act.day][p]) {
                occ[act.day][p].isActivity = true;
            }
        }
    });
    return occ;
}

function markAutoOccMap(occ, sch) {
    for (let p = sch.startPeriod; p < sch.startPeriod + sch.duration; p++) {
        if (occ[sch.day] && occ[sch.day][p]) {
            if (sch.classId) occ[sch.day][p].classes.add(sch.classId);
            if (sch.teacherId) occ[sch.day][p].teachers.add(sch.teacherId);
        }
    }
}

function canAutoPlace(sch, day, period, occ, maxConsec) {
    const duration = sch.duration;
    if (period + duration - 1 > 8) return false;
    if (hasBreakInRange(period, duration)) return false;
    for (let p = period; p < period + duration; p++) {
        const slot = occ[day] && occ[day][p];
        if (!slot) return false;
        if (slot.isActivity) return false;
        if (sch.classId && slot.classes.has(sch.classId)) return false;
        if (sch.teacherId && slot.teachers.has(sch.teacherId)) return false;
    }
    if (sch.teacherId && maxConsec > 0) {
        let before = 0;
        for (let p = period - 1; p >= 1; p--) {
            if (occ[day][p] && occ[day][p].teachers.has(sch.teacherId)) before++;
            else break;
        }
        let after = 0;
        for (let p = period + duration; p <= 8; p++) {
            if (occ[day][p] && occ[day][p].teachers.has(sch.teacherId)) after++;
            else break;
        }
        if (before + duration + after > maxConsec) return false;
    }
    return true;
}

function canPlacePair(teacherId, classId, day, period, occ, maxConsec) {
    if (period + 1 > 8 || BREAK_IDS.has(period) || BREAK_IDS.has(period + 1)) return false;
    const s1 = occ[day][period], s2 = occ[day][period + 1];
    if (!s1 || !s2) return false;
    if (s1.isActivity || s2.isActivity) return false;
    if (classId && (s1.classes.has(classId) || s2.classes.has(classId))) return false;
    if (teacherId && (s1.teachers.has(teacherId) || s2.teachers.has(teacherId))) return false;
    if (teacherId && maxConsec > 0) {
        let before = 0;
        for (let p = period - 1; p >= 1; p--) {
            if (occ[day][p] && occ[day][p].teachers.has(teacherId)) before++;
            else break;
        }
        let after = 0;
        for (let p = period + 2; p <= 8; p++) {
            if (occ[day][p] && occ[day][p].teachers.has(teacherId)) after++;
            else break;
        }
        if (before + 2 + after > maxConsec) return false;
    }
    return true;
}

function getAutoSortedDays(occ, spreadDays) {
    const dayOrder = [0, 1, 2, 3, 4];
    if (!spreadDays) return dayOrder;
    return [...dayOrder].sort((da, db) => {
        let cntA = 0, cntB = 0;
        for (let p = 1; p <= 8; p++) {
            cntA += occ[da][p].classes.size;
            cntB += occ[db][p].classes.size;
        }
        return cntA - cntB;
    });
}

function runAutoSchedule() {
    const useConsec = document.getElementById('autoSchedUseConsec').checked;
    const maxConsec = useConsec ? (parseInt(document.getElementById('autoSchedMaxConsec').value) || 2) : 0;
    const spreadDays = document.getElementById('autoSchedSpread').checked;
    const useConsecSubject = document.getElementById('autoSchedUseConsecSubject').checked;
    pushUndoState();

    const poolCards = schedules.filter(s => s.day < 0 && s.teacherId);
    if (poolCards.length === 0) {
        closeAutoScheduleModal();
        return showAlert('ไม่มีวิชาในช่อง "รอจัด" ที่มีครูกำกับอยู่');
    }

    poolCards.sort((a, b) => b.duration - a.duration);

    // คาบ 1-7 (ไม่รวมพัก) ก่อน แล้วค่อยคาบ 8
    const periodOrder = [...periods.filter(p => !p.isBreak && p.id !== 8).map(p => p.id), 8];

    const occ = buildAutoOccMap();
    let placed = 0;
    const failed = [];
    const alreadyPlaced = new Set();

    // รวบรวม subject keys ที่อนุญาตสอนติดกัน และ grouping สำหรับหาคู่
    const consecKeys = new Set();
    const pairGroups = {};
    if (useConsecSubject) {
        document.querySelectorAll('.consec-subject-check:checked').forEach(cb => consecKeys.add(cb.value));
        if (consecKeys.size > 0) {
            poolCards.forEach(card => {
                const sk = `${card.subject}|||${card.classId}`;
                if (!consecKeys.has(sk)) return;
                const gk = `${card.subject}|||${card.classId}|||${card.teacherId}`;
                if (!pairGroups[gk]) pairGroups[gk] = [];
                pairGroups[gk].push(card);
            });
        }
    }

    // Single pass: ทุกวิชาเรียงตามลำดับ ถ้าอยู่ในกลุ่ม "ติดกัน" จะพยายามหาคู่ก่อน
    poolCards.forEach(sch => {
        if (alreadyPlaced.has(sch.id)) return;

        const subjectKey = `${sch.subject}|||${sch.classId}`;
        const groupKey = `${sch.subject}|||${sch.classId}|||${sch.teacherId}`;
        const dayOrder = getAutoSortedDays(occ, spreadDays);

        // ลองจัดเป็นคู่ถ้าวิชานี้อยู่ในกลุ่ม "ติดกัน" และยังมีคู่ที่รอจัดอยู่
        if (consecKeys.has(subjectKey) && pairGroups[groupKey]) {
            const partner = pairGroups[groupKey].find(c => !alreadyPlaced.has(c.id) && c.id !== sch.id);
            if (partner) {
                let pairSlot = null;
                outerPair:
                for (const day of dayOrder) {
                    for (const period of periodOrder) {
                        if (canPlacePair(sch.teacherId, sch.classId, day, period, occ, maxConsec)) {
                            pairSlot = { day, period };
                            break outerPair;
                        }
                    }
                }
                if (pairSlot) {
                    sch.day = pairSlot.day; sch.startPeriod = pairSlot.period;
                    partner.day = pairSlot.day; partner.startPeriod = pairSlot.period + 1;
                    markAutoOccMap(occ, sch);
                    markAutoOccMap(occ, partner);
                    alreadyPlaced.add(sch.id);
                    alreadyPlaced.add(partner.id);
                    placed += 2;
                    return;
                }
                // ถ้าหาคู่ไม่ได้ ตกลงมาจัดแบบเดี่ยว
            }
        }

        // จัดแบบเดี่ยว
        let foundSlot = null;
        outer:
        for (const day of dayOrder) {
            for (const period of periodOrder) {
                if (canAutoPlace(sch, day, period, occ, maxConsec)) {
                    foundSlot = { day, period };
                    break outer;
                }
            }
        }
        if (foundSlot) {
            sch.day = foundSlot.day;
            sch.startPeriod = foundSlot.period;
            markAutoOccMap(occ, sch);
            placed++;
        } else {
            failed.push(`${sch.subject} (${sch.classId})`);
        }
    });

    closeAutoScheduleModal();
    renderAll();
    saveDataToServer();

    let msg = `จัดตารางอัตโนมัติเสร็จสิ้น!\n✅ จัดได้ ${placed} วิชา`;
    if (failed.length > 0) {
        msg += `\n❌ จัดไม่ได้ ${failed.length} วิชา:\n${failed.join('\n')}`;
    }
    showAlert(msg);
}

// ==========================================
// Smart Merge Helpers
// ==========================================
function hasBreakInRange(start, duration) {
    for (let i = start; i < start + duration; i++) {
        if (BREAK_IDS.has(i)) return true;
    }
    return false;
}

function findMergeTarget(draggedSch, targetDay, targetPeriod) {
    const candidates = schedules.filter(s =>
        s.id !== draggedSch.id &&
        s.mappingId === draggedSch.mappingId &&
        s.day === targetDay && s.day >= 0
    );
    // กล่องที่สิ้นสุดก่อนคาบที่วาง (วางต่อท้าย)
    const before = candidates.find(s => s.startPeriod + s.duration === targetPeriod);
    if (before) {
        const mergedDur = before.duration + draggedSch.duration;
        if (!hasBreakInRange(before.startPeriod, mergedDur)) return { target: before, type: 'before' };
    }
    // กล่องที่เริ่มต่อจากคาบที่วาง (วางต่อหน้า)
    const after = candidates.find(s => s.startPeriod === targetPeriod + draggedSch.duration);
    if (after) {
        const mergedDur = draggedSch.duration + after.duration;
        if (!hasBreakInRange(targetPeriod, mergedDur)) return { target: after, type: 'after' };
    }
    return { target: null, type: null };
}

function tryMerge(droppedId, targetDay, targetPeriod) {
    if (targetDay < 0) return;
    const dropped = schedules.find(s => s.id === droppedId);
    if (!dropped) return;

    const { target, type } = findMergeTarget(dropped, targetDay, targetPeriod);
    if (!target) return;

    if (type === 'before') {
        // ขยาย target ให้ครอบ dropped แล้วลบ dropped
        target.duration += dropped.duration;
        schedules = schedules.filter(s => s.id !== droppedId);
    } else {
        // ขยาย dropped ให้ครอบ target แล้วลบ target
        dropped.duration += target.duration;
        schedules = schedules.filter(s => s.id !== target.id);
    }
}

function splitBlock(scheduleId) {
    const sch = schedules.find(s => s.id === scheduleId);
    if (!sch || sch.duration <= 1) return;
    pushUndoState();

    const { day, startPeriod, duration, mappingId, classId, teacherId, subject, subjectCode } = sch;
    sch.duration = 1; // กล่องแรกคงไว้ที่คาบเดิม

    for (let i = 1; i < duration; i++) {
        schedules.push({
            id: 's_sp_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 10000),
            mappingId, classId, teacherId, subject, subjectCode,
            day, startPeriod: startPeriod + i, duration: 1
        });
    }
    renderAll(); saveDataToServer();
}

// ==========================================
// Ghost Preview
// ==========================================
function showMergeGhost(zone, draggedSch) {
    clearMergeGhost();
    const targetDay = parseInt(zone.dataset.day);
    const targetPeriod = parseInt(zone.dataset.period);
    if (isNaN(targetDay) || targetDay < 0) return false;

    const { target, type } = findMergeTarget(draggedSch, targetDay, targetPeriod);
    if (!target) return false;

    const ghostStart = type === 'before' ? target.startPeriod : targetPeriod;
    const ghostDuration = target.duration + draggedSch.duration;

    const timetable = zone.closest('.timetable');
    if (!timetable) return false;
    const startZone = timetable.querySelector(`.drop-zone[data-day="${targetDay}"][data-period="${ghostStart}"]`);
    if (!startZone) return false;

    const ghost = document.createElement('div');
    ghost.className = 'merge-ghost';
    ghost.style.width = `calc(${ghostDuration * 100}% + ${ghostDuration - 1}px)`;
    ghost.innerHTML = `<span>🔗 รวม ${ghostDuration} คาบ</span>`;
    startZone.appendChild(ghost);
    return true;
}

function clearMergeGhost() {
    document.querySelectorAll('.merge-ghost').forEach(g => g.remove());
}

// ==========================================
// Drag & Drop
// ==========================================
let draggedId = null;
let draggedFromPool = false;
let lastDragoverZone = null;
let swapTimer = null;
let swapTargetId = null;
let swapMode = false;

function clearSwapTimer() {
    if (swapTimer) { clearTimeout(swapTimer); swapTimer = null; }
    if (swapTargetId) {
        document.querySelectorAll(`.schedule-block[data-id="${swapTargetId}"]`).forEach(el => el.classList.remove('swap-candidate'));
        swapTargetId = null;
    }
    swapMode = false;
}

function isInvalidPlacement(period, duration) {
    return period + duration - 1 > 8;
}

function setupDragAndDrop() {
    document.querySelectorAll('.schedule-block').forEach(block => {
        block.addEventListener('dragstart', (e) => {
            if (e.target.closest('.btn-return-pool')) { e.preventDefault(); return; }
            draggedId = e.currentTarget.dataset.id;
            draggedFromPool = e.currentTarget.classList.contains('in-pool');
            e.dataTransfer.effectAllowed = 'move';
            setTimeout(() => {
                document.body.classList.add('dragging-active');
                document.querySelectorAll(`.schedule-block[data-id="${draggedId}"]`).forEach(el => el.style.opacity = '0.4');
            }, 0);
        });
        block.addEventListener('dragend', () => {
            document.body.classList.remove('dragging-active');
            document.querySelectorAll(`.schedule-block[data-id="${draggedId}"]`).forEach(el => el.style.opacity = '1');
            clearMergeGhost();
            clearSwapTimer();
            document.querySelectorAll('.no-drop').forEach(el => el.classList.remove('no-drop'));
            document.querySelectorAll('.drag-warning').forEach(el => el.classList.remove('drag-warning'));
            if (lastDragoverZone) { lastDragoverZone.classList.remove('drag-over'); lastDragoverZone = null; }
            draggedId = null;
            draggedFromPool = false;
            saveDataToServer();
        });
    });

    document.querySelectorAll('.drop-zone').forEach(zone => {
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
            if (lastDragoverZone === zone) return;

            clearSwapTimer();

            if (lastDragoverZone) {
                lastDragoverZone.classList.remove('drag-over');
                lastDragoverZone.classList.remove('no-drop');
                lastDragoverZone.classList.remove('drag-warning');
            }
            clearMergeGhost();
            lastDragoverZone = zone;

            if (draggedId) {
                const draggedSch = schedules.find(s => s.id === draggedId);
                const targetDay = parseInt(zone.dataset.day);

                if (targetDay === -1) {
                    if (!draggedFromPool) zone.classList.add('no-drop');
                    else zone.classList.add('drag-over');
                    return;
                }

                if (draggedSch && targetDay >= 0) {
                    const targetPeriod = parseInt(zone.dataset.period);
                    if (draggedSch.duration > 1 && isInvalidPlacement(targetPeriod, draggedSch.duration)) {
                        zone.classList.add('no-drop');
                        return;
                    }
                    const ghostShown = showMergeGhost(zone, draggedSch);
                    if (ghostShown) return;

                    // Swap on hover: if zone has an existing placed block, start 0.8s swap timer
                    if (!draggedFromPool) {
                        const occupant = zone.querySelector('.schedule-block:not(.is-activity)');
                        if (occupant && occupant.dataset.id !== draggedId) {
                            swapTargetId = occupant.dataset.id;
                            swapTimer = setTimeout(() => {
                                swapMode = true;
                                document.querySelectorAll(`.schedule-block[data-id="${swapTargetId}"]`).forEach(el => el.classList.add('swap-candidate'));
                            }, 800);
                            return;
                        }
                    }

                    if (wouldCauseConflict(draggedSch, targetDay, targetPeriod)) {
                        zone.classList.add('drag-warning');
                    } else {
                        zone.classList.add('drag-over');
                    }
                    return;
                }
            }
            zone.classList.add('drag-over');
        });

        zone.addEventListener('dragleave', (e) => {
            if (zone.contains(e.relatedTarget)) return;
            zone.classList.remove('drag-over');
            zone.classList.remove('no-drop');
            zone.classList.remove('drag-warning');
            if (lastDragoverZone === zone) { clearMergeGhost(); clearSwapTimer(); lastDragoverZone = null; }
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            document.body.classList.remove('dragging-active');
            zone.classList.remove('drag-over');
            zone.classList.remove('no-drop');
            zone.classList.remove('drag-warning');
            clearMergeGhost();
            lastDragoverZone = null;
            if (!draggedId) return;

            const targetZone = e.target.closest('.drop-zone');
            if (!targetZone) return;

            // Swap mode: exchange positions of dragged and target blocks
            if (swapMode && swapTargetId) {
                const draggedSch = schedules.find(s => s.id === draggedId);
                const targetSch = schedules.find(s => s.id === swapTargetId);
                if (draggedSch && targetSch) {
                    pushUndoState();
                    const tmpDay = draggedSch.day, tmpPeriod = draggedSch.startPeriod;
                    draggedSch.day = targetSch.day; draggedSch.startPeriod = targetSch.startPeriod;
                    targetSch.day = tmpDay; targetSch.startPeriod = tmpPeriod;
                }
                clearSwapTimer();
                renderAll(); saveDataToServer();
                return;
            }
            clearSwapTimer();

            const idx = schedules.findIndex(s => s.id === draggedId);
            if (idx > -1) {
                const newDay = parseInt(targetZone.dataset.day);
                const newPeriod = parseInt(targetZone.dataset.period);

                if (newDay === -1 && !draggedFromPool) return;
                if (newDay >= 0 && schedules[idx].duration > 1 && isInvalidPlacement(newPeriod, schedules[idx].duration)) return;

                pushUndoState();
                schedules[idx].day = newDay;
                schedules[idx].startPeriod = newPeriod;

                if (newDay >= 0) {
                    tryMerge(draggedId, newDay, newPeriod);
                }

                renderAll(); saveDataToServer();
            }
        });
    });
}

// ==========================================
// 7. Excel (SheetJS)
// ==========================================
async function exportTemplate() {
    await lib('../xlsx.full.min.js', 'XLSX');
    const wb = XLSX.utils.book_new();
    const wsTeachers = XLSX.utils.aoa_to_sheet([["ชื่อครูผู้สอน (คอลัมน์นี้เท่านั้น)"], ...teacherList.map(t => [t])]);
    XLSX.utils.book_append_sheet(wb, wsTeachers, "รายชื่อครู");
    const wsClasses = XLSX.utils.aoa_to_sheet([["ชื่อเต็ม", "ชื่อย่อ", "ชื่อห้อง/สถานที่"], ...classList.map(c => [c.fullName, c.shortName, c.roomName])]);
    XLSX.utils.book_append_sheet(wb, wsClasses, "ชั้นเรียน");
    let subData = [["ชั้นเรียน", "ชื่อวิชา", "รหัสวิชา", "จำนวนชั่วโมง/สัปดาห์"]];
    subjectMapping.forEach(s => subData.push([s.classId, s.subject, s.code, s.hours]));
    if (subData.length === 1) subData.push(["ม.1/1", "คณิตศาสตร์พื้นฐาน", "ค21101", 3]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(subData), "รายวิชา");
    XLSX.writeFile(wb, "Template_Timetable.xlsx");
}

async function importExcel() {
    const fileInput = document.getElementById('excelUpload');
    if (!fileInput.files.length) return showAlert('กรุณาเลือกไฟล์ Excel ก่อนทำการอัปโหลด');
    await lib('../xlsx.full.min.js', 'XLSX');
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            pushUndoState();
            const workbook = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
            if (workbook.Sheets["รายชื่อครู"]) {
                XLSX.utils.sheet_to_json(workbook.Sheets["รายชื่อครู"], { header: 1 })
                    .slice(1).forEach(r => { if (r[0] && !teacherList.includes(r[0])) teacherList.push(r[0]); });
            }
            if (workbook.Sheets["ชั้นเรียน"]) {
                XLSX.utils.sheet_to_json(workbook.Sheets["ชั้นเรียน"], { header: 1 })
                    .slice(1).forEach(r => {
                        if (r[0] && !classList.some(c => c.fullName === String(r[0]).trim())) {
                            classList.push(migrateClassItem({ fullName: String(r[0]).trim(), shortName: String(r[1] || r[0]).trim(), roomName: String(r[2] || '').trim() }));
                        }
                    });
            }
            if (workbook.Sheets["รายวิชา"]) {
                XLSX.utils.sheet_to_json(workbook.Sheets["รายวิชา"], { header: 1 })
                    .slice(1).forEach((r, idx) => {
                        if (r[0] && r[1]) {
                            const inClassId = String(r[0]).trim(), inSubject = String(r[1]).trim();
                            const inCode = r[2] ? String(r[2]).trim() : '', inHours = parseInt(r[3]) || 1;
                            if (!subjectMapping.some(s => s.classId === inClassId && s.subject === inSubject && (s.code||'') === inCode)) {
                                subjectMapping.push({ id: 'm_ex_' + Date.now() + idx, classId: inClassId, subject: inSubject, code: inCode, hours: inHours, teacherId: "", groupedWithClassId: "" });
                            }
                        }
                    });
            }
            fileInput.value = '';
            syncAllDropdowns(); renderManageView(); renderAll(); saveDataToServer();
            showAlert('อัปโหลดและนำเข้าข้อมูลสำเร็จ!');
        } catch (err) { showAlert('เกิดข้อผิดพลาดในการอ่านไฟล์ Excel'); console.error(err); }
    };
    reader.readAsArrayBuffer(fileInput.files[0]);
}
