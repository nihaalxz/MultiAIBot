using System.Text.RegularExpressions;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Application.Services;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Pgvector;
using Pgvector.EntityFrameworkCore;

namespace AiChatbotSaas.Infrastructure.Services;

public sealed partial class RagRetriever : IRagRetriever
{
    private readonly AiChatbotDbContext _db;

    public RagRetriever(AiChatbotDbContext db)
    {
        _db = db;
    }

    public async Task<FaqEntry?> MatchFaqAsync(
        Guid tenantId,
        Guid botConfigId,
        string query,
        float[]? queryEmbedding,
        CancellationToken ct = default)
    {
        var normQuery = RagPromptBuilder.NormalizeQuestion(query);
        if (string.IsNullOrEmpty(normQuery))
            return null;

        var faqs = await _db.FaqEntries
            .Where(f => f.TenantId == tenantId && f.BotConfigId == botConfigId && f.IsActive)
            .ToListAsync(ct);

        if (faqs.Count == 0)
            return null;

        // 1. Exact normalized text match
        var exact = faqs.FirstOrDefault(f => RagPromptBuilder.NormalizeQuestion(f.Question) == normQuery);
        if (exact != null)
            return exact;

        // 2. High-confidence semantic FAQ match (cos >= 0.88)
        if (queryEmbedding is { Length: > 0 })
        {
            FaqEntry? bestFaq = null;
            double bestSim = 0;
            foreach (var faq in faqs)
            {
                if (faq.QuestionEmbedding == null) continue;
                var sim = RagPromptBuilder.CosineSimilarity(queryEmbedding, faq.QuestionEmbedding.Memory.Span);
                if (sim > bestSim)
                {
                    bestSim = sim;
                    bestFaq = faq;
                }
            }

            if (bestFaq != null && bestSim >= 0.88d)
                return bestFaq;
        }

        return null;
    }

    public async Task<CachedResponseEntry?> MatchCachedResponseAsync(
        Guid tenantId,
        Guid botConfigId,
        string normalizedQuery,
        float[]? queryEmbedding,
        double threshold,
        CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;

        var exact = await _db.CachedResponses
            .FirstOrDefaultAsync(c =>
                c.TenantId == tenantId &&
                c.BotConfigId == botConfigId &&
                c.NormalizedQuestion == normalizedQuery &&
                c.ExpiresAtUtc > now, ct);

        if (exact != null)
            return exact;

        if (queryEmbedding is { Length: > 0 } && _db.Database.IsNpgsql())
        {
            var qVec = new Vector(queryEmbedding);
            var candidate = await _db.CachedResponses
                .Where(c => c.TenantId == tenantId && c.BotConfigId == botConfigId && c.ExpiresAtUtc > now && c.QuestionEmbedding != null)
                .OrderBy(c => c.QuestionEmbedding!.CosineDistance(qVec))
                .FirstOrDefaultAsync(ct);

            if (candidate?.QuestionEmbedding != null)
            {
                var sim = RagPromptBuilder.CosineSimilarity(queryEmbedding, candidate.QuestionEmbedding.Memory.Span);
                if (sim >= threshold)
                    return candidate;
            }
        }

        return null;
    }

