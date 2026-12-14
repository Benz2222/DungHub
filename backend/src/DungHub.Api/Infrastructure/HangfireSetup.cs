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

    public sealed class SignedInOnly : IDashboardAuthorizationFilter
    {
        public bool Authorize(DashboardContext context) => context.GetHttpContext().User.Identity?.IsAuthenticated == true;
    }
}
