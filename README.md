# Note Researcher Cowork

A local-first desktop application for AI-powered research, collaborative document editing, and presentation generation. Organize sources, chat with your research using any frontier AI model, and create decks and infographics — all from a single workspace.

![Home Screen](docs/screenshots/home.png)

## Features

### Multi-Model AI Chat
Chat with any frontier AI model through a unified interface powered by LiteLLM. Switch between providers mid-conversation.

**Supported providers:**
- Anthropic (Claude)
- OpenAI (GPT)
- Google (Gemini)
- Mistral
- DeepSeek
- Groq
- xAI (Grok)

### Source Ingestion & RAG
Add research sources from multiple formats. Sources are automatically chunked and indexed for retrieval-augmented generation (RAG), so the AI can reference your materials when answering questions.

**Supported source types:**
- Web pages (auto-extracted via trafilatura)
- YouTube videos (transcript extraction)
- PDF documents (via PyMuPDF)
- DOCX, TXT, Markdown, CSV files
- Code files (Python, JavaScript, TypeScript, HTML, CSS)
- Direct text/paste input

![Notebook with Sources](docs/screenshots/notebook.png)

![Add Source Dialog](docs/screenshots/add-source-dialog.png)

### Project & Notebook Organization
Organize your research into projects and notebooks. Each notebook has its own set of sources and conversation history.

### Encrypted API Key Storage
API keys are encrypted at rest using Fernet encryption and stored locally. No keys are ever sent to third-party services.

![Settings - API Keys](docs/screenshots/settings.png)

---

## Architecture

```
Electron (Desktop Shell)
    |
    ├── Next.js 15 + React 19 (Frontend)
    |       localhost:3000
    |
    └── Python FastAPI (Backend)
            localhost:8420
```

| Component | Technology |
|-----------|-----------|
| Desktop | Electron ~33.x |
| Frontend | Next.js 15, React 19, TypeScript |
| Backend | Python FastAPI |
| LLM Gateway | LiteLLM |
| Database | SQLite + aiosqlite |
| State | Zustand + React Query |
| Styling | Tailwind CSS 4 |
| Icons | Lucide |

## Getting Started

### Prerequisites

- **Node.js** >= 20
- **Python** >= 3.11
- **uv** (Python package manager) — `pip install uv`

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/mchintan/Note-Researcher-Cowork.git
   cd Note-Researcher-Cowork
   ```

2. **Install Node dependencies**
   ```bash
   npm install
   ```

3. **Install Python dependencies**
   ```bash
   cd backend
   python3 -m uv sync
   cd ..
   ```

4. **Set up API keys**

   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   You can add API keys through the Settings UI after starting the app, or set them in `.env`:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   OPENAI_API_KEY=sk-...
   GEMINI_API_KEY=AI...
   ```

### Running

Start all services with a single command:

```bash
npm run dev
```

This launches:
- **Backend** at `http://localhost:8420`
- **Frontend** at `http://localhost:3000`
- **Electron** window (wrapping the frontend)

For development without Electron:
```bash
# Terminal 1: Backend
npm run dev:backend

# Terminal 2: Frontend
npm run dev:frontend
```

Then open `http://localhost:3000` in your browser.

### Building for Production

```bash
npm run build
```

This produces a distributable desktop app (.dmg on macOS, .exe on Windows, .AppImage on Linux).

## Project Structure

```
/
├── electron/          # Electron main process
│   └── src/
│       ├── main.ts
│       ├── preload.ts
│       └── services/
├── frontend/          # Next.js frontend
│   └── src/
│       ├── app/       # Pages (home, settings, projects, notebooks)
│       ├── components/ # React components (chat, sources, UI)
│       ├── hooks/
│       ├── lib/
│       └── stores/
├── backend/           # Python FastAPI backend
│   └── src/note_researcher/
│       ├── api/       # REST endpoints
│       ├── services/  # Business logic (LLM, ingestion, search)
│       └── models/    # Pydantic schemas
├── shared/            # Shared TypeScript types
└── scripts/           # Dev orchestration
```

## Data Storage

All data is stored locally at `~/.note-researcher/`:
- `data.db` — SQLite database (projects, notebooks, sources, conversations, API keys)
- `sources/` — Uploaded source files
- `logs/` — Application logs

## Roadmap

- [ ] Deep Research — Multi-agent research system with parallel search across sources
- [ ] Co-work — Real-time AI document editing with TipTap rich text editor
- [ ] Deck Generation — Slide editor with drag-and-drop, AI-powered slide generation, PPTX/PDF export
- [ ] Vector Search — sqlite-vec embeddings for semantic source search
- [ ] Command Palette — Cmd+K quick actions
- [ ] Dark/Light Theme Toggle

## License

MIT
