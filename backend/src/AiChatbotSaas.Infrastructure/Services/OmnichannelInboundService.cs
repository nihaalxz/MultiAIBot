using System.Collections.Concurrent;
using System.Text;
using System.Threading.Channels;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace AiChatbotSaas.Infrastructure.Services;

public sealed class ChannelInboundQueue : IChannelInboundQueue
{
    private readonly Channel<InboundChannelJob> _channel = Channel.CreateUnbounded<InboundChannelJob>();

    public ValueTask EnqueueAsync(InboundChannelJob job, CancellationToken ct = default)
        => _channel.Writer.WriteAsync(job, ct);

    public IAsyncEnumerable<InboundChannelJob> DequeueAllAsync(CancellationToken ct)
        => _channel.Reader.ReadAllAsync(ct);
}

public sealed class OmnichannelInboundProcessor
{
    private static readonly ConcurrentDictionary<string, DateTime> RecentMessageIds = new();
    private readonly AiChatbotDbContext _db;
    private readonly IWidgetChatService _chatService;
    private readonly IMetaChannelSender _sender;
    private readonly ILogger<OmnichannelInboundProcessor> _logger;

    public OmnichannelInboundProcessor(
        AiChatbotDbContext db,
        IWidgetChatService chatService,
        IMetaChannelSender sender,
        ILogger<OmnichannelInboundProcessor> logger)
    {
        _db = db;
        _chatService = chatService;
        _sender = sender;
        _logger = logger;
    }

    public async Task ProcessAsync(InboundChannelJob job, CancellationToken ct = default)
    {
        CleanupDedupeCache();
        var dedupeKey = $"{job.Channel}:{job.ExternalAccountId}:{job.MessageId}";
        if (!RecentMessageIds.TryAdd(dedupeKey, DateTime.UtcNow))
            return;

        var connectionQuery = _db.ChannelConnections
            .Include(c => c.BotConfig)
            .ThenInclude(b => b.Tenant)
            .Where(c => c.IsActive && c.Channel == job.Channel);

        var connection = job.TargetConnectionId.HasValue
            ? await connectionQuery.FirstOrDefaultAsync(c => c.Id == job.TargetConnectionId.Value, ct)
            : await connectionQuery.FirstOrDefaultAsync(c => c.ExternalAccountId == job.ExternalAccountId, ct);

        if (connection == null || !connection.BotConfig.IsActive || !connection.BotConfig.Tenant.IsActive)
        {
            _logger.LogDebug("Ignoring inbound {Channel} message for unmapped/inactive account {AccountId}",
                job.Channel, job.ExternalAccountId);
            return;
        }

        connection.LastInboundAtUtc = DateTime.UtcNow;

        var prefix = job.Channel == ConversationChannel.WhatsApp ? "wa" : "ig";
        var sessionId = $"{prefix}:{job.SenderId}";
        var req = new WidgetChatRequest(
            VisitorSessionId: sessionId,
            Message: job.Text,
            SourcePageUrl: $"channel://{job.Channel.ToString().ToLowerInvariant()}",
            Channel: job.Channel,
            ExternalUserId: job.SenderId,
            VisitorName: job.SenderName);

        var replySb = new StringBuilder();
        var humanTakeover = false;

        await foreach (var evt in _chatService.HandleMessageStreamAsync(connection.BotConfig, req, ct))
        {
            if (evt.HumanTakeoverActive)
                humanTakeover = true;
            if (evt.EventType == "token" && !string.IsNullOrEmpty(evt.Token))
                replySb.Append(evt.Token);
        }

        var replyText = replySb.ToString().Trim();
        if (string.IsNullOrWhiteSpace(replyText))
        {
            await _db.SaveChangesAsync(ct);
            return;
        }

        // Avoid sending repeated takeover holding notices on rapid follow-up messages from the customer
        if (humanTakeover)
        {
            var recentVisitorCount = await _db.Conversations
                .Where(c => c.BotConfigId == connection.BotConfigId && c.VisitorSessionId == sessionId)
                .SelectMany(c => c.Messages)
                .CountAsync(m => m.Role == MessageRole.Visitor && m.CreatedAtUtc >= DateTime.UtcNow.AddMinutes(-5), ct);

            if (recentVisitorCount > 1)
            {
                await _db.SaveChangesAsync(ct);
                return;
            }
        }

        var (sent, sendErr) = await _sender.SendTextAsync(connection, job.SenderId, replyText, ct);
        connection.LastError = sent ? null : (sendErr?.Length > 950 ? sendErr[..950] : sendErr);
        connection.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    private static void CleanupDedupeCache()
    {
        if (RecentMessageIds.Count < 500)
            return;

        var cutoff = DateTime.UtcNow.AddMinutes(-15);
        foreach (var kv in RecentMessageIds)
        {
            if (kv.Value < cutoff)
                RecentMessageIds.TryRemove(kv.Key, out _);
        }
    }
}

public sealed class ChannelInboundWorker : BackgroundService
{
    private readonly IChannelInboundQueue _queue;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ChannelInboundWorker> _logger;

    public ChannelInboundWorker(
        IChannelInboundQueue queue,
        IServiceScopeFactory scopeFactory,
        ILogger<ChannelInboundWorker> logger)
    {
        _queue = queue;
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var job in _queue.DequeueAllAsync(stoppingToken))
        {
            try
            {
                using var scope = _scopeFactory.CreateScope();
                var processor = scope.ServiceProvider.GetRequiredService<OmnichannelInboundProcessor>();
                await processor.ProcessAsync(job, stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                _logger.LogError(ex, "Omnichannel inbound worker error on {Channel}/{AccountId}",
                    job.Channel, job.ExternalAccountId);
            }
        }
    }
}
