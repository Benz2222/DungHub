namespace DungHub.Business.Common;

/// <summary>Vietnam is UTC+7 all year (no daylight saving), so a fixed offset is exact and needs no tz database.</summary>
public static class VietnamTime
{
    public static readonly TimeSpan Offset = TimeSpan.FromHours(7);

    public static DateOnly ToVietnamDate(this DateTimeOffset value) =>
        DateOnly.FromDateTime(value.ToOffset(Offset).DateTime);

    public static DateOnly VietnamToday(this TimeProvider time) => time.GetUtcNow().ToVietnamDate();

    public static DateTimeOffset StartOfVietnamDay(this DateOnly date) =>
        new DateTimeOffset(date.ToDateTime(TimeOnly.MinValue), Offset).ToUniversalTime();

    public static DateOnly StartOfMonth(this DateOnly date) => new(date.Year, date.Month, 1);

    public static DateOnly StartOfWeek(this DateOnly date) =>
        date.AddDays(-(((int)date.DayOfWeek + 6) % 7));
}
