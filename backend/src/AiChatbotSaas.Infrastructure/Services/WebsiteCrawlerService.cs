using System.Net;
using System.Text;
using System.Xml.Linq;
using AiChatbotSaas.Application.Interfaces;
using HtmlAgilityPack;
using Microsoft.Extensions.Logging;

namespace AiChatbotSaas.Infrastructure.Services;

public sealed class WebsiteCrawlerService : IWebsiteCrawler
{
    private static readonly string[] IgnoredTags = ["script", "style", "noscript", "svg", "nav", "footer", "header", "aside", "form"];
    private static readonly string[] IgnoredExtensions = [".pdf", ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg", ".css", ".js", ".zip", ".mp4", ".woff", ".woff2"];

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<WebsiteCrawlerService> _logger;

    public WebsiteCrawlerService(IHttpClientFactory httpClientFactory, ILogger<WebsiteCrawlerService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
    }

    public async Task<IReadOnlyList<CrawledPage>> CrawlAsync(string rootUrl, int maxPages, CancellationToken ct = default)
    {
        maxPages = Math.Clamp(maxPages, 1, 100);

        if (!Uri.TryCreate(rootUrl.Trim(), UriKind.Absolute, out var rootUri))
            throw new ArgumentException("Invalid website URL.", nameof(rootUrl));

        var client = _httpClientFactory.CreateClient("CrawlerClient");
        client.Timeout = TimeSpan.FromSeconds(15);
        client.DefaultRequestHeaders.UserAgent.ParseAdd("TexasAiSupportBot-Crawler/1.0");

        var visited = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var queue = new Queue<Uri>();
        queue.Enqueue(NormalizeUri(rootUri));

        // Seed sitemap URLs if available for cleaner discovery
        await TryEnqueueSitemapUrlsAsync(client, rootUri, queue, maxPages, ct);

        var pages = new List<CrawledPage>();
        while (queue.Count > 0 && pages.Count < maxPages && !ct.IsCancellationRequested)
        {
            var current = queue.Dequeue();
            var normalized = NormalizeUri(current).AbsoluteUri;
            if (!visited.Add(normalized))
                continue;

            try
            {
                using var resp = await client.GetAsync(current, ct);
                if (!resp.IsSuccessStatusCode)
                    continue;

                var mediaType = resp.Content.Headers.ContentType?.MediaType ?? "";
                if (!mediaType.Contains("html", StringComparison.OrdinalIgnoreCase))
                    continue;

                var html = await resp.Content.ReadAsStringAsync(ct);
                var doc = new HtmlDocument();
                doc.LoadHtml(html);

                // Discover same-host internal links before stripping DOM
                var links = doc.DocumentNode.SelectNodes("//a[@href]");
                if (links != null)
                {
                    foreach (var link in links)
                    {
                        var href = link.GetAttributeValue("href", string.Empty).Trim();
                        if (string.IsNullOrEmpty(href) || href.StartsWith('#') || href.StartsWith("mailto:", StringComparison.OrdinalIgnoreCase) || href.StartsWith("tel:", StringComparison.OrdinalIgnoreCase))
                            continue;

                        if (Uri.TryCreate(current, href, out var nextUri) &&
                            string.Equals(nextUri.Host, rootUri.Host, StringComparison.OrdinalIgnoreCase) &&
                            (nextUri.Scheme == Uri.UriSchemeHttp || nextUri.Scheme == Uri.UriSchemeHttps) &&
                            !HasIgnoredExtension(nextUri.AbsolutePath))
                        {
                            var cleanNext = NormalizeUri(nextUri);
                            if (!visited.Contains(cleanNext.AbsoluteUri))
                                queue.Enqueue(cleanNext);
                        }
                    }
                }

                var title = WebUtility.HtmlDecode(doc.DocumentNode.SelectSingleNode("//title")?.InnerText?.Trim() ?? current.Host);
                var text = ExtractCleanText(doc);
                if (text.Length >= 40)
                {
                    pages.Add(new CrawledPage(normalized, title, text));
                }
            }
            catch (Exception ex)
            {
                _logger.LogDebug(ex, "Skipped crawling URL {Url}", normalized);
            }
        }

        return pages;
    }

    private static async Task TryEnqueueSitemapUrlsAsync(HttpClient client, Uri rootUri, Queue<Uri> queue, int maxPages, CancellationToken ct)
    {
        try
        {
            var sitemapUri = new Uri($"{rootUri.Scheme}://{rootUri.Authority}/sitemap.xml");
            using var resp = await client.GetAsync(sitemapUri, ct);
            if (!resp.IsSuccessStatusCode)
                return;

            var xml = await resp.Content.ReadAsStringAsync(ct);
            var xdoc = XDocument.Parse(xml);
            var locs = xdoc.Descendants().Where(e => e.Name.LocalName == "loc").Take(maxPages * 2);
            foreach (var loc in locs)
            {
                if (Uri.TryCreate(loc.Value.Trim(), UriKind.Absolute, out var u) &&
                    string.Equals(u.Host, rootUri.Host, StringComparison.OrdinalIgnoreCase) &&
                    !HasIgnoredExtension(u.AbsolutePath))
                {
                    queue.Enqueue(NormalizeUri(u));
                }
            }
        }
        catch
        {
            // Ignore missing/invalid sitemap gracefully
        }
    }

    private static string ExtractCleanText(HtmlDocument doc)
    {
        foreach (var tag in IgnoredTags)
        {
            var nodes = doc.DocumentNode.SelectNodes($"//{tag}");
            if (nodes != null)
            {
                foreach (var n in nodes.ToList())
                    n.Remove();
            }
        }

        var root = doc.DocumentNode.SelectSingleNode("//main")
                   ?? doc.DocumentNode.SelectSingleNode("//article")
                   ?? doc.DocumentNode.SelectSingleNode("//body")
                   ?? doc.DocumentNode;

        var sb = new StringBuilder();
        ExtractTextNodes(root, sb);
        var lines = sb.ToString()
            .Split('\n')
            .Select(l => l.Trim())
            .Where(l => l.Length > 0);
        return string.Join('\n', lines);
    }

    private static void ExtractTextNodes(HtmlNode node, StringBuilder sb)
    {
        if (node.NodeType == HtmlNodeType.Text)
        {
            var decoded = WebUtility.HtmlDecode(node.InnerText).Trim();
            if (!string.IsNullOrEmpty(decoded))
            {
                sb.Append(decoded).Append(' ');
            }
            return;
        }

        var isBlock = node.Name is "p" or "div" or "section" or "h1" or "h2" or "h3" or "h4" or "li" or "tr" or "br";
        foreach (var child in node.ChildNodes)
            ExtractTextNodes(child, sb);

        if (isBlock && sb.Length > 0 && sb[^1] != '\n')
            sb.Append('\n');
    }

    private static Uri NormalizeUri(Uri uri)
    {
        var builder = new UriBuilder(uri) { Fragment = string.Empty };
        return builder.Uri;
    }

    private static bool HasIgnoredExtension(string path)
        => IgnoredExtensions.Any(ext => path.EndsWith(ext, StringComparison.OrdinalIgnoreCase));
}
