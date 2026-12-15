using System.Net;
using System.Text;
using System.Text.Json;
using DungHub.Business.Ai;
using DungHub.Data.Ai;
using DungHub.Data.External;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace DungHub.Tests.Unit;

public class OutsideServiceTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static readonly AiRequest Request = new(
        AiFeature.Receipt, "Hướng dẫn", [new("CV", "nội dung")], """{"type":"object"}""", new AiImage("image/png", [1, 2, 3]));

    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        public List<(HttpRequestMessage Message, string Body)> Calls { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Calls.Add((request, request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellationToken)));
            return respond(request);
        }
    }

    private static HttpResponseMessage Json(string body, HttpStatusCode status = HttpStatusCode.OK) =>
        new(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };

    private static GeminiAiService Gemini(HttpMessageHandler handler, string fallback = "") => new(
        new HttpClient(handler) { BaseAddress = new Uri("https://ai.example/") },
        Options.Create(new AiOptions { Gemini = new() { Model = "model-x", FallbackModel = fallback, ApiKey = "test-key" } }),
        NullLogger<GeminiAiService>.Instance);

    [Fact]
    public async Task Gemini_gets_the_schema_and_image_and_the_key_stays_out_of_the_url()
    {
        var handler = new StubHandler(_ => Json("""{"candidates":[{"content":{"parts":[{"text":"nghĩ","thought":true},{"text":"{\"a\":"},{"text":"1}"}]}}]}"""));
        Assert.Equal("""{"a":1}""", await Gemini(handler).GenerateJsonAsync(Request, Ct));

        var (message, body) = Assert.Single(handler.Calls);
        Assert.Equal("https://ai.example/v1beta/models/model-x:generateContent", message.RequestUri?.ToString());
        Assert.Equal("test-key", message.Headers.GetValues("x-goog-api-key").Single());
        var root = JsonDocument.Parse(body).RootElement;
        Assert.Equal("object", root.GetProperty("generationConfig").GetProperty("responseJsonSchema").GetProperty("type").GetString());
        Assert.Equal("AQID", root.GetProperty("contents")[0].GetProperty("parts")[1].GetProperty("inlineData").GetProperty("data").GetString());
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests, "{}", AiFailure.ProviderLimit)]
    [InlineData(HttpStatusCode.Forbidden, "{}", AiFailure.Rejected)]
    [InlineData(HttpStatusCode.ServiceUnavailable, "{}", AiFailure.Unavailable)]
    [InlineData(HttpStatusCode.OK, "{}", AiFailure.InvalidAnswer)]
    [InlineData(HttpStatusCode.OK, """{"candidates":[]}""", AiFailure.InvalidAnswer)]
    [InlineData(HttpStatusCode.OK, "<html>", AiFailure.InvalidAnswer)]
    public async Task Gemini_failures_become_clear_errors(HttpStatusCode status, string body, AiFailure expected)
    {
        var service = Gemini(new StubHandler(_ => Json(body, status)));
        Assert.Equal(expected, (await Assert.ThrowsAsync<AiException>(() => service.GenerateJsonAsync(Request, Ct))).Failure);
    }

    [Theory]
    [InlineData(HttpStatusCode.ServiceUnavailable)]
    [InlineData(HttpStatusCode.TooManyRequests)]
    public async Task A_busy_gemini_model_is_replaced_by_the_fallback(HttpStatusCode status)
    {
        var service = Gemini(
            new StubHandler(m => m.RequestUri!.AbsolutePath.Contains("model-x", StringComparison.Ordinal)
                ? Json("{}", status)
                : Json("""{"candidates":[{"content":{"parts":[{"text":"{}"}]}}]}""")),
            fallback: "model-lite");
        Assert.Equal("model-x", service.Model);
        Assert.Equal("{}", await service.GenerateJsonAsync(Request, Ct));
        Assert.Equal("model-lite", service.Model);
    }

    [Fact]
    public async Task The_light_model_is_asked_first_for_a_category()
    {
        var handler = new StubHandler(_ => Json("""{"candidates":[{"content":{"parts":[{"text":"{}"}]}}]}"""));
        await Gemini(handler, fallback: "model-lite").GenerateJsonAsync(Request with { Feature = AiFeature.ExpenseCategory }, Ct);
        Assert.Contains("model-lite", Assert.Single(handler.Calls).Message.RequestUri!.AbsolutePath, StringComparison.Ordinal);
    }

    [Fact]
    public async Task A_rejected_key_is_not_tried_again()
    {
        var handler = new StubHandler(_ => Json("{}", HttpStatusCode.Forbidden));
        var service = Gemini(handler, fallback: "model-lite");
        Assert.Equal(AiFailure.Rejected, (await Assert.ThrowsAsync<AiException>(() => service.GenerateJsonAsync(Request, Ct))).Failure);
        Assert.Single(handler.Calls);
    }

    [Fact]
    public async Task Network_errors_and_timeouts_are_told_apart()
    {
        var offline = Gemini(new StubHandler(_ => throw new HttpRequestException("offline")));
        Assert.Equal(AiFailure.Unavailable, (await Assert.ThrowsAsync<AiException>(() => offline.GenerateJsonAsync(Request, Ct))).Failure);
        var slow = Gemini(new StubHandler(_ => throw new TaskCanceledException("timeout")));
        Assert.Equal(AiFailure.Timeout, (await Assert.ThrowsAsync<AiException>(() => slow.GenerateJsonAsync(Request, Ct))).Failure);
    }

    [Fact]
    public async Task Ollama_gets_the_schema_as_format()
    {
        var handler = new StubHandler(_ => Json("""{"message":{"role":"assistant","content":"{\"a\":1}"}}"""));
        var service = new OllamaAiService(
            new HttpClient(handler) { BaseAddress = new Uri("http://ollama.example/") },
            Options.Create(new AiOptions { Ollama = new() { Model = "m" } }),
            NullLogger<OllamaAiService>.Instance);

        Assert.Equal("""{"a":1}""", await service.GenerateJsonAsync(Request, Ct));
        var root = JsonDocument.Parse(handler.Calls[0].Body).RootElement;
        Assert.Equal("object", root.GetProperty("format").GetProperty("type").GetString());
        Assert.Equal("AQID", root.GetProperty("messages")[1].GetProperty("images")[0].GetString());
    }

    [Fact]
    public async Task GitHub_commits_are_read_page_by_page()
    {
        var full = "{\"items\":[" + string.Join(',', Enumerable.Repeat("""{"commit":{"author":{"date":"2026-12-14T08:00:00.000+07:00"}}}""", 100)) + "]}";
        var handler = new StubHandler(m => Json(m.RequestUri!.Query.EndsWith("&page=1", StringComparison.Ordinal) ? full : """{"items":[]}"""));
        var source = new GitHubCommitSource(
            new HttpClient(handler) { BaseAddress = new Uri("https://github.example/") },
            Options.Create(new GitHubOptions()));

        var times = await source.GetCommitTimesAsync("someone", new(2026, 12, 1), new(2026, 12, 14), Ct);
        Assert.Equal(100, times.Count);
        Assert.Equal(new DateTimeOffset(2026, 12, 14, 1, 0, 0, TimeSpan.Zero), times[0]);
        Assert.Equal(2, handler.Calls.Count);
        Assert.Contains("author%3Asomeone%20author-date%3A2026-11-30..2026-12-14", handler.Calls[0].Message.RequestUri!.AbsoluteUri, StringComparison.Ordinal);
    }
}
