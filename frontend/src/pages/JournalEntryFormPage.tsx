// حسابدار همیار ERP — صفحه مرجع ۳: ثبت/ویرایش سند حسابداری (فاز ۳.۵ — بند ۳۷ + بخش ۱۰-۱۱ DESIGN_SYSTEM)
// جدید: ویرایش سند واقعی (با لاگ دیف)، جابجایی سطر بالا/پایین، درون‌ریزی ردیف‌ها از سند دیگر
// (هر سال مالی)، ثبت در store دامنه و گذار ثبت دائمی با گارد «مرتب‌شده بودن».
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
import { useDomainStore, type SaveDocInput } from '../lib/domain/store'
import { moneyFa, parseMoneyInput, displayMoney } from '../lib/money'
import { toFaDigits } from '../lib/digits'
import { DOC_TYPE_LABEL, DOC_STATUS_LABEL, SAMPLE_DATA_LABEL } from '../lib/labels'
import { todayIso } from '../lib/iso/iso'
import { formatJalali } from '../lib/calendar/service'
import { ImportRowsPicker, SortDocsModal } from '../components/domain/modals'
import { CODING_SEED, accountTitle, type CodingData } from '../lib/coding/coding'
import { checkRowsNature, findGapNos, suggestNextRegNo, coveringSortedRange, NATURE_LABEL } from '../lib/domain/warnings'
import type { Doc } from '../lib/domain/model'

const DOC_TYPE_OPTIONS = Object.entries(DOC_TYPE_LABEL).map(([value, label]) => ({ value, label }))

const amountSchema = z.string().superRefine((val, ctx) => {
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
  fyId: z.string().min(1, 'سال مالی الزامی است'),
  docDate: z.string().min(1, 'تاریخ سند الزامی است'),
  docType: z.string().min(1, 'نوع سند الزامی است'),
  description: z.string().min(3, 'شرح سند حداقل ۳ نویسه است'),
  rows: z.array(rowSchema).min(1, 'حداقل یک ردیف سند لازم است'),
})

type FormValues = {
  fyId: string
  docDate: string
  docType: string
  description: string
  rows: { id?: string; accountCode: string; tafsil: string; costCenter: string; project: string; debit: string; credit: string }[]
}

const SAMPLE_REGISTRAR = 'کاربر نمونه'

const emptyRow: FormValues['rows'][number] = { accountCode: '', tafsil: '', costCenter: '', project: '', debit: '', credit: '' }

const TAFSILI_OPTIONS = [...new Set(CODING_SEED.tafsili.map((t) => t.name))].map((v) => ({ value: v, label: v }))
const CC_OPTIONS = ['ستاد مرکزی', 'شعبه تهران', 'کارگاه یک'].map((v) => ({ value: v, label: v }))
const PRJ_OPTIONS = ['پروژه هتل آسمان', 'پروژه نرم‌افزار', 'بدون پروژه'].map((v) => ({ value: v, label: v }))

/** عنوان کامل حساب از درخت کدینگ یونیک — «کل — معین» یا «معین — معین۲» */
function accountLabel(coding: CodingData, code: string): string {
  const title = accountTitle(coding, code)
  return title ? `${code} ${title}` : code
}

function defaultsFor(doc: Doc | null, fyId: string): FormValues {
  if (!doc) {
    return { fyId, docDate: todayIso(), docType: 'manual', description: '', rows: [{ ...emptyRow }, { ...emptyRow }] }
  }
  return {
    fyId: doc.fyId,
    docDate: doc.docDate,
    docType: doc.type,
    description: doc.description,
    rows: doc.rows.map((r) => ({
      id: r.id,
      accountCode: r.accountCode,
      tafsil: r.tafsil,
      costCenter: r.costCenter,
      project: r.project,
      debit: r.debit > 0 ? String(r.debit) : '',
      credit: r.credit > 0 ? String(r.credit) : '',
    })),
  }
}

