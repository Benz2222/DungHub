using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Interview;
using DungHub.Business.Jobs;
using DungHub.Business.Roadmap;
using DungHub.Business.Schedule;
using DungHub.Business.Wallet;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Common;

/// <summary>
/// The database as the business layer sees it. Every set is already filtered to the current user,
/// so services cannot forget the UserId condition.
/// </summary>
public interface IAppDbContext
{
    DbSet<RoadmapPhase> RoadmapPhases { get; }
    DbSet<RoadmapTask> RoadmapTasks { get; }
    DbSet<Certificate> Certificates { get; }
    DbSet<JobApplication> JobApplications { get; }
    DbSet<ApplicationEvent> ApplicationEvents { get; }
    DbSet<CvVersion> CvVersions { get; }
    DbSet<JdAnalysis> JdAnalyses { get; }
    DbSet<AiUsage> AiUsages { get; }
    DbSet<ScheduleItem> ScheduleItems { get; }
    DbSet<Reminder> Reminders { get; }
    DbSet<ExpenseCategory> ExpenseCategories { get; }
    DbSet<Expense> Expenses { get; }
    DbSet<Budget> Budgets { get; }
    DbSet<InterviewQuestion> InterviewQuestions { get; }
    DbSet<InterviewSession> InterviewSessions { get; }
    DbSet<InterviewAnswer> InterviewAnswers { get; }
    DbSet<DailyCodingStat> DailyCodingStats { get; }

    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

/// <summary>Who the current unit of work belongs to: the signed-in user, or the user a background job runs for.</summary>
public interface ICurrentUser
{
    Guid? Id { get; }
}

public sealed record AppUserInfo(Guid Id, string Email, string DisplayName, bool EmailConfirmed, string? GitHubUsername = null);

public interface IUserDirectory
{
    Task<IReadOnlyList<AppUserInfo>> ListAsync(CancellationToken ct);
    Task<string?> GetGitHubUsernameAsync(Guid userId, CancellationToken ct);
}

public interface IEmailSender
{
    bool IsConfigured { get; }
    Task SendAsync(string to, string subject, string body, CancellationToken ct);
}
