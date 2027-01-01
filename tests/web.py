# เปิดหน้าเว็บกับเซิร์ฟเวอร์จำลองในเบราว์เซอร์ · ข้อมูลสมมติ · ต้องมี playwright
import os, sys, json, re, tempfile, http.server, threading, functools, shutil, subprocess
from playwright.sync_api import sync_playwright
D = os.path.dirname(os.path.abspath(__file__)); T = tempfile.mkdtemp(); bad = 0; SHOT = os.environ.get('SHOT')
shutil.copytree(D + '/../docs', T, dirs_exist_ok=True)
rd = lambda p: open(D + '/' + p, encoding='utf8').read(); js = lambda s: json.dumps(s, ensure_ascii=False).replace('</', '<\\/')
seed = '''
const F=['สามเณรกล้า','สามเณรขวัญ','สามเณรคำ','พระจันทร์','สามเณรชัย','สามเณรดี'],N=['ใจดี','มีสุข','รักเรียน','กล้าหาญ','ยิ้มแย้ม','ทองดี'],SB=['ท','ค','ว','ส','อ','พ','ศ','ง','บ'],O=[['RecordID','FileID','StudentID','FirstName','LastName','Class','Year','Term','GradesJSON','HasIssue']];
const V=['4','3.5','3','2.5','2','1.5','1'];let id=0;for(let i=0;i<54;i++){const lv=i%6+1,rm=i%9<5?1:2;for(let k=0;k<Math.min(lv,3)+(lv>3?lv-3:0);k++){const y=2569-k,l=lv-k;if(l<1)break;for(const t of [1,2]){const blank=y===2569&&t===2;const g=SB.map((s,j)=>({s:' '+s+' '+(l<4?2:3)+((l-1)%3+1)+'10'+t,c:j%3?1:1.5,g:blank?'':(i*7+j*3+k+t)%23===0?'ร':V[(i+j*2+k)%7]}));if(i%8===0&&k===0&&t===1)Object.assign(g[1],{g:'2',g_orig:'ร'});O.push(['r'+id++,'f',String(66000001+i),F[i%6],N[(i>>1)%6]+'ที่'+(i+1),'ม.'+l+'/'+rm,String(y),String(t),JSON.stringify(g),'No']);}}}
const U={a:{key:'1',name:'พระแอดมิน ทดสอบ',role:'admin'},b:{key:'2',name:'นางวิชาการ ใจงาม',role:'teacher'},c:{key:'3',name:'นายครู ทั่วไป',role:'teacher'}};
if(window.PARK){const up=(id,y,t,v)=>O.forEach(r=>{if(r[2]==id&&r[6]==y&&r[7]==t)r[8]=JSON.stringify(JSON.parse(r[8]).map(q=>({...q,g:v})))});for(const t of [1,2]){up('66000004',2569,t,'มส');up('66000013',2569,t,'ร')}const z=O.find(r=>r[2]=='66000010'&&r[6]==2569&&r[7]==1).slice();z[0]='dup';z[3]='พระต่างองค์';z[5]='ม.1/1';O.push(z)}
const old={GradesDB:O,EditLogs:[['Timestamp','StudentID','StudentName','LogDetail'],['2026-05-26 10:00:00','66000001','x','เทอม 1/2568 เปลี่ยน']],UploadedFiles:[['FileID','FileName','Class','Year','UploadDate']],mod:1};
const g=makeGas({'สิทธิ์':[['ชื่อ',''],['นางวิชาการ ใจงาม','']]},p=>({ok:true,me:U[p.sess[0]]||null}),old);'''
shim = '<script>' + rd('mock.js') + '{' + seed + 'const A=loadGas(' + js(rd('../apps-script/Grades.gs')) + ''',g.env);A.setup();window.G=g;window.print=()=>{window.P=(window.P||0)+1};
window.fetch=(u,o)=>new Promise(ok=>setTimeout(()=>ok({json:async()=>JSON.parse(A.doPost({postData:{contents:o.body}}))}),40));}</script>'''
h = open(T + '/index.html', encoding='utf8').read(); h = re.sub(r"const API = '[^']*'", "const API = 'x'", h).replace('<body>', '<body>' + shim, 1); open(T + '/index.html', 'w', encoding='utf8').write(h)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 8792), functools.partial(Q, directory=T)); threading.Thread(target=s.serve_forever, daemon=True).start()
def ok(n, c, x=''):
    global bad; bad += not c; print(('✓ ' if c else '✗ ') + n + ('' if c else ' → ' + str(x)))
