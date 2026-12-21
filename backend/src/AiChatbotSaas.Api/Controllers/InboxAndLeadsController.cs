using System.Text.Json;
using AiChatbotSaas.Api.Helpers;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Pgvector;

namespace AiChatbotSaas.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public sealed class InboxController : ControllerBase
{
    private readonly AiChatbotDbContext _db;
    private readonly IEmbeddingProvider _embeddings;
    private readonly IMetaChannelSender _metaSender;

    public InboxController(AiChatbotDbContext db, IEmbeddingProvider embeddings, IMetaChannelSender metaSender)
    {
        _db = db;
        _embeddings = embeddings;
        _metaSender = metaSender;
    }

    [HttpGet("conversations")]
    public async Task<ActionResult<List<ConversationSummaryDto>>> ListConversations(
        [FromQuery] Guid? botId,
        [FromQuery] string? channel,
        CancellationToken ct)
    {
        var tenantId = User.GetTenantId();
        var query = _db.Conversations
            .AsNoTracking()
            .Include(c => c.BotConfig)
            .Include(c => c.Messages)
            .Where(c => c.TenantId == tenantId);

        if (botId.HasValue)
            query = query.Where(c => c.BotConfigId == botId.Value);

        if (!string.IsNullOrWhiteSpace(channel) && Enum.TryParse<ConversationChannel>(channel, true, out var parsedChannel))
            query = query.Where(c => c.Channel == parsedChannel);

        var items = await query
            .OrderByDescending(c => c.NeedsAttention)
            .ThenByDescending(c => c.LastMessageAtUtc)
            .Take(100)
            .ToListAsync(ct);

        return Ok(items.Select(c =>
        {
            var last = c.Messages.OrderByDescending(m => m.CreatedAtUtc).FirstOrDefault();
            var preview = last?.Content;
            if (!string.IsNullOrEmpty(preview) && preview.Length > 100) preview = preview[..100] + "...";
            return new ConversationSummaryDto(
                c.Id, c.BotConfigId, c.BotConfig.Name, c.VisitorSessionId,
                c.VisitorName, c.VisitorEmail, c.VisitorPhone, c.SourcePageUrl,
                c.IsHumanTakeover, c.IsResolved, c.NeedsAttention,
                c.Messages.Count, preview, c.LastMessageAtUtc,
                c.Channel.ToString(), c.ExternalUserId);
        }).ToList());
    }

    [HttpGet("conversations/{id:guid}")]
    public async Task<ActionResult<ConversationDetailDto>> GetConversation(Guid id, CancellationToken ct)
    {
        var tenantId = User.GetTenantId();
        var c = await _db.Conversations
            .AsNoTracking()
            .Include(x => x.BotConfig)
            .Include(x => x.Messages)
            .FirstOrDefaultAsync(x => x.Id == id && x.TenantId == tenantId, ct);

        if (c == null) return NotFound();

        var summary = new ConversationSummaryDto(
            c.Id, c.BotConfigId, c.BotConfig.Name, c.VisitorSessionId,
            c.VisitorName, c.VisitorEmail, c.VisitorPhone, c.SourcePageUrl,
            c.IsHumanTakeover, c.IsResolved, c.NeedsAttention,
            c.Messages.Count, null, c.LastMessageAtUtc,
            c.Channel.ToString(), c.ExternalUserId);

        var msgs = c.Messages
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

        return Ok(new ConversationDetailDto(summary, msgs));
    }

    [HttpPost("conversations/{id:guid}/toggle-takeover")]
    public async Task<IActionResult> ToggleTakeover(Guid id, [FromQuery] bool enable = true, CancellationToken ct = default)
    {
        var tenantId = User.GetTenantId();
        var conv = await _db.Conversations.FirstOrDefaultAsync(c => c.Id == id && c.TenantId == tenantId, ct);
        if (conv == null) return NotFound();

        conv.IsHumanTakeover = enable;
        if (!enable) conv.NeedsAttention = false;
        await _db.SaveChangesAsync(ct);
        return Ok(new { conv.Id, conv.IsHumanTakeover });
    }

