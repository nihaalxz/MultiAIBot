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
public sealed class KnowledgeController : ControllerBase
{
    private readonly AiChatbotDbContext _db;
    private readonly IIngestionQueue _queue;
    private readonly IDocumentParser _parser;
    private readonly IEmbeddingProvider _embeddings;

    public KnowledgeController(
        AiChatbotDbContext db,
        IIngestionQueue queue,
        IDocumentParser parser,
        IEmbeddingProvider embeddings)
    {
        _db = db;
        _queue = queue;
        _parser = parser;
        _embeddings = embeddings;
    }

    [HttpGet("bot/{botId:guid}")]
    public async Task<ActionResult<List<KnowledgeSourceDto>>> ListSources(Guid botId, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var items = await _db.KnowledgeSources
            .AsNoTracking()
            .Where(s => s.BotConfigId == botId)
            .OrderByDescending(s => s.CreatedAtUtc)
            .Select(s => new KnowledgeSourceDto(
                s.Id, s.BotConfigId, s.SourceType.ToString(), s.Name, s.SourceUrl, s.FileName,
                s.MaxCrawlPages, s.Status.ToString(), s.PagesIndexed, s.ChunksCount, s.ErrorMessage,
                s.LastSyncedAtUtc, s.CreatedAtUtc))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpPost("website")]
    public async Task<ActionResult<KnowledgeSourceDto>> AddWebsite([FromBody] AddWebsiteSourceRequest req, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var bot = await _db.BotConfigs.Include(b => b.Tenant).FirstOrDefaultAsync(b => b.Id == req.BotConfigId, ct);
        if (bot == null) return NotFound(new { message = "Bot not found." });

        var currentCount = await _db.KnowledgeSources.CountAsync(s => s.TenantId == bot.TenantId, ct);
        if (currentCount >= bot.Tenant.MaxKnowledgeSources)
            return BadRequest(new { message = $"Knowledge source limit ({bot.Tenant.MaxKnowledgeSources}) reached for current plan." });

        if (!Uri.TryCreate(req.Url.Trim(), UriKind.Absolute, out var uri))
            return BadRequest(new { message = "Please enter a valid http/https website URL." });

        var src = new KnowledgeSource
        {
            TenantId = bot.TenantId,
            BotConfigId = bot.Id,
            SourceType = KnowledgeSourceType.Website,
            Name = string.IsNullOrWhiteSpace(req.Name) ? uri.Host : req.Name.Trim(),
            SourceUrl = uri.AbsoluteUri,
            MaxCrawlPages = Math.Clamp(req.MaxCrawlPages, 1, 100),
            Status = IngestionStatus.Pending
        };

        _db.KnowledgeSources.Add(src);
        await _db.SaveChangesAsync(ct);
        await _queue.EnqueueAsync(src.Id, ct);

        return Ok(ToDto(src));
    }

    [HttpPost("text")]
    public async Task<ActionResult<KnowledgeSourceDto>> AddManualText([FromBody] AddManualTextSourceRequest req, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var bot = await _db.BotConfigs.Include(b => b.Tenant).FirstOrDefaultAsync(b => b.Id == req.BotConfigId, ct);
        if (bot == null) return NotFound(new { message = "Bot not found." });

        if (string.IsNullOrWhiteSpace(req.Content) || req.Content.Trim().Length < 20)
            return BadRequest(new { message = "Please provide at least 20 characters of content." });

        var src = new KnowledgeSource
        {
            TenantId = bot.TenantId,
            BotConfigId = bot.Id,
            SourceType = KnowledgeSourceType.ManualText,
            Name = string.IsNullOrWhiteSpace(req.Name) ? "Company Notes" : req.Name.Trim(),
            SourceUrl = string.IsNullOrWhiteSpace(req.SourceUrl) ? null : req.SourceUrl.Trim(),
            RawContent = req.Content.Trim(),
            Status = IngestionStatus.Pending
        };

        _db.KnowledgeSources.Add(src);
        await _db.SaveChangesAsync(ct);
        await _queue.EnqueueAsync(src.Id, ct);

        return Ok(ToDto(src));
    }

    [HttpPost("upload")]
    [RequestSizeLimit(15_000_000)]
    public async Task<ActionResult<KnowledgeSourceDto>> UploadDocument([FromForm] Guid botConfigId, [FromForm] string? name, IFormFile file, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var bot = await _db.BotConfigs.Include(b => b.Tenant).FirstOrDefaultAsync(b => b.Id == botConfigId, ct);
        if (bot == null) return NotFound(new { message = "Bot not found." });

        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Please upload a non-empty PDF, TXT, MD, CSV, or JSON file." });

        string extractedText;
        await using (var stream = file.OpenReadStream())
        {
            extractedText = await _parser.ExtractTextAsync(stream, file.FileName, ct);
        }

        if (string.IsNullOrWhiteSpace(extractedText))
            return BadRequest(new { message = "Could not extract any readable text from this file." });

        var src = new KnowledgeSource
        {
            TenantId = bot.TenantId,
            BotConfigId = bot.Id,
            SourceType = KnowledgeSourceType.File,
            Name = string.IsNullOrWhiteSpace(name) ? Path.GetFileNameWithoutExtension(file.FileName) : name.Trim(),
            FileName = file.FileName,
            RawContent = extractedText,
            Status = IngestionStatus.Pending
        };

        _db.KnowledgeSources.Add(src);
        await _db.SaveChangesAsync(ct);
        await _queue.EnqueueAsync(src.Id, ct);

        return Ok(ToDto(src));
    }

