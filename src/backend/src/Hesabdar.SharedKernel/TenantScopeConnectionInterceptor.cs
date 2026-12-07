// حسابدار همیار ERP — SharedKernel: Interceptor تنظیم scope تنانت روی اتصال (بند ۵۲؛ ADR-004؛ SECURITY بخش ۵)
// لایه دوم دفاعی Multi-Tenant: روی هر اتصال بازشده «SET app.tenant_id» اجرا می‌شود تا سیاست‌های
// RLS PostgreSQL (سیاست tenant_isolation در هر جدول مستأجردار) اتصال بدون scope را کاملاً ببندند.
// نبود scope = شناسه صفر که با هیچ tenant_id واقعی هم‌خوان نیست (fail-closed)؛ اتصال بدون تنظیم هم با
// NULLIF(current_setting('app.tenant_id', true), '')::uuid → NULL → هیچ ردیفی نمی‌بیند و نمی‌نویسد.
// مهاجرت‌ها با نقش مالک جدول اجرا می‌شوند و از RLS معاف‌اند (بدون FORCE)؛ نقش اجرای برنامه باید
// غیرمالک باشد (SECURITY بخش ۵ — ثبت در Deployment Architecture فاز ۹).
using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Hesabdar.SharedKernel;

public sealed class TenantScopeConnectionInterceptor(ITenantContext ctx) : DbConnectionInterceptor
{
    public override async Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = $"SET app.tenant_id = '{ctx.TenantId?.ToString() ?? Guid.Empty.ToString()}'";
        await cmd.ExecuteNonQueryAsync(cancellationToken);
    }

    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
    {
        using var cmd = connection.CreateCommand();
        cmd.CommandText = $"SET app.tenant_id = '{ctx.TenantId?.ToString() ?? Guid.Empty.ToString()}'";
        cmd.ExecuteNonQuery();
    }
}
