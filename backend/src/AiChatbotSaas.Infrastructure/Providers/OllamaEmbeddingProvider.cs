using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using AiChatbotSaas.Application.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AiChatbotSaas.Infrastructure.Providers;

public sealed class OllamaEmbeddingProvider : IEmbeddingProvider
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<OllamaEmbeddingProvider> _logger;

    public OllamaEmbeddingProvider(
        IHttpClientFactory httpClientFactory,
        IConfiguration config,
        ILogger<OllamaEmbeddingProvider> logger)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
        _logger = logger;
    }

    public async Task<float[]?> EmbedAsync(
        string text,
        string? modelOverride = null,
        string? baseUrlOverride = null,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(text))
            return null;

        var baseUrl = (!string.IsNullOrWhiteSpace(baseUrlOverride)
            ? baseUrlOverride
            : _config["Ai:Ollama:BaseUrl"] ?? "http://localhost:11434").TrimEnd('/');

        var model = !string.IsNullOrWhiteSpace(modelOverride)
            ? modelOverride.Trim()
            : _config["Ai:Ollama:EmbeddingModel"] ?? "nomic-embed-text";

        try
        {
            var client = _httpClientFactory.CreateClient("AiClient");
            client.Timeout = TimeSpan.FromSeconds(45);
            var apiKey = _config["Ai:Ollama:ApiKey"];
            if (!string.IsNullOrWhiteSpace(apiKey))
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

            // Ollama >= 0.2 supports /api/embed with input string
            using var resp = await client.PostAsJsonAsync($"{baseUrl}/api/embed", new
            {
                model,
                input = text.Trim()
            }, ct);

            if (resp.IsSuccessStatusCode)
            {
                using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync(ct));
                if (doc.RootElement.TryGetProperty("embeddings", out var arr) && arr.GetArrayLength() > 0)
                {
                    var vec = arr[0];
                    var result = new float[vec.GetArrayLength()];
                    var idx = 0;
                    foreach (var el in vec.EnumerateArray())
                        result[idx++] = el.GetSingle();
                    return result;
                }
            }

            // Fallback to legacy /api/embeddings
            using var legacyResp = await client.PostAsJsonAsync($"{baseUrl}/api/embeddings", new
            {
                model,
                prompt = text.Trim()
            }, ct);

            if (legacyResp.IsSuccessStatusCode)
            {
                using var doc = JsonDocument.Parse(await legacyResp.Content.ReadAsStringAsync(ct));
                if (doc.RootElement.TryGetProperty("embedding", out var vec))
                {
                    var result = new float[vec.GetArrayLength()];
                    var idx = 0;
                    foreach (var el in vec.EnumerateArray())
                        result[idx++] = el.GetSingle();
                    return result;
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Ollama embedding failed for model {Model} at {BaseUrl}", model, baseUrl);
        }

        return null;
    }
}
