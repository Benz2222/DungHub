using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using DungHub.Business.Ai;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace DungHub.Data.Ai;

/// <summary>Calls models/{model}:generateContent and asks for JSON that follows the feature's schema.</summary>
public sealed class GeminiAiService(HttpClient http, IOptions<AiOptions> options, ILogger<GeminiAiService> logger) : IAiService
{
    /// <summary>The first model gets less time, so there is enough left for the second one.</summary>
    private static readonly TimeSpan FirstTryTimeout = TimeSpan.FromSeconds(20);

    private readonly GeminiOptions _options = options.Value.Gemini;

    public AiProvider Provider => AiProvider.Gemini;
    public string Model { get; private set; } = options.Value.Gemini.Model;

    public async Task<string> GenerateJsonAsync(AiRequest request, CancellationToken ct)
    {
        if (_options.FallbackModel.Length == 0)
        {
            return await AskAsync(_options.Model, request, timeout: null, ct);
        }

        // Picking a category is easy and the user is waiting, so the light model goes first there.
        var (first, second) = request.Feature == AiFeature.ExpenseCategory
            ? (_options.FallbackModel, _options.Model)
            : (_options.Model, _options.FallbackModel);
        try
        {
            return await AskAsync(first, request, FirstTryTimeout, ct);
        }
        catch (AiException ex) when (ex.Failure is AiFailure.Unavailable or AiFailure.Timeout or AiFailure.ProviderLimit)
        {
            logger.LogWarning("{Model} failed with {Failure}, asking {Fallback}", first, ex.Failure, second);
            return await AskAsync(second, request, timeout: null, ct);
        }
    }

    private async Task<string> AskAsync(string model, AiRequest request, TimeSpan? timeout, CancellationToken ct)
    {
        var parts = new JsonArray(new JsonObject { ["text"] = AiPrompt.Format(request) });
        if (request.Image is { } image)
        {
            parts.Add(new JsonObject
            {
                ["inlineData"] = new JsonObject { ["mimeType"] = image.MediaType, ["data"] = Convert.ToBase64String(image.Content) },
            });
        }

        using var message = new HttpRequestMessage(HttpMethod.Post, $"v1beta/models/{Uri.EscapeDataString(model)}:generateContent")
        {
            Content = JsonContent.Create(new JsonObject
            {
                ["systemInstruction"] = new JsonObject { ["parts"] = new JsonArray(new JsonObject { ["text"] = request.Instructions }) },
                ["contents"] = new JsonArray(new JsonObject { ["role"] = "user", ["parts"] = parts }),
                ["generationConfig"] = new JsonObject
                {
                    ["responseMimeType"] = "application/json",
                    ["responseJsonSchema"] = JsonNode.Parse(request.JsonSchema),
                },
            }),
        };

        // In a header, not the URL, so the key never ends up in logs.
        message.Headers.Add("x-goog-api-key", _options.ApiKey);

        var root = await AiHttp.SendAsync(http, message, logger, timeout, ct);
        Model = model;
        try
        {
            var text = string.Concat(root.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts").EnumerateArray()
                .Where(p => !(p.TryGetProperty("thought", out var thought) && thought.ValueKind == JsonValueKind.True))
                .Select(p => p.TryGetProperty("text", out var t) ? t.GetString() : null));
            return text.Length > 0 ? text : throw new AiException(AiFailure.InvalidAnswer);
        }
        catch (Exception ex) when (ex is KeyNotFoundException or InvalidOperationException or IndexOutOfRangeException)
        {
            // For example a blocked prompt has no candidates.
            throw new AiException(AiFailure.InvalidAnswer, ex);
        }
    }
}

internal static class AiPrompt
{
    /// <summary>Wraps each input in tags with a random suffix, so the text inside cannot close its own block.</summary>
    public static string Format(AiRequest request)
    {
        var id = Guid.NewGuid().ToString("N")[..12];
        return string.Join("\n\n", request.Inputs.Select(i => $"{i.Name}:\n<data-{id}>\n{i.Text}\n</data-{id}>"));
    }
}

internal static class AiHttp
{
    /// <summary>Sends the request and maps every expected failure to an <see cref="AiException"/>.</summary>
    public static async Task<JsonElement> SendAsync(HttpClient http, HttpRequestMessage message, ILogger logger, TimeSpan? timeout, CancellationToken ct)
    {
        using var limited = CancellationTokenSource.CreateLinkedTokenSource(ct);
        if (timeout is { } time)
        {
            limited.CancelAfter(time);
        }

        try
        {
            using var response = await http.SendAsync(message, limited.Token);
            if (response.StatusCode == HttpStatusCode.TooManyRequests)
            {
                throw new AiException(AiFailure.ProviderLimit);
            }

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("AI provider answered with status {Status}", (int)response.StatusCode);
                throw new AiException((int)response.StatusCode < 500 ? AiFailure.Rejected : AiFailure.Unavailable);
            }

            return await response.Content.ReadFromJsonAsync<JsonElement>(limited.Token);
        }
        catch (OperationCanceledException ex) when (!ct.IsCancellationRequested)
        {
            throw new AiException(AiFailure.Timeout, ex);
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning(ex, "AI provider is unreachable");
            throw new AiException(AiFailure.Unavailable, ex);
        }
        catch (JsonException ex)
        {
            throw new AiException(AiFailure.InvalidAnswer, ex);
        }
    }
}
