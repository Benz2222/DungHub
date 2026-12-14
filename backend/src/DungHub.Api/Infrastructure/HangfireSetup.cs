using Hangfire;
using Hangfire.Dashboard;
using Hangfire.PostgreSql;

namespace DungHub.Api.Infrastructure;

public static class HangfireSetup
{
    public static void AddJobs(this IServiceCollection services)
    {
        services.AddHangfire((provider, config) => config
            .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
            .UseSimpleAssemblyNameTypeSerializer()
            .UseRecommendedSerializerSettings()
            .UsePostgreSqlStorage(o => o.UseNpgsqlConnection(provider.GetRequiredService<IConfiguration>().GetConnectionString("Default"))));
        services.AddHangfireServer(o => o.WorkerCount = 2);
    }

    /// <summary>The dashboard shows every user's jobs, so only the configured owner may open it. No owner means nobody.</summary>
    public sealed class OwnerOnly(OwnerOptions owner) : IDashboardAuthorizationFilter
    {
        public bool Authorize(DashboardContext context) =>
            owner.IsSet && string.Equals(context.GetHttpContext().User.Identity?.Name, owner.Email, StringComparison.OrdinalIgnoreCase);
    }
}
