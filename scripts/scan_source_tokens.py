#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
اسکن توکن و نشانه‌های محرمانه روی محتوای بسته ZIP سورس — گیت پیش از انتشار ریلیز
(مطابق REPO_AUDIT پیوست «بسته سورس کامل ZIP»: هیچ فایل حاوی توکن وارد بسته نمی‌شود)

استفاده: python3 scripts/scan_source_tokens.py <file.zip>

قواعد:
  - الگوهای نشانه‌های شناخته‌شده (GitHub PAT/PAT fine-grained/OAuth، AWS، Slack، OpenAI، کلید خصوصی)
  - فایل سریال صاحب برنامه (sn.txt) و فایل‌های .env واقعی هرگز نباید در بسته باشند
خروجی: صفر = سبز (صفر نشانه واقعی)؛ غیرصفر = قرمز و انتشار متوقف
مهم: هنگام گزارش، فقط نام فایل و نام الگو چاپ می‌شود — خودِ نشانه هرگز چاپ نمی‌شود.
"""
import re
import sys
import zipfile
from pathlib import Path

PATTERNS = [
    ("github-classic-pat", re.compile(r"ghp_[A-Za-z0-9]{36}")),
    ("github-finegrained-pat", re.compile(r"github_pat_[A-Za-z0-9_]{22,}")),
    ("github-oauth", re.compile(r"gh(?:o|u|s|r)_[A-Za-z0-9]{36}")),
    ("aws-access-key", re.compile(r"AKIA[0-9A-Z]{16}")),
    ("slack-token", re.compile(r"xox[baprs]-[A-Za-z0-9-]{10,}")),
    ("openai-style-key", re.compile(r"sk-[A-Za-z0-9]{20,}")),
    ("private-key-block", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |PGP |DSA )?PRIVATE KEY-----")),
]

FORBIDDEN_FILES = {"sn.txt"}
FORBIDDEN_SUFFIXES = {".env"}

TEXT_SUFFIXES = {
    ".py", ".ts", ".tsx", ".js", ".jsx", ".json", ".md", ".yml", ".yaml",
    ".css", ".html", ".sh", ".txt", ".xml", ".svg", ".gitignore", ".gitattributes",
    ".npmrc", ".cfg", ".ini", ".toml", ".lock", "",
}


def main() -> None:
    if len(sys.argv) != 2:
        print("✗ اسکن توکن: مسیر فایل ZIP داده نشد.")
        sys.exit(1)
    zip_path = Path(sys.argv[1])
    if not zip_path.exists():
        print(f"✗ اسکن توکن: بسته یافت نشد: {zip_path}")
        sys.exit(1)

    findings = []
    scanned = 0
    with zipfile.ZipFile(zip_path) as zf:
        names = zf.namelist()
        for forbidden in FORBIDDEN_FILES:
            hit = [n for n in names if n.rsplit("/", 1)[-1] == forbidden]
            if hit:
                findings.append((hit[0], "فایل سریال صاحب برنامه (sn.txt)"))
        env_hits = [n for n in names if n.rsplit("/", 1)[-1].lower().startswith(".env")]
        for n in env_hits:
            findings.append((n, "فایل .env در بسته"))
        for name in names:
            if name.endswith("/"):
                continue
            suffix = Path(name).suffix.lower()
            if suffix not in TEXT_SUFFIXES:
                continue
            try:
                data = zf.read(name).decode("utf-8", errors="ignore")
            except Exception:
                continue
            scanned += 1
            for label, pattern in PATTERNS:
                if pattern.search(data):
                    findings.append((name, label))

    print(f"اسکن توکن: {scanned} فایل متنی از بسته {zip_path.name} بررسی شد.")
    if findings:
        print(f"✗ گیت ریلیز: {len(findings)} مورد محرمانه در بسته یافت شد — انتشار متوقف (قانون ۱ و ۲):")
        for name, label in findings:
            print(f"   - {label} → {name}")
        sys.exit(1)
    print("✓ اسکن توکن: صفر نشانه واقعی — بسته سبز است.")


if __name__ == "__main__":
    main()
