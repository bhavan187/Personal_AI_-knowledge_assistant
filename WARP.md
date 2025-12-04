# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This repository is for a "Personal AI Knowledge Assistant" that ingests a user's personal documents, emails, notes, and learning materials and exposes a conversational interface over that private knowledge base. Core goals (from `README.md`) are:
- Build ingestion pipelines for personal data sources
- Store embeddings in a vector database
- Implement RAG (retrieval augmented generation) for high‑quality answers
- Provide a secure, privacy‑preserving system for sensitive data
- Expose a seamless chat interface for interacting with the knowledge

## Technology Preferences

When adding new code to this repository, assume the preferred stack is:
- **Frontend**: JavaScript with **React** for the chat and management UI
- **Backend**: JavaScript (Node.js) with **RESTful HTTP APIs**
- **Data / AI**: Vector database + embeddings + RAG orchestration, exposed via backend services

**Do not introduce Python for application code, tooling, or scripts in this repository.** Prefer JavaScript/TypeScript and other non-Python tools instead.

Prefer TypeScript for new code if you introduce a full toolchain (build, lint, tests), but follow any conventions established by an existing `package.json` if one is later added.

## Commands & Tooling (to be updated as the project evolves)

There is currently no build/test tooling checked into the repo (no `package.json` or framework-specific config files). When such tooling is added, **update this section with the actual commands**. Until then, follow these conventions when you scaffold tooling so future agents can rely on them:

### Node / React conventions

When you introduce a Node/React toolchain (e.g., Vite, Next.js, CRA, or a custom setup), expose at least these npm scripts in `package.json`:
- `dev` – start the development server (frontend and/or backend)
- `build` – build production artifacts
- `test` – run the full test suite once
- `test:watch` (or similar) – run tests in watch mode
- `lint` – run the linter across the codebase

**Single test usage:** document and support running a single test via the test runner, for example:
- Jest: `npm test -- <pattern>`
- Vitest: `npm test -- <pattern>`
- Playwright / Cypress: provide a `test:e2e` script and a way to filter tests by file or grep pattern

When you add these scripts, also update this `WARP.md` with concrete examples based on the actual stack.

## Intended High-Level Architecture

This section describes the *intended* big-picture architecture for future code in this repo so that agents can extend it coherently.

### 1. Frontend (React SPA or React-based framework)

Responsibilities:
- Chat interface for querying the personal knowledge base
- Views to manage data sources (e.g., connect email, upload documents, manage notes)
- Surfaces retrieved context (snippets, documents, metadata) and model responses
- Settings for privacy, data refresh, and source inclusion/exclusion

Guidelines:
- Organize React code by feature/domain (e.g., `chat`, `sources`, `settings`) rather than strictly by file type.
- Use React Query or an equivalent data-fetching layer to talk to RESTful backend APIs, centralizing API logic and caching.

### 2. Backend (Node.js, RESTful APIs)

Responsibilities:
- Define RESTful endpoints for:
  - Managing data source connections (list/add/remove)
  - Triggering and monitoring ingestion jobs
  - Querying the assistant (chat endpoint that calls RAG pipeline)
  - Managing user preferences and privacy settings
- Orchestrate ingestion, embedding, and retrieval operations

Guidelines:
- Group routes by domain (e.g., `/api/sources`, `/api/ingestion`, `/api/chat`, `/api/settings`).
- Keep request/response contracts JSON-based and clearly versioned if they evolve.

### 3. Data & RAG Layer

Responsibilities:
- Manage the vector database schema (namespaces/collections per user, source, or document type)
- Maintain embedding pipelines for each data source
- Implement retrieval logic (top‑k search, reranking if added, and context assembly)
- Integrate with the LLM layer for answer generation using retrieved context

Guidelines:
- Keep the core RAG flow in one clearly identifiable module (e.g., a `rag` or `retrieval` directory) that:
  - Accepts a user query + context (user id, source filters)
  - Returns retrieved items + final answer
- Separate ingestion (one‑time or scheduled pulls from sources) from query‑time retrieval.

## How Future Agents Should Work in This Repo

Because this repository is currently very minimal (only `README.md` and `.gitignore`), future agents should:

1. **Check for tooling first**  
   Before running any commands, inspect the repo for:
   - `package.json` / lockfiles (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`)
   - Frontend framework config (e.g., `vite.config.*`, `next.config.*`)
   - Backend framework setup (e.g., Express/Fastify entry points)

2. **If scaffolding is required**  
   When asked to initialize the project, use JavaScript/React and RESTful APIs consistent with the architecture above, and set up npm scripts matching the conventions in the Commands section.

3. **Keep WARP.md in sync**  
   Whenever you introduce new commands (build, lint, tests) or major architectural pieces (e.g., new services, migration to a different framework), update this file so future agents can rely on it as the source of truth.

### Current backend tooling

As of now there is a minimal Node.js/Express backend in `server.js` with npm scripts defined in `package.json`:
- `dev` – start the backend in watch mode using nodemon
- `start` – start the backend server with Node
- `build` – placeholder, no build step yet
- `test` – placeholder, no tests yet
- `lint` – placeholder, no linter yet
