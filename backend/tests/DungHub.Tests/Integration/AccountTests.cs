using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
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
    public async Task A_new_account_starts_empty_with_only_the_default_categories_and_sees_nobody_elses_data()
    {
        var (first, _) = await SignedUp();
        (await first.PostAsJsonAsync("/api/applications", new { company = "Riêng tư", position = "Dev", status = "Saved" }, Ct)).EnsureSuccessStatusCode();

        var (second, email) = await SignedUp();
        Assert.Equal(email, (await Get(second, "/api/auth/me")).GetProperty("email").GetString());
        Assert.Equal(0, (await Get(second, "/api/applications")).GetArrayLength());

        var roadmap = await Get(second, "/api/roadmap");
        Assert.Equal(0, roadmap.GetProperty("phases").GetArrayLength());
        Assert.Equal(0, roadmap.GetProperty("certificates").GetArrayLength());
        Assert.Equal(0, (await Get(second, "/api/schedule?from=2026-12-01&to=2026-12-31")).GetArrayLength());
        Assert.Equal(0, (await Get(second, "/api/cvs")).GetArrayLength());
        Assert.Equal(0, (await Get(second, "/api/interview/questions")).GetArrayLength());
        var wallet = await Get(second, "/api/wallet");
        Assert.Equal(0, wallet.GetProperty("expenses").GetArrayLength());
        Assert.Equal(6, wallet.GetProperty("categories").GetArrayLength());
        Assert.Equal(0, (await Get(second, "/api/today")).GetProperty("phases").GetArrayLength());
    }

    [Fact]
    public async Task A_new_account_builds_its_own_roadmap_phase_by_phase()
    {
        var (client, _) = await SignedUp();
        var created = await client.PostAsJsonAsync("/api/roadmap/phases", new { title = "Tuần 1: SQL", startDate = "2026-12-15", endDate = "2026-12-21", isParallel = false }, Ct);
        created.EnsureSuccessStatusCode();
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("id").GetGuid();
        (await client.PostAsJsonAsync("/api/roadmap/tasks", new { phaseId = id, title = "Học JOIN", link = (string?)null }, Ct)).EnsureSuccessStatusCode();
        (await client.PostAsJsonAsync("/api/roadmap/phases", new { title = "Sớm hơn", startDate = "2026-12-01", endDate = "2026-12-07", isParallel = false }, Ct)).EnsureSuccessStatusCode();

        var phases = (await Get(client, "/api/roadmap")).GetProperty("phases");
        Assert.Equal(["Sớm hơn", "Tuần 1: SQL"], phases.EnumerateArray().Select(p => p.GetProperty("title").GetString()));
        Assert.Equal(1, phases[1].GetProperty("totalCount").GetInt32());

        (await client.PutAsJsonAsync($"/api/roadmap/phases/{id}", new { title = "Tuần 1: SQL nâng cao", startDate = "2026-12-15", endDate = "2026-12-28", isParallel = false }, Ct)).EnsureSuccessStatusCode();
        phases = (await Get(client, "/api/roadmap")).GetProperty("phases");
        Assert.Equal("2026-12-28", phases[1].GetProperty("endDate").GetString());
        Assert.Equal(1, phases[1].GetProperty("totalCount").GetInt32());

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/roadmap/phases/{id}", Ct)).StatusCode);
        Assert.Equal(1, (await Get(client, "/api/roadmap")).GetProperty("phases").GetArrayLength());
    }

    [Fact]
    public async Task A_phase_must_end_on_or_after_its_start_and_needs_a_name()
    {
        var (client, _) = await SignedUp();
        var backwards = await client.PostAsJsonAsync("/api/roadmap/phases", new { title = "Ngược", startDate = "2026-12-15", endDate = "2026-12-14", isParallel = false }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, backwards.StatusCode);
        Assert.Equal("Ngày kết thúc phải từ ngày bắt đầu trở đi.", await Detail(backwards));

        var blank = await client.PostAsJsonAsync("/api/roadmap/phases", new { title = "   ", startDate = "2026-12-15", endDate = "2026-12-15", isParallel = false }, Ct);
        Assert.Equal(HttpStatusCode.BadRequest, blank.StatusCode);
        Assert.Equal(0, (await Get(client, "/api/roadmap")).GetProperty("phases").GetArrayLength());
    }

    [Fact]
    public async Task Nobody_can_change_or_delete_another_users_phase()
    {
        var (owner, _) = await SignedUp();
        var created = await owner.PostAsJsonAsync("/api/roadmap/phases", new { title = "Của tôi", startDate = "2026-12-15", endDate = "2026-12-21", isParallel = false }, Ct);
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("id").GetGuid();

        var (other, _) = await SignedUp();
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync($"/api/roadmap/phases/{id}", new { title = "Lấy", startDate = "2026-12-15", endDate = "2026-12-21", isParallel = false }, Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync($"/api/roadmap/phases/{id}", Ct)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync("/api/roadmap/tasks", new { phaseId = id, title = "Chen", link = (string?)null }, Ct)).StatusCode);
        Assert.Equal("Của tôi", (await Get(owner, "/api/roadmap")).GetProperty("phases")[0].GetProperty("title").GetString());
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

    // Codes by email

    private static Task<HttpResponseMessage> Forgot(HttpClient client, string email) =>
        client.PostAsJsonAsync("/api/auth/password/forgot", new { email }, Ct);

    private static Task<HttpResponseMessage> Reset(HttpClient client, string email, string code, string newPassword = "matkhau-456") =>
        client.PostAsJsonAsync("/api/auth/password/reset", new { email, code, newPassword }, Ct);

    private static Task<HttpResponseMessage> Confirm(HttpClient client, string code) =>
        client.PostAsJsonAsync("/api/auth/me/email/confirm", new { code }, Ct);

    private static string Other(string code) => code == "123456" ? "654321" : "123456";

    /// <summary>Account emails go out after the answer, so this waits for the one with the given subject.</summary>
    private async Task<string> CodeSentTo(string email, string subject)
    {
        for (var i = 0; i < 100; i++)
        {
            lock (app.Email.Sent)
            {
                var mail = app.Email.Sent.LastOrDefault(m => m.To == email && m.Subject.Contains(subject, StringComparison.Ordinal));
                if (mail.Body is not null)
                {
                    return Regex.Match(mail.Body, @"\b\d{6}\b").Value;
                }
            }

            await Task.Delay(50, Ct);
        }

        throw new InvalidOperationException($"No email about {subject}");
    }

    private async Task<HttpClient> Visitor()
    {
        var client = _host.CreateClient();
        await UseFreshCsrfToken(client);
        return client;
    }

    [Fact]
    public async Task A_new_account_works_before_its_email_is_confirmed_and_is_confirmed_with_the_code()
    {
        app.Email.Reset();
        var (client, email) = await SignedUp();
        Assert.True((await Get(client, "/api/auth/me")).GetProperty("needsEmailConfirmation").GetBoolean());
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/today", Ct)).StatusCode);

        var code = await CodeSentTo(email, "xác minh");
        Assert.Contains("Mã không đúng", await Detail(await Confirm(client, Other(code))), StringComparison.Ordinal);
        (await Confirm(client, code)).EnsureSuccessStatusCode();
        Assert.False((await Get(client, "/api/auth/me")).GetProperty("needsEmailConfirmation").GetBoolean());
    }

    [Fact]
    public async Task A_code_for_confirming_the_email_does_not_reset_the_password()
    {
        app.Email.Reset();
        var (_, email) = await SignedUp();
        var code = await CodeSentTo(email, "xác minh");
        Assert.Equal(HttpStatusCode.BadRequest, (await Reset(await Visitor(), email, code)).StatusCode);
    }

    [Fact]
    public async Task A_forgotten_password_is_replaced_with_a_code_that_works_once()
    {
        app.Email.Reset();
        var (_, email) = await SignedUp();
        var client = await Visitor();
        Assert.Equal(HttpStatusCode.NoContent, (await Forgot(client, email.ToUpperInvariant())).StatusCode);
        var code = await CodeSentTo(email, "mật khẩu");

        Assert.Contains("chữ số", await Detail(await Reset(client, email, code, "chicochuthuong")), StringComparison.Ordinal);
        Assert.Equal(HttpStatusCode.NoContent, (await Reset(client, email, code)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Reset(client, email, code, "matkhau-789")).StatusCode);

        Assert.Equal(HttpStatusCode.Unauthorized, (await Login(client, email, Password)).StatusCode);
        var login = await Login(client, email, "matkhau-456");
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);

        // Reading the code in the inbox also proves whose address it is.
        Assert.False((await login.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("needsEmailConfirmation").GetBoolean());
    }

    [Fact]
    public async Task Forgotten_password_does_not_tell_who_has_an_account()
    {
        app.Email.Reset();
        var (_, known) = await SignedUp();
        var unknown = NewEmail();
        var client = await Visitor();

        var forKnown = await Forgot(client, known);
        var forUnknown = await Forgot(client, unknown);
        Assert.Equal(HttpStatusCode.NoContent, forKnown.StatusCode);
        Assert.Equal(forKnown.StatusCode, forUnknown.StatusCode);

        var code = await CodeSentTo(known, "mật khẩu");
        var wrongForKnown = await Reset(client, known, Other(code));
        var wrongForUnknown = await Reset(client, unknown, Other(code));
        Assert.Equal(HttpStatusCode.BadRequest, wrongForKnown.StatusCode);
        Assert.Equal(wrongForKnown.StatusCode, wrongForUnknown.StatusCode);
        Assert.Equal(await Detail(wrongForKnown), await Detail(wrongForUnknown));
        Assert.DoesNotContain(app.Email.Sent, m => m.To == unknown);
    }

    [Fact]
    public async Task Guessing_the_code_locks_the_account_even_for_the_right_code()
    {
        app.Email.Reset();
        var (_, email) = await SignedUp();
        var client = await Visitor();
        await Forgot(client, email);
        var code = await CodeSentTo(email, "mật khẩu");
        for (var i = 0; i < 5; i++)
        {
            Assert.Equal(HttpStatusCode.BadRequest, (await Reset(client, email, Other(code))).StatusCode);
        }

        Assert.Contains("Mã không đúng", await Detail(await Reset(client, email, code)), StringComparison.Ordinal);
    }

    [Fact]
    public async Task One_address_gets_only_a_few_emails()
    {
        app.Email.Reset();
        var (_, email) = await SignedUp();
        var client = await Visitor();
        for (var i = 0; i < 8; i++)
        {
            Assert.Equal(HttpStatusCode.NoContent, (await Forgot(client, email)).StatusCode);
        }

        // A last email to someone else shows that everything before it has been handled.
        var (_, last) = await SignedUp();
        await CodeSentTo(last, "xác minh");
        Assert.Equal(5, app.Email.Sent.Count(m => m.To == email));
    }

    [Fact]
    public async Task Without_a_mail_account_signing_up_works_as_before_and_resetting_says_it_is_off()
    {
        app.Email.Reset();
        app.Email.IsConfigured = false;
        try
        {
            var (client, email) = await SignedUp();
            Assert.False((await Get(client, "/api/auth/me")).GetProperty("needsEmailConfirmation").GetBoolean());
            Assert.False((await Get(client, "/api/auth/options")).GetProperty("canSendEmail").GetBoolean());

            var visitor = await Visitor();
            Assert.Equal(HttpStatusCode.OK, (await Login(visitor, email, Password)).StatusCode);
            await UseFreshCsrfToken(visitor);
            var forgot = await Forgot(visitor, email);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, forgot.StatusCode);
            Assert.Contains("chưa bật gửi email", await Detail(forgot), StringComparison.Ordinal);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, (await Reset(visitor, email, "123456")).StatusCode);
            Assert.Empty(app.Email.Sent);
        }
        finally
        {
            app.Email.Reset();
        }
    }

    [Fact]
    public async Task The_owner_from_the_configuration_needs_no_confirmation()
    {
        var client = await Visitor();
        var login = await Login(client, AppFixture.OwnerEmail, AppFixture.OwnerPassword);
        Assert.False((await login.Content.ReadFromJsonAsync<JsonElement>(Ct)).GetProperty("needsEmailConfirmation").GetBoolean());
    }
}
