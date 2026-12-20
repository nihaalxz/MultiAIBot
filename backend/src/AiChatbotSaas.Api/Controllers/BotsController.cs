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

namespace AiChatbotSaas.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public sealed class BotsController : ControllerBase
{
    private readonly AiChatbotDbContext _db;
    private readonly IWidgetChatService _chatService;
    private readonly IChatProviderRouter _router;
    private readonly IIngestionQueue _ingestionQueue;

    public BotsController(
        AiChatbotDbContext db,
        IWidgetChatService chatService,
        IChatProviderRouter router,
        IIngestionQueue ingestionQueue)
    {
        _db = db;
        _chatService = chatService;
        _router = router;
        _ingestionQueue = ingestionQueue;
    }

    [HttpGet]
    public async Task<ActionResult<List<BotConfigDto>>> List([FromQuery] Guid? tenantId, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var targetTenantId = isSuperAdmin && tenantId.HasValue ? tenantId.Value : User.GetTenantId();
        var bots = await _db.BotConfigs
            .AsNoTracking()
            .Where(b => b.TenantId == targetTenantId)
            .OrderByDescending(b => b.CreatedAtUtc)
            .ToListAsync(ct);

        return Ok(bots.Select(b => MapToDto(b, isSuperAdmin)).ToList());
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<BotConfigDto>> Get(Guid id, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var bot = await _db.BotConfigs.AsNoTracking().FirstOrDefaultAsync(b => b.Id == id && (isSuperAdmin || b.TenantId == tenantId), ct);
        return bot == null ? NotFound() : Ok(MapToDto(bot, isSuperAdmin));
    }

    [HttpPost]
    public async Task<ActionResult<BotConfigDto>> Create([FromBody] CreateBotRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Name) || string.IsNullOrWhiteSpace(req.CompanyName))
            return BadRequest(new { message = "Bot name and company name are required." });

        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = isSuperAdmin && req.TenantId.HasValue ? req.TenantId.Value : User.GetTenantId();
        var tenant = await _db.Tenants.AsNoTracking().FirstOrDefaultAsync(t => t.Id == tenantId, ct);
        if (tenant == null)
            return NotFound(new { message = "Workspace not found." });

        var currentBotCount = await _db.BotConfigs.CountAsync(b => b.TenantId == tenantId, ct);
        if (currentBotCount >= tenant.MaxBots)
            return BadRequest(new { message = $"Bot limit ({tenant.MaxBots}) reached for your current plan. Contact your administrator to increase it." });

        var bot = new BotConfig
        {
            TenantId = tenantId,
            Name = req.Name.Trim(),
            CompanyName = req.CompanyName.Trim(),
            PublicWidgetKey = $"pk_live_{Guid.NewGuid():N}"[..28]
        };

        if (!string.IsNullOrWhiteSpace(req.WebsiteUrl) && Uri.TryCreate(req.WebsiteUrl.Trim(), UriKind.Absolute, out var siteUri))
        {
            bot.AllowedOrigins = $"{siteUri.Host},localhost,127.0.0.1";
            var src = new KnowledgeSource
            {
                TenantId = tenantId,
                BotConfigId = bot.Id,
                SourceType = KnowledgeSourceType.Website,
                Name = $"{bot.CompanyName} Website",
                SourceUrl = siteUri.AbsoluteUri,
                MaxCrawlPages = 25
            };
            _db.KnowledgeSources.Add(src);
            _db.BotConfigs.Add(bot);
            await _db.SaveChangesAsync(ct);
            await _ingestionQueue.EnqueueAsync(src.Id, ct);
            return Ok(MapToDto(bot, User.IsSuperAdmin()));
        }

