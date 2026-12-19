using System.Security.Claims;

namespace AiChatbotSaas.Api.Helpers;

public static class AuthClaimsExtensions
{
    public static Guid GetTenantId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirst("tenant_id")?.Value;
        return Guid.TryParse(raw, out var id) ? id : throw new UnauthorizedAccessException("Missing tenant claim.");
    }

    public static Guid GetUserId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return Guid.TryParse(raw, out var id) ? id : throw new UnauthorizedAccessException("Missing user claim.");
    }

    public static bool IsSuperAdmin(this ClaimsPrincipal user)
        => string.Equals(user.FindFirst(ClaimTypes.Role)?.Value, "SuperAdmin", StringComparison.OrdinalIgnoreCase);
}
