using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Business.Demo;
using DungHub.Business.Schedule;
using Hangfire;

namespace DungHub.Api.Infrastructure;

/// <summary>Entry points Hangfire calls. Each run acts for one user at a time, so the per-user filters still apply.</summary>
[AutomaticRetry(Attempts = 0)]
public sealed class BackgroundJobs(IUserDirectory users, IServiceScopeFactory scopes)
{
    [DisableConcurrentExecution(timeoutInSeconds: 60)]
    public Task SendRemindersAsync(CancellationToken ct) =>
        ForEachUserAsync((services, user) => services.GetRequiredService<ReminderDispatcher>().DispatchAsync(user, ct), ct);

    [DisableConcurrentExecution(timeoutInSeconds: 60)]
    public Task SyncCommitsAsync(CancellationToken ct) =>
        ForEachUserAsync((services, _) => services.GetRequiredService<CodingStatsService>().SyncCommitsAsync(ct), ct);

    [DisableConcurrentExecution(timeoutInSeconds: 60)]
    public Task ResetDemoAsync(CancellationToken ct) =>
        ForEachUserAsync(
            (services, user) => user.Email == StartupTasks.DemoEmail
                ? services.GetRequiredService<DemoDataService>().ResetAsync(ct)
                : Task.CompletedTask,
            ct);

    private async Task ForEachUserAsync(Func<IServiceProvider, AppUserInfo, Task> run, CancellationToken ct)
    {
        foreach (var user in await users.ListAsync(ct))
        {
            await using var scope = scopes.CreateAsyncScope();
            scope.ServiceProvider.GetRequiredService<CurrentUser>().ActFor(user.Id);
            await run(scope.ServiceProvider, user);
        }
    }

    public static void Schedule(IRecurringJobManager jobs, IBackgroundJobClient client, bool demo)
    {
        if (demo)
        {
            // 03:00 in Vietnam.
            jobs.AddOrUpdate<BackgroundJobs>("demo-reset", j => j.ResetDemoAsync(CancellationToken.None), "0 20 * * *");
            return;
        }

        jobs.AddOrUpdate<BackgroundJobs>("send-reminders", j => j.SendRemindersAsync(CancellationToken.None), "*/5 * * * *");
        jobs.AddOrUpdate<BackgroundJobs>("sync-commits", j => j.SyncCommitsAsync(CancellationToken.None), "0 */6 * * *");

        // The machine may have been off for days, so catch up right away.
        client.Enqueue<BackgroundJobs>(j => j.SyncCommitsAsync(CancellationToken.None));
    }
}
