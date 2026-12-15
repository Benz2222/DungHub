using DungHub.Business.Coding;
using DungHub.Business.Common;
using DungHub.Business.Roadmap;
using DungHub.Business.Wallet;
using DungHub.Data;
using DungHub.Data.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DungHub.Api.Infrastructure;

/// <summary>
/// Creates, changes and deletes accounts. Someone who signs up starts with an empty roadmap and only the default
/// expense categories; the 12-week roadmap in docs/roadmap-seed.md belongs to the owner alone.
/// </summary>
public sealed class AccountService(
    UserManager<AppUser> users,
    AppDbContext db,
    CurrentUser currentUser,
    RoadmapService roadmap,
    WalletService wallet,
    CodingStatsService coding)
{
    public Task<AppUser> SignUpAsync(string email, string displayName, string password, CancellationToken ct) =>
        CreateAsync(email, displayName, password, withOwnersRoadmap: false, ct);

    /// <summary>Configuration is the source of truth for the owner's password: changing it there and restarting changes the account.</summary>
    public async Task EnsureOwnerAsync(OwnerOptions owner, CancellationToken ct)
    {
        if (await users.FindByEmailAsync(owner.Email) is not { } user)
        {
            user = await CreateAsync(owner.Email, owner.DisplayName, owner.Password, withOwnersRoadmap: true, ct);
        }

        if (!user.EmailConfirmed)
        {
            // Whoever runs the app wrote this address down, so there is nothing to confirm.
            user.EmailConfirmed = true;
            Check(await users.UpdateAsync(user));
        }

        if (!await users.CheckPasswordAsync(user, owner.Password))
        {
            Check(await users.RemovePasswordAsync(user));
            Check(await users.AddPasswordAsync(user, owner.Password));
        }
    }

    public async Task UpdateProfileAsync(AppUser user, string displayName, string? gitHubUsername, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var gitHubChanged = user.GitHubUsername != gitHubUsername;
        user.DisplayName = displayName;
        user.GitHubUsername = gitHubUsername;
        Check(await users.UpdateAsync(user));
        if (gitHubChanged)
        {
            // Fails when GitHub does not know the name; nothing is saved then.
            await coding.SyncCommitsAsync(ct);
        }

        await transaction.CommitAsync(ct);
    }

    public async Task ChangePasswordAsync(AppUser user, string currentPassword, string newPassword) =>
        Check(await users.ChangePasswordAsync(user, currentPassword, newPassword));

    /// <summary>Deletes the account of the signed-in user with everything in it.</summary>
    public async Task DeleteAsync(AppUser user, string password, CancellationToken ct)
    {
        if (!await users.CheckPasswordAsync(user, password))
        {
            throw new InvalidInputException("Mật khẩu không đúng.");
        }

        await using var transaction = await db.Database.BeginTransactionAsync(ct);

        // Expenses hold on to their category, so they go before the cascade reaches the categories.
        await db.Expenses.ExecuteDeleteAsync(ct);
        Check(await users.DeleteAsync(user));
        await transaction.CommitAsync(ct);
    }

    private async Task<AppUser> CreateAsync(string email, string displayName, string password, bool withOwnersRoadmap, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var user = new AppUser { Id = Guid.CreateVersion7(), UserName = email, Email = email, DisplayName = displayName };
        Check(await users.CreateAsync(user, password));
        currentUser.ActFor(user.Id);
        if (withOwnersRoadmap)
        {
            await roadmap.ImportSeedAsync(RoadmapSeedParser.ParseEmbedded(), startOn: null, ct);
        }

        await wallet.EnsureDefaultCategoriesAsync(ct);
        await transaction.CommitAsync(ct);
        return user;
    }

    internal static void Check(IdentityResult result)
    {
        if (result.Succeeded)
        {
            return;
        }

        var codes = result.Errors.Select(e => e.Code).ToList();
        if (codes.Contains(nameof(IdentityErrorDescriber.DuplicateUserName)))
        {
            throw new ConflictException("Email này đã có tài khoản. Hãy đăng nhập.");
        }

        throw new InvalidInputException(codes switch
        {
            _ when codes.Contains(nameof(IdentityErrorDescriber.PasswordMismatch)) => "Mật khẩu hiện tại không đúng.",
            _ when codes.Exists(c => c.StartsWith("Password", StringComparison.Ordinal)) => "Mật khẩu cần ít nhất 10 ký tự, có cả chữ thường và chữ số.",
            _ when codes.Contains(nameof(IdentityErrorDescriber.InvalidUserName)) => "Email có ký tự không dùng được.",
            _ => "Không lưu được tài khoản. Tải lại trang rồi thử lại.",
        });
    }
}