    [HttpPost("conversations/{id:guid}/reply")]
    public async Task<ActionResult<ChatMessageDto>> SendHumanReply(Guid id, [FromBody] HumanReplyRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Content))
            return BadRequest(new { message = "Reply content is required." });

        var tenantId = User.GetTenantId();
        var conv = await _db.Conversations.FirstOrDefaultAsync(c => c.Id == id && c.TenantId == tenantId, ct);
        if (conv == null) return NotFound();

        conv.IsHumanTakeover = true;
        conv.NeedsAttention = false;
        conv.LastMessageAtUtc = DateTime.UtcNow;

        var msg = new ChatMessage
        {
            TenantId = tenantId,
            ConversationId = conv.Id,
            Role = MessageRole.HumanAgent,
            Content = req.Content.Trim()
        };

        _db.ChatMessages.Add(msg);
        await _db.SaveChangesAsync(ct);

        bool? outboundDelivered = null;
        string? outboundError = null;

        if (conv.Channel != ConversationChannel.Web && !string.IsNullOrWhiteSpace(conv.ExternalUserId))
        {
            var conn = await _db.ChannelConnections
                .FirstOrDefaultAsync(c => c.BotConfigId == conv.BotConfigId && c.Channel == conv.Channel && c.IsActive, ct);

            if (conn == null)
            {
                outboundDelivered = false;
                outboundError = $"No active {conv.Channel} channel connection configured for this bot.";
            }
            else
            {
                var (ok, err) = await _metaSender.SendTextAsync(conn, conv.ExternalUserId, msg.Content, ct);
                outboundDelivered = ok;
                outboundError = err;
                conn.LastError = ok ? null : err;
                conn.UpdatedAtUtc = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
            }
        }

        return Ok(new ChatMessageDto(
            msg.Id, msg.Role.ToString(), msg.Content, new List<CitationDto>(), null,
            false, false, 0, msg.Feedback.ToString(), msg.CreatedAtUtc,
            outboundDelivered, outboundError));
    }

    [HttpGet("gaps")]
    public async Task<ActionResult<List<UnansweredGapDto>>> ListUnansweredGaps([FromQuery] Guid? botId, CancellationToken ct)
    {
        var tenantId = User.GetTenantId();
        var assistantGaps = await _db.ChatMessages
            .AsNoTracking()
            .Include(m => m.Conversation).ThenInclude(c => c.BotConfig)
            .Where(m => m.TenantId == tenantId &&
                        m.Role == MessageRole.Assistant &&
                        !m.ResolvedAsFaq &&
                        (m.TriggeredFallback || m.Feedback == MessageFeedback.ThumbsDown))
            .Where(m => !botId.HasValue || m.Conversation.BotConfigId == botId.Value)
            .OrderByDescending(m => m.CreatedAtUtc)
            .Take(50)
            .ToListAsync(ct);

        var result = new List<UnansweredGapDto>();
        foreach (var msg in assistantGaps)
        {
            var prevQuestion = await _db.ChatMessages
                .AsNoTracking()
                .Where(m => m.ConversationId == msg.ConversationId && m.Role == MessageRole.Visitor && m.CreatedAtUtc <= msg.CreatedAtUtc)
                .OrderByDescending(m => m.CreatedAtUtc)
                .Select(m => m.Content)
                .FirstOrDefaultAsync(ct) ?? "";

            result.Add(new UnansweredGapDto(
                msg.Id, msg.ConversationId, msg.Conversation.BotConfigId, msg.Conversation.BotConfig.Name,
                prevQuestion, msg.Content, msg.TopMatchScore, msg.Feedback.ToString(), msg.TriggeredFallback, msg.CreatedAtUtc));
        }

        return Ok(result);
    }

    [HttpPost("gaps/{messageId:guid}/resolve-faq")]
    public async Task<ActionResult<FaqEntryDto>> ResolveGapAsFaq(Guid messageId, [FromBody] ResolveGapAsFaqRequest req, CancellationToken ct)
    {
        var tenantId = User.GetTenantId();
        var msg = await _db.ChatMessages
            .Include(m => m.Conversation).ThenInclude(c => c.BotConfig)
            .FirstOrDefaultAsync(m => m.Id == messageId && m.TenantId == tenantId, ct);

        if (msg == null) return NotFound();

        var bot = msg.Conversation.BotConfig;
        var vec = await _embeddings.EmbedAsync(req.Question, bot.EmbeddingModelName, null, ct);

        var faq = new FaqEntry
        {
            TenantId = tenantId,
            BotConfigId = bot.Id,
            Question = req.Question.Trim(),
            Answer = req.Answer.Trim(),
            Category = string.IsNullOrWhiteSpace(req.Category) ? "Trained Gap" : req.Category.Trim(),
            QuestionEmbedding = vec is { Length: 768 } ? new Vector(vec) : null,
            IsActive = true
        };

        msg.ResolvedAsFaq = true;
        msg.Conversation.NeedsAttention = false;

        _db.FaqEntries.Add(faq);
        await _db.SaveChangesAsync(ct);

        return Ok(new FaqEntryDto(faq.Id, faq.BotConfigId, faq.Question, faq.Answer, faq.Category, faq.HitCount, faq.IsActive, faq.UpdatedAtUtc));
    }

    [HttpGet("leads")]
    public async Task<ActionResult<List<LeadDto>>> ListLeads([FromQuery] Guid? botId, CancellationToken ct)
    {
        var tenantId = User.GetTenantId();
        var leads = await _db.Leads
            .AsNoTracking()
            .Include(l => l.BotConfig)
            .Where(l => l.TenantId == tenantId && (!botId.HasValue || l.BotConfigId == botId.Value))
            .OrderByDescending(l => l.CreatedAtUtc)
            .Take(200)
            .Select(l => new LeadDto(
                l.Id, l.BotConfigId, l.BotConfig.Name, l.ConversationId, l.Name, l.Email,
                l.Phone, l.Requirement, l.SourcePageUrl, l.Status.ToString(), l.CreatedAtUtc))
            .ToListAsync(ct);

        return Ok(leads);
    }

    [HttpPut("leads/{id:guid}/status")]
    public async Task<IActionResult> UpdateLeadStatus(Guid id, [FromQuery] string status, CancellationToken ct)
    {
        var tenantId = User.GetTenantId();
        var lead = await _db.Leads.FirstOrDefaultAsync(l => l.Id == id && l.TenantId == tenantId, ct);
        if (lead == null) return NotFound();
        if (!Enum.TryParse<LeadStatus>(status, true, out var parsed))
            return BadRequest(new { message = "Invalid status." });

        lead.Status = parsed;
        await _db.SaveChangesAsync(ct);
        return Ok(new { lead.Id, Status = lead.Status.ToString() });
    }

    [HttpGet("analytics")]
    public async Task<ActionResult<AnalyticsOverviewDto>> Analytics(CancellationToken ct)
    {
        var tenantId = User.GetTenantId();
        var tenant = await _db.Tenants.AsNoTracking().FirstOrDefaultAsync(t => t.Id == tenantId, ct);
        if (tenant == null) return NotFound();

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        var totalBots = await _db.BotConfigs.CountAsync(b => b.TenantId == tenantId, ct);
        var totalSources = await _db.KnowledgeSources.CountAsync(s => s.TenantId == tenantId, ct);
        var totalChunks = await _db.KnowledgeChunks.CountAsync(c => c.TenantId == tenantId, ct);
        var totalFaqs = await _db.FaqEntries.CountAsync(f => f.TenantId == tenantId && f.IsActive, ct);
        var totalConvos = await _db.Conversations.CountAsync(c => c.TenantId == tenantId, ct);
        var msgsMonth = await _db.ChatMessages.CountAsync(m => m.TenantId == tenantId && m.Role == MessageRole.Visitor && m.CreatedAtUtc >= monthStart, ct);
        var cacheHits = await _db.ChatMessages.CountAsync(m => m.TenantId == tenantId && m.Role == MessageRole.Assistant && m.UsedCache && m.CreatedAtUtc >= monthStart, ct);
        var gaps = await _db.ChatMessages.CountAsync(m => m.TenantId == tenantId && m.Role == MessageRole.Assistant && !m.ResolvedAsFaq && (m.TriggeredFallback || m.Feedback == MessageFeedback.ThumbsDown), ct);
        var leads = await _db.Leads.CountAsync(l => l.TenantId == tenantId, ct);

        return Ok(new AnalyticsOverviewDto(
            totalBots, totalSources, totalChunks, totalFaqs, totalConvos,
            msgsMonth, tenant.MonthlyMessageQuota, cacheHits, gaps, leads));
    }
}
