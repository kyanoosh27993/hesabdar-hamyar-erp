// حسابدار همیار ERP — Migration TenantRls: لایه دوم دفاعی Multi-Tenant (ADR-004؛ SECURITY بخش ۵)
// سیاست tenant_isolation روی همه جداول مستأجردار: ردیف‌ها فقط با SET app.tenant_id
// (TenantScopeConnectionInterceptor) قابل دیدن/نوشتن‌اند؛ اتصال بدون scope یا با شناسه صفر = هیچ.
// مهاجرت‌ها با نقش مالک اجرا می‌شوند و از RLS معاف‌اند؛ نقش اجرای برنامه باید غیرمالک باشد.
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Hesabdar.Modules.DocumentJournal.Infrastructure.Migrations
{
    public partial class TenantRls : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "CREATE EXTENSION IF NOT EXISTS pg_trgm;");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.chart_versions ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.chart_versions " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.coding_groups ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.coding_groups " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.coding_kl ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.coding_kl " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.coding_moin ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.coding_moin " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.coding_moin2 ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.coding_moin2 " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.coding_tafsili ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.coding_tafsili " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.journal_entries ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.journal_entries " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
            migrationBuilder.Sql(
                "ALTER TABLE ledger.journal_lines ENABLE ROW LEVEL SECURITY; " +
                "CREATE POLICY tenant_isolation ON ledger.journal_lines " +
                "  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid) " +
                "  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.chart_versions; " +
                "ALTER TABLE ledger.chart_versions DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.coding_groups; " +
                "ALTER TABLE ledger.coding_groups DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.coding_kl; " +
                "ALTER TABLE ledger.coding_kl DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.coding_moin; " +
                "ALTER TABLE ledger.coding_moin DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.coding_moin2; " +
                "ALTER TABLE ledger.coding_moin2 DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.coding_tafsili; " +
                "ALTER TABLE ledger.coding_tafsili DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.journal_entries; " +
                "ALTER TABLE ledger.journal_entries DISABLE ROW LEVEL SECURITY;");
            migrationBuilder.Sql(
                "DROP POLICY IF EXISTS tenant_isolation ON ledger.journal_lines; " +
                "ALTER TABLE ledger.journal_lines DISABLE ROW LEVEL SECURITY;");
        }
    }
}
