# DocMind AI 🧠
 
An AI-powered workspace for students, developers, and office teams. Sign up, chat with an AI assistant, upload your PDFs and ask questions about them, and keep every conversation saved in your own private history. Document summaries, email drafting, resume checks, and spam detection are on the roadmap.
 
> Built step by step as a learning project. Every technology choice, its alternatives, and every problem solved is documented in [docs/tech-decisions.md](docs/tech-decisions.md) and [docs/learning-log.md](docs/learning-log.md).
 
## Features
 
### Working now
- [x] AI chat assistant (real LLM replies through a swappable `AiService` interface)
- [x] User accounts: register and log in (BCrypt-hashed passwords, JWT)
- [x] Saved chat history, private to each user
- [x] "My chats" sidebar: switch, rename, and delete chats
- [x] Failed AI calls are undone, so no unanswered messages are left behind
- [x] AI replies rendered as Markdown (lists, tables, code) with a Copy button
- [x] Streaming AI replies with a Stop button
- [x] Real page addresses (`/login`, `/register`, `/chat`), guarded routes, and a phone-friendly layout
- [x] PDF upload, private to each user, with the text read on the server: page count, preview, and a status (text ready, no text found)
- [x] Chat about a PDF: pick one of your documents when you start a chat, and the AI answers from its text. Short documents are sent whole. Long documents are cut into chunks and searched (BM25 keyword search), so the AI gets the parts that match each question
- [x] Sources: every answer about a document shows which pages it is based on, in a line under the answer that opens on a click
- [x] Summarize a whole document: a Summarize button reads the whole PDF in steps (parts, notes, final summary), shows the progress, can be stopped, and the summary is saved

### Planned

- [ ] Search by meaning (embeddings) for questions that use other words than the document
- [ ] AI email generator
- [ ] Resume checker
- [ ] Spam detector

## Tech Stack
 
| Layer | Technology |
|---|---|
| Frontend | React (Vite), JavaScript |
| Backend | Java 21, Spring Boot 4, Spring Security (JWT), Spring Data JPA |
| Database | MySQL 8 |
| AI | OpenAI-compatible LLM API (Groq free tier), behind an `AiService` interface |
| Documents | Apache PDFBox (text extraction), files on local disk, text in MySQL |
 
## Architecture
 
```
[ React (Vite) ]  --HTTP/JSON-->  [ Spring Boot REST API ]  --JDBC-->  [ MySQL ]
   Login, chat UI                   Controllers -> Services              users, chats,
   My chats sidebar                 JWT security, ownership checks       documents, texts
   Documents page                           |
                                            +--files-->  [ local disk (PDFs) ]
                                            |
                                            +--HTTPS-->  [ LLM API ]
```
 
## API
 
| Method and path | Auth | Purpose |
|---|---|---|
| `POST /api/auth/register` | open | Create an account |
| `POST /api/auth/login` | open | Log in, returns a JWT |
| `GET /api/auth/me` | token | Current user |
| `POST /api/chat` | token | Send a message, get the AI reply. For a new chat the body may contain `documentId` to chat about one of your documents. The reply has `sources` (which pages it is based on) for a chat about a document |
| `POST /api/chat/stream` | token | The same, but the reply arrives as a stream of events: `meta`, then `sources` (only for a document), then many `token`, then `done` |
| `GET /api/conversations` | token | My chats (with the document name and whether the document is long, if the chat is about a document) |
| `GET /api/conversations/{id}/messages` | token | Messages of one of my chats (answers about a document include their `sources`) |
| `PATCH /api/conversations/{id}` | token | Rename my chat |
| `DELETE /api/conversations/{id}` | token | Delete my chat |
| `POST /api/documents` | token | Upload a PDF (max 5 MB). Returns status, page count and preview |
| `GET /api/documents` | token | List my documents |
| `DELETE /api/documents/{id}` | token | Delete my document (chats about it become ordinary chats), and whether it has a summary |
| `GET /api/documents/{id}/summary` | token | The saved summary of my document (404 when there is none yet) |
| `POST /api/documents/{id}/summary/stream` | token | Write the summary of my document in steps, as a stream of events: `progress`, `token`, `done` |
 
## Security highlights
- Passwords hashed with BCrypt; never stored or logged
- Stateless JWT authentication (signed, short-lived)
- Every chat and document lookup includes the owner from the verified token, so other users' data returns 404
- Secrets live in a git-ignored `application-local.properties`; only a `.example` file is committed
- AI calls have timeouts, a message length limit, and a capped history; failures return a friendly 502 and details stay in the logs
- Uploads: size limit, file type checked by content, random file names, per-user ownership
- Uploads are checked by their first bytes, then parsed with a page cap. Unreadable files get a clean 422, and error replies never show stack traces, SQL or exception names
- Chat documents: only your own documents can be attached (404 otherwise), and document text is treated as untrusted data (prompt injection is reduced, with a test that the text cannot break out of its block)
- Document search runs on the server with no extra service, and the text of a document is only read for its owner
- Sources are worked out by the server from what it really sent to the AI, so the AI cannot invent them
- Summaries: only your own documents, a limit on the size, one summary at a time per document, a wait that keeps us under the AI's tokens-per-minute limit, and the text is treated as data in every step
## Run it locally
 
