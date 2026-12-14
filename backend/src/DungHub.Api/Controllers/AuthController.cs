using System.ComponentModel.DataAnnotations;
using DungHub.Api.Infrastructure;
using DungHub.Business.Ai;
using DungHub.Data.Identity;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

namespace DungHub.Api.Controllers;

public sealed record LoginRequest([Required, StringLength(256)] string Email, [Required, StringLength(200)] string Password);

public sealed record CsrfTokenDto(string Token);

public sealed record AppInfoDto(bool DemoMode);

public sealed record SessionUserDto(string DisplayName, string Email, AiProvider AiProvider);

[ApiController]
[Route("api/auth")]
public sealed class AuthController(
    SignInManager<AppUser> signIn, UserManager<AppUser> users, IAntiforgery antiforgery, IAiService ai, IOptions<DemoOptions> demo) : ControllerBase
{
    public const string SignInLimit = "sign-in";

    [HttpGet("info")]
    [AllowAnonymous]
    public AppInfoDto Info() => new(demo.Value.Enabled);

    /// <summary>The token is tied to the signed-in user, so the client asks again after signing in or out.</summary>
    [HttpGet("csrf")]
    [AllowAnonymous]
    public CsrfTokenDto Csrf() => new(antiforgery.GetAndStoreTokens(HttpContext).RequestToken!);

    [HttpGet("me")]
    public async Task<ActionResult<SessionUserDto>> Me() =>
        await users.GetUserAsync(User) is { } user ? ToDto(user) : Unauthorized();

    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(SignInLimit)]
    public async Task<ActionResult<SessionUserDto>> Login(LoginRequest request)
    {
        if (await users.FindByEmailAsync(request.Email) is { } user)
        {
            var result = await signIn.PasswordSignInAsync(user, request.Password, isPersistent: true, lockoutOnFailure: true);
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

    [HttpPost("demo")]
    [AllowAnonymous]
    [EnableRateLimiting(SignInLimit)]
    public async Task<ActionResult<SessionUserDto>> Demo()
    {
        if (!demo.Value.Enabled || await users.FindByEmailAsync(StartupTasks.DemoEmail) is not { } user)
        {
            return NotFound();
        }

        await signIn.SignInAsync(user, isPersistent: false);
        return ToDto(user);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }

    private SessionUserDto ToDto(AppUser user) => new(user.DisplayName, user.Email ?? "", ai.Provider);
}
