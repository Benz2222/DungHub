using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Business.Jobs;
using DungHub.Business.Roadmap;
using DungHub.Business.Schedule;
using DungHub.Business.Wallet;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Home;

public sealed record TodayDto(
    DateOnly Date,
    IReadOnlyList<RoadmapPhaseDto> Phases,
    int WaitingApplications,
    SpendingDto Spending,
    IReadOnlyList<ScheduleItemDto> Upcoming,
    IReadOnlyList<DueReminderDto> Reminders,
    CodingDto Coding);

public sealed class TodayService(
    IAppDbContext db, RoadmapService roadmap, ScheduleService schedule, WalletService wallet, CodingStatsService coding, TimeProvider time)
{
    public async Task<TodayDto> GetAsync(CancellationToken ct) => new(
        time.VietnamToday(),
        (await roadmap.GetAsync(ct)).Phases,
        await db.JobApplications.CountAsync(a => JobApplicationService.WaitingStatuses.Contains(a.Status), ct),
        (await wallet.GetAsync(null, ct)).Total,
        await schedule.UpcomingAsync(days: 14, take: 5, ct),
        await schedule.DueRemindersAsync(ct),
        await coding.GetAsync(ct));
}
