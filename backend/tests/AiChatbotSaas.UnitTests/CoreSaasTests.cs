using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Application.Services;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Domain.Services;
using AiChatbotSaas.Infrastructure.Data;
using AiChatbotSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Pgvector;
using Xunit;

namespace AiChatbotSaas.UnitTests;

public class CoreSaasTests
{
    private static AiChatbotDbContext CreateInMemoryDb()
    {
        var opts = new DbContextOptionsBuilder<AiChatbotDbContext>()
            .UseInMemoryDatabase($"SaasTest_{Guid.NewGuid():N}")
            .Options;
        return new AiChatbotDbContext(opts);
    }

    [Fact]
    public void TextChunker_SplitsLongDocumentIntoOverlappingCleanChunks()
    {
        var para1 = string.Join(" ", Enumerable.Repeat("Bahrain tourist visa requires passport copy.", 25));
        var para2 = string.Join(" ", Enumerable.Repeat("Saudi Arabia multi-entry business visa processing takes 4 days.", 25));
        var doc = $"{para1}\n\n{para2}";

        var chunks = TextChunker.SplitIntoChunks(doc, maxChunkChars: 700, overlapChars: 120);

        Assert.True(chunks.Count >= 3);
        Assert.All(chunks, c => Assert.True(c.Length <= 750));
        Assert.True(TextChunker.EstimateTokens(chunks[0]) > 20);
    }

    [Fact]
    public void OriginAllowlistMatcher_EnforcesExactWildcardAndRejectsUnknownDomains()
    {
        const string allowlist = "texastravelsbh.com, *.texastravels.cloud, localhost";

        Assert.True(OriginAllowlistMatcher.IsOriginAllowed(allowlist, "https://texastravelsbh.com/visas"));
        Assert.True(OriginAllowlistMatcher.IsOriginAllowed(allowlist, "https://accounts.texastravels.cloud"));
        Assert.True(OriginAllowlistMatcher.IsOriginAllowed(allowlist, "http://localhost:5173"));
        Assert.False(OriginAllowlistMatcher.IsOriginAllowed(allowlist, "https://competitor-steal.com"));
        Assert.False(OriginAllowlistMatcher.IsOriginAllowed(allowlist, null));
        Assert.True(OriginAllowlistMatcher.IsOriginAllowed("*", "https://any-domain.com"));
    }

    [Fact]
    public void RagRetriever_RrfFusionBoostsChunksPresentInBothVectorAndLexicalResults()
    {
        var bothId = Guid.NewGuid();
        var vecOnlyId = Guid.NewGuid();
        var kwOnlyId = Guid.NewGuid();

        var bothChunk = new KnowledgeChunk { Id = bothId, Title = "Bahrain Visa", Content = "Fee is 15 BHD" };
        var vecChunk = new KnowledgeChunk { Id = vecOnlyId, Title = "General Travel", Content = "Airport transfer" };
        var kwChunk = new KnowledgeChunk { Id = kwOnlyId, Title = "Visa Fee FAQ", Content = "Bahrain fee" };

        var fused = RagRetriever.FuseRankings(
            vectorHits: new[] { (vecChunk, 0.85), (bothChunk, 0.82) },
            lexicalHits: new[] { (bothChunk, 3), (kwChunk, 1) },
            topK: 3);

        Assert.Equal(3, fused.Count);
        Assert.Equal(bothId, fused[0].ChunkId); // Ranked #1 by RRF because it appeared in both
    }

    [Fact]
    public void RagPromptBuilder_BuildsGroundedPromptAndComputesCosineCorrectly()
    {
        var bot = new BotConfig { Name = "Texas Pro", CompanyName = "Texas Travel", WhatsAppNumber = "+97312345678" };
        var chunks = new[]
        {
            new RetrievedChunk(Guid.NewGuid(), "Dubai Visa Pricing", "https://texastravelsbh.com/dubai", "30 Days Dubai Tourist Visa costs 38 BHD.", 0.03, 0.88)
        };

        var prompt = RagPromptBuilder.BuildGroundedSystemPrompt(bot, chunks);

        Assert.Contains("STRICT GROUNDING & SUPPORT RULES", prompt);
        Assert.Contains("30 Days Dubai Tourist Visa costs 38 BHD", prompt);
        Assert.Contains("+97312345678", prompt);

        var cosSame = RagPromptBuilder.CosineSimilarity(new[] { 1f, 2f, 3f }, new[] { 1f, 2f, 3f });
        var cosOrtho = RagPromptBuilder.CosineSimilarity(new[] { 1f, 0f }, new[] { 0f, 1f });
        Assert.Equal(1.0, cosSame, 4);
        Assert.Equal(0.0, cosOrtho, 4);
    }

