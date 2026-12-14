using DungHub.Business.Common;

namespace DungHub.Business.Interview;

public sealed class InterviewQuestion : Entity
{
    public required string Topic { get; set; }
    public required string Question { get; set; }
    public string? MyAnswer { get; set; }
}

public sealed class InterviewSession : Entity
{
    public Guid? ApplicationId { get; set; }

    /// <summary>Copied at the start so the session still reads well after the application is deleted.</summary>
    public required string Title { get; set; }
    public DateTimeOffset StartedAt { get; set; }
    public DateTimeOffset? FinishedAt { get; set; }
    public string? Summary { get; set; }
    public List<InterviewAnswer> Answers { get; } = [];
}

public sealed class InterviewAnswer : Entity
{
    public Guid SessionId { get; set; }
    public Guid? QuestionId { get; set; }
    public int SortOrder { get; set; }
    public required string QuestionText { get; set; }
    public string? Answer { get; set; }
    public int? Score { get; set; }
    public string? Feedback { get; set; }
}
