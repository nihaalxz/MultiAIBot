using System.Text.Json;
using AiChatbotSaas.Application.DTOs;

namespace AiChatbotSaas.Application.Services;

public static class WidgetDesignSerializer
{
    private static readonly JsonSerializerOptions WebJson = new(JsonSerializerDefaults.Web);

    private static readonly HashSet<string> AllowedFonts = new(StringComparer.OrdinalIgnoreCase)
    {
        "system", "Inter", "Poppins", "Plus Jakarta Sans", "DM Sans",
        "Outfit", "Playfair Display", "Lora", "Cairo", "Tajawal", "custom"
    };

    public static BotWidgetDesignDto Parse(string? json)
    {
        if (string.IsNullOrWhiteSpace(json) || json.Trim() == "{}")
            return new BotWidgetDesignDto();

        try
        {
            var parsed = JsonSerializer.Deserialize<BotWidgetDesignDto>(json, WebJson);
            return parsed == null ? new BotWidgetDesignDto() : Normalize(parsed);
        }
        catch
        {
            return new BotWidgetDesignDto();
        }
    }

    public static string Serialize(BotWidgetDesignDto design)
        => JsonSerializer.Serialize(Normalize(design), WebJson);

    public static BotWidgetDesignDto Normalize(BotWidgetDesignDto d)
    {
        static string? CleanText(string? value, int maxLen)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            var t = value.Trim();
            return t[..Math.Min(maxLen, t.Length)];
        }

        var font = string.IsNullOrWhiteSpace(d.FontFamily) ? "system" : d.FontFamily.Trim();
        if (!AllowedFonts.Contains(font)) font = "system";

        var angle = d.GradientAngle is 45 or 90 or 135 or 180 ? d.GradientAngle : 135;

        return new BotWidgetDesignDto(
            MascotType: d.MascotType is "icon" or "custom" or "robot" or "spark" or "owl" or "fox" ? d.MascotType : "icon",
            LauncherAnimation: d.LauncherAnimation is "none" or "float" or "pulse" or "wiggle" ? d.LauncherAnimation : "float",
            LauncherShape: d.LauncherShape is "circle" or "rounded" or "pill" ? d.LauncherShape : "circle",
            LauncherSize: d.LauncherSize is "sm" or "md" or "lg" ? d.LauncherSize : "md",
            LauncherText: CleanText(d.LauncherText, 28),
            GreetingBadge: CleanText(d.GreetingBadge, 80),
            PanelStyle: d.PanelStyle is "modern" or "dark" or "glass" or "whatsapp" or "instagram" or "imessage" ? d.PanelStyle : "modern",
            HeaderStyle: d.HeaderStyle is "solid" or "gradient" ? d.HeaderStyle : "gradient",
            AccentColor: CleanText(d.AccentColor, 24) ?? "#0ea5e9",
            BorderRadius: Math.Clamp(d.BorderRadius == 0 ? 18 : d.BorderRadius, 8, 28),
            ShowPoweredBy: d.ShowPoweredBy,
            FontFamily: font,
            CustomFontName: CleanText(d.CustomFontName, 60),
            FontSize: d.FontSize is "sm" or "md" or "lg" ? d.FontSize : "md",
            GradientAngle: angle,
            BubbleStyle: d.BubbleStyle is "rounded" or "pill" or "sharp" ? d.BubbleStyle : "rounded",
            ChatWallpaper: d.ChatWallpaper is "clean" or "dots" or "mesh" or "gradient" ? d.ChatWallpaper : "clean",
            PanelWidth: d.PanelWidth is "compact" or "standard" or "wide" ? d.PanelWidth : "standard",
            HeaderSubtitle: CleanText(d.HeaderSubtitle, 60),
            InputPlaceholder: CleanText(d.InputPlaceholder, 60),
            PoweredByText: CleanText(d.PoweredByText, 40),
            ShowCitations: d.ShowCitations,
            ShowFeedback: d.ShowFeedback,
            OffsetX: Math.Clamp(d.OffsetX, 0, 320),
            OffsetY: Math.Clamp(d.OffsetY, 0, 320),
            CustomX: Math.Clamp(double.IsNaN(d.CustomX) ? 92 : d.CustomX, 0, 100),
            CustomY: Math.Clamp(double.IsNaN(d.CustomY) ? 88 : d.CustomY, 0, 100));
    }
}
