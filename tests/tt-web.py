# หน้าตารางสอนกับเซิร์ฟเวอร์จำลองในเบราว์เซอร์ · ข้อมูลสมมติทั้งหมด
import os, sys, json, re, tempfile, http.server, threading, functools, shutil
from playwright.sync_api import sync_playwright
D = os.path.dirname(os.path.abspath(__file__)); T = tempfile.mkdtemp(); bad = 0; SHOT = os.environ.get('SHOT'); shutil.copytree(D + '/../docs', T, dirs_exist_ok=True)
rd = lambda p: open(p, encoding='utf8').read(); js = lambda s: json.dumps(s, ensure_ascii=False).replace('</', '<\\/')
C = [f'ม.{a}/{b}' for a in (1, 2, 4) for b in (1, 2)]; TE = ['พม.ทดสอบ ใจดี', 'ครูวิชาการ ใจงาม', 'นายครู ทั่วไป', 'ครูสี่ ศรีสุข', 'ครูห้า หาญกล้า', 'ครูหก ดีมาก']; SU = ['ภาษาไทย', 'คณิตศาสตร์เพิ่มเติมระดับสูง', 'วิทยาศาสตร์']
cl = [{'fullName': c + (' (ดอนจั่น)' if i == 1 else ''), 'shortName': c, 'roomName': 'ห้องดอนจั่น' if i == 1 else ''} for i, c in enumerate(C)]; sm = []; sc = []
for i, c in enumerate(cl):
    for j, s in enumerate(SU):
        t = TE[(i // 2 + j * 2) % 6] if i >= 4 else TE[(i + j * 2) % 6]; gp = cl[9 - i]['fullName'] if i >= 4 else ''; m = f'm{i}{j}'; sm.append({'id': m, 'classId': c['fullName'], 'subject': s, 'shortName': '', 'code': f'ท 2110{j}', 'hours': 2, 'teacherId': t, 'groupedWithClassId': gp})
        sc.append({'id': 's' + m, 'mappingId': m, 'classId': c['fullName'], 'teacherId': t, 'subject': s, 'subjectCode': f'ท 2110{j}', 'day': j if i < 4 else j + 1, 'startPeriod': 1 if i % 2 == 0 and i < 4 else 5, 'duration': 2})
sc[0].update(duration=1); sc.append({**sc[0], 'id': 'pool1', 'day': -1, 'startPeriod': -1})
DB = json.dumps({'teacherList': TE, 'classList': cl, 'subjectMapping': sm, 'schedules': sc, 'activities': [{'id': 'a1', 'name': 'กิจกรรมพัฒนาผู้เรียน/ ลดเวลาเรียน', 'day': 4, 'startPeriod': 7, 'duration': 2}]}, ensure_ascii=False)
seed = "const U={a:{key:'1',name:'พระแอดมิน ทดสอบ',role:'admin'},b:{key:'2',name:'ครูวิชาการ ใจงาม',role:'teacher'},c:{key:'3',name:'นายครู ทั่วไป',role:'teacher'}};const g=makeGas({'สิทธิ์':[['ชื่อ',''],['ครูวิชาการ ใจงาม','']]},p=>({ok:true,me:U[p.sess[0]]||null}));g.folder('12v2FPDTXKui5eMB9YC-OOxh0FdwwMm2-',{'TimetableDB_ตารางสอน_2_2569(ใช้ตัวนี้).json':" + js(DB) + ",'TimetableDB_ตารางสอน_1_2569.json':" + js(DB) + "});"
shim = '<script>' + rd(D + '/mock.js') + '{' + seed + 'const A=loadTT(' + js(rd(D + '/../apps-script/Timetable.gs')) + ''',g.env);A.setup();window.G=g;window.SAVES=0;window.CALL=(u,a,p)=>JSON.parse(A.doPost({postData:{contents:JSON.stringify({...p,action:a,sess:u.repeat(48)})}}));window.print=()=>{window.P=(window.P||0)+1;window.PT=document.title};const rf=window.fetch;
window.fetch=(u,o)=>u!=='x'?rf(u,o):new Promise((ok,no)=>setTimeout(()=>{if(window.OFF)return no(new Error('net'));const r=JSON.parse(A.doPost({postData:{contents:o.body}}));if(o.body.includes('"action":"save"'))window.SAVES++;if(window.LOSE){window.LOSE=0;return no(new Error('net'))}ok({json:async()=>r})},40));}</script>'''
h = rd(T + '/tt/index.html').replace('<body class="ro">', '<body class="ro">' + shim, 1); open(T + '/tt/index.html', 'w', encoding='utf8').write(h); s = rd(T + '/tt/sync.js'); open(T + '/tt/sync.js', 'w', encoding='utf8').write(re.sub(r"const TT_API = '[^']*'", "const TT_API = 'x'", s))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=T)); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{srv.server_port}/tt/'
def ok(n, c, x=''):
    global bad; bad += not c; print(('✓ ' if c else '✗ ') + n + ('' if c else ' → ' + str(x)))
