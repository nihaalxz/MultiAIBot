using System.Diagnostics;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Application.Services;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Pgvector;

namespace AiChatbotSaas.Infrastructure.Services;

public sealed class WidgetChatService : IWidgetChatService
{
    private readonly AiChatbotDbContext _db;
    private readonly IEmbeddingProvider _embeddings;
    private readonly IRagRetriever _retriever;
    private readonly IChatProviderRouter _router;
    private readonly ILogger<WidgetChatService> _logger;

    public WidgetChatService(
        AiChatbotDbContext db,
        IEmbeddingProvider embeddings,
        IRagRetriever retriever,
        IChatProviderRouter router,
        ILogger<WidgetChatService>? logger = null)
    {
        _db = db;
        _embeddings = embeddings;
        _retriever = retriever;
        _router = router;
        _logger = logger ?? NullLogger<WidgetChatService>.Instance;
    }

    public async IAsyncEnumerable<SseChatChunk> HandleMessageStreamAsync(
        BotConfig bot,
        WidgetChatRequest request,
        [EnumeratorCancellation] CancellationToken ct = default)
    {
        var sw = Stopwatch.StartNew();
        var userText = request.Message.Trim();
        if (string.IsNullOrWhiteSpace(userText))
        {
            yield return new SseChatChunk("error", Error: "Message cannot be empty.");
            yield break;
        }

        // 1. Check tenant monthly message quota
        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var usedThisMonth = await _db.ChatMessages
            .CountAsync(m => m.TenantId == bot.TenantId && m.Role == MessageRole.Visitor && m.CreatedAtUtc >= monthStart, ct);

        if (bot.Tenant.MonthlyMessageQuota > 0 && usedThisMonth >= bot.Tenant.MonthlyMessageQuota)
        {
            yield return new SseChatChunk("token", Token: bot.FallbackMessage);
            yield return new SseChatChunk("done", SuggestLeadCapture: bot.EnableLeadCapture);
            yield break;
        }

        // 2. Load or create conversation
        var sessionId = string.IsNullOrWhiteSpace(request.VisitorSessionId)
            ? Guid.NewGuid().ToString("N")
            : request.VisitorSessionId.Trim();

        var conversation = await _db.Conversations
            .FirstOrDefaultAsync(c => c.TenantId == bot.TenantId && c.BotConfigId == bot.Id && c.VisitorSessionId == sessionId, ct);

        if (conversation == null)
        {
            conversation = new Conversation
            {
                TenantId = bot.TenantId,
                BotConfigId = bot.Id,
                VisitorSessionId = sessionId,
                SourcePageUrl = request.SourcePageUrl,
                Channel = request.Channel,
                ExternalUserId = string.IsNullOrWhiteSpace(request.ExternalUserId) ? null : request.ExternalUserId.Trim(),
                VisitorName = string.IsNullOrWhiteSpace(request.VisitorName) ? null : request.VisitorName.Trim(),
                VisitorPhone = request.Channel == ConversationChannel.WhatsApp && !string.IsNullOrWhiteSpace(request.ExternalUserId)
                    ? request.ExternalUserId.Trim()
                    : null
            };
            _db.Conversations.Add(conversation);
            await _db.SaveChangesAsync(ct);
        }
        else
        {
            if (conversation.Channel == ConversationChannel.Web && request.Channel != ConversationChannel.Web)
                conversation.Channel = request.Channel;
            if (string.IsNullOrWhiteSpace(conversation.ExternalUserId) && !string.IsNullOrWhiteSpace(request.ExternalUserId))
                conversation.ExternalUserId = request.ExternalUserId.Trim();
            if (string.IsNullOrWhiteSpace(conversation.VisitorName) && !string.IsNullOrWhiteSpace(request.VisitorName))
                conversation.VisitorName = request.VisitorName.Trim();
            if (request.Channel == ConversationChannel.WhatsApp && string.IsNullOrWhiteSpace(conversation.VisitorPhone) && !string.IsNullOrWhiteSpace(request.ExternalUserId))
                conversation.VisitorPhone = request.ExternalUserId.Trim();
        }

        var visitorMsg = new ChatMessage
        {
            TenantId = bot.TenantId,
            ConversationId = conversation.Id,
            Role = MessageRole.Visitor,
            Content = userText
        };
        _db.ChatMessages.Add(visitorMsg);
        conversation.LastMessageAtUtc = DateTime.UtcNow;
        if (!string.IsNullOrWhiteSpace(request.SourcePageUrl))
            conversation.SourcePageUrl = request.SourcePageUrl;
        await _db.SaveChangesAsync(ct);

        yield return new SseChatChunk("meta", ConversationId: conversation.Id, HumanTakeoverActive: conversation.IsHumanTakeover);

        // 3. If human agent has taken over, do not generate AI reply
        if (conversation.IsHumanTakeover)
        {
            conversation.NeedsAttention = true;
            await _db.SaveChangesAsync(ct);

            var handoffNote = "A live support specialist is currently reviewing this chat and will reply shortly.";
            yield return new SseChatChunk("token", Token: handoffNote);
            yield return new SseChatChunk("done", ConversationId: conversation.Id, HumanTakeoverActive: true);
            yield break;
        }

        // 4. Embed visitor query once (nomic-embed-text on CPU is fast)
        var normQuery = RagPromptBuilder.NormalizeQuestion(userText);
        var embedBaseUrl = bot.ChatProvider == ChatModelProvider.Ollama ? bot.ProviderBaseUrl : null;
        var queryEmbedding = await _embeddings.EmbedAsync(userText, bot.EmbeddingModelName, embedBaseUrl, ct);

        // 5. Tier 1: Verified FAQ Override (< 50 ms, zero LLM cost)
        var matchedFaq = await _retriever.MatchFaqAsync(bot.TenantId, bot.Id, userText, queryEmbedding, ct);
        if (matchedFaq != null)
        {
            matchedFaq.HitCount++;
            var faqMsg = new ChatMessage
            {
                TenantId = bot.TenantId,
                ConversationId = conversation.Id,
                Role = MessageRole.Assistant,
                Content = matchedFaq.Answer,
                TopMatchScore = 1.0,
                UsedCache = true,
                LatencyMs = (int)sw.ElapsedMilliseconds
            };
            _db.ChatMessages.Add(faqMsg);
            await _db.SaveChangesAsync(ct);

            yield return new SseChatChunk("token", Token: matchedFaq.Answer);
            yield return new SseChatChunk("done", ConversationId: conversation.Id, MessageId: faqMsg.Id, UsedCache: true);
            yield break;
        }

        // 5b. Fast friendly reply for pure greetings / thank-yous without triggering fallback
        if (RagPromptBuilder.IsGreetingOrPleasantry(normQuery))
        {
            var greetingReply = normQuery is "thanks" or "thank you" or "thx" or "ok" or "okay"
                ? $"You're welcome! Let me know if you need anything else from {bot.CompanyName}."
                : bot.WelcomeMessage;

            var greetMsg = new ChatMessage
            {
                TenantId = bot.TenantId,
                ConversationId = conversation.Id,
                Role = MessageRole.Assistant,
                Content = greetingReply,
                TopMatchScore = 1.0,
                UsedCache = true,
                LatencyMs = (int)sw.ElapsedMilliseconds
            };
            _db.ChatMessages.Add(greetMsg);
            await _db.SaveChangesAsync(ct);

            yield return new SseChatChunk("token", Token: greetingReply);
            yield return new SseChatChunk("done", ConversationId: conversation.Id, MessageId: greetMsg.Id, UsedCache: true);
            yield break;
        }

        // 6. Tier 2: Semantic Response Cache (< 50 ms, zero LLM cost)
        if (bot.EnableSemanticCache)
        {
            var cached = await _retriever.MatchCachedResponseAsync(
                bot.TenantId, bot.Id, normQuery, queryEmbedding, bot.SemanticCacheThreshold, ct);

            if (cached != null)
            {
                cached.HitCount++;
                var citations = JsonSerializer.Deserialize<List<CitationDto>>(cached.CitationsJson) ?? new List<CitationDto>();
                var cachedMsg = new ChatMessage
                {
                    TenantId = bot.TenantId,
                    ConversationId = conversation.Id,
                    Role = MessageRole.Assistant,
                    Content = cached.Answer,
                    CitationsJson = cached.CitationsJson,
                    TopMatchScore = 0.95,
                    UsedCache = true,
                    LatencyMs = (int)sw.ElapsedMilliseconds
                };
                _db.ChatMessages.Add(cachedMsg);
                await _db.SaveChangesAsync(ct);

                yield return new SseChatChunk("token", Token: cached.Answer);
                yield return new SseChatChunk(
                    "done",
                    ConversationId: conversation.Id,
                    MessageId: cachedMsg.Id,
                    Citations: citations,
                    UsedCache: true);
                yield break;
            }
        }

        // 7. Tier 3: Hybrid RAG Search (pgvector + keyword RRF)
        var chunks = await _retriever.SearchAsync(bot.TenantId, bot.Id, userText, queryEmbedding, bot.MaxRetrievedChunks, ct);
        var topVecScore = chunks.Count > 0 ? chunks.Max(c => c.VectorScore) : 0d;

        // If company has zero matching knowledge at all, don't let a 3B model hallucinate
        if (chunks.Count == 0)
        {
            conversation.NeedsAttention = true;
            var fallbackMsg = new ChatMessage
            {
                TenantId = bot.TenantId,
                ConversationId = conversation.Id,
                Role = MessageRole.Assistant,
                Content = bot.FallbackMessage,
                TopMatchScore = 0d,
                TriggeredFallback = true,
                LatencyMs = (int)sw.ElapsedMilliseconds
            };
            _db.ChatMessages.Add(fallbackMsg);
            await _db.SaveChangesAsync(ct);

            yield return new SseChatChunk("token", Token: bot.FallbackMessage);
            yield return new SseChatChunk(
                "done",
                ConversationId: conversation.Id,
                MessageId: fallbackMsg.Id,
                SuggestLeadCapture: bot.EnableLeadCapture);
            yield break;
        }

        // Load recent 6 turns for conversational continuity within small KVM4 context window
        var recentHistory = await _db.ChatMessages
            .AsNoTracking()
            .Where(m => m.ConversationId == conversation.Id && m.Id != visitorMsg.Id)
            .OrderByDescending(m => m.CreatedAtUtc)
            .Take(6)
            .OrderBy(m => m.CreatedAtUtc)
            .Select(m => new ChatTurnMessage(m.Role == MessageRole.Visitor ? "user" : "assistant", m.Content))
            .ToListAsync(ct);

        var systemPrompt = RagPromptBuilder.BuildGroundedSystemPrompt(bot, chunks);
        var provider = _router.Resolve(bot.ChatProvider);
        var completionReq = new ChatCompletionRequest(
            Model: bot.ChatModelName,
            SystemPrompt: systemPrompt,
            History: recentHistory,
            UserMessage: userText,
            NumCtx: bot.ContextWindowTokens,
            Temperature: bot.Temperature,
            BaseUrlOverride: bot.ProviderBaseUrl,
            ApiKeyOverride: bot.ProviderApiKey);

        var fullReply = new StringBuilder();
        string? streamError = null;

        await using var enumerator = provider.StreamChatAsync(completionReq, ct).GetAsyncEnumerator(ct);
        while (true)
        {
            bool moved;
            try
            {
                moved = await enumerator.MoveNextAsync();
            }
            catch (Exception ex)
            {
                streamError = ex.Message;
                _logger.LogWarning(ex, "Chat stream failed for Bot {BotId} ({Provider}/{Model}): {Message}",
                    bot.Id, bot.ChatProvider, bot.ChatModelName, ex.Message);
                break;
            }

            if (!moved)
                break;

            var token = enumerator.Current;
            if (!string.IsNullOrEmpty(token))
            {
                fullReply.Append(token);
                yield return new SseChatChunk("token", Token: token);
            }
        }

        var finalReplyText = fullReply.ToString().Trim();
        var triggeredFallback = false;

        if (!string.IsNullOrEmpty(streamError) || string.IsNullOrWhiteSpace(finalReplyText))
        {
            triggeredFallback = true;
            conversation.NeedsAttention = true;
            finalReplyText = request.SourcePageUrl == "portal://sandbox" && !string.IsNullOrEmpty(streamError)
                ? $"[Sandbox Error] {streamError}\n\n{bot.FallbackMessage}"
                : bot.FallbackMessage;
            yield return new SseChatChunk("token", Token: finalReplyText);
        }

        var citationDtos = chunks
            .GroupBy(c => c.Url ?? c.Title)
            .Select(g =>
            {
                var first = g.First();
                var snippet = first.Content.Length > 140 ? first.Content[..140] + "..." : first.Content;
                return new CitationDto(first.Title, first.Url, snippet);
            })
            .Take(3)
            .ToList();

        var citationsJson = JsonSerializer.Serialize(citationDtos);
        var assistantMsg = new ChatMessage
        {
            TenantId = bot.TenantId,
            ConversationId = conversation.Id,
            Role = MessageRole.Assistant,
            Content = finalReplyText,
            CitationsJson = citationsJson,
            TopMatchScore = topVecScore > 0 ? topVecScore : chunks[0].CombinedScore,
            TriggeredFallback = triggeredFallback,
            LatencyMs = (int)sw.ElapsedMilliseconds
        };
        _db.ChatMessages.Add(assistantMsg);

        // Cache only standalone, confident, non-fallback answers so follow-ups or weak guesses don't poison future chats
        if (!triggeredFallback &&
            bot.EnableSemanticCache &&
            !string.IsNullOrEmpty(normQuery) &&
            recentHistory.Count == 0 &&
            (topVecScore >= 0.45d || chunks[0].CombinedScore >= 0.025d))
        {
            _db.CachedResponses.Add(new CachedResponseEntry
            {
                TenantId = bot.TenantId,
                BotConfigId = bot.Id,
                NormalizedQuestion = normQuery.Length > 1000 ? normQuery[..1000] : normQuery,
                Answer = finalReplyText,
                CitationsJson = citationsJson,
                QuestionEmbedding = queryEmbedding is { Length: 768 } ? new Vector(queryEmbedding) : null,
                ExpiresAtUtc = DateTime.UtcNow.AddDays(14)
            });
        }

        await _db.SaveChangesAsync(ct);

        yield return new SseChatChunk(
            "done",
            ConversationId: conversation.Id,
            MessageId: assistantMsg.Id,
            Citations: citationDtos,
            UsedCache: false,
            SuggestLeadCapture: bot.EnableLeadCapture && (triggeredFallback || topVecScore < 0.45d));
    }
}
