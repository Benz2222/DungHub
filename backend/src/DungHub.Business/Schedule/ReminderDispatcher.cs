using System.Globalization;
using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace DungHub.Business.Schedule;

/// <summary>Emails due reminders. Runs in the background for one user at a time.</summary>
public sealed class ReminderDispatcher(IAppDbContext db, IEmailSender email, TimeProvider time, ILogger<ReminderDispatcher> logger)
{
    public async Task<int> DispatchAsync(AppUserInfo user, CancellationToken ct)
    {
        // An unconfirmed address may belong to someone else. The reminder still shows up in the app.
        if (!email.IsConfigured || !user.EmailConfirmed)
        {
            return 0;
        }

        var now = time.GetUtcNow();
        var due = await db.ScheduleItems.AsNoTracking()
            .Where(s => s.StartsAt > now && s.Reminders.Any(r => r.RemindAt <= now && r.SentAt == null && r.DismissedAt == null))
            .ToListAsync(ct);

        var sent = 0;
        foreach (var item in due)
        {
            // Claim first, then send. If two workers race, only one gets rows back, so an email goes out once.
            var claimed = await db.Reminders
                .Where(r => r.ScheduleItemId == item.Id && r.RemindAt <= now && r.SentAt == null && r.DismissedAt == null)
                .ExecuteUpdateAsync(s => s.SetProperty(r => r.SentAt, now), ct);
            if (claimed == 0)
            {
                continue;
            }

            try
            {
                var (subject, body) = Compose(user, item);
                await email.SendAsync(user.Email, subject, body, ct);
                sent++;
            }
            catch (Exception ex)
            {
                // Release the claim so the next run retries.
                await db.Reminders
                    .Where(r => r.ScheduleItemId == item.Id && r.SentAt == now)
                    .ExecuteUpdateAsync(s => s.SetProperty(r => r.SentAt, (DateTimeOffset?)null), CancellationToken.None);
                logger.LogWarning(ex, "Sending the reminder for schedule item {ItemId} failed; it will be retried", item.Id);
                ct.ThrowIfCancellationRequested();
            }
        }

        return sent;
    }

    private static (string Subject, string Body) Compose(AppUserInfo user, ScheduleItem item)
    {
        var start = item.StartsAt.ToOffset(VietnamTime.Offset).ToString("HH:mm 'ngày' dd/MM/yyyy", CultureInfo.InvariantCulture);
        var title = item.Title.ReplaceLineEndings(" ");
        var place = item.Location is null ? "" : $"\nĐịa điểm: {item.Location}";
        return ($"Nhắc lịch: {title}, {start}", $"Chào {user.DisplayName},\n\n{title}\nThời gian: {start}{place}\n\nDungHub");
    }
}
