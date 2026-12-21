using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AiChatbotSaas.Application.DTOs;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Application.Services;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using Microsoft.Extensions.Logging;

namespace AiChatbotSaas.Infrastructure.Services;

public sealed class MetaGraphApiSender : IMetaChannelSender
{
    private const string GraphApiBase = "https://graph.facebook.com/v21.0";
    private readonly IHttpClientFactory _httpFactory;
    private readonly ILogger<MetaGraphApiSender> _logger;

    public MetaGraphApiSender(IHttpClientFactory httpFactory, ILogger<MetaGraphApiSender> logger)
    {
        _httpFactory = httpFactory;
        _logger = logger;
    }

    public async Task<(bool Success, string? Error)> SendTextAsync(
        ChannelConnection connection,
        string recipientId,
        string text,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(connection.AccessToken))
            return (false, "Channel access token is not configured.");

        var parts = MetaWebhookParser.FormatAndSplitReply(connection.Channel, text);
        if (parts.Count == 0)
            return (true, null);

        var client = _httpFactory.CreateClient("MetaGraphClient");
        var endpoint = $"{GraphApiBase}/{Uri.EscapeDataString(connection.ExternalAccountId)}/messages";

        foreach (var part in parts)
        {
            object payload = connection.Channel switch
            {
                ConversationChannel.WhatsApp => new
                {
                    messaging_product = "whatsapp",
                    recipient_type = "individual",
                    to = recipientId,
                    type = "text",
                    text = new { preview_url = false, body = part }
                },
                ConversationChannel.Instagram => new
                {
                    recipient = new { id = recipientId },
                    message = new { text = part }
                },
                _ => throw new NotSupportedException($"Unsupported outbound channel: {connection.Channel}")
            };

            using var req = new HttpRequestMessage(HttpMethod.Post, endpoint);
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", connection.AccessToken);
            req.Content = JsonContent.Create(payload);

            using var resp = await client.SendAsync(req, ct);
            if (!resp.IsSuccessStatusCode)
            {
                var rawErr = await resp.Content.ReadAsStringAsync(ct);
                var cleanErr = ExtractGraphError(rawErr, (int)resp.StatusCode);
                _logger.LogWarning("Meta Graph API send failed for connection {ConnectionId} ({Channel}): {Error}",
                    connection.Id, connection.Channel, cleanErr);
                return (false, cleanErr);
            }
        }

        return (true, null);
    }

    public async Task<ChannelTestResultDto> VerifyConnectionAsync(ChannelConnection connection, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(connection.AccessToken) || string.IsNullOrWhiteSpace(connection.ExternalAccountId))
            return new ChannelTestResultDto(false, "External account ID and access token are required.");

        try
        {
            var client = _httpFactory.CreateClient("MetaGraphClient");
            var fields = connection.Channel == ConversationChannel.WhatsApp
                ? "id,display_phone_number,verified_name"
                : "id,username,name";

            using var req = new HttpRequestMessage(
                HttpMethod.Get,
                $"{GraphApiBase}/{Uri.EscapeDataString(connection.ExternalAccountId)}?fields={fields}");
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", connection.AccessToken);

            using var resp = await client.SendAsync(req, ct);
            var body = await resp.Content.ReadAsStringAsync(ct);
            if (!resp.IsSuccessStatusCode)
                return new ChannelTestResultDto(false, ExtractGraphError(body, (int)resp.StatusCode));

            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            var name = root.TryGetProperty("verified_name", out var vn) ? vn.GetString()
                : root.TryGetProperty("username", out var un) ? $"@{un.GetString()}"
                : root.TryGetProperty("name", out var nm) ? nm.GetString()
                : root.TryGetProperty("display_phone_number", out var dp) ? dp.GetString()
                : connection.ExternalAccountId;

            return new ChannelTestResultDto(true, "Connected to Meta Graph API.", name);
        }
        catch (Exception ex)
        {
            return new ChannelTestResultDto(false, ex.Message);
        }
    }

    private static string ExtractGraphError(string rawJson, int statusCode)
    {
        try
        {
            using var doc = JsonDocument.Parse(rawJson);
            if (doc.RootElement.TryGetProperty("error", out var err) &&
                err.TryGetProperty("message", out var msgProp))
            {
                return $"Meta API ({statusCode}): {msgProp.GetString()}";
            }
        }
        catch
        {
            // Ignore parse errors
        }

        return $"Meta API returned HTTP {statusCode}.";
    }
}
