// حسابدار همیار ERP — صفحه مرجع ۳: فرم ثبت سند حسابداری (گام ۹ بند ۶۲؛ بند ۳۷ + بخش ۱۰-۱۱ DESIGN_SYSTEM)
// منطق مالی واقعی (تراز سروری/قطعی/دفاتر) Pending تا فاز ۵ — رفتار UI زنده روی داده نمونه برچسب‌دار.
import { useRef, useState } from 'react'
import { useForm, useFieldArray, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { PageFrame } from '../app/Workspace'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Checkbox } from '../components/ui/Checkbox'
import { Badge } from '../components/ui/Badge'
import { ShamsiDateField } from '../components/ShamsiDateField'
import { AccountPicker } from '../components/AccountPicker'
import { useSessionStore } from '../store/session'
import { moneyFa, parseMoneyInput, displayMoney } from '../lib/money'
import { toFaDigits } from '../lib/digits'
import { DOC_TYPE_LABEL, SAMPLE_DATA_LABEL } from '../lib/labels'
import { todayIso } from '../lib/iso/iso'

const DOC_TYPE_OPTIONS = Object.entries(DOC_TYPE_LABEL).map(([value, label]) => ({ value, label }))

const amountSchema = z
  .string()
  .superRefine((val, ctx) => {
    if (val === '') return // خالی مجاز است — قاعده «فقط یک سمت» جداگانه چک می‌شود
    if (parseMoneyInput(val, 'rial') === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'مبلغ نامعتبر است' })
    }
  })

const rowSchema = z
  .object({
    accountCode: z.string().min(1, 'انتخاب حساب الزامی است'),
    tafsil: z.string(),
    costCenter: z.string(),
    project: z.string(),
    debit: amountSchema,
    credit: amountSchema,
  })
  .superRefine((row, ctx) => {
    const d = parseMoneyInput(row.debit, 'rial') ?? 0
    const c = parseMoneyInput(row.credit, 'rial') ?? 0
    if (d > 0 && c > 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['debit'], message: 'هر ردیف فقط یک سمت بدهکار یا بستانکار دارد' })
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['credit'], message: 'هر ردیف فقط یک سمت بدهکار یا بستانکار دارد' })
    }
    if (d === 0 && c === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['debit'], message: 'مبلغ بدهکار یا بستانکار الزامی است' })
    }
  })

const schema = z.object({
  docDate: z.string().min(1, 'تاریخ سند الزامی است'),
  docType: z.string().min(1, 'نوع سند الزامی است'),
  description: z.string().min(3, 'شرح سند حداقل ۳ نویسه است'),
  rows: z.array(rowSchema).min(1, 'حداقل یک ردیف سند لازم است'),
})

type FormValues = {
  docDate: string
  docType: string
  description: string
  rows: { accountCode: string; tafsil: string; costCenter: string; project: string; debit: string; credit: string }[]
}

const SAMPLE_DOC_NO = 1601
const SAMPLE_FISCAL_YEAR = '۱۴۰۵'
const SAMPLE_REGISTRAR = 'کاربر نمونه'

const emptyRow: FormValues['rows'][number] = { accountCode: '', tafsil: '', costCenter: '', project: '', debit: '', credit: '' }

const TAFSILI_OPTIONS = ['مشتریان عمده', 'مشتریان جزئی', 'تأمین‌کنندگان داخلی', 'کارکنان ستاد'].map((v) => ({ value: v, label: v }))
const CC_OPTIONS = ['ستاد مرکزی', 'شعبه تهران', 'کارگاه یک'].map((v) => ({ value: v, label: v }))
const PRJ_OPTIONS = ['پروژه هتل آسمان', 'پروژه نرم‌افزار', 'بدون پروژه'].map((v) => ({ value: v, label: v }))

