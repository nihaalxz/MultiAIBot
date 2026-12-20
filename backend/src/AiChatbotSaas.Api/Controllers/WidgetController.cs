using System.Text.Json;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Application.Services;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Domain.Services;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace AiChatbotSaas.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("WidgetRateLimit")]
public sealed class WidgetController : ControllerBase
{
    private readonly AiChatbotDbContext _db;
    private readonly IWidgetChatService _chatService;

    public WidgetController(AiChatbotDbContext db, IWidgetChatService chatService)
    {
        _db = db;
        _chatService = chatService;
    }

    private async Task<(BotConfig? Bot, ActionResult? ErrorResult)> ResolveAndAuthorizeBotAsync(string publicKey, CancellationToken ct)
    {
        var bot = await _db.BotConfigs
            .Include(b => b.Tenant)
            .FirstOrDefaultAsync(b => b.PublicWidgetKey == publicKey, ct);

        if (bot == null || !bot.IsActive || !bot.Tenant.IsActive)
            return (null, NotFound(new { message = "Chatbot is unavailable." }));

        var origin = Request.Headers.Origin.FirstOrDefault() ?? Request.Headers.Referer.FirstOrDefault();
        if (!OriginAllowlistMatcher.IsOriginAllowed(bot.AllowedOrigins, origin))
            return (null, StatusCode(403, new { message = "This domain is not authorized for this widget key." }));

        return (bot, null);
    }

    [HttpGet("{publicKey}/config")]
    public async Task<ActionResult<PublicWidgetConfigDto>> GetConfig(string publicKey, CancellationToken ct)
    {
        var (bot, err) = await ResolveAndAuthorizeBotAsync(publicKey, ct);
        if (err != null || bot == null) return err!;

        List<string> starters;
        try { starters = JsonSerializer.Deserialize<List<string>>(bot.StarterQuestionsJson) ?? new List<string>(); }
        catch { starters = new List<string>(); }

        return Ok(new PublicWidgetConfigDto(
            bot.PublicWidgetKey,
            bot.Name,
            bot.CompanyName,
            bot.WelcomeMessage,
            bot.PrimaryColor,
            bot.WidgetPosition,
            bot.SupportRtlAuto,
            bot.LogoUrl,
            bot.WhatsAppNumber,
            bot.EnableLeadCapture,
            starters,
            WidgetDesignSerializer.Parse(bot.WidgetThemeJson)));
    }

    [HttpGet("{publicKey}/history/{visitorSessionId}")]
    public async Task<ActionResult<List<ChatMessageDto>>> GetHistory(string publicKey, string visitorSessionId, CancellationToken ct)
    {
        var (bot, err) = await ResolveAndAuthorizeBotAsync(publicKey, ct);
        if (err != null || bot == null) return err!;

        var conv = await _db.Conversations
            .AsNoTracking()
            .Include(c => c.Messages)
            .FirstOrDefaultAsync(c => c.BotConfigId == bot.Id && c.VisitorSessionId == visitorSessionId, ct);

        if (conv == null) return Ok(new List<ChatMessageDto>());

        var msgs = conv.Messages
            .OrderBy(m => m.CreatedAtUtc)
            .Select(m =>
            {
                List<CitationDto> citations;
                try { citations = JsonSerializer.Deserialize<List<CitationDto>>(m.CitationsJson) ?? new List<CitationDto>(); }
                catch { citations = new List<CitationDto>(); }

                return new ChatMessageDto(
                    m.Id, m.Role.ToString(), m.Content, citations, m.TopMatchScore,
                    m.UsedCache, m.TriggeredFallback, m.LatencyMs, m.Feedback.ToString(), m.CreatedAtUtc);
            })
            .ToList();

        return Ok(msgs);
    }

