using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Application.Services;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AiChatbotSaas.Api.Controllers;

[ApiController]
[Route("api/webhooks/meta")]
public sealed class MetaWebhookController : ControllerBase
{
    private readonly AiChatbotDbContext _db;
    private readonly IChannelInboundQueue _queue;
    private readonly IConfiguration _config;
    private readonly ILogger<MetaWebhookController> _logger;

    public MetaWebhookController(
        AiChatbotDbContext db,
        IChannelInboundQueue queue,
        IConfiguration config,
        ILogger<MetaWebhookController> logger)
    {
        _db = db;
        _queue = queue;
        _config = config;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> VerifyShared(
        [FromQuery(Name = "hub.mode")] string? mode,
        [FromQuery(Name = "hub.verify_token")] string? verifyToken,
        [FromQuery(Name = "hub.challenge")] string? challenge,
        CancellationToken ct)
    {
        if (!string.Equals(mode, "subscribe", StringComparison.OrdinalIgnoreCase) || string.IsNullOrWhiteSpace(verifyToken))
            return Forbid();

        var globalToken = _config["Meta:WebhookVerifyToken"];
        var matched = (!string.IsNullOrWhiteSpace(globalToken) && string.Equals(globalToken, verifyToken, StringComparison.Ordinal)) ||
                      await _db.ChannelConnections.AsNoTracking().AnyAsync(c => c.IsActive && c.VerifyToken == verifyToken, ct);

        if (!matched)
            return Forbid();

        return Content(challenge ?? string.Empty, "text/plain");
    }

    [HttpGet("{connectionId:guid}")]
    public async Task<IActionResult> VerifyConnection(
        Guid connectionId,
        [FromQuery(Name = "hub.mode")] string? mode,
        [FromQuery(Name = "hub.verify_token")] string? verifyToken,
        [FromQuery(Name = "hub.challenge")] string? challenge,
        CancellationToken ct)
    {
        if (!string.Equals(mode, "subscribe", StringComparison.OrdinalIgnoreCase) || string.IsNullOrWhiteSpace(verifyToken))
            return Forbid();

        var matched = await _db.ChannelConnections
            .AsNoTracking()
            .AnyAsync(c => c.Id == connectionId && c.VerifyToken == verifyToken, ct);

        if (!matched)
            return Forbid();

        return Content(challenge ?? string.Empty, "text/plain");
    }

    [HttpPost]
    public Task<IActionResult> ReceiveShared(CancellationToken ct)
        => HandleWebhookAsync(null, ct);

    [HttpPost("{connectionId:guid}")]
    public Task<IActionResult> ReceiveConnection(Guid connectionId, CancellationToken ct)
        => HandleWebhookAsync(connectionId, ct);

    private async Task<IActionResult> HandleWebhookAsync(Guid? connectionId, CancellationToken ct)
    {
        string rawBody;
        using (var reader = new StreamReader(Request.Body))
        {
            rawBody = await reader.ReadToEndAsync(ct);
        }

        if (string.IsNullOrWhiteSpace(rawBody))
            return Ok();

        IReadOnlyList<ParsedMetaInboundMessage> events;
        try
        {
            events = MetaWebhookParser.ParseInboundEvents(rawBody);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Malformed Meta webhook JSON payload");
            return BadRequest();
        }

        var sigHeader = Request.Headers["X-Hub-Signature-256"].FirstOrDefault();

        if (connectionId.HasValue)
        {
            var conn = await _db.ChannelConnections
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.Id == connectionId.Value, ct);
            if (conn == null)
                return NotFound();

            var secret = !string.IsNullOrWhiteSpace(conn.AppSecret) ? conn.AppSecret : _config["Meta:AppSecret"];
            if (!MetaWebhookParser.VerifySignature(rawBody, sigHeader, secret))
                return Unauthorized();
        }
        else if (events.Count > 0)
        {
            var first = events[0];
            var conn = await _db.ChannelConnections
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.Channel == first.Channel && c.ExternalAccountId == first.ExternalAccountId, ct);

            var secret = !string.IsNullOrWhiteSpace(conn?.AppSecret) ? conn!.AppSecret : _config["Meta:AppSecret"];
            if (!MetaWebhookParser.VerifySignature(rawBody, sigHeader, secret))
                return Unauthorized();
        }
        else
        {
            var globalSecret = _config["Meta:AppSecret"];
            if (!MetaWebhookParser.VerifySignature(rawBody, sigHeader, globalSecret))
                return Unauthorized();
        }

        foreach (var evt in events)
        {
            await _queue.EnqueueAsync(new InboundChannelJob(
                connectionId,
                evt.Channel,
                evt.ExternalAccountId,
                evt.SenderId,
                evt.SenderName,
                evt.MessageId,
                evt.Text), ct);
        }

        return Ok(new { accepted = events.Count });
    }
}
