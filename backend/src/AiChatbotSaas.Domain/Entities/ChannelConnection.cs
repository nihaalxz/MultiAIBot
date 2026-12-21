using AiChatbotSaas.Domain.Enums;

namespace AiChatbotSaas.Domain.Entities;

public sealed class ChannelConnection
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid BotConfigId { get; set; }
    public ConversationChannel Channel { get; set; } = ConversationChannel.WhatsApp;
    public string ExternalAccountId { get; set; } = string.Empty;
    public string? DisplayHandle { get; set; }
    public string AccessToken { get; set; } = string.Empty;
    public string VerifyToken { get; set; } = $"verify_{Guid.NewGuid():N}"[..24];
    public string? AppSecret { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime? LastInboundAtUtc { get; set; }
    public string? LastError { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public BotConfig BotConfig { get; set; } = null!;
}
