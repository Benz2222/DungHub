using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Coding;

public sealed class DailyCodingStat : Entity
{
    public DateOnly Date { get; set; }
    public int CommitCount { get; set; }
    public bool LeetcodeDone { get; set; }
}

/// <summary>Reads the author timestamps of the user's commits.</summary>
public interface ICommitSource
{
    Task<IReadOnlyList<DateTimeOffset>> GetCommitTimesAsync(string username, DateOnly from, DateOnly to, CancellationToken ct);
}

public sealed class CommitSourceException(string message, Exception? inner = null) : AppException(message, inner);

public sealed record CodingDto(bool GitHubConfigured, int CommitsThisWeek, bool LeetcodeDoneToday, int LeetcodeStreak);

public sealed class CodingStatsService(
    IAppDbContext db, ICommitSource commits, IUserDirectory users, ICurrentUser currentUser, TimeProvider time)
{
    private const int SyncDays = 14;

    public async Task<CodingDto> GetAsync(CancellationToken ct)
    {
        var today = time.VietnamToday();
        var monday = today.StartOfWeek();
        var week = await db.DailyCodingStats.Where(s => s.Date >= monday && s.Date <= today).SumAsync(s => s.CommitCount, ct);
        var doneDates = await db.DailyCodingStats.Where(s => s.LeetcodeDone && s.Date <= today)
            .OrderByDescending(s => s.Date).Select(s => s.Date).Take(400).ToListAsync(ct);
        return new CodingDto(await GitHubUsernameAsync(ct) is not null, week, doneDates.Contains(today), Streak(doneDates, today));
    }

    /// <summary>Consecutive days ending today, or yesterday when today is not ticked yet.</summary>
    public static int Streak(IReadOnlyCollection<DateOnly> doneDates, DateOnly today)
    {
        var done = doneDates.ToHashSet();
        var day = done.Contains(today) ? today : today.AddDays(-1);
        var streak = 0;
        while (done.Contains(day))
        {
            streak++;
            day = day.AddDays(-1);
        }

        return streak;
    }

    public async Task<CodingDto> SetLeetcodeAsync(bool done, CancellationToken ct)
    {
        (await GetOrAddAsync([time.VietnamToday()], ct))[0].LeetcodeDone = done;
        await db.SaveChangesAsync(ct);
        return await GetAsync(ct);
    }

    public async Task SyncCommitsAsync(CancellationToken ct)
    {
        if (await GitHubUsernameAsync(ct) is not { } username)
        {
            // The account was removed from the profile, so its counts no longer mean anything.
            await db.DailyCodingStats.Where(s => s.CommitCount > 0).ExecuteUpdateAsync(s => s.SetProperty(x => x.CommitCount, 0), ct);
            return;
        }

        var today = time.VietnamToday();
        var from = today.AddDays(1 - SyncDays);
        var times = await commits.GetCommitTimesAsync(username, from, today, ct);
        var counts = times.GroupBy(t => t.ToVietnamDate()).ToDictionary(g => g.Key, g => g.Count());
        var days = Enumerable.Range(0, SyncDays).Select(from.AddDays).ToList();
        foreach (var stat in await GetOrAddAsync(days, ct))
        {
            stat.CommitCount = counts.GetValueOrDefault(stat.Date);
        }

        await db.SaveChangesAsync(ct);
    }

    private async Task<string?> GitHubUsernameAsync(CancellationToken ct) =>
        currentUser.Id is { } id ? await users.GetGitHubUsernameAsync(id, ct) : null;

    private async Task<List<DailyCodingStat>> GetOrAddAsync(List<DateOnly> dates, CancellationToken ct)
    {
        var stats = await db.DailyCodingStats.Where(s => dates.Contains(s.Date)).ToListAsync(ct);
        var missing = dates.Except(stats.Select(s => s.Date)).Select(d => new DailyCodingStat { Date = d }).ToList();
        db.DailyCodingStats.AddRange(missing);
        return [.. stats, .. missing];
    }
}
