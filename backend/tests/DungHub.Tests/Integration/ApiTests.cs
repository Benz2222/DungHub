using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DungHub.Tests.Integration;

public class ApiTests(AppFixture app)
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    private static async Task UseFreshCsrfToken(HttpClient client)
    {
        var token = (await client.GetFromJsonAsync<JsonElement>("/api/auth/csrf", Ct)).GetProperty("token").GetString();
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", token);
    }

    private static Task<HttpResponseMessage> Login(HttpClient client, string password = AppFixture.OwnerPassword, string email = AppFixture.OwnerEmail) =>
        client.PostAsJsonAsync("/api/auth/login", new { email, password }, Ct);

    private static async Task<HttpClient> SignedIn(WebApplicationFactory<Program> factory)
    {
        var client = factory.CreateClient();
        await UseFreshCsrfToken(client);
        (await Login(client)).EnsureSuccessStatusCode();
        await UseFreshCsrfToken(client);
        return client;
    }

    [Theory]
    [InlineData("/api/today")]
    [InlineData("/api/roadmap")]
    [InlineData("/api/applications")]
    [InlineData("/api/cvs")]
    [InlineData("/api/interview/questions")]
    [InlineData("/api/schedule?from=2026-12-14&to=2026-12-15")]
    [InlineData("/api/wallet")]
    [InlineData("/api/auth/me")]
    [InlineData("/api/does-not-exist")]
    public async Task Anonymous_requests_get_401(string url)
    {
        var response = await app.CreateClient().GetAsync(url, Ct);
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task Health_is_public() => Assert.Equal(HttpStatusCode.OK, (await app.CreateClient().GetAsync("/health", Ct)).StatusCode);

    [Fact]
    public async Task Owner_signs_in_changes_data_and_signs_out()
    {
        var client = await SignedIn(app);
        var roadmap = await client.GetFromJsonAsync<JsonElement>("/api/roadmap", Ct);
        var task = roadmap.GetProperty("phases")[0].GetProperty("tasks")[0].GetProperty("id").GetGuid();
        (await client.PutAsJsonAsync($"/api/roadmap/tasks/{task}/completion", new { completed = true }, Ct)).EnsureSuccessStatusCode();
        roadmap = await client.GetFromJsonAsync<JsonElement>("/api/roadmap", Ct);
        Assert.Equal(1, roadmap.GetProperty("phases")[0].GetProperty("completedCount").GetInt32());

        var created = await client.PostAsJsonAsync("/api/applications", new { company = "Công ty A", position = "Dev", status = "Applied" }, Ct);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        Assert.Equal("Applied", (await client.GetFromJsonAsync<JsonElement>(created.Headers.Location, Ct)).GetProperty("status").GetString());

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/auth/logout", null, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/today", Ct)).StatusCode);
    }

    [Fact]
    public async Task Bad_requests_are_explained_as_problem_details()
    {
        var client = await SignedIn(app);

        var invalid = await client.PostAsJsonAsync("/api/applications", new { company = "", position = "Dev", status = "Applied" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.Equal("Còn ô bắt buộc chưa điền.", (await invalid.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("detail").GetString());

        var script = await client.PostAsJsonAsync("/api/applications", new { company = "A", position = "Dev", status = "Applied", jobUrl = "javascript:alert(1)" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, script.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/applications", new { company = "A", position = "B", status = 2 }, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/applications/{Guid.NewGuid()}", Ct)).StatusCode);

        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        var forged = await client.PostAsJsonAsync("/api/applications", new { company = "A", position = "B", status = "Saved" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, forged.StatusCode);
        Assert.Equal("csrf", (await forged.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Repeated_wrong_passwords_lock_the_account_then_hit_the_rate_limit()
    {
        var user = await app.NewUserAsync();
        await using var fresh = app.WithWebHostBuilder(_ => { });
        var client = fresh.CreateClient();
        await UseFreshCsrfToken(client);

        for (var i = 0; i < 4; i++)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await Login(client, "wrong", user.Info.Email)).StatusCode);
        }

        await Login(client, "wrong", user.Info.Email);
        var locked = await Login(client, email: user.Info.Email);
        Assert.Equal(HttpStatusCode.TooManyRequests, locked.StatusCode);
        Assert.Contains("15 phút", (await locked.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("detail").GetString(), StringComparison.Ordinal);

        for (var i = 0; i < 4; i++)
        {
            await Login(client, "wrong", "nobody@test.example");
        }

        Assert.Equal(HttpStatusCode.TooManyRequests, (await Login(client)).StatusCode);
    }

    [Fact]
    public async Task Security_policy_lets_in_only_the_YouTube_player_for_the_music()
    {
        var response = await app.CreateClient().GetAsync("/api/auth/csrf", Ct);
        var policy = response.Headers.GetValues("Content-Security-Policy").Single();
        var rules = policy.Split(';', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);

        Assert.Contains("default-src 'self'", rules);
        Assert.Contains("script-src 'self' https://www.youtube.com", rules);
        Assert.Contains("frame-src https://www.youtube-nocookie.com", rules);
        Assert.Contains("frame-ancestors 'none'", rules);
        Assert.DoesNotContain("unsafe-inline", policy);
    }
}
