using DungHub.Business.Home;
using DungHub.Business.Roadmap;
using Microsoft.AspNetCore.Mvc;

namespace DungHub.Api.Controllers;

[ApiController]
[Route("api/today")]
public sealed class TodayController(TodayService today) : ControllerBase
{
    [HttpGet]
    public Task<TodayDto> Get(CancellationToken ct) => today.GetAsync(ct);
}

[ApiController]
[Route("api/roadmap")]
public sealed class RoadmapController(RoadmapService roadmap) : ControllerBase
{
    [HttpGet]
    public Task<RoadmapDto> Get(CancellationToken ct) => roadmap.GetAsync(ct);

    [HttpPost("tasks")]
    public Task<RoadmapTaskDto> CreateTask(SaveTaskRequest request, CancellationToken ct) => roadmap.CreateTaskAsync(request, ct);

    [HttpPut("tasks/{id:guid}")]
    public Task<RoadmapTaskDto> UpdateTask(Guid id, SaveTaskRequest request, CancellationToken ct) => roadmap.UpdateTaskAsync(id, request, ct);

    [HttpPut("tasks/{id:guid}/completion")]
    public Task<RoadmapTaskDto> SetCompletion(Guid id, SetCompletionRequest request, CancellationToken ct) =>
        roadmap.SetCompletionAsync(id, request.Completed, ct);

    [HttpDelete("tasks/{id:guid}")]
    public async Task<IActionResult> DeleteTask(Guid id, CancellationToken ct)
    {
        await roadmap.DeleteTaskAsync(id, ct);
        return NoContent();
    }

    [HttpPost("certificates")]
    public Task<CertificateDto> CreateCertificate(SaveCertificateRequest request, CancellationToken ct) => roadmap.SaveCertificateAsync(null, request, ct);

    [HttpPut("certificates/{id:guid}")]
    public Task<CertificateDto> UpdateCertificate(Guid id, SaveCertificateRequest request, CancellationToken ct) => roadmap.SaveCertificateAsync(id, request, ct);

    [HttpDelete("certificates/{id:guid}")]
    public async Task<IActionResult> DeleteCertificate(Guid id, CancellationToken ct)
    {
        await roadmap.DeleteCertificateAsync(id, ct);
        return NoContent();
    }
}
