using DungHub.Business.Ai;

namespace DungHub.Data.Ai;

/// <summary>Used when AI is switched off in configuration.</summary>
public sealed class DisabledAiService : IAiService
{
    public AiProvider Provider => AiProvider.None;
    public string Model => "";

    public Task<string> GenerateJsonAsync(AiRequest request, CancellationToken ct) => throw new AiException(AiFailure.Disabled);
}
