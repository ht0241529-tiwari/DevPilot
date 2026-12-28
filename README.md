# DevPilot

### Your repository, with a guide who can point to the code.

DevPilot lets you ask questions about a GitHub repository and get answers grounded in its source files. Connect GitHub, index a repo, then ask things like “Where is login handled?” or “What calls this service?” Answers include code references so you can follow the trail yourself.

> **Find your way through unfamiliar code.** DevPilot searches the repository for relevant context, then shows where its answer came from.

| Web app | API | App data | Code search |
| --- | --- | --- | --- |
| React + Vite | Spring Boot + Java 21 | MySQL | Qdrant |

**Jump to:** [Run locally](#run-it-locally) · [How it works](#what-happens-after-you-ask-a-question) · [Project map](#find-your-way-around) · [API](#api-map) · [Troubleshooting](#if-something-goes-wrong)

## The flow

```text
GitHub repo → DevPilot indexes the code → ask a question → get an answer with sources
```

For example, ask “Where is login handled?” DevPilot searches the indexed repository, sends matching code to the chat model, and streams back an answer with references you can inspect.

## What it can do

- Sign in with GitHub and browse repositories your account can access.
- Index repository files for semantic search, with progress and cancellation controls.
- Ask questions in a repository chat and receive streamed answers with source citations.
- Return to saved chat sessions or remove a repository’s searchable index.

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

Create a MySQL database called `devpilot`. Configure the backend’s database, GitHub OAuth, Groq, and Gemini settings in `backend/src/main/resources/application.properties` or supply the corresponding Spring properties through your IDE’s run configuration or environment. The example file `backend/.env.example` lists the values you need; Spring Boot does **not** load `.env` files automatically. Keep real credentials out of committed files.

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

Open `http://localhost:5173` and sign in with GitHub. The frontend uses `http://localhost:8080` for the API by default. To point it elsewhere, copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_BASE_URL`.

For local development, keep the backend’s `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` set to `http://localhost:5173`. The app uses a browser session cookie, so use `localhost` consistently in both URLs (don’t mix it with `127.0.0.1`).

## What happens after you ask a question?

1. **GitHub signs you in.** DevPilot uses your GitHub account to list repositories you can access.
2. **The backend prepares the repo.** It reads eligible files, splits them into chunks, and asks Gemini to create embeddings (search-friendly representations of the text). Qdrant stores those chunks for retrieval.
3. **The chat finds relevant code.** DevPilot searches the selected repo’s chunks, sends the question and matching context to Groq, then streams back an answer with source citations.

MySQL stores app data such as users, repository metadata, chats, messages, and indexing status. Qdrant stores the indexed code chunks. Removing a repository index deletes those chunks.

```mermaid
flowchart LR
    Browser[React app :5173] --> API[Spring Boot API :8080]
    API --> MySQL[(MySQL: app data)]
    API --> Qdrant[(Qdrant: code search)]
    API --> GitHub[GitHub: sign-in and repos]
    API --> Groq[Groq: chat answers]
    API --> Gemini[Gemini: embeddings]
```

## Find your way around

```text
backend/    Spring Boot API, GitHub integration, indexing, and chat
frontend/   React and Vite web app
```

Frontend landmarks:

- `frontend/src/appsource/` — landing, login, dashboard, and chat pages
- `frontend/src/components/` — shared UI, chat, dashboard, and layout components
- `frontend/src/api/` and `frontend/src/hooks/` — API calls and React Query hooks

Backend landmarks:

- `backend/src/main/java/devPilot/backend/controllers/` — HTTP routes
- `backend/src/main/java/devPilot/backend/services/` — application logic
- `backend/src/main/java/devPilot/backend/services/indexing/` — repository indexing and chunking
- `backend/src/main/java/devPilot/backend/services/ai/` — retrieval, prompts, streaming, and citations
- `backend/src/main/java/devPilot/backend/entity/` and `repository/` — MySQL models and queries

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
