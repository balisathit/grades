#!/usr/bin/env bash
# ด่านตรวจก่อน push: bash tests/check.sh
cd "$(dirname "$0")/.." || exit 1; f=0
o=$(node tests/test.js 2>&1) && echo "✓ เซิร์ฟเวอร์ $(grep -c '^✓' <<<"$o") ข้อ" || { f=1; grep -v '^✓' <<<"$o"; }
python3 tests/web.py || f=1
o=$(node tests/tt-server.js 2>&1) && echo "✓ เซิร์ฟเวอร์ตารางสอน $(grep -c '^✓' <<<"$o") ข้อ" || { f=1; grep -v '^✓' <<<"$o"; }
o=$(node tests/auto.js 2>&1) && echo "✓ ตัวจัดตารางอัตโนมัติ $(grep -c '^✓' <<<"$o") ข้อ" || { f=1; grep -v '^✓' <<<"$o"; }
python3 tests/tt-web.py || f=1
ls -R | grep -E '\.(xls|xlsx|csv|pdf)$|Backup|สำรอง' && { echo "✗ มีไฟล์ข้อมูลจริง"; f=1; }
grep -rnE '\b[0-9]{8}\b' docs/index.html docs/sgs.js docs/tt/timetable.js docs/tt/print.js docs/tt/sync.js docs/tt/setup.js docs/tt/auto.js docs/tt/auto-ui.js docs/tt/teacher.js docs/tt/index.html apps-script | head -3 | grep . && { echo "✗ พบเลขคล้ายรหัสนักเรียน"; f=1; }
grep -q "TT_API = '';" docs/tt/sync.js; a=$?; grep -q 'TT_ON = false' docs/index.html; [ $a = $? ] || { echo '✗ TT_API กับ TT_ON ไม่ตรงกัน'; f=1; }
v=$(grep -o "TT_VER = '[^']*'" docs/tt/sync.js | cut -d"'" -f2); [ "$(grep -c "\.js?v=$v\"" docs/tt/index.html)" = 7 ] || { echo "✗ เลขรุ่นไฟล์ .js ใน docs/tt/index.html ไม่ตรง TT_VER (เบราว์เซอร์จะใช้ไฟล์เก่าที่จำไว้)"; f=1; }
[ $f = 0 ] && echo "ผ่าน push ได้" || echo "ไม่ผ่าน ห้าม push"; exit $f
