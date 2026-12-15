using DungHub.Api.Infrastructure;
using Microsoft.AspNetCore.Http;

namespace DungHub.Tests.Unit;

public class PageCachingTests
{
    [Theory]
    [InlineData("/index.html")]
    [InlineData("/vi")]
    [InlineData("/xin-viec/abc")]
    [InlineData("/theme.js")]
    public void Pages_are_checked_again_on_every_visit_so_a_deploy_shows_at_once(string path) =>
        Assert.Equal("no-cache", PageCaching.For(new PathString(path)));

    [Fact]
    public void Hashed_build_files_are_kept_for_a_year() =>
        Assert.Equal("public, max-age=31536000, immutable", PageCaching.For(new PathString("/assets/index-DZ1yxd-L.js")));
}