    public async Task<IReadOnlyList<RetrievedChunk>> SearchAsync(
        Guid tenantId,
        Guid botConfigId,
        string query,
        float[]? queryEmbedding,
        int topK,
        CancellationToken ct = default)
    {
        topK = Math.Clamp(topK, 1, 10);
        var candidatePoolSize = topK * 4;
        var isNpgsql = _db.Database.IsNpgsql();

        var vectorHits = new List<(KnowledgeChunk Chunk, double CosineSim)>();

        if (queryEmbedding is { Length: > 0 } && isNpgsql)
        {
            var qVec = new Vector(queryEmbedding);
            var rows = await _db.KnowledgeChunks
                .AsNoTracking()
                .Where(c => c.TenantId == tenantId && c.BotConfigId == botConfigId && c.Embedding != null)
                .OrderBy(c => c.Embedding!.CosineDistance(qVec))
                .Take(candidatePoolSize)
                .ToListAsync(ct);

            foreach (var row in rows)
            {
                var sim = row.Embedding != null
                    ? RagPromptBuilder.CosineSimilarity(queryEmbedding, row.Embedding.Memory.Span)
                    : 0d;
                if (sim >= 0.28d)
                    vectorHits.Add((row, sim));
            }
        }

        // Keyword lexical search (Postgres OR-based simple/english tsvector OR portable fallback)
        var terms = ExtractKeywords(query);
        var lexicalHits = new List<(KnowledgeChunk Chunk, int Matches)>();

        if (terms.Count > 0)
        {
            var orQuery = string.Join(" OR ", terms);
            var allCandidates = isNpgsql
                ? await _db.KnowledgeChunks
                    .AsNoTracking()
                    .Where(c => c.TenantId == tenantId && c.BotConfigId == botConfigId)
                    .Where(c =>
                        EF.Functions.ToTsVector("simple", c.Title + " " + c.Content)
                            .Matches(EF.Functions.WebSearchToTsQuery("simple", orQuery)) ||
                        EF.Functions.ToTsVector("english", c.Title + " " + c.Content)
                            .Matches(EF.Functions.WebSearchToTsQuery("english", orQuery)))
                    .Take(candidatePoolSize)
                    .ToListAsync(ct)
                : await _db.KnowledgeChunks
                    .AsNoTracking()
                    .Where(c => c.TenantId == tenantId && c.BotConfigId == botConfigId)
                    .ToListAsync(ct);

            foreach (var row in allCandidates)
            {
                var hay = $"{row.Title} {row.Content}".ToLowerInvariant();
                var matches = terms.Count(t => hay.Contains(t, StringComparison.Ordinal));
                if (matches > 0)
                    lexicalHits.Add((row, matches));
            }

            lexicalHits = lexicalHits.OrderByDescending(x => x.Matches).Take(candidatePoolSize).ToList();
        }

        // Reciprocal Rank Fusion (RRF) combining vector + keyword rankings
        return FuseRankings(vectorHits, lexicalHits, topK);
    }

    public static IReadOnlyList<RetrievedChunk> FuseRankings(
        IReadOnlyList<(KnowledgeChunk Chunk, double CosineSim)> vectorHits,
        IReadOnlyList<(KnowledgeChunk Chunk, int Matches)> lexicalHits,
        int topK)
    {
        const double rrfK = 60.0;
        var scores = new Dictionary<Guid, (KnowledgeChunk Chunk, double RrfScore, double VectorSim)>();

        for (var i = 0; i < vectorHits.Count; i++)
        {
            var (chunk, sim) = vectorHits[i];
            var add = 1.0 / (rrfK + i + 1);
            if (scores.TryGetValue(chunk.Id, out var existing))
                scores[chunk.Id] = (chunk, existing.RrfScore + add, Math.Max(existing.VectorSim, sim));
            else
                scores[chunk.Id] = (chunk, add, sim);
        }

        for (var i = 0; i < lexicalHits.Count; i++)
        {
            var (chunk, _) = lexicalHits[i];
            var add = 1.0 / (rrfK + i + 1);
            if (scores.TryGetValue(chunk.Id, out var existing))
                scores[chunk.Id] = (chunk, existing.RrfScore + add, existing.VectorSim);
            else
                scores[chunk.Id] = (chunk, add, 0d);
        }

        return scores.Values
            .OrderByDescending(x => x.RrfScore)
            .ThenByDescending(x => x.VectorSim)
            .Take(topK)
            .Select(x => new RetrievedChunk(
                x.Chunk.Id,
                x.Chunk.Title,
                x.Chunk.Url,
                x.Chunk.Content,
                Math.Round(x.RrfScore, 5),
                Math.Round(x.VectorSim, 4)))
            .ToList();
    }

    private static List<string> ExtractKeywords(string query)
        => TokenRegex().Matches(query.ToLowerInvariant())
            .Select(m => m.Value)
            .Where(w => w.Length >= 3)
            .Distinct()
            .Take(8)
            .ToList();

    [GeneratedRegex(@"[\p{L}\p{N}]{2,}")]
    private static partial Regex TokenRegex();
}
