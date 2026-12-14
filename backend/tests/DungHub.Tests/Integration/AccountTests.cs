using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DungHub.Business.Common;
using Microsoft.AspNetCore.Mvc.Testing;

namespace DungHub.Tests.Integration;

public sealed class AccountTests(AppFixture app) : IAsyncDisposable
{
    /// <summary>A host per test, because the sign-in rate limit is counted per host.</summary>
    private readonly WebApplicationFactory<Program> _host = app.WithWebHostBuilder(_ => { });

    private const string Password = "matkhau-123";

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    public ValueTask DisposeAsync() => _host.DisposeAsync();

    private static string NewEmail() => $"{Guid.NewGuid():N}@test.example";

    private static async Task UseFreshCsrfToken(HttpClient client)
    {
        var token = (await client.GetFromJsonAsync<JsonElement>("/api/auth/csrf", Ct)).GetProperty("token").GetString();
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", token);
    }

    private static Task<HttpResponseMessage> Register(HttpClient client, string email, string password = Password) =>
        client.PostAsJsonAsync("/api/auth/register", new { displayName = "Người mới", email, password }, Ct);

    private static Task<HttpResponseMessage> Login(HttpClient client, string email, string password, bool rememberMe = false) =>
        client.PostAsJsonAsync("/api/auth/login", new { email, password, rememberMe }, Ct);

    private async Task<(HttpClient Client, string Email)> SignedUp()
    {
        var client = _host.CreateClient();
        var email = NewEmail();
        await UseFreshCsrfToken(client);
        (await Register(client, email)).EnsureSuccessStatusCode();
        await UseFreshCsrfToken(client);
        return (client, email);
    }

    private static Task<JsonElement> Get(HttpClient client, string url) => client.GetFromJsonAsync<JsonElement>(url, Ct);

    private static async Task<string?> Detail(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("detail").GetString();

    private static async Task AddExpense(HttpClient client)
    {
        var categoryId = (await Get(client, "/api/wallet")).GetProperty("categories")[0].GetProperty("id").GetGuid();
        var expense = new { title = "Cơm", amount = 35_000, categoryId, spentOn = "2026-12-14", source = "Manual" };
        (await client.PostAsJsonAsync("/api/wallet/expenses", expense, Ct)).EnsureSuccessStatusCode();
    }

    [Fact]
    public async Task A_new_account_starts_with_its_own_roadmap_from_today_and_sees_nobody_elses_data()
    {
        var (first, _) = await SignedUp();
        (await first.PostAsJsonAsync("/api/applications", new { company = "Riêng tư", position = "Dev", status = "Saved" }, Ct)).EnsureSuccessStatusCode();

        var (second, email) = await SignedUp();
        Assert.Equal(email, (await Get(second, "/api/auth/me")).GetProperty("email").GetString());
        Assert.Equal(0, (await Get(second, "/api/applications")).GetArrayLength());

        var phases = (await Get(second, "/api/roadmap")).GetProperty("phases");
        Assert.Equal(8, phases.GetArrayLength());
        Assert.Equal(app.Time.VietnamToday().ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), phases[0].GetProperty("startDate").GetString());
        Assert.True(phases[0].GetProperty("isCurrent").GetBoolean());
        Assert.Equal(6, (await Get(second, "/api/wallet")).GetProperty("categories").GetArrayLength());
    }

    [Fact]
    public async Task Sign_up_explains_what_is_wrong()
    {
        var (_, taken) = await SignedUp();
        var client = _host.CreateClient();
        await UseFreshCsrfToken(client);

        var duplicate = await Register(client, taken.ToUpperInvariant());
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        Assert.Contains("đã có tài khoản", await Detail(duplicate), StringComparison.Ordinal);

        var noDigit = await Register(client, NewEmail(), "chicochuthuong");
        Assert.Equal(HttpStatusCode.BadRequest, noDigit.StatusCode);
        Assert.Contains("chữ số", await Detail(noDigit), StringComparison.Ordinal);

        Assert.Equal("Cần ít nhất 10 ký tự.", await Detail(await Register(client, NewEmail(), "ngan1")));
        Assert.Equal("Email chưa đúng.", await Detail(await Register(client, "khong-phai-email")));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me", Ct)).StatusCode);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task The_cookie_outlives_the_browser_only_when_asked(bool rememberMe)
    {
        var (_, email) = await SignedUp();
        var client = _host.CreateClient();
        await UseFreshCsrfToken(client);
        var response = await Login(client, email, Password, rememberMe);
        var cookie = response.Headers.GetValues("Set-Cookie").Single(c => c.StartsWith("dunghub.auth=", StringComparison.Ordinal));
        Assert.Equal(rememberMe, cookie.Contains("expires=", StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task The_github_name_is_per_user_and_is_saved_only_when_github_knows_it()
    {
        var (client, _) = await SignedUp();
        Assert.False((await Get(client, "/api/today")).GetProperty("coding").GetProperty("gitHubConfigured").GetBoolean());

        (await client.PutAsJsonAsync("/api/auth/me", new { displayName = "Tên mới", gitHubUsername = "some-dev" }, Ct)).EnsureSuccessStatusCode();
        Assert.True((await Get(client, "/api/today")).GetProperty("coding").GetProperty("gitHubConfigured").GetBoolean());

        var unknown = await client.PutAsJsonAsync("/api/auth/me", new { displayName = "Khác", gitHubUsername = FakeCommits.UnknownUsername }, Ct);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, unknown.StatusCode);
        var injected = await client.PutAsJsonAsync("/api/auth/me", new { displayName = "Khác", gitHubUsername = "a repo:b/c" }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, injected.StatusCode);

        var me = await Get(client, "/api/auth/me");
        Assert.Equal("Tên mới", me.GetProperty("displayName").GetString());
        Assert.Equal("some-dev", me.GetProperty("gitHubUsername").GetString());
    }

    [Fact]
    public async Task Changing_the_password_needs_the_current_one()
    {
        var (client, email) = await SignedUp();
        var wrong = await client.PostAsJsonAsync("/api/auth/me/password", new { currentPassword = "sai", newPassword = "matkhau-456" }, Ct);
        Assert.Equal("Mật khẩu hiện tại không đúng.", await Detail(wrong));

        (await client.PostAsJsonAsync("/api/auth/me/password", new { currentPassword = Password, newPassword = "matkhau-456" }, Ct)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/auth/me", Ct)).StatusCode);

        var other = _host.CreateClient();
        await UseFreshCsrfToken(other);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(other, email, Password)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Login(other, email, "matkhau-456")).StatusCode);
    }

    [Fact]
    public async Task Deleting_an_account_removes_its_data_and_leaves_others_alone()
    {
        var (other, _) = await SignedUp();
        await AddExpense(other);
        var (client, email) = await SignedUp();
        await AddExpense(client);

        Assert.Equal("Mật khẩu không đúng.", await Detail(await client.PostAsJsonAsync("/api/auth/me/delete", new { password = "sai" }, Ct)));
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/auth/me/delete", new { password = Password }, Ct)).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/auth/me", Ct)).StatusCode);
        await UseFreshCsrfToken(client);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(client, email, Password)).StatusCode);
        Assert.Equal(1, (await Get(other, "/api/wallet")).GetProperty("expenses").GetArrayLength());
    }
}
