#!/usr/bin/env bash
# ด่านตรวจก่อน push: bash tests/check.sh
cd "$(dirname "$0")/.." || exit 1; f=0
o=$(node tests/test.js 2>&1) && echo "✓ เซิร์ฟเวอร์ $(grep -c '^✓' <<<"$o") ข้อ" || { f=1; grep -v '^✓' <<<"$o"; }
python3 tests/web.py || f=1
ls -R | grep -E '\.(xls|xlsx|csv|pdf)$|Backup|สำรอง' && { echo "✗ มีไฟล์ข้อมูลจริง"; f=1; }
grep -rnE '\b[0-9]{8}\b' docs/index.html docs/sgs.js apps-script | head -3 | grep . && { echo "✗ พบเลขคล้ายรหัสนักเรียน"; f=1; }
[ $f = 0 ] && echo "ผ่าน push ได้" || echo "ไม่ผ่าน ห้าม push"; exit $f
