# DevPilot

<p align="center">
  <strong>Understand any repository. Ask the code.</strong><br />
  Connect a GitHub repo, explore its code with natural-language questions, and follow every answer back to its source.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" />
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-API-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" />
  <img alt="Java 21" src="https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white" />
  <img alt="Qdrant" src="https://img.shields.io/badge/Qdrant-Vector%20Search-DC244C?style=for-the-badge" />
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#technology-stack">Stack</a> ·
  <a href="#frontend">Frontend</a> ·
  <a href="#backend">Backend</a> ·
  <a href="#rag-and-ai">RAG &amp; AI</a> ·
  <a href="#data-and-storage">Data flow</a> ·
  <a href="#run-it-locally">Get started</a> ·
  <a href="#api-map">API</a>
</p>

---

DevPilot helps you get oriented in unfamiliar code. Ask questions like “Where is login handled?” or “What calls this service?” and get a streamed answer grounded in the repository, with source references you can inspect.

## Features

- Sign in with GitHub and browse repositories your account can access.
- Index repository files for semantic search, with progress and cancellation controls.
- Ask questions in a repository chat and receive streamed answers with source citations.
- Return to saved chat sessions or remove a repository’s searchable index.

## Technology stack

| Part | Technology | What it does here |
| --- | --- | --- |
| Web app | React 19, Vite | Renders the landing page, repository dashboard, and chat. |
| API | Java 21, Spring Boot | Handles sign-in, repository indexing, chat sessions, and streaming responses. |
| RAG framework | Spring AI | Connects the embedding model, vector store, and chat model. |
| Embeddings | Google Gemini | Turns code chunks and questions into vectors for semantic search. |
| Vector search | Qdrant | Stores code chunks and retrieves relevant context for a question. |
| Chat model | Groq | Generates the answer from the retrieved code context. |
| App database | MySQL | Stores users, repositories, chat history, and indexing status. |

## Example questions

After a repository finishes indexing, try asking:

- “Where is GitHub sign-in configured?”
- “What happens when repository indexing starts?”
- “How does the chat retrieve code before answering?”

DevPilot searches the selected repository and returns an answer with source citations, so you can inspect the files behind the explanation.

## Before you start

Install or have access to:

- Java 21
- Node.js and npm
- MySQL, with a database named `devpilot`
- Docker Desktop or Docker Engine
- A GitHub OAuth app
- API keys for Groq and Google Gemini

Set the OAuth app’s authorization callback URL to:

```text
http://localhost:8080/login/oauth2/code/github
```

## Run it locally

Run each step from its own terminal where noted.

### 1. Start Qdrant

From the project root:

```powershell
docker compose up -d qdrant
```

Qdrant listens on `localhost:6333` (HTTP) and `localhost:6334` (gRPC). Its data stays in the `devpilot_qdrant_data` Docker volume.

### 2. Configure and start the backend

Create a MySQL database called `devpilot`. Configure the backend’s database, GitHub OAuth, Groq, and Gemini settings in `backend/src/main/resources/application.properties` or supply the corresponding Spring properties through your IDE’s run configuration or environment. [`backend/.env.example`](backend/.env.example) lists the values you need; Spring Boot does **not** load `.env` files automatically. Keep real credentials out of committed files.

Start the API:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API runs at `http://localhost:8080`.

### 3. Start the web app

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173` and sign in with GitHub. The frontend uses `http://localhost:8080` for the API by default. To point it elsewhere, copy [`frontend/.env.example`](frontend/.env.example) to `frontend/.env.local` and set `VITE_API_BASE_URL`.

For local development, keep the backend’s `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` set to `http://localhost:5173`. The app uses a browser session cookie, so use `localhost` consistently in both URLs (don’t mix it with `127.0.0.1`).

## Architecture at a glance

```mermaid
flowchart LR
    Person[Developer] --> Web[React frontend]
    Web -->|HTTP and SSE| App[Spring Boot backend]
    App --> Auth[GitHub OAuth and API]
    App --> SQL[(MySQL<br/>users, repos, chats)]
    App --> RAG[RAG services<br/>Spring AI]
    RAG --> Vectors[(Qdrant<br/>code chunks)]
    RAG --> Embed[Gemini<br/>embeddings]
    RAG --> Model[Groq<br/>answer generation]
```

## Data and storage

| Action | Data flow |
| --- | --- |
| Connect a repository | GitHub OAuth gives DevPilot access to the repositories available to the signed-in account. |
| Index code | Eligible source chunks go to Gemini for embeddings; Qdrant stores the searchable chunks and their metadata. |
| Ask a question | The question is used for vector search. Matching code context and the question go to Groq to generate the answer. |
| Save app state | MySQL stores user and repository records, indexing status, chat sessions, messages, and citations. |
| Delete an index | DevPilot removes that repository’s searchable chunks from Qdrant. |

## Frontend

The frontend is a React 19 + Vite single-page app. It handles the screens and user interactions; the backend owns GitHub access, indexing, storage, and AI requests.

