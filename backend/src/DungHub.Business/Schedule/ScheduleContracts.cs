using System.ComponentModel.DataAnnotations;

namespace DungHub.Business.Schedule;

public sealed record ScheduleItemDto(
    Guid Id, string Title, ScheduleItemType Type, DateTimeOffset StartsAt, DateTimeOffset? EndsAt,
    string? Location, Guid? ApplicationId, IReadOnlyList<int> ReminderDays);

public sealed record SaveScheduleItemRequest(
    [Required, StringLength(200)] string Title,
    [EnumDataType(typeof(ScheduleItemType))] ScheduleItemType Type,
    DateTimeOffset StartsAt,
    DateTimeOffset? EndsAt,
    [StringLength(200)] string? Location,
    [MaxLength(2)] int[]? ReminderDays);

public sealed record DueReminderDto(Guid ScheduleItemId, string Title, ScheduleItemType Type, DateTimeOffset StartsAt, bool IsPast);
