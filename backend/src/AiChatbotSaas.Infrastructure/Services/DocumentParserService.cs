using System.Text;
using AiChatbotSaas.Application.Interfaces;
using UglyToad.PdfPig;

namespace AiChatbotSaas.Infrastructure.Services;

public sealed class DocumentParserService : IDocumentParser
{
    public async Task<string> ExtractTextAsync(Stream stream, string fileName, CancellationToken ct = default)
    {
        var ext = Path.GetExtension(fileName).ToLowerInvariant();
        if (ext == ".pdf")
        {
            using var ms = new MemoryStream();
            await stream.CopyToAsync(ms, ct);
            ms.Position = 0;

            var sb = new StringBuilder();
            using var pdf = PdfDocument.Open(ms);
            foreach (var page in pdf.GetPages())
            {
                ct.ThrowIfCancellationRequested();
                if (!string.IsNullOrWhiteSpace(page.Text))
                    sb.AppendLine(page.Text).AppendLine();
            }
            return sb.ToString().Trim();
        }

        if (ext is ".txt" or ".md" or ".csv" or ".json" or ".html" or ".htm")
        {
            using var reader = new StreamReader(stream, Encoding.UTF8, detectEncodingFromByteOrderMarks: true, leaveOpen: true);
            return (await reader.ReadToEndAsync(ct)).Trim();
        }

        throw new NotSupportedException($"File extension '{ext}' is not supported. Supported formats: .pdf, .txt, .md, .csv, .json");
    }
}
