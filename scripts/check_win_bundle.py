#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
گارد اسکریپت‌های بسته نصبی ویندوز (ADR-024 زمینه — ریشه خطای START.bat نسخه 0.6.0)

cmd.exe فایل‌های bat را با کدپیج کنسول و موقعیت بایتی می‌خواند؛ متن غیر-ASCII (فارسی UTF-8)،
خط‌های LF و «chcp 65001» داخل فایل، تجزیه را خراب می‌کند و تکه‌خط‌ها به‌عنوان فرمان اجرا می‌شوند.
این گارد مانع بازگشت این کلاس خطا می‌شود (exit 1 = قرمز در CI ci-backend):
  1. همه بایت‌ها فقط ASCII (بدون BOM)
  2. همه خط‌ها CRLF (بدون LF تنها)
  3. فایل با «@echo off» آغاز شود
  4. هیچ chcp داخل فایل نباشد
  5. کوتیشن‌های دوتایی در هر خط جفت باشند
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def fail(msg: str) -> None:
    print(f"✗ گارد win-bundle: {msg}")
    sys.exit(1)


def main() -> None:
    targets = sorted(
        p for p in (ROOT / "deployment").rglob("*") if p.suffix.lower() in {".bat", ".cmd"}
    )
    if not targets:
        fail("هیچ فایل bat/cmd در deployment/ یافت نشد.")

    for path in targets:
        data = path.read_bytes()
        rel = path.relative_to(ROOT)
        if not data:
            fail(f"{rel}: فایل خالی است.")
        if data.startswith(b"\xef\xbb\xbf"):
            fail(f"{rel}: BOM UTF-8 دارد — bat باید بدون BOM باشد.")
        non_ascii = [i for i, b in enumerate(data) if b > 127]
        if non_ascii:
            line_no = data[: non_ascii[0]].count(b"\n") + 1
            fail(
                f"{rel}: بایت غیر-ASCII (فارسی؟) در خط {line_no} — پیام‌های bat فقط انگلیسی/ASCII باشند."
            )
        lone_lf = data.count(b"\n") - data.count(b"\r\n")
        if lone_lf:
            fail(f"{rel}: {lone_lf} خط LF بدون CR — خط‌ها باید CRLF باشند.")
        if not data.startswith(b"@echo off"):
            fail(f"{rel}: فایل باید با «@echo off» آغاز شود.")
        for line_no, line in enumerate(data.split(b"\r\n"), start=1):
            if b"chcp" in line.lower():
                fail(f"{rel}: خط {line_no}: chcp در bat ممنوع است (خرابی تجزیه cmd).")
            if line.count(b'"') % 2:
                fail(f"{rel}: خط {line_no}: کوتیشن دوتایی نامتوازن.")
        crlf = data.count(b"\r\n")
        print(f"✓ {rel}: ASCII خالص + CRLF + بدون chcp — تمیز ({len(data)} بایت، {crlf} خط)")

    print(f"✓ گارد win-bundle: سبز — {len(targets)} فایل بازرسی شد.")


if __name__ == "__main__":
    main()
