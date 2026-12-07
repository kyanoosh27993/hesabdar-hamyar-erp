// حسابدار همیار ERP — هسته تبدیل تقویم (ADR-006/DEC-06؛ DESIGN_SYSTEM بخش ۹.۲)
// پورت الگوریتم استاندارد جلالی (jalaali) — تبدیل فقط در همین سرویس مرکزی؛ هیچ ماژولی تبدیل مستقل ندارد.
// این فایل استثنای مستند گارد Shamsi است (لایه تبدیل، نه فرمت‌گذاری نمایشی UI).

const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178]

const div = (a: number, b: number): number => Math.trunc(a / b)
const mod = (a: number, b: number): number => a - Math.trunc(a / b) * b

export interface JDate { jy: number; jm: number; jd: number }
export interface GDate { gy: number; gm: number; gd: number }

function jalCal(jy: number): { leap: number; gy: number; march: number; jump: number } {
  let leapJ = -14
  let jp = BREAKS[0]
  let jump = 0
  const gy = jy + 621
  for (let i = 1; i < BREAKS.length; i++) {
    const jm = BREAKS[i]
    jump = jm - jp
    if (jy < jm) break
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4)
    jp = jm
  }
  let n = jy - jp
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4)
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150
  const march = 20 + leapJ - leapG
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33
  let leap = mod(mod(n + 1, 33) - 1, 4)
  if (leap === -1) leap = 4
  return { leap, gy, march, jump }
}

function g2d(gy: number, gm: number, gd: number): number {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752
  return d
}

function d2g(jdn: number): GDate {
  const j = 4 * jdn + 139361631
  const j2 = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908
  const i = div(mod(j2, 1461), 4) * 5 + 308
  const gd = div(mod(i, 153), 5) + 1
  const gm = mod(div(i, 153), 12) + 1
  const gy = div(j2, 1461) - 100100 + div(8 - gm, 6)
  return { gy, gm, gd }
}

/** ژولین روز جلالی → عددی */
export function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy)
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1
}

/** عددی → تاریخ جلالی */
export function d2j(jdn: number): JDate {
  const gy = d2g(jdn).gy
  let jy = gy - 621
  const r = jalCal(jy) // نشانگر leap سال «اصلی» — مبنای شرط +1 برای سال کبیسه قبلی
  const jdn1f = g2d(gy, 3, r.march)
  let k = jdn - jdn1f
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 }
    k -= 186
  } else {
    // سال جلالی قبلی — اگر سال اصلی leap-indicator=1 دارد، سال قبلی کبیسه است
    jy -= 1
    k += 179
    if (r.leap === 1) k += 1
  }
  return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 }
}

/** سال کبیسه جلالی — طبق جدول رسمی الگوریتم (DEC-06: FLG_ALGORITHMIC تا رسیدن داده رسمی) */
export function isJalaliLeap(jy: number): boolean {
  return jalCal(jy).leap === 0
}

/** طول ماه جلالی */
export function jalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31
  if (jm <= 11) return 30
  return isJalaliLeap(jy) ? 30 : 29
}

export function isValidJalali(jy: number, jm: number, jd: number): boolean {
  return jy >= 1 && jm >= 1 && jm <= 12 && jd >= 1 && jd <= jalaliMonthLength(jy, jm)
}

/** جلالی → میلادی */
export function jalaliToGregorian(jy: number, jm: number, jd: number): GDate {
  return d2g(j2d(jy, jm, jd))
}

/** میلادی → جلالی */
export function gregorianToJalali(gy: number, gm: number, gd: number): JDate {
  return d2j(g2d(gy, gm, gd))
}
