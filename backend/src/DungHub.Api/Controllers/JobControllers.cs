using DungHub.Business.Jobs;
using Microsoft.AspNetCore.Mvc;

namespace DungHub.Api.Controllers;

[ApiController]
[Route("api/applications")]
public sealed class ApplicationsController(JobApplicationService jobs, JdAnalysisService analyses) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<ApplicationSummaryDto>> List(CancellationToken ct) => jobs.ListAsync(ct);

    [HttpGet("{id:guid}")]
    public Task<ApplicationDetailDto> Get(Guid id, CancellationToken ct) => jobs.GetAsync(id, ct);

    [HttpPost]
    public async Task<ActionResult<ApplicationDetailDto>> Create(SaveApplicationRequest request, CancellationToken ct)
    {
        var created = await jobs.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    public Task<ApplicationDetailDto> Update(Guid id, SaveApplicationRequest request, CancellationToken ct) => jobs.UpdateAsync(id, request, ct);

    [HttpPut("{id:guid}/status")]
    public Task<ApplicationDetailDto> ChangeStatus(Guid id, ChangeStatusRequest request, CancellationToken ct) =>
        jobs.ChangeStatusAsync(id, request.Status, ct);

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await jobs.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/analyses")]
    public Task<JdAnalysisDto> Analyze(Guid id, AnalyzeJdRequest request, CancellationToken ct) => analyses.AnalyzeAsync(id, request.CvVersionId, ct);
}

[ApiController]
[Route("api/cvs")]
public sealed class CvsController(CvService cvs) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<CvVersionDto>> List(CancellationToken ct) => cvs.ListAsync(ct);

    [HttpPost]
    public Task<CvVersionDto> Create(SaveCvRequest request, CancellationToken ct) => cvs.SaveAsync(null, request, ct);

    [HttpPut("{id:guid}")]
    public Task<CvVersionDto> Update(Guid id, SaveCvRequest request, CancellationToken ct) => cvs.SaveAsync(id, request, ct);

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await cvs.DeleteAsync(id, ct);
        return NoContent();
    }
}
