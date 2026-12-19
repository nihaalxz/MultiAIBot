using System.Net.Http.Headers;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using AiChatbotSaas.Application.Interfaces;
using Microsoft.Extensions.Configuration;

namespace AiChatbotSaas.Infrastructure.Providers;

public sealed class OllamaChatProvider : IChatCompletionProvider
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;

    public OllamaChatProvider(IHttpClientFactory httpClientFactory, IConfiguration config)
    {
        _httpClientFactory = httpClientFactory;
        _config = config;
    }

    private string ResolveBaseUrl(string? overrideUrl)
        => (!string.IsNullOrWhiteSpace(overrideUrl)
            ? overrideUrl
            : _config["Ai:Ollama:BaseUrl"] ?? "http://localhost:11434").TrimEnd('/');

    public async IAsyncEnumerable<string> StreamChatAsync(
        ChatCompletionRequest request,
        [EnumeratorCancellation] CancellationToken ct = default)
    {
        var baseUrl = ResolveBaseUrl(request.BaseUrlOverride);
        var model = string.IsNullOrWhiteSpace(request.Model)
            ? (_config["Ai:Ollama:ChatModel"] ?? "llama3.2")
            : request.Model.Trim();

        var messages = new List<object>
        {
            new { role = "system", content = request.SystemPrompt }
        };

        foreach (var turn in request.History)
            messages.Add(new { role = turn.Role, content = turn.Content });

        messages.Add(new { role = "user", content = request.UserMessage });

        var payload = JsonSerializer.Serialize(new
        {
            model,
            messages,
            stream = true,
            options = new
            {
                num_ctx = Math.Clamp(request.NumCtx, 1024, 8192),
                num_predict = 512,
                repeat_penalty = 1.15,
                temperature = Math.Clamp(request.Temperature, 0.0, 1.0)
            }
        });

        var client = _httpClientFactory.CreateClient("AiClient");
        var timeoutSec = int.TryParse(_config["Ai:Ollama:TimeoutSeconds"], out var t) && t > 0 ? t : 180;
        client.Timeout = TimeSpan.FromSeconds(timeoutSec);

        using var httpReq = new HttpRequestMessage(HttpMethod.Post, $"{baseUrl}/api/chat")
        {
            Content = new StringContent(payload, Encoding.UTF8, "application/json")
        };

        var apiKey = !string.IsNullOrWhiteSpace(request.ApiKeyOverride)
            ? request.ApiKeyOverride
            : _config["Ai:Ollama:ApiKey"];
        if (!string.IsNullOrWhiteSpace(apiKey))
            httpReq.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        using var resp = await client.SendAsync(httpReq, HttpCompletionOption.ResponseHeadersRead, ct);
        resp.EnsureSuccessStatusCode();

        await using var stream = await resp.Content.ReadAsStreamAsync(ct);
        using var reader = new StreamReader(stream);

        while (!reader.EndOfStream && !ct.IsCancellationRequested)
        {
            var line = await reader.ReadLineAsync(ct);
            if (string.IsNullOrWhiteSpace(line))
                continue;

            string? chunkText = null;
            bool done = false;
            try
            {
                using var doc = JsonDocument.Parse(line);
                if (doc.RootElement.TryGetProperty("message", out var msg) &&
                    msg.TryGetProperty("content", out var content))
                {
                    chunkText = content.GetString();
                }
                if (doc.RootElement.TryGetProperty("done", out var doneEl) && doneEl.GetBoolean())
                {
                    done = true;
                }
            }
            catch
            {
                continue;
            }

            if (!string.IsNullOrEmpty(chunkText))
                yield return chunkText;

            if (done)
                yield break;
        }
    }

    public async Task<bool> IsHealthyAsync(string? baseUrlOverride = null, CancellationToken ct = default)
    {
        try
        {
            var client = _httpClientFactory.CreateClient("AiClient");
            client.Timeout = TimeSpan.FromSeconds(5);
            var resp = await client.GetAsync($"{ResolveBaseUrl(baseUrlOverride)}/api/tags", ct);
            return resp.IsSuccessStatusCode;
        }
        catch
        {
            return false;
        }
    }

    public async Task<IReadOnlyList<string>> ListModelsAsync(string? baseUrlOverride = null, CancellationToken ct = default)
    {
        try
        {
            var client = _httpClientFactory.CreateClient("AiClient");
            client.Timeout = TimeSpan.FromSeconds(5);
            var resp = await client.GetAsync($"{ResolveBaseUrl(baseUrlOverride)}/api/tags", ct);
            if (!resp.IsSuccessStatusCode)
                return Array.Empty<string>();

            using var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync(ct));
            if (!doc.RootElement.TryGetProperty("models", out var modelsEl) || modelsEl.ValueKind != JsonValueKind.Array)
                return Array.Empty<string>();

            var list = new List<string>();
            foreach (var item in modelsEl.EnumerateArray())
            {
                if (item.TryGetProperty("name", out var nameEl))
                {
                    var name = nameEl.GetString();
                    if (!string.IsNullOrWhiteSpace(name))
                        list.Add(name.Trim());
                }
            }
            return list;
        }
        catch
        {
            return Array.Empty<string>();
        }
    }
}
