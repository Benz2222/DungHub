using DungHub.Business.Coding;
using DungHub.Business.Schedule;
using Microsoft.AspNetCore.Mvc;

namespace DungHub.Api.Controllers;

[ApiController]
[Route("api/schedule")]
public sealed class ScheduleController(ScheduleService schedule) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<ScheduleItemDto>> List(DateOnly from, DateOnly to, CancellationToken ct) => schedule.ListAsync(from, to, ct);

    [HttpPost]
    public Task<ScheduleItemDto> Create(SaveScheduleItemRequest request, CancellationToken ct) => schedule.SaveAsync(null, request, ct);

    [HttpPut("{id:guid}")]
    public Task<ScheduleItemDto> Update(Guid id, SaveScheduleItemRequest request, CancellationToken ct) => schedule.SaveAsync(id, request, ct);

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await schedule.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/dismiss-reminders")]
    public async Task<IActionResult> DismissReminders(Guid id, CancellationToken ct)
    {
        await schedule.DismissRemindersAsync(id, ct);
        return NoContent();
    }
}

public sealed record LeetcodeRequest(bool Done);

[ApiController]
[Route("api/coding")]
public sealed class CodingController(CodingStatsService coding) : ControllerBase
{
    [HttpPut("leetcode/today")]
    public Task<CodingDto> SetLeetcode(LeetcodeRequest request, CancellationToken ct) => coding.SetLeetcodeAsync(request.Done, ct);

    [HttpPost("sync")]
    public async Task<CodingDto> Sync(CancellationToken ct)
    {
        await coding.SyncCommitsAsync(ct);
        return await coding.GetAsync(ct);
    }
}
