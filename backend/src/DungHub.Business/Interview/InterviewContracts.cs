using System.ComponentModel.DataAnnotations;

namespace DungHub.Business.Interview;

public sealed record QuestionDto(Guid Id, string Topic, string Question, string? MyAnswer);

public sealed record SaveQuestionRequest(
    [Required, StringLength(80)] string Topic,
    [Required, StringLength(1000)] string Question,
    [StringLength(10000)] string? MyAnswer);

public sealed record StartSessionRequest(Guid? ApplicationId);

public sealed record AnswerRequest([Required, StringLength(5000)] string Answer);

public sealed record SessionSummaryDto(Guid Id, string Title, DateTimeOffset StartedAt, DateTimeOffset? FinishedAt, int? AverageScore);

public sealed record AnswerDto(Guid Id, string QuestionText, string? Answer, int? Score, string? Feedback);

public sealed record SessionDto(
    Guid Id, Guid? ApplicationId, string Title, DateTimeOffset StartedAt, DateTimeOffset? FinishedAt,
    string? Summary, IReadOnlyList<AnswerDto> Answers);
