using DungHub.Business.Interview;
using Microsoft.AspNetCore.Mvc;

namespace DungHub.Api.Controllers;

[ApiController]
[Route("api/interview")]
public sealed class InterviewController(QuestionBankService bank, MockInterviewService sessions) : ControllerBase
{
    [HttpGet("questions")]
    public Task<IReadOnlyList<QuestionDto>> Questions(CancellationToken ct) => bank.ListAsync(ct);

    [HttpPost("questions")]
    public Task<QuestionDto> CreateQuestion(SaveQuestionRequest request, CancellationToken ct) => bank.SaveAsync(null, request, ct);

    [HttpPut("questions/{id:guid}")]
    public Task<QuestionDto> UpdateQuestion(Guid id, SaveQuestionRequest request, CancellationToken ct) => bank.SaveAsync(id, request, ct);

    [HttpDelete("questions/{id:guid}")]
    public async Task<IActionResult> DeleteQuestion(Guid id, CancellationToken ct)
    {
        await bank.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpGet("sessions")]
    public Task<IReadOnlyList<SessionSummaryDto>> Sessions(CancellationToken ct) => sessions.ListAsync(ct);

    [HttpGet("sessions/{id:guid}")]
    public Task<SessionDto> Session(Guid id, CancellationToken ct) => sessions.GetAsync(id, ct);

    [HttpPost("sessions")]
    public Task<SessionDto> Start(StartSessionRequest request, CancellationToken ct) => sessions.StartAsync(request.ApplicationId, ct);

    [HttpPut("sessions/{id:guid}/answers/{answerId:guid}")]
    public Task<SessionDto> Answer(Guid id, Guid answerId, AnswerRequest request, CancellationToken ct) =>
        sessions.AnswerAsync(id, answerId, request.Answer, ct);

    [HttpPost("sessions/{id:guid}/finish")]
    public Task<SessionDto> Finish(Guid id, CancellationToken ct) => sessions.FinishAsync(id, ct);

    [HttpDelete("sessions/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sessions.DeleteAsync(id, ct);
        return NoContent();
    }
}
