using DungHub.Business.Common;
using DungHub.Data.Identity;
using Microsoft.AspNetCore.Identity;

namespace DungHub.Api.Infrastructure;

/// <summary>
/// Six-digit codes by email, to confirm an address or to set a new password. Identity makes and checks the codes;
/// they last a few minutes, and wrong ones count towards the same lockout as wrong passwords.
/// </summary>
public sealed class EmailCodeService(UserManager<AppUser> users, MailQueue mail)
{
    private const string WrongCode = "Mã không đúng hoặc đã hết hạn. Kiểm tra lại, hoặc lấy mã mới.";

    public bool CanSend => mail.IsConfigured;

    public bool NeedsConfirmation(AppUser user) => CanSend && !user.EmailConfirmed;

    /// <summary>Does nothing when email is off or the address is already confirmed.</summary>
    public async Task SendConfirmationAsync(AppUser user)
    {
        if (NeedsConfirmation(user))
        {
            var code = await users.GenerateEmailConfirmationTokenAsync(user);
            mail.Enqueue(user.Email!, "Mã xác minh email DungHub", Body(user, "Mã xác minh email của bạn là", code));
        }
    }

    public async Task ConfirmAsync(AppUser user, string code)
    {
        await ThrowIfLockedAsync(user);
        if (!(await users.ConfirmEmailAsync(user, code)).Succeeded)
        {
            await users.AccessFailedAsync(user);
            throw new InvalidInputException(WrongCode);
        }

        await users.ResetAccessFailedCountAsync(user);
    }

    /// <summary>Says nothing about whether the address has an account.</summary>
    public async Task SendPasswordCodeAsync(string email)
    {
        if (await users.FindByEmailAsync(email) is { } user)
        {
            var code = await users.GeneratePasswordResetTokenAsync(user);
            mail.Enqueue(user.Email!, "Mã đặt lại mật khẩu DungHub", Body(user, "Mã đặt lại mật khẩu của bạn là", code));
        }
    }

    /// <summary>An unknown address, a locked account and a wrong code all get the same answer.</summary>
    public async Task ResetPasswordAsync(string email, string code, string newPassword)
    {
        if (await users.FindByEmailAsync(email) is not { } user)
        {
            throw new InvalidInputException(WrongCode);
        }

        await ThrowIfLockedAsync(user);
        var result = await users.ResetPasswordAsync(user, code, newPassword);
        if (result.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken)))
        {
            await users.AccessFailedAsync(user);
            throw new InvalidInputException(WrongCode);
        }

        AccountService.Check(result);

        // The code came from the inbox, so the address belongs to this person.
        user.EmailConfirmed = true;
        AccountService.Check(await users.ResetAccessFailedCountAsync(user));
        AccountService.Check(await users.UpdateAsync(user));
    }

    private async Task ThrowIfLockedAsync(AppUser user)
    {
        if (await users.IsLockedOutAsync(user))
        {
            throw new InvalidInputException(WrongCode);
        }
    }

    private static string Body(AppUser user, string text, string code) =>
        $"Chào {user.DisplayName},\n\n{text}: {code}\nMã dùng được trong vài phút. Đừng đưa mã này cho ai.\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.\n\nDungHub";
}
