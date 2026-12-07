// حسابدار همیار ERP — Migration TenantRls: لایه دوم دفاعی Multi-Tenant (ADR-004؛ SECURITY بخش ۵)
// سیاست tenant_isolation روی همه جداول مستأجردار: ردیف‌ها فقط با SET app.tenant_id
// (TenantScopeConnectionInterceptor) قابل دیدن/نوشتن‌اند؛ اتصال بدون scope یا با شناسه صفر = هیچ.
// مهاجرت‌ها با نقش مالک اجرا می‌شوند و از RLS معاف‌اند؛ نقش اجرای برنامه باید غیرمالک باشد.
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Hesabdar.Modules.SubscriptionLicensing.Infrastructure.Migrations
{
    public partial class TenantRls : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "ALTER TABLE subscription.companies ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON subscription.companies " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE subscription.subscriptions ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON subscription.subscriptions " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE subscription.license_activations ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON subscription.license_activations " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON subscription.companies; " +
                "ALTER TABLE subscription.companies DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON subscription.subscriptions; " +
                "ALTER TABLE subscription.subscriptions DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON subscription.license_activations; " +
                "ALTER TABLE subscription.license_activations DISABLE ROW LEVEL SECURITY;");
        }
    }
}
