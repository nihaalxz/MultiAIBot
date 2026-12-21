using AiChatbotSaas.Domain.Enums;

namespace AiChatbotSaas.Application.DTOs;

public sealed record AuthRegisterRequest(string CompanyName, string FullName, string Email, string Password);
public sealed record AuthLoginRequest(string Email, string Password);
public sealed record AuthResponse(string AccessToken, UserProfileDto User);
public sealed record UserProfileDto(Guid Id, Guid TenantId, string TenantName, string PlanTier, string FullName, string Email, string Role, int MaxBots = 3);
public sealed record UserAccountDetailsDto(
    Guid Id,
    Guid TenantId,
    string TenantName,
    string TenantSlug,
    string PlanTier,
    int MonthlyMessageQuota,
    int MaxKnowledgeSources,
    int MaxBots,
    int MessagesThisMonth,
    string FullName,
    string Email,
    string Role,
    DateTime CreatedAtUtc);
public sealed record UpdateProfileRequest(string FullName, string Email, string? TenantName);
public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public sealed record BotWidgetDesignDto(
    string MascotType = "icon",
    string LauncherAnimation = "float",
    string LauncherShape = "circle",
    string LauncherSize = "md",
    string? LauncherText = null,
    string? GreetingBadge = null,
    string PanelStyle = "modern",
    string HeaderStyle = "gradient",
    string AccentColor = "#0ea5e9",
    int BorderRadius = 18,
    bool ShowPoweredBy = true,
    string FontFamily = "system",
    string? CustomFontName = null,
    string FontSize = "md",
    int GradientAngle = 135,
    string BubbleStyle = "rounded",
    string ChatWallpaper = "clean",
    string PanelWidth = "standard",
    string? HeaderSubtitle = null,
    string? InputPlaceholder = null,
    string? PoweredByText = null,
    bool ShowCitations = true,
    bool ShowFeedback = true,
    int OffsetX = 20,
    int OffsetY = 20,
    double CustomX = 92,
    double CustomY = 88);

public sealed record BotConfigDto(
    Guid Id,
    Guid TenantId,
    string Name,
    string CompanyName,
    string PublicWidgetKey,
    string WelcomeMessage,
    string FallbackMessage,
    string SystemPersona,
    string PrimaryColor,
    string WidgetPosition,
    bool SupportRtlAuto,
    string? LogoUrl,
    string? WhatsAppNumber,
    string? SupportEmail,
    string AllowedOrigins,
    List<string> StarterQuestions,
    string ChatProvider,
    string ChatModelName,
    string EmbeddingModelName,
    string? ProviderBaseUrl,
    bool HasProviderApiKey,
    int ContextWindowTokens,
    int MaxRetrievedChunks,
    double Temperature,
    bool EnableSemanticCache,
    double SemanticCacheThreshold,
    bool EnableLeadCapture,
    bool IsActive,
    DateTime UpdatedAtUtc,
    BotWidgetDesignDto? WidgetDesign = null);

public sealed record UpdateBotConfigRequest(
    string Name,
    string CompanyName,
    string WelcomeMessage,
    string FallbackMessage,
    string SystemPersona,
    string PrimaryColor,
    string WidgetPosition,
    bool SupportRtlAuto,
    string? LogoUrl,
    string? WhatsAppNumber,
    string? SupportEmail,
    string AllowedOrigins,
    List<string> StarterQuestions,
    string ChatProvider,
    string ChatModelName,
    string EmbeddingModelName,
    string? ProviderBaseUrl,
    string? ProviderApiKey,
    int ContextWindowTokens,
    int MaxRetrievedChunks,
    double Temperature,
    bool EnableSemanticCache,
    double SemanticCacheThreshold,
    bool EnableLeadCapture,
    bool IsActive,
    BotWidgetDesignDto? WidgetDesign = null);

public sealed record CreateBotRequest(string Name, string CompanyName, string? WebsiteUrl, Guid? TenantId = null);

public sealed record KnowledgeSourceDto(
    Guid Id,
    Guid BotConfigId,
    string SourceType,
    string Name,
    string? SourceUrl,
    string? FileName,
    int MaxCrawlPages,
    string Status,
    int PagesIndexed,
    int ChunksCount,
    string? ErrorMessage,
    DateTime? LastSyncedAtUtc,
    DateTime CreatedAtUtc);

public sealed record AddWebsiteSourceRequest(Guid BotConfigId, string Name, string Url, int MaxCrawlPages = 25);
public sealed record AddManualTextSourceRequest(Guid BotConfigId, string Name, string Content, string? SourceUrl = null);

public sealed record FaqEntryDto(
    Guid Id,
    Guid BotConfigId,
    string Question,
    string Answer,
    string? Category,
    int HitCount,
    bool IsActive,
    DateTime UpdatedAtUtc);

public sealed record UpsertFaqRequest(Guid BotConfigId, string Question, string Answer, string? Category, bool IsActive = true);

public sealed record CitationDto(string Title, string? Url, string Snippet);

public sealed record RetrievedChunk(
    Guid ChunkId,
    string Title,
    string? Url,
    string Content,
    double CombinedScore,
    double VectorScore);

public sealed record PublicWidgetConfigDto(
    string PublicKey,
    string BotName,
    string CompanyName,
    string WelcomeMessage,
    string PrimaryColor,
    string WidgetPosition,
    bool SupportRtlAuto,
    string? LogoUrl,
    string? WhatsAppNumber,
    bool EnableLeadCapture,
    List<string> StarterQuestions,
    BotWidgetDesignDto? WidgetDesign = null);

