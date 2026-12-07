using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Hesabdar.Modules.DocumentJournal.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // پسوند pg_trgm برای نمایه GIN جستجوی شرح سند (gin_trgm_ops) — پیش از ساخت نمایه‌ها
            migrationBuilder.Sql("CREATE EXTENSION IF NOT EXISTS pg_trgm;");
            migrationBuilder.EnsureSchema(
                name: "ledger");

            migrationBuilder.CreateTable(
                name: "chart_versions",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    version_no = table.Column<int>(type: "integer", nullable: false),
                    title = table.Column<string>(type: "text", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_chart_versions", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "coding_groups",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    chart_version_id = table.Column<Guid>(type: "uuid", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_coding_groups", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "coding_kl",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    chart_version_id = table.Column<Guid>(type: "uuid", nullable: false),
                    group_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code = table.Column<string>(type: "text", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    nature = table.Column<int>(type: "integer", nullable: false),
                    statement = table.Column<string>(type: "text", nullable: false),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_coding_kl", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "coding_moin",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    chart_version_id = table.Column<Guid>(type: "uuid", nullable: false),
                    kl_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code = table.Column<string>(type: "text", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    nature = table.Column<int>(type: "integer", nullable: false),
                    statement = table.Column<string>(type: "text", nullable: false),
                    temp = table.Column<int>(type: "integer", nullable: true),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_coding_moin", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "coding_moin2",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    chart_version_id = table.Column<Guid>(type: "uuid", nullable: false),
                    moin_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code = table.Column<string>(type: "text", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_coding_moin2", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "coding_tafsili",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    chart_version_id = table.Column<Guid>(type: "uuid", nullable: false),
                    moin_id = table.Column<Guid>(type: "uuid", nullable: false),
                    code = table.Column<string>(type: "text", nullable: false),
                    name = table.Column<string>(type: "text", nullable: false),
                    kind = table.Column<int>(type: "integer", nullable: false),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_coding_tafsili", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "journal_entries",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    fiscal_year_id = table.Column<Guid>(type: "uuid", nullable: false),
                    reg_no = table.Column<long>(type: "bigint", nullable: false),
                    doc_no = table.Column<long>(type: "bigint", nullable: false),
                    doc_date = table.Column<DateOnly>(type: "date", nullable: false),
                    doc_type = table.Column<string>(type: "text", nullable: false),
                    status = table.Column<int>(type: "integer", nullable: false),
                    description = table.Column<string>(type: "text", nullable: true),
                    currency_unit = table.Column<string>(type: "text", nullable: false),
                    total_debit = table.Column<long>(type: "bigint", nullable: false),
                    total_credit = table.Column<long>(type: "bigint", nullable: false),
                    allow_unbalanced = table.Column<bool>(type: "boolean", nullable: false),
                    sorted = table.Column<bool>(type: "boolean", nullable: false),
                    pre_ledger = table.Column<bool>(type: "boolean", nullable: false),
                    source_entry_id = table.Column<Guid>(type: "uuid", nullable: true),
                    source_module = table.Column<string>(type: "text", nullable: true),
                    created_by = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    updated_by = table.Column<Guid>(type: "uuid", nullable: true),
                    finalized_at_user = table.Column<Guid>(type: "uuid", nullable: true),
                    finalized_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    locked_at = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_journal_entries", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "journal_lines",
                schema: "ledger",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    tenant_id = table.Column<Guid>(type: "uuid", nullable: false),
                    company_id = table.Column<Guid>(type: "uuid", nullable: false),
                    fiscal_year_id = table.Column<Guid>(type: "uuid", nullable: false),
                    entry_id = table.Column<Guid>(type: "uuid", nullable: false),
                    line_no = table.Column<int>(type: "integer", nullable: false),
                    account_id = table.Column<Guid>(type: "uuid", nullable: false),
                    account_code = table.Column<string>(type: "text", nullable: false),
                    account_name = table.Column<string>(type: "text", nullable: false),
                    tafsil_name = table.Column<string>(type: "text", nullable: true),
                    cost_center = table.Column<string>(type: "text", nullable: true),
                    project = table.Column<string>(type: "text", nullable: true),
                    debit = table.Column<long>(type: "bigint", nullable: false),
                    credit = table.Column<long>(type: "bigint", nullable: false),
                    row_version = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_journal_lines", x => x.id);
                });

            migrationBuilder.CreateIndex(
                name: "ix_chart_versions_company_id_version_no",
                schema: "ledger",
                table: "chart_versions",
                columns: new[] { "company_id", "version_no" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_chart_versions_tenant_id",
                schema: "ledger",
                table: "chart_versions",
                column: "tenant_id");

            migrationBuilder.CreateIndex(
                name: "ix_coding_groups_chart_version_id_name",
                schema: "ledger",
                table: "coding_groups",
                columns: new[] { "chart_version_id", "name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_coding_groups_tenant_id",
                schema: "ledger",
                table: "coding_groups",
                column: "tenant_id");

            migrationBuilder.CreateIndex(
                name: "ix_coding_kl_chart_version_id_code",
                schema: "ledger",
                table: "coding_kl",
                columns: new[] { "chart_version_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_coding_kl_tenant_id",
                schema: "ledger",
                table: "coding_kl",
                column: "tenant_id");

            migrationBuilder.CreateIndex(
                name: "ix_coding_moin_chart_version_id_code",
                schema: "ledger",
                table: "coding_moin",
                columns: new[] { "chart_version_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_coding_moin_tenant_id",
                schema: "ledger",
                table: "coding_moin",
                column: "tenant_id");

            migrationBuilder.CreateIndex(
                name: "ix_coding_moin2_chart_version_id_code",
                schema: "ledger",
                table: "coding_moin2",
                columns: new[] { "chart_version_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_coding_moin2_tenant_id",
                schema: "ledger",
                table: "coding_moin2",
                column: "tenant_id");

            migrationBuilder.CreateIndex(
                name: "ix_coding_tafsili_chart_version_id_code",
                schema: "ledger",
                table: "coding_tafsili",
                columns: new[] { "chart_version_id", "code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_coding_tafsili_tenant_id",
                schema: "ledger",
                table: "coding_tafsili",
                column: "tenant_id");

            migrationBuilder.CreateIndex(
                name: "ix_journal_entries_company_id_fiscal_year_id_doc_no",
                schema: "ledger",
                table: "journal_entries",
                columns: new[] { "company_id", "fiscal_year_id", "doc_no" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_journal_entries_company_id_fiscal_year_id_reg_no",
                schema: "ledger",
                table: "journal_entries",
                columns: new[] { "company_id", "fiscal_year_id", "reg_no" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_journal_entries_description",
                schema: "ledger",
                table: "journal_entries",
                column: "description")
                .Annotation("Npgsql:IndexMethod", "gin")
                .Annotation("Npgsql:IndexOperators", new[] { "gin_trgm_ops" });

            migrationBuilder.CreateIndex(
                name: "ix_journal_entries_tenant_id_fiscal_year_id",
                schema: "ledger",
                table: "journal_entries",
                columns: new[] { "tenant_id", "fiscal_year_id" });

            migrationBuilder.CreateIndex(
                name: "ix_journal_lines_entry_id_line_no",
                schema: "ledger",
                table: "journal_lines",
                columns: new[] { "entry_id", "line_no" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "ix_journal_lines_tenant_id_account_code",
                schema: "ledger",
                table: "journal_lines",
                columns: new[] { "tenant_id", "account_code" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "chart_versions",
                schema: "ledger");

            migrationBuilder.DropTable(
                name: "coding_groups",
                schema: "ledger");

            migrationBuilder.DropTable(
                name: "coding_kl",
                schema: "ledger");

            migrationBuilder.DropTable(
                name: "coding_moin",
                schema: "ledger");

            migrationBuilder.DropTable(
                name: "coding_moin2",
                schema: "ledger");

            migrationBuilder.DropTable(
                name: "coding_tafsili",
                schema: "ledger");

            migrationBuilder.DropTable(
                name: "journal_entries",
                schema: "ledger");

            migrationBuilder.DropTable(
                name: "journal_lines",
                schema: "ledger");
        }
    }
}
