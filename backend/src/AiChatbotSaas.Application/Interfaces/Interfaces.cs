using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Domain.Entities;

namespace AiChatbotSaas.Application.Interfaces;

public interface IEmbeddingProvider
{
    Task<float[]?> EmbedAsync(string text, string? modelOverride = null, string? baseUrlOverride = null, CancellationToken ct = default);
}

public sealed record ChatTurnMessage(string Role, string Content);

public sealed record ChatCompletionRequest(
    string Model,
    string SystemPrompt,
    IReadOnlyList<ChatTurnMessage> History,
    string UserMessage,
    int NumCtx = 2048,
    double Temperature = 0.2,
    string? BaseUrlOverride = null,
    string? ApiKeyOverride = null);

public interface IChatCompletionProvider
{
    IAsyncEnumerable<string> StreamChatAsync(ChatCompletionRequest request, CancellationToken ct = default);
    Task<bool> IsHealthyAsync(string? baseUrlOverride = null, CancellationToken ct = default);
    Task<IReadOnlyList<string>> ListModelsAsync(string? baseUrlOverride = null, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<string>>(Array.Empty<string>());
}

public interface IChatProviderRouter
{
    IChatCompletionProvider Resolve(Domain.Enums.ChatModelProvider provider);
}

public interface IRagRetriever
{
    Task<IReadOnlyList<RetrievedChunk>> SearchAsync(
        Guid tenantId,
        Guid botConfigId,
        string query,
        float[]? queryEmbedding,
        int topK,
        CancellationToken ct = default);

    Task<FaqEntry?> MatchFaqAsync(
        Guid tenantId,
        Guid botConfigId,
        string query,
        float[]? queryEmbedding,
        CancellationToken ct = default);

    Task<CachedResponseEntry?> MatchCachedResponseAsync(
        Guid tenantId,
        Guid botConfigId,
        string normalizedQuery,
        float[]? queryEmbedding,
        double threshold,
        CancellationToken ct = default);
}

public sealed record CrawledPage(string Url, string Title, string TextContent);

public interface IWebsiteCrawler
{
    Task<IReadOnlyList<CrawledPage>> CrawlAsync(string rootUrl, int maxPages, CancellationToken ct = default);
}

public interface IDocumentParser
{
    Task<string> ExtractTextAsync(Stream stream, string fileName, CancellationToken ct = default);
}

public sealed record IngestionJob(Guid KnowledgeSourceId);

public interface IIngestionQueue
{
    ValueTask EnqueueAsync(Guid knowledgeSourceId, CancellationToken ct = default);
    IAsyncEnumerable<Guid> DequeueAllAsync(CancellationToken ct);
}

public interface IKnowledgeIngestionService
{
    Task ProcessSourceAsync(Guid knowledgeSourceId, CancellationToken ct = default);
}

public sealed record SseChatChunk(
    string EventType, // meta | token | done | error
    string? Token = null,
    Guid? ConversationId = null,
    Guid? MessageId = null,
    List<CitationDto>? Citations = null,
    bool UsedCache = false,
    bool SuggestLeadCapture = false,
    bool HumanTakeoverActive = false,
    string? Error = null);

public interface IWidgetChatService
{
    IAsyncEnumerable<SseChatChunk> HandleMessageStreamAsync(
        BotConfig bot,
        WidgetChatRequest request,
        CancellationToken ct = default);
}

public sealed record InboundChannelJob(
    Guid? TargetConnectionId,
    Domain.Enums.ConversationChannel Channel,
    string ExternalAccountId,
    string SenderId,
    string? SenderName,
    string MessageId,
    string Text);

public interface IChannelInboundQueue
{
    ValueTask EnqueueAsync(InboundChannelJob job, CancellationToken ct = default);
    IAsyncEnumerable<InboundChannelJob> DequeueAllAsync(CancellationToken ct);
}

public interface IMetaChannelSender
{
    Task<(bool Success, string? Error)> SendTextAsync(
        ChannelConnection connection,
        string recipientId,
        string text,
        CancellationToken ct = default);

    Task<ChannelTestResultDto> VerifyConnectionAsync(
        ChannelConnection connection,
        CancellationToken ct = default);
}
