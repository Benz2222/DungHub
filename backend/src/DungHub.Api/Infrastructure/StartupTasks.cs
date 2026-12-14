using DungHub.Business.Demo;
using DungHub.Business.Roadmap;
using DungHub.Business.Wallet;
using DungHub.Data;
using DungHub.Data.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Api.Infrastructure;

public sealed class OwnerOptions
{
    public const string Section = "Owner";

    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
    public string DisplayName { get; set; } = "Dũng";
}

public sealed class DemoOptions
{
    public const string Section = "Demo";

    public bool Enabled { get; set; }
}

/// <summary>Brings the database up to date and makes sure the one account exists before requests are served.</summary>
public static class StartupTasks
{
    public const string DemoEmail = "demo@dunghub.example";

    public static async Task RunAsync(WebApplication app, CancellationToken ct = default)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var services = scope.ServiceProvider;
        await services.GetRequiredService<AppDbContext>().Database.MigrateAsync(ct);

        var currentUser = services.GetRequiredService<CurrentUser>();
        if (app.Configuration.GetValue<bool>($"{DemoOptions.Section}:Enabled"))
        {
            // No password: the demo account can only be entered through the demo button.
            currentUser.ActFor((await EnsureUserAsync(services, DemoEmail, "bạn", password: null)).Id);
            await services.GetRequiredService<DemoDataService>().ResetAsync(ct);
            return;
        }

        var owner = app.Configuration.GetSection(OwnerOptions.Section).Get<OwnerOptions>() ?? new OwnerOptions();
        if (owner.Email.Length == 0 || owner.Password.Length == 0)
        {
            app.Logger.LogWarning("Owner:Email and Owner:Password are not set, so no account was created. See README.md");
            return;
        }

        currentUser.ActFor((await EnsureUserAsync(services, owner.Email, owner.DisplayName, owner.Password)).Id);
        await services.GetRequiredService<RoadmapService>().ImportSeedAsync(RoadmapSeedParser.ParseEmbedded(), ct);
        await services.GetRequiredService<WalletService>().EnsureDefaultCategoriesAsync(ct);
    }

    /// <summary>Configuration is the source of truth: changing the owner's email or password there and restarting changes the account.</summary>
    private static async Task<AppUser> EnsureUserAsync(IServiceProvider services, string email, string displayName, string? password)
    {
        var users = services.GetRequiredService<UserManager<AppUser>>();
        var user = await users.Users.OrderBy(u => u.Id).FirstOrDefaultAsync();
        if (user is null)
        {
            user = new AppUser { Id = Guid.CreateVersion7(), UserName = email, Email = email, DisplayName = displayName };
            Check(password is null ? await users.CreateAsync(user) : await users.CreateAsync(user, password));
            return user;
        }

        if ((password is null) != (user.Email == DemoEmail))
        {
            throw new InvalidOperationException("This database belongs to the other mode (demo or real). Use a separate database for the demo.");
        }

        if (password is not null && !await users.CheckPasswordAsync(user, password))
        {
            Check(await users.RemovePasswordAsync(user));
            Check(await users.AddPasswordAsync(user, password));
        }

        if (user.Email != email || user.DisplayName != displayName)
        {
            user.UserName = email;
            user.Email = email;
            user.DisplayName = displayName;
            Check(await users.UpdateAsync(user));
        }

        return user;
    }

    private static void Check(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            throw new InvalidOperationException("Could not set up the account: " + string.Join(" ", result.Errors.Select(e => e.Description)));
        }
    }
}
