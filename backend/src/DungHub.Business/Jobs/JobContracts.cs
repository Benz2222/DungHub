using System.ComponentModel.DataAnnotations;

namespace DungHub.Business.Jobs;

public sealed record ApplicationSummaryDto(
    Guid Id, string Company, string Position, ApplicationStatus Status,
    DateOnly? AppliedOn, DateTimeOffset? InterviewAt, int? LatestScore);

public sealed record ApplicationEventDto(ApplicationStatus? FromStatus, ApplicationStatus ToStatus, DateTimeOffset OccurredAt);

public sealed record JdAnalysisDto(
    Guid Id, Guid CvVersionId, string CvName, int Score,
    IReadOnlyList<string> MatchedSkills, IReadOnlyList<string> MissingSkills, IReadOnlyList<string> Suggestions,
    string Provider, string Model, DateTimeOffset CreatedAt);

public sealed record ApplicationDetailDto(
    Guid Id, string Company, string Position, ApplicationStatus Status, string? JobUrl, string? JobDescription,
    DateOnly? AppliedOn, DateTimeOffset? InterviewAt, string? Note,
    IReadOnlyList<ApplicationEventDto> Events, IReadOnlyList<JdAnalysisDto> Analyses);

public sealed record SaveApplicationRequest(
    [Required, StringLength(200)] string Company,
    [Required, StringLength(200)] string Position,
    [EnumDataType(typeof(ApplicationStatus))] ApplicationStatus Status,
    [Url, StringLength(1000)] string? JobUrl,
    [StringLength(30000)] string? JobDescription,
    DateOnly? AppliedOn,
    DateTimeOffset? InterviewAt,
    [StringLength(5000)] string? Note);

public sealed record ChangeStatusRequest([EnumDataType(typeof(ApplicationStatus))] ApplicationStatus Status);

public sealed record CvVersionDto(Guid Id, string Name, string ContentText, bool IsCurrent, DateTimeOffset UpdatedAt);

public sealed record SaveCvRequest(
    [Required, StringLength(150)] string Name,
    [Required, StringLength(30000, MinimumLength = 50, ErrorMessage = "Nội dung CV cần từ 50 đến 30.000 ký tự.")] string ContentText,
    bool IsCurrent);

public sealed record AnalyzeJdRequest(Guid? CvVersionId);
