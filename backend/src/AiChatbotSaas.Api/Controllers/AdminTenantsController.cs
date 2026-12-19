using AiChatbotSaas.Api.Helpers;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AiChatbotSaas.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/admin/tenants")]
public sealed class AdminTenantsController : ControllerBase
{
    private readonly AiChatbotDbContext _db;

    public AdminTenantsController(AiChatbotDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<List<TenantSummaryDto>>> List(CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var tenants = await _db.Tenants
            .AsNoTracking()
            .Include(t => t.Bots)
            .OrderByDescending(t => t.CreatedAtUtc)
            .ToListAsync(ct);

        var msgCounts = await _db.ChatMessages
            .AsNoTracking()
            .Where(m => m.Role == MessageRole.Visitor && m.CreatedAtUtc >= monthStart)
            .GroupBy(m => m.TenantId)
            .Select(g => new { TenantId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.TenantId, x => x.Count, ct);

        return Ok(tenants.Select(t => new TenantSummaryDto(
            t.Id, t.Name, t.Slug, t.PlanTier, t.MonthlyMessageQuota, t.MaxKnowledgeSources, t.MaxBots,
            t.IsActive, t.Bots.Count, msgCounts.GetValueOrDefault(t.Id, 0), t.CreatedAtUtc)).ToList());
    }

    [HttpPost]
    public async Task<ActionResult<TenantSummaryDto>> CreateTenant([FromBody] CreateTenantRequest req, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var email = req.AdminEmail.Trim().ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == email, ct))
            return Conflict(new { message = "Admin email already exists." });

        var slugBase = new string(req.Name.Trim().ToLowerInvariant().Where(c => char.IsLetterOrDigit(c) || c == '-').ToArray());
        if (string.IsNullOrWhiteSpace(slugBase)) slugBase = "client";

        var tenant = new Tenant
        {
            Name = req.Name.Trim(),
            Slug = $"{slugBase}-{Guid.NewGuid().ToString("N")[..6]}",
            PlanTier = string.IsNullOrWhiteSpace(req.PlanTier) ? "Starter" : req.PlanTier.Trim(),
            MonthlyMessageQuota = Math.Max(100, req.MonthlyMessageQuota),
            MaxKnowledgeSources = Math.Max(5, req.MaxKnowledgeSources),
            MaxBots = Math.Max(1, req.MaxBots)
        };

        var admin = new User
        {
            TenantId = tenant.Id,
            FullName = req.AdminName.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.AdminPassword),
            Role = UserRole.User
        };

        var bot = new BotConfig
        {
            TenantId = tenant.Id,
            Name = $"{tenant.Name} Support AI",
            CompanyName = tenant.Name,
            PublicWidgetKey = $"pk_live_{Guid.NewGuid():N}"[..28]
        };

        _db.Tenants.Add(tenant);
        _db.Users.Add(admin);
        _db.BotConfigs.Add(bot);
        await _db.SaveChangesAsync(ct);

        return Ok(new TenantSummaryDto(
            tenant.Id, tenant.Name, tenant.Slug, tenant.PlanTier, tenant.MonthlyMessageQuota,
            tenant.MaxKnowledgeSources, tenant.MaxBots, tenant.IsActive, 1, 0, tenant.CreatedAtUtc));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TenantDetailDto>> GetDetail(Guid id, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var tenant = await _db.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == id, ct);

        if (tenant == null) return NotFound();

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var messagesThisMonth = await _db.ChatMessages.CountAsync(m => m.TenantId == id && m.Role == MessageRole.Visitor && m.CreatedAtUtc >= monthStart, ct);
        var totalConversations = await _db.Conversations.CountAsync(c => c.TenantId == id, ct);
        var totalSources = await _db.KnowledgeSources.CountAsync(s => s.TenantId == id, ct);
        var totalChunks = await _db.KnowledgeChunks.CountAsync(c => c.TenantId == id, ct);
        var totalFaqs = await _db.FaqEntries.CountAsync(f => f.TenantId == id && f.IsActive, ct);
        var leadsCaptured = await _db.Leads.CountAsync(l => l.TenantId == id, ct);

        var users = await _db.Users
            .AsNoTracking()
            .Where(u => u.TenantId == id)
            .OrderBy(u => u.CreatedAtUtc)
            .Select(u => new TenantUserSummaryDto(u.Id, u.FullName, u.Email, u.Role.ToString(), u.IsActive, u.CreatedAtUtc))
            .ToListAsync(ct);

        var bots = await _db.BotConfigs
            .AsNoTracking()
            .Where(b => b.TenantId == id)
            .OrderByDescending(b => b.CreatedAtUtc)
            .ToListAsync(ct);

