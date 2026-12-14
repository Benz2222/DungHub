using System.Security.Claims;
using DungHub.Business.Common;

namespace DungHub.Api.Infrastructure;

/// <summary>The signed-in user, or the user a background job or startup step acts for.</summary>
public sealed class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private Guid? _actingFor;

    public Guid? Id => _actingFor
        ?? (Guid.TryParse(accessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null);

    /// <summary>Only for code that runs outside a request, and for sign-up, where the account was just created.</summary>
    public void ActFor(Guid userId) => _actingFor = userId;
}
