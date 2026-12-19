# TexasAI Customer Support Chatbot SaaS

Multi-tenant, RAG-powered AI Customer Support SaaS built in `.NET 9` + `PostgreSQL (pgvector)` + `SvelteKit` + Shadow-DOM `<script>` widget.
Tuned for **1–2 low-traffic websites on Hostinger KVM4 + Ollama** ($0 extra GPU cost) with **1-toggle readiness** for GPU VPS or hosted OpenAI/Gemini/Groq models later.

## Structure
- `backend/` — `.NET 9` Clean Architecture API (`AiChatbotSaas.sln`), Hybrid Vector (`pgvector`) + Keyword (`tsvector`) RAG, Curated FAQ & Semantic Cache, Website Crawler, PDF parser (`PdfPig`), SSE Streaming Widget API & Admin endpoints.
- `widget/` — Single-file `<script>` Shadow-DOM chat bubble (`dist/widget.js`, ~15 KB minified) copied into `backend/src/AiChatbotSaas.Api/wwwroot/widget.js`.
- `frontend/` — `SvelteKit` Admin & Client Dashboard (Bots, Live Sandbox, Website Crawler/Upload/FAQs, Unanswered Gaps trainer, Live Human Takeover Inbox, Leads, SuperAdmin Tenants).
- `deploy/` — Production Dockerfiles & Coolify `docker-compose.yml` (caps Ollama at `2.0` vCPU / `3.5g` RAM on KVM4).

## Quick Coolify Deploy via Git
1. Push this repository to GitHub/GitLab/Gitea.
2. In Coolify, create a **New Resource -> Docker Compose** from your Git repository:
   - **Base Directory**: `/`
   - **Docker Compose Location**: `/deploy/docker-compose.yml`
   - **Connect To Predefined Network**: enabled (if reusing your existing Coolify Ollama container on the `coolify` network).
3. Assign domains in Coolify:
   - `frontend` -> e.g. `https://ai.yourdomain.com` (port `80`)
   - `api` -> e.g. `https://ai-api.yourdomain.com` (port `8080`)
4. Set Coolify **Environment Variables** (see `deploy/.env.example`):
   - `PUBLIC_API_URL=https://ai-api.yourdomain.com` *(mark as Build Variable for `frontend`)*
   - `POSTGRES_PASSWORD=<strong-password>`
   - `JWT_SECRET=<random-32+-char-secret>`
   - `SEED_ADMIN_EMAIL=admin@texastravels.cloud`
   - `SEED_ADMIN_PASSWORD=<strong-admin-password>`
   - `OLLAMA_BASE_URL=http://<existing-ollama-service-name>:11434` *(or omit and run bundled Ollama profile)*
5. Click **Deploy**, sign in with your seeded `SuperAdmin` account, configure client tenants/bots, and embed `<script src="https://ai-api.yourdomain.com/widget.js" ...>`.
