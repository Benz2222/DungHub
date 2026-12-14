using DungHub.Business.Common;

namespace DungHub.Business.Roadmap;

public sealed class RoadmapPhase : Entity
{
    public required string Title { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public int SortOrder { get; set; }

    /// <summary>Runs alongside every other phase, so it is never "the current phase".</summary>
    public bool IsParallel { get; set; }
    public string? SeedKey { get; set; }
    public List<RoadmapTask> Tasks { get; } = [];
}

public sealed class RoadmapTask : Entity
{
    public Guid PhaseId { get; set; }
    public RoadmapPhase? Phase { get; set; }
    public required string Title { get; set; }
    public string? Link { get; set; }
    public DateTimeOffset? CompletedAt { get; set; }
    public int SortOrder { get; set; }
    public string? SeedKey { get; set; }
}

public sealed class Certificate : Entity
{
    public Guid? TaskId { get; set; }
    public RoadmapTask? Task { get; set; }
    public required string Name { get; set; }
    public required string Issuer { get; set; }
    public DateOnly IssuedOn { get; set; }
    public string? CredentialUrl { get; set; }
}
