#!/usr/bin/env bash
# ساخت بسته ZIP سورس کامل از git archive روی تگ — مطابق REPO_AUDIT پیوست ZIP و RELEASE_WORKFLOW بند ۱
# استفاده: bash scripts/make_source_zip.sh <tag> <output.zip>
#  - فقط فایل‌های ردیابی‌شده مخزن (git archive خودکار .git/node_modules/dist را کنار می‌گذارد)
#  - ریشه استخراج: hesabdar-hamyar-erp-vX.Y.Z/
set -euo pipefail

TAG="${1:?تگ داده نشد}"
OUT="${2:?نام فایل خروجی داده نشد}"
PREFIX="hesabdar-hamyar-erp-${TAG#v}/"

git archive --format=zip --prefix="$PREFIX" "$TAG" -o "$OUT"

SIZE=$(du -h "$OUT" | cut -f1)
FILES=$(python3 - "$OUT" <<'PY'
import sys, zipfile
print(len(zipfile.ZipFile(sys.argv[1]).namelist()))
PY
)
echo "بسته ساخته شد: $OUT — $FILES فایل — حجم $SIZE — ریشه استخراج $PREFIX"