export function JournalEntryFormPage() {
  const pushToast = useSessionStore((s) => s.pushToast)
  const moneyUnit = useSessionStore((s) => s.moneyUnit)
  const unitLabel = moneyUnit === 'rial' ? 'ریال' : 'تومان'
  const accountRefs = useRef<Record<number, HTMLButtonElement | null>>({})
  const lastFocusedRow = useRef(0)
  const [finalizeOpen, setFinalizeOpen] = useState(false)
  const [finalizeStep, setFinalizeStep] = useState<1 | 2>(1)
  const [explicitConfirm, setExplicitConfirm] = useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      docDate: todayIso(),
      docType: 'manual',
      description: '',
      rows: [
        { accountCode: '', tafsil: '', costCenter: '', project: '', debit: '', credit: '' },
        { accountCode: '', tafsil: '', costCenter: '', project: '', debit: '', credit: '' },
      ],
    },
    mode: 'onSubmit',
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'rows' })
  const rows = form.watch('rows')

  const sums = rows.reduce(
    (acc, r) => {
      acc.debit += parseMoneyInput(r.debit, moneyUnit) ?? 0
      acc.credit += parseMoneyInput(r.credit, moneyUnit) ?? 0
      return acc
    },
    { debit: 0, credit: 0 },
  )
  const diff = sums.debit - sums.credit
  const balanced = diff === 0 && (sums.debit > 0 || sums.credit > 0)

  const saveDraft = form.handleSubmit(() => {
    pushToast({
      type: 'success',
      title: 'ذخیره موقت سند (پیش‌نویس)',
      message: `${SAMPLE_DATA_LABEL} — منطق ذخیره واقعی Pending تا فاز ۵.`,
    })
  })

  const openFinalize = async () => {
    const ok = await form.trigger()
    if (!ok) {
      pushToast({ type: 'danger', title: 'قطعی‌کردن ممکن نیست', message: 'ابتدا خطاهای فیلدها را برطرف کنید.' })
      return
    }
    if (!balanced) {
      pushToast({ type: 'danger', title: 'سند ناتراز است', message: 'جمع بدهکار و بستانکار باید برابر باشد (بند ۱۲).' })
      return
    }
    setFinalizeStep(1)
    setExplicitConfirm(false)
    setFinalizeOpen(true)
  }

  const finalizeConfirm = () => {
    pushToast({
      type: 'success',
      title: 'قطعی‌کردن سند — رفتار نمایشی',
      message: 'قطعی واقعی append-only و ثبت دفاتر Pending تا فاز ۵ (DEC-09).',
    })
    setFinalizeOpen(false)
  }

  const addRow = () => {
    append({ ...emptyRow })
    window.setTimeout(() => {
      accountRefs.current[fields.length]?.focus()
    }, 0)
  }

  const copyRow = (index: number) => {
    const src = form.getValues(`rows.${index}`)
    if (!src) return
    append({ ...src })
    pushToast({ type: 'info', title: 'کپی ردیف', message: `ردیف ${toFaDigits(index + 1)} کپی شد — اکنون ویرایش کنید.` })
  }

  const focusNextRowAccount = (index: number) => {
    const target = accountRefs.current[index + 1]
    if (target) {
      target.focus()
      return
    }
    append({ ...emptyRow })
    window.setTimeout(() => accountRefs.current[index + 1]?.focus(), 0)
  }

  const onFormKeyDown = (e: React.KeyboardEvent) => {
    const key = e.key.toLowerCase()
    if (e.altKey && (key === 'n' || e.key === 'ن')) {
      e.preventDefault()
      addRow()
      return
    }
    if ((e.ctrlKey || e.metaKey) && key === 's') {
      e.preventDefault()
      saveDraft()
      return
    }
    if ((e.ctrlKey || e.metaKey) && key === 'enter') {
      e.preventDefault()
      openFinalize()
      return
    }
    if ((e.ctrlKey || e.metaKey) && key === 'd') {
      e.preventDefault()
      copyRow(lastFocusedRow.current)
      return
    }
    if (e.key === 'Enter' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const target = e.target as HTMLElement
      const rowIdx = target.getAttribute('data-row-idx')
      if (rowIdx !== null) {
        e.preventDefault()
        focusNextRowAccount(Number(rowIdx))
      }
    }
  }

  const onFieldError = (errors: FieldErrors<FormValues>) =>
    Object.keys(errors).length > 0 && (
      <p className="hd-form-alert" role="alert">
        اعتبارسنجی فیلدها ناتمام است — موارد علامت‌خورده را برطرف کنید.
      </p>
    )

  return (
    <PageFrame
      moduleLabel="ثبت سند حسابداری"
      title="ثبت سند حسابداری"
      contentLabel="فرم ثبت سند حسابداری — داده نمونه"
      toolbar={
        <>
          <Button variant="secondary" size="sm" icon={<span aria-hidden="true">💾</span>} onClick={saveDraft}>
            ذخیره موقت (Ctrl+S)
          </Button>
          <Button variant="primary" size="sm" onClick={openFinalize}>
            قطعی‌کردن (Ctrl+Enter)
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            پیش‌نمایش چاپ
          </Button>
          <span className="hd-toolbar__note">واحد مبلغ در این فرم: {unitLabel}</span>
        </>
      }
    >
      <div className="hd-journal" onKeyDown={onFormKeyDown}>
        <section className="hd-journal__head hd-glass-strong" aria-label="سربرگ سند">
          <div className="hd-journal__docno">
            <span className="hd-field__label">شماره سند</span>
            <span className="hd-docno">
              <bdi className="hd-isolate hd-tabular">{SAMPLE_DOC_NO}</bdi>
              <Button
                variant="ghost"
                size="sm"
                aria-label="کپی شماره سند"
                onClick={() => {
                  try {
                    void navigator.clipboard?.writeText(String(SAMPLE_DOC_NO))
                    pushToast({ type: 'success', title: 'شماره سند کپی شد' })
                  } catch {
                    pushToast({ type: 'warning', title: 'کپی در دسترس نیست' })
                  }
                }}
              >
                کپی
              </Button>
            </span>
            <span className="hd-docno__note">شماره از سرویس شماره‌گذاری مرکزی (نمونه) — رندر لاتین isolate</span>
          </div>
          <ShamsiDateField
            label="تاریخ سند (شمسی)"
            value={form.watch('docDate')}
            onChange={(iso) => form.setValue('docDate', iso, { shouldValidate: true })}
            errorText={form.formState.errors.docDate?.message}
            id="journal-date"
          />
          <Select
            label="سال مالی"
            aria-label="سال مالی"
            value={SAMPLE_FISCAL_YEAR === '۱۴۰۵' ? '1405' : '1405'}
            options={[{ value: '1405', label: '۱۴۰۵ (نمونه)' }]}
            disabled
          />
          <Select
            label="نوع سند"
            aria-label="نوع سند"
            options={DOC_TYPE_OPTIONS}
            errorText={form.formState.errors.docType?.message}
            {...form.register('docType')}
          />
          <Input
            label="شرح سند"
            aria-label="شرح سند"
            errorText={form.formState.errors.description?.message}
            {...form.register('description')}
            placeholder="مثال: خرید مواد اولیه از شرکت پارس"
            id="journal-description"
          />
          <div className="hd-journal__meta">
            <Badge tone="warning" dot>
              {SAMPLE_DATA_LABEL}
            </Badge>
            <span>وضعیت: پیش‌نویس (State Machine) | ثبت‌کننده: {SAMPLE_REGISTRAR}</span>
          </div>
        </section>

        <section className="hd-journal__rows" aria-label="جدول ردیف‌های سند">
          <table className="hd-rows-table">
            <caption className="hd-visually-hidden">ردیف‌های سند: حساب، تفصیلی، مرکز هزینه، پروژه، بدهکار، بستانکار</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">حساب</th>
                <th scope="col">تفصیلی</th>
                <th scope="col">مرکز هزینه</th>
                <th scope="col">پروژه</th>
                <th scope="col">بدهکار ({unitLabel})</th>
                <th scope="col">بستانکار ({unitLabel})</th>
                <th scope="col">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, i) => (
                <tr key={field.id} onFocus={() => (lastFocusedRow.current = i)}>
                  <td className="hd-tabular">{toFaDigits(i + 1)}</td>
                  <td>
                    <AccountPicker
                      ariaLabel={`حساب ردیف ${toFaDigits(i + 1)}`}
                      value={rows[i]?.accountCode ?? ''}
                      errorText={form.formState.errors.rows?.[i]?.accountCode?.message as string | undefined}
                      testId={`row-${i}-account`}
                      onChange={(code) => form.setValue(`rows.${i}.accountCode`, code, { shouldValidate: true })}
                    />
                  </td>
                  <td>
                    <Select
                      aria-label={`تفصیلی ردیف ${toFaDigits(i + 1)}`}
                      options={[{ value: '', label: '— بدون تفصیلی —' }, ...TAFSILI_OPTIONS]}
                      {...form.register(`rows.${i}.tafsil` as never)}
                    />
                  </td>
                  <td>
                    <Select
                      aria-label={`مرکز هزینه ردیف ${toFaDigits(i + 1)}`}
                      options={[{ value: '', label: '— بدون مرکز هزینه —' }, ...CC_OPTIONS]}
                      {...form.register(`rows.${i}.costCenter` as never)}
                    />
                  </td>
                  <td>
                    <Select
                      aria-label={`پروژه ردیف ${toFaDigits(i + 1)}`}
                      options={[{ value: '', label: '— بدون پروژه —' }, ...PRJ_OPTIONS]}
                      {...form.register(`rows.${i}.project` as never)}
                    />
                  </td>
                  <td>
                    <Input
                      aria-label={`مبلغ بدهکار ردیف ${toFaDigits(i + 1)} به ${unitLabel}`}
                      numeric
                      inputMode="numeric"
                      data-row-idx={i}
                      data-side="debit"
                      errorText={form.formState.errors.rows?.[i]?.debit?.message as string | undefined}
                      {...form.register(`rows.${i}.debit` as never)}
                      id={`row-${i}-debit`}
                    />
                  </td>
                  <td>
                    <Input
                      aria-label={`مبلغ بستانکار ردیف ${toFaDigits(i + 1)} به ${unitLabel}`}
                      numeric
                      inputMode="numeric"
                      data-row-idx={i}
                      data-side="credit"
                      errorText={form.formState.errors.rows?.[i]?.credit?.message as string | undefined}
                      {...form.register(`rows.${i}.credit` as never)}
                      id={`row-${i}-credit`}
                    />
                  </td>
                  <td>
                    <span className="hd-row-actions">
                      <Button variant="ghost" size="sm" aria-label={`کپی ردیف ${toFaDigits(i + 1)} (Ctrl+D)`} onClick={() => copyRow(i)}>
                        کپی
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`حذف ردیف ${toFaDigits(i + 1)}`}
                        disabled={fields.length <= 1}
                        onClick={() => remove(i)}
                      >
                        حذف
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button variant="secondary" size="sm" onClick={addRow} aria-keyshortcuts="Alt+N" id="journal-add-row">
            افزودن ردیف (Alt+N)
          </Button>
        </section>

        <section className="hd-journal__totals hd-glass-strong" aria-label="جمع سند و وضعیت تراز" data-testid="journal-totals">
          <span className="hd-journal__sum">
            جمع بدهکار: <b className="hd-tabular">{displayMoney(sums.debit, moneyUnit).amount}</b> {unitLabel}
          </span>
          <span className="hd-journal__sum">
            جمع بستانکار: <b className="hd-tabular">{displayMoney(sums.credit, moneyUnit).amount}</b> {unitLabel}
          </span>
          <span className="hd-journal__sum">
            اختلاف: <b className="hd-tabular" data-testid="journal-diff">{displayMoney(diff, moneyUnit).amount}</b> {unitLabel}
          </span>
          <span className="hd-journal__balance">
            وضعیت تراز: {balanced ? <Badge tone="success" dot>تراز است</Badge> : <Badge tone="danger">ناتراز</Badge>}
          </span>
        </section>

        {onFieldError(form.formState.errors)}

        <p className="hd-page-footnote hd-no-print">
          میان‌برها: Enter پرش به ردیف بعد | Alt+N ردیف جدید | Ctrl+D کپی ردیف فعلی | Ctrl+S ذخیره موقت |
          Ctrl+Enter قطعی‌کردن با دیالوگ دومرحله‌ای — فهرست کامل در راهنما (Topbar).
        </p>
      </div>

      <Modal
        open={finalizeOpen}
        onClose={() => setFinalizeOpen(false)}
        title={finalizeStep === 1 ? 'قطعی‌کردن سند — مرحله ۱: مرور خلاصه' : 'قطعی‌کردن سند — مرحله ۲: تأیید صریح'}
        footer={
          finalizeStep === 1 ? (
            <>
              <Button variant="secondary" onClick={() => setFinalizeOpen(false)}>
                بازگشت به فرم
              </Button>
              <Button variant="primary" onClick={() => setFinalizeStep(2)} disabled={!balanced}>
                ادامه به مرحله تأیید
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setFinalizeStep(1)}>
                بازگشت به مرور
              </Button>
              <Button variant="primary" onClick={finalizeConfirm} disabled={!explicitConfirm}>
                قطعی‌کردن سند
              </Button>
            </>
          )
        }
      >
        {finalizeStep === 1 ? (
          <div className="hd-finalize-summary">
            <p>خلاصه سند شماره <bdi className="hd-isolate hd-tabular">{SAMPLE_DOC_NO}</bdi>:</p>
            <ul className="hd-finalize-summary__list">
              <li>تعداد ردیف‌ها: {toFaDigits(rows.length)}</li>
              <li>جمع بدهکار: {moneyFa(sums.debit, moneyUnit)}</li>
              <li>جمع بستانکار: {moneyFa(sums.credit, moneyUnit)}</li>
              <li>اختلاف: {moneyFa(diff, moneyUnit)}</li>
              <li>
                وضعیت تراز: {balanced ? 'تراز است' : 'ناتراز — قطعی‌کردن ممکن نیست'}
              </li>
            </ul>
            <p className="hd-finalize-summary__note">
              پس از قطعی‌کردن، سند append-only می‌شود و ویرایش/حذف ممنوع است؛ بازگشایی فقط پیش از ثبت دفاتر (DEC-09).
            </p>
          </div>
        ) : (
          <div>
            <Checkbox
              checked={explicitConfirm}
              onChange={(e) => setExplicitConfirm(e.target.checked)}
              label="مرحله تأیید صریح: از قطعی‌کردن این سند مطمئن هستم (الزام دیالوگ دومرحله‌ای)"
              id="finalize-confirm"
            />
            <p className="hd-finalize-summary__note">این رفتار نمایشی است — قطعی واقعی و ثبت دفاتر Pending تا فاز ۵.</p>
          </div>
        )}
      </Modal>
    </PageFrame>
  )
}