        _db.BotConfigs.Add(bot);
        await _db.SaveChangesAsync(ct);
        return Ok(MapToDto(bot, User.IsSuperAdmin()));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<BotConfigDto>> Update(Guid id, [FromBody] UpdateBotConfigRequest req, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var bot = await _db.BotConfigs.FirstOrDefaultAsync(b => b.Id == id && (isSuperAdmin || b.TenantId == tenantId), ct);
        if (bot == null)
            return NotFound();

        bot.Name = req.Name.Trim();
        bot.CompanyName = req.CompanyName.Trim();
        bot.WelcomeMessage = req.WelcomeMessage.Trim();
        bot.FallbackMessage = req.FallbackMessage.Trim();
        bot.SystemPersona = req.SystemPersona.Trim();
        bot.PrimaryColor = string.IsNullOrWhiteSpace(req.PrimaryColor) ? "#2563eb" : req.PrimaryColor.Trim();
        bot.WidgetPosition = req.WidgetPosition == "bottom-left" ? "bottom-left" : "bottom-right";
        var logoTrimmed = string.IsNullOrWhiteSpace(req.LogoUrl) ? null : req.LogoUrl.Trim();
        if (logoTrimmed != null && logoTrimmed.Length > 350_000)
            return BadRequest(new { message = "Custom mascot/logo image is too large (max ~250 KB)." });
        bot.LogoUrl = logoTrimmed;
        if (req.WidgetDesign != null)
            bot.WidgetThemeJson = SerializeWidgetDesign(req.WidgetDesign);
        bot.WhatsAppNumber = string.IsNullOrWhiteSpace(req.WhatsAppNumber) ? null : req.WhatsAppNumber.Trim();
        bot.SupportEmail = string.IsNullOrWhiteSpace(req.SupportEmail) ? null : req.SupportEmail.Trim();
        bot.AllowedOrigins = string.IsNullOrWhiteSpace(req.AllowedOrigins) ? "localhost" : req.AllowedOrigins.Trim();
        bot.StarterQuestionsJson = JsonSerializer.Serialize(req.StarterQuestions?.Where(s => !string.IsNullOrWhiteSpace(s)).Take(5).ToList() ?? new List<string>());

        if (isSuperAdmin)
        {
            bot.ChatProvider = Enum.TryParse<ChatModelProvider>(req.ChatProvider, true, out var parsedProv)
                ? parsedProv
                : ChatModelProvider.Ollama;
            bot.ChatModelName = string.IsNullOrWhiteSpace(req.ChatModelName) ? "gemma3:4b" : req.ChatModelName.Trim();
            bot.EmbeddingModelName = string.IsNullOrWhiteSpace(req.EmbeddingModelName) ? "nomic-embed-text" : req.EmbeddingModelName.Trim();
            bot.ProviderBaseUrl = string.IsNullOrWhiteSpace(req.ProviderBaseUrl) ? null : req.ProviderBaseUrl.Trim();
            if (!string.IsNullOrWhiteSpace(req.ProviderApiKey))
                bot.ProviderApiKey = req.ProviderApiKey.Trim();

            bot.ContextWindowTokens = Math.Clamp(req.ContextWindowTokens, 1024, 8192);
            bot.MaxRetrievedChunks = Math.Clamp(req.MaxRetrievedChunks, 1, 10);
            bot.Temperature = Math.Clamp(req.Temperature, 0.0, 1.0);
            bot.SupportRtlAuto = req.SupportRtlAuto;
            bot.EnableSemanticCache = req.EnableSemanticCache;
            bot.SemanticCacheThreshold = Math.Clamp(req.SemanticCacheThreshold, 0.75, 0.99);
            bot.EnableLeadCapture = req.EnableLeadCapture;
        }

        bot.IsActive = req.IsActive;
        bot.UpdatedAtUtc = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(MapToDto(bot, isSuperAdmin));
    }

    [HttpGet("ai-health")]
    public async Task<IActionResult> AiHealth(CancellationToken ct)
    {
        var ollama = _router.Resolve(ChatModelProvider.Ollama);
        var ollamaHealthy = await ollama.IsHealthyAsync(null, ct);
        var installedModels = ollamaHealthy ? await ollama.ListModelsAsync(null, ct) : Array.Empty<string>();
        return Ok(new { ollamaHealthy, installedModels });
    }

