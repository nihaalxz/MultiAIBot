using AiChatbotSaas.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Pgvector;
using Pgvector.EntityFrameworkCore;

namespace AiChatbotSaas.Infrastructure.Data;

public sealed class AiChatbotDbContext : DbContext
{
    public AiChatbotDbContext(DbContextOptions<AiChatbotDbContext> options) : base(options)
    {
    }

    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<User> Users => Set<User>();
    public DbSet<BotConfig> BotConfigs => Set<BotConfig>();
    public DbSet<KnowledgeSource> KnowledgeSources => Set<KnowledgeSource>();
    public DbSet<KnowledgeChunk> KnowledgeChunks => Set<KnowledgeChunk>();
    public DbSet<FaqEntry> FaqEntries => Set<FaqEntry>();
    public DbSet<CachedResponseEntry> CachedResponses => Set<CachedResponseEntry>();
    public DbSet<Conversation> Conversations => Set<Conversation>();
    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<ChannelConnection> ChannelConnections => Set<ChannelConnection>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var isNpgsql = Database.ProviderName?.Contains("Npgsql", StringComparison.OrdinalIgnoreCase) == true;
        if (isNpgsql)
        {
            modelBuilder.HasPostgresExtension("vector");
        }

        modelBuilder.Entity<Tenant>(e =>
        {
            e.ToTable("tenants");
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.Slug).IsUnique();
            e.Property(x => x.Name).HasMaxLength(200).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(120).IsRequired();
            e.Property(x => x.PlanTier).HasMaxLength(40).IsRequired();
        });

        modelBuilder.Entity<User>(e =>
        {
            e.ToTable("users");
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.FullName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Email).HasMaxLength(200).IsRequired();
            e.HasOne(x => x.Tenant).WithMany(t => t.Users).HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<BotConfig>(e =>
        {
            e.ToTable("bot_configs");
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.PublicWidgetKey).IsUnique();
            e.HasIndex(x => x.TenantId);
            e.Property(x => x.Name).HasMaxLength(120).IsRequired();
            e.Property(x => x.CompanyName).HasMaxLength(200).IsRequired();
            e.Property(x => x.PublicWidgetKey).HasMaxLength(64).IsRequired();
            e.Property(x => x.PrimaryColor).HasMaxLength(24);
            e.Property(x => x.WidgetPosition).HasMaxLength(24);
            e.Property(x => x.ChatModelName).HasMaxLength(120);
            e.Property(x => x.EmbeddingModelName).HasMaxLength(120);
            e.Property(x => x.AllowedOrigins).HasMaxLength(1000);
            e.HasOne(x => x.Tenant).WithMany(t => t.Bots).HasForeignKey(x => x.TenantId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<KnowledgeSource>(e =>
        {
            e.ToTable("knowledge_sources");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.TenantId, x.BotConfigId });
            e.Property(x => x.Name).HasMaxLength(250).IsRequired();
            e.Property(x => x.SourceUrl).HasMaxLength(1000);
            e.Property(x => x.FileName).HasMaxLength(250);
            e.HasOne(x => x.BotConfig).WithMany(b => b.KnowledgeSources).HasForeignKey(x => x.BotConfigId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<KnowledgeChunk>(e =>
        {
            e.ToTable("knowledge_chunks");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.TenantId, x.BotConfigId });
            e.HasIndex(x => x.KnowledgeSourceId);
            e.Property(x => x.Title).HasMaxLength(300);
            e.Property(x => x.Url).HasMaxLength(1000);
            if (isNpgsql)
            {
                e.Property(x => x.Embedding).HasColumnType("vector(768)");
                e.HasIndex(x => x.Embedding)
                    .HasMethod("hnsw")
                    .HasOperators("vector_cosine_ops");
            }
            else
            {
                e.Ignore(x => x.Embedding);
            }
            e.HasOne(x => x.KnowledgeSource).WithMany(s => s.Chunks).HasForeignKey(x => x.KnowledgeSourceId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<FaqEntry>(e =>
        {
            e.ToTable("faq_entries");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.TenantId, x.BotConfigId, x.IsActive });
            e.Property(x => x.Question).HasMaxLength(1000).IsRequired();
            e.Property(x => x.Category).HasMaxLength(100);
            if (isNpgsql)
            {
                e.Property(x => x.QuestionEmbedding).HasColumnType("vector(768)");
            }
            else
            {
                e.Ignore(x => x.QuestionEmbedding);
            }
            e.HasOne(x => x.BotConfig).WithMany(b => b.FaqEntries).HasForeignKey(x => x.BotConfigId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<CachedResponseEntry>(e =>
        {
            e.ToTable("cached_responses");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.TenantId, x.BotConfigId, x.NormalizedQuestion });
            e.Property(x => x.NormalizedQuestion).HasMaxLength(1000).IsRequired();
            if (isNpgsql)
            {
                e.Property(x => x.QuestionEmbedding).HasColumnType("vector(768)");
            }
            else
            {
                e.Ignore(x => x.QuestionEmbedding);
            }
        });

        modelBuilder.Entity<Conversation>(e =>
        {
            e.ToTable("conversations");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.TenantId, x.BotConfigId, x.VisitorSessionId });
            e.HasIndex(x => new { x.TenantId, x.BotConfigId, x.Channel, x.ExternalUserId });
            e.HasIndex(x => new { x.TenantId, x.LastMessageAtUtc });
            e.Property(x => x.VisitorSessionId).HasMaxLength(120).IsRequired();
            e.Property(x => x.ExternalUserId).HasMaxLength(160);
            e.HasOne(x => x.BotConfig).WithMany(b => b.Conversations).HasForeignKey(x => x.BotConfigId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ChannelConnection>(e =>
        {
            e.ToTable("channel_connections");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.Channel, x.ExternalAccountId }).IsUnique();
            e.HasIndex(x => new { x.TenantId, x.BotConfigId, x.Channel });
            e.Property(x => x.ExternalAccountId).HasMaxLength(160).IsRequired();
            e.Property(x => x.DisplayHandle).HasMaxLength(160);
            e.Property(x => x.AccessToken).HasMaxLength(1024).IsRequired();
            e.Property(x => x.VerifyToken).HasMaxLength(160).IsRequired();
            e.Property(x => x.AppSecret).HasMaxLength(256);
            e.Property(x => x.LastError).HasMaxLength(1000);
            e.HasOne(x => x.BotConfig).WithMany(b => b.ChannelConnections).HasForeignKey(x => x.BotConfigId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<ChatMessage>(e =>
        {
            e.ToTable("chat_messages");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.ConversationId, x.CreatedAtUtc });
            e.HasIndex(x => new { x.TenantId, x.CreatedAtUtc });
            e.HasOne(x => x.Conversation).WithMany(c => c.Messages).HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Lead>(e =>
        {
            e.ToTable("leads");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.TenantId, x.CreatedAtUtc });
            e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            e.Property(x => x.Email).HasMaxLength(200);
            e.Property(x => x.Phone).HasMaxLength(64);
            e.HasOne(x => x.BotConfig).WithMany().HasForeignKey(x => x.BotConfigId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}
