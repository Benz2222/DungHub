using DungHub.Business.Common;

namespace DungHub.Business.Jobs;

public enum ApplicationStatus
{
    Saved,
    Applied,
    Interview,
    Offer,
    Rejected,
    Withdrawn,
}

public sealed class JobApplication : Entity
{
    public required string Company { get; set; }
    public required string Position { get; set; }
    public ApplicationStatus Status { get; set; }
    public string? JobUrl { get; set; }
    public string? JobDescription { get; set; }
    public DateOnly? AppliedOn { get; set; }
    public DateTimeOffset? InterviewAt { get; set; }
    public string? Note { get; set; }
    public List<ApplicationEvent> Events { get; } = [];
}

public sealed class ApplicationEvent : Entity
{
    public Guid ApplicationId { get; set; }

    /// <summary>Null on the first event, when the application was created.</summary>
    public ApplicationStatus? FromStatus { get; set; }
    public ApplicationStatus ToStatus { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
}

public sealed class CvVersion : Entity
{
    public required string Name { get; set; }
    public required string ContentText { get; set; }
    public bool IsCurrent { get; set; }
}

public sealed class JdAnalysis : Entity
{
    public Guid ApplicationId { get; set; }
    public Guid CvVersionId { get; set; }
    public CvVersion? CvVersion { get; set; }
    public int Score { get; set; }
    public List<string> MatchedSkills { get; set; } = [];
    public List<string> MissingSkills { get; set; } = [];
    public List<string> Suggestions { get; set; } = [];
    public required string InputHash { get; set; }
    public required string Provider { get; set; }
    public required string Model { get; set; }
}