with sync_playwright() as p:
    b = p.chromium.launch()
    def page(u, w=1536, hh=900):
        c = b.new_context(viewport={'width': w, 'height': hh}, accept_downloads=True); g = c.new_page(); g.err = []; g.on('pageerror', lambda e: g.err.append(str(e))); g.on('console', lambda m: m.type == 'error' and g.err.append(m.text[:200])); g.on('dialog', lambda d: d.accept())
        if u: g.add_init_script(f"localStorage.setItem('nfc_sess','{u}'.repeat(48))")
        g.goto(URL); g.wait_for_selector('.schedule-block' if u else '#ttLi'); g.wait_for_timeout(200); return g
    srvd = "CALL('a','load',{id:CUR.id}).data"; saved = lambda g: g.wait_for_function("/^บันทึกแล้ว/.test(ttSt.textContent)&&!isDirty()", timeout=6000)
    def drag(g, sel, day, per): g.drag_and_drop(sel, f'#classGrid .drop-zone[data-day="{day}"][data-period="{per}"]'); g.wait_for_timeout(80)
    g = page(''); ok('ยังไม่ล็อกอิน เห็นปุ่ม LINE ที่พากลับมาหน้านี้', 'next=grades&p=tt' in g.get_attribute('#ttLi', 'href'))
    for w in (390, 820, 1366, 1536):
        for u in 'ac':
            g = page(u, w); o = []
            for t in ('home', 'export') + (('manage',) if u == 'a' else ()):
                g.click('#nav-' + t); g.wait_for_timeout(250); o += [t] if g.evaluate('document.documentElement.scrollWidth>innerWidth') else []
                if SHOT: g.screenshot(path=f'{SHOT}/{u}-{t}-{w}.png')
            ok(f'{w}px สิทธิ์ {u} ไม่ล้นจอ ไม่มี error', not o and not g.err, (o, g.err)); g.context.close()
    g = page('a'); ok('ตารางเรียนเห็นครบ 8 คาบบนจอคอม', g.evaluate('classGrid.scrollWidth<=classGrid.parentElement.clientWidth-38')); ok('ข้อมูลตั้งต้นไม่ชนกัน', g.evaluate('checkConflicts().size') == 0)
    drag(g, '#unassignedPool .schedule-block', 3, 2); saved(g); ok('ลากจากรอจัดลงตาราง บันทึกเองและเซิร์ฟเวอร์ได้ของใหม่', g.evaluate(srvd + ".schedules.find(s=>s.id==='pool1')")['day'] == 3)
    g.click('#btnUndo'); saved(g); ok('ย้อนกลับแล้วบันทึกตาม', g.evaluate(srvd + ".schedules.find(s=>s.id==='pool1')")['day'] == -1); drag(g, '#unassignedPool .schedule-block', 0, 2); saved(g); ok('วางติดวิชาเดิม รวมเป็น 2 คาบ', g.evaluate(srvd + ".schedules.filter(s=>s.mappingId==='m00').map(s=>s.duration).join()") == '2')
    g.dblclick('#classGrid .is-merged >> nth=0'); g.wait_for_timeout(400); saved(g); ok('ดับเบิลคลิกแยกคาบ และย้อนกลับได้', g.evaluate("schedules.filter(s=>s.mappingId==='m00').length===2&&(undoAction(),schedules.filter(s=>s.mappingId==='m00').length===1)")); saved(g)
    n = g.evaluate('SAVES'); g.evaluate("(()=>{for(let i=0;i<6;i++){schedules[3].startPeriod=i%2?1:5;saveDataToServer()}})()"); g.wait_for_timeout(1700); ok('แก้รัวๆ ส่งไม่เกินครั้งเดียว', g.evaluate('SAVES') - n <= 1)
    g.evaluate("OFF=1;schedules[4].day=3;saveDataToServer()"); g.wait_for_selector('#ttSt.bad'); ok('เน็ตหลุด บอกชัดว่ายังไม่บันทึก และไม่ยอมเปลี่ยนตาราง', 'ยังไม่บันทึก' in g.inner_text('#ttSt')); was = g.evaluate('CUR.id'); g.select_option('#ttSel', index=1); g.wait_for_timeout(300); ok('ยังอยู่ตารางเดิม งานไม่หาย', g.evaluate('CUR.id') == was and g.evaluate('schedules[4].day') == 3); g.click('#dialogOkBtn')
    g.evaluate('OFF=0'); g.click('#ttSt'); saved(g); ok('เน็ตกลับมา กดลองใหม่แล้วบันทึกครบ', g.evaluate(srvd + '.schedules[4].day') == 3)
    g.evaluate("LOSE=1;schedules[4].day=2;saveDataToServer()"); g.wait_for_selector('#ttSt.bad'); g.click('#ttSt'); saved(g); ok('คำตอบหายกลางทางแต่บันทึกไปแล้ว ไม่เตือนชนผิดๆ', not g.evaluate('ttDlg.open') and g.evaluate(srvd + '.schedules[4].day') == 2)
    g.evaluate("(()=>{const r=CALL('b','load',{id:CUR.id});r.data.teacherList.push('ครูใหม่ จากอีกเครื่อง');CALL('b','save',{id:CUR.id,rev:r.t.rev,data:r.data});schedules[5].day=4;saveDataToServer()})()"); g.wait_for_selector('#cNew'); ok('สองเครื่องแก้พร้อมกัน: หยุดบันทึกและบอกว่าใครแก้', 'ครูวิชาการ' in g.inner_text('#ttDlg') and 'ครูใหม่ จากอีกเครื่อง' in g.evaluate(srvd + '.teacherList'))
    g.click('#cNew'); g.wait_for_function("CUR&&/งานที่ชน/.test(CUR.name)&&!SV.stop"); ok('เก็บงานเครื่องนี้เป็นตารางใหม่ ไม่มีงานไหนหาย', g.evaluate('schedules[5].day') == 4 and g.evaluate('_undoStack.length') == 0)
    g.select_option('#ttSel', index=0); g.wait_for_function("/ใช้ตัวนี้/.test(CUR.name)"); g.wait_for_timeout(200)
    g.evaluate("switchTab('manage');editClass(4)"); g.fill('#modalClassFull', 'ม.4/1 ใหม่'); g.click('#modalSaveBtn'); saved(g); ok('เปลี่ยนชื่อห้อง ห้องที่สอนรวมกันตามไปด้วย ไม่ขึ้นว่าชน', g.evaluate("subjectMapping.filter(m=>m.groupedWithClassId==='ม.4/1 ใหม่').length") == 3 and g.evaluate("subjectMapping.filter(m=>m.groupedWithClassId==='ม.4/1').length") == 0)
    with g.expect_download() as d: g.click('text=ดาวน์โหลด Template Excel')
    ok('ดาวน์โหลดแม่แบบ Excel ได้', d.value.suggested_filename.endswith('.xlsx'))
    # หน้าพิมพ์
    g.click('#nav-export'); g.wait_for_selector('#ttSheet .pg'); g.fill('[data-k=sem]', 'ภาคเรียนทดลอง'); g.keyboard.press('Tab'); g.fill('#pTitle', 'หัวเรื่องเฉพาะใบ'); g.keyboard.press('Tab'); saved(g); ok('ค่าปรับแต่งเก็บกับตารางบนเซิร์ฟเวอร์', g.evaluate(srvd + '.print.sem') == 'ภาคเรียนทดลอง'); t = g.inner_text('#ttSheet'); ok('หัวเรื่องที่แก้เองขึ้นในใบนี้', 'หัวเรื่องเฉพาะใบ' in t and 'ภาคเรียนทดลอง' in t)
    g.click('#pEvery'); g.wait_for_function('window.P===1'); r = g.evaluate("(()=>{const P=[...document.querySelectorAll('#ttPrint .pg')];return [P.length,P[0].innerText===undefined,P[0].textContent.includes('หัวเรื่องเฉพาะใบ'),P[1].textContent.includes('หัวเรื่องเฉพาะใบ'),PT]})()"); ok('พิมพ์ครบทุกห้องทุกครู หัวเรื่องที่แก้ไม่หาย', r[0] == 13 and r[2] and not r[3] and 'ตารางทั้งหมด' in r[4], r)
    g.emulate_media(media='print'); pdf = g.pdf(prefer_css_page_size=True, print_background=True); g.emulate_media(media='screen'); ok('PDF ใบละ 1 หน้าพอดี', len(re.findall(rb'/Type\s*/Page\b', pdf)) == 13, len(re.findall(rb'/Type\s*/Page\b', pdf)))
    ok('ไม่ล้นกระดาษแม้ตัวใหญ่สุดและหมายเหตุยาว', g.evaluate("""()=>{const o=PRT;PRT={fs:26,ts:34,ss:30,ns:24,ls:45,room:true,note:'หมายเหตุ\\n1\\n2\\n3'};const e=document.createElement('div');e.style.cssText='position:absolute;left:-9999px';document.body.appendChild(e);const r=[...classList.map(c=>['class',c.fullName]),...teacherList.map(t=>['teacher',t])].filter(x=>{e.innerHTML=pageHTML(...x);const q=e.firstElementChild;fitPage(q);return q.querySelector('.pf').getBoundingClientRect().bottom>q.getBoundingClientRect().bottom||[...q.querySelectorAll('.ln')].some(l=>l.scrollWidth>l.clientWidth+1)}).length;e.remove();PRT=o;return r}""") == 0)
    with g.expect_download() as d: g.click('#pPng')
    from PIL import Image; im = Image.open(d.value.path()); ok('ภาพ PNG เป็น A4 แนวนอนคมชัด ไม่ว่างเปล่า', im.size[0] > 2500 and abs(im.size[0] / im.size[1] - 297 / 209.5) < .02 and len(im.convert('L').getcolors(999999)) > 50, im.size)
    g.click('#ttMan'); g.click('[data-a=bk]'); g.wait_for_selector('[data-k^="20"]'); ok('ดูชุดสำรองได้', True); g.click('[data-a=x]'); g.click('#ttNew'); g.fill('#mIn', 'ตารางสอน 1/2570'); g.click('#mOk'); g.wait_for_function("CUR&&CUR.name==='ตารางสอน 1/2570'"); g.wait_for_timeout(200); ok('สร้างเทอมใหม่ ภาคเรียนบนหัวกระดาษเปลี่ยนเอง', g.evaluate("pv('sem')") == 'ภาคเรียนที่ 1 ปีการศึกษา 2570' and not g.evaluate('schedules.length'))
    g.click('#ttNew'); g.wait_for_timeout(150); SHOT and g.screenshot(path=SHOT + '/new.png'); g.fill('#mIn', 'ต่อยอดเทอมก่อน'); g.select_option('#mFrom', index=1); g.click('#mOk'); g.wait_for_function("CUR&&CUR.name==='ต่อยอดเทอมก่อน'"); g.wait_for_timeout(200); ok('สร้างโปรเจกต์ใหม่โดยคัดลอกจากของเดิม และเห็นกลุ่มประกาศใช้/ร่างแยกกัน', g.evaluate('schedules.length') > 0 and g.locator('#ttSel optgroup').count() == 2)
    ok('แอดมินไม่มี error ตลอดทาง', [e for e in g.err if 'net' not in e] == [], g.err)
    g = page('c'); ok('ครูเปิดมาเจอตารางตนเอง เห็นเฉพาะที่ประกาศใช้', g.input_value('#teacherSelector') == 'นายครู ทั่วไป' and g.locator('#ttSel option').count() == 1); ok('ครูไม่เห็นปุ่มแก้ไข', not any(g.locator(x).is_visible() for x in ('#ttMan', '#ttNew', '#nav-manage', '#unassignedPool', '#btnUndo', '#view-home [onclick^=openAuto]')))
    a = g.evaluate('JSON.stringify(schedules)'); drag(g, '#classGrid .schedule-block >> nth=0', 3, 5); g.dblclick('#classGrid .is-merged >> nth=0'); g.wait_for_timeout(400); ok('ครูลากหรือแยกกล่องไม่ได้', g.evaluate('JSON.stringify(schedules)') == a and g.evaluate('SAVES') == 0); g.click('#nav-export'); g.wait_for_selector('#ttSheet .pg'); ok('ครูพิมพ์ได้ แต่ไม่เห็นแผงปรับแต่ง', g.input_value('#pMode') == 'teacher' and not g.locator('#ttSet').is_visible() and not g.err, g.err)
    b.close()
srv.shutdown(); sys.exit(1 if bad else 0)
