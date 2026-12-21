using System.Security.Cryptography;
using System.Text;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Application.Services;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure.Data;
using AiChatbotSaas.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace AiChatbotSaas.UnitTests;

public class OmnichannelTests
{
    private static AiChatbotDbContext CreateInMemoryDb()
    {
        var opts = new DbContextOptionsBuilder<AiChatbotDbContext>()
            .UseInMemoryDatabase($"OmnichannelTest_{Guid.NewGuid():N}")
            .Options;
        return new AiChatbotDbContext(opts);
    }

    [Fact]
    public void VerifySignature_ValidatesHmacSha256Correctly()
    {
        const string secret = "my_meta_app_secret_123";
        const string payload = """{"object":"whatsapp_business_account","entry":[]}""";

        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret));
        var hashHex = Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(payload))).ToLowerInvariant();

        Assert.True(MetaWebhookParser.VerifySignature(payload, $"sha256={hashHex}", secret));
        Assert.False(MetaWebhookParser.VerifySignature(payload, "sha256=deadbeef", secret));
        Assert.False(MetaWebhookParser.VerifySignature(payload, null, secret));
        Assert.True(MetaWebhookParser.VerifySignature(payload, null, null));
    }

    [Fact]
    public void ParseInboundEvents_ParsesWhatsAppMessagesAndSkipsStatuses()
    {
        const string json = """
        {
          "object": "whatsapp_business_account",
          "entry": [{
            "id": "waba-1",
            "changes": [{
              "field": "messages",
              "value": {
                "metadata": { "phone_number_id": "10492837465" },
                "contacts": [{ "wa_id": "97333001122", "profile": { "name": "Sara Ali" } }],
                "messages": [
                  { "from": "97333001122", "id": "wamid.1", "type": "text", "text": { "body": "How much is Dubai visa?" } },
                  { "from": "97333001122", "id": "wamid.2", "type": "interactive", "interactive": { "type": "button_reply", "button_reply": { "id": "btn1", "title": "Check Hours" } } }
                ],
                "statuses": [
                  { "id": "wamid.0", "status": "delivered" }
                ]
              }
            }]
          }]
        }
        """;

        var events = MetaWebhookParser.ParseInboundEvents(json);

        Assert.Equal(2, events.Count);
        Assert.Equal(ConversationChannel.WhatsApp, events[0].Channel);
        Assert.Equal("10492837465", events[0].ExternalAccountId);
        Assert.Equal("97333001122", events[0].SenderId);
        Assert.Equal("Sara Ali", events[0].SenderName);
        Assert.Equal("How much is Dubai visa?", events[0].Text);
        Assert.Equal("Check Hours", events[1].Text);
    }

    [Fact]
    public void ParseInboundEvents_ParsesInstagramDmAndSkipsEchoes()
    {
        const string json = """
        {
          "object": "instagram",
          "entry": [{
            "id": "17841400123456789",
            "messaging": [
              {
                "sender": { "id": "ig_user_99" },
                "recipient": { "id": "17841400123456789" },
                "message": { "mid": "m_1", "text": "Do you have Turkey packages?" }
              },
              {
                "sender": { "id": "17841400123456789" },
                "recipient": { "id": "ig_user_99" },
                "message": { "mid": "m_echo", "text": "Yes we do!", "is_echo": true }
              },
              {
                "sender": { "id": "ig_user_88" },
                "recipient": { "id": "17841400123456789" },
                "postback": { "mid": "pb_1", "title": "Talk to Agent" }
              }
            ]
          }]
        }
        """;

        var events = MetaWebhookParser.ParseInboundEvents(json);

        Assert.Equal(2, events.Count);
        Assert.Equal(ConversationChannel.Instagram, events[0].Channel);
        Assert.Equal("17841400123456789", events[0].ExternalAccountId);
        Assert.Equal("ig_user_99", events[0].SenderId);
        Assert.Equal("Do you have Turkey packages?", events[0].Text);
        Assert.Equal("ig_user_88", events[1].SenderId);
        Assert.Equal("Talk to Agent", events[1].Text);
    }

    [Fact]
    public void FormatAndSplitReply_FormatsMarkdownAndRespectsChannelLimits()
    {
        var waParts = MetaWebhookParser.FormatAndSplitReply(ConversationChannel.WhatsApp, "Hello **World**!");
        Assert.Single(waParts);
        Assert.Equal("Hello *World*!", waParts[0]);

        var longIg = string.Join(" ", Enumerable.Repeat("Package details available.", 80));
        var igParts = MetaWebhookParser.FormatAndSplitReply(ConversationChannel.Instagram, longIg);
        Assert.True(igParts.Count >= 2);
        Assert.All(igParts, p => Assert.True(p.Length <= 950));
    }

    [Fact]
    public async Task OmnichannelInboundProcessor_RoutesMessageToChatServiceAndDeduplicates()
    {
        await using var db = CreateInMemoryDb();
        var tenant = new Tenant { Name = "Texas", Slug = "texas", MonthlyMessageQuota = 1000 };
        var bot = new BotConfig
        {
            TenantId = tenant.Id,
            Name = "Texas Concierge",
            CompanyName = "Texas Travel",
            FallbackMessage = "Contact desk."
        };
        var faq = new FaqEntry
        {
            TenantId = tenant.Id,
            BotConfigId = bot.Id,
            Question = "What are your working hours?",
            Answer = "We are open **9 AM to 6 PM**."
        };
        var conn = new ChannelConnection
        {
            TenantId = tenant.Id,
            BotConfigId = bot.Id,
            Channel = ConversationChannel.WhatsApp,
            ExternalAccountId = "phone-id-123",
            AccessToken = "token-abc",
            IsActive = true
        };

        db.Tenants.Add(tenant);
        db.BotConfigs.Add(bot);
        db.FaqEntries.Add(faq);
        db.ChannelConnections.Add(conn);
        await db.SaveChangesAsync();

        var chatService = new WidgetChatService(
            db,
            new StubEmbeddingProvider(),
            new RagRetriever(db),
            new StubRouter());
        var sender = new RecordingMetaSender();
        var processor = new OmnichannelInboundProcessor(db, chatService, sender, NullLogger<OmnichannelInboundProcessor>.Instance);

        var job = new InboundChannelJob(
            conn.Id,
            ConversationChannel.WhatsApp,
            "phone-id-123",
            "97333001122",
            "Ahmed",
            "wamid.unique.1",
            "What are your working hours?");

        await processor.ProcessAsync(job);
        // Duplicate webhook retry with same MessageId should be ignored
        await processor.ProcessAsync(job);

        Assert.Single(sender.Sent);
        Assert.Equal("97333001122", sender.Sent[0].RecipientId);
        Assert.Contains("9 AM to 6 PM", sender.Sent[0].Text);

        var conv = await db.Conversations.SingleAsync();
        Assert.Equal(ConversationChannel.WhatsApp, conv.Channel);
        Assert.Equal("97333001122", conv.ExternalUserId);
        Assert.Equal("Ahmed", conv.VisitorName);
        Assert.Equal("97333001122", conv.VisitorPhone);
    }

    private sealed class RecordingMetaSender : IMetaChannelSender
    {
        public List<(string RecipientId, string Text)> Sent { get; } = new();

        public Task<(bool Success, string? Error)> SendTextAsync(
            ChannelConnection connection, string recipientId, string text, CancellationToken ct = default)
        {
            Sent.Add((recipientId, text));
            return Task.FromResult<(bool, string?)>((true, null));
        }

        public Task<ChannelTestResultDto> VerifyConnectionAsync(ChannelConnection connection, CancellationToken ct = default)
            => Task.FromResult(new ChannelTestResultDto(true, "OK", "Test Account"));
    }

    private sealed class StubEmbeddingProvider : IEmbeddingProvider
    {
        public Task<float[]?> EmbedAsync(string text, string? modelOverride = null, string? baseUrlOverride = null, CancellationToken ct = default)
            => Task.FromResult<float[]?>(null);
    }

    private sealed class StubRouter : IChatProviderRouter
    {
        public IChatCompletionProvider Resolve(ChatModelProvider provider) => new StubChatProvider();
    }

    private sealed class StubChatProvider : IChatCompletionProvider
    {
        public async IAsyncEnumerable<string> StreamChatAsync(ChatCompletionRequest request, CancellationToken ct = default)
        {
            await Task.CompletedTask;
            yield return "Stub response";
        }

        public Task<bool> IsHealthyAsync(string? baseUrlOverride = null, CancellationToken ct = default)
            => Task.FromResult(true);
    }
}