# ไฟล์ SGS จำลอง (ม.1/1 ปี 2569) สร้างด้วยตัวเขียน xls จริง
gen = r'''const X=require(process.argv[2]);const S=['ท','ค','ว','ส','อ','พ','ศ','ง','บ'];const wb=X.utils.book_new();const F=['สามเณรกล้า','สามเณรขวัญ','สามเณรคำ','พระจันทร์','สามเณรชัย','สามเณรดี'],N=['ใจดี','มีสุข','รักเรียน','กล้าหาญ','ยิ้มแย้ม','ทองดี'];
for(const t of [1,2]){const a=[['แบบรายงานระดับผลการเรียนระดับมัธยมศึกษาตอนต้น'],['ภาคเรียนที่ '+t+'     ปีการศึกษา  2569'],['โรงเรียน'],['ชั้นมัธยมศึกษาปีที่ 1/1   อาจารย์ที่ปรึกษา'],[],['ที่','รหัส'],['','ประจำตัว'],['','','รหัสสาระการเรียนรู้','',...S.map(s=>' '+s+' 2110'+t)],['','','จำนวนหน่วยกิต','',...S.map((_,j)=>j%3?1:1.5)]];let n=0;for(let i=0;i<54;i+=6){if(i%9>=5)continue;a.push([++n,66000001+i,F[i%6],N[(i>>1)%6]+'ที่'+(i+1),...S.map((_,j)=>t===1&&i===0&&j===1?'ร':t===1&&i===0&&j===2?1:t===2?(j===0?0:3):'')]);}a.push([++n,'','สามเณรไร้รหัส','ทดสอบ',...S.map(()=>2)]);X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(a),'1.1(เทอม '+t+')');if(t===1)X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet([['แบบรายงานจำนวนชั่วโมงเรียน']]),'เวลาเรียน');}
require('fs').writeFileSync(process.argv[3],X.write(wb,{type:'buffer',bookType:'biff8'}));'''
open(T + '/gen.js', 'w').write(gen); XL = T + '/เกรดม.1.1.xls'; subprocess.run(['node', T + '/gen.js', T + '/xlsx.full.min.js', XL], check=True)
with sync_playwright() as p:
    b = p.chromium.launch(); U = 'http://127.0.0.1:8792/'
    def shot(pg, n):
        if SHOT: pg.screenshot(path=f'{SHOT}/{n}.png')
    def page(who, w=390, hh=844, hash='#find'):
        c = b.new_context(viewport={'width': w, 'height': hh}); pg = c.new_page(); pg.err = []; pg.on('pageerror', lambda e: pg.err.append(str(e))); pg.on('dialog', lambda d: d.accept())
        if who: pg.add_init_script(f"localStorage.setItem('nfc_sess','{who}'.repeat(48))")
        pg.goto(U + hash); return pg
    wide = lambda pg: pg.evaluate('document.documentElement.scrollWidth-innerWidth') > 0
    pg = page(''); ok('ยังไม่ล็อกอิน เห็นปุ่ม LINE ไปล็อกอินแล้วกลับ', 'next=grades' in pg.get_attribute('#li', 'href')); shot(pg, 'login')
    for w in (360, 390, 768, 1024, 1366):
        for who, n in (('a', 5), ('b', 5), ('c', 3)):
            pg = page(who, w); pg.wait_for_selector('.st'); P = pg.evaluate("[...new Set([...document.querySelectorAll('#tabs [data-go]')].map(x=>x.dataset.go))]"); over = []
            for z in P:
                pg.evaluate("n=>document.querySelector(`#tabs [data-go=\"${n}\"]`).click()", z); pg.wait_for_timeout(130)
                if wide(pg): over.append(z)
                if who == 'a' and w in (390, 1366): shot(pg, f'{z}-{w}')
            if n == 5:
                for z in ('iss', 'sys'):
                    pg.click(f'[data-tb={z}]'); pg.wait_for_timeout(130); over += [z] if wide(pg) else []
            ok(f'{w}px สิทธิ์ {who}: {len(P)} หน้า ไม่ล้นจอ', not pg.err and not over and len(P) == n, (pg.err, over, P)); pg.context.close()
    pg = page('c'); pg.wait_for_selector('.st'); pg.fill('#q', '66000009'); pg.wait_for_function("document.querySelectorAll('.st').length===1"); pg.click('.st'); pg.wait_for_selector('.tc'); shot(pg, 'student-390')
    ok('ครูเปิดดูได้ แต่แก้ไม่ได้', pg.locator('.tc').count() >= 1 and pg.locator('.ed').count() == 0); ok('หน้าต่างผลการเรียนไม่ล้นจอ', pg.evaluate("dlg.scrollWidth<=dlg.clientWidth"), ''); ok('ผลแก้แสดงคู่ค่าเดิม', pg.locator('.gn').first.inner_text() == '2')
    pg.click('#pr'); pg.wait_for_timeout(200); ok('พิมพ์ได้และลง Log', pg.evaluate("window.P===1 && G.S['Log การดู'].d.some(r=>r[2]==='พิมพ์ผลการเรียน')"))
    pg.emulate_media(media='print'); pg.pdf(path=T + '/p.pdf', prefer_css_page_size=True); n = open(T + '/p.pdf', 'rb').read().count(b'/Type /Page\n'); ok('พิมพ์รายบุคคลพอดี 1 หน้า', n == 1, n)
    if SHOT: shutil.copy(T + '/p.pdf', SHOT + '/print.pdf')
    for nt, ns, want in ((5, 15, 1), (6, 15, 1), (6, 19, 1), (6, 24, 1), (12, 19, 2)):   # ข้อมูลจริงมากสุด 19 วิชา/เทอม
        pg.emulate_media(media='screen'); pg.click('[data-x0]')
        pg.evaluate("""([t,n])=>{window.F0=window.F0||window.fetch;window.fetch=async(u,o)=>{const j=await(await F0(u,o)).json();if(JSON.parse(o.body).action==='student'&&j.rows){const b=j.rows[0];j.rows=Array.from({length:t},(_,i)=>({...b,y:String(2567+(i>>1)),t:String(1+i%2),g:Array.from({length:n},(_,k)=>({...b.g[0],s:'ท'+(21101+k),g:k%3?'4':'ร',o:k%7?null:'ร'}))}))}return{json:async()=>j}}}""", [nt, ns])
        pg.click('.st >> nth=0'); pg.wait_for_selector('dialog .tc'); pg.click('#pr'); pg.emulate_media(media='print')
        pg.wait_for_timeout(120); pg.pdf(path=f'{T}/p{nt}-{ns}.pdf', prefer_css_page_size=True); n = open(f'{T}/p{nt}-{ns}.pdf', 'rb').read().count(b'/Type /Page\n'); pg.set_viewport_size({'width': 710, 'height': 1039}); cut = pg.evaluate("[...document.querySelectorAll('#paper td,#paper th')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.textContent).slice(0,3)"); pg.set_viewport_size({'width': 390, 'height': 844}); ok(f'พิมพ์ {nt} เทอม เทอมละ {ns} วิชา = {want} หน้า ตัวหนังสือไม่ล้นช่อง', n == want and not cut, (n, cut))
        if SHOT: shutil.copy(f'{T}/p{nt}-{ns}.pdf', f'{SHOT}/print-{nt}-{ns}.pdf')
    pg = page('c'); pg.wait_for_selector('.st'); pg.click('#bnav [data-go=track]'); pg.click('#tg'); pg.wait_for_selector('.tk, .empty'); pg.click('.tk summary'); shot(pg, 'track2-390'); ok('รายงานติดตาม', pg.locator('.tk').count() > 0 and not pg.err, pg.err); pg.click('#tp'); pg.wait_for_timeout(120); ok('พิมพ์รายงานติดตาม', pg.evaluate("document.querySelectorAll('#paper tr').length") > 1)
    # สีกราฟ: ค้าง = ส้มอิฐ ทุกหน้า · แท่งยาวเท่ากันทุกแถว
    pg = page('a', 1400); pg.add_init_script("localStorage.setItem('gr_view','split')"); pg.reload(); pg.wait_for_selector('#pane .br .bt .b'); ok('กราฟแยกตามห้อง: ค้างสีส้มอิฐ แท่งยาวเท่ากัน มี %', pg.evaluate("getComputedStyle(document.querySelector('#pane .bt .b')).backgroundColor") == 'rgb(217, 104, 43)' and pg.evaluate("new Set([...document.querySelectorAll('#pane .bt')].map(x=>Math.round(x.offsetWidth))).size") == 1 and '%' in pg.inner_text('#pane .br')); pg.context.close()
    # มุมมองครู + แถบบน
    for w in (390, 1366):
        pg = page('a', w, hash='#adm'); pg.wait_for_selector('#as:not([hidden])'); n0 = pg.locator('#tabs button').count(); pg.click('#as'); pg.wait_for_timeout(250); shot(pg, f'as-{w}')
        ok(f'{w}px มุมมองครู: เหลือ 3 เมนู ไม่มีกล่องแก้ไข บอกชัดว่ากำลังดูแบบครู', n0 == 5 and pg.locator('#tabs button').count() == 3 and pg.locator('#asb').is_visible() and '· ครู' in pg.inner_text('#me') and pg.locator('.hzit').count() == 0 and not wide(pg)); pg.evaluate("go('find')"); pg.click('.st >> nth=0'); pg.wait_for_selector('.tc'); ok(f'{w}px มุมมองครู แก้เกรดไม่ได้', pg.locator('.ed').count() == 0)
        if w == 390: pg.click('[data-x0]')
        pg.click('#asx'); pg.wait_for_timeout(200); ok(f'{w}px กลับเป็นแอดมินได้', pg.locator('#tabs button').count() == 5 and not pg.locator('#asb').is_visible() and not pg.err, pg.err); pg.context.close()
    pg = page('c'); pg.wait_for_selector('.st'); ok('ครูไม่เห็นปุ่มสลับมุมมอง มีปุ่มสลับงาน', not pg.locator('#as').is_visible() and pg.locator('#ttLink').is_visible())
    # หน้าแรก
    ok('เปิดเว็บมาเจอหน้าแรก', (lambda q: (q.wait_for_selector('.hzmap'), q.locator('#tabs button').first.inner_text() == 'หน้าแรก')[1])(page('c', hash='')))
    for w in (360, 390, 768, 1024, 1366, 1536):
        for who in ('b', 'c'):
            q = page(who, w, 864, hash=''); q.wait_for_selector('.hzmap')
            if who == 'b': q.wait_for_selector('.hzv5')
            shot(q, f'h-{who}-{w}'); e1 = wide(q); q.click('[data-rm="ม.1/1"]'); q.wait_for_selector('.hzd'); shot(q, f'h-room-{who}-{w}')
            n = q.locator('.hzd button').count(); cut = q.evaluate("[...document.querySelectorAll('.hzc,.hzv,.hzit,.hzin,.hzk')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.innerText)")
            ok(f'หน้าแรก {w}px {who}: ไม่ล้นจอ กดห้องเป็นจุด', n == 6 and not e1 and not wide(q) and not cut and not q.err, (n, e1, cut, q.err))
            if who == 'c': ok('ครูทั่วไปไม่เห็นวิชาที่ติดและรายการแก้ไข', q.locator('.hzv, .hzx').count() == 0)
            if w == 1366 and who == 'b':
                q.click('.hzd button >> nth=0'); q.wait_for_selector('dialog .tc'); ok('กดจุดเปิดผลการเรียนรูปนั้น', q.evaluate('dlg.open')); q.click('[data-x0]')
                q.click('.hzsp [data-rm] >> nth=0'); ok('ไปห้องถัดไป', q.inner_text('.hzrh h2') == 'ม.1/2'); q.click('.hzrh > [data-rm=""]'); q.wait_for_selector('.hzmap')
                n = int(q.locator('.hzk b').nth(1).inner_text()); q.click('.hzk >> nth=1'); q.wait_for_selector('.hzset'); ok('กดกลุ่มแล้วได้รายชื่อครบ', q.inner_text('.ps h2').startswith(f'{n} '), q.inner_text('.ps h2')); q.click('#clrs'); ok('ดูทั้งหมดล้างกลุ่ม', q.locator('.hzset').count() == 0 and q.inner_text('.ps h2').startswith('54 '))
                q.click('#tabs [data-go=dash]'); q.wait_for_selector('.hzv5'); q.click('.hzv5 >> nth=1'); t = q.locator('.hzjr .hzv:not([disabled])').first; n = t.locator('.muted').inner_text().split(' ')[0]; t.click(); q.wait_for_selector('.hzset'); ok('กดวิชาแล้วห้อง ได้รายชื่อที่ติด', q.inner_text('.ps h2').startswith(n + ' '))
                q.click('#tabs [data-go=dash]'); q.wait_for_selector('.hzit'); q.click('[data-op=ten], [data-op=end]'); ok('กางรายการติดตามได้', q.locator('.hzib .hzin').count() > 0 and not q.err, q.err)
            q.context.close()
    pg.click('#bnav [data-go=dash]'); pg.click('[data-rm="ม.1/1"]'); pg.click('.hzrh [data-c]'); ok('จากหน้าแรกไปตารางห้องนั้น', pg.input_value('#fc') == 'ม.1/1' and pg.locator('.st').count() > 0)
    # จอคอม: สองแบบ
    pg = page('b', 1536, 864); pg.wait_for_selector('.sp .st'); shot(pg, 'd-split0'); ok('คอม: เปิดมาเป็นแบบทีละรูป มีสรุปด้านขวา', 'สรุปรายชื่อ' in pg.inner_text('#pane'))
    pg.click('.ps .st >> nth=2'); pg.wait_for_selector('#pane .tc'); shot(pg, 'd-split'); n1 = pg.inner_text('#pane h2'); ok('กดชื่อ เกรดขึ้นฝั่งขวา ไม่เปิดหน้าต่าง', not pg.evaluate('dlg.open') and pg.locator('.ps .st.on').count() == 1 and n1 in pg.inner_text('.ps .st.on'))
    pg.evaluate("(()=>{const f=window.fetch;let k=0;window.fetch=(u,o)=>{const w=o.body.includes('\"student\"')&&k++===0?700:20;return new Promise(r=>setTimeout(r,w)).then(()=>f(u,o))}})()"); pg.click('.ps .st >> nth=4'); pg.click('.ps .st >> nth=5'); pg.wait_for_timeout(1100); ok('กดเร็วสองชื่อ แสดงคนที่กดล่าสุด', pg.inner_text('#pane h2') == pg.inner_text('.ps .st >> nth=5').split('\n')[0], pg.inner_text('#pane h2'))
    pg.evaluate("document.querySelector('.ps').scrollTop=300"); pg.click('#pane .ed >> nth=0'); pg.wait_for_selector('.gs'); pg.click('.gs button:not([disabled]) >> nth=1'); pg.click('#sv'); pg.wait_for_selector('text=บันทึกแล้ว'); pg.wait_for_timeout(500); ok('แก้เกรดในแบบทีละรูป: ปิดหน้าต่าง อยู่คนเดิม รายชื่อไม่เด้งขึ้นบน', not pg.evaluate('dlg.open') and pg.locator('#pane .tc').count() > 0 and pg.evaluate("document.querySelector('.ps').scrollTop") == 300 and not pg.err, (pg.evaluate("document.querySelector('.ps').scrollTop"), pg.err))
    pg.click('[data-v2=table]'); pg.wait_for_selector('.tt tbody tr'); shot(pg, 'd-table'); ok('สลับเป็นแบบทั้งห้อง', pg.locator('.sp').count() == 0 and pg.locator('.tt tbody tr').count() == 40 and not wide(pg)); pg.click('[data-o=g]'); v = pg.evaluate("[...document.querySelectorAll('.tt .gp')].slice(0,5).map(x=>+x.textContent)"); ok('กดหัวคอลัมน์แล้วเรียง', v == sorted(v, reverse=True), v)
    pg.click('.tt tbody tr >> nth=1'); pg.wait_for_selector('dialog .tc'); shot(pg, 'd-dialog'); ok('กดแถวเปิดผลการเรียน', pg.evaluate("dlg.open && dlg.scrollWidth<=dlg.clientWidth")); pg.click('[data-x0]'); pg.click('#pl'); pg.wait_for_timeout(120); ok('พิมพ์รายชื่อ ครบทุกคน', pg.evaluate("document.querySelectorAll('#paper tr').length") == 55, pg.evaluate("document.querySelectorAll('#paper tr').length"))
    pg.reload(); pg.wait_for_selector('.tt tbody tr'); ok('จำแบบที่เลือกไว้', True)
    ws = []
    for c0 in ('', 'ม.1', 'ม.2/1', 'ม.3', 'ม.6'):
        pg.select_option('#fc', c0); pg.wait_for_timeout(80); ws.append(pg.evaluate("[...document.querySelectorAll('.tt th')].map(x=>Math.round(x.getBoundingClientRect().left)).join()+'|'+[...document.querySelectorAll('.tt th.vb')].slice(0,6).map(x=>x.textContent).join()"))
    ok('เปลี่ยนห้องแล้วคอลัมน์อยู่ที่เดิมทุกช่อง', len(set(ws)) == 1, ws); pg.select_option('#fc', '')
    # พักการเรียน + รหัสซ้ำ
    for w in (1366, 1536):
        q = page('b', w, 864); q.add_init_script("window.PARK=1;localStorage.setItem('gr_view','table')"); q.reload(); q.wait_for_selector('.tt tbody tr'); q.select_option('#fc', 'ม.4'); q.wait_for_timeout(120); cut0 = q.evaluate("[...document.querySelectorAll('.tt td:not(.l)')].filter(x=>x.scrollWidth>x.clientWidth).length"); q.select_option('#fc', 'ม.5'); q.wait_for_timeout(80); cut0 += q.evaluate("[...document.querySelectorAll('.tt th')].filter(x=>x.scrollWidth>x.clientWidth).length"); q.select_option('#fc', 'ม.4'); q.wait_for_timeout(80); shot(q, f'd-park-{w}')
        cut = q.evaluate("[...document.querySelectorAll('.tt th,.tt td,.tt .tag')].filter(x=>{const c=x.closest('th,td');return c.scrollWidth>c.clientWidth+1}).map(x=>x.textContent)")
        ok(f'{w}px ป้ายพัก รหัสซ้ำ และหัวตารางไม่โดนตัด', q.locator('tr.pk').count() == 1 and q.locator('.tt .tag.y').count() == 1 and not cut and not cut0 and not wide(q) and not q.err, (cut, cut0, q.err))
    q.click('tr.pk'); q.wait_for_selector('dialog .tc'); shot(q, 'd-park-dlg'); ok('หน้าผู้พัก มีข้อความบอก', 'สันนิษฐานว่าพักการเรียนตั้งแต่เทอม 1/2569' in q.inner_text('dialog')); q.context.close()
    for z in ('dash', 'track', 'imp', 'adm'):
        pg.click(f'#tabs [data-go={z}]'); pg.wait_for_timeout(250)
        if z == 'track': pg.click('#tg'); pg.wait_for_selector('.tt')
        shot(pg, 'd-' + z); ok(f'คอม หน้า {z} ไม่ล้น', not wide(pg) and not pg.err, pg.err)
    pg.click('[data-tb=iss]'); pg.wait_for_timeout(200); shot(pg, 'd-iss'); pg.set_viewport_size({'width': 390, 'height': 844}); pg.click('#bnav [data-go=find]'); pg.wait_for_timeout(150); ok('ย่อเป็นมือถือ กลับเป็นรายการแบบมือถือ', pg.locator('.card .st').count() > 0 and pg.locator('.tt').count() == 0 and not wide(pg))
    # นำเข้า
    pg = page('b', hash='#imp'); pg.wait_for_selector('#xl'); pg.evaluate("document.querySelector('#xl').k=2"); pg.wait_for_function("document.querySelector('#hs').innerText.includes('ยังไม่มี')"); ok('ช่องเลือกไฟล์ไม่ถูกสร้างใหม่ตอนประวัติโหลด', pg.evaluate("document.querySelector('#xl').k===2")); before = pg.evaluate("JSON.stringify(G.old.GradesDB)"); pg.set_input_files('#xl', XL); pg.wait_for_selector('.fc h3'); t = pg.inner_text('.fc'); shot(pg, 'import-390')
    ok('อ่านห้องและปีจากไฟล์เอง + คงผลที่แก้ + กันคนไม่มีรหัส', 'ม.1/1 ปี 2569' in t and 'คงผลที่แก้ในเว็บ 1' in t and 'ไม่นำเข้า 2' in t and 'ให้ตัดสิน 1' in t, t)
    ok('โหลดประวัติเสร็จ ช่องเลือกไฟล์เป็นตัวเดิม', pg.evaluate("(async()=>{const x=document.querySelector('#xl');x.k=1;for(let i=0;i<8;i++)await new Promise(r=>setTimeout(r,60));return document.querySelector('#xl').k===1})()"))
    pg.click('#go'); pg.wait_for_selector('text=บันทึกแล้ว'); g0 = "JSON.parse(G.S.GradesDB.d.find(r=>r[2]==='66000001'&&r[6]==='2569'&&r[7]==='%s')[8])[%d]"
    ok('บันทึก: เทอม 2 เข้า เกรด 0 ไม่หาย เทอม 1 ที่แก้ไว้ยังอยู่', pg.evaluate(g0 % (2, 0))['g'] == '0' and pg.evaluate(g0 % (1, 1))['g'] == '2', pg.evaluate(g0 % (2, 0))); ok('ชีตเว็บเดิมไม่เปลี่ยน', pg.evaluate("JSON.stringify(G.old.GradesDB)") == before)
    pg.wait_for_timeout(300); pg.set_input_files('#xl', XL); pg.wait_for_selector('.fc h3'); pg.wait_for_timeout(100); ok('อัปซ้ำ เหลือแค่ข้อที่เลือกคงไว้', 'เกรดใหม่' not in pg.inner_text('.fc'), pg.inner_text('.fc')); pg.click('#clr'); pg.click('[data-u]'); pg.wait_for_selector('text=ย้อนแล้ว'); pg.wait_for_timeout(200); ok('ย้อนจากหน้าเว็บ', pg.evaluate(g0 % (2, 0))['g'] == '', pg.evaluate(g0 % (2, 0)))
    # แก้เกรด
    pg.click('#bnav [data-go=find]'); pg.fill('#q', '66000001'); pg.wait_for_function("document.querySelectorAll('.st').length===1"); pg.click('.st'); pg.wait_for_selector('.ed'); pg.click('.ed >> nth=0'); shot(pg, 'edit-390'); pg.click('.gs [data-v="4"]:not([disabled]), .gs [data-v="3"]'); pg.click('#sv'); pg.wait_for_selector('text=บันทึกแล้ว'); ok('แก้เกรดจากหน้าเว็บและลง Log', pg.evaluate("G.S['Log การแก้ไข'].d.some(r=>r[2]==='แก้เกรด'&&r[1]==='นางวิชาการ ใจงาม')") and not pg.err, pg.err)
    pg.click('[data-x0]'); pg.click('#bnav [data-go=adm]'); pg.wait_for_selector('.lg'); ok('ดูประวัติ', 'แก้เกรด' in pg.inner_text('#app')); pg.click('[data-tb=sys]'); ok('หัวหน้าฝ่ายไม่เห็นปุ่มล้างผลทดสอบ', pg.locator('#rst').count() == 0 and pg.locator('#syn').count() == 1)
    pg = page('a', hash='#adm'); pg.wait_for_selector('.seg'); pg.click('[data-tb=sys]'); pg.click('#rst'); pg.wait_for_selector('text=ล้างผลทดสอบแล้ว'); ok('แอดมินล้างผลทดสอบ', not pg.err, pg.err)
    pg.evaluate("(()=>{const r=G.old.GradesDB[1],x=JSON.parse(r[8]);x[0].g='1';r[8]=JSON.stringify(x);G.old.mod=9})()"); pg.click('#syn'); pg.wait_for_selector('text=เปลี่ยน 1 แถว'); ok('แก้ในเว็บเดิม แล้วกดดึง เว็บใหม่ตาม', True)
    b.close()
s.shutdown(); sys.exit(1 if bad else 0)
