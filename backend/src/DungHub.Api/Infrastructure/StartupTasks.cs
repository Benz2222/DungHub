using DungHub.Data;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Api.Infrastructure;

/// <summary>An optional account made from configuration. Its owner is the only one who may open the jobs dashboard.</summary>
public sealed class OwnerOptions
{
    public const string Section = "Owner";

    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
    public string DisplayName { get; set; } = "Dũng";

    public bool IsSet => Email.Length > 0 && Password.Length > 0;

    public static OwnerOptions From(IConfiguration configuration) =>
        configuration.GetSection(Section).Get<OwnerOptions>() ?? new OwnerOptions();
}

/// <summary>Brings the database up to date before requests are served.</summary>
public static class StartupTasks
{
    public static async Task RunAsync(WebApplication app, CancellationToken ct = default)
    {
        await using var scope = app.Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync(ct);

        var owner = OwnerOptions.From(app.Configuration);
        if (owner.IsSet)
        {
            await scope.ServiceProvider.GetRequiredService<AccountService>().EnsureOwnerAsync(owner, ct);
        }
    }
}
