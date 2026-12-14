using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using DungHub.Business.Coding;
using Microsoft.Extensions.Options;

namespace DungHub.Data.External;

public sealed class GitHubOptions
{
    public const string Section = "GitHub";

    public string Username { get; set; } = "";

    /// <summary>Optional. Without it only public repositories are counted.</summary>
    public string Token { get; set; } = "";
}

/// <summary>Uses the commit search API, which covers default branches only.</summary>
public sealed class GitHubCommitSource(HttpClient http, IOptions<GitHubOptions> options) : ICommitSource
{
    private const int PageSize = 100;
    private const int MaxPages = 5;

    public bool IsConfigured => options.Value.Username.Length > 0;

    public async Task<IReadOnlyList<DateTimeOffset>> GetCommitTimesAsync(DateOnly from, DateOnly to, CancellationToken ct)
    {
        // Search works on UTC dates; start a day early so the first Vietnam morning is not cut off.
        var query = Uri.EscapeDataString($"author:{options.Value.Username} author-date:{from.AddDays(-1):yyyy-MM-dd}..{to:yyyy-MM-dd}");
        var times = new List<DateTimeOffset>();
        try
        {
            for (var page = 1; page <= MaxPages; page++)
            {
                using var request = new HttpRequestMessage(HttpMethod.Get, $"search/commits?q={query}&per_page={PageSize}&page={page}");
                if (options.Value.Token.Length > 0)
                {
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", options.Value.Token);
                }

                using var response = await http.SendAsync(request, ct);
                response.EnsureSuccessStatusCode();
                var items = (await response.Content.ReadFromJsonAsync<JsonElement>(ct)).GetProperty("items");
                times.AddRange(items.EnumerateArray().Select(i =>
                    i.GetProperty("commit").GetProperty("author").GetProperty("date").GetDateTimeOffset()));
                if (items.GetArrayLength() < PageSize)
                {
                    break;
                }
            }
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException or KeyNotFoundException or FormatException
            || (ex is OperationCanceledException && !ct.IsCancellationRequested))
        {
            throw new CommitSourceException("Không lấy được commit từ GitHub. Kiểm tra tên tài khoản, token hoặc thử lại sau.", ex);
        }

        return times;
    }
}
