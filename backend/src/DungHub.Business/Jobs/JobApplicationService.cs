using DungHub.Business.Common;
using DungHub.Business.Schedule;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Jobs;

public sealed class JobApplicationService(IAppDbContext db, ReminderPlanner reminders, TimeProvider time)
{
    /// <summary>"Waiting" means sent and not yet decided.</summary>
    public static readonly ApplicationStatus[] WaitingStatuses = [ApplicationStatus.Applied, ApplicationStatus.Interview];

    public async Task<IReadOnlyList<ApplicationSummaryDto>> ListAsync(CancellationToken ct) =>
        await db.JobApplications.AsNoTracking()
            .OrderByDescending(a => a.UpdatedAt)
            .Select(a => new ApplicationSummaryDto(
                a.Id, a.Company, a.Position, a.Status, a.AppliedOn, a.InterviewAt,
                db.JdAnalyses.Where(x => x.ApplicationId == a.Id).OrderByDescending(x => x.CreatedAt).Select(x => (int?)x.Score).FirstOrDefault()))
            .ToListAsync(ct);

    public async Task<ApplicationDetailDto> GetAsync(Guid id, CancellationToken ct)
    {
        var a = await db.JobApplications.AsNoTracking().Include(x => x.Events).FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw NotFound();
        var analyses = await db.JdAnalyses.AsNoTracking().Include(x => x.CvVersion)
            .Where(x => x.ApplicationId == id).OrderByDescending(x => x.CreatedAt).ToListAsync(ct);

        return new ApplicationDetailDto(
            a.Id, a.Company, a.Position, a.Status, a.JobUrl, a.JobDescription, a.AppliedOn, a.InterviewAt, a.Note,
            [.. a.Events.OrderByDescending(e => e.OccurredAt).ThenByDescending(e => e.Id).Select(e => new ApplicationEventDto(e.FromStatus, e.ToStatus, e.OccurredAt))],
            [.. analyses.Select(JdAnalysisService.ToDto)]);
    }

    public async Task<ApplicationDetailDto> CreateAsync(SaveApplicationRequest request, CancellationToken ct)
    {
        var application = new JobApplication { Company = request.Company, Position = request.Position };
        db.JobApplications.Add(application);
        Apply(application, request);
        SetStatus(application, request.Status, isNew: true);
        await SyncInterviewAsync(application, ct);
        await db.SaveChangesAsync(ct);
        return await GetAsync(application.Id, ct);
    }

    public async Task<ApplicationDetailDto> UpdateAsync(Guid id, SaveApplicationRequest request, CancellationToken ct)
    {
        var application = await FindAsync(id, ct);
        Apply(application, request);
        SetStatus(application, request.Status, isNew: false);
        await SyncInterviewAsync(application, ct);
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task<ApplicationDetailDto> ChangeStatusAsync(Guid id, ApplicationStatus status, CancellationToken ct)
    {
        var application = await FindAsync(id, ct);
        SetStatus(application, status, isNew: false);
        await SyncInterviewAsync(application, ct);
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        db.JobApplications.Remove(await FindAsync(id, ct));
        await db.SaveChangesAsync(ct);
    }

    private static void Apply(JobApplication a, SaveApplicationRequest r)
    {
        a.Company = r.Company.Trim();
        a.Position = r.Position.Trim();
        a.JobUrl = r.JobUrl.TrimToNull();
        a.JobDescription = r.JobDescription.TrimToNull();
        a.AppliedOn = r.AppliedOn;
        a.InterviewAt = r.InterviewAt;
        a.Note = r.Note.TrimToNull();
    }

    private void SetStatus(JobApplication a, ApplicationStatus status, bool isNew)
    {
        if (!isNew && a.Status == status)
        {
            return;
        }

        db.ApplicationEvents.Add(new ApplicationEvent
        {
            ApplicationId = a.Id,
            FromStatus = isNew ? null : a.Status,
            ToStatus = status,
            OccurredAt = time.GetUtcNow(),
        });
        a.Status = status;
        if (status == ApplicationStatus.Applied)
        {
            a.AppliedOn ??= time.VietnamToday();
        }
    }

    /// <summary>Keeps one schedule item per application in step with its interview date, in the same transaction.</summary>
    private async Task SyncInterviewAsync(JobApplication a, CancellationToken ct)
    {
        var item = await db.ScheduleItems.Include(s => s.Reminders).FirstOrDefaultAsync(s => s.ApplicationId == a.Id, ct);
        var closed = a.Status is ApplicationStatus.Rejected or ApplicationStatus.Withdrawn;
        if (a.InterviewAt is not { } interviewAt || closed)
        {
            if (item is not null)
            {
                db.ScheduleItems.Remove(item);
            }

            return;
        }

        if (item is null)
        {
            item = new ScheduleItem { Title = "", Type = ScheduleItemType.Interview, ApplicationId = a.Id, ReminderDays = [1, 2] };
            db.ScheduleItems.Add(item);
        }

        item.Title = Text.Truncate($"Phỏng vấn {a.Company}", 200);
        item.StartsAt = interviewAt;
        reminders.Sync(item);
    }

    private async Task<JobApplication> FindAsync(Guid id, CancellationToken ct) =>
        await db.JobApplications.FirstOrDefaultAsync(a => a.Id == id, ct) ?? throw NotFound();

    private static NotFoundException NotFound() => new("Không tìm thấy đơn ứng tuyển này.");
}
