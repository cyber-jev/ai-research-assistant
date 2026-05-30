# 🔬 AI Research Assistant — RAG-Powered Web Research Tool

![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)
![Groq](https://img.shields.io/badge/Groq-LLM-orange?style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-pgvector-green?style=flat-square&logo=supabase)
![Tavily](https://img.shields.io/badge/Tavily-Web%20Search-purple?style=flat-square)
![React](https://img.shields.io/badge/React-19-blue?style=flat-square&logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38bdf8?style=flat-square&logo=tailwind-css)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

> A production-grade AI research assistant that searches the web in real time, synthesizes information from multiple sources, stores findings in a vector database, and lets you have intelligent conversations with your research — all powered by RAG architecture.

🔗 **Live Demo:** [ai-research-assistant-cyberjev.vercel.app](https://ai-research-assistant-cyberjev.vercel.app)
👨‍💻 **Built by:** [Jev](https://johnnyjev.vercel.app) — Frontend Developer & AI Engineer

---

## 🎯 Why I Built This

Most AI tools hallucinate because they rely purely on training data. This project solves that with **RAG (Retrieval Augmented Generation)** — a production architecture used by enterprise AI systems worldwide.

Instead of guessing, this assistant:
1. Searches the live web for current information
2. Stores findings as vector embeddings in a database
3. Retrieves the most semantically relevant chunks when answering questions
4. Grounds every response in real, cited sources

This is the difference between a toy AI app and a production AI system.

This project demonstrates:
- Full RAG architecture implementation from scratch
- Vector database setup and semantic similarity search
- AI agent with real-time web search capabilities
- Persistent research session memory across conversations
- TypeScript-first full-stack Next.js development
- Production database design with Row Level Security (RLS)

---

## ✨ Features

- 🔍 **Real-Time Web Search** — searches the live web via Tavily API for up-to-date information
- 🧠 **RAG Architecture** — stores research as vector embeddings for semantic retrieval
- 💬 **Conversational Q&A** — ask follow-up questions grounded in your research sources
- 📋 **AI Research Summary** — comprehensive, structured summaries with source citations
- 🔗 **Source Attribution** — every claim linked back to its original source
- 🕐 **Research History** — all sessions persisted in Supabase, accessible from sidebar
- 🗄️ **Vector Similarity Search** — finds semantically relevant content using pgvector
- 📱 **Fully Responsive** — works on mobile, tablet, desktop and large screens
- 🔒 **Secure by Default** — Row Level Security (RLS) enabled on all database tables
- ⚡ **Lightning Fast** — Groq's ultra-fast inference for near-instant responses

---

## 🏗️ Architecture

```
User Query
    ↓
Tavily Web Search (5 sources)
    ↓
Text Chunking (500-word chunks)
    ↓
Vector Embedding Generation
    ↓
Supabase pgvector Storage
    ↓
Groq LLM Summary Generation
    ↓
─────────────────────────────
Follow-up Question
    ↓
Embed Question → Vector Search
    ↓
Retrieve Top 5 Relevant Chunks
    ↓
Groq LLM with RAG Context
    ↓
Cited, Grounded Answer
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5 |
| Frontend | React 19, Tailwind CSS |
| AI / LLM | Groq API (llama-3.3-70b-versatile) |
| Web Search | Tavily API |
| Vector Database | Supabase (pgvector) |
| Database | PostgreSQL (via Supabase) |
| Embeddings | Custom vector embeddings (384 dimensions) |
| Markdown | react-markdown |
| Deployment | Vercel |

---

## 📦 NPM Packages Used

```json
{
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "groq-sdk": "^0.8.0",
    "@supabase/supabase-js": "^2.0.0",
    "@tavily/core": "^0.1.0",
    "@xenova/transformers": "^2.0.0",
    "react-markdown": "^9.0.0",
    "tailwindcss": "^3.4.0"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "@types/react": "^19.0.0",
    "@types/node": "^20.0.0"
  }
}
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Groq API key — [console.groq.com](https://console.groq.com) (free)
- Tavily API key — [tavily.com](https://tavily.com) (free tier: 1000 searches/month)
- Supabase account — [supabase.com](https://supabase.com) (free tier)

### Installation

```bash
# Clone the repository
git clone https://github.com/cyber-jev/ai-research-assistant.git

# Navigate into the project
cd ai-research-assistant

# Install dependencies
npm install

# Create environment file
touch .env.local
```

### Environment Variables

```env
GROQ_API_KEY=your_groq_api_key
TAVILY_API_KEY=your_tavily_api_key
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_key
```

### Database Setup

Run this SQL in your Supabase SQL Editor:

```sql
-- Enable vector extension
create extension if not exists vector;

-- Research sessions table
create table research_sessions (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  query text not null,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Research chunks table
create table research_chunks (
  id uuid default gen_random_uuid() primary key,
  session_id uuid references research_sessions(id) on delete cascade,
  content text not null,
  source_url text,
  source_title text,
  embedding vector(384),
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Vector similarity search function
create or replace function match_chunks(
  query_embedding vector(384),
  match_session_id uuid,
  match_count int default 5
)
returns table(
  id uuid,
  content text,
  source_url text,
  source_title text,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    research_chunks.id,
    research_chunks.content,
    research_chunks.source_url,
    research_chunks.source_title,
    1 - (research_chunks.embedding <=> query_embedding) as similarity
  from research_chunks
  where research_chunks.session_id = match_session_id
  order by research_chunks.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- Enable RLS
alter table research_sessions enable row level security;
alter table research_chunks enable row level security;

-- Policies
create policy "Allow all operations" on research_sessions for all using (true);
create policy "Allow all operations" on research_chunks for all using (true);
```

### Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
ai-research-assistant/
├── app/
│   ├── api/
│   │   ├── research/
│   │   │   └── route.ts    # Web search + embedding + storage
│   │   ├── chat/
│   │   │   └── route.ts    # RAG-powered Q&A
│   │   └── sessions/
│   │       └── route.ts    # Fetch research history
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx            # Main UI — search + summary + chat
├── public/
├── .env.local              # Environment variables (not committed)
├── .gitignore
├── next.config.ts
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── README.md
```

---

## 🔒 Security Features

- **Row Level Security (RLS)** enabled on all Supabase tables
- **Service role key** kept server-side only — never exposed to client
- **Environment variables** for all sensitive credentials
- **Input sanitization** on all API routes
- **Error boundaries** preventing sensitive data leakage in responses

---

## 🌐 Deployment

Deployed on **Vercel** with Supabase as the database backend.

To deploy your own:

1. Push to GitHub
2. Import on [vercel.com](https://vercel.com)
3. Add all environment variables
4. Deploy!

---

## 💡 Use Cases

- 🎓 **Academic Research** — synthesize multiple papers on any topic
- 💼 **Market Research** — analyze competitors, trends, industry news
- 📰 **News Analysis** — get multi-source summaries of current events
- 🔬 **Technical Research** — deep dive into any engineering topic
- 💡 **Idea Validation** — research your startup idea across multiple sources

---

## 👨‍💻 About the Developer

Built by **Jev** — a Frontend Developer & AI Engineer based in Port Harcourt, Nigeria, building intelligent web applications that solve real problems.

- 🌐 Portfolio: [johnnyjev.vercel.app](https://johnnyjev.vercel.app)
- 💼 LinkedIn: [linkedin.com/in/johnnyjev](https://linkedin.com/in/johnnyjev)
- 🐙 GitHub: [github.com/cyber-jev](https://github.com/cyber-jev)
- 📧 Email: johnnye4u2c@gmail.com

---

## 📄 License

MIT License — free to use, modify, and build upon.

---

> *"The best way to learn is by building things that actually work."* — Jev
