# DevPilot

> Ask questions about your GitHub codebases and get answers grounded in the files DevPilot indexed.

DevPilot connects a React web app to a Spring Boot API. Sign in with GitHub, sync your repositories, index a repository, then ask questions in a chat. MySQL stores users, repository metadata, chat sessions, and messages. Qdrant stores searchable code chunks. Groq generates chat answers and Gemini creates embeddings for code search.

## Contents

- [How the pieces fit](#how-the-pieces-fit)
- [Main user flows](#main-user-flows)
- [Repository map](#repository-map)
- [Frontend guide](#frontend-guide)
- [Backend guide](#backend-guide)
- [API routes](#api-routes)
- [Run locally](#run-locally)
- [Configuration reference](#configuration-reference)
- [Build and checks](#build-and-checks)
- [Troubleshooting](#troubleshooting)

## How the pieces fit

```mermaid
flowchart LR
    Browser[React app\nVite :5173] -->|HTTP + session cookie| API[Spring Boot API\n:8080]
    API -->|users, repos, chats| MySQL[(MySQL)]
    API -->|index and similarity search| Qdrant[(Qdrant :6334 gRPC)]
    API -->|repository listing and file contents| GitHub[GitHub API]
    API -->|chat completion| Groq[Groq API]
    API -->|code embeddings| Gemini[Gemini API]
```

A typical request moves through these layers:

1. A page or component in `frontend/src` calls a feature hook in `frontend/src/hooks`.
2. The hook calls a feature API module in `frontend/src/api` (chat streaming uses `frontend/src/lib/stream-chat.js`).
3. The API module uses the shared Axios client in `frontend/src/api/axios.js`, which sets the backend base URL and sends the session cookie.
4. A Spring controller validates the request and gets the signed-in user from `CurrentUser`.
5. A service performs the operation, using repositories for MySQL and clients/services for GitHub, Qdrant, or the AI providers.
6. A DTO turns backend data into the response shape used by the frontend.

## Main user flows

### Sign in and load repositories

`/login` calls the GitHub OAuth authorization route. Spring Security handles the OAuth redirect and callback; `GithubOAuth2UserService` finds or creates the local user and stores the GitHub access token encrypted. The frontend checks `/api/auth/me` to restore the signed-in user. The repository dashboard calls `/api/repos?refresh=false` for locally stored repositories and can refresh from GitHub with `refresh=true`.

### Index a repository

The dashboard's repository card calls the `useStartIndexing` hook, which calls `POST /api/repos/{id}/index`. The controller starts an asynchronous job and immediately returns the repository with `202 Accepted`. `IndexingService` fetches repository files through `GithubApiClient`, `CodeFileFilter` skips unsuitable files, and `CodeChunker` splits eligible source into manageable sections. Gemini creates embeddings and Qdrant stores each chunk with repository and file metadata. The job updates indexing status and progress in MySQL; the frontend polls the status endpoint while indexing is active.

### Ask a question about code

The chat page loads or creates a session for the selected repository. When a message is sent, the browser posts to `POST /api/chat/sessions/{id}/messages` and reads the response as a server-sent event stream. `ChatService` verifies the session and repository, stores the user's message, and calls `CodeContextRetriever`. The retriever searches Qdrant for relevant chunks scoped to that repository. `ChatPromptBuilder` combines the question and retrieved code, and `ChatStreamHandler` sends the prompt to Groq while streaming tokens to the browser. `CitationMapper` turns chunk metadata into file and line citations. Completed assistant messages and citations are saved in MySQL.

## Repository map

```text
.
├── backend/                  Spring Boot API and background indexing
├── frontend/                 Vite + React browser app
├── docker-compose.yml        Local Qdrant service and persistent volume
├── .gitignore                Shared rules for local files and secrets
└── README.md                 This guide
```

`docker-compose.yml` starts Qdrant only. MySQL is expected to be installed or hosted separately. The `backend/target`, `frontend/dist`, and dependency directories are generated locally and are ignored by Git.

## Frontend guide

The browser entry point is `frontend/index.html` → `frontend/src/main.jsx` → `frontend/src/App.jsx`.

| Path | Responsibility | Connects to |
| --- | --- | --- |
| `src/main.jsx` | Mounts React, BrowserRouter, root layout, fonts, and global styles. | `App.jsx`, `appsource/layout.jsx` |
| `src/App.jsx` | Declares URL routes and lazy-loads each screen. | `src/appsource/**`, `NotFound.jsx` |
| `src/appsource/` | Page-level screens for landing, login, auth callback, dashboard, settings, and chat. Pages compose reusable components. | `components/`, `hooks/` |
| `src/components/dashboard/` | Repository cards, filters, overview, settings, and indexing state UI. | `use-repos.js` |
| `src/components/chat/` | Chat view, message list, composer, sidebar, and citations. | `use-chat.js`, `use-repos.js` |
| `src/components/layout/` | Shared authenticated app shell and navigation layout. | Dashboard and chat screens |
| `src/components/providers/` | React Query, authentication, and theme context providers. | `appsource/layout.jsx` |
| `src/components/ui/` | Reusable UI primitives used by feature components. | Dashboard/chat components |
| `src/api/axios.js` | Shared Axios instance, API base URL, cookies, and API error handling. | Backend `/api/**` |
| `src/api/auth.api.js` | Current-user and logout requests; GitHub login URL. | `/api/auth/**`, OAuth route |
| `src/api/repo.api.js` | Repository list, details, index start/cancel, and status calls. | `/api/repos/**` |
| `src/api/chat.api.js` | Chat session and message history calls. | `/api/chat/**` |
| `src/hooks/use-auth.js` | Reads and updates authentication state. | `auth.api.js` |
| `src/hooks/use-repos.js` | Repository queries, refresh/index mutations, and polling during indexing. | `repo.api.js`, React Query |
| `src/hooks/use-chat.js` | Chat history, session creation, streaming state, and optimistic messages. | `chat.api.js`, `lib/stream-chat.js` |
| `src/lib/stream-chat.js` | Reads SSE events (`token`, messages, completion, errors) from a chat response. | `POST /api/chat/sessions/{id}/messages` |
| `src/lib/query-keys.js` | Shared React Query cache keys for repositories and chats. | Feature hooks |
| `src/lib/navigation.js`, `dashboard-nav.js`, `link.jsx` | Navigation helpers and link behavior. | Page and layout components |
| `src/lib/utils.js` | Shared styling and utility helpers. | UI components |
| `src/NotFound.jsx` | Fallback page for unknown browser routes. | `App.jsx` |
| `src/index.css`, `src/App.css`, `src/appsource/globals.css` | Global and application styles. | `main.jsx`, app components |
| `vite.config.js` | Vite, React, and `@` source alias configuration. | Frontend development/build |
| `package.json` | Frontend scripts and dependency manifest. | npm |
| `package-lock.json` | Reproducible npm dependency versions. | `npm ci` / `npm install` |
| `.env.example` | Safe template for the public backend URL. | `VITE_API_BASE_URL` |

`src/appsource` is named for the page structure, but these pages are loaded by React Router in `App.jsx`; Vite is the actual frontend runtime and build tool.

## Backend guide

The Java package root is `backend/src/main/java/devPilot/backend/`. The application entry point is `BackendApplication.java`.

| Package/path | Responsibility | Main connections |
| --- | --- | --- |
| `controllers/` | HTTP routes and request/response boundary. | Services, DTOs, `CurrentUser` |
| `controllers/AuthController.java` | Current-user and login URL endpoints. | `CurrentUser`, `UserResponse` |
| `controllers/RepoController.java` | Repository listing/details and index controls/status. | `RepoService`, `IndexingService` |
| `controllers/ChatController.java` | Chat session/history endpoints and SSE message endpoint. | `ChatService` |
| `services/` | Use-case logic and orchestration. | Repositories, entities, integrations |
| `services/UserService.java` | User lookup and encryption/decryption of GitHub tokens. | `UserRepository`, `CryptoConfig` |
| `services/RepoService.java` | Syncs GitHub repository metadata and enforces repository ownership. | `GithubApiClient`, `RepositoryRepository` |
| `services/ChatService.java` | Creates sessions, loads history, stores user messages, and starts the RAG stream. | Chat repositories, `CodeContextRetriever`, prompt/stream classes |
| `services/github/GithubApiClient.java` | Calls GitHub using the user's OAuth access token. | GitHub API, rate limiter |
| `services/github/GitHubRateLimiter.java` | Adds delay between GitHub API requests. | `GithubApiClient` |
| `services/indexing/IndexingService.java` | Fetches source files, runs indexing jobs, updates status, and writes/removes chunks. | GitHub client, filter, chunker, MySQL, Qdrant |
| `services/indexing/CodeFileFilter.java` | Chooses files eligible for indexing and enforces file limits. | `IndexingService` |
| `services/indexing/CodeChunker.java` | Splits file text and records chunk metadata such as path and line ranges. | `IndexingService`, vector store metadata |
| `services/ai/CodeContextRetriever.java` | Similarity-searches chunks and scopes search to one repository. | Qdrant `VectorStore`, `CitationMapper` |
| `services/ai/ChatPromptBuilder.java` | Formats repository-specific system instructions and code/question prompt. | `ChatService` |
| `services/ai/ChatStreamHandler.java` | Streams Groq output over SSE and persists the finished assistant answer. | Spring AI `ChatModel`, message repository |
| `services/ai/CitationMapper.java` | Converts chunk metadata to citation DTOs and saved JSON. | Qdrant documents, chat responses |
| `services/ai/RagSettings.java`, `RetrievedContext.java` | Shared retrieval/stream settings and retrieved code/citation result type. | AI service classes |
| `security/` | Authenticated user representation and OAuth integration. | Spring Security, `UserService` |
| `security/GithubOAuth2UserService.java` | Processes the GitHub identity and token after OAuth. | `UserService`, `AppUserPrincipal` |
| `security/CurrentUser.java` | Resolves the current authenticated application user for controllers. | Spring Security context |
| `config/` | Application-wide Spring configuration. | Security, CORS, encryption, beans |
| `config/SecurityConfig.java` | OAuth login, session behavior, and endpoint access rules. | GitHub OAuth, `CurrentUser` |
| `config/CorsConfig.java` | Allows the configured frontend origin and credentialed requests. | Browser/API session requests |
| `config/CryptoConfig.java` | Provides token encryption support. | `UserService`, token-encryption settings |
| `config/AppConfig.java` | Shared application beans and settings. | Services |
| `dto/` | API request/response records; keeps HTTP shapes separate from database entities. | Controllers, services |
| `entity/` | MySQL/JPA records: `User`, `Repository`, `ChatSession`, `ChatMessage`, index state, and message role. | Spring Data repositories |
| `repository/` | Spring Data database queries for users, repos, sessions, and messages. | Entities, services |
| `exceptions/` | Application errors and consistent HTTP error mapping. | Services, controllers |
| `src/main/resources/application.properties` | Main Spring configuration. It uses environment variable references for credentials and service settings. | Spring Boot |
| `src/main/resources/db/manual/` | Manual SQL repair scripts; inspect and back up before running against a real database. | MySQL schema |
| `src/test/` | Backend tests. | Maven/JUnit/Spring Boot |
| `pom.xml` | Java version, Spring Boot, Spring AI, and backend dependencies. | Maven |
| `mvnw`, `mvnw.cmd`, `.mvn/wrapper/` | Maven Wrapper for Unix-like shells and Windows. | Local Java build |

### Backend request layers

```text
HTTP controller
  └── service (business use case)
       ├── Spring Data repository ──> MySQL entity/table
       ├── GitHub API client ───────> GitHub
       ├── Indexing service ────────> GitHub files → chunks → embeddings → Qdrant
       └── Chat service ────────────> Qdrant retrieval → prompt → Groq SSE → saved messages
```

## API routes

All application API routes require the signed-in session unless noted by the OAuth redirect.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/auth/login-url` | Returns the GitHub OAuth authorization path. |
| `GET` | `/api/auth/me` | Returns the current signed-in user. |
| `POST` | `/api/auth/logout` | Ends the login session (handled by Spring Security configuration). |
| `GET` | `/oauth2/authorization/github` | Starts GitHub OAuth sign-in. |
| `GET` | `/api/repos?refresh=true|false` | Syncs from GitHub (`true`) or lists saved repositories (`false`). |
| `GET` | `/api/repos/{id}` | Gets a repository owned by the current user. |
| `POST` | `/api/repos/{id}/index` | Starts indexing; returns `202 Accepted`. |
| `POST` | `/api/repos/{id}/cancel-index` | Requests cancellation of an active index job. |
| `POST` | `/api/repos/{id}/delete-index` | Deletes indexed chunks and resets index state. |
| `GET` | `/api/repos/{id}/status` | Returns indexing state and progress. |
| `POST` | `/api/chat/sessions` | Creates a chat session for an indexed repository. |
| `GET` | `/api/chat/sessions?repositoryId={id}` | Lists sessions for a repository. |
| `GET` | `/api/chat/sessions/{id}` | Loads messages in a chat session. |
| `POST` | `/api/chat/sessions/{id}/messages` | Saves a user message and streams the AI reply as SSE. |

The chat stream sends named SSE events: `user_message`, `token`, `assistant_message`, `done`, and `error`.

## Run locally

### 1. Prerequisites

- Java 21
- Node.js and npm
- MySQL with a `devpilot` database
- Docker Desktop or Docker Engine for Qdrant
- Groq API key, Gemini API key, and a GitHub OAuth app

### 2. Start Qdrant

From the repository root:

```powershell
docker compose up -d qdrant
```

The compose file binds Qdrant to localhost ports `6333` (HTTP) and `6334` (gRPC), and saves data in a Docker volume.

### 3. Configure and start the backend

Keep `backend/src/main/resources/application.properties` as the main Spring configuration. It references secrets through environment variables; set those in the terminal or IDE run configuration. `backend/.env.example` lists the variable names, but Spring Boot does not load `.env` files automatically. Do not put real credentials directly into the properties file.

Create a MySQL database named `devpilot`. The GitHub OAuth app should use this callback URL:

```text
http://localhost:8080/login/oauth2/code/github
```

Then run:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 4. Configure and start the frontend

In another terminal:

```powershell
Copy-Item frontend/.env.example frontend/.env.local
cd frontend
npm install
npm run dev
```

The Vite app normally runs at `http://localhost:5173`. `VITE_API_BASE_URL` defaults to `http://localhost:8080`. The backend's `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` must match the browser origin. Because the app uses a session cookie, keep credentialed CORS enabled and use the exact frontend origin.

## Configuration reference

`backend/src/main/resources/application.properties` is the main configuration and reads credentials from environment variables. Example values in `backend/.env.example` are placeholders only.

| Variable | Used for | Example/local default |
| --- | --- | --- |
| `DB_USERNAME` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password | Required |
| `GROQ_API_KEY` | Groq chat model authentication | Required |
| `GEMINI_API_KEY` | Gemini embedding model authentication | Required |
| `GITHUB_CLIENT_ID` | GitHub OAuth application ID | Required |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth application secret | Required |
| `FRONTEND_URL` | Browser redirect/application origin | `http://localhost:5173` |
| `CORS_ALLOWED_ORIGINS` | Allowed credentialed browser origin | `http://localhost:5173` |
| `TOKEN_ENCRYPTOR_PASSWORD` | Encrypts stored GitHub tokens | Required; use a long random value |
| `TOKEN_ENCRYPTOR_SALT` | Salt for token encryption | Required; use random hex suitable for the configured crypto implementation |
| `VITE_API_BASE_URL` | Frontend API base URL (frontend build-time variable) | `http://localhost:8080` |

The database URL and Qdrant host/port are configured in `application.properties` and can be overridden with `DB_*` and `QDRANT_*` environment variables. Never put real secrets in source code or committed configuration.

## Build and checks

```powershell
# Frontend lint and production build
cd frontend
npm run lint
npm run build

# Backend tests and package
cd ../backend
.\mvnw.cmd test
.\mvnw.cmd package
```

## Troubleshooting

- **Browser reports CORS or cookie errors:** Set `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to the exact Vite origin, including scheme and port; use `http://localhost` consistently in both tabs.
- **Backend cannot connect to MySQL:** Check that MySQL is running, the `devpilot` database exists, and `DB_USERNAME`/`DB_PASSWORD` are set in the backend process environment.
- **Backend cannot connect to Qdrant:** Run `docker compose ps` and check that gRPC port `6334` is available. Qdrant's HTTP dashboard/API is on `6333`.
- **GitHub login fails:** Verify the OAuth client ID/secret and callback URL. The callback must point to the backend, not the Vite frontend.
- **AI calls fail:** Check that the Groq and Gemini keys are valid and available to the backend process.
- **Chat is unavailable for a repository:** Indexing must finish successfully before a chat session can be created. Check the repository's index status and backend logs.
- **Indexing stalls or fails:** Check GitHub API access/rate limits, Qdrant availability, and backend logs; the dashboard status shows the job's last error when available.