    [Fact]
    public async Task WidgetChatService_ReturnsFaqInstantly_AndFallsBackSafelyWhenNoKnowledgeMatches()
    {
        await using var db = CreateInMemoryDb();
        var tenant = new Tenant { Name = "Texas", Slug = "texas", MonthlyMessageQuota = 1000 };
        var bot = new BotConfig
        {
            TenantId = tenant.Id,
            Name = "Texas AI",
            CompanyName = "Texas Travel",
            FallbackMessage = "Contact our desk.",
            EnableLeadCapture = true
        };
        var faq = new FaqEntry
        {
            TenantId = tenant.Id,
            BotConfigId = bot.Id,
            Question = "What are your working hours?",
            Answer = "Saturday to Thursday, 9:00 AM to 6:00 PM."
        };
        db.Tenants.Add(tenant);
        db.BotConfigs.Add(bot);
        db.FaqEntries.Add(faq);
        await db.SaveChangesAsync();

        var service = new WidgetChatService(
            db,
            new StubEmbeddingProvider(),
            new RagRetriever(db),
            new StubRouter());

        // 1. FAQ hit returns immediately without calling LLM
        var faqEvents = new List<SseChatChunk>();
        await foreach (var evt in service.HandleMessageStreamAsync(bot, new WidgetChatRequest("vis-1", "What are your working hours")))
            faqEvents.Add(evt);

        Assert.Contains(faqEvents, e => e.EventType == "token" && e.Token!.Contains("9:00 AM to 6:00 PM"));
        Assert.Contains(faqEvents, e => e.EventType == "done" && e.UsedCache);
        Assert.Equal(1, (await db.FaqEntries.FindAsync(faq.Id))!.HitCount);

        // 2. Unmatched question with zero chunks triggers safe fallback + suggests lead capture
        var fallbackEvents = new List<SseChatChunk>();
        await foreach (var evt in service.HandleMessageStreamAsync(bot, new WidgetChatRequest("vis-1", "Do you sell submarines?")))
            fallbackEvents.Add(evt);

        Assert.Contains(fallbackEvents, e => e.EventType == "token" && e.Token == "Contact our desk.");
        Assert.Contains(fallbackEvents, e => e.EventType == "done" && e.SuggestLeadCapture);

        // 3. Human takeover pauses AI replies
        var conv = await db.Conversations.FirstAsync(c => c.VisitorSessionId == "vis-1");
        conv.IsHumanTakeover = true;
        await db.SaveChangesAsync();

        var takeoverEvents = new List<SseChatChunk>();
        await foreach (var evt in service.HandleMessageStreamAsync(bot, new WidgetChatRequest("vis-1", "Anyone there?")))
            takeoverEvents.Add(evt);

        Assert.Contains(takeoverEvents, e => e.EventType == "done" && e.HumanTakeoverActive);

        // 4. Greetings return welcome message cleanly without triggering fallback
        conv.IsHumanTakeover = false;
        await db.SaveChangesAsync();

        var greetEvents = new List<SseChatChunk>();
        await foreach (var evt in service.HandleMessageStreamAsync(bot, new WidgetChatRequest("vis-2", "Hello!")))
            greetEvents.Add(evt);

        Assert.Contains(greetEvents, e => e.EventType == "done" && e.UsedCache);
        var greetMsg = await db.ChatMessages.OrderByDescending(m => m.CreatedAtUtc).FirstAsync();
        Assert.False(greetMsg.TriggeredFallback);
    }

    [Fact]
    public void ParseWidgetDesign_HandlesPartialLegacyJson_WithCleanDefaults()
    {
        var parsed = WidgetDesignSerializer.Parse("""{"mascotType":"custom","accentColor":"#000000"}""");
        Assert.Equal("custom", parsed.MascotType);
        Assert.Equal("#000000", parsed.AccentColor);
        Assert.Equal("system", parsed.FontFamily);
        Assert.Equal("md", parsed.FontSize);
        Assert.Equal(135, parsed.GradientAngle);
        Assert.Equal("rounded", parsed.BubbleStyle);
        Assert.Equal("clean", parsed.ChatWallpaper);
        Assert.Equal("standard", parsed.PanelWidth);
        Assert.Equal(18, parsed.BorderRadius);
        Assert.True(parsed.ShowCitations);
        Assert.True(parsed.ShowFeedback);

        var wa = WidgetDesignSerializer.Parse("""{"panelStyle":"whatsapp"}""");
        var ig = WidgetDesignSerializer.Parse("""{"panelStyle":"instagram"}""");
        var im = WidgetDesignSerializer.Parse("""{"panelStyle":"imessage"}""");
        Assert.Equal("whatsapp", wa.PanelStyle);
        Assert.Equal("instagram", ig.PanelStyle);
        Assert.Equal("imessage", im.PanelStyle);
        Assert.Equal(20, parsed.OffsetX);
        Assert.Equal(20, parsed.OffsetY);

        var offset = WidgetDesignSerializer.Parse("""{"offsetX":0,"offsetY":92,"customX":0,"customY":45.5}""");
        Assert.Equal(0, offset.OffsetX);
        Assert.Equal(92, offset.OffsetY);
        Assert.Equal(0, offset.CustomX);
        Assert.Equal(45.5, offset.CustomY);
        Assert.Equal(92, parsed.CustomX);
        Assert.Equal(88, parsed.CustomY);
    }

    private sealed class StubEmbeddingProvider : IEmbeddingProvider
    {
        public Task<float[]?> EmbedAsync(string text, string? modelOverride = null, string? baseUrlOverride = null, CancellationToken ct = default)
            => Task.FromResult<float[]?>(null);
    }

    private sealed class StubRouter : IChatProviderRouter
    {
        public IChatCompletionProvider Resolve(ChatModelProvider provider) => new StubChatProvider();
    }

    private sealed class StubChatProvider : IChatCompletionProvider
    {
        public async IAsyncEnumerable<string> StreamChatAsync(ChatCompletionRequest request, CancellationToken ct = default)
        {
            await Task.CompletedTask;
            yield return "Stub response";
        }

        public Task<bool> IsHealthyAsync(string? baseUrlOverride = null, CancellationToken ct = default)
            => Task.FromResult(true);
    }
}
