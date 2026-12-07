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
            migrationBuilder.EnsureSchema(
                name: "ledger");

            migrationBuilder.CreateTable(
                name: "chart_versions",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    VersionNo = table.Column<int>(type: "integer", nullable: false),
                    Title = table.Column<string>(type: "text", nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_chart_versions", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "coding_groups",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    ChartVersionId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_coding_groups", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "coding_kl",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    ChartVersionId = table.Column<Guid>(type: "uuid", nullable: false),
                    GroupId = table.Column<Guid>(type: "uuid", nullable: false),
                    Code = table.Column<string>(type: "text", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    Nature = table.Column<int>(type: "integer", nullable: false),
                    Statement = table.Column<string>(type: "text", nullable: false),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_coding_kl", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "coding_moin",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    ChartVersionId = table.Column<Guid>(type: "uuid", nullable: false),
                    KlId = table.Column<Guid>(type: "uuid", nullable: false),
                    Code = table.Column<string>(type: "text", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    Nature = table.Column<int>(type: "integer", nullable: false),
                    Statement = table.Column<string>(type: "text", nullable: false),
                    Temp = table.Column<int>(type: "integer", nullable: true),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_coding_moin", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "coding_moin2",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    ChartVersionId = table.Column<Guid>(type: "uuid", nullable: false),
                    MoinId = table.Column<Guid>(type: "uuid", nullable: false),
                    Code = table.Column<string>(type: "text", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_coding_moin2", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "coding_tafsili",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    ChartVersionId = table.Column<Guid>(type: "uuid", nullable: false),
                    MoinId = table.Column<Guid>(type: "uuid", nullable: false),
                    Code = table.Column<string>(type: "text", nullable: false),
                    Name = table.Column<string>(type: "text", nullable: false),
                    Kind = table.Column<int>(type: "integer", nullable: false),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_coding_tafsili", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "journal_entries",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    FiscalYearId = table.Column<Guid>(type: "uuid", nullable: false),
                    RegNo = table.Column<long>(type: "bigint", nullable: false),
                    DocNo = table.Column<long>(type: "bigint", nullable: false),
                    DocDate = table.Column<DateOnly>(type: "date", nullable: false),
                    DocType = table.Column<string>(type: "text", nullable: false),
                    Status = table.Column<int>(type: "integer", nullable: false),
                    Description = table.Column<string>(type: "text", nullable: true),
                    CurrencyUnit = table.Column<string>(type: "text", nullable: false),
                    TotalDebit = table.Column<long>(type: "bigint", nullable: false),
                    TotalCredit = table.Column<long>(type: "bigint", nullable: false),
                    AllowUnbalanced = table.Column<bool>(type: "boolean", nullable: false),
                    Sorted = table.Column<bool>(type: "boolean", nullable: false),
                    PreLedger = table.Column<bool>(type: "boolean", nullable: false),
                    SourceEntryId = table.Column<Guid>(type: "uuid", nullable: true),
                    SourceModule = table.Column<string>(type: "text", nullable: true),
                    CreatedBy = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    UpdatedBy = table.Column<Guid>(type: "uuid", nullable: true),
                    FinalizedAtUser = table.Column<Guid>(type: "uuid", nullable: true),
                    FinalizedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LockedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_journal_entries", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "journal_lines",
                schema: "ledger",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    TenantId = table.Column<Guid>(type: "uuid", nullable: false),
                    CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                    FiscalYearId = table.Column<Guid>(type: "uuid", nullable: false),
                    EntryId = table.Column<Guid>(type: "uuid", nullable: false),
                    LineNo = table.Column<int>(type: "integer", nullable: false),
                    AccountId = table.Column<Guid>(type: "uuid", nullable: false),
                    AccountCode = table.Column<string>(type: "text", nullable: false),
                    AccountName = table.Column<string>(type: "text", nullable: false),
                    TafsilName = table.Column<string>(type: "text", nullable: true),
                    CostCenter = table.Column<string>(type: "text", nullable: true),
                    Project = table.Column<string>(type: "text", nullable: true),
                    Debit = table.Column<long>(type: "bigint", nullable: false),
                    Credit = table.Column<long>(type: "bigint", nullable: false),
                    RowVersion = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_journal_lines", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_chart_versions_CompanyId_VersionNo",
                schema: "ledger",
                table: "chart_versions",
                columns: new[] { "CompanyId", "VersionNo" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_chart_versions_TenantId",
                schema: "ledger",
                table: "chart_versions",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_coding_groups_ChartVersionId_Name",
                schema: "ledger",
                table: "coding_groups",
                columns: new[] { "ChartVersionId", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_coding_groups_TenantId",
                schema: "ledger",
                table: "coding_groups",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_coding_kl_ChartVersionId_Code",
                schema: "ledger",
                table: "coding_kl",
                columns: new[] { "ChartVersionId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_coding_kl_TenantId",
                schema: "ledger",
                table: "coding_kl",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_coding_moin_ChartVersionId_Code",
                schema: "ledger",
                table: "coding_moin",
                columns: new[] { "ChartVersionId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_coding_moin_TenantId",
                schema: "ledger",
                table: "coding_moin",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_coding_moin2_ChartVersionId_Code",
                schema: "ledger",
                table: "coding_moin2",
                columns: new[] { "ChartVersionId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_coding_moin2_TenantId",
                schema: "ledger",
                table: "coding_moin2",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_coding_tafsili_ChartVersionId_Code",
                schema: "ledger",
                table: "coding_tafsili",
                columns: new[] { "ChartVersionId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_coding_tafsili_TenantId",
                schema: "ledger",
                table: "coding_tafsili",
                column: "TenantId");

            migrationBuilder.CreateIndex(
                name: "IX_journal_entries_CompanyId_FiscalYearId_DocNo",
                schema: "ledger",
                table: "journal_entries",
                columns: new[] { "CompanyId", "FiscalYearId", "DocNo" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_journal_entries_CompanyId_FiscalYearId_RegNo",
                schema: "ledger",
                table: "journal_entries",
                columns: new[] { "CompanyId", "FiscalYearId", "RegNo" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_journal_entries_Description",
                schema: "ledger",
                table: "journal_entries",
                column: "Description")
                .Annotation("Npgsql:IndexMethod", "gin")
                .Annotation("Npgsql:IndexOperators", new[] { "gin_trgm_ops" });

            migrationBuilder.CreateIndex(
                name: "IX_journal_entries_TenantId_FiscalYearId",
                schema: "ledger",
                table: "journal_entries",
                columns: new[] { "TenantId", "FiscalYearId" });

            migrationBuilder.CreateIndex(
                name: "IX_journal_lines_EntryId_LineNo",
                schema: "ledger",
                table: "journal_lines",
                columns: new[] { "EntryId", "LineNo" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_journal_lines_TenantId_AccountCode",
                schema: "ledger",
                table: "journal_lines",
                columns: new[] { "TenantId", "AccountCode" });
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
