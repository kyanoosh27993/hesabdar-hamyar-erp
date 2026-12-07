#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
استخراج یادداشت‌های ریلیز از CHANGELOG — برای GitHub Release
(الگوی RELEASE_WORKFLOW بند ۳: یادداشت‌های اتوکشیده از CHANGELOG.md)

استفاده: python3 scripts/build_release_notes.py <نسخه_جاری> <تگ_قبلی|none>
خروجی روی stdout چاپ می‌شود.

منطق: تمام بخش‌های CHANGELOG با نسخه‌ای بزرگ‌تر از «نسخه تگ قبلی»
(از آخرین ریلیز تا نسخه جاری) — به ترتیب حضور در CHANGELOG —
و اگر هیچ تگ قبلی نبود، کل بخش‌های موجود.
"""
import re
import sys
from functools import cmp_to_key
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHANGELOG = ROOT / "CHANGELOG.md"

HEADER_RE = re.compile(r"^##\s*\[(\d+\.\d+\.\d+)\]\s*—\s*(.+)$", re.M)


def version_tuple(v: str):
    return tuple(int(x) for x in v.split("."))


def cmp_version(a: str, b: str) -> int:
    ta, tb = version_tuple(a), version_tuple(b)
    return (ta > tb) - (ta < tb)


def sections(text: str):
    """فهرست (نسخه، سرتیتر کامل، بدنه) به ترتیب حضور در فایل"""
    matches = list(HEADER_RE.finditer(text))
    out = []
    for i, m in enumerate(matches):
        start = m.start()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        out.append((m.group(1), m.group(0), text[m.end():end].strip()))
    return out


def main() -> None:
    if len(sys.argv) != 3:
        print("✗ یادداشت ریلیز: آرگومان‌ها ناکامل است (نسخه جاری، تگ قبلی یا none).")
        sys.exit(1)
    current, prev_tag = sys.argv[1], sys.argv[2]

    text = CHANGELOG.read_text(encoding="utf-8")
    all_sections = sections(text)

    if prev_tag == "none":
        floor = None
    else:
        floor = prev_tag.lstrip("v")
        if cmp_version(current, floor) <= 0:
            print(f"✗ یادداشت ریلیز: نسخه جاری {current} باید از تگ قبلی {floor} بزرگ‌تر باشد.")
            sys.exit(1)

    chosen = [
        s for s in all_sections
        if floor is None or cmp_version(s[0], floor) > 0
    ]
    if not chosen:
        print(f"✗ یادداشت ریلیز: هیچ بخشی از CHANGELOG برای نسخه‌های پس از {floor} یافت نشد.")
        sys.exit(1)

    top_version = max(chosen, key=cmp_to_key(lambda a, b: cmp_version(a[0], b[0])))[0]
    if cmp_version(top_version, current) < 0:
        print(f"✗ یادداشت ریلیز: بخش CHANGELOG نسخه جاری {current} یافت نشد (بالاترین بخش: {top_version}).")
        sys.exit(1)

    lines = [
        f"آرشیو کامل سورس پروژه «حسابدار همیار ERP» — نسخه {current}",
        "",
        "ساخته‌شده از `git archive` روی تگ؛ شامل کل درخت ردیابی‌شده مخزن (سورس، اسناد، قوانین، پلن‌ها، ADRها، اسکرین‌شات‌های دو تم، workflowهای CI).",
        "مستثنی‌ها (عمداً): `.git`، `node_modules`، `dist` — و بدون هرگونه فایل حاوی توکن (اسکن ماشینی پیش از انتشار).",
        "",
        "## تغییرات از ریلیز قبلی",
        "",
    ]
    for ver, header, body in chosen:
        lines.append(header)
        lines.append("")
        lines.append(body)
        lines.append("")
    print("\n".join(lines).rstrip() + "\n")


if __name__ == "__main__":
    main()
