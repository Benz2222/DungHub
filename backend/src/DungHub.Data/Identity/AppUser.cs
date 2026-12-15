using DungHub.Business.Common;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Data.Identity;

public sealed class AppUser : IdentityUser<Guid>
{
    public string DisplayName { get; set; } = "";
    public string? GitHubUsername { get; set; }
}

public sealed class UserDirectory(AppDbContext db) : IUserDirectory
{
    public async Task<IReadOnlyList<AppUserInfo>> ListAsync(CancellationToken ct) =>
        await db.Users.AsNoTracking().Select(u => new AppUserInfo(u.Id, u.Email ?? "", u.DisplayName, u.EmailConfirmed, u.GitHubUsername)).ToListAsync(ct);

    public Task<string?> GetGitHubUsernameAsync(Guid userId, CancellationToken ct) =>
        db.Users.Where(u => u.Id == userId).Select(u => u.GitHubUsername).FirstOrDefaultAsync(ct);
}