        return Ok(new TenantDetailDto(
            tenant.Id,
            tenant.Name,
            tenant.Slug,
            tenant.PlanTier,
            tenant.MonthlyMessageQuota,
            tenant.MaxKnowledgeSources,
            tenant.MaxBots,
            tenant.IsActive,
            tenant.CreatedAtUtc,
            messagesThisMonth,
            totalConversations,
            totalSources,
            totalChunks,
            totalFaqs,
            leadsCaptured,
            users,
            bots.Select(b => BotsController.MapToDto(b, includeProviderDetails: true)).ToList()));
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateSettings(Guid id, [FromBody] UpdateTenantSettingsRequest req, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();
        if (string.IsNullOrWhiteSpace(req.Name))
            return BadRequest(new { message = "Company name is required." });

        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.Id == id, ct);
        if (tenant == null) return NotFound();

        tenant.Name = req.Name.Trim();
        tenant.PlanTier = string.IsNullOrWhiteSpace(req.PlanTier) ? "Starter" : req.PlanTier.Trim();
        tenant.MonthlyMessageQuota = Math.Max(100, req.MonthlyMessageQuota);
        tenant.MaxKnowledgeSources = Math.Max(5, req.MaxKnowledgeSources);
        tenant.MaxBots = Math.Max(1, req.MaxBots);
        tenant.IsActive = req.IsActive;

        await _db.SaveChangesAsync(ct);
        return Ok(new { tenant.Id, tenant.Name, tenant.PlanTier, tenant.MonthlyMessageQuota, tenant.MaxKnowledgeSources, tenant.MaxBots, tenant.IsActive });
    }

    [HttpPut("{id:guid}/toggle-active")]
    public async Task<IActionResult> ToggleActive(Guid id, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.Id == id, ct);
        if (tenant == null) return NotFound();

        tenant.IsActive = !tenant.IsActive;
        await _db.SaveChangesAsync(ct);
        return Ok(new { tenant.Id, tenant.IsActive });
    }

    [HttpGet("{tenantId:guid}/bots")]
    public async Task<ActionResult<List<BotConfigDto>>> ListTenantBots(Guid tenantId, CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var bots = await _db.BotConfigs
            .AsNoTracking()
            .Where(b => b.TenantId == tenantId)
            .OrderByDescending(b => b.CreatedAtUtc)
            .ToListAsync(ct);

        return Ok(bots.Select(b => BotsController.MapToDto(b, includeProviderDetails: true)).ToList());
    }

    [HttpPut("{tenantId:guid}/bots/{botId:guid}/ai")]
    public async Task<ActionResult<BotConfigDto>> UpdateTenantBotAi(
        Guid tenantId,
        Guid botId,
        [FromBody] AdminUpdateBotAiRequest req,
        CancellationToken ct)
    {
        if (!User.IsSuperAdmin()) return Forbid();

        var bot = await _db.BotConfigs.FirstOrDefaultAsync(b => b.Id == botId && b.TenantId == tenantId, ct);
        if (bot == null) return NotFound();

        bot.ChatProvider = Enum.TryParse<ChatModelProvider>(req.ChatProvider, true, out var parsedProv)
            ? parsedProv
            : ChatModelProvider.Ollama;
        bot.ChatModelName = string.IsNullOrWhiteSpace(req.ChatModelName) ? "gemma3:4b" : req.ChatModelName.Trim();
        bot.EmbeddingModelName = string.IsNullOrWhiteSpace(req.EmbeddingModelName) ? "nomic-embed-text" : req.EmbeddingModelName.Trim();
        bot.ProviderBaseUrl = string.IsNullOrWhiteSpace(req.ProviderBaseUrl) ? null : req.ProviderBaseUrl.Trim();

        if (req.ClearProviderApiKey)
            bot.ProviderApiKey = null;
        else if (!string.IsNullOrWhiteSpace(req.ProviderApiKey))
            bot.ProviderApiKey = req.ProviderApiKey.Trim();

        bot.ContextWindowTokens = Math.Clamp(req.ContextWindowTokens, 1024, 8192);
        bot.MaxRetrievedChunks = Math.Clamp(req.MaxRetrievedChunks, 1, 10);
        bot.Temperature = Math.Clamp(req.Temperature, 0.0, 1.0);
        if (req.EnableSemanticCache.HasValue) bot.EnableSemanticCache = req.EnableSemanticCache.Value;
        if (req.EnableLeadCapture.HasValue) bot.EnableLeadCapture = req.EnableLeadCapture.Value;
        if (req.SupportRtlAuto.HasValue) bot.SupportRtlAuto = req.SupportRtlAuto.Value;
        bot.UpdatedAtUtc = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(BotsController.MapToDto(bot, includeProviderDetails: true));
    }
}