    [HttpPost("sandbox-chat")]
    public async Task SandboxChat([FromBody] SandboxChatRequest req, CancellationToken ct)
    {
        var isSuperAdmin = User.IsSuperAdmin();
        var tenantId = User.GetTenantId();
        var bot = await _db.BotConfigs
            .Include(b => b.Tenant)
            .FirstOrDefaultAsync(b => b.Id == req.BotConfigId && (isSuperAdmin || b.TenantId == tenantId), ct);

        if (bot == null)
        {
            Response.StatusCode = 404;
            return;
        }

        Response.Headers.ContentType = "text/event-stream";
        Response.Headers.CacheControl = "no-cache";
        Response.Headers.Connection = "keep-alive";

        var sessionId = string.IsNullOrWhiteSpace(req.VisitorSessionId)
            ? $"sandbox_{User.GetUserId():N}"
            : req.VisitorSessionId!;

        await foreach (var evt in _chatService.HandleMessageStreamAsync(
                           bot,
                           new WidgetChatRequest(sessionId, req.Message, "portal://sandbox"),
                           ct))
        {
            var json = JsonSerializer.Serialize(evt, new JsonSerializerOptions(JsonSerializerDefaults.Web));
            await Response.WriteAsync($"data: {json}\n\n", ct);
            await Response.Body.FlushAsync(ct);
        }
    }

    internal static BotConfigDto MapToDto(BotConfig b, bool includeProviderDetails = true)
    {
        List<string> starters;
        try
        {
            starters = JsonSerializer.Deserialize<List<string>>(b.StarterQuestionsJson) ?? new List<string>();
        }
        catch
        {
            starters = new List<string>();
        }

        return new BotConfigDto(
            b.Id, b.TenantId, b.Name, b.CompanyName, b.PublicWidgetKey,
            b.WelcomeMessage, b.FallbackMessage, b.SystemPersona,
            b.PrimaryColor, b.WidgetPosition, b.SupportRtlAuto,
            b.LogoUrl, b.WhatsAppNumber, b.SupportEmail, b.AllowedOrigins,
            starters, b.ChatProvider.ToString(), b.ChatModelName, b.EmbeddingModelName,
            includeProviderDetails ? b.ProviderBaseUrl : null,
            includeProviderDetails && !string.IsNullOrWhiteSpace(b.ProviderApiKey),
            b.ContextWindowTokens, b.MaxRetrievedChunks, b.Temperature,
            b.EnableSemanticCache, b.SemanticCacheThreshold, b.EnableLeadCapture,
            b.IsActive, b.UpdatedAtUtc, ParseWidgetDesign(b.WidgetThemeJson));
    }

    internal static BotWidgetDesignDto ParseWidgetDesign(string? json)
    {
        if (string.IsNullOrWhiteSpace(json) || json.Trim() == "{}")
            return new BotWidgetDesignDto();

        try
        {
            var parsed = JsonSerializer.Deserialize<BotWidgetDesignDto>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web));
            return parsed ?? new BotWidgetDesignDto();
        }
        catch
        {
            return new BotWidgetDesignDto();
        }
    }

    private static string SerializeWidgetDesign(BotWidgetDesignDto d)
    {
        var clean = new BotWidgetDesignDto(
            MascotType: d.MascotType is "icon" or "custom" or "robot" or "spark" or "owl" or "fox" ? d.MascotType : "icon",
            LauncherAnimation: d.LauncherAnimation is "none" or "float" or "pulse" or "wiggle" ? d.LauncherAnimation : "float",
            LauncherShape: d.LauncherShape is "circle" or "rounded" or "pill" ? d.LauncherShape : "circle",
            LauncherSize: d.LauncherSize is "sm" or "md" or "lg" ? d.LauncherSize : "md",
            LauncherText: string.IsNullOrWhiteSpace(d.LauncherText) ? null : d.LauncherText.Trim()[..Math.Min(28, d.LauncherText.Trim().Length)],
            GreetingBadge: string.IsNullOrWhiteSpace(d.GreetingBadge) ? null : d.GreetingBadge.Trim()[..Math.Min(80, d.GreetingBadge.Trim().Length)],
            PanelStyle: d.PanelStyle is "modern" or "dark" or "glass" ? d.PanelStyle : "modern",
            HeaderStyle: d.HeaderStyle is "solid" or "gradient" ? d.HeaderStyle : "gradient",
            AccentColor: string.IsNullOrWhiteSpace(d.AccentColor) ? "#0ea5e9" : d.AccentColor.Trim()[..Math.Min(24, d.AccentColor.Trim().Length)],
            BorderRadius: Math.Clamp(d.BorderRadius, 8, 28),
            ShowPoweredBy: d.ShowPoweredBy);
        return JsonSerializer.Serialize(clean, new JsonSerializerOptions(JsonSerializerDefaults.Web));
    }
}
