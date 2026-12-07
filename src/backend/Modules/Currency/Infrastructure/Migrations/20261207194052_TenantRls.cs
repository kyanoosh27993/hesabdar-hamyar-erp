// حسابدار همیار ERP — Migration TenantRls: لایه دوم دفاعی Multi-Tenant (ADR-004؛ SECURITY بخش ۵)
// سیاست tenant_isolation روی همه جداول مستأجردار: ردیف‌ها فقط با SET app.tenant_id
// (TenantScopeConnectionInterceptor) قابل دیدن/نوشتن‌اند؛ اتصال بدون scope یا با شناسه صفر = هیچ.
// مهاجرت‌ها با نقش مالک اجرا می‌شوند و از RLS معاف‌اند؛ نقش اجرای برنامه باید غیرمالک باشد.
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Hesabdar.Modules.Currency.Infrastructure.Migrations
{
    public partial class TenantRls : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "ALTER TABLE currency.currency_settings ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON currency.currency_settings " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON currency.currency_settings; " +
                "ALTER TABLE currency.currency_settings DISABLE ROW LEVEL SECURITY;");
        }
    }
}
