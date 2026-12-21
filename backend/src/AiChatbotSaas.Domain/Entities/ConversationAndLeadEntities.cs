using AiChatbotSaas.Domain.Enums;

namespace AiChatbotSaas.Domain.Entities;

public sealed class Conversation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid BotConfigId { get; set; }
    public string VisitorSessionId { get; set; } = string.Empty;
    public string? VisitorName { get; set; }
    public string? VisitorEmail { get; set; }
    public string? VisitorPhone { get; set; }
    public string? SourcePageUrl { get; set; }
    public ConversationChannel Channel { get; set; } = ConversationChannel.Web;
    public string? ExternalUserId { get; set; }
    public bool IsHumanTakeover { get; set; }
    public bool IsResolved { get; set; }
    public bool NeedsAttention { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime LastMessageAtUtc { get; set; } = DateTime.UtcNow;

    public BotConfig BotConfig { get; set; } = null!;
    public ICollection<ChatMessage> Messages { get; set; } = new List<ChatMessage>();
}

public sealed class ChatMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid ConversationId { get; set; }
    public MessageRole Role { get; set; }
    public string Content { get; set; } = string.Empty;
    public string CitationsJson { get; set; } = "[]";
    public double? TopMatchScore { get; set; }
    public bool UsedCache { get; set; }
    public bool TriggeredFallback { get; set; }
    public int LatencyMs { get; set; }
    public MessageFeedback Feedback { get; set; } = MessageFeedback.None;
    public bool ResolvedAsFaq { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public Conversation Conversation { get; set; } = null!;
}

public sealed class Lead
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid BotConfigId { get; set; }
    public Guid? ConversationId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Requirement { get; set; }
    public string? SourcePageUrl { get; set; }
    public LeadStatus Status { get; set; } = LeadStatus.New;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public BotConfig BotConfig { get; set; } = null!;
}