**Prerequisites:** JDK 21, Node.js 20 or newer, MySQL 8.
 
**1. Create the database** (in MySQL Workbench or the mysql shell):
 
```sql
CREATE DATABASE docmind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'docmind_user'@'localhost' IDENTIFIED BY 'CHOOSE_A_PASSWORD';
GRANT ALL PRIVILEGES ON docmind.* TO 'docmind_user'@'localhost';
FLUSH PRIVILEGES;
```
 
**2. Configure the backend.** In `backend/src/main/resources/`, copy `application-local.properties.example` to `application-local.properties` and fill in the values:
 
- the database password from step 1
- `app.jwt.secret`: a random value of at least 32 characters. In PowerShell:
```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```
 
- the AI: keep `app.ai.provider=fake` to run with no key, or set `groq` with your own API key and model
- optional: `app.ai.max-document-chars` (default 12000) sets how much document text the AI gets with each question. Shorter documents are sent whole, longer ones are searched for the best-matching parts. (Documents uploaded before Day 19 have no page numbers, upload them again to get them)
**3. Start the backend:**
 
```powershell
cd backend
.\mvnw spring-boot:run
```
 
**4. Start the frontend** (in a second terminal):
 
```powershell
cd frontend
npm install
npm run dev
```
 
Open http://localhost:5173, create an account, and start chatting. Upload a PDF on the Documents page to chat about it.
- optional: `app.summary.part-chars` (default 6000) and `app.summary.max-parts` (default 60) shape the summaries. For the free Groq plan set `app.ai.tokens-per-minute=6000`, so long summaries wait instead of failing. A summary of a long document then takes a few minutes
 
## Tests
 
```powershell
cd backend
.\mvnw test        # 91 tests: unit tests, PDF extractor, chunking, search and page tests, real-HTTP integration tests (in-memory database, fake AI)
 
cd ..\frontend
npm test           # 80 Vitest tests (request helper, stream reader, upload, documents page, chat page, sources, routes)
npm run e2e        # 8 Playwright browser tests (start the backend first, Playwright starts the frontend itself)

.\mvnw test        # 122 tests: unit tests, PDF extractor, chunking, search, page and summary tests, real-HTTP integration tests (in-memory database, fake AI)
npm test           # 109 Vitest tests (request helper, stream readers, upload, documents page, chat page, sources, summaries, routes)
npm run e2e        # 10 Playwright browser tests (start the backend first, Playwright starts the frontend itself)
```
 
## Project structure
 
```
backend/   Spring Boot API (ai, config, controller, dto, model, repository, service)
frontend/  React app (api helpers, auth context, components, pages) and e2e/ (Playwright tests)
docs/      learning-log.md and tech-decisions.md
```
 
## Progress
 
| Day | What was built | Status |
|---|---|---|
| 0 | Tools, GitHub repo, project structure | ✅ |
| 1 | Spring Boot backend with Maven | ✅ |
| 2 | React frontend connected to the backend (CORS) | ✅ |
| 3 | Chat screen with a fake reply over JSON | ✅ |
| 4 | Chat history saved in MySQL | ✅ |
| 5 | User registration with hashed passwords | ✅ |
| 6 | Login with JWT and a protected endpoint | ✅ |
| 7 | Login and register screens | ✅ |
| 8 | Private chats per user and a "My chats" sidebar | ✅ |
| 9 | Real AI replies behind an `AiService` interface | ✅ |
| 10 | Rename and delete chats, safe handling of failed AI calls | ✅ |
| 11 | Safe Markdown rendering, Copy button, smarter scrolling | ✅ |
| 12 | Streaming replies (Server-Sent Events) with a Stop button | ✅ |
| 13 | Automated tests (unit, real-HTTP integration, frontend) | ✅ |
| 14 | React Router, route guards, phone drawer, loading/error/empty states | ✅ |
| 15 | PDF upload with checks, private storage and a documents page | ✅ |
| 16 | Read the text of PDFs (PDFBox), status, page count, preview, browser tests | ✅ |
| 17 | Chat with a PDF (version 1: the first part of the text, with a warning) | ✅ |
| 18 | Smarter chat with long PDFs (chunks and keyword search) | ✅ |
| 19 | Sources: every answer says which pages it is based on | ✅ |
| 20 | Summarize a whole long document (map-reduce, progress, token budget) | ✅ |
| 21 | Database migrations with Flyway | 🔜 Next |
 
## Roadmap
Database migrations, search by meaning (embeddings), then the email generator, resume checker and spam detector, and finally rate limiting, refresh tokens, migrations, Docker, CI, and deployment.
 