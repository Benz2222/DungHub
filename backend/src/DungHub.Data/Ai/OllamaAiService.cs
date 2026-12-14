using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using DungHub.Business.Ai;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace DungHub.Data.Ai;

/// <summary>Calls /api/chat on a local Ollama. Text never leaves the machine.</summary>
public sealed class OllamaAiService(HttpClient http, IOptions<AiOptions> options, ILogger<OllamaAiService> logger) : IAiService
{
    public AiProvider Provider => AiProvider.Ollama;
    public string Model => options.Value.Ollama.Model;

    public async Task<string> GenerateJsonAsync(AiRequest request, CancellationToken ct)
    {
        // Ollama ignores a message with no text, so image-only requests still say what to do.
        var content = AiPrompt.Format(request);
        var user = new JsonObject { ["role"] = "user", ["content"] = content.Length > 0 ? content : "Đọc ảnh đính kèm." };
        if (request.Image is { } image)
        {
            user["images"] = new JsonArray(Convert.ToBase64String(image.Content));
        }

        using var message = new HttpRequestMessage(HttpMethod.Post, "api/chat")
        {
            Content = JsonContent.Create(new JsonObject
            {
                ["model"] = Model,
                ["stream"] = false,
                ["format"] = JsonNode.Parse(request.JsonSchema),
                ["messages"] = new JsonArray(new JsonObject { ["role"] = "system", ["content"] = request.Instructions }, user),
            }),
        };

        var root = await AiHttp.SendAsync(http, message, logger, timeout: null, ct);
        return root.ValueKind == JsonValueKind.Object
            && root.TryGetProperty("message", out var reply)
            && reply.TryGetProperty("content", out var text)
            && text.GetString() is { Length: > 0 } json
                ? json
                : throw new AiException(AiFailure.InvalidAnswer);
    }
}
