using AiChatbotSaas.Api.Helpers;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure.Data;
using AiChatbotSaas.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AiChatbotSaas.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController : ControllerBase
{
    private readonly AiChatbotDbContext _db;
    private readonly JwtTokenService _jwt;

    public AuthController(AiChatbotDbContext db, JwtTokenService jwt)
    {
        _db = db;
        _jwt = jwt;
    }

    [HttpPost("register")]
    public IActionResult Register()
        => StatusCode(StatusCodes.Status403Forbidden, new
        {
            message = "Self-registration is disabled. Workspaces are provisioned by the platform administrator."
        });

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login([FromBody] AuthLoginRequest req, CancellationToken ct)
    {
        var email = (req.Email ?? string.Empty).Trim().ToLowerInvariant();
        var user = await _db.Users.Include(u => u.Tenant).FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user == null || !user.IsActive || !user.Tenant.IsActive || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password." });

        var token = _jwt.GenerateToken(user);
        return Ok(new AuthResponse(token, new UserProfileDto(
            user.Id, user.TenantId, user.Tenant.Name, user.Tenant.PlanTier, user.FullName, user.Email, user.Role.ToString(), user.Tenant.MaxBots)));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserProfileDto>> Me(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var user = await _db.Users.Include(u => u.Tenant).AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null)
            return NotFound();

        return Ok(new UserProfileDto(
            user.Id, user.TenantId, user.Tenant.Name, user.Tenant.PlanTier, user.FullName, user.Email, user.Role.ToString(), user.Tenant.MaxBots));
    }

    [Authorize]
    [HttpGet("account")]
    public async Task<ActionResult<UserAccountDetailsDto>> GetAccountDetails(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var user = await _db.Users.Include(u => u.Tenant).AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null)
            return NotFound();

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var messagesThisMonth = await _db.ChatMessages
            .AsNoTracking()
            .CountAsync(m => m.TenantId == user.TenantId && m.Role == MessageRole.Visitor && m.CreatedAtUtc >= monthStart, ct);

        return Ok(new UserAccountDetailsDto(
            user.Id,
            user.TenantId,
            user.Tenant.Name,
            user.Tenant.Slug,
            user.Tenant.PlanTier,
            user.Tenant.MonthlyMessageQuota,
            user.Tenant.MaxKnowledgeSources,
            user.Tenant.MaxBots,
            messagesThisMonth,
            user.FullName,
            user.Email,
            user.Role.ToString(),
            user.CreatedAtUtc));
    }

    [Authorize]
    [HttpPut("profile")]
    public async Task<ActionResult<UserProfileDto>> UpdateProfile([FromBody] UpdateProfileRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.FullName) || string.IsNullOrWhiteSpace(req.Email))
            return BadRequest(new { message = "Full name and email are required." });

        var userId = User.GetUserId();
        var user = await _db.Users.Include(u => u.Tenant).FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null)
            return NotFound();

        var normalizedEmail = req.Email.Trim().ToLowerInvariant();
        if (normalizedEmail != user.Email && await _db.Users.AnyAsync(u => u.Email == normalizedEmail && u.Id != user.Id, ct))
            return Conflict(new { message = "An account with this email already exists." });

        user.FullName = req.FullName.Trim();
        user.Email = normalizedEmail;

        if (!string.IsNullOrWhiteSpace(req.TenantName) && (user.Role == UserRole.User || user.Role == UserRole.SuperAdmin))
            user.Tenant.Name = req.TenantName.Trim();

        await _db.SaveChangesAsync(ct);

        return Ok(new UserProfileDto(
            user.Id, user.TenantId, user.Tenant.Name, user.Tenant.PlanTier, user.FullName, user.Email, user.Role.ToString(), user.Tenant.MaxBots));
    }

    [Authorize]
    [HttpPut("password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.CurrentPassword) || string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 6)
            return BadRequest(new { message = "New password must be at least 6 characters." });

        var userId = User.GetUserId();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user == null)
            return NotFound();

        if (!BCrypt.Net.BCrypt.Verify(req.CurrentPassword, user.PasswordHash))
            return BadRequest(new { message = "Current password is incorrect." });

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
        await _db.SaveChangesAsync(ct);

        return Ok(new { message = "Password updated successfully." });
    }
}
