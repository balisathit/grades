// จำลอง Google Apps Script แบบย่อ ใช้ได้ทั้ง Node และเบราว์เซอร์ (หน้าเดโม)
(function (G) {
  const p2 = n => String(n).padStart(2, '0');
  const fmt = (d, tz, f) => { const t = new Date(d.getTime() + 252e5), m = { yyyy: t.getUTCFullYear(), MM: p2(t.getUTCMonth() + 1), dd: p2(t.getUTCDate()), HH: p2(t.getUTCHours()), mm: p2(t.getUTCMinutes()), ss: p2(t.getUTCSeconds()) }; return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => m[k]); };
  class Rng { constructor(s, r, c, h = 1, w = 1) { Object.assign(this, { s, r, c, h, w }); if (h < 1 || w < 1) throw new Error('ช่วงว่าง'); }
    getValues() { return Array.from({ length: this.h }, (_, i) => Array.from({ length: this.w }, (_, j) => (this.s.d[this.r - 1 + i] || [])[this.c - 1 + j] ?? '')); }
    getValue() { return this.getValues()[0][0]; }
    setValues(v) { if (v.length !== this.h || v.some(r => r.length !== this.w)) throw new Error('ขนาดไม่ตรง ' + v.length + '/' + this.h); v.forEach((r, i) => r.forEach((x, j) => { const y = this.r - 1 + i; while (this.s.d.length <= y) this.s.d.push([]); this.s.d[y][this.c - 1 + j] = typeof x === 'string' && x[0] === "'" ? x.slice(1) : x; })); return this; }
    setValue(x) { return this.setValues([[x]]); } setNumberFormat() { return this; } setFontWeight() { return this; }
    clearContent() { for (let i = 0; i < this.h; i++) for (let j = 0; j < this.w; j++) if (this.s.d[this.r - 1 + i]) this.s.d[this.r - 1 + i][this.c - 1 + j] = ''; return this; } }
  class Sheet { constructor(n, d) { this.n = n; this.d = d; this.max = 5000; }
    getLastRow() { let i = this.d.length; while (i && !(this.d[i - 1] || []).some(x => x !== '' && x != null)) i--; return i; }
    deleteRow(r) { this.d.splice(r - 1, 1); }
    getMaxRows() { return this.max; } insertRowsAfter(a, n) { this.max += n; } setFrozenRows() {}
    getRange(r, c, h = 1, w = 1) { return new Rng(this, r, c, h, w); } appendRow(r) { this.getRange(this.getLastRow() + 1, 1, 1, r.length).setValues([r]); } }
  G.OLD_ID = '1uLwuyjj2rikaiupnE7rUzf30YXq9toopQH9MHuF3ADQ';
  G.makeGas = (sheets, nfc, old = {}) => {
    const ocr = x => x, props = {}, trig = [], tb = f => { const t = { getHandlerFunction: () => f }; const b = new Proxy({}, { get: (_, k) => () => k === 'create' ? (trig.push(t), t) : b }); return b; };
    const S = {}, cache = {}, files = {}; Object.keys(sheets).forEach(n => { S[n] = new Sheet(n, sheets[n].map(r => r.slice())); }); let fid = 0, uid = 0;
    const F = (name, par) => { const id = 'f' + ++fid, f = { id, name, par, trash: false, getId: () => id, getName: () => f.name, getBlob: () => ({ getDataAsString: () => f.body }), setContent(v) { f.body = v; return f; }, getLastUpdated: () => new Date(f.mod || 1), setName(n) { f.name = n; return f; }, setTrashed(v) { f.trash = v; return f; }, getParents: () => { let k = par ? 1 : 0; return { hasNext: () => k > 0, next: () => { k--; return { getId: () => par }; } }; } }; return files[id] = f; };
    const text = s => ({ setMimeType: () => s });
    return { S, cache, files, props, trig, old, folder: (id, o) => Object.keys(o).forEach(n => { F(n, id).body = o[n]; }), env: {
      PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
      ScriptApp: { getProjectTriggers: () => trig.slice(), deleteTrigger: t => trig.splice(trig.indexOf(t), 1), newTrigger: f => ({ timeBased: () => tb(f) }) },
      SpreadsheetApp: { openById: id => id === G.OLD_ID ? { getSheetByName: n => old[n] ? { getDataRange: () => ({ getValues: () => old[n].map(r => r.slice()) }) } : null } : { getSheetByName: n => S[n] || null, insertSheet: n => S[n] = new Sheet(n, []) }, flush() {} },
      ContentService: { createTextOutput: text, MimeType: { JSON: 1 } }, HtmlService: { createHtmlOutput: s => s }, Logger: { log() {} },
      CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; } }) }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      Utilities: { formatDate: fmt, computeDigest: (a, s) => s, DigestAlgorithm: {}, Charset: {}, getUuid: () => 'u' + ++uid, base64Encode: s => 'h' + s, base64Decode: s => s, newBlob: (d, t, n) => ({ d, getName: () => n }) },
      UrlFetchApp: { fetch: (u, o) => ({ getContentText: () => JSON.stringify(nfc(JSON.parse(o.payload))) }) },
      DriveApp: { getFolderById: id => ({ getName: () => 'x', getFiles: () => { const a = Object.values(files).filter(f => f.par === id && !f.trash); return { hasNext: () => a.length > 0, next: () => a.shift() }; }, createFile: (b, body) => { const f = F(typeof b === 'string' ? b : b.getName(), id); f.body = body; return f; } }), getFileById: id => { if (id === G.OLD_ID) return { getLastUpdated: () => new Date(old.mod || 1) }; if (!files[id]) throw new Error('ไม่พบไฟล์'); return files[id]; } },
      Drive: { Files: { create: (m, b) => { const f = F(m.name, ''); f.src = b.d; return { id: f.id }; } } }, DocumentApp: { openById: id => ({ getBody: () => ({ getText: () => ocr(files[id].src) }) }), create: () => F('x') }
    } };
  };
  G.loadTT = (src, env) => { const k = Object.keys(env); return new Function(...k, src + '\n;return {doPost,setup,keep_,clean_,rows_,pruneBackups};')(...k.map(x => env[x])); };
  G.loadGas = (src, env) => { const k = Object.keys(env); return new Function(...k, src + '\n;return {doPost,diff_,rows_,setup,mirrorTick,goLive};')(...k.map(x => env[x])); };
})(typeof globalThis !== 'undefined' ? globalThis : window);
