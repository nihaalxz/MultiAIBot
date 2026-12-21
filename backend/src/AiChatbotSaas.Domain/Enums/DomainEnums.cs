namespace AiChatbotSaas.Domain.Enums;

public enum UserRole
{
    TenantUser = 0,
    User = 1,
    SuperAdmin = 2
}

public enum ChatModelProvider
{
    Ollama = 0,
    OpenAiCompatible = 1
}

public enum KnowledgeSourceType
{
    Website = 0,
    File = 1,
    ManualText = 2
}

public enum IngestionStatus
{
    Pending = 0,
    Processing = 1,
    Ready = 2,
    Failed = 3
}

public enum MessageRole
{
    Visitor = 0,
    Assistant = 1,
    HumanAgent = 2
}

public enum MessageFeedback
{
    None = 0,
    ThumbsUp = 1,
    ThumbsDown = 2
}

public enum LeadStatus
{
    New = 0,
    Contacted = 1,
    Qualified = 2,
    Closed = 3
}

public enum ConversationChannel
{
    Web = 0,
    WhatsApp = 1,
    Instagram = 2
}