function JournalForm({ doc }: { doc: Doc | null }) {
  const pushToast = useSessionStore((s) => s.pushToast)
  const backToDocuments = useSessionStore((s) => s.backToDocuments)
  const fys = useDomainStore((s) => s.fys)
  const createDoc = useDomainStore((s) => s.createDoc)
  const updateDoc = useDomainStore((s) => s.updateDoc)
  const confirmDoc = useDomainStore((s) => s.confirmDoc)
  const finalizeDoc = useDomainStore((s) => s.finalizeDoc)
  const moneyUnit = useSessionStore((s) => s.moneyUnit)
  const unitLabel = moneyUnit === 'rial' ? 'ریال' : 'تومان'
  const accountRefs = useRef<Record<number, HTMLButtonElement | null>>({})
  const lastFocusedRow = useRef(0)
  const [finalizeOpen, setFinalizeOpen] = useState(false)
  const [finalizeStep, setFinalizeStep] = useState<1 | 2>(1)
  const [explicitConfirm, setExplicitConfirm] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [sortModalDocId, setSortModalDocId] = useState<string | null>(null)
  /** شناسه سند ذخیره‌شده در این نشست — پس از Ctrl+S فرم ماندنی است و ذخیره بعدی = به‌روزرسانی همان سند */
  const [savedDocId, setSavedDocId] = useState<string | null>(doc?.id ?? null)

  const isEdit = doc !== null
  const locked = doc?.status === 'Locked'

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaultsFor(doc, 'fy-1405'),
    mode: 'onSubmit',
  })
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name: 'rows' })
  const rows = form.watch('rows')
  const fyId = form.watch('fyId')
  const docDate = form.watch('docDate')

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

  // ---------- هشدارهای صاحب برنامه (فاز ۳.۵ نسخه ۲ + کدینگ یونیک فاز ۴-الف) ----------
  const overrides = useDomainStore((s) => s.accountNatureOverrides)
  const coding = useDomainStore((s) => s.coding)
  const docs = useDomainStore((s) => s.docs)
  const activeFy = fys.find((f) => f.id === fyId)
  const mismatches = checkRowsNature(
    rows.map((r, i) => ({
      rowNo: i + 1,
      accountCode: r.accountCode,
      accountName: accountLabel(coding, r.accountCode).replace(/^\d+\s*/, ''),
      debit: parseMoneyInput(r.debit, moneyUnit) ?? 0,
      credit: parseMoneyInput(r.credit, moneyUnit) ?? 0,
    })),
    coding,
    overrides,
  )
  const isNewDoc = !isEdit && savedDocId === null
  const gapNos = isNewDoc ? findGapNos(docs, fyId) : []
  const suggestedGapNo = gapNos.length > 0 ? suggestNextRegNo(docs, fyId) : null
  const [useGapNo, setUseGapNo] = useState(false)
  /** بازه مرتب‌شده‌ای که تاریخ سند جدید در آن واقع است — ثبت با تأیید صریح کاربر */
  const sortedRangeHit = isNewDoc && activeFy ? coveringSortedRange(activeFy, docDate) : undefined
  const [pendingAction, setPendingAction] = useState<{ mode: 'draft' | 'finalize'; values: FormValues } | null>(null)

  const buildInput = (values: FormValues): SaveDocInput => ({
    fyId: values.fyId,
    docDate: values.docDate,
    type: values.docType,
    description: values.description,
    useGapNo: useGapNo && suggestedGapNo !== null ? true : undefined,
    rows: values.rows.map((r) => ({
      id: r.id,
      accountCode: r.accountCode,
      accountName: accountLabel(coding, r.accountCode).replace(/^\d+\s*/, ''),
      tafsil: r.tafsil,
      costCenter: r.costCenter,
      project: r.project,
      debit: parseMoneyInput(r.debit, moneyUnit) ?? 0,
      credit: parseMoneyInput(r.credit, moneyUnit) ?? 0,
    })),
  })

  const saveDraft = form.handleSubmit((values) => {
    if (locked) {
      pushToast({ type: 'danger', title: 'سند قفل است', message: 'سند قفل‌شده ویرایش نمی‌شود.' })
      return
    }
    // هشدار ثبت سند در بازه مرتب‌شده — دستور صاحب برنامه بند ۳: ثبت با تأیید کاربر و به‌یاد سپردن برای مرتب‌سازی مجدد
    if (sortedRangeHit) {
      setPendingAction({ mode: 'draft', values })
      return
    }
    performDraftSave(values)
  })

  const performDraftSave = (values: FormValues) => {
    const input = buildInput(values)
    if (isEdit && doc) {
      const res = updateDoc(doc.id, input)
      pushToast({
        type: res.ok ? 'success' : 'danger',
        title: res.ok ? 'ذخیره موقت سند (پیش‌نویس)' : 'ذخیره ممکن نیست',
        message: res.ok ? res.message : res.reason,
      })
      return
    }
    if (savedDocId) {
      const res = updateDoc(savedDocId, input)
      pushToast({
        type: res.ok ? 'success' : 'danger',
        title: res.ok ? 'ذخیره موقت سند (پیش‌نویس)' : 'ذخیره ممکن نیست',
        message: res.ok ? res.message : res.reason,
      })
      return
    }
    const created = createDoc(input)
    setSavedDocId(created.id)
    pushToast({
      type: 'success',
      title: 'ذخیره موقت سند (پیش‌نویس)',
      message: `شماره ثبت: ${toFaDigits(created.regNo)} — برای ثبت دائمی باید بازه شامل تاریخ سند مرتب شود.`,
    })
  }

  const openFinalize = async () => {
    const ok = await form.trigger()
    if (!ok) {
      pushToast({ type: 'danger', title: 'ثبت دائمی ممکن نیست', message: 'ابتدا خطاهای فیلدها را برطرف کنید.' })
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

  // زنجیره ثبت دائمی: ذخیره (سند ذخیره‌شده یا جدید) → تأیید → گذار دائمی (گارد مرتب‌سازی — دیالوگ در صورت نیاز)
  const finalizeConfirm = form.handleSubmit((values) => {
    if (locked) return
    if (sortedRangeHit && savedDocId === null) {
      // سند جدید در بازه مرتب‌شده — ابتدا هشدار ثبت در بازه با تأیید کاربر
      setPendingAction({ mode: 'finalize', values })
      return
    }
    performFinalize(values)
  })

  const performFinalize = (values: FormValues) => {
    let workingId = savedDocId ?? doc?.id ?? null
    if (!workingId) {
      const created = createDoc(buildInput(values))
      workingId = created.id
      confirmDoc(created.id)
    } else {
      const saved = updateDoc(workingId, buildInput(values))
      if (!saved.ok) {
        pushToast({ type: 'danger', title: 'ذخیره ممکن نیست', message: saved.reason })
        return
      }
      confirmDoc(workingId)
    }
    const fin = finalizeDoc(workingId)
    if (fin.ok) {
      pushToast({ type: 'success', title: 'سند به ثبت دائمی رسید', message: fin.message })
      setFinalizeOpen(false)
      backToDocuments()
      return
    }
    setFinalizeOpen(false)
    if (fin.reason === 'sort-required') {
      // دستور صاحب برنامه: برنامه ابتدا مرتب‌سازی بازه را از کاربر می‌خواهد
      pushToast({
        type: 'info',
        title: 'مرتب‌سازی پیش‌نیاز ثبت دائمی است',
        message: 'فقط اسناد مرتب‌شده به ثبت دائمی می‌روند — بازه تا تاریخ سند را مرتب کنید.',
      })
      setSortModalDocId(workingId)
      return
    }
    pushToast({ type: 'danger', title: 'ثبت دائمی ممکن نیست', message: fin.reason })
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
    append({ ...src, id: undefined })
    pushToast({ type: 'info', title: 'کپی ردیف', message: `ردیف ${toFaDigits(index + 1)} کپی شد — اکنون ویرایش کنید.` })
  }

  /** دستور صاحب برنامه: جابجایی سطرها به بالا/پایین در همان سند */
  const moveRow = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= fields.length) return
    move(index, target)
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
      moduleLabel={isEdit ? 'ویرایش سند حسابداری' : 'ثبت سند حسابداری'}
      title={isEdit ? `ویرایش سند ${toFaDigits(doc?.docNo ?? 0)}` : 'ثبت سند حسابداری'}
      contentLabel="فرم ثبت سند حسابداری — داده نمونه"
      toolbar={
        <>
          <Button variant="secondary" size="sm" icon={<span aria-hidden="true">💾</span>} onClick={saveDraft} disabled={locked}>
            ذخیره موقت (Ctrl+S)
          </Button>
          <Button variant="primary" size="sm" onClick={openFinalize} disabled={locked}>
            ثبت دائمی (Ctrl+Enter)
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)} disabled={locked}>
            درون‌ریزی از سند دیگر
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
              <bdi className="hd-isolate hd-tabular">{doc ? toFaDigits(doc.docNo) : '—'}</bdi>
            </span>
            <span className="hd-docno__note">
              {isEdit
                ? `شماره ${doc?.sorted ? 'دائمی (مرتب‌شده)' : 'موقت'} — پس از مرتب‌سازی بازه، شماره دائمی تخصیص می‌یابد`
                : 'شماره پس از ذخیره از سرویس شماره‌گذاری تخصیص می‌یابد'}
            </span>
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
            value={fyId}
            disabled={isEdit}
            errorText={form.formState.errors.fyId?.message}
            options={fys.map((f) => ({ value: f.id, label: `سال مالی ${f.label}` }))}
            {...form.register('fyId')}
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
            <span>
              وضعیت: {doc ? DOC_STATUS_LABEL[doc.status] : 'سند جدید (ثبت موقت)'} | ثبت‌کننده: {SAMPLE_REGISTRAR}
            </span>
          </div>
        </section>

        <section className="hd-journal__rows" aria-label="جدول ردیف‌های سند">
          <table className="hd-rows-table">
            <caption className="hd-visually-hidden">
              ردیف‌های سند: حساب، تفصیلی، مرکز هزینه، پروژه، بدهکار، بستانکار و عملیات جابجایی
            </caption>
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
                      tafsilValue={rows[i]?.tafsil ?? ''}
                      errorText={form.formState.errors.rows?.[i]?.accountCode?.message as string | undefined}
                      testId={`row-${i}-account`}
                      onChange={(code, _name, tafsil) => {
                        form.setValue(`rows.${i}.accountCode`, code, { shouldValidate: true })
                        // برگ تفصیلی: کد معین + تفصیلی انتخابی به ستون تفصیلی ردیف می‌رود (فاز ۴-الف)
                        if (tafsil !== undefined) form.setValue(`rows.${i}.tafsil`, tafsil)
                      }}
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
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`انتقال ردیف ${toFaDigits(i + 1)} یک سطر بالاتر`}
                        disabled={i === 0}
                        onClick={() => moveRow(i, -1)}
                        icon={<span aria-hidden="true">↑</span>}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`انتقال ردیف ${toFaDigits(i + 1)} یک سطر پایین‌تر`}
                        disabled={i === fields.length - 1}
                        onClick={() => moveRow(i, 1)}
                        icon={<span aria-hidden="true">↓</span>}
                      />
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
          <span className="hd-row-actions">
            <Button variant="secondary" size="sm" onClick={addRow} aria-keyshortcuts="Alt+N" id="journal-add-row">
              افزودن ردیف (Alt+N)
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)} disabled={locked}>
              درون‌ریزی ردیف‌ها از سند دیگر
            </Button>
          </span>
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

        {/* هشدارهای صاحب برنامه — بند ۱ تا ۳ دستور ۱۴۰۵/۰۹/۱۸ */}
        {sums.debit + sums.credit > 0 && !balanced && (
          <p className="hd-warn-alert" role="alert" data-testid="warn-unbalanced">
            هشدار سند ناتراز: جمع بدهکار و بستانکار برابر نیست — اختلاف {displayMoney(diff, moneyUnit).amount} {unitLabel}. تا
            زمانی که سند تراز نشود، ذخیره و ثبت دائمی انجام نمی‌شود.
          </p>
        )}
        {mismatches.length > 0 && (
          <p className="hd-warn-alert" role="alert" data-testid="warn-nature">
            هشدار مغایرت ماهیت حساب:{' '}
            {mismatches
              .map(
                (m) =>
                  `ردیف ${toFaDigits(m.rowNo)} — حساب ${m.accountCode} ${m.accountName} با ماهیت «${NATURE_LABEL[m.nature]}» در سمت ${m.side === 'debit' ? 'بدهکار' : 'بستانکار'} قرار گرفته است`,
              )
              .join('؛ ')}
            . برای ثبت این‌گونه ردیف‌ها، ماهیت حساب در صفحه کدینگ باید «هر دو» تعیین شود.
          </p>
        )}
        {suggestedGapNo !== null && (
          <p className="hd-warn-alert" role="alert" data-testid="warn-gap-no">
            هشدار شماره جا افتاده: شماره‌های {gapNos.slice(0, 8).map((n) => toFaDigits(n)).join('، ')}
            {gapNos.length > 8 ? ' و …' : ''} در شماره‌گذاری سال مالی خالی مانده‌اند.
            <Checkbox
              checked={useGapNo}
              onChange={(e) => setUseGapNo(e.target.checked)}
              label={`ثبت این سند به‌صورت خودکار با شماره جا افتاده ${toFaDigits(suggestedGapNo)}`}
              id="use-gap-no"
            />
          </p>
        )}
        {sortedRangeHit && (
          <p className="hd-warn-alert" role="alert" data-testid="warn-sorted-range">
            هشدار: تاریخ این سند در بازه مرتب‌شده ({formatJalali(sortedRangeHit.from)} تا {formatJalali(sortedRangeHit.to)}) قرار
            دارد. با تأیید شما ثبت می‌شود و سیستم این سند را به یاد می‌سپارد؛ در نخستین مرتب‌سازی بعدیِ این بازه، شماره‌ها با
            احتساب این سند دوباره چیده می‌شوند.
          </p>
        )}

        <p className="hd-page-footnote hd-no-print">
          میان‌برها: Enter پرش به ردیف بعد | Alt+N ردیف جدید | Ctrl+D کپی ردیف فعلی | دکمه‌های ↑↓ جابجایی سطر |
          Ctrl+S ذخیره موقت | Ctrl+Enter ثبت دائمی با گارد مرتب‌سازی — پس از ذخیره، همه تغییرات در لاگ ثبت می‌شود.
        </p>
      </div>

      <ImportRowsPicker
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onPick={(picked) => {
          for (const r of picked) {
            append({
              accountCode: r.accountCode,
              tafsil: r.tafsil,
              costCenter: r.costCenter,
              project: r.project,
              debit: r.debit > 0 ? String(r.debit) : '',
              credit: r.credit > 0 ? String(r.credit) : '',
            })
          }
          pushToast({
            type: 'success',
            title: 'درون‌ریزی ردیف‌ها',
            message: `${toFaDigits(picked.length)} ردیف از سند مبدأ به سند جاری افزوده شد — پس از ذخیره در لاگ ثبت می‌شود.`,
          })
        }}
      />

      <SortDocsModal
        open={sortModalDocId !== null}
        onClose={() => setSortModalDocId(null)}
        finalizeDocIdAfterSort={sortModalDocId ?? undefined}
        suggestedToDate={form.getValues('docDate')}
      />

      <Modal
        open={pendingAction !== null}
        onClose={() => setPendingAction(null)}
        title="ثبت سند در بازه مرتب‌شده — هشدار و تأیید"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingAction(null)}>
              انصراف
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!pendingAction) return
                const mode = pendingAction.mode
                const values = pendingAction.values
                setPendingAction(null)
                if (mode === 'draft') performDraftSave(values)
                else performFinalize(values)
              }}
            >
              ثبت می‌کنم و می‌دانم بازه بعداً دوباره مرتب می‌شود
            </Button>
          </>
        }
      >
        <p>
          تاریخ این سند ({formatJalali(docDate)}) داخل بازه‌ای است که قبلاً مرتب‌سازی و شماره‌گذاری دائمی شده است (از{' '}
          {sortedRangeHit ? formatJalali(sortedRangeHit.from) : '—'} تا {sortedRangeHit ? formatJalali(sortedRangeHit.to) : '—'}).
        </p>
        <p className="hd-sort-modal__hint">
          در صورت تأیید، سند ثبت می‌شود و این بازه در سیستم علامت می‌خورد؛ هر زمان که مرتب‌سازی این بازه را اجرا کنید،
          شماره‌ها با احتساب همین سندِ جدید بر اساس تاریخ سند دوباره چیده می‌شوند و شماره جدیدِ هر سند، شماره دائمی آن
          خواهد بود.
        </p>
      </Modal>

      <Modal
        open={finalizeOpen}
        onClose={() => setFinalizeOpen(false)}
        title={finalizeStep === 1 ? 'ثبت دائمی سند — مرحله ۱: مرور خلاصه' : 'ثبت دائمی سند — مرحله ۲: تأیید صریح'}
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
              <Button variant="primary" onClick={() => void finalizeConfirm()} disabled={!explicitConfirm}>
                ثبت دائمی سند
              </Button>
            </>
          )
        }
      >
        {finalizeStep === 1 ? (
          <div className="hd-finalize-summary">
            <p>خلاصه سند جاری:</p>
            <ul className="hd-finalize-summary__list">
              <li>تعداد ردیف‌ها: {toFaDigits(rows.length)}</li>
              <li>جمع بدهکار: {moneyFa(sums.debit, moneyUnit)}</li>
              <li>جمع بستانکار: {moneyFa(sums.credit, moneyUnit)}</li>
              <li>اختلاف: {moneyFa(diff, moneyUnit)}</li>
              <li>وضعیت تراز: {balanced ? 'تراز است' : 'ناتراز — ثبت دائمی ممکن نیست'}</li>
              <li>
                مغایرت ماهیت حساب:{' '}
                {mismatches.length === 0
                  ? 'مطابقت کامل'
                  : `${toFaDigits(mismatches.length)} ردیف با ماهیت حساب هم‌خوانی ندارد (باید بررسی شود)`}
              </li>
            </ul>
            <p className="hd-finalize-summary__note">
              شرط ثبت دائمی: بازه تاریخ شامل این سند باید مرتب‌شده باشد؛ در صورت نیاز برنامه ابتدا مرتب‌سازی را از شما
              می‌خواهد. پس از ثبت دائمی، سند append-only می‌شود و قابلیت قفل پیدا می‌کند (دستور صاحب برنامه).
            </p>
          </div>
        ) : (
          <div>
            <Checkbox
              checked={explicitConfirm}
              onChange={(e) => setExplicitConfirm(e.target.checked)}
              label="مرحله تأیید صریح: از ثبت دائمی این سند مطمئن هستم (الزام دیالوگ دومرحله‌ای)"
              id="finalize-confirm"
            />
            <p className="hd-finalize-summary__note">
              رفتار روی داده نمونه اجرا می‌شود ({SAMPLE_DATA_LABEL}) — منطق دفاتر قانونی فاز ۵.
            </p>
          </div>
        )}
      </Modal>
    </PageFrame>
  )
}

export function JournalEntryFormPage() {
  const editingDocId = useSessionStore((s) => s.editingDocId)
  const doc = useDomainStore((s) => (editingDocId ? s.docs.find((d) => d.id === editingDocId) : undefined))
  return <JournalForm key={editingDocId ?? 'new'} doc={doc ?? null} />
}