    [HttpPost("{id:guid}/resync")]
    public async Task<IActionResult> Resync(Guid id, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var src = await _db.KnowledgeSources.FirstOrDefaultAsync(s => s.Id == id, ct);
        if (src == null) return NotFound();

        src.Status = IngestionStatus.Pending;
        src.ErrorMessage = null;
        await _db.SaveChangesAsync(ct);
        await _queue.EnqueueAsync(src.Id, ct);
        return Ok(ToDto(src));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteSource(Guid id, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var src = await _db.KnowledgeSources.FirstOrDefaultAsync(s => s.Id == id, ct);
        if (src == null) return NotFound();

        _db.KnowledgeSources.Remove(src);
        var stale = await _db.CachedResponses
            .Where(c => c.TenantId == src.TenantId && c.BotConfigId == src.BotConfigId)
            .ToListAsync(ct);
        if (stale.Count > 0)
            _db.CachedResponses.RemoveRange(stale);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost("bot/{botId:guid}/clear-cache")]
    public async Task<IActionResult> ClearBotCache(Guid botId, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var stale = await _db.CachedResponses
            .Where(c => c.BotConfigId == botId)
            .ToListAsync(ct);
        if (stale.Count > 0)
        {
            _db.CachedResponses.RemoveRange(stale);
            await _db.SaveChangesAsync(ct);
        }
        return Ok(new { cleared = stale.Count });
    }

    // ─── Curated FAQ Overrides ───────────────────────────────────────────────

    [HttpGet("faqs/{botId:guid}")]
    public async Task<ActionResult<List<FaqEntryDto>>> ListFaqs(Guid botId, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var faqs = await _db.FaqEntries
            .AsNoTracking()
            .Where(f => f.BotConfigId == botId)
            .OrderByDescending(f => f.HitCount)
            .ThenByDescending(f => f.UpdatedAtUtc)
            .Select(f => new FaqEntryDto(f.Id, f.BotConfigId, f.Question, f.Answer, f.Category, f.HitCount, f.IsActive, f.UpdatedAtUtc))
            .ToListAsync(ct);

        return Ok(faqs);
    }

    [HttpPost("faqs")]
    public async Task<ActionResult<FaqEntryDto>> CreateFaq([FromBody] UpsertFaqRequest req, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var bot = await _db.BotConfigs.FirstOrDefaultAsync(b => b.Id == req.BotConfigId, ct);
        if (bot == null) return NotFound();

        var vec = await _embeddings.EmbedAsync(req.Question, bot.EmbeddingModelName, null, ct);
        var faq = new FaqEntry
        {
            TenantId = bot.TenantId,
            BotConfigId = bot.Id,
            Question = req.Question.Trim(),
            Answer = req.Answer.Trim(),
            Category = string.IsNullOrWhiteSpace(req.Category) ? null : req.Category.Trim(),
            QuestionEmbedding = vec is { Length: 768 } ? new Vector(vec) : null,
            IsActive = req.IsActive
        };

        _db.FaqEntries.Add(faq);
        var stale = await _db.CachedResponses
            .Where(c => c.TenantId == bot.TenantId && c.BotConfigId == bot.Id)
            .ToListAsync(ct);
        if (stale.Count > 0)
            _db.CachedResponses.RemoveRange(stale);
        await _db.SaveChangesAsync(ct);

        return Ok(new FaqEntryDto(faq.Id, faq.BotConfigId, faq.Question, faq.Answer, faq.Category, faq.HitCount, faq.IsActive, faq.UpdatedAtUtc));
    }

    [HttpPut("faqs/{id:guid}")]
    public async Task<ActionResult<FaqEntryDto>> UpdateFaq(Guid id, [FromBody] UpsertFaqRequest req, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var faq = await _db.FaqEntries.Include(f => f.BotConfig).FirstOrDefaultAsync(f => f.Id == id, ct);
        if (faq == null) return NotFound();

        var vec = await _embeddings.EmbedAsync(req.Question, faq.BotConfig.EmbeddingModelName, null, ct);
        faq.Question = req.Question.Trim();
        faq.Answer = req.Answer.Trim();
        faq.Category = string.IsNullOrWhiteSpace(req.Category) ? null : req.Category.Trim();
        faq.QuestionEmbedding = vec is { Length: 768 } ? new Vector(vec) : null;
        faq.IsActive = req.IsActive;
        faq.UpdatedAtUtc = DateTime.UtcNow;

        var stale = await _db.CachedResponses
            .Where(c => c.TenantId == faq.TenantId && c.BotConfigId == faq.BotConfigId)
            .ToListAsync(ct);
        if (stale.Count > 0)
            _db.CachedResponses.RemoveRange(stale);

        await _db.SaveChangesAsync(ct);
        return Ok(new FaqEntryDto(faq.Id, faq.BotConfigId, faq.Question, faq.Answer, faq.Category, faq.HitCount, faq.IsActive, faq.UpdatedAtUtc));
    }

    [HttpDelete("faqs/{id:guid}")]
    public async Task<IActionResult> DeleteFaq(Guid id, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var faq = await _db.FaqEntries.FirstOrDefaultAsync(f => f.Id == id, ct);
        if (faq == null) return NotFound();

        _db.FaqEntries.Remove(faq);
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static KnowledgeSourceDto ToDto(KnowledgeSource s)
        => new(s.Id, s.BotConfigId, s.SourceType.ToString(), s.Name, s.SourceUrl, s.FileName,
            s.MaxCrawlPages, s.Status.ToString(), s.PagesIndexed, s.ChunksCount, s.ErrorMessage,
            s.LastSyncedAtUtc, s.CreatedAtUtc);
}
