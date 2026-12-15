using Microsoft.AspNetCore.StaticFiles;

namespace DungHub.Api.Infrastructure;

/// <summary>
/// How long browsers may keep the built React app. Files under /assets have a hash in their
/// name, so a new deploy gives them new names and they can be kept for a year. Everything else,
/// index.html above all, must be checked again on every visit, or a deploy stays unseen.
/// </summary>
public static class PageCaching
{
    public const string Forever = "public, max-age=31536000, immutable";
    public const string AskEveryTime = "no-cache";

    public static string For(PathString path) => path.StartsWithSegments("/assets") ? Forever : AskEveryTime;

    public static StaticFileOptions Options() => new()
    {
        OnPrepareResponse = context => context.Context.Response.Headers.CacheControl = For(context.Context.Request.Path),
    };
}
