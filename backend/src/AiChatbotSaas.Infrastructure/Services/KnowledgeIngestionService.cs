using System.Threading.Channels;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Domain.Services;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Pgvector;

namespace AiChatbotSaas.Infrastructure.Services;

public sealed class ChannelIngestionQueue : IIngestionQueue
{
    private readonly Channel<Guid> _channel = Channel.CreateUnbounded<Guid>();

    public ValueTask EnqueueAsync(Guid knowledgeSourceId, CancellationToken ct = default)
        => _channel.Writer.WriteAsync(knowledgeSourceId, ct);

    public IAsyncEnumerable<Guid> DequeueAllAsync(CancellationToken ct)
        => _channel.Reader.ReadAllAsync(ct);
}

public sealed class KnowledgeIngestionService : IKnowledgeIngestionService
{
    private readonly AiChatbotDbContext _db;
    private readonly IWebsiteCrawler _crawler;
    private readonly IEmbeddingProvider _embeddings;
    private readonly ILogger<KnowledgeIngestionService> _logger;

    public KnowledgeIngestionService(
        AiChatbotDbContext db,
        IWebsiteCrawler crawler,
        IEmbeddingProvider embeddings,
        ILogger<KnowledgeIngestionService> logger)
    {
        _db = db;
        _crawler = crawler;
        _embeddings = embeddings;
        _logger = logger;
    }

    public async Task ProcessSourceAsync(Guid knowledgeSourceId, CancellationToken ct = default)
    {
        var source = await _db.KnowledgeSources
            .Include(s => s.BotConfig)
            .FirstOrDefaultAsync(s => s.Id == knowledgeSourceId, ct);

        if (source == null)
            return;

        source.Status = IngestionStatus.Processing;
        source.ErrorMessage = null;
        await _db.SaveChangesAsync(ct);

        try
        {
            // Clear existing chunks on resync
            var oldChunks = await _db.KnowledgeChunks
                .Where(c => c.KnowledgeSourceId == source.Id)
                .ToListAsync(ct);
            if (oldChunks.Count > 0)
            {
                _db.KnowledgeChunks.RemoveRange(oldChunks);
                await _db.SaveChangesAsync(ct);
            }

            var documents = new List<(string Title, string? Url, string Text)>();
            if (source.SourceType == KnowledgeSourceType.Website)
            {
                if (string.IsNullOrWhiteSpace(source.SourceUrl))
                    throw new InvalidOperationException("Website URL is missing.");

                var pages = await _crawler.CrawlAsync(source.SourceUrl, source.MaxCrawlPages, ct);
                foreach (var page in pages)
                    documents.Add((page.Title, page.Url, page.TextContent));

                source.PagesIndexed = pages.Count;
            }
            else
            {
                if (string.IsNullOrWhiteSpace(source.RawContent))
                    throw new InvalidOperationException("Document has no extractable text content.");

                documents.Add((source.Name, source.SourceUrl, source.RawContent));
                source.PagesIndexed = 1;
            }

            var newChunks = new List<KnowledgeChunk>();
            var embedModel = source.BotConfig.EmbeddingModelName;
            var chunkIndex = 0;

            foreach (var doc in documents)
            {
                var slices = TextChunker.SplitIntoChunks(doc.Text, maxChunkChars: 1500, overlapChars: 200);
                foreach (var slice in slices)
                {
                    ct.ThrowIfCancellationRequested();
                    var vec = await _embeddings.EmbedAsync(
                        $"{doc.Title}\n{slice}",
                        modelOverride: embedModel,
                        baseUrlOverride: null,
                        ct);

                    newChunks.Add(new KnowledgeChunk
                    {
                        TenantId = source.TenantId,
                        BotConfigId = source.BotConfigId,
                        KnowledgeSourceId = source.Id,
                        ChunkIndex = chunkIndex++,
                        Title = doc.Title.Length > 300 ? doc.Title[..300] : doc.Title,
                        Url = doc.Url,
                        Content = slice,
                        TokenEstimate = TextChunker.EstimateTokens(slice),
                        Embedding = vec is { Length: 768 } ? new Vector(vec) : null
                    });
                }
            }

            if (newChunks.Count > 0)
                _db.KnowledgeChunks.AddRange(newChunks);

            // Invalidate semantic response cache for this bot so updated knowledge takes effect immediately
            var staleCache = await _db.CachedResponses
                .Where(c => c.TenantId == source.TenantId && c.BotConfigId == source.BotConfigId)
                .ToListAsync(ct);
            if (staleCache.Count > 0)
                _db.CachedResponses.RemoveRange(staleCache);

            source.ChunksCount = newChunks.Count;
            source.Status = newChunks.Count > 0 ? IngestionStatus.Ready : IngestionStatus.Failed;
            if (newChunks.Count == 0)
                source.ErrorMessage = "No readable text could be extracted from this source.";
            source.LastSyncedAtUtc = DateTime.UtcNow;

            await _db.SaveChangesAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed ingesting KnowledgeSource {SourceId}", knowledgeSourceId);
            source.Status = IngestionStatus.Failed;
            source.ErrorMessage = ex.Message.Length > 500 ? ex.Message[..500] : ex.Message;
            await _db.SaveChangesAsync(ct);
        }
    }
}

public sealed class IngestionBackgroundWorker : BackgroundService
{
    private readonly IIngestionQueue _queue;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<IngestionBackgroundWorker> _logger;

    public IngestionBackgroundWorker(
        IIngestionQueue queue,
        IServiceScopeFactory scopeFactory,
        ILogger<IngestionBackgroundWorker> logger)
    {
        _queue = queue;
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var sourceId in _queue.DequeueAllAsync(stoppingToken))
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var processor = scope.ServiceProvider.GetRequiredService<IKnowledgeIngestionService>();
                await processor.ProcessSourceAsync(sourceId, stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                _logger.LogError(ex, "Background ingestion worker error on source {SourceId}", sourceId);
            }
        }
    }
}
