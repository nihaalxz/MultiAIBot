using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Infrastructure.Data;
using AiChatbotSaas.Infrastructure.Providers;
using AiChatbotSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace AiChatbotSaas.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        var connStr = config.GetConnectionString("DefaultConnection")
                      ?? "Host=localhost;Port=5432;Database=aichatbotsaas;Username=postgres;Password=postgres";

        services.AddDbContext<AiChatbotDbContext>(options =>
            options.UseNpgsql(connStr, npgsql =>
            {
                npgsql.UseVector();
            }));

        services.AddHttpClient("AiClient");
        services.AddHttpClient("CrawlerClient");
        services.AddHttpClient("MetaGraphClient");

        services.AddScoped<IEmbeddingProvider, OllamaEmbeddingProvider>();
        services.AddScoped<OllamaChatProvider>();
        services.AddScoped<OpenAiCompatibleChatProvider>();
        services.AddScoped<IChatProviderRouter, ChatProviderRouter>();

        services.AddScoped<IRagRetriever, RagRetriever>();
        services.AddScoped<IWebsiteCrawler, WebsiteCrawlerService>();
        services.AddScoped<IDocumentParser, DocumentParserService>();
        services.AddScoped<IKnowledgeIngestionService, KnowledgeIngestionService>();
        services.AddScoped<IWidgetChatService, WidgetChatService>();
        services.AddScoped<IMetaChannelSender, MetaGraphApiSender>();
        services.AddScoped<OmnichannelInboundProcessor>();
        services.AddScoped<JwtTokenService>();

        services.AddSingleton<IIngestionQueue, ChannelIngestionQueue>();
        services.AddSingleton<IChannelInboundQueue, ChannelInboundQueue>();
        services.AddHostedService<IngestionBackgroundWorker>();
        services.AddHostedService<ChannelInboundWorker>();

        return services;
    }
}
