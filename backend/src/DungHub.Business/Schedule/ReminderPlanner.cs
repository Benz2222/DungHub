using DungHub.Business.Common;

namespace DungHub.Business.Schedule;

/// <summary>Works out which reminder rows an item needs. Reminders that already fired for the same time are kept.</summary>
public sealed class ReminderPlanner(IAppDbContext db, TimeProvider time)
{
    /// <summary>The item's Reminders must be loaded.</summary>
    public void Sync(ScheduleItem item)
    {
        var now = time.GetUtcNow();
        var wanted = item.ReminderDays.Select(d => item.StartsAt.ToUniversalTime().AddDays(-d)).ToHashSet();

        foreach (var stale in item.Reminders.Where(r => !wanted.Contains(r.RemindAt)).ToList())
        {
            db.Reminders.Remove(stale);
        }

        // A moment that has already passed is skipped: the user is looking at the item right now.
        foreach (var remindAt in wanted.Where(at => at > now && item.Reminders.All(r => r.RemindAt != at)).ToList())
        {
            db.Reminders.Add(new Reminder { ScheduleItemId = item.Id, RemindAt = remindAt });
        }
    }
}
