using DungHub.Business.Common;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Business.Schedule;

public sealed class ScheduleService(IAppDbContext db, ReminderPlanner planner, TimeProvider time)
{
    private const int MaxRangeDays = 62;
    private static readonly TimeSpan MissedWindow = TimeSpan.FromDays(7);

    /// <summary>Items that overlap the given Vietnam dates, both ends included.</summary>
    public async Task<IReadOnlyList<ScheduleItemDto>> ListAsync(DateOnly from, DateOnly to, CancellationToken ct)
    {
        if (to < from || to.DayNumber - from.DayNumber > MaxRangeDays)
        {
            throw new InvalidInputException($"Khoảng ngày không hợp lệ, tối đa {MaxRangeDays} ngày.");
        }

        var start = from.StartOfVietnamDay();
        var end = to.AddDays(1).StartOfVietnamDay();
        var items = await db.ScheduleItems.AsNoTracking()
            .Where(s => s.StartsAt < end && (s.EndsAt ?? s.StartsAt) >= start)
            .OrderBy(s => s.StartsAt).ToListAsync(ct);
        return [.. items.Select(ToDto)];
    }

    public async Task<IReadOnlyList<ScheduleItemDto>> UpcomingAsync(int days, int take, CancellationToken ct)
    {
        var now = time.GetUtcNow();
        var end = time.VietnamToday().AddDays(days + 1).StartOfVietnamDay();
        var items = await db.ScheduleItems.AsNoTracking()
            .Where(s => (s.EndsAt ?? s.StartsAt) >= now && s.StartsAt < end)
            .OrderBy(s => s.StartsAt).Take(take).ToListAsync(ct);
        return [.. items.Select(ToDto)];
    }

    public async Task<ScheduleItemDto> SaveAsync(Guid? id, SaveScheduleItemRequest request, CancellationToken ct)
    {
        if (request.EndsAt is { } endsAt && endsAt <= request.StartsAt)
        {
            throw new InvalidInputException("Giờ kết thúc phải sau giờ bắt đầu.");
        }

        int[] days = [.. (request.ReminderDays ?? []).Distinct().Order()];
        if (days.Any(d => d is not (1 or 2)))
        {
            throw new InvalidInputException("Chỉ nhắc trước 1 hoặc 2 ngày.");
        }

        ScheduleItem item;
        if (id is null)
        {
            item = new ScheduleItem { Title = request.Title };
            db.ScheduleItems.Add(item);
        }
        else
        {
            item = await FindEditableAsync(id.Value, ct);
        }

        item.Title = request.Title.Trim();
        item.Type = request.Type;
        item.StartsAt = request.StartsAt;
        item.EndsAt = request.EndsAt;
        item.Location = request.Location.TrimToNull();
        item.ReminderDays = days;
        planner.Sync(item);
        await db.SaveChangesAsync(ct);
        return ToDto(item);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        db.ScheduleItems.Remove(await FindEditableAsync(id, ct));
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Reminders that have come due and were not dismissed, one per item. Includes items from the last few days
    /// that went by while the app was off, so a missed email is never silent.
    /// </summary>
    public async Task<IReadOnlyList<DueReminderDto>> DueRemindersAsync(CancellationToken ct)
    {
        var now = time.GetUtcNow();
        var oldest = now - MissedWindow;
        var items = await db.ScheduleItems.AsNoTracking()
            .Where(s => s.StartsAt >= oldest && s.Reminders.Any(r => r.RemindAt <= now && r.DismissedAt == null))
            .OrderBy(s => s.StartsAt).ToListAsync(ct);
        return [.. items.Select(s => new DueReminderDto(s.Id, s.Title, s.Type, s.StartsAt, s.StartsAt < now))];
    }

    public async Task DismissRemindersAsync(Guid scheduleItemId, CancellationToken ct)
    {
        var now = time.GetUtcNow();
        await db.Reminders
            .Where(r => r.ScheduleItemId == scheduleItemId && r.RemindAt <= now && r.DismissedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(r => r.DismissedAt, now).SetProperty(r => r.UpdatedAt, now), ct);
    }

    private async Task<ScheduleItem> FindEditableAsync(Guid id, CancellationToken ct)
    {
        var item = await db.ScheduleItems.Include(s => s.Reminders).FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new NotFoundException("Không tìm thấy lịch này.");
        return item.ApplicationId is null
            ? item
            : throw new ConflictException("Lịch này lấy từ đơn ứng tuyển. Đổi ngày phỏng vấn trong trang Xin việc.");
    }

    private static ScheduleItemDto ToDto(ScheduleItem s) =>
        new(s.Id, s.Title, s.Type, s.StartsAt, s.EndsAt, s.Location, s.ApplicationId, s.ReminderDays);
}
