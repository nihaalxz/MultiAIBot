using System.Text;
using System.Threading.RateLimiting;
using AiChatbotSaas.Domain.Entities;
using AiChatbotSaas.Domain.Enums;
using AiChatbotSaas.Infrastructure;
using AiChatbotSaas.Infrastructure.Data;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddInfrastructure(builder.Configuration);

// JWT Authentication
var jwtSecret = builder.Configuration["Jwt:Secret"] ?? "dev-super-secret-change-in-production-32chars-minimum!!";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "AiChatbotSaas";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "AiChatbotSaasUsers";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret))
        };
    });

builder.Services.AddAuthorization();

// CORS: Widget endpoints are checked per-tenant via BotConfig.AllowedOrigins; Admin portal uses configured origins
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .AllowAnyOrigin()
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// Rate limiter protecting KVM4 Ollama CPU per visitor IP without throttling other visitors
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("WidgetRateLimit", httpContext =>
    {
        var ip = httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(ip, _ => new FixedWindowRateLimiterOptions
        {
            Window = TimeSpan.FromMinutes(1),
            PermitLimit = 25,
            QueueLimit = 2,
            QueueProcessingOrder = QueueProcessingOrder.OldestFirst
        });
    });
});

var app = builder.Build();

// Initialize DB & seed default SuperAdmin workspace if empty
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AiChatbotDbContext>();
    if (db.Database.IsNpgsql())
    {
        await db.Database.EnsureCreatedAsync();
        await db.Database.ExecuteSqlRawAsync(
            "ALTER TABLE tenants ADD COLUMN IF NOT EXISTS \"MaxBots\" integer NOT NULL DEFAULT 3;");
        await db.Database.ExecuteSqlRawAsync(
            "ALTER TABLE bot_configs ADD COLUMN IF NOT EXISTS \"WidgetThemeJson\" text NOT NULL DEFAULT '{{}}';");
        await db.Database.ExecuteSqlRawAsync(
            "ALTER TABLE conversations ADD COLUMN IF NOT EXISTS \"Channel\" integer NOT NULL DEFAULT 0;");
        await db.Database.ExecuteSqlRawAsync(
            "ALTER TABLE conversations ADD COLUMN IF NOT EXISTS \"ExternalUserId\" character varying(160);");
        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS channel_connections (
                "Id" uuid PRIMARY KEY,
                "TenantId" uuid NOT NULL,
                "BotConfigId" uuid NOT NULL REFERENCES bot_configs("Id") ON DELETE CASCADE,
                "Channel" integer NOT NULL,
                "ExternalAccountId" character varying(160) NOT NULL,
                "DisplayHandle" character varying(160),
                "AccessToken" character varying(1024) NOT NULL,
                "VerifyToken" character varying(160) NOT NULL,
                "AppSecret" character varying(256),
                "IsActive" boolean NOT NULL DEFAULT true,
                "LastInboundAtUtc" timestamp with time zone,
                "LastError" character varying(1000),
                "CreatedAtUtc" timestamp with time zone NOT NULL,
                "UpdatedAtUtc" timestamp with time zone NOT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS ix_channel_connections_channel_account ON channel_connections ("Channel", "ExternalAccountId");
            CREATE INDEX IF NOT EXISTS ix_channel_connections_tenant_bot ON channel_connections ("TenantId", "BotConfigId", "Channel");
            """);
        await db.Database.ExecuteSqlRawAsync(
            "CREATE INDEX IF NOT EXISTS ix_knowledge_chunks_fts ON knowledge_chunks USING GIN (to_tsvector('english', \"Title\" || ' ' || \"Content\"));");
    }

    if (!await db.Tenants.AnyAsync())
    {
        var tenant = new Tenant
        {
            Name = "Texas Travels AI",
            Slug = "texas-travels-ai",
            PlanTier = "Enterprise",
            MonthlyMessageQuota = 100000,
            MaxKnowledgeSources = 500,
            MaxBots = 50
        };
        var admin = new User
        {
            TenantId = tenant.Id,
            FullName = "Platform Admin",
            Email = builder.Configuration["Seed:AdminEmail"] ?? "admin@texastravels.cloud",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(builder.Configuration["Seed:AdminPassword"] ?? "Admin@123456"),
            Role = UserRole.SuperAdmin
        };
        var bot = new BotConfig
        {
            TenantId = tenant.Id,
            Name = "Texas AI Concierge",
            CompanyName = "Texas Travel & Tourism",
            WelcomeMessage = "Welcome to Texas Travels! Ask me about visas, holiday packages, flights, or requirements.",
            AllowedOrigins = "localhost,127.0.0.1,texastravelsbh.com,www.texastravelsbh.com,accounts.texastravels.cloud"
        };
        db.Tenants.Add(tenant);
        db.Users.Add(admin);
        db.BotConfigs.Add(bot);
        await db.SaveChangesAsync();
    }
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        if (ctx.File.Name.Equals("widget.js", StringComparison.OrdinalIgnoreCase))
        {
            ctx.Context.Response.Headers.CacheControl = "no-cache, must-revalidate";
        }
    }
});
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "healthy", utc = DateTime.UtcNow }));
app.MapControllers();

app.Run();
