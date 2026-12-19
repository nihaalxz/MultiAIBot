using AiChatbotSaas.Domain.Enums;
using Pgvector;

namespace AiChatbotSaas.Domain.Entities;

public sealed class KnowledgeSource
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid BotConfigId { get; set; }
    public KnowledgeSourceType SourceType { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? SourceUrl { get; set; }
    public string? RawContent { get; set; }
    public string? FileName { get; set; }
    public int MaxCrawlPages { get; set; } = 25;
    public IngestionStatus Status { get; set; } = IngestionStatus.Pending;
    public int PagesIndexed { get; set; }
    public int ChunksCount { get; set; }
    public string? ErrorMessage { get; set; }
    public DateTime? LastSyncedAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public BotConfig BotConfig { get; set; } = null!;
    public ICollection<KnowledgeChunk> Chunks { get; set; } = new List<KnowledgeChunk>();
}

public sealed class KnowledgeChunk
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid BotConfigId { get; set; }
    public Guid KnowledgeSourceId { get; set; }
    public int ChunkIndex { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Url { get; set; }
    public string Content { get; set; } = string.Empty;
    public int TokenEstimate { get; set; }
    public Vector? Embedding { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public KnowledgeSource KnowledgeSource { get; set; } = null!;
}

public sealed class FaqEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid BotConfigId { get; set; }
    public string Question { get; set; } = string.Empty;
    public string Answer { get; set; } = string.Empty;
    public string? Category { get; set; }
    public Vector? QuestionEmbedding { get; set; }
    public int HitCount { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public BotConfig BotConfig { get; set; } = null!;
}

public sealed class CachedResponseEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid BotConfigId { get; set; }
    public string NormalizedQuestion { get; set; } = string.Empty;
    public string Answer { get; set; } = string.Empty;
    public string CitationsJson { get; set; } = "[]";
    public Vector? QuestionEmbedding { get; set; }
    public int HitCount { get; set; } = 1;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime ExpiresAtUtc { get; set; } = DateTime.UtcNow.AddDays(14);
}
