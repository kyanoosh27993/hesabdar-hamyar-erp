// حسابدار همیار ERP — DocumentJournal — Application: سرویس کدینگ یونیک چهارسطحی (ADR-020؛ API_CONTRACTS ۷.۶)
// گروه بدون کد ← کل ۲ رقم ← معین ۶ رقم «مستقل» ← معین۲ ۷ رقم ← تفصیلی ۹ رقم؛ یونیک بودن در هر سطح.
// اعتبارسنجی قالب/یونیک با CodingStandard؛ همه تغییرات با ممیزی دیف «از چه به چه» (قانون ۱۷).
// حذف والد دارای زیرشاخه رد می‌شود؛ نسخه کدینگ Active هر شرکت خودکار ساخته می‌شود (نصب پایه خالی).
using Hesabdar.Modules.DocumentJournal.Contracts;
using Hesabdar.Modules.DocumentJournal.Domain;
using Hesabdar.Modules.DocumentJournal.Infrastructure;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Hesabdar.Modules.DocumentJournal.Application;

public class CodingService(
    LedgerDbContext db,
    ITenantContext ctx,
    IAuditWriter audit,
    ILogger<CodingService> logger)
{
    public const string FormGroups = FormRegistry.CodingGroups;
    public const string FormKl = FormRegistry.CodingKl;
    public const string FormMoin = FormRegistry.CodingMoin;
    public const string FormMoin2 = FormRegistry.CodingMoin2;
    public const string FormTafsili = FormRegistry.CodingTafsili;

    /// <summary>نسخه Active کدینگ شرکت — در نخستین استفاده ساخته می‌شود (بند «نصب پایه خالی»)</summary>
    public async Task<ChartVersion> ActiveVersionAsync(Guid tenantId, Guid companyId, CancellationToken ct)
    {
        var version = await db.ChartVersions
            .FirstOrDefaultAsync(v => v.TenantId == tenantId && v.CompanyId == companyId && v.Status == "Active", ct);
        if (version is not null) return version;
        var max = await db.ChartVersions.Where(v => v.TenantId == tenantId && v.CompanyId == companyId)
            .MaxAsync(v => (int?)v.VersionNo, ct) ?? 0;
        version = new ChartVersion { TenantId = tenantId, CompanyId = companyId, VersionNo = max + 1, Status = "Active" };
        db.ChartVersions.Add(version);
        await db.SaveChangesAsync(ct);
        logger.LogInformation("نسخه کدینگ {No} برای شرکت {Company} ساخته شد", version.VersionNo, companyId);
        return version;
    }

    // ---------- درخت ----------
    public async Task<CodingTreeDto> TreeAsync(Guid tenantId, Guid companyId, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var groups = await db.CodingGroups.Where(g => g.ChartVersionId == version.Id).OrderBy(g => g.Name).ToListAsync(ct);
        var kls = await db.CodingKls.Where(k => k.ChartVersionId == version.Id).OrderBy(k => k.Code).ToListAsync(ct);
        var moins = await db.CodingMoins.Where(m => m.ChartVersionId == version.Id).OrderBy(m => m.Code).ToListAsync(ct);
        var moin2s = await db.CodingMoin2s.Where(m => m.ChartVersionId == version.Id).OrderBy(m => m.Code).ToListAsync(ct);
        var tafsilis = await db.CodingTafsilis.Where(t => t.ChartVersionId == version.Id).OrderBy(t => t.Code).ToListAsync(ct);
        var klById = kls.ToDictionary(k => k.Id);
        var moinById = moins.ToDictionary(m => m.Id);
        return new CodingTreeDto(
            version.VersionNo, version.Id,
            groups.Select(g => new CodingGroupDto(g.Id, g.Name, g.RowVersion)).ToList(),
            kls.Select(k => new KlDto(k.Id, k.GroupId, k.Code, k.Name, k.Nature.ToString(), k.Statement, k.RowVersion)).ToList(),
            moins.Select(m => new MoinDto(m.Id, m.KlId, klById.GetValueOrDefault(m.KlId)?.Code ?? "", m.Code, m.Name,
                m.Nature.ToString(), m.Statement, m.Temp?.ToString(), m.RowVersion)).ToList(),
            moin2s.Select(m => new Moin2Dto(m.Id, m.MoinId, moinById.GetValueOrDefault(m.MoinId)?.Code ?? "", m.Code, m.Name, m.RowVersion)).ToList(),
            tafsilis.Select(t => new TafsiliDto(t.Id, t.MoinId, moinById.GetValueOrDefault(t.MoinId)?.Code ?? "", t.Code, t.Name, t.Kind.ToString(), t.RowVersion)).ToList());
    }

    // ---------- گروه (بدون کد — ADR-020) ----------
    public async Task<CodingGroupDto> AddGroupAsync(Guid tenantId, Guid companyId, string name, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var nm = name.Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام گروه الزامی است");
        if (await db.CodingGroups.AnyAsync(g => g.ChartVersionId == version.Id && g.Name == nm, ct))
            throw new BusinessRuleException("ERR-422-CODING", $"گروهی با نام «{nm}» قبلاً ثبت شده است");
        var group = new CodingGroup { TenantId = tenantId, CompanyId = companyId, ChartVersionId = version.Id, Name = nm };
        db.CodingGroups.Add(group);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormGroups, "coding.group.create",
            "coding_group", group.Id.ToString(), null, new { name = nm }, ctx.TraceId, null, $"گروه حساب «{nm}» اضافه شد"), ct);
        return new CodingGroupDto(group.Id, group.Name, group.RowVersion);
    }

    public async Task UpdateGroupAsync(Guid tenantId, Guid companyId, Guid id, string name, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var group = await db.CodingGroups.FirstOrDefaultAsync(g => g.ChartVersionId == version.Id && g.Id == id, ct)
            ?? throw new NotFoundException("گروه یافت نشد");
        var nm = name.Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام گروه الزامی است");
        if (await db.CodingGroups.AnyAsync(g => g.ChartVersionId == version.Id && g.Id != id && g.Name == nm, ct))
            throw new BusinessRuleException("ERR-422-CODING", $"گروهی با نام «{nm}» قبلاً ثبت شده است");
        var before = new { group.Name };
        group.Name = nm;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormGroups, "coding.group.update",
            "coding_group", id.ToString(), before, new { name = nm }, ctx.TraceId, null, $"نام گروه «{before.Name}» به «{nm}» تغییر کرد"), ct);
    }

    public async Task DeleteGroupAsync(Guid tenantId, Guid companyId, Guid id, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var group = await db.CodingGroups.FirstOrDefaultAsync(g => g.ChartVersionId == version.Id && g.Id == id, ct)
            ?? throw new NotFoundException("گروه یافت نشد");
        if (await db.CodingKls.AnyAsync(k => k.ChartVersionId == version.Id && k.GroupId == id, ct))
            throw new BusinessRuleException("ERR-422-CODING", $"گروه «{group.Name}» دارای حساب کل است — ابتدا حساب‌های کل آن را حذف کنید");
        var before = new { group.Name };
        db.CodingGroups.Remove(group);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormGroups, "coding.group.delete",
            "coding_group", id.ToString(), before, null, ctx.TraceId, null, $"گروه «{before.Name}» حذف شد"), ct);
    }

    // ---------- حساب کل (کد ۲ رقمی یونیک) ----------
    public async Task<KlDto> AddKlAsync(Guid tenantId, Guid companyId, string groupId, string code, string name, string nature, string statement, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        if (!Guid.TryParse(groupId, out var gid)) throw new BusinessRuleException("ERR-422-CODING", "گروه مبدأ یافت نشد");
        code = Digits.ToEnglishDigits(code.Trim());
        var fmt = CodingStandard.FormatError(code, CodingStandard.CodeLen.Kl, CodingStandard.LevelKl);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingKls.AnyAsync(k => k.ChartVersionId == version.Id && k.Code == code, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(code, CodingStandard.LevelKl));
        var nm = name.Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب کل الزامی است");
        var group = await db.CodingGroups.FirstOrDefaultAsync(g => g.ChartVersionId == version.Id && g.Id == gid, ct)
            ?? throw new BusinessRuleException("ERR-422-CODING", "گروه مبدأ یافت نشد");
        var kl = new CodingKl
        {
            TenantId = tenantId, CompanyId = companyId, ChartVersionId = version.Id, GroupId = gid,
            Code = code, Name = nm, Nature = ParseNature(nature), Statement = statement,
        };
        db.CodingKls.Add(kl);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormKl, "coding.kl.create",
            "coding_kl", code, null, new { code, name = nm, nature, statement }, ctx.TraceId, null,
            $"حساب کل «{nm}» با کد {Digits.ToPersianDigits(code)} در گروه «{group.Name}» اضافه شد"), ct);
        return new KlDto(kl.Id, gid, code, nm, nature, statement, kl.RowVersion);
    }

    public async Task UpdateKlAsync(Guid tenantId, Guid companyId, Guid id, string? code, string? name, string? nature, string? statement, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var kl = await db.CodingKls.FirstOrDefaultAsync(k => k.ChartVersionId == version.Id && k.Id == id, ct)
            ?? throw new NotFoundException("حساب کل یافت نشد");
        var prev = new { kl.Code, kl.Name, kl.Nature, kl.Statement, kl.GroupId };
        var newCode = Digits.ToEnglishDigits((code ?? kl.Code).Trim());
        var fmt = CodingStandard.FormatError(newCode, CodingStandard.CodeLen.Kl, CodingStandard.LevelKl);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingKls.AnyAsync(k => k.ChartVersionId == version.Id && k.Id != id && k.Code == newCode, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(newCode, CodingStandard.LevelKl));
        var nm = (name ?? kl.Name).Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب کل الزامی است");
        kl.Code = newCode;
        kl.Name = nm;
        if (nature is not null) kl.Nature = ParseNature(nature);
        if (statement is not null) kl.Statement = statement;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormKl, "coding.kl.update",
            "coding_kl", id.ToString(), prev, new { kl.Code, kl.Name, kl.Nature, kl.Statement, kl.GroupId },
            ctx.TraceId, null, $"حساب کل «{nm}» ویرایش شد"), ct);
    }

    public async Task DeleteKlAsync(Guid tenantId, Guid companyId, Guid id, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var kl = await db.CodingKls.FirstOrDefaultAsync(k => k.ChartVersionId == version.Id && k.Id == id, ct)
            ?? throw new NotFoundException("حساب کل یافت نشد");
        if (await db.CodingMoins.AnyAsync(m => m.ChartVersionId == version.Id && m.KlId == id, ct))
            throw new BusinessRuleException("ERR-422-CODING", $"حساب کل «{kl.Name}» دارای حساب معین است — ابتدا معین‌های آن را حذف کنید");
        var before = new { kl.Code, kl.Name };
        db.CodingKls.Remove(kl);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormKl, "coding.kl.delete",
            "coding_kl", id.ToString(), before, null, ctx.TraceId, null, $"حساب کل «{before.Name}» حذف شد"), ct);
    }

    // ---------- حساب معین (کد ۶ رقمی مستقل یونیک) ----------
    public async Task<MoinDto> AddMoinAsync(Guid tenantId, Guid companyId, string klCode, string code, string name, string nature, string statement, string? temp, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        code = Digits.ToEnglishDigits(code.Trim());
        var fmt = CodingStandard.FormatError(code, CodingStandard.CodeLen.Moin, CodingStandard.LevelMoin);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingMoins.AnyAsync(m => m.ChartVersionId == version.Id && m.Code == code, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(code, CodingStandard.LevelMoin));
        var nm = name.Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب معین الزامی است");
        var kl = await db.CodingKls.FirstOrDefaultAsync(k => k.ChartVersionId == version.Id && k.Code == klCode, ct)
            ?? throw new BusinessRuleException("ERR-422-CODING", "حساب کل مبدأ یافت نشد");
        var tempKind = ParseTemp(temp);
        var moin = new CodingMoin
        {
            TenantId = tenantId, CompanyId = companyId, ChartVersionId = version.Id, KlId = kl.Id,
            Code = code, Name = nm, Nature = ParseNature(nature), Statement = statement, Temp = tempKind,
        };
        db.CodingMoins.Add(moin);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormMoin, "coding.moin.create",
            "coding_moin", code, null, new { code, name = nm, nature, statement, temp }, ctx.TraceId, null,
            $"حساب معین «{nm}» با کد {Digits.ToPersianDigits(code)} (مستقل از کد کل) اضافه شد"), ct);
        return new MoinDto(moin.Id, kl.Id, kl.Code, code, nm, nature, statement, temp, moin.RowVersion);
    }

    public async Task UpdateMoinAsync(Guid tenantId, Guid companyId, Guid id, string? code, string? name, string? nature, string? statement, string? temp, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var moin = await db.CodingMoins.FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Id == id, ct)
            ?? throw new NotFoundException("حساب معین یافت نشد");
        var newCode = Digits.ToEnglishDigits((code ?? moin.Code).Trim());
        var fmt = CodingStandard.FormatError(newCode, CodingStandard.CodeLen.Moin, CodingStandard.LevelMoin);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingMoins.AnyAsync(m => m.ChartVersionId == version.Id && m.Id != id && m.Code == newCode, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(newCode, CodingStandard.LevelMoin));
        var nm = (name ?? moin.Name).Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب معین الزامی است");
        var prev = new { moin.Code, moin.Name, moin.Nature, moin.Statement, moin.Temp, moin.KlId };
        moin.Code = newCode;
        moin.Name = nm;
        if (nature is not null) moin.Nature = ParseNature(nature);
        if (statement is not null) moin.Statement = statement;
        if (temp is not null) moin.Temp = ParseTemp(temp);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormMoin, "coding.moin.update",
            "coding_moin", id.ToString(), prev, new { moin.Code, moin.Name, moin.Nature, moin.Statement, moin.Temp, moin.KlId },
            ctx.TraceId, null, $"حساب معین «{nm}» ویرایش شد"), ct);
    }

    public async Task DeleteMoinAsync(Guid tenantId, Guid companyId, Guid id, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var moin = await db.CodingMoins.FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Id == id, ct)
            ?? throw new NotFoundException("حساب معین یافت نشد");
        if (await db.CodingMoin2s.AnyAsync(m => m.ChartVersionId == version.Id && m.MoinId == id, ct)
            || await db.CodingTafsilis.AnyAsync(t => t.ChartVersionId == version.Id && t.MoinId == id, ct))
            throw new BusinessRuleException("ERR-422-CODING", $"حساب معین «{moin.Name}» دارای زیرشاخه است — ابتدا معین۲/تفصیلی‌های آن را حذف کنید");
        var before = new { moin.Code, moin.Name };
        db.CodingMoins.Remove(moin);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormMoin, "coding.moin.delete",
            "coding_moin", id.ToString(), before, null, ctx.TraceId, null, $"حساب معین «{before.Name}» حذف شد"), ct);
    }

    // ---------- حساب معین ۲ (کد ۷ رقمی یونیک) ----------
    public async Task<Moin2Dto> AddMoin2Async(Guid tenantId, Guid companyId, string moinCode, string code, string name, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        code = Digits.ToEnglishDigits(code.Trim());
        var fmt = CodingStandard.FormatError(code, CodingStandard.CodeLen.Moin2, CodingStandard.LevelMoin2);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingMoin2s.AnyAsync(m => m.ChartVersionId == version.Id && m.Code == code, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(code, CodingStandard.LevelMoin2));
        var nm = name.Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب معین ۲ الزامی است");
        var moin = await db.CodingMoins.FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Code == moinCode, ct)
            ?? throw new BusinessRuleException("ERR-422-CODING", "حساب معین مبدأ یافت نشد");
        var moin2 = new CodingMoin2
        {
            TenantId = tenantId, CompanyId = companyId, ChartVersionId = version.Id, MoinId = moin.Id,
            Code = code, Name = nm,
        };
        db.CodingMoin2s.Add(moin2);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormMoin2, "coding.moin2.create",
            "coding_moin2", code, null, new { code, name = nm }, ctx.TraceId, null,
            $"حساب معین ۲ «{nm}» با کد {Digits.ToPersianDigits(code)} اضافه شد"), ct);
        return new Moin2Dto(moin2.Id, moin.Id, moin.Code, code, nm, moin2.RowVersion);
    }

    public async Task UpdateMoin2Async(Guid tenantId, Guid companyId, Guid id, string? code, string? name, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var moin2 = await db.CodingMoin2s.FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Id == id, ct)
            ?? throw new NotFoundException("حساب معین ۲ یافت نشد");
        var newCode = Digits.ToEnglishDigits((code ?? moin2.Code).Trim());
        var fmt = CodingStandard.FormatError(newCode, CodingStandard.CodeLen.Moin2, CodingStandard.LevelMoin2);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingMoin2s.AnyAsync(m => m.ChartVersionId == version.Id && m.Id != id && m.Code == newCode, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(newCode, CodingStandard.LevelMoin2));
        var nm = (name ?? moin2.Name).Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب معین ۲ الزامی است");
        var prev = new { moin2.Code, moin2.Name, moin2.MoinId };
        moin2.Code = newCode;
        moin2.Name = nm;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormMoin2, "coding.moin2.update",
            "coding_moin2", id.ToString(), prev, new { moin2.Code, moin2.Name, moin2.MoinId },
            ctx.TraceId, null, $"حساب معین ۲ «{nm}» ویرایش شد"), ct);
    }

    public async Task DeleteMoin2Async(Guid tenantId, Guid companyId, Guid id, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var moin2 = await db.CodingMoin2s.FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Id == id, ct)
            ?? throw new NotFoundException("حساب معین ۲ یافت نشد");
        var before = new { moin2.Code, moin2.Name };
        db.CodingMoin2s.Remove(moin2);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormMoin2, "coding.moin2.delete",
            "coding_moin2", id.ToString(), before, null, ctx.TraceId, null, $"حساب معین ۲ «{before.Name}» حذف شد"), ct);
    }

    // ---------- حساب تفصیلی (کد ۹ رقمی یونیک + نوع شناور) ----------
    public async Task<TafsiliDto> AddTafsiliAsync(Guid tenantId, Guid companyId, string moinCode, string code, string name, string kind, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        code = Digits.ToEnglishDigits(code.Trim());
        var fmt = CodingStandard.FormatError(code, CodingStandard.CodeLen.Tafsili, CodingStandard.LevelTafsili);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingTafsilis.AnyAsync(t => t.ChartVersionId == version.Id && t.Code == code, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(code, CodingStandard.LevelTafsili));
        var nm = name.Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب تفصیلی الزامی است");
        var moin = await db.CodingMoins.FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Code == moinCode, ct)
            ?? throw new BusinessRuleException("ERR-422-CODING", "حساب معین مبدأ یافت نشد");
        var tafsili = new CodingTafsili
        {
            TenantId = tenantId, CompanyId = companyId, ChartVersionId = version.Id, MoinId = moin.Id,
            Code = code, Name = nm, Kind = ParseTafsiliKind(kind),
        };
        db.CodingTafsilis.Add(tafsili);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormTafsili, "coding.tafsili.create",
            "coding_tafsili", code, null, new { code, name = nm, kind }, ctx.TraceId, null,
            $"حساب تفصیلی «{nm}» با کد {Digits.ToPersianDigits(code)} اضافه شد"), ct);
        return new TafsiliDto(tafsili.Id, moin.Id, moin.Code, code, nm, kind, tafsili.RowVersion);
    }

    public async Task UpdateTafsiliAsync(Guid tenantId, Guid companyId, Guid id, string? code, string? name, string? kind, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var tafsili = await db.CodingTafsilis.FirstOrDefaultAsync(t => t.ChartVersionId == version.Id && t.Id == id, ct)
            ?? throw new NotFoundException("حساب تفصیلی یافت نشد");
        var newCode = Digits.ToEnglishDigits((code ?? tafsili.Code).Trim());
        var fmt = CodingStandard.FormatError(newCode, CodingStandard.CodeLen.Tafsili, CodingStandard.LevelTafsili);
        if (fmt is not null) throw new BusinessRuleException("ERR-422-CODING", fmt);
        if (await db.CodingTafsilis.AnyAsync(t => t.ChartVersionId == version.Id && t.Id != id && t.Code == newCode, ct))
            throw new BusinessRuleException("ERR-422-CODING", CodingStandard.DuplicateError(newCode, CodingStandard.LevelTafsili));
        var nm = (name ?? tafsili.Name).Trim();
        if (nm.Length == 0) throw new BusinessRuleException("ERR-422-CODING", "نام حساب تفصیلی الزامی است");
        var prev = new { tafsili.Code, tafsili.Name, tafsili.Kind, tafsili.MoinId };
        tafsili.Code = newCode;
        tafsili.Name = nm;
        if (kind is not null) tafsili.Kind = ParseTafsiliKind(kind);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormTafsili, "coding.tafsili.update",
            "coding_tafsili", id.ToString(), prev, new { tafsili.Code, tafsili.Name, tafsili.Kind, tafsili.MoinId },
            ctx.TraceId, null, $"حساب تفصیلی «{nm}» ویرایش شد"), ct);
    }

    public async Task DeleteTafsiliAsync(Guid tenantId, Guid companyId, Guid id, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var tafsili = await db.CodingTafsilis.FirstOrDefaultAsync(t => t.ChartVersionId == version.Id && t.Id == id, ct)
            ?? throw new NotFoundException("حساب تفصیلی یافت نشد");
        var before = new { tafsili.Code, tafsili.Name };
        db.CodingTafsilis.Remove(tafsili);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp, FormTafsili, "coding.tafsili.delete",
            "coding_tafsili", id.ToString(), before, null, ctx.TraceId, null, $"حساب تفصیلی «{before.Name}» حذف شد"), ct);
    }

    // ---------- ماهیت حساب (PATCH /accounts/{code}/nature — ADR-018) ----------
    public async Task SetNatureAsync(Guid tenantId, Guid companyId, string code, string nature, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var parsed = ParseNature(nature);
        var kl = await db.CodingKls.FirstOrDefaultAsync(k => k.ChartVersionId == version.Id && k.Code == code, ct);
        var moin = await db.CodingMoins.FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Code == code, ct);
        if (kl is null && moin is null)
            throw new BusinessRuleException("ERR-422-CODING", $"حسابی با کد «{code}» در کدینگ یافت نشد");
        var before = kl is not null ? new { kl.Nature } : new { moin!.Nature };
        if (kl is not null) kl.Nature = parsed;
        else moin!.Nature = parsed;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(tenantId, ctx.UserId, ctx.RemoteIp,
            kl is not null ? FormKl : FormMoin, "coding.nature.set",
            kl is not null ? "coding_kl" : "coding_moin", code, before, new { nature = parsed.ToString() },
            ctx.TraceId, null, $"ماهیت حساب {Digits.ToPersianDigits(code)} به «{(parsed == AccountNature.Debit ? "بدهکار" : parsed == AccountNature.Credit ? "بستانکار" : "هر دو")}» تنظیم شد"), ct);
    }

    // ---------- قابل ثبت در سند (برگ کدینگ — بند ۱۱) ----------
    /// <summary>حساب قابل ثبت = معینِ بی‌فرزند یا معین۲ (کد برگ)؛ کد کل و معینِ دارای فرزند قابل ثبت نیست</summary>
    public async Task<JournalLine> ResolveAccountAsync(Guid tenantId, Guid companyId, Guid accountId, string? tafsilName, string? costCenter, string? project, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var moin = await db.CodingMoins.AsNoTracking().FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Id == accountId, ct);
        if (moin is not null && !await db.CodingMoin2s.AnyAsync(m => m.ChartVersionId == version.Id && m.MoinId == moin.Id, ct)
            && !await db.CodingTafsilis.AnyAsync(t => t.ChartVersionId == version.Id && t.MoinId == moin.Id, ct))
        {
            return new JournalLine { AccountId = moin.Id, AccountCode = moin.Code, AccountName = moin.Name, TafsilName = tafsilName, CostCenter = costCenter, Project = project };
        }
        var moin2 = await db.CodingMoin2s.AsNoTracking().FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Id == accountId, ct);
        if (moin2 is not null)
        {
            var parent = await db.CodingMoins.AsNoTracking().FirstAsync(m => m.Id == moin2.MoinId, ct);
            return new JournalLine { AccountId = moin2.Id, AccountCode = moin2.Code, AccountName = $"{parent.Name} — {moin2.Name}", TafsilName = tafsilName, CostCenter = costCenter, Project = project };
        }
        throw new BusinessRuleException("ERR-422-CODING", "فقط حساب برگ کدینگ (معین بی‌فرزند یا معین ۲) قابل ثبت در سند است");
    }

    public async Task<AccountNature> NatureOfAsync(Guid tenantId, Guid companyId, string code, CancellationToken ct)
    {
        var version = await ActiveVersionAsync(tenantId, companyId, ct);
        var moin = await db.CodingMoins.AsNoTracking().FirstOrDefaultAsync(m => m.ChartVersionId == version.Id && m.Code == code, ct);
        if (moin is not null) return moin.Nature;
        var kl = await db.CodingKls.AsNoTracking().FirstOrDefaultAsync(k => k.ChartVersionId == version.Id && k.Code == code, ct);
        return kl?.Nature ?? AccountNature.Both;
    }

    internal static AccountNature ParseNature(string nature) => nature switch
    {
        "Debit" or "debit" => AccountNature.Debit,
        "Credit" or "credit" => AccountNature.Credit,
        "Both" or "both" => AccountNature.Both,
        _ => throw new BusinessRuleException("ERR-422-CODING", "ماهیت حساب باید «Debit»، «Credit» یا «Both» باشد"),
    };

    internal static TempAccountKind? ParseTemp(string? temp) => temp switch
    {
        null or "" => null,
        "ProfitLoss" or "profit-loss" or "profitloss" => TempAccountKind.ProfitLoss,
        "Cogs" or "cogs" => TempAccountKind.Cogs,
        _ => throw new BusinessRuleException("ERR-422-CODING", "نوع حساب موقت باید «ProfitLoss» یا «Cogs» باشد"),
    };

    internal static TafsiliKind ParseTafsiliKind(string kind) => kind switch
    {
        "Persons" or "persons" => TafsiliKind.Persons,
        "CostCenter" or "cost-center" or "costcenter" => TafsiliKind.CostCenter,
        "Project" or "project" => TafsiliKind.Project,
        "Branch" or "branch" => TafsiliKind.Branch,
        "General" or "general" => TafsiliKind.General,
        _ => throw new BusinessRuleException("ERR-422-CODING", "نوع تفصیلی نامعتبر است"),
    };
}
