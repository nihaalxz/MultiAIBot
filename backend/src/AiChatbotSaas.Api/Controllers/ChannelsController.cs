using AiChatbotSaas.Api.Helpers;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AiChatbotSaas.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public sealed class ChannelsController : ControllerBase
{
    private readonly AiChatbotDbContext _db;
    private readonly IMetaChannelSender _sender;

    public ChannelsController(AiChatbotDbContext db, IMetaChannelSender sender)
    {
        _db = db;
        _sender = sender;
    }

    [HttpGet("bot/{botId:guid}")]
    public async Task<ActionResult<List<ChannelConnectionDto>>> ListForBot(Guid botId, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var bot = await _db.BotConfigs.AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == botId && (isSuperAdmin || b.TenantId == tenantId), ct);
        if (bot == null)
            return NotFound(new { message = "Bot not found." });

        var list = await _db.ChannelConnections
            .AsNoTracking()
            .Where(c => c.BotConfigId == botId)
            .OrderBy(c => c.Channel)
            .ToListAsync(ct);

        return Ok(list.Select(ToDto).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<ChannelConnectionDto>> Upsert([FromBody] UpsertChannelConnectionRequest req, CancellationToken ct)
    {
        if (!Enum.TryParse<ConversationChannel>(req.Channel, true, out var channel) ||
            channel == ConversationChannel.Web)
        {
            return BadRequest(new { message = "Channel must be WhatsApp or Instagram." });
        }

        if (string.IsNullOrWhiteSpace(req.ExternalAccountId))
            return BadRequest(new { message = "External Account ID (Phone Number ID or Instagram Account ID) is required." });

        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var bot = await _db.BotConfigs.FirstOrDefaultAsync(b => b.Id == req.BotConfigId && (isSuperAdmin || b.TenantId == tenantId), ct);
        if (bot == null)
            return NotFound(new { message = "Bot not found." });

        var accountId = req.ExternalAccountId.Trim();
        var duplicateOwner = await _db.ChannelConnections
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Channel == channel && c.ExternalAccountId == accountId && c.BotConfigId != bot.Id, ct);
        if (duplicateOwner != null)
            return Conflict(new { message = $"This {channel} account ID is already connected to another bot." });

        var existing = await _db.ChannelConnections
            .FirstOrDefaultAsync(c => c.BotConfigId == bot.Id && c.Channel == channel, ct);

        if (existing == null)
        {
            if (string.IsNullOrWhiteSpace(req.AccessToken))
                return BadRequest(new { message = "Meta Graph Access Token is required when connecting a new channel." });

            existing = new ChannelConnection
            {
                TenantId = bot.TenantId,
                BotConfigId = bot.Id,
                Channel = channel,
                ExternalAccountId = accountId,
                DisplayHandle = string.IsNullOrWhiteSpace(req.DisplayHandle) ? null : req.DisplayHandle.Trim(),
                AccessToken = req.AccessToken.Trim(),
                AppSecret = string.IsNullOrWhiteSpace(req.AppSecret) ? null : req.AppSecret.Trim(),
                VerifyToken = string.IsNullOrWhiteSpace(req.VerifyToken)
                    ? $"verify_{Guid.NewGuid():N}"[..24]
                    : req.VerifyToken.Trim(),
                IsActive = req.IsActive
            };
            _db.ChannelConnections.Add(existing);
        }
        else
        {
            existing.ExternalAccountId = accountId;
            existing.DisplayHandle = string.IsNullOrWhiteSpace(req.DisplayHandle) ? null : req.DisplayHandle.Trim();
            if (!string.IsNullOrWhiteSpace(req.AccessToken))
                existing.AccessToken = req.AccessToken.Trim();
            if (!string.IsNullOrWhiteSpace(req.AppSecret))
                existing.AppSecret = req.AppSecret.Trim();
            if (!string.IsNullOrWhiteSpace(req.VerifyToken))
                existing.VerifyToken = req.VerifyToken.Trim();
            existing.IsActive = req.IsActive;
            existing.LastError = null;
            existing.UpdatedAtUtc = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return Ok(ToDto(existing));
    }

    [HttpPost("{id:guid}/test")]
    public async Task<ActionResult<ChannelTestResultDto>> TestConnection(Guid id, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var conn = await _db.ChannelConnections
            .FirstOrDefaultAsync(c => c.Id == id && (isSuperAdmin || c.TenantId == tenantId), ct);

        if (conn == null)
            return NotFound();

        var result = await _sender.VerifyConnectionAsync(conn, ct);
        conn.LastError = result.Success ? null : result.Message;
        conn.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(result);
    }

    [HttpPost("{id:guid}/rotate-verify-token")]
    public async Task<ActionResult<ChannelConnectionDto>> RotateVerifyToken(Guid id, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var conn = await _db.ChannelConnections
            .FirstOrDefaultAsync(c => c.Id == id && (isSuperAdmin || c.TenantId == tenantId), ct);

        if (conn == null)
            return NotFound();

        conn.VerifyToken = $"verify_{Guid.NewGuid():N}"[..24];
        conn.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return Ok(ToDto(conn));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var conn = await _db.ChannelConnections
            .FirstOrDefaultAsync(c => c.Id == id && (isSuperAdmin || c.TenantId == tenantId), ct);

        if (conn == null)
            return NotFound();

        _db.ChannelConnections.Remove(conn);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static ChannelConnectionDto ToDto(ChannelConnection c)
        => new(
            c.Id,
            c.BotConfigId,
            c.Channel.ToString(),
            c.ExternalAccountId,
            c.DisplayHandle,
            !string.IsNullOrWhiteSpace(c.AccessToken),
            !string.IsNullOrWhiteSpace(c.AppSecret),
            c.VerifyToken,
            c.IsActive,
            c.LastInboundAtUtc,
            c.LastError,
            c.UpdatedAtUtc);
}
