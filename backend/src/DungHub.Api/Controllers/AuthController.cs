using System.ComponentModel.DataAnnotations;
using DungHub.Api.Infrastructure;
using DungHub.Business.Ai;
using DungHub.Business.Common;
using DungHub.Data.Identity;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace DungHub.Api.Controllers;

/// <param name="RememberMe">False ends the session when the browser closes; true keeps it for 14 days.</param>
public sealed record LoginRequest([Required, StringLength(256)] string Email, [Required, StringLength(200)] string Password, bool RememberMe);

public sealed record RegisterRequest(
    [Required, StringLength(100)] string DisplayName,
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(200, MinimumLength = 10)] string Password);

public sealed record UpdateProfileRequest(
    [Required, StringLength(100)] string DisplayName,
    [RegularExpression("^[A-Za-z0-9][A-Za-z0-9-]{0,38}$", ErrorMessage = "Tên GitHub chỉ có chữ, số và dấu gạch ngang. Nhập tên, không nhập link.")] string? GitHubUsername);

public sealed record ChangePasswordRequest(
    [Required, StringLength(200)] string CurrentPassword,
    [Required, StringLength(200, MinimumLength = 10)] string NewPassword);

public sealed record DeleteAccountRequest([Required, StringLength(200)] string Password);

public sealed record ForgotPasswordRequest([Required, EmailAddress, StringLength(256)] string Email);

public sealed record ResetPasswordRequest(
    [Required, EmailAddress, StringLength(256)] string Email,
    [Required, StringLength(20)] string Code,
    [Required, StringLength(200, MinimumLength = 10)] string NewPassword);

public sealed record ConfirmEmailRequest([Required, StringLength(20)] string Code);

/// <param name="CanSendEmail">False when no mail account is configured: passwords cannot be reset then.</param>
public sealed record AuthOptionsDto(bool CanSendEmail);

public sealed record CsrfTokenDto(string Token);

public sealed record SessionUserDto(string DisplayName, string Email, string? GitHubUsername, AiProvider AiProvider, bool NeedsEmailConfirmation);

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    SignInManager<AppUser> signIn, UserManager<AppUser> users, AccountService accounts, EmailCodeService codes, IAntiforgery antiforgery, IAiService ai) : ControllerBase
{
    public const string SignInLimit = "sign-in";
    public const string SignUpLimit = "sign-up";
    public const string EmailLimit = "email";

    /// <summary>The token is tied to the signed-in user, so the client asks again after signing in or out.</summary>
    [HttpGet("csrf")]
    [AllowAnonymous]
    public CsrfTokenDto Csrf() => new(antiforgery.GetAndStoreTokens(HttpContext).RequestToken!);

    [HttpGet("options")]
    [AllowAnonymous]
    public AuthOptionsDto Options() => new(codes.CanSend);

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting(SignUpLimit)]
    public async Task<ActionResult<SessionUserDto>> Register(RegisterRequest request, CancellationToken ct)
    {
        var user = await accounts.SignUpAsync(request.Email.Trim(), request.DisplayName.Trim(), request.Password, ct);
        await codes.SendConfirmationAsync(user);
        await signIn.SignInAsync(user, isPersistent: false);
        return ToDto(user);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(SignInLimit)]
    public async Task<ActionResult<SessionUserDto>> Login(LoginRequest request)
    {
        if (await users.FindByEmailAsync(request.Email.Trim()) is { } user)
        {
            var result = await signIn.PasswordSignInAsync(user, request.Password, request.RememberMe, lockoutOnFailure: true);
            if (result.Succeeded)
            {
                return ToDto(user);
            }

            if (result.IsLockedOut)
            {
                return Problem(statusCode: StatusCodes.Status429TooManyRequests, title: "Tạm khóa đăng nhập", detail: "Sai mật khẩu nhiều lần. Thử lại sau 15 phút.");
            }
        }

        return Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Chưa đăng nhập được", detail: "Email hoặc mật khẩu không đúng.");
    }

    /// <summary>Always the same answer, so it cannot be used to find out who has an account.</summary>
    [HttpPost("password/forgot")]
    [AllowAnonymous]
    [EnableRateLimiting(EmailLimit)]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        if (!codes.CanSend)
        {
            return EmailIsOff();
        }

        await codes.SendPasswordCodeAsync(request.Email.Trim());
        return NoContent();
    }

    [HttpPost("password/reset")]
    [AllowAnonymous]
    [EnableRateLimiting(SignInLimit)]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        if (!codes.CanSend)
        {
            return EmailIsOff();
        }

        await codes.ResetPasswordAsync(request.Email.Trim(), request.Code.Trim(), request.NewPassword);
        return NoContent();
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }

    [HttpGet("me")]
    public async Task<ActionResult<SessionUserDto>> Me() =>
        await users.GetUserAsync(User) is { } user ? ToDto(user) : Unauthorized();

    [HttpPut("me")]
    public async Task<ActionResult<SessionUserDto>> UpdateProfile(UpdateProfileRequest request, CancellationToken ct)
    {
        if (await users.GetUserAsync(User) is not { } user)
        {
            return Unauthorized();
        }

        await accounts.UpdateProfileAsync(user, request.DisplayName.Trim(), request.GitHubUsername.TrimToNull(), ct);
        return ToDto(user);
    }

    [HttpPost("me/email/code")]
    [EnableRateLimiting(EmailLimit)]
    public async Task<IActionResult> SendEmailCode()
    {
        if (await users.GetUserAsync(User) is not { } user)
        {
            return Unauthorized();
        }

        if (!codes.CanSend)
        {
            return EmailIsOff();
        }

        await codes.SendConfirmationAsync(user);
        return NoContent();
    }

    [HttpPost("me/email/confirm")]
    [EnableRateLimiting(SignInLimit)]
    public async Task<ActionResult<SessionUserDto>> ConfirmEmail(ConfirmEmailRequest request)
    {
        if (await users.GetUserAsync(User) is not { } user)
        {
            return Unauthorized();
        }

        await codes.ConfirmAsync(user, request.Code.Trim());
        return ToDto(user);
    }

    [HttpPost("me/password")]
    [EnableRateLimiting(SignInLimit)]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        if (await users.GetUserAsync(User) is not { } user)
        {
            return Unauthorized();
        }

        await accounts.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);

        // Changing the password ends the other sessions; this one gets a new cookie.
        await signIn.RefreshSignInAsync(user);
        return NoContent();
    }

    [HttpPost("me/delete")]
    [EnableRateLimiting(SignInLimit)]
    public async Task<IActionResult> DeleteAccount(DeleteAccountRequest request, CancellationToken ct)
    {
        if (await users.GetUserAsync(User) is not { } user)
        {
            return Unauthorized();
        }

        await accounts.DeleteAsync(user, request.Password, ct);
        await signIn.SignOutAsync();
        return NoContent();
    }

    private ObjectResult EmailIsOff() =>
        Problem(statusCode: StatusCodes.Status503ServiceUnavailable, title: "Chưa gửi được email", detail: "Web này chưa bật gửi email, nên chưa dùng được chức năng này.");

    private SessionUserDto ToDto(AppUser user) =>
        new(user.DisplayName, user.Email ?? "", user.GitHubUsername, ai.Provider, codes.NeedsConfirmation(user));
}
