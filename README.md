# DevPilot

DevPilot helps you understand a GitHub repository by answering questions with references to the code. Sign in with GitHub, choose a repository, wait for indexing to finish, then ask questions in chat.

## Features

- Connect with GitHub and browse repositories available to your account.
- Index repository files for semantic search, with progress and cancellation controls.
- Ask questions in a repository chat and get streamed answers with source citations.
- Reuse saved chat sessions and remove a repository's index when you no longer need it.

## What you need

- Java 21
- Node.js and npm
- MySQL
- Docker Desktop or Docker Engine
- A GitHub OAuth app
- API keys for Groq and Google Gemini

## Run DevPilot locally

Start each service in its own terminal.

### 1. Start Qdrant

From the repository root:

```powershell
docker compose up -d qdrant
```

Qdrant uses port `6333` for HTTP and `6334` for gRPC. Its data is kept in a Docker volume.

### 2. Prepare MySQL and backend settings

Create a MySQL database named `devpilot`. Then configure the backend in `backend/src/main/resources/application.properties` or override settings with environment variables.

The backend needs database credentials, GitHub OAuth credentials, a Groq API key, and a Gemini API key. The OAuth app callback URL must be:

```text
http://localhost:8080/login/oauth2/code/github
```

The example file `backend/.env.example` is a reference only. Spring Boot does not load `.env` files automatically. Set environment variables in your terminal or IDE run configuration, or edit your local properties file. Do not commit real secrets.

Start the backend:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API runs at `http://localhost:8080`.

### 3. Start the frontend

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. The frontend uses `http://localhost:8080` as its API URL by default. To change it, copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_BASE_URL`.

Keep the backend's `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` set to `http://localhost:5173` for local development. The browser session uses cookies, so the frontend and backend origins must match these settings.

## How it works

1. **Sign in:** GitHub OAuth identifies you and lets DevPilot list repositories available to your account.
2. **Index a repository:** The backend reads eligible files from GitHub, splits them into chunks, and asks Gemini to create search embeddings. Qdrant stores the searchable chunks.
3. **Ask a question:** DevPilot searches the selected repository's chunks, sends relevant code and your question to Groq, and streams the answer back with source citations.

MySQL stores user and repository metadata, chat sessions, messages, and indexing status. Qdrant stores indexed code chunks. Deleting a repository index removes its searchable chunks.

```mermaid
flowchart LR
    Browser[React app :5173] --> API[Spring Boot API :8080]
    API --> MySQL[(MySQL)]
    API --> Qdrant[(Qdrant)]
    API --> GitHub[GitHub API]
    API --> Groq[Groq chat model]
    API --> Gemini[Gemini embeddings]
```

## Project layout

```text
backend/    Spring Boot API, GitHub integration, indexing, and chat services
frontend/   React and Vite web app
README.md   Setup and project guide
docker-compose.yml  Local Qdrant service
```

Useful frontend folders:

- `frontend/src/appsource/` contains the landing, login, dashboard, and chat pages.
- `frontend/src/components/` contains shared UI, chat, dashboard, and layout components.
- `frontend/src/api/` and `frontend/src/hooks/` contain API calls and React Query hooks.

Useful backend folders:

- `backend/src/main/java/devPilot/backend/controllers/` defines HTTP routes.
- `backend/src/main/java/devPilot/backend/services/` contains application logic.
- `backend/src/main/java/devPilot/backend/services/indexing/` handles repository indexing and chunking.
- `backend/src/main/java/devPilot/backend/services/ai/` handles retrieval, prompts, streaming, and citations.
- `backend/src/main/java/devPilot/backend/entity/` and `repository/` define MySQL data models and queries.

## Main API routes

| Method | Route | What it does |
| --- | --- | --- |
| `GET` | `/api/auth/me` | Returns the signed-in user. |
| `POST` | `/api/auth/logout` | Ends the session. |
| `GET` | `/api/repos?refresh=true` | Refreshes repositories from GitHub. Use `refresh=false` for saved repository data. |
| `POST` | `/api/repos/{id}/index` | Starts indexing a repository. |
| `POST` | `/api/repos/{id}/cancel-index` | Cancels an active index job. |
| `POST` | `/api/repos/{id}/delete-index` | Removes indexed chunks for a repository. |
| `GET` | `/api/repos/{id}/status` | Returns indexing progress. |
| `POST` | `/api/chat/sessions` | Creates a chat session. |
| `GET` | `/api/chat/sessions/{id}` | Loads a chat and its messages. |
| `POST` | `/api/chat/sessions/{id}/messages` | Sends a message and streams the answer using server-sent events. |

GitHub sign-in starts at `/oauth2/authorization/github`.

## Build and checks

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

## Troubleshooting

- **GitHub sign-in fails:** Check the OAuth client ID and secret, and make sure the callback URL points to `http://localhost:8080/login/oauth2/code/github`.
- **The browser reports a CORS or cookie error:** Set `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to `http://localhost:5173`. Use `localhost` consistently instead of mixing it with `127.0.0.1`.
- **The backend cannot connect to MySQL:** Make sure MySQL is running, the `devpilot` database exists, and the backend has the right database credentials.
- **Indexing fails or stalls:** Check that Qdrant is running with `docker compose ps`, then inspect the backend logs and the repository's index status.
- **Chat is unavailable:** Wait for indexing to finish successfully before opening a chat for that repository.
- **AI requests fail:** Check that the Groq and Gemini API keys are valid and available to the backend process.
