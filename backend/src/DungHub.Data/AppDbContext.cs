using System.Linq.Expressions;
using System.Reflection;
using System.Text.Json;
using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Business.Interview;
using DungHub.Business.Jobs;
using DungHub.Business.Roadmap;
using DungHub.Business.Schedule;
using DungHub.Business.Wallet;
using DungHub.Data.Identity;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace DungHub.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options, ICurrentUser currentUser, TimeProvider time)
    : IdentityUserContext<AppUser, Guid>(options), IAppDbContext, IDataProtectionKeyContext
{
    public DbSet<RoadmapPhase> RoadmapPhases => Set<RoadmapPhase>();
    public DbSet<RoadmapTask> RoadmapTasks => Set<RoadmapTask>();
    public DbSet<Certificate> Certificates => Set<Certificate>();
    public DbSet<JobApplication> JobApplications => Set<JobApplication>();
    public DbSet<ApplicationEvent> ApplicationEvents => Set<ApplicationEvent>();
    public DbSet<CvVersion> CvVersions => Set<CvVersion>();
    public DbSet<JdAnalysis> JdAnalyses => Set<JdAnalysis>();
    public DbSet<AiUsage> AiUsages => Set<AiUsage>();
    public DbSet<ScheduleItem> ScheduleItems => Set<ScheduleItem>();
    public DbSet<Reminder> Reminders => Set<Reminder>();
    public DbSet<ExpenseCategory> ExpenseCategories => Set<ExpenseCategory>();
    public DbSet<Expense> Expenses => Set<Expense>();
    public DbSet<Budget> Budgets => Set<Budget>();
    public DbSet<InterviewQuestion> InterviewQuestions => Set<InterviewQuestion>();
    public DbSet<InterviewSession> InterviewSessions => Set<InterviewSession>();
    public DbSet<InterviewAnswer> InterviewAnswers => Set<InterviewAnswer>();
    public DbSet<DailyCodingStat> DailyCodingStats => Set<DailyCodingStat>();
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    /// <summary>Read by the query filters on every query. No user means no rows.</summary>
    private Guid CurrentUserId => currentUser.Id ?? Guid.Empty;

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) =>
        SaveChangesAsync(acceptAllChangesOnSuccess: true, cancellationToken);

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        StampEntities();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        StampEntities();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    private void StampEntities()
    {
        var now = time.GetUtcNow();
        foreach (var entry in ChangeTracker.Entries<Entity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.UserId = currentUser.Id ?? throw new InvalidOperationException("Cannot save business data without a current user.");
                entry.Entity.CreatedAt = now;
                entry.Entity.UpdatedAt = now;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
            }
        }
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // timestamptz only accepts UTC, so every instant is converted on the way in.
        configurationBuilder.Properties<DateTimeOffset>().HaveConversion<UtcConverter>();

        // Enums are stored as text; ConfigureEntities adds the matching check constraints.
        configurationBuilder.Properties<Enum>().HaveConversion<string>().HaveMaxLength(30);
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<AppUser>(b =>
        {
            b.ToTable("users");
            b.Property(u => u.DisplayName).HasMaxLength(100);
            b.Property(u => u.GitHubUsername).HasColumnName("github_username").HasMaxLength(39);
        });
        builder.Entity<Microsoft.AspNetCore.Identity.IdentityUserClaim<Guid>>().ToTable("user_claims");
        builder.Entity<Microsoft.AspNetCore.Identity.IdentityUserLogin<Guid>>().ToTable("user_logins");
        builder.Entity<Microsoft.AspNetCore.Identity.IdentityUserToken<Guid>>().ToTable("user_tokens");

        builder.Entity<RoadmapPhase>(b =>
        {
            b.Property(p => p.Title).HasMaxLength(200);
            b.Property(p => p.SeedKey).HasMaxLength(50);
            b.HasMany(p => p.Tasks).WithOne(t => t.Phase).HasForeignKey(t => t.PhaseId).OnDelete(DeleteBehavior.Cascade);
            b.HasIndex(p => new { p.UserId, p.SeedKey }).IsUnique();
        });
        builder.Entity<RoadmapTask>(b =>
        {
            b.Property(t => t.Title).HasMaxLength(300);
            b.Property(t => t.Link).HasMaxLength(500);
            b.Property(t => t.SeedKey).HasMaxLength(50);
            b.HasIndex(t => new { t.UserId, t.SeedKey }).IsUnique();
        });
        builder.Entity<Certificate>(b =>
        {
            b.Property(c => c.Name).HasMaxLength(200);
            b.Property(c => c.Issuer).HasMaxLength(200);
            b.Property(c => c.CredentialUrl).HasMaxLength(500);
            b.HasOne(c => c.Task).WithOne().HasForeignKey<Certificate>(c => c.TaskId).OnDelete(DeleteBehavior.SetNull);
        });

        builder.Entity<JobApplication>(b =>
        {
            b.Property(a => a.Company).HasMaxLength(200);
            b.Property(a => a.Position).HasMaxLength(200);
            b.Property(a => a.JobUrl).HasMaxLength(1000);
            b.HasMany(a => a.Events).WithOne().HasForeignKey(e => e.ApplicationId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany<JdAnalysis>().WithOne().HasForeignKey(x => x.ApplicationId).OnDelete(DeleteBehavior.Cascade);
            b.HasOne<ScheduleItem>().WithOne().HasForeignKey<ScheduleItem>(s => s.ApplicationId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany<InterviewSession>().WithOne().HasForeignKey(s => s.ApplicationId).OnDelete(DeleteBehavior.SetNull);
        });
        builder.Entity<CvVersion>(b =>
        {
            b.Property(c => c.Name).HasMaxLength(150);
            b.HasMany<JdAnalysis>().WithOne(x => x.CvVersion).HasForeignKey(x => x.CvVersionId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<JdAnalysis>(b =>
        {
            b.Property(x => x.InputHash).HasMaxLength(64);
            b.Property(x => x.Provider).HasMaxLength(30);
            b.Property(x => x.Model).HasMaxLength(100);
            AsJson(b.Property(x => x.MatchedSkills));
            AsJson(b.Property(x => x.MissingSkills));
            AsJson(b.Property(x => x.Suggestions));
            b.HasIndex(x => new { x.ApplicationId, x.InputHash }).IsUnique();
            b.ToTable(t => t.HasCheckConstraint("ck_jd_analyses_score", "score BETWEEN 0 AND 100"));
        });
        builder.Entity<AiUsage>().HasIndex(u => new { u.UserId, u.Feature, u.UsedOn }).IsUnique();

        builder.Entity<ScheduleItem>(b =>
        {
            b.Property(s => s.Title).HasMaxLength(200);
            b.Property(s => s.Location).HasMaxLength(200);
            b.HasMany(s => s.Reminders).WithOne(r => r.ScheduleItem).HasForeignKey(r => r.ScheduleItemId).OnDelete(DeleteBehavior.Cascade);
            b.HasIndex(s => new { s.UserId, s.StartsAt });
        });
        builder.Entity<Reminder>().HasIndex(r => new { r.ScheduleItemId, r.RemindAt }).IsUnique();

        builder.Entity<ExpenseCategory>(b =>
        {
            b.Property(c => c.Name).HasMaxLength(60);
            b.Property(c => c.Color).HasMaxLength(20);
            b.Property(c => c.Icon).HasMaxLength(20);
            b.HasIndex(c => new { c.UserId, c.Name }).IsUnique();
            b.HasMany<Budget>().WithOne().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<Expense>(b =>
        {
            b.Property(e => e.Title).HasMaxLength(200);
            b.HasOne(e => e.Category).WithMany().HasForeignKey(e => e.CategoryId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(e => new { e.UserId, e.SpentOn });
            b.ToTable(t => t.HasCheckConstraint("ck_expenses_amount", "amount > 0"));
        });
        builder.Entity<Budget>(b =>
        {
            b.HasIndex(x => new { x.UserId, x.Month, x.CategoryId }).IsUnique().AreNullsDistinct(false);
            b.ToTable(t => t.HasCheckConstraint("ck_budgets_amount", "amount > 0"));
        });

        builder.Entity<InterviewQuestion>(b =>
        {
            b.Property(q => q.Topic).HasMaxLength(80);
            b.Property(q => q.Question).HasMaxLength(1000);
            b.HasMany<InterviewAnswer>().WithOne().HasForeignKey(a => a.QuestionId).OnDelete(DeleteBehavior.SetNull);
        });
        builder.Entity<InterviewSession>(b =>
        {
            b.Property(s => s.Title).HasMaxLength(450);
            b.HasMany(s => s.Answers).WithOne().HasForeignKey(a => a.SessionId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<InterviewAnswer>(b =>
        {
            b.Property(a => a.QuestionText).HasMaxLength(1000);
            b.ToTable(t => t.HasCheckConstraint("ck_interview_answers_score", "score BETWEEN 0 AND 100"));
        });
        builder.Entity<DailyCodingStat>().HasIndex(s => new { s.UserId, s.Date }).IsUnique();

        var configure = typeof(AppDbContext).GetMethod(nameof(ConfigureEntity), BindingFlags.Instance | BindingFlags.NonPublic)!;
        foreach (var type in builder.Model.GetEntityTypes().Select(e => e.ClrType).Where(typeof(Entity).IsAssignableFrom).ToList())
        {
            configure.MakeGenericMethod(type).Invoke(this, [builder]);
        }
    }

    /// <summary>Rules every business table shares: owner, per-user filter, and allowed enum values.</summary>
    private void ConfigureEntity<T>(ModelBuilder builder)
        where T : Entity
    {
        builder.Entity<T>(b =>
        {
            b.Property(e => e.Id).ValueGeneratedNever();
            b.HasOne<AppUser>().WithMany().HasForeignKey(e => e.UserId).OnDelete(DeleteBehavior.Cascade);
            Expression<Func<T, bool>> ownRows = e => e.UserId == CurrentUserId;
            b.HasQueryFilter(ownRows);

            foreach (var property in b.Metadata.GetProperties().ToList())
            {
                var type = Nullable.GetUnderlyingType(property.ClrType) ?? property.ClrType;
                if (type.IsEnum)
                {
                    var column = ToSnakeCase(property.Name);
                    var allowed = string.Join(", ", Enum.GetNames(type).Select(n => $"'{n}'"));
                    b.ToTable(t => t.HasCheckConstraint($"ck_{ToSnakeCase(typeof(T).Name)}_{column}", $"{column} IN ({allowed})"));
                }
            }
        });
    }

    private static string ToSnakeCase(string name) =>
        string.Concat(name.Select((c, i) => i > 0 && char.IsUpper(c) ? $"_{char.ToLowerInvariant(c)}" : $"{char.ToLowerInvariant(c)}"));

    private static void AsJson(PropertyBuilder<List<string>> property) => property
        .HasColumnType("jsonb")
        .HasConversion(
            v => JsonSerializer.Serialize(v, JsonSerializerOptions.Web),
            v => JsonSerializer.Deserialize<List<string>>(v, JsonSerializerOptions.Web) ?? new List<string>(),
            new ValueComparer<List<string>>(
                (a, b) => (a ?? new()).SequenceEqual(b ?? new()),
                v => v.Aggregate(0, (hash, s) => HashCode.Combine(hash, s)),
                v => v.ToList()));

    private sealed class UtcConverter() : ValueConverter<DateTimeOffset, DateTimeOffset>(v => v.ToUniversalTime(), v => v);
}
