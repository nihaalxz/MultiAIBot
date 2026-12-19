using System.Net.Http.Headers;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using AiChatbotSaas.Application.Interfaces;
using AiChatbotSaas.Domain.Enums;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace AiChatbotSaas.Infrastructure.Providers;

/// <summary>
/// Supports any OpenAI-compatible SSE endpoint (OpenAI, Gemini OpenAI compat, Groq, DeepSeek, or RunPod GPU vLLM).
/// Enables 1-toggle migration from local KVM4 Ollama to paid cloud API or GPU VPS later.
/// </summary>
public sealed class OpenAiCompatibleChatProvider : IChatCompletionProvider
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly ILogger<OpenAiCompatibleChatProvider> _logger;

    public OpenAiCompatibleChatProvider(
        IHttpClientFactory httpClientFactory,
        IConfiguration config,
        ILogger<OpenAiCompatibleChatProvider> logger)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
        _logger = logger;
    }

    public async IAsyncEnumerable<string> StreamChatAsync(
        ChatCompletionRequest request,
        [EnumeratorCancellation] CancellationToken ct = default)
    {
        var baseUrl = (!string.IsNullOrWhiteSpace(request.BaseUrlOverride)
            ? request.BaseUrlOverride
            : _config["Ai:OpenAiCompatible:BaseUrl"] ?? "https://api.openai.com/v1").TrimEnd('/');

        var apiKey = !string.IsNullOrWhiteSpace(request.ApiKeyOverride)
            ? request.ApiKeyOverride
            : _config["Ai:OpenAiCompatible:ApiKey"];

        if (string.IsNullOrWhiteSpace(apiKey))
            throw new InvalidOperationException("OpenAI-compatible API key is not configured for this bot or globally.");

        var messages = new List<object>
        {
            new { role = "system", content = request.SystemPrompt }
        };
        foreach (var turn in request.History)
            messages.Add(new { role = turn.Role, content = turn.Content });
        messages.Add(new { role = "user", content = request.UserMessage });

        var payload = JsonSerializer.Serialize(new
        {
            model = string.IsNullOrWhiteSpace(request.Model) ? "gpt-4o-mini" : request.Model.Trim(),
            messages,
            stream = true,
            temperature = Math.Clamp(request.Temperature, 0.0, 1.0)
        });

        var client = _httpClientFactory.CreateClient("AiClient");
        client.Timeout = TimeSpan.FromSeconds(120);

        using var httpReq = new HttpRequestMessage(HttpMethod.Post, $"{baseUrl}/chat/completions")
        {
            Content = new StringContent(payload, Encoding.UTF8, "application/json")
        };
        httpReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        using var resp = await client.SendAsync(httpReq, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!resp.IsSuccessStatusCode)
        {
            var errBody = await resp.Content.ReadAsStringAsync(ct);
            _logger.LogWarning("OpenAiCompatible provider error {Status} from {Url} for model {Model}: {Body}",
                (int)resp.StatusCode, baseUrl, request.Model, errBody);
            throw new HttpRequestException($"Provider returned {(int)resp.StatusCode}: {errBody}");
        }

        await using var stream = await resp.Content.ReadAsStreamAsync(ct);
        using var reader = new StreamReader(stream);

        while (!reader.EndOfStream && !ct.IsCancellationRequested)
        {
            var line = await reader.ReadLineAsync(ct);
            if (string.IsNullOrWhiteSpace(line) || !line.StartsWith("data:", StringComparison.Ordinal))
                continue;

            var data = line["data:".Length..].Trim();
            if (data == "[DONE]")
                yield break;

            string? token = null;
            try
            {
                using var doc = JsonDocument.Parse(data);
                if (doc.RootElement.TryGetProperty("choices", out var choices) && choices.GetArrayLength() > 0)
                {
                    var delta = choices[0].GetProperty("delta");
                    if (delta.TryGetProperty("content", out var content))
                        token = content.GetString();
                }
            }
            catch
            {
                continue;
            }

            if (!string.IsNullOrEmpty(token))
                yield return token;
        }
    }

    public Task<bool> IsHealthyAsync(string? baseUrlOverride = null, CancellationToken ct = default)
        => Task.FromResult(!string.IsNullOrWhiteSpace(_config["Ai:OpenAiCompatible:ApiKey"]));
}

public sealed class ChatProviderRouter : IChatProviderRouter
{
    private readonly OllamaChatProvider _ollama;
    private readonly OpenAiCompatibleChatProvider _openAi;

    public ChatProviderRouter(OllamaChatProvider ollama, OpenAiCompatibleChatProvider openAi)
    {
        _ollama = ollama;
        _openAi = openAi;
    }

    public IChatCompletionProvider Resolve(ChatModelProvider provider)
        => provider == ChatModelProvider.OpenAiCompatible ? _openAi : _ollama;
}
