using DungHub.Business.Common;

namespace DungHub.Business.Schedule;

public enum ScheduleItemType
{
    Class,
    Exam,
    Deadline,
    Interview,
    Other,
}

public sealed class ScheduleItem : Entity
{
    public required string Title { get; set; }
    public ScheduleItemType Type { get; set; }
    public DateTimeOffset StartsAt { get; set; }
    public DateTimeOffset? EndsAt { get; set; }
    public string? Location { get; set; }

    /// <summary>Set only on items generated from a job application; those are edited in Xin việc.</summary>
    public Guid? ApplicationId { get; set; }

    /// <summary>How many days ahead to remind: any of 1 and 2.</summary>
    public int[] ReminderDays { get; set; } = [];
    public List<Reminder> Reminders { get; } = [];
}

public sealed class Reminder : Entity
{
    public Guid ScheduleItemId { get; set; }
    public ScheduleItem? ScheduleItem { get; set; }
    public DateTimeOffset RemindAt { get; set; }
    public DateTimeOffset? SentAt { get; set; }
    public DateTimeOffset? DismissedAt { get; set; }
}
