using System.Net.Http.Headers;
using DungHub.Business.Ai;
using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Data.Ai;
using DungHub.Data.External;
using DungHub.Data.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace DungHub.Data;

public static class DataServices
{
    public static IServiceCollection AddData(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddDbContext<AppDbContext>((provider, options) => options
            .UseNpgsql(provider.GetRequiredService<IConfiguration>().GetConnectionString("Default"))
            .UseSnakeCaseNamingConvention());
        services.AddScoped<IAppDbContext>(provider => provider.GetRequiredService<AppDbContext>());
        services.AddScoped<IUserDirectory, UserDirectory>();

        services.AddOptions<EmailOptions>().BindConfiguration(EmailOptions.Section);
        services.AddSingleton<IEmailSender, SmtpEmailSender>();

        services.AddOptions<GitHubOptions>().BindConfiguration(GitHubOptions.Section);
        services.AddHttpClient<ICommitSource, GitHubCommitSource>(client =>
        {
            client.BaseAddress = new Uri("https://api.github.com/");
            client.Timeout = TimeSpan.FromSeconds(20);
            client.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("personal-dashboard", "1.0"));
            client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
        });

        AddAi(services, configuration);
        return services;
    }

    private static void AddAi(IServiceCollection services, IConfiguration configuration)
    {
        services.AddOptions<AiOptions>().BindConfiguration(AiOptions.Section)
            .Validate(
                o => o.Provider != AiProvider.Gemini || (o.Gemini.ApiKey.Length > 0 && o.Gemini.Model.Length > 0),
                "Ai:Provider is Gemini but Ai:Gemini:ApiKey or Ai:Gemini:Model is missing.")
            .Validate(
                o => o.Provider != AiProvider.Ollama || o.Ollama.Model.Length > 0,
                "Ai:Provider is Ollama but Ai:Ollama:Model is missing.")
            .ValidateOnStart();

        var options = configuration.GetSection(AiOptions.Section).Get<AiOptions>() ?? new AiOptions();
        void Configure(HttpClient client, string baseUrl)
        {
            client.BaseAddress = new Uri(baseUrl.TrimEnd('/') + "/");
            client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
        }

        switch (options.Provider)
        {
            case AiProvider.Gemini:
                services.AddHttpClient<IAiService, GeminiAiService>(c => Configure(c, options.Gemini.BaseUrl));
                break;
            case AiProvider.Ollama:
                services.AddHttpClient<IAiService, OllamaAiService>(c => Configure(c, options.Ollama.BaseUrl));
                break;
            case AiProvider.Demo:
                services.AddSingleton<IAiService, DemoAiService>();
                break;
            default:
                services.AddSingleton<IAiService, DisabledAiService>();
                break;
        }
    }
}
