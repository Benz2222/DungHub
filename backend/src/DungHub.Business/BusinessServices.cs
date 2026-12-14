using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Demo;
using DungHub.Business.Home;
using DungHub.Business.Interview;
using DungHub.Business.Jobs;
using DungHub.Business.Roadmap;
using DungHub.Business.Schedule;
using DungHub.Business.Wallet;
using Microsoft.Extensions.DependencyInjection;

namespace DungHub.Business;

public static class BusinessServices
{
    public static IServiceCollection AddBusiness(this IServiceCollection services) => services
        .AddScoped<RoadmapService>()
        .AddScoped<JobApplicationService>()
        .AddScoped<CvService>()
        .AddScoped<JdAnalysisService>()
        .AddScoped<ReminderPlanner>()
        .AddScoped<ReminderDispatcher>()
        .AddScoped<ScheduleService>()
        .AddScoped<AiGateway>()
        .AddScoped<WalletService>()
        .AddScoped<ExpenseDraftService>()
        .AddScoped<QuestionBankService>()
        .AddScoped<MockInterviewService>()
        .AddScoped<CodingStatsService>()
        .AddScoped<TodayService>()
        .AddScoped<DemoDataService>();
}
