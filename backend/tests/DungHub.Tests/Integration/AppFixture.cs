using DungHub.Api.Infrastructure;
using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Data.Identity;
using DungHub.Tests.Integration;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Time.Testing;
using Testcontainers.PostgreSql;

[assembly: AssemblyFixture(typeof(AppFixture))]
[assembly: Xunit.v3.Parallelization(Mode = Xunit.Sdk.ParallelMode.None)]

namespace DungHub.Tests.Integration;

/// <summary>The real app on a real PostgreSQL. Only the clock and the outside services are faked.</summary>
public sealed class AppFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string OwnerEmail = "owner@test.example";
    public const string OwnerPassword = "test-password-1";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:17-alpine").Build();

    /// <summary>Starts at 10:00 on Monday 14/12/2026 in Vietnam. Tests move it forward and never rely on the exact date.</summary>
    public FakeTimeProvider Time { get; } = new(new DateTimeOffset(2026, 12, 14, 3, 0, 0, TimeSpan.Zero));
    public FakeAi Ai { get; } = new();
    public FakeEmail Email { get; } = new();
    public FakeCommits Commits { get; } = new();

    public async ValueTask InitializeAsync()
    {
        await _postgres.StartAsync();
        _ = Server;
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _postgres.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Default", _postgres.GetConnectionString());
        builder.UseSetting("Owner:Email", OwnerEmail);
        builder.UseSetting("Owner:Password", OwnerPassword);
        builder.UseSetting("Jobs:Enabled", "false");
        builder.UseSetting("Ai:DailyLimit", "3");
        builder.ConfigureTestServices(services =>
        {
            services.Replace(ServiceDescriptor.Singleton<TimeProvider>(Time));
            services.Replace(ServiceDescriptor.Singleton<IAiService>(Ai));
            services.Replace(ServiceDescriptor.Singleton<IEmailSender>(Email));
            services.Replace(ServiceDescriptor.Singleton<ICommitSource>(Commits));

            // The test client drops cookies that are past their real-world expiry, so cookies keep real time.
            services.Configure<CookieAuthenticationOptions>(IdentityConstants.ApplicationScheme, o => o.TimeProvider = TimeProvider.System);
        });
    }

    /// <summary>A fresh account. Rows are filtered per user, so tests do not see each other's data.</summary>
    public async Task<TestUser> NewUserAsync()
    {
        Ai.Reset();
        Email.Reset();
        await using var scope = Services.CreateAsyncScope();
        var email = $"{Guid.NewGuid():N}@test.example";
        var user = new AppUser { Id = Guid.CreateVersion7(), UserName = email, Email = email, DisplayName = "Test", GitHubUsername = "test-user" };
        var result = await scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>().CreateAsync(user, OwnerPassword);
        Assert.True(result.Succeeded);
        return new TestUser(this, new AppUserInfo(user.Id, email, "Test", EmailConfirmed: true));
    }
}

public sealed class TestUser(AppFixture app, AppUserInfo info)
{
    public AppUserInfo Info => info;

    /// <summary>Runs one use case in its own scope, the way a request or a background job does.</summary>
    public async Task<TResult> Run<TService, TResult>(Func<TService, Task<TResult>> action)
        where TService : notnull
    {
        await using var scope = app.Services.CreateAsyncScope();
        scope.ServiceProvider.GetRequiredService<CurrentUser>().ActFor(info.Id);
        return await action(scope.ServiceProvider.GetRequiredService<TService>());
    }

    public Task Run<TService>(Func<TService, Task> action)
        where TService : notnull =>
        Run<TService, bool>(async service =>
        {
            await action(service);
            return true;
        });
}

public sealed class FakeAi : IAiService
{
    public AiProvider Provider { get; set; }
    public string Model => "fake";
    public List<AiRequest> Requests { get; } = [];
    public Func<AiRequest, string> Answer { get; set; } = _ => "{}";

    public void Reset()
    {
        Provider = AiProvider.Gemini;
        Requests.Clear();
        Answer = _ => "{}";
    }

    public Task<string> GenerateJsonAsync(AiRequest request, CancellationToken ct)
    {
        Requests.Add(request);
        return Task.FromResult(Answer(request));
    }
}

public sealed class FakeEmail : IEmailSender
{
    public bool IsConfigured { get; set; } = true;
    public bool Fails { get; set; }
    public List<(string To, string Subject, string Body)> Sent { get; } = [];

    public void Reset()
    {
        IsConfigured = true;
        Fails = false;
        Sent.Clear();
    }

    public Task SendAsync(string to, string subject, string body, CancellationToken ct)
    {
        if (Fails)
        {
            throw new InvalidOperationException("SMTP is down");
        }

        lock (Sent)
        {
            Sent.Add((to, subject, body));
        }

        return Task.CompletedTask;
    }
}

public sealed class FakeCommits : ICommitSource
{
    public const string UnknownUsername = "nobody-here";

    public List<DateTimeOffset> Times { get; } = [];

    public Task<IReadOnlyList<DateTimeOffset>> GetCommitTimesAsync(string username, DateOnly from, DateOnly to, CancellationToken ct) =>
        username == UnknownUsername ? throw new CommitSourceException("Không thấy") : Task.FromResult<IReadOnlyList<DateTimeOffset>>(Times);
}
