// حسابدار همیار ERP — DocumentJournal — Infrastructure: DbContext (schema «ledger»)
// گارد G3/G4: فقط دسترسی به schema خود؛ سال مالی از قرارداد FiscalCalendar و شرکت از قرارداد Subscription می‌آید.
using Hesabdar.Modules.DocumentJournal.Domain;
using Microsoft.EntityFrameworkCore;

namespace Hesabdar.Modules.DocumentJournal.Infrastructure;

public class LedgerDbContext(DbContextOptions<LedgerDbContext> options) : DbContext(options)
{
    public const string Schema = "ledger";

    public DbSet<ChartVersion> ChartVersions => Set<ChartVersion>();
    public DbSet<CodingGroup> CodingGroups => Set<CodingGroup>();
    public DbSet<CodingKl> CodingKls => Set<CodingKl>();
    public DbSet<CodingMoin> CodingMoins => Set<CodingMoin>();
    public DbSet<CodingMoin2> CodingMoin2s => Set<CodingMoin2>();
    public DbSet<CodingTafsili> CodingTafsilis => Set<CodingTafsili>();
    public DbSet<JournalEntry> JournalEntries => Set<JournalEntry>();
    public DbSet<JournalLine> JournalLines => Set<JournalLine>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema(Schema);

        mb.Entity<ChartVersion>(e =>
        {
            e.ToTable("chart_versions");
            e.HasIndex(x => new { x.CompanyId, x.VersionNo }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<CodingGroup>(e =>
        {
            e.ToTable("coding_groups");
            e.Property(x => x.Name).IsRequired();
            e.HasIndex(x => new { x.ChartVersionId, x.Name }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<CodingKl>(e =>
        {
            e.ToTable("coding_kl");
            e.Property(x => x.Code).IsRequired();
            e.Property(x => x.Name).IsRequired();
            // کدینگ یونیک — کد کل در هر نسخه یکتاست (ADR-020)
            e.HasIndex(x => new { x.ChartVersionId, x.Code }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<CodingMoin>(e =>
        {
            e.ToTable("coding_moin");
            e.Property(x => x.Code).IsRequired();
            e.Property(x => x.Name).IsRequired();
            // کد معین ۶ رقمی «مستقل» — یونیک در کل سطح معین نسخه (بدون هم‌پیوندی با کد کل)
            e.HasIndex(x => new { x.ChartVersionId, x.Code }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<CodingMoin2>(e =>
        {
            e.ToTable("coding_moin2");
            e.Property(x => x.Code).IsRequired();
            e.HasIndex(x => new { x.ChartVersionId, x.Code }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<CodingTafsili>(e =>
        {
            e.ToTable("coding_tafsili");
            e.Property(x => x.Code).IsRequired();
            e.HasIndex(x => new { x.ChartVersionId, x.Code }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<JournalEntry>(e =>
        {
            e.ToTable("journal_entries");
            e.Property(x => x.DocType).IsRequired();
            e.HasIndex(x => new { x.CompanyId, x.FiscalYearId, x.DocNo }).IsUnique();
            e.HasIndex(x => new { x.CompanyId, x.FiscalYearId, x.RegNo }).IsUnique();
            e.HasIndex(x => new { x.TenantId, x.FiscalYearId });
            e.HasIndex(x => x.Description).HasMethod("gin").HasOperators("gin_trgm_ops");
        });
        mb.Entity<JournalLine>(e =>
        {
            e.ToTable("journal_lines");
            e.Property(x => x.AccountCode).IsRequired();
            e.Property(x => x.AccountName).IsRequired();
            e.HasIndex(x => new { x.EntryId, x.LineNo }).IsUnique();
            e.HasIndex(x => new { x.TenantId, x.AccountCode });
        });
    }
}
