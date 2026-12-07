// حسابدار همیار ERP — Application وابستگی‌های Subscription & Licensing
// هر ماژول Infrastructure پیاده‌سازی خودش را دارد؛ این پروژه فقط DbContext + پیاده‌سازی قراردادها را نگه می‌دارد.
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;

namespace Hesabdar.Modules.SubscriptionLicensing.Infrastructure;

/// <summary>DbContext مالک schema «subscription» — گارد G3: فقط به schema خود دسترسی دارد</summary>
public class SubscriptionDbContext(DbContextOptions<SubscriptionDbContext> options) : DbContext(options)
{
    public const string Schema = "subscription";

    public DbSet<Domain.Tenant> Tenants => Set<Domain.Tenant>();
    public DbSet<Domain.Company> Companies => Set<Domain.Company>();
    public DbSet<Domain.Subscription> Subscriptions => Set<Domain.Subscription>();
    public DbSet<Domain.Plan> Plans => Set<Domain.Plan>();
    public DbSet<Domain.LicenseActivation> LicenseActivations => Set<Domain.LicenseActivation>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema(Schema);
        mb.Entity<Domain.Tenant>(e =>
        {
            e.ToTable("tenants");
            e.Property(x => x.Slug).IsRequired();
            e.HasIndex(x => x.Slug).IsUnique();
        });
        mb.Entity<Domain.Company>(e =>
        {
            e.ToTable("companies");
            e.Property(x => x.CompanyCode).IsRequired();
            e.Property(x => x.Title).IsRequired();
            e.HasIndex(x => new { x.TenantId, x.CompanyCode }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<Domain.Subscription>(e =>
        {
            e.ToTable("subscriptions");
            e.Property(x => x.Status).IsRequired();
            e.HasIndex(x => new { x.TenantId, x.Status });
        });
        mb.Entity<Domain.Plan>(e =>
        {
            e.ToTable("plans");
            e.Property(x => x.Code).IsRequired();
            e.HasIndex(x => x.Code).IsUnique();
            e.HasIndex(x => x.ModuleCodes).HasMethod("gin");
        });
        mb.Entity<Domain.LicenseActivation>(e =>
        {
            e.ToTable("license_activations");
            e.Property(x => x.LicenseSerial).IsRequired();
            e.HasIndex(x => new { x.TenantId, x.LicenseSerial });
            e.HasIndex(x => x.ModuleCodes).HasMethod("gin");
        });
    }
}
