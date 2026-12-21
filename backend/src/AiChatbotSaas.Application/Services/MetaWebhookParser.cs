using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using AiChatbotSaas.Domain.Enums;

namespace AiChatbotSaas.Application.Services;

public sealed record ParsedMetaInboundMessage(
    ConversationChannel Channel,
    string ExternalAccountId,
    string SenderId,
    string? SenderName,
    string MessageId,
    string Text);

/// <summary>
/// Pure parser and validator for Meta Graph API (WhatsApp Cloud API &amp; Instagram Messaging) webhooks.
/// </summary>
public static partial class MetaWebhookParser
{
    public static bool VerifySignature(string rawBody, string? signatureHeader, string? appSecret)
    {
        if (string.IsNullOrWhiteSpace(appSecret))
            return true;

        if (string.IsNullOrWhiteSpace(signatureHeader) ||
            !signatureHeader.StartsWith("sha256=", StringComparison.OrdinalIgnoreCase))
            return false;

        var providedHex = signatureHeader[7..].Trim();
        byte[] providedBytes;
        try
        {
            providedBytes = Convert.FromHexString(providedHex);
        }
        catch (FormatException)
        {
            return false;
        }

        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(appSecret));
        var computedBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(rawBody));
        return CryptographicOperations.FixedTimeEquals(computedBytes, providedBytes);
    }

    public static IReadOnlyList<ParsedMetaInboundMessage> ParseInboundEvents(string rawJson)
    {
        if (string.IsNullOrWhiteSpace(rawJson))
            return Array.Empty<ParsedMetaInboundMessage>();

        using var doc = JsonDocument.Parse(rawJson);
        var root = doc.RootElement;

        var objType = root.TryGetProperty("object", out var objProp) ? objProp.GetString() : null;
        if (!root.TryGetProperty("entry", out var entries) || entries.ValueKind != JsonValueKind.Array)
            return Array.Empty<ParsedMetaInboundMessage>();

        var results = new List<ParsedMetaInboundMessage>();

        if (string.Equals(objType, "whatsapp_business_account", StringComparison.OrdinalIgnoreCase))
        {
            ParseWhatsAppEntries(entries, results);
        }
        else if (string.Equals(objType, "instagram", StringComparison.OrdinalIgnoreCase) ||
                 string.Equals(objType, "page", StringComparison.OrdinalIgnoreCase))
        {
            ParseInstagramEntries(entries, results);
        }

        return results;
    }

    private static void ParseWhatsAppEntries(JsonElement entries, List<ParsedMetaInboundMessage> results)
    {
        foreach (var entry in entries.EnumerateArray())
        {
            if (!entry.TryGetProperty("changes", out var changes) || changes.ValueKind != JsonValueKind.Array)
                continue;

            foreach (var change in changes.EnumerateArray())
            {
                if (!change.TryGetProperty("value", out var value) || value.ValueKind != JsonValueKind.Object)
                    continue;

                var phoneNumberId = value.TryGetProperty("metadata", out var meta) &&
                                    meta.TryGetProperty("phone_number_id", out var pId)
                    ? pId.GetString()
                    : null;

                if (string.IsNullOrWhiteSpace(phoneNumberId))
                    continue;

                var contactNames = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                if (value.TryGetProperty("contacts", out var contacts) && contacts.ValueKind == JsonValueKind.Array)
                {
                    foreach (var contact in contacts.EnumerateArray())
                    {
                        var waId = contact.TryGetProperty("wa_id", out var wId) ? wId.GetString() : null;
                        var name = contact.TryGetProperty("profile", out var prof) &&
                                   prof.TryGetProperty("name", out var nProp)
                            ? nProp.GetString()
                            : null;
                        if (!string.IsNullOrWhiteSpace(waId) && !string.IsNullOrWhiteSpace(name))
                            contactNames[waId] = name.Trim();
                    }
                }

                if (!value.TryGetProperty("messages", out var messages) || messages.ValueKind != JsonValueKind.Array)
                    continue;

                foreach (var msg in messages.EnumerateArray())
                {
                    var from = msg.TryGetProperty("from", out var fromProp) ? fromProp.GetString() : null;
                    var msgId = msg.TryGetProperty("id", out var idProp) ? idProp.GetString() : null;
                    var msgType = msg.TryGetProperty("type", out var typeProp) ? typeProp.GetString() : null;
                    if (string.IsNullOrWhiteSpace(from) || string.IsNullOrWhiteSpace(msgId))
                        continue;

                    string? text = msgType switch
                    {
                        "text" when msg.TryGetProperty("text", out var tObj) && tObj.TryGetProperty("body", out var body)
                            => body.GetString(),
                        "button" when msg.TryGetProperty("button", out var bObj) && bObj.TryGetProperty("text", out var bText)
                            => bText.GetString(),
                        "interactive" => ExtractWhatsAppInteractiveText(msg),
                        _ => null
                    };

                    if (string.IsNullOrWhiteSpace(text))
                        continue;

                    contactNames.TryGetValue(from, out var senderName);
                    results.Add(new ParsedMetaInboundMessage(
                        ConversationChannel.WhatsApp,
                        phoneNumberId.Trim(),
                        from.Trim(),
                        senderName,
                        msgId.Trim(),
                        text.Trim()));
                }
            }
        }
    }

    private static string? ExtractWhatsAppInteractiveText(JsonElement msg)
    {
        if (!msg.TryGetProperty("interactive", out var inter))
            return null;

        if (inter.TryGetProperty("button_reply", out var btn) && btn.TryGetProperty("title", out var bTitle))
            return bTitle.GetString();

        if (inter.TryGetProperty("list_reply", out var list) && list.TryGetProperty("title", out var lTitle))
            return lTitle.GetString();

        return null;
    }

    private static void ParseInstagramEntries(JsonElement entries, List<ParsedMetaInboundMessage> results)
    {
        foreach (var entry in entries.EnumerateArray())
        {
            var entryAccountId = entry.TryGetProperty("id", out var idProp) ? idProp.GetString() : null;
            if (!entry.TryGetProperty("messaging", out var messaging) || messaging.ValueKind != JsonValueKind.Array)
                continue;

            foreach (var evt in messaging.EnumerateArray())
            {
                var senderId = evt.TryGetProperty("sender", out var sObj) && sObj.TryGetProperty("id", out var sId)
                    ? sId.GetString()
                    : null;
                var recipientId = evt.TryGetProperty("recipient", out var rObj) && rObj.TryGetProperty("id", out var rId)
                    ? rId.GetString()
                    : entryAccountId;

                var accountId = !string.IsNullOrWhiteSpace(recipientId) ? recipientId : entryAccountId;
                if (string.IsNullOrWhiteSpace(accountId) || string.IsNullOrWhiteSpace(senderId))
                    continue;

                // Never process echo messages sent by our own account
                if (string.Equals(senderId, accountId, StringComparison.OrdinalIgnoreCase))
                    continue;

                string? mid = null;
                string? text = null;

                if (evt.TryGetProperty("message", out var msgObj) && msgObj.ValueKind == JsonValueKind.Object)
                {
                    if (msgObj.TryGetProperty("is_echo", out var echoProp) && echoProp.ValueKind == JsonValueKind.True)
                        continue;

                    mid = msgObj.TryGetProperty("mid", out var mProp) ? mProp.GetString() : null;
                    text = msgObj.TryGetProperty("text", out var tProp) ? tProp.GetString() : null;
                }
                else if (evt.TryGetProperty("postback", out var postback) && postback.ValueKind == JsonValueKind.Object)
                {
                    mid = postback.TryGetProperty("mid", out var pMid) ? pMid.GetString() : $"pb_{senderId}_{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}";
                    text = postback.TryGetProperty("title", out var pTitle)
                        ? pTitle.GetString()
                        : postback.TryGetProperty("payload", out var pPayload) ? pPayload.GetString() : null;
                }

                if (string.IsNullOrWhiteSpace(text))
                    continue;

                results.Add(new ParsedMetaInboundMessage(
                    ConversationChannel.Instagram,
                    accountId.Trim(),
                    senderId.Trim(),
                    null,
                    string.IsNullOrWhiteSpace(mid) ? $"ig_{Guid.NewGuid():N}" : mid.Trim(),
                    text.Trim()));
            }
        }
    }

    public static IReadOnlyList<string> FormatAndSplitReply(ConversationChannel channel, string rawText)
    {
        if (string.IsNullOrWhiteSpace(rawText))
            return Array.Empty<string>();

        var formatted = channel switch
        {
            ConversationChannel.WhatsApp => BoldMarkdownRegex().Replace(rawText.Trim(), "*$1*"),
            ConversationChannel.Instagram => BoldMarkdownRegex().Replace(rawText.Trim(), "$1"),
            _ => rawText.Trim()
        };

        var maxLen = channel == ConversationChannel.Instagram ? 950 : 3900;
        if (formatted.Length <= maxLen)
            return new[] { formatted };

        var parts = new List<string>();
        var remaining = formatted.AsSpan();
        while (remaining.Length > 0)
        {
            if (remaining.Length <= maxLen)
            {
                parts.Add(remaining.ToString().Trim());
                break;
            }

            var slice = remaining[..maxLen];
            var splitIdx = slice.LastIndexOf('\n');
            if (splitIdx < maxLen / 2)
                splitIdx = slice.LastIndexOf(' ');
            if (splitIdx <= 0)
                splitIdx = maxLen;

            parts.Add(remaining[..splitIdx].ToString().Trim());
            remaining = remaining[splitIdx..].TrimStart();
        }

        return parts;
    }

    [GeneratedRegex(@"\*\*(.+?)\*\*", RegexOptions.Singleline)]
    private static partial Regex BoldMarkdownRegex();
}
