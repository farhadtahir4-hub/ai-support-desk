# AI Support Desk

An AI-powered customer support helpdesk built with **Node.js, Express and React**.
Every incoming ticket is automatically **categorised, prioritised and sentiment-scored by an LLM**, and agents can **draft accurate replies in one click** using answers retrieved from the company's own knowledge base (retrieval-augmented generation).

Works with **OpenAI** or **Anthropic Claude**, and includes an offline **demo mode** so it runs without any API key.

![Dashboard](docs/screenshots/01-dashboard.png)

## Features

- **AI ticket triage** – category, priority (urgent → low), customer sentiment, one-line summary and tags are generated the moment a ticket is created.
- **Knowledge-base grounded replies (RAG)** – relevant help articles are retrieved with TF-IDF similarity search and passed to the LLM, so drafted replies only use approved company information. The UI shows which articles each draft was based on.
- **Provider-agnostic AI layer** – switch between OpenAI, Claude or demo mode with one environment variable. If the AI API fails (bad key, rate limit, network), the app automatically falls back to demo mode instead of breaking.
- **Safe AI output handling** – model responses are parsed defensively and every field is validated against allowed values before it touches the database.
- **Support dashboard** – open/urgent tickets, unhappy customers, average first-response time, 7-day volume chart, breakdown by category and priority.
- **Ticket management** – search and filter by status, priority and category; conversation thread; reply, resolve and re-run triage.
- **Knowledge-base management** – create, edit, delete and relevance-search help articles.
- **Production-ready setup** – input validation, central error handling, atomic file writes, Docker multi-stage build with health check, GitHub Actions CI, 16 automated tests.

## Screenshots

| Tickets (AI triaged) | AI-drafted reply |
| --- | --- |
| ![Tickets](docs/screenshots/02-tickets.png) | ![AI reply](docs/screenshots/03-ticket-ai-reply.png) |

| New ticket | Knowledge base |
| --- | --- |
| ![New ticket](docs/screenshots/04-new-ticket.png) | ![Knowledge base](docs/screenshots/05-knowledge-base.png) |

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, React Router, Vite, custom CSS (responsive) |
| Backend | Node.js 22, Express, REST API |
| AI | OpenAI Chat Completions API, Anthropic Messages API, TF-IDF retrieval |
| Storage | JSON file store with atomic writes (easily swappable for PostgreSQL / MongoDB) |
| Testing | Node.js built-in test runner (unit + API integration tests) |
| DevOps | Docker, Docker Compose, GitHub Actions |

## Architecture

```
React (Vite)  ──►  Express REST API  ──►  AI service ──► OpenAI / Claude / Demo
                         │                    ▲
                         │                    │ top-3 relevant articles
                         ▼                    │
                    Data store  ──────►  Retriever (TF-IDF)
```

```
server/
  src/
    app.js                 Express app, routes, error handling
    routes/                tickets, articles, stats
    services/ai/           provider selection + fallback, OpenAI, Claude, demo, prompts
    services/retrieval.js  knowledge-base search
    store.js               persistence layer
    validate.js            request validation
  test/                    unit + API tests
client/
  src/pages/               Dashboard, Tickets, TicketDetail, NewTicket, KnowledgeBase
  src/components/          layout and UI components
```

## Getting started

**Requirements:** Node.js 22+

```bash
git clone <your-repo-url> ai-support-desk
cd ai-support-desk
npm run install:all
cp .env.example .env        # optional: add an API key
```

Run in development (two terminals):

```bash
npm run dev:server          # API on http://localhost:4000
npm run dev:client          # UI  on http://localhost:5173
```

Or build and serve everything from one process:

```bash
npm run build && npm start  # http://localhost:4000
```

### With Docker

```bash
docker compose up --build   # http://localhost:4000
```

### Configuration

| Variable | Description |
| --- | --- |
| `AI_PROVIDER` | `openai`, `anthropic` or `demo`. Leave empty to auto-detect from the key you provide. |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | OpenAI credentials and model (default `gpt-4o-mini`). |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | Anthropic credentials and model (default `claude-haiku-5-5`). |
| `PORT` | API port (default `4000`). |

Without any key the app runs in **demo mode** (rule-based triage and template replies) so you can try every feature offline.

## API

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/tickets?status=&priority=&category=&q=` | List and filter tickets |
| POST | `/api/tickets` | Create a ticket (runs AI triage) |
| GET | `/api/tickets/:id` | Ticket with conversation |
| PATCH | `/api/tickets/:id` | Update status / priority / category |
| POST | `/api/tickets/:id/retriage` | Run AI triage again |
| POST | `/api/tickets/:id/suggest-reply` | AI-drafted reply + source articles |
| POST | `/api/tickets/:id/messages` | Send an agent reply |
| GET/POST/PUT/DELETE | `/api/articles` | Knowledge-base CRUD (`?q=` for relevance search) |
| GET | `/api/stats` | Dashboard metrics |
| GET | `/api/health` | Health check + active AI provider |

## Tests

```bash
npm test
```

Covers AI triage rules, model-output validation, retrieval ranking, provider fallback, and the full REST API (validation, triage on create, filters, reply suggestions, status changes, knowledge-base CRUD, stats).

## Roadmap

- Embeddings + vector database (pgvector) for semantic search
- Email / WhatsApp channel integration
- Agent accounts with authentication and role-based access

## Author

**Farhad Tahir** – Full Stack & Android Developer (Node.js, Java Spring Boot, React, AI integration)

## License

MIT
