// ตัวจัดตารางอัตโนมัติ: คำนวณในเครื่อง ไม่ส่งข้อมูลออกไปไหน · ฟังก์ชันล้วน ไม่แตะหน้าจอและไม่แก้ข้อมูลเดิม ใช้ได้ทั้งในเว็บและในข้อทดสอบ
// วิธี: วางทุกคาบลงก่อน แล้วลองสลับ/ย้ายทีละเล็กน้อยหลายแสนครั้ง เก็บแบบที่คะแนนเสียน้อยกว่า (simulated annealing)
(function (G) {
    const P = [1, 2, 3, 5, 6, 7, 8], HALF = [[1, 2, 3], [5, 6, 7, 8]];
    /* น้ำหนัก: ชน/ไม่ว่าง ห้ามเด็ดขาด ที่เหลือเรียงตามแบบแผนตารางที่โรงเรียนจัดเอง 2 เทอม และที่ผู้ใช้สั่ง (เกลี่ยทุกวัน เช้า-บ่าย มีพัก) */
    const W = { clash: 400, rep: 20, gap: 18, p8: 24, run4: 14, run3: 1.5, site: 5, off: 7, spread: 1.6, half: 1.2, heavy: 5, move: 9 };
    const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x1000193); return h >>> 0; };
    const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const farOf = c => /ดอนจั่น|แม่อีด/.exec((c.fullName || '') + (c.roomName || '')) ? (/ดอนจั่น|แม่อีด/.exec(c.fullName + c.roomName))[0] : '';

    /* เรียนจากตารางที่จัดไว้แล้ว: วิชากี่ชั่วโมงแบ่งคาบอย่างไร · ครูท่านไหนสอนเฉพาะบางวัน */
    G.autoLearn = function (terms) {
        const pat = {}, day = {}, br = {}; terms.forEach((d, i) => { const by = {}; d.schedules.forEach(s => { if (s.day < 0) return; (by[s.mappingId] = by[s.mappingId] || []).push(s.duration); const t = day[s.teacherId] = day[s.teacherId] || {}; (t[i] = t[i] || new Set()).add(s.day); }); d.subjectMapping.forEach(m => { const a = by[m.id]; if (a && a.reduce((x, y) => x + y, 0) === 2) { const b = br[m.subject] = br[m.subject] || [0, 0]; b[1]++; if (a.length > 1) b[0]++; } }); Object.values(by).forEach(a => { const h = a.reduce((x, y) => x + y, 0), k = a.sort((x, y) => y - x).join('+'); pat[h] = pat[h] || {}; pat[h][k] = (pat[h][k] || 0) + 1; }); });
        const split = {}; Object.keys(pat).forEach(h => { split[h] = Object.entries(pat[h]).sort((a, b) => b[1] - a[1])[0][0].split('+').map(Number); });
        const off = {}; Object.entries(day).forEach(([t, o]) => { const a = Object.values(o), u = new Set(a.flatMap(s => [...s])); if (a.length > 1 && u.size <= 3) off[t] = [0, 1, 2, 3, 4].filter(x => !u.has(x)); }); const apart = {}; Object.keys(br).forEach(k => { apart[k] = br[k][0] / br[k][1]; }); return { split, off, pat, apart };
    };
    const cut = (h, sp) => { if (sp && sp[h]) return sp[h].slice(); const a = []; while (h >= 2) { a.push(2); h -= 2; } if (h) a.push(1); return a; };

    /* d = ข้อมูลโปรเจกต์ · o = { keep:'pool' จัดเฉพาะที่รอ | 'min' ขยับของเดิมให้น้อยที่สุด | 'all' จัดใหม่หมด, off:{ครู:[วัน]}, lock:Set(id), split, seed, ms, iters } */
    G.autoPlan = function (d, o) {
        const R = rng(hash(String(o.seed || 1))), cls = d.classList.map(c => c.fullName), cI = new Map(cls.map((c, i) => [c, i])), site = d.classList.map(farOf), tch = [...new Set(d.subjectMapping.map(m => m.teacherId).filter(Boolean))], tI = new Map(tch.map((t, i) => [t, i])), nC = cls.length, nT = tch.length;
        const act = new Set(); d.activities.forEach(a => { for (let i = 0; i < a.duration; i++) act.add(a.day * 10 + +a.startPeriod + i); });
        const off = tch.map(t => new Set((o.off || {})[t] || [])), lock = o.lock || new Set(), mById = new Map(d.subjectMapping.map(m => [m.id, m])), skip = [];
        /* เช้ามี 3 คาบ บ่ายมี 3 คาบ (ไม่นับคาบ 8) จึงต้องมีคาบเดี่ยวพอไปเติม ไม่อย่างนั้นต้องล้นไปคาบ 8 หรือมีช่องว่าง:
           ห้องไหนคาบเดี่ยวไม่พอ แยกวิชา 2 ชั่วโมงบางวิชาเป็น 1+1 โดยเลือกวิชาที่โรงเรียนเคยแยก (apart) ก่อน */
        const apart = new Set(); if (o.keep === 'all') cls.forEach(c => { if (d.schedules.some(s => s.classId === c && lock.has(s.id))) return;
            const M = d.subjectMapping.filter(m => m.classId === c && m.teacherId), H = M.reduce((s, m) => s + +m.hours, 0); let odd = 0, room = 0; for (let x = 0; x < 5; x++) for (const z of HALF) { const n = z.filter(p => p !== 8 && !act.has(x * 10 + p)).length; odd += n % 2; room += n; }
            const have = M.reduce((s, m) => s + cut(+m.hours, o.split).filter(u => u === 1).length, 0), need = odd - Math.abs(H - room), k = Math.ceil((need - have) / 2); M.filter(m => +m.hours === 2 && !m.groupedWithClassId).map(m => [m, ((o.apart || {})[m.subject] || 0) + R() * .5]).sort((a, b) => b[1] - a[1]).slice(0, Math.max(0, k)).forEach(([m]) => apart.add(m.id));
        });
        /* กล่อง: คาบที่สอนรวมห้องนับเป็นกล่องเดียว */
        const B = [], used = new Set(), sid = new Map(), SI = (c, s) => { const k = c + '|' + s; if (!sid.has(k)) sid.set(k, sid.size); return sid.get(k); };
        const mate = m => m.groupedWithClassId ? d.subjectMapping.find(x => x.classId === m.groupedWithClassId && x.subject === m.subject && x.teacherId === m.teacherId && x !== m) : null;
        const add = (ms, du, day, p, ids, lk) => B.push({ ms, c: ms.map(m => cI.get(m.classId)), t: tI.get(ms[0].teacherId), s: ms.map(m => SI(m.classId, m.subject)), far: site[cI.get(ms[0].classId)], du, d: day, p, d0: day, p0: p, ids, lk });
        d.subjectMapping.forEach(m => {
            if (used.has(m.id)) return; used.add(m.id); if (!m.teacherId) { if (+m.hours) skip.push(m); return; } const g = mate(m), ms = g && !used.has(g.id) ? [m, g] : [m]; if (ms[1]) used.add(g.id);
            const mine = ms.map(x => d.schedules.filter(s => s.mappingId === x.id)), put = mine[0].filter(s => s.day >= 0); let left = +m.hours, pool = []; const sp = apart.has(m.id) ? { 2: [1, 1] } : o.split;
            if (o.keep === 'all') { put.forEach(s => { if (lock.has(s.id)) { const q = ms[1] && mine[1].find(z => z.day === s.day && z.startPeriod === s.startPeriod && z.duration === s.duration); add(ms, s.duration, s.day, s.startPeriod, [s.id, q && q.id], 1); left -= s.duration; } }); pool = lock.size && left < m.hours ? cut(left, null) : cut(left, sp); }
            else if (ms[1] && put.some(s => !mine[1].some(z => z.day === s.day && z.startPeriod === s.startPeriod && z.duration === s.duration))) { ms.forEach((x, i) => { let l = +x.hours; mine[i].filter(s => s.day >= 0).forEach(s => { add([x], s.duration, s.day, s.startPeriod, [s.id], lock.has(s.id) || o.keep === 'pool'); l -= s.duration; }); cut(l, null).forEach(u => { if (u) add([x], u, -1, 0, [], 0); }); }); return; }
            else { put.forEach(s => { const q = ms[1] && mine[1].find(z => z.day === s.day && z.startPeriod === s.startPeriod); add(ms, s.duration, s.day, s.startPeriod, [s.id, q && q.id], lock.has(s.id) || o.keep === 'pool'); left -= s.duration; }); pool = put.length ? cut(left, null) : cut(left, o.split); }
            pool.forEach(u => { if (u > 0) add(ms, u, -1, 0, [], 0); });
        });
        const okSlot = (b, day, p) => { if (p < 1 || p + b.du > 9) return false; for (let i = 0; i < b.du; i++) { if (p + i === 4 || act.has(day * 10 + p + i)) return false; } return !off[b.t].has(day); };
        const SL = B.map(b => { const a = []; for (let x = 0; x < 5; x++) for (const p of P) if (okSlot(b, x, p)) a.push([x, p]); return a; });
        /* ตารางนับ */
        const oc = new Int16Array(nC * 50), ot = new Int16Array(nT * 50), rs = new Int16Array(sid.size * 5), cs = Array.from({ length: nC }, () => new Set()); B.forEach(b => b.c.forEach((c, i) => cs[c].add(b.s[i]))); const csA = cs.map(s => [...s]);
        const tb = Array.from({ length: nT }, () => []), cb = Array.from({ length: nC }, () => []); B.forEach((b, i) => { tb[b.t].push(i); b.c.forEach(c => cb[c].push(i)); });
        const mark = (b, v) => { if (b.d < 0) return; for (let i = 0; i < b.du; i++) { const k = b.d * 10 + b.p + i; for (const c of b.c) oc[c * 50 + k] += v; ot[b.t * 50 + k] += v; } for (const s of b.s) rs[s * 5 + b.d] += v; };
        const load = tb.map(a => a.reduce((s, i) => s + B[i].du, 0)), open = off.map(x => 5 - x.size);
        const cDay = (c, x) => { let e = 0, last = 0, n = 0; const b = c * 50 + x * 10; for (const p of P) { const v = oc[b + p]; if (v) { last = p; n++; if (v > 1) e += W.clash * (v - 1); } } if (oc[b + 8]) e += W.p8; for (const p of P) if (p < last && !oc[b + p] && !act.has(x * 10 + p)) e += W.gap; for (const s of csA[c]) { const v = rs[s * 5 + x]; if (v > 1) e += W.rep * (v - 1); } return e; };
        const tDay = (t, x) => {
            let e = 0, n = 0; const b = t * 50 + x * 10, L = load[t]; const h = [0, 0]; for (let k = 0; k < 2; k++) { let r = 0; for (const p of HALF[k]) { const v = ot[b + p]; if (v) { n++; h[k]++; r++; if (v > 1) e += W.clash * (v - 1); if (r === 4) e += W.run4; else if (r === 3 && L < 24) e += W.run3; } else r = 0; } }
            if (open[t] > 0) { const want = L / open[t]; if (!n && L >= open[t] * 2 && !off[t].has(x)) e += W.off; const z = Math.abs(n - want) - .6; if (z > 0) e += W.spread * z * z; if (n >= 2 && want >= 2.5 && (!h[0] || !h[1]) && !(x === 4 && act.size)) e += W.half * 2; if (n > 6) e += W.heavy * (n - 6); } return e;
        };
        const sDay = (t, x) => { let e = 0; for (let k = 0; k < 2; k++) { let a = null, two = 0; for (const i of tb[t]) { const b = B[i]; if (b.d === x && (k ? b.p > 4 : b.p < 4)) { if (a === null) a = b.far; else if (a !== b.far) two = 1; } } e += two * W.site; } return e; };
        const mv = b => o.keep === 'min' && b.d0 >= 0 && (b.d !== b.d0 || b.p !== b.p0) ? (o.move || W.move) * b.du : 0;
        const multi = tb.map(a => new Set(a.map(i => B[i].far)).size > 1);
        const keyc = [], keyt = []; const local = () => { let e = 0; for (const k of keyc) e += cDay((k / 5) | 0, k % 5); for (const k of keyt) { const t = (k / 5) | 0, x = k % 5; e += tDay(t, x); if (multi[t]) e += sDay(t, x); } return e; }; const pc = k => { if (!keyc.includes(k)) keyc.push(k); }, pt = k => { if (!keyt.includes(k)) keyt.push(k); };
        const total = () => { let e = 0; for (let c = 0; c < nC; c++) for (let x = 0; x < 5; x++) e += cDay(c, x); for (let t = 0; t < nT; t++) for (let x = 0; x < 5; x++) { e += tDay(t, x); if (multi[t]) e += sDay(t, x); } for (const b of B) e += mv(b); return e; };
        /* เริ่ม: ของเดิมอยู่ที่เดิม ที่เหลือวางช่องที่เสียน้อยสุด ก้อนใหญ่ก่อน */
        const dead = []; B.forEach((b, i) => { if (b.d >= 0 && !b.lk && !okSlot(b, b.d, b.p)) b.d = -1; }); B.forEach(b => mark(b, 1));
        B.map((b, i) => i).filter(i => B[i].d < 0).sort((a, b) => B[b].du * B[b].c.length - B[a].du * B[a].c.length || SL[a].length - SL[b].length).forEach(i => { const b = B[i]; if (!SL[i].length) { dead.push(i); return; } let best = null, be = 1e9; for (const [x, p] of SL[i]) { b.d = x; b.p = p; mark(b, 1); let e = tDay(b.t, x) + R() * 2; for (const c of b.c) e += cDay(c, x); mark(b, -1); if (e < be) { be = e; best = [x, p]; } } [b.d, b.p] = best; mark(b, 1); });
        const free = B.map((b, i) => i).filter(i => !B[i].lk && SL[i].length > 1 && !dead.includes(i)); let cur = total(), best = cur, snap = B.map(b => [b.d, b.p]); const N = o.iters || 400000, t0 = Date.now(), hot = o.keep === 'min' ? 12 : 22; let n = 0, fr0 = 0;
        for (; n < N && free.length; n++) {   // เครื่องช้า: เร่งให้เย็นทันเวลา ไม่ตัดจบกลางคัน
            if (!(n & 1023)) { fr0 = Math.max(n / N, o.ms ? (Date.now() - t0) / o.ms : 0); if (fr0 >= 1) break; } const T = hot * Math.pow(.012, fr0), i = free[(R() * free.length) | 0], b = B[i]; let x, p; if (o.keep === 'min' && b.d0 >= 0 && R() < .25 && okSlot(b, b.d0, b.p0)) { x = b.d0; p = b.p0; } else [x, p] = SL[i][(R() * SL[i].length) | 0]; if (x === b.d && p === b.p) continue;
            /* ช่องปลายทางมีของห้องเดียวกันอยู่: สลับที่กันทั้งก้อน */
            const M = [[b, x, p]]; if (R() < .75) { let ok = 1; for (const j of cb[b.c[(R() * b.c.length) | 0]]) { const q = B[j]; if (q === b || q.d !== x || q.p + q.du <= p || q.p >= p + b.du) continue; const y = b.p + (q.p - p); if (q.lk || q.p < p || q.p + q.du > p + b.du || !okSlot(q, b.d, y)) { ok = 0; break; } M.push([q, b.d, y]); } if (!ok) continue; }
            keyc.length = keyt.length = 0; let e0 = 0, e1 = 0; for (const [q, a] of M) { for (const c of q.c) { pc(c * 5 + q.d); pc(c * 5 + a); } pt(q.t * 5 + q.d); pt(q.t * 5 + a); e0 += mv(q); } e0 += local(); const old = M.map(([q]) => [q.d, q.p]); for (const [q] of M) mark(q, -1); for (const [q, a, y] of M) { q.d = a; q.p = y; mark(q, 1); e1 += mv(q); } e1 += local(); const de = e1 - e0;
            if (de <= 0 || R() < Math.exp(-de / T)) { cur += de; if (cur < best - 1e-6) { best = cur; snap = B.map(z => [z.d, z.p]); } } else { for (const [q] of M) mark(q, -1); M.forEach(([q], k) => { [q.d, q.p] = old[k]; mark(q, 1); }); }
        }
        B.forEach(b => mark(b, -1)); B.forEach((b, i) => { [b.d, b.p] = snap[i]; mark(b, 1); });
        /* ที่ยังชนหรือไม่มีช่อง = จัดไม่ลง เอากลับไปรอจัด ไม่ปล่อยให้ชนในตาราง */
        const bad = []; B.map((b, i) => i).filter(i => !B[i].lk).sort((a, b) => B[a].du - B[b].du).forEach(i => { const b = B[i]; let hit = dead.includes(i); if (b.d >= 0) for (let k = 0; k < b.du; k++) { const z = b.d * 10 + b.p + k; if (ot[b.t * 50 + z] > 1 || b.c.some(c => oc[c * 50 + z] > 1)) hit = 1; } if (hit) { mark(b, -1); b.d = -1; bad.push(b); } });
        let uid = 0; const used2 = new Set(), nid = () => 's_au_' + (o.stamp || 0) + '_' + (o.seed || 1) + '_' + uid++; const out = d.schedules.filter(s => !mById.has(s.mappingId) || skip.some(m => m.id === s.mappingId)).map(s => ({ ...s }));
        B.forEach(b => b.ms.forEach((m, k) => { const base = { mappingId: m.id, classId: m.classId, teacherId: m.teacherId, subject: m.subject, subjectCode: m.code }, id = b.ids[k] && !used2.has(b.ids[k]) ? b.ids[k] : nid(); used2.add(id); if (b.d >= 0) out.push({ id, ...base, day: b.d, startPeriod: b.p, duration: b.du }); else for (let q = 0; q < b.du; q++) out.push({ id: q ? nid() : id, ...base, day: -1, startPeriod: -1, duration: 1 }); }));
        const why = b => { const t = tch[b.t], room = open[b.t] * 7 - [...act].filter(z => !off[b.t].has((z / 10) | 0)).length; if (load[b.t] > room) return `${t} มี ${load[b.t]} คาบ แต่วันที่มาสอนได้มีแค่ ${room} ช่อง`; for (const c of b.c) { const h = cb[c].reduce((s, i) => s + B[i].du, 0), cap = 35 - act.size; if (h > cap) return `${cls[c]} มี ${h} คาบ เกินช่องที่มี ${cap}`; } return `ช่องว่างของ${cls[b.c[0]]}กับ${t}ไม่ตรงกัน`; };
        return { schedules: out, score: best, iters: n, moved: B.filter(b => b.d0 >= 0 && (b.d !== b.d0 || b.p !== b.p0)).reduce((s, b) => s + b.du, 0), placed: B.filter(b => b.d0 < 0 && b.d >= 0).reduce((s, b) => s + b.du, 0), bad: bad.map(b => ({ subject: b.ms[0].subject, classes: b.ms.map(m => m.classId), teacher: b.ms[0].teacherId, du: b.du, why: why(b) })), skip: skip.map(m => ({ subject: m.subject, classId: m.classId, h: m.hours })) };
    };

    /* วัดคุณภาพตาราง ใช้เทียบแบบและเทียบกับที่จัดเอง */
    G.autoCheck = function (d, sch) {
        const S = sch.filter(s => s.day >= 0), oc = {}, ot = {}, rep = {}, two = {}, act = new Set(); d.activities.forEach(a => { for (let i = 0; i < a.duration; i++) act.add(a.day + '|' + (+a.startPeriod + i)); }); const m = new Map(d.subjectMapping.map(x => [x.id, x])), far = new Map(d.classList.map(c => [c.fullName, farOf(c)])); let clash = 0;
        S.forEach(s => { const g = (m.get(s.mappingId) || {}).groupedWithClassId, tag = g ? [s.classId, g].sort().join('+') + s.subject : s.id; for (let i = 0; i < s.duration; i++) { const p = s.startPeriod + i, c = s.classId + '|' + s.day, t = s.teacherId + '|' + s.day; if (act.has(s.day + '|' + p) || p === 4 || p > 8) clash++; oc[c] = oc[c] || {}; if (oc[c][p]) clash++; oc[c][p] = 1; ot[t] = ot[t] || {}; if (ot[t][p] && ot[t][p].tag !== tag) clash++; ot[t][p] = { tag, f: far.get(s.classId) }; } const k = s.classId + '|' + s.subject + '|' + s.day; rep[k] = (rep[k] || 0) + 1; (two[s.mappingId] = two[s.mappingId] || []).push(s.duration); });
        const r = { clash, pool: sch.filter(s => s.day < 0).reduce((a, s) => a + s.duration, 0), rep: Object.values(rep).filter(v => v > 1).length, gap: 0, p8: 0, run4: 0, run3: 0, site: 0, pair: 0, pairs: 0, offday: 0, noBreak: 0, onehalf: 0, dev: 0 };
        Object.entries(oc).forEach(([k, o]) => { const x = k.split('|').pop(), last = Math.max(...Object.keys(o).map(Number)); if (o[8]) r.p8++; P.forEach(p => { if (p < last && !o[p] && !act.has(x + '|' + p)) r.gap++; }); }); Object.values(two).forEach(a => { if (a.reduce((x, y) => x + y, 0) === 2) { r.pairs++; if (a.length === 1) r.pair++; } });
        const wk = {}; Object.entries(ot).forEach(([k, o]) => { const i = k.lastIndexOf('|'), t = k.slice(0, i), n = Object.keys(o).length; (wk[t] = wk[t] || {})[k.slice(i + 1)] = n; const h = HALF.map(z => z.filter(p => o[p]).length); HALF.forEach(z => { let q = 0, mx = 0; z.forEach(p => { q = o[p] ? q + 1 : 0; mx = Math.max(mx, q); }); if (mx === 4) r.run4++; if (mx === 3) r.run3++; const f = new Set(z.filter(p => o[p]).map(p => o[p].f)); if (f.size > 1) r.site++; }); if (n >= 2 && (!h[0] || !h[1])) r.onehalf++; if (n >= 6) r.noBreak++; });
        Object.values(wk).forEach(w => { const a = [0, 1, 2, 3, 4].map(x => w[x] || 0), L = a.reduce((x, y) => x + y, 0); if (L >= 10) { r.offday += a.filter(x => !x).length; r.dev += Math.max(...a) - Math.min(...a); } }); return r;
    };
})(typeof globalThis !== 'undefined' ? globalThis : window);
if (typeof importScripts === 'function') onmessage = e => { try { postMessage({ r: autoPlan(e.data.d, e.data.o) }); } catch (x) { postMessage({ e: String(x && x.message || x) }); } };
