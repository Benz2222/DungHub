using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using DungHub.Api.Controllers;
using DungHub.Api.Infrastructure;
using DungHub.Business;
using DungHub.Business.Ai;
using DungHub.Business.Common;
using DungHub.Data;
using DungHub.Data.Identity;
using Hangfire;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;

var builder = WebApplication.CreateBuilder(args);
var configuration = builder.Configuration;
var jobsEnabled = configuration.GetValue<bool>("Jobs:Enabled");

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<CurrentUser>();
builder.Services.AddScoped<ICurrentUser>(provider => provider.GetRequiredService<CurrentUser>());
builder.Services.AddData(configuration);
builder.Services.AddBusiness();
builder.Services.AddScoped<AccountService>();
builder.Services.AddScoped<EmailCodeService>();
builder.Services.AddSingleton<MailQueue>();
builder.Services.AddHostedService(provider => provider.GetRequiredService<MailQueue>());

// Sign-in: one cookie, kept valid across restarts by storing the keys in PostgreSQL.
builder.Services.AddDataProtection().SetApplicationName("DungHub").PersistKeysToDbContext<AppDbContext>();
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
builder.Services.AddIdentityCore<AppUser>(options =>
    {
        options.Password.RequiredLength = 10;
        options.Password.RequireNonAlphanumeric = false;
        options.Password.RequireUppercase = false;
        options.Lockout.MaxFailedAccessAttempts = 5;
        options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);

        // Short codes to type in, instead of links that need to know the public address of the site.
        options.Tokens.EmailConfirmationTokenProvider = TokenOptions.DefaultEmailProvider;
        options.Tokens.PasswordResetTokenProvider = TokenOptions.DefaultEmailProvider;
    })
    .AddEntityFrameworkStores<AppDbContext>()
    .AddSignInManager()
    .AddTokenProvider<EmailTokenProvider<AppUser>>(TokenOptions.DefaultEmailProvider);
builder.Services.ConfigureApplicationCookie(options =>
{
    options.Cookie.Name = "dunghub.auth";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    options.ExpireTimeSpan = TimeSpan.FromDays(14);
    options.SlidingExpiration = true;

    // This is an API: answer with a status code, never redirect to a login page.
    options.Events.OnRedirectToLogin = context =>
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        return Task.CompletedTask;
    };
    options.Events.OnRedirectToAccessDenied = context =>
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        return Task.CompletedTask;
    };
});

// Everything needs a signed-in user unless it says otherwise.
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = CsrfFilter.HeaderName;
    options.Cookie.Name = "dunghub.csrf";
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
    options.Cookie.SameSite = SameSiteMode.Strict;
});
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(AuthController.SignInLimit, context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
    options.AddPolicy(AuthController.SignUpLimit, context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(10) }));
    options.AddPolicy(AuthController.EmailLimit, context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(10) }));
});

builder.Services
    .AddControllers(options =>
    {
        options.Filters.Add<CsrfFilter>();
        options.ModelMetadataDetailsProviders.Add(new VietnameseValidation());
    })
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(namingPolicy: null, allowIntegerValues: false)))
    .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = VietnameseValidation.CreateResponse);
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<AppExceptionHandler>();
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
if (jobsEnabled)
{
    builder.Services.AddJobs();
}

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

app.Use(async (context, next) =>
{
    var headers = context.Response.Headers;
    headers.XContentTypeOptions = "nosniff";
    headers["Referrer-Policy"] = "same-origin";
    if (!context.Request.Path.StartsWithSegments("/hangfire"))
    {
        // YouTube only for the background music: its player script, and the player frame from the no-cookie domain.
        headers.ContentSecurityPolicy = "default-src 'self'; script-src 'self' https://www.youtube.com; frame-src https://www.youtube-nocookie.com; img-src 'self' data: blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
    }

    await next();
});

// The built React app, when it is in wwwroot. The page itself is public; its data is not.
app.UseDefaultFiles();
app.UseStaticFiles(PageCaching.Options());
app.UseRouting();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health").AllowAnonymous();
app.Map("/api/{**path}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound, title: "Không tìm thấy"));
if (jobsEnabled)
{
    app.MapHangfireDashboard("/hangfire", new DashboardOptions { Authorization = [new HangfireSetup.OwnerOnly(OwnerOptions.From(configuration))] });
}

app.MapFallbackToFile("index.html", PageCaching.Options()).AllowAnonymous();

await StartupTasks.RunAsync(app);
if (jobsEnabled)
{
    BackgroundJobs.Schedule(
        app.Services.GetRequiredService<IRecurringJobManager>(), app.Services.GetRequiredService<IBackgroundJobClient>());
}

await app.RunAsync();
