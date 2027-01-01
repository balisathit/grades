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
    g.click('#nav-export'); g.wait_for_selector('#ttSheet .pg'); g.wait_for_timeout(200); ok('คอม: เห็นกระดาษเต็มใบไม่ต้องเลื่อน', g.evaluate("(()=>{const r=ttSheet.getBoundingClientRect(),b=ppGo.getBoundingClientRect();return r.top>0&&r.bottom<innerHeight&&b.bottom<=innerHeight&&r.width>600})()")); ok('ยังไม่ติ๊ก = พิมพ์ใบที่ดูอยู่', g.inner_text('#ppGo') == 'พิมพ์ / PDF ใบนี้')
    g.click('#ttSheet [data-e=head]'); g.fill('[data-t=sem]', 'ภาคเรียนทดลอง'); g.click('#ttSheet [data-e=title]'); SHOT and g.screenshot(path=SHOT + '/pop.png'); g.fill('#pTitle', 'หัวเรื่องเฉพาะใบ'); g.wait_for_timeout(400); g.click('[data-s=ts][data-d="1"]'); saved(g); ok('กดบนกระดาษแล้วแก้ เก็บกับโปรเจกต์บนเซิร์ฟเวอร์', g.evaluate(srvd + '.print')['sem'] == 'ภาคเรียนทดลอง' and g.evaluate(srvd + '.print.ts') == 23, g.evaluate(srvd + '.print')); t = g.inner_text('#ttSheet'); ok('กระดาษเปลี่ยนทันที', 'หัวเรื่องเฉพาะใบ' in t and 'ภาคเรียนทดลอง' in t)
    g.click('#ppRe'); g.wait_for_timeout(200); ok('คืนค่าเดิมเฉพาะส่วนนั้น', 'หัวเรื่องเฉพาะใบ' not in g.inner_text('#ttSheet') and 'ภาคเรียนทดลอง' in g.inner_text('#ttSheet')); g.fill('#pTitle', 'หัวเรื่องเฉพาะใบ'); g.wait_for_timeout(400); g.keyboard.press('Escape'); ok('กด Esc ปิดกล่องแก้', not g.locator('#ppPop').is_visible())
    g.click('#ttSheet [data-e=logo]'); g.click('[data-l=none]'); g.wait_for_timeout(200); ok('ซ่อนตราแล้วเอากลับได้', g.locator('#ttSheet img').count() == 0 and g.locator('#ppLogo').is_visible()); g.click('#ppLogo'); g.wait_for_timeout(200); ok('ตรากลับมา', g.locator('#ttSheet img').count() == 1)
    first = g.evaluate('pId'); g.click('#ppList [data-v] >> nth=2'); g.wait_for_timeout(200); ok('กดชื่อดูใบอื่น หัวเรื่องเฉพาะใบไม่ติดไปด้วย', g.evaluate('pId') != first and 'หัวเรื่องเฉพาะใบ' not in g.inner_text('#ttSheet')); g.click('#ppList [data-c] >> nth=1'); g.click('[data-pm=teacher]'); g.click('#ppList [data-c] >> nth=0'); ok('ติ๊กข้ามห้องกับครูได้', g.inner_text('#ppGo') == 'พิมพ์ / PDF ที่เลือก (2)')
    g.click('#ttSheet [data-e=table]'); g.select_option('#pHl', index=1); g.wait_for_timeout(300); n = g.locator('[data-hx]').count(); g.click('[data-hx] >> nth=0'); g.wait_for_timeout(200); ok('เพิ่มและเอาสีพื้นห้องออกได้', g.locator('[data-hx]').count() == n - 1); SHOT and g.screenshot(path=SHOT + '/pop2.png'); g.keyboard.press('Escape')
    g.click('#ppGo'); g.wait_for_function('window.P===1'); ok('พิมพ์เฉพาะที่เลือก', g.evaluate("document.querySelectorAll('#ttPrint .pg').length") == 2); g.fill('#ppQ', 'ครูห้า'); ok('ค้นหาชื่อ', g.locator('#ppList .pp-it').count() == 1); g.fill('#ppQ', ''); g.click('#ppClr')
    for m in ('class', 'teacher'): g.click(f'[data-pm={m}]'); g.click('#ppAll')
    g.click('#ppGo'); g.wait_for_function('window.P===2'); r = g.evaluate("(()=>{const P=[...document.querySelectorAll('#ttPrint .pg')];return [P.length,P.filter(x=>x.textContent.includes('หัวเรื่องเฉพาะใบ')).length,PT]})()"); ok('เลือกทั้งหมด พิมพ์ครบทุกห้องทุกครู หัวเรื่องที่แก้ไม่หาย', r[0] == 13 and r[1] == 1 and '13 ใบ' in r[2], r)
    g.emulate_media(media='print'); pdf = g.pdf(prefer_css_page_size=True, print_background=True); g.emulate_media(media='screen'); ok('PDF ใบละ 1 หน้าพอดี', len(re.findall(rb'/Type\s*/Page\b', pdf)) == 13, len(re.findall(rb'/Type\s*/Page\b', pdf)))
    ok('ไม่ล้นกระดาษแม้ตัวใหญ่สุดและหมายเหตุยาว', g.evaluate("""()=>{const o=PRT;PRT={fs:26,ts:34,ss:30,ns:24,ls:45,room:true,note:'หมายเหตุ\\n1\\n2\\n3'};const e=document.createElement('div');e.style.cssText='position:absolute;left:-9999px';document.body.appendChild(e);const r=[...classList.map(c=>['class',c.fullName]),...teacherList.map(t=>['teacher',t])].filter(x=>{e.innerHTML=pageHTML(...x);const q=e.firstElementChild;fitPage(q);return q.querySelector('.pf').getBoundingClientRect().bottom>q.getBoundingClientRect().bottom||[...q.querySelectorAll('.ln')].some(l=>l.scrollWidth>l.clientWidth+1)}).length;e.remove();PRT=o;return r}""") == 0)
    with g.expect_download(timeout=60000) as d: g.click('#ppImg')
    ok('ภาพหลายใบได้ไฟล์ ZIP', d.value.suggested_filename.endswith('.zip')); g.click('#ppClr')
    with g.expect_download() as d: g.click('#ppImg')
    from PIL import Image; im = Image.open(d.value.path()); ok('ภาพ PNG เป็น A4 แนวนอนคมชัด ไม่ว่างเปล่า', im.size[0] > 2500 and abs(im.size[0] / im.size[1] - 297 / 209.5) < .02 and len(im.convert('L').getcolors(999999)) > 50, im.size)
    g.click('#ttMan'); g.click('[data-a=bk]'); g.wait_for_selector('[data-k^="20"]'); ok('ดูชุดสำรองได้', True); g.click('[data-a=x]'); g.click('#ttNew'); g.fill('#mIn', 'ตารางสอน 1/2570'); g.click('#mOk'); g.wait_for_function("CUR&&CUR.name==='ตารางสอน 1/2570'"); g.wait_for_timeout(200); ok('สร้างเทอมใหม่ ภาคเรียนบนหัวกระดาษเปลี่ยนเอง', g.evaluate("pv('sem')") == 'ภาคเรียนที่ 1 ปีการศึกษา 2570' and not g.evaluate('schedules.length'))
    g.click('#ttNew'); g.wait_for_timeout(150); SHOT and g.screenshot(path=SHOT + '/new.png'); g.fill('#mIn', 'ต่อยอดเทอมก่อน'); g.select_option('#mFrom', index=1); g.click('#mOk'); g.wait_for_function("CUR&&CUR.name==='ต่อยอดเทอมก่อน'"); g.wait_for_timeout(200); ok('สร้างโปรเจกต์ใหม่โดยคัดลอกจากของเดิม และเห็นกลุ่มประกาศใช้/ร่างแยกกัน', g.evaluate('schedules.length') > 0 and g.locator('#ttSel optgroup').count() == 2)
    ok('แอดมินไม่มี error ตลอดทาง', [e for e in g.err if 'net' not in e] == [], g.err)
    g = page('c'); ok('ครูเปิดมาเจอตารางตนเอง เห็นเฉพาะที่ประกาศใช้', g.input_value('#teacherSelector') == 'นายครู ทั่วไป' and g.locator('#ttSel option').count() == 1); ok('ครูไม่เห็นปุ่มแก้ไข', not any(g.locator(x).is_visible() for x in ('#ttMan', '#ttNew', '#nav-manage', '#unassignedPool', '#btnUndo', '#view-home [onclick^=openAuto]')))
    a = g.evaluate('JSON.stringify(schedules)'); drag(g, '#classGrid .schedule-block >> nth=0', 3, 5); g.dblclick('#classGrid .is-merged >> nth=0'); g.wait_for_timeout(400); ok('ครูลากหรือแยกกล่องไม่ได้', g.evaluate('JSON.stringify(schedules)') == a and g.evaluate('SAVES') == 0); g.click('#nav-export'); g.wait_for_selector('#ttSheet .pg'); g.click('#ttSheet [data-e=title]'); g.wait_for_timeout(100); ok('ครูเจอใบของตนเองอยู่บนสุด พิมพ์ได้ แต่กดแก้ไม่ได้', g.inner_text('#ppList [aria-current]') == 'นายครู ทั่วไป' and g.inner_text('#ppList .pp-it >> nth=0') == 'นายครู ทั่วไป' and g.locator('#ppGo').is_enabled() and not g.locator('#ppPop').is_visible() and not g.err, g.err)
    b.close()
srv.shutdown(); sys.exit(1 if bad else 0)
