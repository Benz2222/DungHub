using System.ComponentModel.DataAnnotations;

namespace DungHub.Business.Roadmap;

public sealed record RoadmapTaskDto(Guid Id, Guid PhaseId, string Title, string? Link, DateTimeOffset? CompletedAt);

public sealed record RoadmapPhaseDto(
    Guid Id, string Title, DateOnly StartDate, DateOnly EndDate, bool IsParallel, bool IsCurrent,
    int CompletedCount, int TotalCount, int Percent, IReadOnlyList<RoadmapTaskDto> Tasks);

public sealed record CertificateDto(Guid Id, Guid? TaskId, string Name, string Issuer, DateOnly IssuedOn, string? CredentialUrl);

public sealed record RoadmapDto(IReadOnlyList<RoadmapPhaseDto> Phases, IReadOnlyList<CertificateDto> Certificates);

public sealed record SaveTaskRequest(
    Guid PhaseId,
    [Required, StringLength(300)] string Title,
    [Url, StringLength(500)] string? Link);

public sealed record SavePhaseRequest(
    [Required, StringLength(200)] string Title,
    DateOnly StartDate,
    DateOnly EndDate,
    bool IsParallel);

public sealed record SetCompletionRequest(bool Completed);

public sealed record SaveCertificateRequest(
    Guid? TaskId,
    [Required, StringLength(200)] string Name,
    [Required, StringLength(200)] string Issuer,
    DateOnly IssuedOn,
    [Url, StringLength(500)] string? CredentialUrl);
