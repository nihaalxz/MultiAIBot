namespace AiChatbotSaas.Domain.Services;

public static class OriginAllowlistMatcher
{
    /// <summary>
    /// Validates request Origin/Referer against a comma-separated tenant allowlist (hostnames or wildcards like *.domain.com).
    /// Supports '*' to allow any origin explicitly when configured.
    /// </summary>
    public static bool IsOriginAllowed(string? allowedOriginsCsv, string? requestOriginOrReferer)
    {
        if (string.IsNullOrWhiteSpace(allowedOriginsCsv))
            return false;

        var rules = allowedOriginsCsv
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Select(NormalizeRule)
            .Where(r => !string.IsNullOrEmpty(r))
            .ToArray();

        if (rules.Length == 0)
            return false;

        if (rules.Contains("*"))
            return true;

        if (string.IsNullOrWhiteSpace(requestOriginOrReferer))
            return false;

        if (!Uri.TryCreate(requestOriginOrReferer, UriKind.Absolute, out var uri))
        {
            if (!Uri.TryCreate($"https://{requestOriginOrReferer}", UriKind.Absolute, out uri))
                return false;
        }

        var host = uri.Host.ToLowerInvariant();
        foreach (var rule in rules)
        {
            if (rule == host)
                return true;

            if (rule.StartsWith("*.", StringComparison.Ordinal))
            {
                var suffix = rule[1..]; // ".domain.com"
                if (host.EndsWith(suffix, StringComparison.Ordinal) && host.Length > suffix.Length)
                    return true;
            }
        }

        return false;
    }

    private static string NormalizeRule(string raw)
    {
        var trimmed = raw.Trim().ToLowerInvariant();
        if (trimmed == "*") return "*";
        if (trimmed.StartsWith("http://") || trimmed.StartsWith("https://"))
        {
            return Uri.TryCreate(trimmed, UriKind.Absolute, out var u) ? u.Host.ToLowerInvariant() : string.Empty;
        }
        return trimmed.TrimEnd('/');
    }
}
