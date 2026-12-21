using AiChatbotSaas.Domain.Enums;

namespace AiChatbotSaas.Domain.Entities;

public sealed class BotConfig
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public string Name { get; set; } = "AI Support Assistant";
    public string CompanyName { get; set; } = string.Empty;
    public string PublicWidgetKey { get; set; } = $"pk_live_{Guid.NewGuid():N}"[..28];
    public string WelcomeMessage { get; set; } = "Hello! How can I help you today?";
    public string FallbackMessage { get; set; } = "I want to make sure you get the exact right answer. Leave your contact details or reach our support team directly below.";
    public string SystemPersona { get; set; } = "You are a polite, accurate, senior customer support specialist. Reply concisely in the customer's language (English or Arabic).";
    public string PrimaryColor { get; set; } = "#2563eb";
    public string WidgetPosition { get; set; } = "bottom-right"; // bottom-right | bottom-left
    public bool SupportRtlAuto { get; set; } = true;
    public string? LogoUrl { get; set; }
    public string WidgetThemeJson { get; set; } = "{}";
    public string? WhatsAppNumber { get; set; }
    public string? SupportEmail { get; set; }

    // Comma-separated hostnames e.g. "texastravelsbh.com,www.texastravelsbh.com,localhost"
    public string AllowedOrigins { get; set; } = "localhost,127.0.0.1";

    // JSON array of starter prompt strings
    public string StarterQuestionsJson { get; set; } = "[\"What services do you offer?\",\"What are your working hours?\",\"How can I contact support?\"]";

    // Pluggable LLM Router per Bot / Plan
    public ChatModelProvider ChatProvider { get; set; } = ChatModelProvider.Ollama;
    public string ChatModelName { get; set; } = "gemma3:4b";
    public string EmbeddingModelName { get; set; } = "nomic-embed-text";
    public string? ProviderBaseUrl { get; set; }
    public string? ProviderApiKey { get; set; }
    public int ContextWindowTokens { get; set; } = 4096;
    public int MaxRetrievedChunks { get; set; } = 4;
    public double Temperature { get; set; } = 0.2;
    public bool EnableSemanticCache { get; set; } = true;
    public double SemanticCacheThreshold { get; set; } = 0.90;
    public bool EnableLeadCapture { get; set; } = true;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    public Tenant Tenant { get; set; } = null!;
    public ICollection<KnowledgeSource> KnowledgeSources { get; set; } = new List<KnowledgeSource>();
    public ICollection<FaqEntry> FaqEntries { get; set; } = new List<FaqEntry>();
    public ICollection<Conversation> Conversations { get; set; } = new List<Conversation>();
    public ICollection<ChannelConnection> ChannelConnections { get; set; } = new List<ChannelConnection>();
}