    [HttpPost("{publicKey}/chat")]
    public async Task ChatStream(string publicKey, [FromBody] WidgetChatRequest req, CancellationToken ct)
    {
        var (bot, err) = await ResolveAndAuthorizeBotAsync(publicKey, ct);
        if (err != null || bot == null)
        {
            Response.StatusCode = err is ObjectResult obj && obj.StatusCode.HasValue ? obj.StatusCode.Value : 404;
            return;
        }

        Response.Headers.ContentType = "text/event-stream";
        Response.Headers.CacheControl = "no-cache";
        Response.Headers.Connection = "keep-alive";

        await foreach (var evt in _chatService.HandleMessageStreamAsync(bot, req, ct))
        {
            var json = JsonSerializer.Serialize(evt, new JsonSerializerOptions(JsonSerializerDefaults.Web));
            await Response.WriteAsync($"data: {json}\n\n", ct);
            await Response.Body.FlushAsync(ct);
        }
    }

    [HttpPost("{publicKey}/lead")]
    public async Task<IActionResult> SubmitLead(string publicKey, [FromBody] WidgetLeadRequest req, CancellationToken ct)
    {
        var (bot, err) = await ResolveAndAuthorizeBotAsync(publicKey, ct);
        if (err != null || bot == null) return err!;

        if (string.IsNullOrWhiteSpace(req.Name) || (string.IsNullOrWhiteSpace(req.Email) && string.IsNullOrWhiteSpace(req.Phone)))
            return BadRequest(new { message = "Name and either phone/WhatsApp or email are required." });

        Conversation? conv = null;
        if (req.ConversationId.HasValue)
        {
            conv = await _db.Conversations.FirstOrDefaultAsync(c => c.Id == req.ConversationId.Value && c.BotConfigId == bot.Id, ct);
        }
        else if (!string.IsNullOrWhiteSpace(req.VisitorSessionId))
        {
            conv = await _db.Conversations.FirstOrDefaultAsync(c => c.BotConfigId == bot.Id && c.VisitorSessionId == req.VisitorSessionId, ct);
        }

        if (conv != null)
        {
            conv.VisitorName = req.Name.Trim();
            conv.VisitorEmail = req.Email?.Trim();
            conv.VisitorPhone = req.Phone?.Trim();
            conv.NeedsAttention = true;
        }

        var lead = new Lead
        {
            TenantId = bot.TenantId,
            BotConfigId = bot.Id,
            ConversationId = conv?.Id,
            Name = req.Name.Trim(),
            Email = req.Email?.Trim(),
            Phone = req.Phone?.Trim(),
            Requirement = req.Requirement?.Trim(),
            SourcePageUrl = req.SourcePageUrl?.Trim()
        };

        _db.Leads.Add(lead);
        await _db.SaveChangesAsync(ct);

        return Ok(new { lead.Id, message = "Thank you! Our team will reach out shortly." });
    }

    [HttpPost("{publicKey}/feedback")]
    public async Task<IActionResult> SubmitFeedback(string publicKey, [FromBody] WidgetFeedbackRequest req, CancellationToken ct)
    {
        var (bot, err) = await ResolveAndAuthorizeBotAsync(publicKey, ct);
        if (err != null || bot == null) return err!;

        var msg = await _db.ChatMessages
            .Include(m => m.Conversation)
            .FirstOrDefaultAsync(m => m.Id == req.MessageId && m.Conversation.BotConfigId == bot.Id, ct);

        if (msg == null) return NotFound();

        msg.Feedback = req.IsHelpful ? MessageFeedback.ThumbsUp : MessageFeedback.ThumbsDown;
        if (!req.IsHelpful)
        {
            msg.Conversation.NeedsAttention = true;
            var badCached = await _db.CachedResponses
                .Where(c => c.BotConfigId == bot.Id && c.Answer == msg.Content)
                .ToListAsync(ct);
            if (badCached.Count > 0)
                _db.CachedResponses.RemoveRange(badCached);
        }

        await _db.SaveChangesAsync(ct);
        return Ok(new { msg.Id, Feedback = msg.Feedback.ToString() });
    }
}
