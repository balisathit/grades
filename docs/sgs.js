// อ่านไฟล์เกรด SGS (.xls) → ห้อง ปี เทอม จากหัวตาราง ไม่ต้องพิมพ์เอง · หาแผ่นเกรดจากข้อความ ไม่ใช่ลำดับแผ่น
(function (G) {
  const ar = s => String(s == null ? '' : s).replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0x0E50), has = v => v !== null && v !== undefined && String(v).trim() !== '';
  G.readSGS = function (XLSX, wb, file) {
    const terms = [], warn = [];
    wb.SheetNames.forEach(n => {
      const d = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '', blankrows: true }), top = d.slice(0, 5).map(r => ar((r || []).join(' '))).join(' ');
      if (!/ระดับผลการเรียน/.test(top)) return;
      const a = top.match(/ภาคเรียนที่\s*([12])/), y = top.match(/ปีการศึกษา\s*(25\d\d)/), c = top.match(/มัธยมศึกษาปีที่\s*([1-6])\s*\/\s*(\d+)/);
      if (!a || !y || !c) throw new Error('แผ่น "' + n + '" อ่านห้อง ปี หรือเทอมจากหัวตารางไม่ได้');
      const h = d.findIndex(r => (r || []).some(x => /รหัสสาระ/.test(x))); if (h < 0) throw new Error('แผ่น "' + n + '" ไม่พบแถวรหัสวิชา');
      const col = []; for (let j = 4; j < 24; j++) if (/^[ก-ฮ]\s*\d{5}$/.test(ar(d[h][j]).trim())) col.push(j);
      const rows = [];
      for (let i = h + 2; i < d.length; i++) { const r = d[i] || []; if (!has(r[0]) || isNaN(ar(r[0]))) continue; rows.push({ no: r[0], sid: ar(r[1]).trim(), fn: String(r[2]).trim(), ln: String(r[3]).trim(), g: col.map(j => ({ s: String(d[h][j]).trim(), c: Number(d[h + 1][j]) || 0, g: has(r[j]) ? ar(r[j]).trim() : '' })) }); }
      terms.push({ y: y[1], t: a[1], cls: 'ม.' + c[1] + '/' + c[2], rows });
    });
    if (!terms.length) throw new Error('ไม่พบแผ่นเกรดในไฟล์นี้');
    const f = ar(file).match(/ม\.?\s*([1-6])[./](\d+)/); if (f && 'ม.' + f[1] + '/' + f[2] !== terms[0].cls) warn.push('ชื่อไฟล์บอก ม.' + f[1] + '/' + f[2] + ' แต่ในไฟล์เป็น ' + terms[0].cls);
    return { terms, warn };
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
