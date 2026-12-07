#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
گارد هم‌گامی مستندات «حسابدار همیار ERP» — معادل ERP قانون ۲۱/۲۲ (ADR-017)
بررسی هم‌خوانی نسخه و وضعیت میان چهار نقطه:
  1. بلوک ERP-STATUS در README.md
  2. «نسخه محصول» در PROJECT_STATUS.md
  3. سرتیتر نخست CHANGELOG.md
  4. frontend/package.json
و هم‌خوانی واژگان وضعیت فاز جاری میان PROJECT_STATUS/ROADMAP و بلوک README.
خروجی غیرصفر یعنی ناهم‌خوانی و CI قرمز (قانون ۲۲: ورودی عقب یعنی کار ناتمام).
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

VERSION_RE = re.compile(r"\d+\.\d+\.\d+")


def fail(msg: str) -> None:
    print(f"✗ گارد status-sync: {msg}")
    sys.exit(1)


def read(p: Path) -> str:
    if not p.exists():
        fail(f"فایل یافت نشد: {p}")
    return p.read_text(encoding="utf-8")


def readme_block(text: str) -> str:
    m = re.search(r"ERP-STATUS:BEGIN(.*?)ERP-STATUS:END", text, re.S)
    if not m:
        fail("بلوک ERP-STATUS:BEGIN/END در README.md یافت نشد (قانون ۲۲ نسخه ERP).")
    return m.group(1)


def main() -> None:
    readme = read(ROOT / "README.md")
    status = read(ROOT / "PROJECT_STATUS.md")
    changelog = read(ROOT / "CHANGELOG.md")
    pkg = json.loads(read(ROOT / "frontend" / "package.json"))
    roadmap = read(ROOT / "ROADMAP.md")

    block = readme_block(readme)

    # 1) نسخه‌ها — چهار نقطه باید یکی باشند
    m_readme = VERSION_RE.search(block)
    m_status = re.search(r"\|\s*نسخه محصول\s*\|\s*(\d+\.\d+\.\d+)\s*\|", status)
    m_changelog = re.search(r"^##\s*\[(\d+\.\d+\.\d+)\]", changelog, re.M)
    if not (m_readme and m_status and m_changelog):
        fail("یکی از نقاط نسخه (README/PROJECT_STATUS/CHANGELOG) قابل استخراج نیست.")
    versions = {
        "README(block)": m_readme.group(0),
        "PROJECT_STATUS": m_status.group(1),
        "CHANGELOG": m_changelog.group(1),
        "frontend/package.json": pkg.get("version", ""),
    }
    if len(set(versions.values())) != 1:
        fail(f"ناهم‌خوانی نسخه میان نقاط: {versions}")
    print(f"✓ نسخه هم‌گام: {versions['README(block)']} (۴ نقطه)")

    # 2) واژگان وضعیت فاز جاری (فاز ۳) در PROJECT_STATUS و ROADMAP باید در بلوک README هم باشد
    def phase3_row(text: str) -> str:
        for line in text.splitlines():
            if line.lstrip().startswith("| ۳"):
                return line
        return ""

    words = set()
    for src in (phase3_row(status),):
        words |= set(re.findall(r"\b(?:Not Started|In Progress|Implemented|Tested|Verified|Blocked)\b", src))
    for line in roadmap.splitlines():
        if line.startswith("| وضعیت |"):
            words |= set(re.findall(r"\b(?:Not Started|In Progress|Implemented|Tested|Verified|Blocked)\b", line))
    words.discard("Not Started")  # فازهای آینده در بلوک کوتاه README نیازی نیست
    missing = [w for w in sorted(words) if w not in block]
    if missing:
        fail(f"بلوک README واژگان وضعیت {missing} را ندارد — با PROJECT_STATUS/ROADMAP هم‌گام نیست (بند ۵۸).")
    print(f"✓ واژگان وضعیت هم‌گام: {sorted(words)}")

    # 3) شاهد CI در PROJECT_STATUS باید با الگوی شناسه اجرا باشد
    if not re.search(r"run\s*`?\d{6,}`?\s*=\s*success", status):
        fail("شاهد CI (run = success) در PROJECT_STATUS.md یافت نشد — قانون ۲۱: هیچ وضعیت Tested بدون شاهد.")

    print("✓ گارد status-sync: سبز — README/PROJECT_STATUS/CHANGELOG/package.json هم‌گام‌اند.")


if __name__ == "__main__":
    main()