public sealed record WidgetChatRequest(
    string VisitorSessionId,
    string Message,
    string? SourcePageUrl = null,
    ConversationChannel Channel = ConversationChannel.Web,
    string? ExternalUserId = null,
    string? VisitorName = null);

public sealed record SandboxChatRequest(
    Guid BotConfigId,
    string Message,
    string? VisitorSessionId = null);

public sealed record WidgetLeadRequest(
    Guid? ConversationId,
    string VisitorSessionId,
    string Name,
    string? Email,
    string? Phone,
    string? Requirement,
    string? SourcePageUrl);

public sealed record WidgetFeedbackRequest(Guid MessageId, bool IsHelpful);

public sealed record ConversationSummaryDto(
    Guid Id,
    Guid BotConfigId,
    string BotName,
    string VisitorSessionId,
    string? VisitorName,
    string? VisitorEmail,
    string? VisitorPhone,
    string? SourcePageUrl,
    bool IsHumanTakeover,
    bool IsResolved,
    bool NeedsAttention,
    int MessageCount,
    string? LastMessagePreview,
    DateTime LastMessageAtUtc,
    string Channel = "Web",
    string? ExternalUserId = null);

public sealed record ChatMessageDto(
    Guid Id,
    string Role,
    string Content,
    List<CitationDto> Citations,
    double? TopMatchScore,
    bool UsedCache,
    bool TriggeredFallback,
    int LatencyMs,
    string Feedback,
    DateTime CreatedAtUtc,
    bool? OutboundDelivered = null,
    string? OutboundError = null);

public sealed record ConversationDetailDto(
    ConversationSummaryDto Conversation,
    List<ChatMessageDto> Messages);

public sealed record HumanReplyRequest(string Content);

public sealed record UnansweredGapDto(
    Guid MessageId,
    Guid ConversationId,
    Guid BotConfigId,
    string BotName,
    string VisitorQuestion,
    string AssistantReply,
    double? TopMatchScore,
    string Feedback,
    bool TriggeredFallback,
    DateTime CreatedAtUtc);

public sealed record ResolveGapAsFaqRequest(string Question, string Answer, string? Category = null);

public sealed record LeadDto(
    Guid Id,
    Guid BotConfigId,
    string BotName,
    Guid? ConversationId,
    string Name,
    string? Email,
    string? Phone,
    string? Requirement,
    string? SourcePageUrl,
    string Status,
    DateTime CreatedAtUtc);

public sealed record AnalyticsOverviewDto(
    int TotalBots,
    int TotalKnowledgeSources,
    int TotalIndexedChunks,
    int TotalFaqs,
    int TotalConversations,
    int TotalMessagesThisMonth,
    int MonthlyQuota,
    int CacheHitsThisMonth,
    int UnansweredGapsCount,
    int LeadsCaptured);

public sealed record TenantSummaryDto(
    Guid Id,
    string Name,
    string Slug,
    string PlanTier,
    int MonthlyMessageQuota,
    int MaxKnowledgeSources,
    int MaxBots,
    bool IsActive,
    int BotCount,
    int MessagesThisMonth,
    DateTime CreatedAtUtc);

public sealed record CreateTenantRequest(string Name, string PlanTier, int MonthlyMessageQuota, int MaxKnowledgeSources, string AdminName, string AdminEmail, string AdminPassword, int MaxBots = 3);

public sealed record AdminUpdateBotAiRequest(
    string ChatProvider,
    string ChatModelName,
    string EmbeddingModelName,
    string? ProviderBaseUrl,
    string? ProviderApiKey,
    int ContextWindowTokens,
    int MaxRetrievedChunks,
    double Temperature,
    bool ClearProviderApiKey = false,
    bool? EnableSemanticCache = null,
    bool? EnableLeadCapture = null,
    bool? SupportRtlAuto = null);

public sealed record TenantUserSummaryDto(
    Guid Id,
    string FullName,
    string Email,
    string Role,
    bool IsActive,
    DateTime CreatedAtUtc);

public sealed record TenantDetailDto(
    Guid Id,
    string Name,
    string Slug,
    string PlanTier,
    int MonthlyMessageQuota,
    int MaxKnowledgeSources,
    int MaxBots,
    bool IsActive,
    DateTime CreatedAtUtc,
    int MessagesThisMonth,
    int TotalConversations,
    int TotalKnowledgeSources,
    int TotalIndexedChunks,
    int TotalFaqs,
    int LeadsCaptured,
    List<TenantUserSummaryDto> Users,
    List<BotConfigDto> Bots);

public sealed record UpdateTenantSettingsRequest(
    string Name,
    string PlanTier,
    int MonthlyMessageQuota,
    int MaxKnowledgeSources,
    bool IsActive,
    int MaxBots = 3);

public sealed record ChannelConnectionDto(
    Guid Id,
    Guid BotConfigId,
    string Channel,
    string ExternalAccountId,
    string? DisplayHandle,
    bool HasAccessToken,
    bool HasAppSecret,
    string VerifyToken,
    bool IsActive,
    DateTime? LastInboundAtUtc,
    string? LastError,
    DateTime UpdatedAtUtc);

public sealed record UpsertChannelConnectionRequest(
    Guid BotConfigId,
    string Channel,
    string ExternalAccountId,
    string? DisplayHandle,
    string? AccessToken,
    string? AppSecret,
    string? VerifyToken,
    bool IsActive = true);

public sealed record ChannelTestResultDto(
    bool Success,
    string Message,
    string? VerifiedAccountName = null);
