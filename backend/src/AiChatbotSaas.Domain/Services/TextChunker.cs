using System.Text;
using System.Text.RegularExpressions;

namespace AiChatbotSaas.Domain.Services;

public static partial class TextChunker
{
    /// <summary>
    /// Splits clean text into overlapping segments balanced for CPU embeddings (~450 tokens / ~1800 chars).
    /// Prefers breaking along paragraph/sentence boundaries instead of mid-word.
    /// </summary>
    public static IReadOnlyList<string> SplitIntoChunks(
        string? rawText,
        int maxChunkChars = 1600,
        int overlapChars = 220)
    {
        if (string.IsNullOrWhiteSpace(rawText))
            return Array.Empty<string>();

        maxChunkChars = Math.Clamp(maxChunkChars, 300, 4000);
        overlapChars = Math.Clamp(overlapChars, 0, maxChunkChars / 2);

        var normalized = NormalizeWhitespace(rawText);
        if (normalized.Length <= maxChunkChars)
            return new[] { normalized };

        var paragraphs = normalized.Split("\n\n", StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var chunks = new List<string>();
        var current = new StringBuilder();

        foreach (var para in paragraphs)
        {
            if (para.Length > maxChunkChars)
            {
                if (current.Length > 0)
                {
                    chunks.Add(current.ToString().Trim());
                    current.Clear();
                }

                foreach (var sub in SplitLargeParagraph(para, maxChunkChars, overlapChars))
                    chunks.Add(sub);

                continue;
            }

            if (current.Length > 0 && current.Length + para.Length + 2 > maxChunkChars)
            {
                var finished = current.ToString().Trim();
                chunks.Add(finished);

                current.Clear();
                if (overlapChars > 0 && finished.Length > overlapChars)
                {
                    var tailStart = FindWordBoundary(finished, finished.Length - overlapChars);
                    var tail = finished[tailStart..].Trim();
                    if (!string.IsNullOrEmpty(tail))
                    {
                        current.Append(tail).Append("\n\n");
                    }
                }
            }

            if (current.Length > 0)
                current.Append("\n\n");
            current.Append(para);
        }

        if (current.Length > 0)
            chunks.Add(current.ToString().Trim());

        return chunks.Where(c => c.Length >= 20).ToList();
    }

    public static int EstimateTokens(string text)
        => string.IsNullOrEmpty(text) ? 0 : Math.Max(1, (text.Length + 3) / 4);

    private static IEnumerable<string> SplitLargeParagraph(string para, int maxChunkChars, int overlapChars)
    {
        var idx = 0;
        while (idx < para.Length)
        {
            var len = Math.Min(maxChunkChars, para.Length - idx);
            var end = idx + len;

            if (end < para.Length)
            {
                var sentenceBreak = para.LastIndexOfAny(['.', '!', '?', '؟', '\n'], end - 1, Math.Min(len, 350));
                if (sentenceBreak > idx + maxChunkChars / 2)
                {
                    end = sentenceBreak + 1;
                }
                else
                {
                    var spaceBreak = para.LastIndexOf(' ', end - 1, Math.Min(len, 200));
                    if (spaceBreak > idx + maxChunkChars / 2)
                        end = spaceBreak;
                }
            }

            var piece = para[idx..end].Trim();
            if (!string.IsNullOrEmpty(piece))
                yield return piece;

            if (end >= para.Length)
                break;

            idx = Math.Max(idx + 1, end - overlapChars);
            idx = FindWordBoundary(para, idx);
        }
    }

    private static int FindWordBoundary(string text, int index)
    {
        if (index <= 0 || index >= text.Length) return Math.Clamp(index, 0, text.Length);
        var nextSpace = text.IndexOf(' ', index);
        return nextSpace > 0 && nextSpace - index < 32 ? nextSpace + 1 : index;
    }

    private static string NormalizeWhitespace(string input)
    {
        var clean = input.Replace("\r\n", "\n").Replace('\r', '\n');
        clean = HorizontalSpaceRegex().Replace(clean, " ");
        clean = MultiNewlineRegex().Replace(clean, "\n\n");
        return clean.Trim();
    }

    [GeneratedRegex(@"[ \t\f\v]+")]
    private static partial Regex HorizontalSpaceRegex();

    [GeneratedRegex(@"\n{3,}")]
    private static partial Regex MultiNewlineRegex();
}