```text
frontend/src/
├── appsource/       Landing, login, dashboard, settings, chat, auth callback
├── components/      Shared layout, chat, dashboard, and UI components
├── api/             Auth, repository, and chat API functions
├── hooks/           React Query hooks for auth, repositories, and chat
├── lib/             Axios setup, SSE chat stream, navigation, and helpers
├── App.jsx          Client-side route definitions
└── main.jsx         React entry point
```

When a user sends a chat message, `lib/stream-chat.js` reads the backend’s server-sent events and the chat components render the answer and citations.

## Backend

The backend is a Java 21 Spring Boot API. Controllers expose routes, services coordinate work, repositories persist data through JPA, and security code handles GitHub OAuth and the signed-in user.

```text
backend/src/main/java/devPilot/backend/
├── controllers/     Auth, repository, and chat endpoints
├── services/        User, repository, and chat workflows
│   ├── github/      GitHub API client and rate limiting
│   ├── indexing/    File filtering, chunking, and Qdrant indexing
│   └── ai/          Retrieval, prompt building, streaming, citations
├── repository/      Spring Data JPA database access
├── entity/          MySQL entities and status enums
├── dto/             API request and response objects
├── security/        OAuth user mapping and current-user helpers
├── config/          Security, CORS, app, and crypto configuration
└── exceptions/      API errors and global exception handling
```

Useful entry points: `RepoController` → `RepoService` / `IndexingService` for repository work; `ChatController` → `ChatService` for chat requests.

## RAG and AI

DevPilot uses **Spring AI** for embeddings, vector search, and chat model access. The current code implements a retrieval-augmented chat pipeline; it does not contain a separate autonomous agent or tool-calling loop.

### Index a repository

```mermaid
flowchart LR
    GH[GitHub files] --> Filter[CodeFileFilter<br/>skip irrelevant files]
    Filter --> Chunk[CodeChunker<br/>split into chunks + metadata]
    Chunk --> Gemini[Gemini embedding model]
    Gemini --> Qdrant[(Qdrant vector store)]
```

### Answer a question

```mermaid
sequenceDiagram
    participant UI as React chat
    participant Chat as ChatService
    participant Search as CodeContextRetriever
    participant Q as Qdrant
    participant Prompt as ChatPromptBuilder
    participant LLM as Groq via Spring AI
    UI->>Chat: question
    Chat->>Search: question + repository ID
    Search->>Q: similarity search (repo filtered)
    Q-->>Search: matching code chunks
    Search-->>Chat: context + citations
    Chat->>Prompt: build system and user prompts
    Prompt-->>Chat: prompts
    Chat->>LLM: request answer stream
    LLM-->>UI: SSE tokens and final cited message
```

| Class | Responsibility |
| --- | --- |
| `IndexingService` | Fetches eligible repository files and writes embedded chunks to Qdrant. |
| `CodeFileFilter` | Skips files that should not be indexed. |
| `CodeChunker` | Splits source files and adds repository and file metadata. |
| `CodeContextRetriever` | Finds the most relevant chunks for a question, scoped to one repository. |
| `ChatPromptBuilder` | Combines retrieved code context and the user question into prompts. |
| `ChatStreamHandler` | Streams Groq output to the browser over server-sent events and saves the completed reply. |
| `CitationMapper` | Converts retrieved chunk metadata into source citations. |

MySQL stores users, repository metadata, chat sessions, messages, and indexing status. Qdrant stores searchable code chunks. Removing an index deletes that repository’s chunks from Qdrant.

## API map

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/auth/me` | Get the signed-in user. |
| `POST` | `/api/auth/logout` | End the session. |
| `GET` | `/api/repos?refresh=true` | Refresh repositories from GitHub. Use `refresh=false` for saved repository data. |
| `POST` | `/api/repos/{id}/index` | Start indexing a repository. |
| `POST` | `/api/repos/{id}/cancel-index` | Cancel an active indexing job. |
| `POST` | `/api/repos/{id}/delete-index` | Remove a repository’s indexed chunks. |
| `GET` | `/api/repos/{id}/status` | Check indexing progress. |
| `POST` | `/api/chat/sessions` | Create a chat session. |
| `GET` | `/api/chat/sessions/{id}` | Load a chat and its messages. |
| `POST` | `/api/chat/sessions/{id}/messages` | Send a message and stream the answer with server-sent events. |

GitHub sign-in starts at `/oauth2/authorization/github`.

## Common checks

Frontend:

```powershell
cd frontend
npm run lint
npm run build
```

Backend:

```powershell
cd backend
.\mvnw.cmd test
.\mvnw.cmd package
```

## If something goes wrong

| Symptom | First things to check |
| --- | --- |
| GitHub sign-in fails | Check the OAuth client ID and secret, and confirm the callback URL is `http://localhost:8080/login/oauth2/code/github`. |
| CORS or cookie error in the browser | Set `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to `http://localhost:5173`; use `localhost` consistently. |
| Backend can’t connect to MySQL | Confirm MySQL is running, the `devpilot` database exists, and the backend credentials are correct. |
| Indexing fails or seems stuck | Run `docker compose ps` to check Qdrant, then inspect backend logs and the repo’s index status. |
| Chat is unavailable | Wait for indexing to finish successfully, then open chat for that repository. |
| AI requests fail | Check that the Groq and Gemini keys are valid and available to the backend process. |
