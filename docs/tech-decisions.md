# DocMind AI: Technology Decisions
 
> A living document. Every time we pick a tool, we record **what** it is, **why** we chose it, **what the alternatives were**, and **why we did not choose them**.
> Status tags: ✅ In use | 🔜 Planned | ❓ Undecided
 
---
 
## 1. Project Description (Interview Pitch)
 
### 30-second version
> "DocMind AI is a full-stack AI workspace I built with React, Spring Boot, and MySQL. Users can sign up, chat with an AI assistant, upload PDFs and ask questions about them, summarize documents, generate professional emails, check resumes, and detect spam. All conversations are saved per user. I built it to learn how to integrate LLM APIs into a secure, production-style Java backend."
 
### 2-minute version
- **Problem:** Students, developers, and office workers waste time reading long documents and writing repetitive text. Existing AI tools are generic and don't keep organized history or work with their own files.
- **Solution:** One app with several AI tools behind a single login, where every chat and document is saved.
- **Users:** Students (summarize notes, ask questions), developers (understand technical PDFs and API docs), office employees (emails, reports), and teams (a base for an internal company assistant).
- **Architecture:** React frontend → REST API → Spring Boot backend → MySQL database, with the backend calling an external LLM API.
- **Key engineering challenges:** JWT authentication, secure file upload, extracting and chunking PDF text, prompt design, handling slow AI responses, keeping the API key secret.
 
### Architecture at a glance
 
```
[ React (Vite) ]  --HTTP/JSON-->  [ Spring Boot REST API ]  --JDBC-->  [ MySQL ]
   Chat UI, login,                  Controllers, Services,
   PDF upload                       Security (JWT), PDF processing
                                              |
                                              +--HTTPS-->  [ LLM API ]
```
 
**Restaurant analogy:** React = dining room, REST API = waiter, Spring Boot = kitchen, MySQL = pantry, LLM API = a famous guest chef.
 
---
 
## 2. Decision Summary Table
 
| # | Area | Choice | Status |
|---|---|---|---|
| 1 | Version control | Git + GitHub | ✅ |
| 2 | Editor | VS Code | ✅ |
| 3 | Backend language | Java 21 (LTS) | ✅ |
| 4 | Backend framework | Spring Boot | ✅ |
| 5 | Build tool | Maven | ✅ |
| 6 | Boilerplate reduction | Lombok | ✅ |
| 7 | Dev productivity | Spring Boot DevTools | ✅ |
| 8 | Database | MySQL | ✅ |
| 9 | Data access | Spring Data JPA (Hibernate) | ✅ |
| 10 | Authentication | Spring Security + JWT | ✅ |
| 11 | Frontend library | React | ✅ (Day 2) |
| 12 | Frontend tooling | Vite | ✅ (Day 2) |
| 13 | AI provider | Groq API (free tier, OpenAI-compatible), behind an `AiService` interface | ✅ |
| 14 | PDF text extraction | Apache PDFBox 3.0.7 | ✅ |
| 15 | Chat-with-PDF approach | Version 1 (Day 17): the first 12,000 characters. Version 2 (Day 18): chunks plus keyword search (BM25) for long documents. Later: embeddings | ✅ v1, ✅ v2, 🔜 v3 |
| 16 | Secrets handling | Environment variables | 🔜 |
| 17 | Frontend styling | Tailwind CSS or similar | ❓ |
| 18 | Deployment | Docker + a cloud host | ❓ |
| 19 | Cross-origin access | CORS config in Spring Boot | ✅ |
| 20 | HTTP calls from React | Built-in `fetch` | ✅ |
| 21 | Frontend language | JavaScript (JSX) | ✅ |
| 22 | Linting | ESLint | ✅ |
| 23 | Data format between React and Spring | JSON | ✅ |
| 24 | Request/response objects | Java records as DTOs | ✅ |
| 25 | Backend structure | Controller → Service layers | ✅ |
| 26 | Frontend state | React `useState` (no state library yet) | ✅ |
| 27 | Local DB credentials | Git-ignored `application-local.properties` (Spring profile) | ✅ |
| 28 | Schema management | Hibernate `ddl-auto=update` (development only) | ✅ |
| 29 | Chat data model | `Conversation` 1 → many `Message` | ✅ |
| 30 | Password hashing | BCrypt (`BCryptPasswordEncoder`) | ✅ |
| 31 | Input validation | Jakarta Bean Validation (`@Valid`) | ✅ |
| 32 | Email handling | Lowercased, unique constraint, 409 on duplicate | ✅ |
| 33 | JWT creation and checking | Spring Security OAuth2 resource server (Nimbus), HS256 | ✅ |
| 34 | Token lifetime | 60 minutes, configurable | ✅ |
| 35 | Login error handling | One generic 401 message | ✅ |
| 36 | Where the token is stored | `localStorage` (for now) | ✅ |
| 37 | Auth state in React | React Context (`AuthProvider` + `useAuth`) | ✅ |
| 38 | API calls from React | One `request()` helper around `fetch` | ✅ |
| 39 | Screen switching | Conditional rendering (no router yet) | ✅ |
| 40 | Access control for chats | Ownership check in the service layer (`findByIdAndUserId`) | ✅ |
| 41 | Response for someone else's chat | 404 Not Found (not 403) | ✅ |
| 42 | Chat ownership model | `Conversation` many-to-one `User` | ✅ |
| 43 | Dev data migration | Delete old test data before adding the required `user_id` | ✅ |
| 44 | AI abstraction | `AiService` interface with fake and real implementations | ✅ |
| 45 | HTTP client for the AI call | Spring `RestClient` | ✅ |
| 46 | Chat memory strategy | Resend the last 20 messages each call | ✅ |
| 47 | AI failure handling | `AiException`, then 502 to the client, details only in logs | ✅ |
| 48 | AI secrets | API key in git-ignored `application-local.properties` | ✅ |
| 52 | Rendering AI replies | `react-markdown` + `remark-gfm` (no raw HTML) | ✅ |
| 53 | Copy to clipboard | Clipboard API with a fallback | ✅ |
| 54 | Chat auto-scroll | Follow new messages only when the reader is at the bottom | ✅ |
| 55 | Streaming from server to browser | Server-Sent Events (`SseEmitter`) | ✅ |
| 56 | Reading the stream in React | `fetch` + `ReadableStream` (not `EventSource`) | ✅ |
| 57 | Threading for streams | Java 21 virtual threads | ✅ |
| 58 | Stream protocol | Named events `meta`, `token`, `done`, `error` with JSON data | ✅ |
| 59 | Stopped or failed streams | Undo the saved user message; save the reply only when complete | ✅ |
| 60 | Test strategy | Unit tests with mocks, real-HTTP integration tests, and frontend unit tests | ✅ |
| 61 | Test database | H2 in-memory (MySQL mode) with a `test` profile | ✅ |
| 62 | Backend test tools | JUnit, Mockito, AssertJ, JDK `HttpClient` (no extra libraries) | ✅ |
| 63 | Frontend test runner | Vitest | ✅ |
| 64 | AI in tests | `app.ai.provider=fake` | ✅ |
| 65 | Page routing | React Router (declarative `<Routes>`) | ✅ |
| 66 | Access control in the UI | Layout-route guards (`ProtectedRoute`, `PublicOnlyRoute`) | ✅ |
| 67 | Styling | Plain CSS with CSS variables | ✅ |
| 68 | Small-screen layout | Off-canvas drawer for the chat list | ✅ |
| 69 | Loading, error, and empty states | Explicit states for each async screen | ✅ |
| 70 | Component tests | Vitest + jsdom + Testing Library | ✅ |
| 71 | File upload format | `multipart/form-data` with Spring `MultipartFile` | ✅ |
| 72 | Upload size limit | 5 MB per file, set in `spring.servlet.multipart`, with a clean 413 | ✅ |
| 73 | File type check | The first bytes (`%PDF-`), not the name or Content-Type | ✅ |
| 74 | Where files live | Local folder (`app.storage.dir`), random UUID names, metadata in MySQL | ✅ |
| 75 | The person's file name | Stored for display only, cleaned, never used as a path | ✅ |
| 76 | Document ownership | `documents.user_id` plus `findByIdAndUserId`, 404 for others | ✅ |
| 77 | Delete order | Database row first, then the file | ✅ |
| 78 | Upload progress in React | `XMLHttpRequest` for uploads, `fetch` for everything else | ✅ |
| 79 | Checks in the browser | Quick validation for user experience, the server decides | ✅ |
| 80 | Error responses | No stack traces, exception names or messages in error bodies (explicit settings) | ✅ |
| 81 | When the PDF is read | During the upload request (max 5 MB and 200 pages) | ✅ |
| 82 | Order of upload checks | First bytes, then parse, then disk, then database | ✅ |
| 83 | Unreadable, locked or too long PDFs | HTTP 422 with no details, and a 200-page cap | ✅ |
| 84 | PDFs with no text | Accepted as NO_TEXT, OCR is a future improvement | ✅ |
| 85 | Where the full text lives | Own table `document_texts` (LONGTEXT, lazy), 300-character preview on the document | ✅ |
| 86 | Status column type | VARCHAR through `@JdbcTypeCode`, not a MySQL enum | ✅ |
| 87 | Showing document status | Badge, page count and preview, an unknown status is shown as it is | ✅ |
| 88 | Browser end-to-end tests | Playwright, 10 flows, run by hand against the running app | ✅ |
| 89 | How a chat is tied to a document | `conversations.document_id`, chosen when the chat starts and fixed afterwards | ✅ |
| 90 | What the AI receives | A short document whole. A long one: the best-matching excerpts (up to about 12,000 characters) in a marked block | ✅ |
| 91 | Document text as untrusted input | Marked as data, its tags are defused, and the AI can only write text (prompt injection reduced, not removed) | ✅ |
| 92 | Deleting a document that chats use | The chats are detached and become ordinary chats | ✅ |
| 93 | Where the "long document" number lives | `app.ai.max-document-chars` on the server (it is also the size of what is sent), one mirrored copy in React (`LONG_DOCUMENT_CHARS`) for a hint only | ✅ |
| 94 | Choosing a document in the UI | Dropdown on a new chat, a ribbon, and a 📄 mark in the chat list | ✅ |
| 95 | Testing the chat page | Component tests of the real page with a mocked API, plus Playwright flows | ✅ |
| 96 | Chunking | About 1,000 characters per chunk, 150 characters of overlap, cut at paragraph, sentence or word, a chunk is only a start and an end position | ✅ |
| 97 | Ranking chunks | BM25 keyword search in memory (no embeddings, no MySQL FULLTEXT, no search server) | ✅ |
| 98 | When chunks are made | At question time, nothing is stored (no chunk table) | ✅ |
| 99 | Which parts the AI gets | Short: whole. Long: the first chunk, the best matches, their neighbours, in document order with [...] gaps, or an even spread when the question has no useful words | ✅ |
| 100 | Follow-up questions | The search uses the words of the last two questions | ✅ |
| 101 | The "long document" flag | `documentLong` in the API (replaces `documentTruncated`), and new wording on the screen | ✅ |
| 102 | Testing the search | Plain Java unit tests, a mocked-AI chat test, a real-HTTP test with a fake AI that reports the words it received, and a robot test about the last page | ✅ |
| 103 | Where page numbers come from | A page break character after every page in the stored text, and a binary search | ✅ |
| 104 | How the PDF text is read | One page at a time, with our own page break (an empty page keeps its place) | ✅ |
| 105 | Who works out the sources | The server, from exactly what it sent (not the AI) | ✅ |
| 106 | The shape of the sources | WHOLE, PAGES (page ranges) or EXCERPTS (page numbers unknown) | ✅ |
| 107 | Where the sources are kept | Saved with each answer (`messages.sources`, a short text) | ✅ |
| 108 | How the sources reach the screen | A `sources` event in the stream before the first word, and a field in the normal reply and in the message list | ✅ |
| 109 | Showing the sources | A "Sources" line under the answer that opens on a click | ✅ |
| 110 | Documents uploaded before Day 19 | "Parts of the document", upload again for page numbers, no fill-in job | ✅ |
| 111 | Testing the sources | Unit tests, mocked-AI tests, real-HTTP tests, frontend tests and robot checks | ✅ |
| 112 | Summarizing a long document | Map-reduce: parts, notes, combined notes, final summary (not a sample, not one big request) | ✅ |
| 113 | Cutting the document into parts | About 6,000 characters, cut at page or paragraph borders, no overlap | ✅ |
| 114 | Combining the notes | In steps, in groups of at most 12,000 characters, until they fit one request | ✅ |
| 115 | The tokens-per-minute limit | A `TokenBudget` that waits before an AI call (`app.ai.tokens-per-minute`, 0 = off) | ✅ |
| 116 | Progress for a long job | A `progress` event, then `token` events, over Server-Sent Events, with a Stop button | ✅ |
| 117 | Where the summary is kept | `documents.summary` and `summarized_at`, `hasSummary` in the list | ✅ |
| 118 | Refusing early | 404, 400, 422 (more than 60 parts) and 409 (already running), before the stream starts | ✅ |
| 119 | Text in summary prompts | Marked as data in every step, also the notes between steps | ✅ |
| 120 | The summary on screen | A Summarize button, a progress bar, Stop, and a panel with the summary | ✅ |
| 121 | Testing the summary | Plain Java tests, a fake clock, mocked-AI service tests, real-HTTP tests and robot tests with a short document | ✅ |
| 122 | Checking text in tests | `expect.stringMatching` instead of a regular expression inside `toMatchObject` | ✅ |

---
 
## 3. Detailed Decisions
 
### 3.1 Git + GitHub ✅
- **What:** Git tracks every version of the code. GitHub stores it online.
- **Why we chose it:** Industry standard. A public repo with daily commits works as a portfolio and proves consistency to recruiters. It's also our backup.
- **Alternatives:** GitLab, Bitbucket, Azure DevOps.
- **Why not those:** They are all good and work the same way with Git. GitHub has the largest developer community, and recruiters look at GitHub profiles first.
- **Interview line:** "I committed daily with conventional commit messages like `feat:` and `fix:` so the history is readable."
 
### 3.2 Java 21 (LTS) ✅
- **What:** The programming language of the backend.
- **Why we chose it:** Java is widely used for enterprise backends. It is strongly typed, so many mistakes are caught before running. Version 21 is a Long-Term Support release, so it gets updates for years and supports modern features (records, pattern matching, virtual threads).
- **Alternatives:** Python (Django/FastAPI), Node.js (Express/NestJS), C# (.NET), Go.
- **Why not those:**
  - *Python:* Great for AI and quick prototyping, but I wanted to build strong Java and Spring skills, which are in high demand for backend roles.
  - *Node.js:* Would let us use JavaScript everywhere, but weaker typing makes large codebases harder to maintain, and it wouldn't teach enterprise Java.
  - *C# / Go:* Excellent, but outside the stack I'm targeting.
- **Why Java 21 and not 17 or 25:** 21 is an LTS release with wide framework support. Non-LTS versions are supported for a short time only.
- **Interview line:** "The AI part is just an HTTP call, so the language doesn't limit us. I chose Java to practice production-grade backend design."
 
### 3.3 Spring Boot ✅
- **What:** A Java framework that gives a ready-made web server and structure for building REST APIs.
- **Why we chose it:** Auto-configuration means little setup. It has a mature ecosystem: security, database access, validation, testing. It is the most common Java backend framework in job listings.
- **Alternatives:** Quarkus, Micronaut, Jakarta EE, plain Java with a library like Javalin.
- **Why not those:**
  - *Quarkus / Micronaut:* Faster startup and lower memory, but smaller communities and fewer tutorials. Their advantages matter more for serverless and large-scale deployments.
  - *Jakarta EE:* More configuration, and heavier to learn.
  - *Plain Java:* We would have to build security, JSON handling, and dependency injection ourselves.
- **Interview line:** "Spring Boot handles the plumbing, so I could focus on business logic and security."
 
### 3.4 Maven ✅
- **What:** Downloads libraries and builds the project. Dependencies are listed in `pom.xml`.
- **Why we chose it:** It's the default in Spring Initializr and in most tutorials, so help is easy to find. The XML structure is predictable. The `mvnw` wrapper means nobody needs Maven installed.
- **Alternatives:** Gradle.
- **Why not Gradle:** Gradle is faster on big projects and more flexible, but its scripts (Groovy/Kotlin) have a steeper learning curve. Maven's rigid structure is better for learning, and build speed doesn't matter for a project this size.
 
### 3.5 Lombok ✅
- **What:** Generates repetitive Java code (getters, setters, constructors) from annotations like `@Getter` and `@Data`.
- **Why we chose it:** Keeps entity and DTO classes short and readable.
- **Alternatives:** Java `record` types, IDE-generated code, writing it by hand.
- **Why not those:** Records are great for immutable DTOs, and we may use them there. But JPA entities need a no-argument constructor and mutable fields, which records don't support. So Lombok is the practical choice for entities.
- **Trade-off to mention:** Lombok hides code, which can confuse beginners and some tools. We accept that for readability.
 
### 3.6 Spring Boot DevTools ✅
- **What:** Automatically restarts the app when code changes.
- **Why we chose it:** Saves time during development.
- **Alternatives:** Manual restart, JRebel (paid).
- **Why not those:** Manual restarts waste time, and JRebel costs money. DevTools is free and built in. It is disabled in production builds automatically.
 
### 3.7 Spring Web (REST API) ✅
- **What:** The Spring module for building HTTP endpoints (`@RestController`).
- **Why we chose it:** Standard way to expose JSON endpoints that React can call.
- **Alternatives:** Spring WebFlux (reactive), GraphQL, gRPC.
- **Why not those:**
  - *WebFlux:* Helps with very high concurrency but makes code harder to write and debug. Spring MVC with Java 21 virtual threads handles our load fine.
  - *GraphQL:* Useful when clients need flexible queries. Our API has simple, fixed operations, so REST is simpler.
  - *gRPC:* Meant for service-to-service calls, and browsers don't support it directly.
 
### 3.8 Why we did NOT add Security and JPA on Day 1 ✅
- **Decision:** Start with Spring Web, Lombok, and DevTools only.
- **Reason:** Spring Data JPA crashes on startup if no database is configured, and Spring Security locks every endpoint behind a login by default. Adding tools one at a time lets us understand each one and debug problems in isolation.
- **Interview line:** "I added dependencies incrementally so every failure had a single, obvious cause."
 
---
 
### 3.9 MySQL ✅
- **What:** Relational database storing users, chats, messages, and document metadata.
- **Why we chose it:** Our data is structured and related (a user has many chats, a chat has many messages), which fits tables and foreign keys. MySQL is free, widely used, and has good Spring support. Workbench makes inspection easy.
- **Alternatives:** PostgreSQL, MongoDB, H2 (in-memory), SQLite.
- **Why not those:**
  - *PostgreSQL:* Equally valid, and has better built-in vector search (pgvector). It's a strong candidate if we add embeddings later. MySQL was already installed and is very common in job listings.
  - *MongoDB:* Flexible documents suit chat logs, but our data has clear relationships, and SQL joins are a skill worth practicing.
  - *H2 / SQLite:* Good for tests, but not representative of a real deployment.
- **What we store vs. not:** Uploaded PDF files go on disk (or cloud storage). The database stores only metadata and extracted text.
 
### 3.10 Spring Data JPA + Hibernate ✅
- **What:** Maps Java classes to database tables, so we write less SQL.
- **Why we chose it:** Standard in Spring projects. Repository interfaces give us CRUD operations with almost no code.
- **Alternatives:** Plain JDBC / JdbcTemplate, MyBatis, jOOQ.
- **Why not those:** JDBC means a lot of repetitive code. MyBatis and jOOQ give finer SQL control, but JPA is more common and quicker to start with.
- **Related:** We'll use Flyway or Liquibase later if we want versioned schema changes. Otherwise `ddl-auto=update` is acceptable for development only.
 
### 3.11 Spring Security + JWT ✅
- **What:** Login and protection of endpoints. After login, the server gives a signed token (JWT). The browser sends it with each request.
- **Why we chose it:** JWT is stateless, so the server doesn't need to store sessions. It works well with a separate React frontend. Passwords will be hashed with BCrypt, never stored in plain text.
- **Alternatives:** Server sessions with cookies, OAuth2 / "Login with Google", Auth0 / Firebase Auth, Keycloak.
- **Why not those:**
  - *Sessions:* Simple and secure, but need server-side state, which complicates scaling.
  - *OAuth2 / third-party auth:* Good for production, but hides the learning. We may add Google login later as an extra.
  - *Keycloak/Auth0:* Overkill for a learning project, but worth knowing for enterprise.
- **Known trade-off:** JWTs can't be revoked easily before they expire. We keep expiry short and can add refresh tokens.
 
### 3.12 React ✅
- **What:** JavaScript library for building the user interface from components.
- **Why we chose it:** Largest ecosystem and job market. Component structure suits a chat UI, upload forms, and history lists.
- **Alternatives:** Angular, Vue, Svelte, server-rendered pages (Thymeleaf).
- **Why not those:**
  - *Angular:* Full framework with more built-in structure, but heavier to learn.
  - *Vue / Svelte:* Excellent and simpler, but smaller job market.
  - *Thymeleaf:* Keeps everything in Java, but less interactive, and a separate frontend teaches how real apps are structured.
 
### 3.13 Vite ✅
- **What:** Tool that creates and runs the React project.
- **Why we chose it:** Very fast startup and instant updates. It is the current recommended way to start React projects.
- **Alternatives:** Create React App (CRA), Next.js, Parcel.
- **Why not those:**
  - *CRA:* No longer maintained and slow, so React's own docs no longer recommend it.
  - *Next.js:* Powerful (server rendering, routing) but adds concepts we don't need, since our backend is Spring Boot.
 
### 3.14 LLM API (AI provider) ✅
- **What:** An external AI model we call over HTTPS to chat, summarize, write emails, check resumes, and detect spam.
- **Why we chose it:** Hosted models give high quality without GPUs or training. Most of our features are the same call with different **prompts**.
- **Alternatives:** OpenAI, Google Gemini, local models (Ollama, Llama), training our own model, Hugging Face.
- **Why not those:**
  - *Local models:* Free and private, but need a strong computer, and quality is lower on typical laptops.
  - *Training our own:* Needs large data and money, and isn't needed for these tasks.
  - *Which hosted provider:* Groq (see the Day 9 decisions below). We hide the provider behind an `AiService` interface so we can swap providers without changing controllers.
- **Spam detector note:** A traditional ML classifier (Naive Bayes, etc.) is cheaper at scale, but an LLM needs no training data, so it's the faster option for this project. We note the trade-off in interviews.
- **Security rule:** The API key lives in an environment variable and is never committed. The browser never sees it, because only the backend calls the AI.
- **Why Groq (Day 9):** It has a single HTTPS endpoint, simple authentication (an API key header), clear documentation, and models with large context windows, which should help with PDF chat later. I have not benchmarked providers against each other yet. Because the provider sits behind `AiService`, comparing OpenAI, Gemini, or a local model means writing one new class, and the result of that comparison will be recorded here.
- **Dev tip:** Use the small, cheap model tier for development, and the fake provider for work that doesn't need real AI.
- **Decision (Day 9):** We use the groq API on its free tier with the open-weight model `openai/gpt-oss-120b`, because I have no budget for a paid API. Groq exposes an OpenAI-compatible `/chat/completions` endpoint. As of October 2026 its published free limits for this model are 30 requests/min, 1,000 requests/day, 8,000 tokens/min, and 200,000 tokens/day (these change, so re-check).
- **Why not a paid provider (Anthropic, OpenAI):** Cost. Because of the `AiService` interface, switching later means writing one class or changing a base URL.
- **Trade-offs:** Free tiers have rate limits, quality differs by model, and prompts may be handled under the provider's free-tier data terms, so I will not send private documents until I have read them.
- **Other free options considered:** Google Gemini, OpenRouter free models, Mistral free mode, and local Ollama.
- **Day 20:** A summary makes many AI calls in a row, so a `TokenBudget` keeps us under the tokens-per-minute limit (see 3.115).
 
### 3.15 Apache PDFBox ✅
- **What:** Java library that opens a PDF and reads its text and page count. We use `Loader.loadPDF(bytes)` and `PDFTextStripper` (PDFBox 3.0.7), one page at a time (see 3.104).
- **Why we chose it:** Free (Apache 2.0 license), pure Java, one dependency. It can also build PDFs, so our tests create real PDFs instead of depending on files lying around.
- **Alternatives:** Apache Tika, iText, sending the PDF directly to an AI model that accepts files, OCR (Tesseract).
- **Why not those:**
  - *iText:* Powerful, but its open-source license (AGPL) has restrictions that matter for commercial use.
  - *Tika:* Handles many file types, which is nice later (DOCX), but is heavier than we need for PDFs.
  - *Direct PDF to AI:* Possible with some providers, but extracting text ourselves lets us store it, chunk it, and control cost.
  - *OCR:* Needed only for scanned PDFs. Planned as a future improvement (see 3.84).
- **How we use it safely:** A PDF from a stranger is untrusted input. We check the first bytes first (3.73), cap the pages at 200, open it with try-with-resources, and turn every library failure into a clean 422 (3.83).
- **Limits today:** No OCR, so scans have no text. The order of text in complex layouts (columns, tables) can be imperfect. A tricky file could still use a lot of memory, and the 5 MB and 200-page caps reduce that.
- **Interview line:** "PDFBox reads the text on the server. I treat the PDF as untrusted input: a type check, a page cap, and every parser failure becomes a clean 422."
 
### 3.16 Chat with PDF: chunking + retrieval (RAG) (versions 1 and 2 ✅, version 3 🔜)
- **What:** Split the PDF text into chunks, find the chunks relevant to the question, and send only those to the AI with the question.
- **Why:** Sending an entire long PDF with every message is slow and expensive, and may exceed the model's context limit.
- **Plan (start simple, improve later):**
  1. *Version 1 (done on Day 17):* The document text goes to the AI with every question, cut at 12,000 characters, and the person is told when it was cut (see 3.90).
  2. *Version 2 (done on Day 18):* Long documents are cut into chunks, the chunks are ranked by keyword match (BM25), and the best parts are sent (see 3.96 to 3.100).
  3. *Version 3 (stretch):* Embeddings plus a vector store.
- **Sources (Day 19):** Answers now say which pages they are based on (see 3.103 to 3.109).
- **Summaries (Day 20):** A summary of the whole document is a separate feature that reads every part (see 3.112 to 3.118).
- **Alternatives for the vector part:** pgvector, Pinecone, Chroma, Elasticsearch.
- **Why not now:** A vector database adds infrastructure and learning load. We prove the product works with simple retrieval first.
- **Interview line:** "I started with the simplest thing that works and upgraded only when I could explain why."
 
### 3.17 Secrets: environment variables 🔜
- **What:** API keys and passwords live outside the code.
- **Why:** Committed secrets get stolen by bots within minutes. `.env` and `application-local.properties` are in `.gitignore`.
- **Alternatives:** Hard-coding (never), Vault, cloud secret managers.
- **Why not those:** Vault and cloud managers are the right answer in production, but env variables are enough here.
 
### 3.18 Styling: plain CSS with CSS variables ✅
- **What:** Hand-written CSS. Colors and sizes live in CSS variables in `index.css`, and dark mode comes from `color-scheme` plus a few variable overrides.
- **Why we chose it:** The whole stylesheet is a few hundred lines, so the cost of learning and configuring a new system is higher than the benefit. Variables give one place to change the look.
- **Alternatives:** Tailwind CSS, a component library (MUI, Chakra), CSS Modules, styled-components.
- **Why not those:**
  - *Tailwind:* Very productive at scale, but it needs build setup and fills the markup with utility classes, which is a lot to learn while also learning React and Spring.
  - *MUI / Chakra:* Quick and accessible by default, but heavy and they hide how layouts really work.
  - *CSS Modules / styled-components:* Useful for bigger teams, and unnecessary for one small app.
- **Trade-off:** More hand-written accessibility work. Revisit if the UI grows a lot (for example the PDF screens).
- **Interview line:** "I chose plain CSS with variables because the app is small, and I would switch to Tailwind or a component library if the interface grew."
 
### 3.19 Deployment ❓
- Options: Docker + Render / Railway / AWS, or a VPS.
- To be decided in Week 8.
 
### 3.20 CORS configuration ✅
- **What:** CORS (Cross-Origin Resource Sharing) is a browser rule. A page from one address (localhost:5173) may read responses from another (localhost:8080) only if that server allows it.
- **Why we chose it:** A global `WebMvcConfigurer` allows only our React origin on `/api/**`. The rule lives in one place instead of on every controller.
- **Alternatives:** `@CrossOrigin` on each controller, a Vite dev proxy, allowing all origins (`*`).
- **Why not those:**
  - *`@CrossOrigin` per controller:* Easy to forget on new controllers.
  - *Vite proxy:* Good dev-only trick, but it hides the problem and does not exist in production.
  - *Allow `*`:* Works, but unsafe once we use login tokens.
- **Trade-off / note:** When we add Spring Security, CORS must also be enabled there, or login requests will be blocked.
- **Interview line:** "CORS is enforced by the browser, not the server. My request reached Spring Boot, but the browser blocked the response until the server sent the allowed-origin header."
 
### 3.21 fetch (built-in) vs Axios ✅
- **What:** `fetch` is the browser's built-in way to call an API.
- **Why we chose it:** No extra library, and it teaches how HTTP calls really work.
- **Alternatives:** Axios, TanStack Query (React Query), SWR.
- **Why not those:**
- *Axios:* Nicer syntax and automatic JSON handling, but an extra dependency. We may adopt it when we add login tokens.
- *TanStack Query:* Great for caching and loading states, but adds concepts. A possible upgrade later.
- **Update (Day 7):** We stayed with `fetch` and wrapped it in a `request()` helper (see 3.42) instead of adopting Axios.
 
### 3.22 JavaScript vs TypeScript ✅
- **What:** We use plain JavaScript (JSX) for the React code.
- **Why we chose it:** One new thing at a time, since we're already learning React and Spring Boot together.
- **Alternatives:** TypeScript.
- **Why not TypeScript now:** It catches many bugs and is common in jobs, but adds setup and syntax to learn. A good stretch goal to migrate to later.
 
### 3.23 ESLint (linter) ✅
- **What:** A tool that checks JavaScript/React code for likely mistakes and style problems as I write it.
- **Why we chose it:** The long-standing standard in React projects, so the skill carries over to most teams and job listings.
- **Alternatives:** Oxlint, Biome, no linter.
- **Why not those:**
  - *Oxlint / Biome:* Much faster and promising, but newer and less common in teams today. Speed does not matter at our project size.
  - *No linter:* Bugs like unused variables would only show up at runtime.
- **Interview line:** "I used ESLint so common mistakes were caught as I typed, not in the browser."
 
### 3.24 JSON + DTOs as Java records ✅
- **What:** React and Spring Boot exchange JSON. DTOs (`ChatRequest`, `ChatResponse`) describe the exact shape of each message. We write them as Java `record`s.
- **Why we chose it:** A DTO makes the API contract explicit. Records are short and immutable, which fits one-way data carriers.
- **Alternatives:** `Map<String, Object>`, database entities used directly as API objects, Lombok `@Data` classes.
- **Why not those:**
  - *Maps:* No type safety, so typos only fail at runtime.
  - *Entities as API objects:* Leaks database structure (like password hashes) and couples the API to the database.
  - *Lombok classes:* Work fine, but records need no library for simple carriers.
- **Interview line:** "I use DTOs so the API contract is separate from the database model, and records keep them short and immutable."
 
### 3.25 Controller → Service layering ✅
- **What:** The controller handles HTTP (receive request, return status). The service holds the business logic.
- **Why we chose it:** Each class has one job. The service can later call the AI API or the database without changing HTTP code, and it can be tested without a web server.
- **Alternatives:** Everything in the controller, or heavier architectures (hexagonal / clean architecture) from day one.
- **Why not those:**
  - *All in controller:* Becomes unreadable once AI and database code arrive.
  - *Full clean architecture:* Too heavy for the current size. We add structure when there is a reason.
- **Related:** Constructor injection (Spring passes `ChatService` into the controller) instead of `@Autowired` on fields, because dependencies are explicit and easy to test.
- **Interview line:** "The controller only deals with HTTP. The service is where the AI call will live, so swapping providers won't touch the controller."
 
### 3.26 React state with useState ✅
- **What:** The chat screen keeps messages, input text, and a loading flag in `useState`.
- **Why we chose it:** The state belongs to one screen, so built-in hooks are enough.
- **Alternatives:** Redux Toolkit, Zustand, React Context, TanStack Query.
- **Why not those:**
  - *Redux / Zustand:* Useful when many screens share state. We have one screen so far.
  - *Context:* We'll likely use it for the logged-in user later.
  - *TanStack Query:* Helpful for caching server data, a possible upgrade when we load chat history.
- **Interview line:** "I add a state library only when state is shared across screens. Until then, useState keeps things simple."
 
### 3.27 Chat data model: Conversation + Message ✅
- **What:** Two tables. `conversations` (id, title, created_at) and `messages` (id, conversation_id, role, content, created_at).
- **Why we chose it:** One chat has many messages, which is a classic one-to-many relationship. Separate tables let us list chats cheaply and load one chat's messages when it is opened. It also gives us a place to attach the user later.
- **Alternatives:** A single messages table with a loose chat-id string, one JSON column holding the whole chat, a document database (MongoDB).
- **Why not those:**
  - *Single table:* No clean place for chat-level data (title, owner).
  - *JSON column:* Rewriting the whole chat on every message, and hard to query.
  - *MongoDB:* Reasonable for chat logs, but our data is relational and SQL joins are a skill worth practicing.
- **Details worth mentioning:** `role` is stored as a string enum (`EnumType.STRING`), so reordering the enum cannot silently corrupt old rows. `content` is `TEXT`, since the default 255-character column would fail on long messages. Timestamps are `Instant` (UTC). The relation is `LAZY` to avoid loading data we don't need.
- **Interview line:** "I stored enums as strings so a reordered enum could never change the meaning of existing data."
- **Update (Day 8):** `conversations` now has a required `user_id` (see 3.46).
 
### 3.28 Dedicated DB user + git-ignored credentials ✅
- **What:** The app connects as `docmind_user`, which has rights only on the `docmind` database. Its password is in `application-local.properties`, ignored by Git. A `.example` copy shows the format.
- **Why we chose it:** Least privilege limits the damage if the app is compromised, and a committed password is leaked permanently, because Git history keeps it.
- **Alternatives:** Connecting as root, hard-coding the password, environment variables, a secrets manager (Vault, cloud).
- **Why not those:**
  - *root:* Full control of the whole server.
  - *Hard-coded:* Ends up on GitHub.
  - *Env vars / secrets manager:* The right choice for deployment, and we'll switch when we deploy. A local profile file is the simplest safe option for development.
- **Interview line:** "I verified with `git check-ignore` that the credentials file was ignored before my first commit."
 
### 3.29 Schema management: ddl-auto=update ✅
- **What:** Hibernate creates and updates tables from the entity classes at startup.
- **Why we chose it:** Fast iteration while the model is changing every day.
- **Alternatives:** Flyway or Liquibase (versioned SQL migrations), hand-written SQL scripts.
- **Why not those (yet):** Migrations are the correct approach for production, because every schema change is reviewed, versioned, and repeatable. `ddl-auto=update` can't safely rename or drop columns and gives no history. Planned: switch to Flyway before deployment.
- **Interview line:** "ddl-auto=update is for development. For production I'd use Flyway migrations so schema changes are versioned and reviewable."
 
### 3.30 No transaction around slow calls ✅
- **What:** `ChatService.chat()` saves the user message, then calls the (slow) reply generator, then saves the reply. Each save is its own short transaction.
- **Why we chose it:** A transaction holds a database connection. Wrapping a 1 to 5 second AI call in one would tie up connections, and under load the connection pool would run out.
- **Alternatives:** `@Transactional` on the whole method.
- **Trade-off:** If the AI call fails, the user's message is already saved (acceptable, and even useful for retrying), but the chat has no reply.
- **Interview line:** "I keep transactions short and never hold one open across an external API call."
 
### 3.31 Known limitations (temporary) ✅
- **Active chat is remembered in the browser's localStorage.** This is a stopgap until login exists, when the server will list each user's own chats.
- **Conversation ids are sequential and unprotected.** Anyone who guesses `/api/conversations/2/messages` can read it. This is fixed in Week 2 by tying conversations to users and checking ownership on every request.
- **Interview line:** "I know the endpoint has no authorization yet. It's the first thing the login work fixes."
 
### 3.32 Password hashing with BCrypt ✅
- **What:** Passwords are run through BCrypt before saving. Only the 60-character hash is stored.
- **Why we chose it:** BCrypt is deliberately slow (so brute-forcing is expensive) and adds a random salt (so identical passwords produce different hashes). It's the default in Spring Security and widely trusted.
- **Alternatives:** Argon2, scrypt, PBKDF2, SHA-256 or MD5 (plain hashes), storing the password as is.
- **Why not those:**
  - *Plain MD5/SHA-256:* Built to be fast, so attackers can test billions of guesses per second. Not suitable for passwords.
  - *Storing as-is:* One database leak exposes every account (and people reuse passwords elsewhere).
  - *Argon2 / scrypt:* Stronger against specialized hardware and a fine upgrade. Spring supports them, and BCrypt is the safe, well-understood default.
- **Known limit:** BCrypt only uses the first 72 bytes, so we cap passwords at 72 characters.
- **Interview line:** "I never store or log passwords. BCrypt is slow on purpose and salts each hash, so even two users with the same password have different hashes."
 
### 3.33 Input validation with Bean Validation ✅
- **What:** Rules like `@Email`, `@NotBlank`, and `@Size` are written on the request DTO, and `@Valid` in the controller enforces them. A broken rule gives 400 Bad Request.
- **Why we chose it:** The rules live beside the data they describe, and the controller stays short.
- **Alternatives:** Manual `if` checks in the controller or service, validating only in React.
- **Why not those:**
  - *Manual checks:* Repetitive and easy to forget.
  - *Only in React:* Users (or attackers) can call the API directly, so the server must always validate.
- **Interview line:** "Frontend validation is for user experience. Backend validation is for security."
 
### 3.34 Email handling and duplicate protection ✅
- **What:** Emails are trimmed and lowercased before saving. A pre-check returns 409 Conflict, and a database `unique` constraint is the safety net for simultaneous requests.
- **Why we chose it:** Without normalizing, `A@x.com` and `a@x.com` could become two accounts. The pre-check alone has a race condition, and the constraint closes it.
- **Alternatives:** Pre-check only, constraint only.
- **Why not those:** Pre-check only can still produce duplicates when two requests arrive at the same moment. Constraint only gives an ugly 500 error unless we catch it.
- **Trade-off:** Returning "email already registered" tells an attacker which emails have accounts (user enumeration). Many apps accept this for better user experience. Rate limiting on this endpoint is a future improvement.
 
### 3.35 Security configuration decisions ✅
- **What:** A `SecurityFilterChain` that turns on CORS, disables CSRF, uses stateless sessions, opens `/api/auth/**` and `/api/hello`, and requires authentication for everything else.
- **Why we chose it:** The API will use tokens in headers, not cookies. CSRF attacks rely on the browser automatically sending cookies, so with a header token they don't apply. Stateless means no server-side session to manage.
- **Alternatives:** Cookie sessions with CSRF protection, Spring's default form login, HTTP Basic.
- **Why not those:**
  - *Cookie sessions + CSRF:* A valid approach (and often simpler for same-site apps), but our React app is a separate origin and we want a mobile-friendly API.
  - *Form login / Basic:* Meant for server-rendered pages, not a JSON API with a separate frontend.
- **Reminder:** This is the "CORS must also be enabled in Spring Security" note from 3.20, now in practice. Without `.cors(...)`, the browser's preflight request is blocked.
- **Gotcha:** `/error` must be permitted. Spring Boot forwards every error response (400, 409, 404) to `/error`. If Security locks it, all errors are replaced by a generic 403 and the real cause is hidden.
 
### 3.36 Known limitations (current) ✅
- **Token in localStorage** is readable by injected scripts (see 3.40).
- **No refresh tokens:** users must log in again after 60 minutes.
- **No rate limiting** on register, login, uploads or the AI endpoint, and no email verification. One user could also fill the disk (there is no storage quota per user).
- **Free-tier AI limits:** an HTTP 429 from the provider can interrupt long chats. A chat about a document sends up to about 3,000 tokens of document text with every question, so the free limit of 8,000 tokens per minute (see 3.14) allows only a few questions per minute.
- **Deleting a chat or a document** uses `window.confirm` and cannot be undone.
- **Streaming:** the Markdown of the whole reply is re-parsed for every piece (fine at these sizes). An interrupted reply is discarded, not resumed, and there are no reconnects.
- **No syntax highlighting** in code blocks, and Copy copies Markdown, not rich text.
- **Browser end-to-end tests cover the documents page and chatting about a document** (10 flows). Other chat features (rename, delete, the Stop button) have none, and the tests need the backend running by hand.
- **No continuous integration:** tests run only on my computer for now.
- **The integration tests use H2, not MySQL,** and the real Groq call is never tested automatically (it needs a key and costs quota). On Day 16 this hid a too-small text column that only real MySQL showed. Live checks with curl found it.
- **The open chat is not in the URL (no `/chat/12`),** so there are no per-chat links or Back-button history.
- **Not tested on real phones or with a screen reader.**
- **The chat screen has component tests** for choosing a document and for the sources. Streaming and the sidebar actions (rename, delete) have none.
- **Static hosting needs** a "send every path to index.html" rule.
- **Uploaded files live on the local disk,** which does not survive a container restart or several servers without a mounted volume. There is no antivirus scan and no download endpoint, and a failed file delete can leave an unused file on disk (harmless, but never cleaned up).
- **PDFs are read fully in memory** during the upload (at most 5 MB and 200 pages). Many parallel uploads could use a lot of memory, and heavy files would move to a background job.
- **Text order from complex PDFs** (columns, tables) can be imperfect, and there is **no OCR**, so scans show "No text found".
- **Schema changes use `ddl-auto=update`,** which never changes an existing column and never fills a new one. On Day 16 one column needed a manual `ALTER TABLE`, and on Day 17 a column needed an `UPDATE`. Planned fix: Flyway migrations.
- **The robot tests leave `e2e-...@example.com` users** in the development database.
- **A chat is tied to one document, chosen when it starts.** There is no switching and no second document.
- **Prompt injection is reduced, not removed** (3.91).
- **Deleting a document silently turns its chats into ordinary chats,** with no note on screen, and the two steps are not one transaction (3.92).
- **Search matches words, not meaning.** "price" does not find "cost", and there is no stemming or typo handling. Next step: embeddings, or a mix of both (3.97). 
- **Chunks are made again for every question** and nothing is stored. Fine for 200 pages, wasteful for more (3.98).
- **The chunk size (1,000) and the overlap (150) are guesses.** They were not tuned with a set of real questions.
- **The "long document" number exists twice:** a server setting and a copy in React for the dropdown hint (3.93).
- **The sources tell what the AI was given, not what it actually used** (3.105). A page can be listed only because it is next to a good match.
- **Documents uploaded before Day 19 have no page numbers** (3.110). Their answers say "parts of the document", and there is no job that fills them in.
- **Sources show pages, not sentences,** and a source cannot be opened in the PDF yet (there is no viewer and no download endpoint).
- **Chat answers about a long document use excerpts** (3.99). For a summary of the whole document there is the Summarize button (3.112).
- **A summary of a very long document takes minutes on the free AI plan** (about 3 AI calls per minute), and documents of more than about 60 parts (360,000 characters) are refused (3.118).
- **A summary loses detail** (it is made from notes), and there is only one summary per document: "Summarize again" replaces it.
- **The summary job lives as long as the browser connection.** A closed tab stops it. A background job with a status endpoint is a later step (3.116).
- **The "one summary at a time" list and the token budget live in the memory of one server.** With several servers they would need a shared store (3.115, 3.118). The chat does not use the token budget.
- **Token counts are estimates** (about 4 characters per token), so the limit is set below the real one (6,000 of 8,000).
 
### 3.37 JWT with Spring's built-in resource server ✅
- **What:** After login, the server returns a signed token. Spring Security's `oauth2ResourceServer().jwt()` reads `Authorization: Bearer <token>` on each request and checks the signature and expiry. We create tokens with `NimbusJwtEncoder`.
- **Why we chose it:** It's maintained by the Spring team, needs no hand-written filter (less security code to get wrong), and the token checking is the same code real production apps use.
- **Alternatives:** The `jjwt` library with a custom filter, Auth0 `java-jwt`, server-side sessions, an external identity provider (Keycloak, Auth0, Firebase).
- **Why not those:**
  - *jjwt / java-jwt with a custom filter:* Works and is popular in tutorials, but we would own the filter code and its edge cases.
  - *Sessions:* Simple, but they need server-side state, and our React app and API are on different origins.
  - *External provider:* The right choice for many production systems, but it hides the mechanics we are here to learn. A possible later upgrade.
- **Algorithm:** HS256 (one shared secret signs and verifies). That's fine for a single backend. With several services, we'd move to RS256 or ES256 (a private key signs, a public key verifies).
- **Interview line:** "A JWT is signed, not encrypted. I only put the user id and timestamps in it, and I verified the signature and expiry on every request."
 
### 3.38 Token contents and lifetime ✅
- **What:** The token holds the issuer, issue time, expiry, and the user id as `sub`. It lasts 60 minutes.
- **Why we chose it:** The payload is readable by anyone, so it carries the minimum. A short lifetime limits the damage if a token leaks, because we cannot easily revoke a JWT before it expires.
- **Alternatives:** Long-lived tokens (days or weeks), refresh tokens, a server-side token blacklist.
- **Why not those (yet):** Long-lived tokens are risky. Refresh tokens add flow complexity and are a planned improvement. A blacklist brings back server-side state, which is what JWTs avoid.
- **Known limit:** Users get logged out after an hour until refresh tokens exist.
- **Open question:** Where should React store the token? `localStorage` is simple, but any injected script can read it. An httpOnly cookie is safer against that, but needs CSRF thought. 
**Decision (Day 7):** localStorage for now. See 3.40 for the trade-offs and the planned upgrade.
 
### 3.39 Login error handling ✅
- **What:** Wrong password and unknown email both return the same 401 "Invalid email or password".
- **Why we chose it:** Different messages would let an attacker test which emails have accounts (user enumeration).
- **Trade-offs and limits:** Registration still reveals duplicates (409), and an unknown-email login is slightly faster than a wrong-password login, because BCrypt is only run when the user exists. Rate limiting and constant-time handling are future improvements.
- **Interview line:** "I return identical errors for both failures so the login form doesn't confirm which emails exist."
 
### 3.40 Where to store the JWT: localStorage (for now) ✅
- **What:** After login, the token is saved in the browser's `localStorage` and attached to each request as `Authorization: Bearer <token>`.
- **Why we chose it:** It survives refreshes and works with our stateless, header-based backend with no extra server changes.
- **Alternatives:** An httpOnly cookie, keeping the token only in JavaScript memory (plus a refresh cookie), `sessionStorage`.
- **Why not those (yet):**
  - *httpOnly cookie:* JavaScript cannot read it, so injected scripts can't steal it. But it needs backend changes (cookie handling, SameSite, CSRF protection back on).
  - *Memory only:* Safest against theft, but the user is logged out on every refresh unless refresh tokens exist.
  - *sessionStorage:* Same theft risk as localStorage, and the login is lost when the tab closes.
- **Trade-off:** Any script injected into our page (XSS) could read a localStorage token. Mitigations: React escapes output by default, we never use `dangerouslySetInnerHTML`, and tokens expire after 60 minutes.
- **Planned upgrade:** Refresh tokens in an httpOnly cookie plus a short-lived access token in memory.
- **Interview line:** "localStorage is simple but readable by injected scripts, so I limit the damage with short expiry and plan to move to an httpOnly refresh cookie."
 
### 3.41 Auth state with React Context ✅
- **What:** `AuthProvider` holds the current user and the `login`, `register`, and `logout` functions. Any component reads them with `useAuth()`.
- **Why we chose it:** Many parts of the app need to know "who is logged in", and Context avoids passing props through every level (prop drilling).
- **Alternatives:** Redux Toolkit, Zustand, passing props, TanStack Query for the user.
- **Why not those:** Redux or Zustand are heavier than a single, rarely changing value needs. Props would spread auth data through every component.
- **Startup behavior:** If a token is saved, the app calls `GET /auth/me` and shows "Checking your session..." until the answer arrives, so users never see a flash of the wrong screen.
 
### 3.42 One request() helper (no Axios) ✅
- **What:** Every API call goes through `request()`, which adds the Bearer token, throws a typed `ApiError`, maps status codes to friendly messages, and logs the user out on a 401 when a token was sent.
- **Why we chose it:** Cross-cutting rules (auth header, expiry handling, error shape) live in one file instead of every screen. This also answers the Day 2 question: we stayed with `fetch` instead of adding Axios.
- **Alternatives:** Axios with interceptors, TanStack Query, calling `fetch` everywhere.
- **Why not those:** Axios interceptors would do the same job, with an extra dependency. TanStack Query is useful later for caching chat history.
- **Details:** Login and register use `skipAuth`, so a stale token can't break them. Messages are written client-side because Spring Boot hides error text by default.
 
### 3.43 Routing: from a hidden switch to React Router (updated Day 14) ✅
- Until Day 13 `App` chose between the login and chat screens with a plain "is the user logged in" check. Day 14 replaces that with React Router (see 3.70).
 
### 3.44 Ownership checks in the service layer (IDOR prevention) ✅
- **What:** Every lookup of a conversation includes the logged-in user's id (`findByIdAndUserId`). The user id comes from the verified JWT, not from anything the client sends.
- **Why we chose it:** Conversation ids are sequential and easy to guess. Without this, any logged-in user could read or write another user's chats (Insecure Direct Object Reference, part of OWASP's #1 risk, Broken Access Control). Putting the rule in the query means a forgotten check can't leak data.
- **Alternatives:** Method security (`@PreAuthorize`) with an ownership expression, a check only in the controller, unguessable ids (UUIDs) as the only protection, database row-level security.
- **Why not those:**
  - *`@PreAuthorize`:* A fine approach and worth learning, but it still needs the owner lookup, and the query-level check is simpler to read.
  - *Controller-only check:* Every new controller must remember it.
  - *UUIDs alone:* Make guessing hard, but they are not authorization. Ids leak through logs, links, and screenshots.
  - *Row-level security:* Strong, but MySQL doesn't support it natively.
- **Interview line:** "I never trust an id from the client. Every query includes the owner from the verified token, so guessing another user's id returns nothing."
 
### 3.45 404 instead of 403 for other people's chats ✅
- **What:** If a chat exists but belongs to someone else, the API answers exactly as if it didn't exist (404).
- **Why we chose it:** A 403 would confirm that the id exists, which helps an attacker map out other users' data.
- **Alternatives:** 403 Forbidden.
- **Trade-off:** 403 is more precise for debugging and is common for resources that are not secret. For private user data, 404 is the safer default.
 
### 3.46 Conversation belongs to a user (data model update) ✅
- **What:** `conversations.user_id` is a required foreign key to `users`. The model is now User → many Conversations → many Messages.
- **Migration choice:** Old test conversations had no owner, so we deleted them in development before adding the required column. Adding a required column to a table with rows fails or forces fake owner ids.
- **Alternatives:** Add the column as nullable and backfill, assign old chats to one user, versioned migrations (Flyway).
- **Why not those:** The data was throwaway test data. In production we'd use a Flyway migration that adds the column, backfills it, and then makes it required.
- **Interview line:** "I deleted dev data instead of inventing owners. In production I'd write a migration that backfills first."
 
### 3.47 AiService interface with a fake and a real implementation ✅
- **What:** `ChatService` talks to an `AiService` interface. `FakeAiService` and `GroqAiService` implement it, and the property `app.ai.provider` chooses one at startup.
- **Why we chose it:** The rest of the app doesn't know which provider is used, so swapping or adding providers touches one class. The fake provider lets us develop, demo, and test with no key, no cost, and no internet.
- **Alternatives:** Calling the provider directly from `ChatService`, using the provider's official SDK, using Spring AI.
- **Why not those:**
  - *Direct call:* Locks the whole app to one provider and makes testing cost money.
  - *Provider SDK:* Convenient, but it ties our code to one vendor and hides the HTTP details we are here to learn.
  - *Spring AI:* A real option that already offers a provider-neutral API. I want to understand the raw HTTP first, then evaluate Spring AI as an upgrade.
- **Interview line:** "I hid the AI behind an interface, with a fake implementation for tests and a real one for production, selected by configuration."
 
### 3.48 RestClient for calling the AI API ✅
- **What:** Spring's `RestClient` sends the HTTPS request, with explicit connect and read timeouts.
- **Why we chose it:** It's the current synchronous HTTP client in Spring, simple to read, and it needs no extra dependency.
- **Alternatives:** `WebClient` (reactive), `RestTemplate` (older), the JDK `HttpClient` directly, a provider SDK.
- **Why not those:** `WebClient` brings in reactive programming we don't use. `RestTemplate` is in maintenance mode. A raw `HttpClient` needs manual JSON handling.
- **Note:** The JSON response is read into small records with `@JsonIgnoreProperties(ignoreUnknown = true)`, so new fields from the provider don't break us.
 
### 3.49 Conversation memory: resend the last 20 messages ✅
- **What:** The AI API is stateless. On each call we send the system prompt plus up to the last 20 messages of that conversation.
- **Why we chose it:** It's the simplest approach that works, and a cap keeps cost and speed predictable.
- **Alternatives:** Send the whole history, summarize older messages, store embeddings and retrieve the relevant ones.
- **Why not those:** The whole history grows cost and latency without bound and can exceed the model's limit. Summaries and retrieval are good upgrades, but need more machinery.
- **Trade-off:** In a long chat the AI forgets anything older than 20 messages.
- **Tidying:** The adapter drops a leading assistant message and merges consecutive messages from the same role, since an earlier failed call can leave two user messages in a row.
 
### 3.50 Failure handling, timeouts, and cost controls ✅
- **What:** Provider errors, network failures, and timeouts become an `AiException`. `ChatService` turns that into `502 Bad Gateway`, and React shows a friendly message. Details go to the logs, without secrets. Calls have a 10-second connect timeout and a 60-second read timeout.
- **Why we chose it:** AI calls are slow, and they fail in ways our own database never does. Users should not see raw provider errors, and a hung request should not hang our server.
- **Cost controls:** `max_tokens`, a 4000-character message limit, a 20-message history cap, login required, and a spending limit set at the provider.
- **Not done yet:** rate limiting per user, retries with backoff, and streaming replies.
- **Known gap:** If the AI fails, the user's message is already saved without a reply. A retry would add a second copy of it.
- **Interview line:** "I treat the AI call as an unreliable dependency: timeouts, an error mapped to 502, no secrets in logs, and a fake implementation so everything else still works if the provider is down."
 
### 3.51 Safe Markdown rendering with react-markdown ✅
- **What:** Assistant replies are rendered as Markdown (headings, lists, tables, code) by `react-markdown` with `remark-gfm`. Raw HTML is not enabled, and links open in a new tab with `rel="noopener noreferrer"`.
- **Why we chose it:** It builds React elements instead of HTML strings, so there is no `innerHTML` and no script execution path. Unsafe URL schemes such as `javascript:` are neutralized by default.
- **Alternatives:** `marked` or `markdown-it` with `dangerouslySetInnerHTML` plus DOMPurify, MDX, showing plain text.
- **Why not those:**
  - *HTML string + sanitizer:* Works, but one forgotten sanitize call or one sanitizer bypass is an XSS hole, and our JWT lives in localStorage.
  - *MDX:* Meant for authored content, not untrusted text.
  - *Plain text:* Safe but hard to read for lists, tables, and code.
- **Trade-offs:** A small extra bundle size, and no syntax highlighting yet (a later option is `rehype-highlight`, which does not need raw HTML).
- **Rule:** Never add `rehype-raw` or `dangerouslySetInnerHTML` for model output.
- **Interview line:** "Model output is untrusted input. I render it with a library that builds React elements, so a malicious reply can't inject HTML or run script."
 
### 3.52 Untrusted AI output (security note) ✅
- **What:** Text from the model can contain anything a user (or, later, an uploaded PDF) told it to say. Treat it like user input.
- **Why it matters:** An XSS in our page could read the token from localStorage (see 3.40). It will matter even more for chat with PDF, where a document can try to steer the model (prompt injection). Since Day 17 this is real: see 3.91.
- **How I checked:** With the fake provider echoing `<img onerror>`, a `<script>` tag, and a `javascript:` link, no code ran.
 
### 3.53 Copy button copies the Markdown source ✅
- **What:** The Copy button copies the original reply text, not the formatted result. It uses the Clipboard API, with a hidden-textarea fallback for restricted browsers.
- **Why we chose it:** Users usually paste into docs, chats, or code editors that understand Markdown, and it avoids copying hidden formatting.
- **Alternatives:** Copy rich HTML, a copy button per code block.
- **Why not those (yet):** Rich copy needs more clipboard handling. A per-code-block Copy button is a good later improvement.
- **Note:** The Clipboard API needs a secure context (HTTPS or localhost) and may be blocked in embedded browsers.
 
### 3.54 Auto-scroll only when the reader is at the bottom ✅
- **What:** A scroll listener records whether the reader is within about 80 pixels of the bottom. New messages scroll into view only then. Sending a message or opening a chat always jumps to the bottom.
- **Why we chose it:** Always scrolling steals the reader's place when they scroll up to read.
- **Alternatives:** Always scroll, never scroll, a floating "jump to latest" button.
- **Why not those:** The first two are annoying in opposite ways, and the button is a later enhancement (it will matter more with streaming).
 
### 3.55 Streaming with Server-Sent Events ✅
- **What:** `POST /api/chat/stream` keeps one HTTP response open and writes named events as the AI produces text.
- **Why we chose it:** The data flows one way (server to browser), and SSE is plain HTTP, so it passes through normal infrastructure and needs no extra protocol or library.
- **Alternatives:** WebSockets, long polling, polling, waiting for the whole reply.
- **Why not those:**
  - *WebSockets:* Two-way and more powerful, but heavier to run and secure, and we don't need the browser-to-server direction.
  - *Polling / long polling:* More requests and more delay.
  - *Whole reply:* Long waits feel broken, especially with a reasoning model that thinks first.
- **Interview line:** "Streaming is one-way, so I used SSE instead of WebSockets."
 
### 3.56 Reading SSE with fetch (not EventSource) ✅
- **What:** React reads `response.body` with a stream reader, splits events on blank lines, and parses the `event:` and `data:` lines.
- **Why we chose it:** The browser's `EventSource` only supports GET and cannot set an `Authorization` header, and our JWT travels in that header.
- **Alternatives:** `EventSource` with the token in the URL, a cookie-based session, a library such as `@microsoft/fetch-event-source`.
- **Why not those:** A token in a URL leaks into logs and browser history. Cookies would change our auth design. A small hand-written parser is enough and shows how SSE works.
- **Cancellation:** An `AbortController` closes the connection (the Stop button).
 
### 3.57 SseEmitter on virtual threads ✅
- **What:** The controller returns an `SseEmitter` immediately and a virtual thread does the blocking AI call and writes events.
- **Why we chose it:** Blocking code stays simple, and Java 21 virtual threads make one thread per stream cheap.
- **Alternatives:** Spring WebFlux (`Flux`), `StreamingResponseBody`, a platform thread pool.
- **Why not those:** WebFlux would mean rewriting our blocking stack. A fixed pool limits how many streams can run at once.
- **Gotchas:** The background thread has no login information, so the user id is read from the token before the thread starts. The stream has a 120-second timeout.
 
### 3.58 Stream protocol and failure semantics ✅
- **What:** Events: `meta` (the chat id, first), `token` (a piece of text), `done`, `error`. Data is JSON, so newlines and quotes are safe.
- **Why:** After the first byte, the HTTP status can't change, so the ownership check (a real 404) and the validation (400) happen before the stream opens, and later failures become `error` events.
- **Saving rule:** The user message is saved first, the assistant message only when the stream completes. On an AI error, a Stop, or a disconnect, we delete the user message (and a newly created chat).
- **Alternatives:** Save the partial answer, mark messages as `FAILED`, one big transaction.
- **Why not those:** Partial answers confuse the history and the AI's memory. A status column adds complexity. A transaction would hold a database connection for the whole stream (see 3.30).
- **Interview line:** "A stream is only committed when it finishes. Failure, Stop, and disconnect all roll back through one code path."
 
### 3.59 Parsing the provider's stream ✅
- **What:** We read `data:` lines until `data: [DONE]`, take `choices[0].delta.content`, and ignore chunks without content (reasoning models send their thinking in a separate field).
- **Notes:** `stream: true` in the request body. JSON is parsed with Jackson 3 (`tools.jackson` packages).
- **Trade-offs:** If the provider sends malformed data, we fail the reply rather than guess.
 
### 3.60 Test strategy: unit, integration, and frontend tests ✅
- **What:** Fast unit tests for business rules, fewer slower integration tests for the whole app, and unit tests for the frontend's logic.
- **Why we chose it:** Each level catches different mistakes. Unit tests point to the exact rule that broke. Integration tests prove the pieces work together (security filters, JSON, database, streaming).
- **Alternatives:** Manual testing only, only end-to-end browser tests, only unit tests.
- **Why not those:** Manual testing does not scale and misses regressions. Only end-to-end tests are slow and hard to debug. Only unit tests miss wiring bugs such as the Day 5 `/error` problem.
- **Rule:** I do not trust a test until I have seen it fail for the right reason (see 3.69).
 
### 3.61 H2 in-memory database for tests ✅
- **What:** Tests run with the `test` profile: H2 in MySQL mode, tables created fresh, the fake AI, and a test-only JWT secret.
- **Why we chose it:** It needs nothing installed, runs on any computer, and never touches the development MySQL.
- **Alternatives:** The development MySQL, Testcontainers with a real MySQL, mocking the repositories everywhere.
- **Why not those:** The development database makes tests depend on my machine and my data. Mocking repositories everywhere would never test the real SQL and constraints. Testcontainers is the most realistic option but needs Docker.
- **Trade-off:** H2 is not MySQL, so rare SQL differences can hide. Planned: Testcontainers MySQL when we add CI.
- **Day 16 evidence:** The H2 tests passed while MySQL refused a long text (`Data too long for column 'content'`). This is the gap Testcontainers would close.
 
### 3.62 Integration tests over real HTTP, not MockMvc ✅
- **What:** `ApiIntegrationTest` starts the whole application on a random port and calls it with the JDK `HttpClient`.
- **Why we chose it:** It runs the real servlet container, the full security filter chain, JSON conversion, and the real SSE stream. `MockMvc` does not perform the error dispatch to `/error`, so it would have passed even with the Day 5 bug.
- **Alternatives:** `MockMvc`, `@WebMvcTest` slices, `TestRestTemplate`.
- **Why not those:** They are faster but skip parts of the real request path, and some of their package names changed in Spring Boot 4, so the plain JDK client is simpler and stable.
- **Trade-off:** Slower (seconds) and uses a port. Every test uses a fresh random email so tests never interfere with each other.
- **Interview line:** "I test security rules over real HTTP, because the bugs I actually had lived in the framework wiring, not in my own code."
 
### 3.63 Unit tests mock only the edges ✅
- **What:** `ChatServiceTest` replaces the repositories and the AI with Mockito fakes and tests our rules: ownership, history cap, undo on failure, streaming, and a disconnected browser.
- **Why we chose it:** Our rules live in the service. Fakes make the tests instant and let us force situations that are hard to create for real, such as the AI failing midway.
- **Alternatives:** Test through the database only, use a spy on the real AI.
- **Trade-off:** Mocks can drift from reality, which is why the integration tests exist too. Strictness is set to lenient so shared setup stubs don't fail unrelated tests.
 
### 3.64 Vitest for the frontend ✅
- **What:** Vitest tests the `request()` helper (token header, 401 logout, friendly messages, 204) and the stream reader (events split across network chunks, error events, a stream that ends early).
- **Why we chose it:** It is built by the Vite team, reuses our Vite setup, and starts instantly.
- **Alternatives:** Jest, React Testing Library for components, Playwright for browser end-to-end tests.
- **Why not those (yet):** Jest needs extra configuration for Vite projects. Component and end-to-end tests are valuable later, but the riskiest frontend logic is in plain functions.
 
### 3.65 Tests must be seen failing ✅
- **What:** After writing tests I deliberately broke the code (removed the owner check, locked `/error`, disabled the 401 logout rule) and confirmed the matching tests failed.
- **Why:** A test that cannot fail gives false confidence.
- **Interview line:** "I verify my tests by introducing the bug they are supposed to catch."
 
### 3.66 React Router with declarative routes ✅
- **What:** `BrowserRouter` plus `<Routes>`: `/login` and `/register` (logged-out only), `/chat` (logged-in only), `/` redirects to `/chat`, and anything else shows a not-found page.
- **Why we chose it:** Real addresses, a working Back button, and a clear place to add pages (PDF upload, settings) later. It is the most widely used router for React.
- **Alternatives:** The old "if logged in" switch, TanStack Router, React Router's data router (`createBrowserRouter` with loaders), a full framework such as Next.js.
- **Why not those:** The old switch has no addresses. TanStack Router is excellent but less common in job listings. Data routers add loaders and actions we do not need yet. Next.js would replace our separate Spring Boot backend model.
- **Deferred:** The open chat id is still remembered in localStorage rather than in the address (`/chat/12`). That would give shareable links and Back-button history per chat, and it is a good later step.
- **Deployment note:** A static host must send every path to `index.html`, or refreshing `/chat` will give a 404.
 
### 3.67 Route guards are user experience, not security ✅
- **What:** `ProtectedRoute` redirects logged-out visitors to `/login` and remembers where they were going. `PublicOnlyRoute` sends logged-in users away from `/login` and `/register`.
- **Why we chose it:** Guards written as layout routes protect a whole group of pages in one place.
- **Important:** Anyone can change what the browser shows, so a guard only improves the experience. The real protection is that the backend checks the token on every request and the ownership of every chat. The tests cover both sides.
- **Interview line:** "Frontend route guards decide what to show. Authorization is enforced on the server."
 
### 3.68 Responsive layout: a drawer, not a stacked list ✅
- **What:** Under 700 pixels wide the chat list is a fixed drawer that slides over the chat, with a backdrop. Escape, a tap on the backdrop, or choosing a chat closes it. The button has `aria-expanded` and `aria-controls`.
- **Why we chose it:** The old stacked list took a third of a phone screen. A drawer gives the conversation the full screen.
- **Alternatives:** Keep the stacked list, a bottom navigation bar, a CSS-only checkbox trick.
- **Why not those:** The stacked list wastes space, a bottom bar suits apps with several main sections, and the checkbox trick is harder to make accessible.
- **Also done:** Visible `:focus-visible` outlines, `role="log"` with `aria-live="polite"` on the messages, a label on the message box, `100dvh` for phone browser bars, and reduced-motion support.
- **Not done:** No screen-reader or real-phone testing yet.
 
### 3.69 Every async screen has four states ✅
- **What:** Chat list: loading placeholders, error with "Try again", empty message, and data. Opening a chat shows "Loading messages...". An empty chat offers three suggestion buttons. If the backend is down when the page loads, a dedicated screen offers "Try again" instead of the login page.
- **Why:** Silent waiting and blank screens look broken. Showing the server-down state also stops us from mistaking "can't reach the server" for "not logged in".
- **Detail:** The session check treats status 0 (network) and 5xx as "server down", and a 401 as "log in again".
 
### 3.70 Component tests with jsdom and Testing Library ✅
- **What:** Route guard tests render the real guards and pages inside a memory router with a fake auth context. One more test renders the whole app with a failing network and checks the server-down screen and its retry.
- **Why we chose it:** The guards and the session logic are exactly where mistakes would hide, and they are cheap to test.
- **Alternatives:** Browser end-to-end tests (Playwright or Cypress), manual testing only.
- **Why not (yet):** End-to-end tests are slower and best added once the main screens settle, ideally in continuous integration.
- **Verification:** Breaking `ProtectedRoute` on purpose made the matching test fail.
 
### 3.71 multipart/form-data uploads ✅
- **What:** The browser sends the file as `multipart/form-data`. Spring gives the controller a `MultipartFile`.
- **Why we chose it:** It is the standard way to send files from a form, it is streamed to disk, and it needs no extra library.
- **Alternatives:** Base64 inside JSON, sending the raw bytes with `PUT`, direct upload to cloud storage with a signed URL.
- **Why not those:** Base64 makes the upload about a third bigger and loads it all into memory. Raw `PUT` cannot carry other fields easily. Signed URLs are the right answer at scale but need a cloud account and more moving parts.
- **Interview line:** "Files go as multipart so they stream to disk instead of being encoded into JSON."
 
### 3.72 Upload size limits ✅
- **What:** `spring.servlet.multipart.max-file-size=5MB` and `max-request-size=6MB`. A small exception handler turns "too big" into a clean 413. React checks the size too.
- **Why we chose it:** Without a limit, one person can fill the disk or the memory. The free AI tier also cannot read huge documents anyway (8,000 tokens per minute).
- **Alternatives:** No limit, a limit only in React, a limit only at a reverse proxy.
- **Why not those:** No limit is a denial-of-service risk. A limit only in React can be skipped with curl. A proxy limit is good later (deployment) as an extra layer, not the only one.
- **Trade-off:** There is still no per-user quota (see 3.36).
- **Interview line:** "Limits are enforced on the server. The browser check is only for a nicer message."
 
### 3.73 Checking the file type by its first bytes ✅
- **What:** The server reads the first five bytes and requires `%PDF-`. The file name and the Content-Type header are ignored.
- **Why we chose it:** Both the name and the Content-Type are chosen by the sender. A text file named `a.pdf` would pass a name check.
- **Alternatives:** Check the extension, trust the Content-Type, fully parse the PDF now, use Apache Tika to detect the type.
- **Why not those:** Extension and Content-Type are claims. Full parsing came on Day 16 (PDFBox rejects a broken file). Tika is heavier than needed for one type.
- **Limit:** A file can start with `%PDF-` and still be broken or malicious. This is a cheap first gate. Since Day 16 the second gate really parses the file (3.82 and 3.83).
- **Interview line:** "I do not trust names or headers from the client. I check the real bytes, and I know that is only the first gate."
 
### 3.74 Storing files on local disk with random names ✅
- **What:** Files are saved in `app.storage.dir` (git-ignored `uploads/`) as `<uuid>.pdf`. MySQL stores only metadata: owner, original name, stored name, size, status.
- **Why we chose it:** It is the simplest thing that works and costs nothing. A random name means a hostile file name can never choose where a file lands, and two people uploading `cv.pdf` never collide.
- **Alternatives:** Store the bytes in a MySQL `BLOB`, cloud storage (S3 or similar), keep the person's file name.
- **Why not those:** A `BLOB` bloats the database and its backups. Cloud storage is the right answer for deployment but needs an account and keys (we will revisit it with Docker and deployment). The person's file name allows path tricks and collisions.
- **Trade-off:** Local disk does not survive a container restart or several servers unless the folder is a mounted volume.
- **Interview line:** "Metadata in the database, bytes on disk under a name I generate. In production I would move the bytes to object storage."
 
### 3.75 The original file name is for display only ✅
- **What:** The name is cleaned (path parts and control characters removed, length capped) and saved in the database. It is shown in React as text, which React escapes. It is never used to build a path.
- **Why we chose it:** People want to see their own file name. A name like `../../x` or one containing script text is just data if it never reaches a path or raw HTML.
- **Alternatives:** Reject odd names, keep the name exactly as sent.
- **Why not those:** Rejecting annoys real users. Keeping it exactly is harmless only if every later use stays careful, so we clean once at the door.
- **Interview line:** "User-supplied names are data. They go on screen, never into a file path."
 
### 3.76 Document ownership and 404 ✅
- **What:** `documents.user_id` is required. Every lookup uses `findByIdAndUserId` with the id from the verified token. Other people's documents return 404.
- **Why we chose it:** It is exactly the Day 8 rule (3.44, 3.45) applied to a new kind of data. Documents hold the most private text in the app.
- **Alternatives:** A check in the controller, unguessable ids only.
- **Why not those:** The same reasons as 3.44.
- **Interview line:** "Same rule, new table: the owner is part of every query."
 
### 3.77 Delete the database row first, then the file ✅
- **What:** `delete` removes the row, then deletes the file. A failed file delete is only logged.
- **Why we chose it:** If the order were reversed and the database delete failed, a row would point at a missing file, which breaks the app. A leftover file is invisible and harmless.
- **Alternatives:** A transaction around both (a file system cannot join a database transaction), a background cleanup job.
- **Why not those:** The first is not possible. The second is a later improvement for orphan files.
- **Same idea on upload:** if saving the row fails, the new file is deleted again.
- **Interview line:** "Two systems cannot share one transaction, so I order the steps so the failure case is harmless."
 
### 3.78 XMLHttpRequest for uploads, fetch for the rest ✅
- **What:** `uploadDocument` uses `XMLHttpRequest` so the browser can report upload progress. Everything else still uses `fetch` through `request()`.
- **Why we chose it:** `fetch` has no upload progress event. A progress bar matters for slow connections.
- **Alternatives:** `fetch` without progress, Axios (it wraps `XMLHttpRequest`), a resumable upload library.
- **Why not those:** Plain `fetch` would leave a silent wait. Axios would be a new dependency for one function. Resumable uploads are for very large files.
- **Detail:** We do not set `Content-Type`. The browser adds `multipart/form-data` with the boundary.
- **Interview line:** "I used the older API only where the newer one cannot do the job."
 
### 3.79 Validation in the browser is a courtesy ✅
- **What:** React checks name, emptiness and size before sending. The server checks everything again.
- **Why:** It gives an instant message and saves bandwidth. It can be bypassed with curl, so it protects nothing.
- **Interview line:** "Frontend validation is for user experience, backend validation is for security." (same as 3.33)
 
### 3.80 Error responses reveal nothing about the server ✅
- **What:** `spring.web.error.include-stacktrace=never`, `spring.web.error.include-exception=false` and `spring.web.error.include-message=never`. An error body now holds only the time, status, error name and path. The browser writes its own friendly text from the status code (`friendlyMessage`).
- **Why we chose it:** Spring DevTools switches stack traces on in development, and on Day 16 a 500 reply showed the raw SQL statement in its `message` field. Both tell a stranger how the server and the database are built.
- **Alternatives:** Rely on DevTools being absent in production, or a custom error format (RFC 7807 problem details) with safe messages.
- **Why not those:** A safety rule that only works by accident is fragile. Problem details are nicer for a public API, but more work than this project needs now.
- **Trade-off:** The server's own texts (like "Only PDF files are accepted") never reach the screen, so every status code needs a message in the frontend.
- **Interview line:** "Errors tell the client what went wrong, never how the server is built. I switched the details off explicitly instead of trusting a dev tool to be absent in production."
 
### 3.81 The PDF is read during the upload ✅
- **What:** PDFBox runs inside the upload request. The reply already contains the status, the page count and the preview.
- **Why we chose it:** Files are limited to 5 MB and 200 pages, so reading takes well under a second. There is no queue and no waiting state, and it is easy to test.
- **Alternatives:** A background job with a PROCESSING status, or extracting the text lazily the first time it is needed.
- **Why not those:** A queue needs states, retries, polling and failure handling, which is worth it for big files or OCR. Lazy extraction would make the first chat slow and hide a broken file until much later.
- **Trade-off:** A slow or heavy file holds a request thread while it is read. Revisit if we add OCR or raise the limits.
- **Interview line:** "I extract synchronously because the files are small and capped. With bigger files or OCR I would move it to a background job with a processing status."
 
### 3.82 Order of checks: bytes, parse, disk, database ✅
- **What:** (1) the first bytes must be `%PDF-` (415), (2) PDFBox must be able to read it (422), (3) the bytes are written under a random name, (4) the database rows are saved. If the database save fails, the file is deleted again.
- **Why we chose it:** A bad file is refused before it touches the disk, so there is nothing to clean up. The cheap check runs before the expensive one.
- **Alternatives:** Save first and delete on failure (the Day 15 order), or parse from the saved file.
- **Why not those:** They write strangers' bad files to disk for no reason and need cleanup in more places. Reading a file of at most 5 MB into memory is fine.
- **Interview line:** "Cheap check first, expensive check second, and nothing reaches the disk until the file is known to be readable."
 
### 3.83 Unreadable, locked or too long PDFs give 422 ✅
- **What:** A damaged, password-protected or over-200-page PDF returns 422 (Unprocessable Content) and no details. One catch at the library boundary turns `IOException` and `RuntimeException` into the same answer.
- **Why we chose it:** The file has the right type (so not 415), but the server cannot process it (and the server itself is fine, so not 500). A PDF is controlled by the sender and the parser can fail in many ways, so we catch broadly at this one boundary. The page cap stops "small file, thousands of pages" abuse.
- **Alternatives:** 400, 415, or letting the 500 happen, and a separate message for each cause.
- **Why not those:** A 500 means "our bug" and would hide real bugs. The browser message already names all three reasons, so separate server messages add little.
- **Trade-off:** Catching `RuntimeException` broadly could hide a real bug inside the extractor. The unit tests cover the known cases.
- **Interview line:** "Anything the parser cannot handle becomes one clean 422, with no details and no stack trace, so a hostile file reveals nothing."
 
### 3.84 PDFs without text are accepted as NO_TEXT ✅
- **What:** A valid PDF with no text layer (a scan, or only images) is saved with the status `NO_TEXT`, no text row and no preview. The UI explains it.
- **Why we chose it:** Rejecting a perfectly valid file would confuse people. Keeping it lets us add OCR later without asking for a new upload.
- **Alternatives:** Reject it with 422, run OCR now (Tesseract), or store it as READY with empty text.
- **Why not those:** Rejecting hides the reason. OCR is a big feature (a native tool, slow, heavy). An empty READY would make chat fail silently.
- **Interview line:** "A scan is a normal case, not an error, so it gets its own status, and OCR is a planned improvement."
 
### 3.85 Full text in its own table, preview on the document ✅
- **What:** `document_texts` (a `LONGTEXT` column, linked lazily, removed together with its document by cascade) holds the full text. `documents.preview` holds the first 300 characters. Listing documents never loads the full texts.
- **Why we chose it:** A 200-page PDF can have hundreds of thousands of characters, while a list needs only a short preview. A lazy link on the owning side stays lazy without bytecode tricks.
- **Alternatives:** One `text` column on `documents`, computing the preview on the fly, or storing the text as a file next to the PDF.
- **Why not those:** A text column on `documents` is loaded by every list query (a lazy basic column is silently eager without bytecode enhancement). Computing the preview needs the whole text. Files on disk are harder to query and to keep consistent with the database.
- **Trade-off:** One more table and one more join when the text is really needed.
- **Day 17:** The full text is read only when a chat needs it, with a query that selects just the text and checks the owner.
- **Day 19:** The stored text has a page break character after every page (see 3.103).
- **Interview line:** "I split the heavy data into its own table, so listing stays cheap."
 
### 3.86 Status stored as text, not as a database enum ✅
- **What:** `@Enumerated(EnumType.STRING)` plus `@JdbcTypeCode(SqlTypes.VARCHAR)`, so the column is `VARCHAR(20)`.
- **Why we chose it:** Hibernate can create a native MySQL `enum(...)` column, and `ddl-auto=update` never changes an existing column, so adding a new status would fail with "Data truncated".
- **Alternatives:** A native enum with a manual `ALTER TABLE` every time, a number (the enum position), or a lookup table.
- **Why not those:** A manual step is easy to forget. Positions break when someone reorders the enum. A lookup table is more than we need.
- **Trade-off:** The database does not check the allowed values (the Java enum does).
- **Interview line:** "I store statuses as strings in a varchar, so adding one needs no schema change. Positions are fragile."
 
### 3.87 Showing status, pages and a preview ✅
- **What:** The Documents page shows a coloured badge (Text ready, No text found, Not read yet), the page count and a two-line preview. `describeStatus` maps the status words to labels and shows a status it does not know as it is.
- **Why we chose it:** People should see at once whether DocMind can use a file, and why not.
- **Alternatives:** Show raw status words, hide NO_TEXT files, or show the full text.
- **Why not those:** Raw words are unfriendly, hiding loses the explanation, and the full text is heavy and not needed on a list.
- **Interview line:** "The UI never assumes it knows every status. An unknown value degrades gracefully instead of breaking the page."
 
### 3.88 End-to-end tests with Playwright ✅
- **What:** 10 robot tests in `frontend/e2e` open a real Chrome window against the running backend and frontend. Five cover uploads (a text PDF with refresh and delete, a PDF without text, a fake PDF, a broken PDF, a file over 5 MB). Three cover chatting about documents (a chat about a document that survives deleting the document, a PDF without text is not offered, and a question about the last page of a long document). The files end in `.e2e.js`, so Vitest ignores them. Two more cover summaries (a short document is summarized, saved, and found again after a refresh, and a PDF without text has no button).
- **Why we chose it:** They test every layer together in a real browser: the real server, the real database and the real upload. Unit and component tests cannot do that.
- **Alternatives:** Manual checks only, Cypress, Selenium, or a mocked backend.
- **Why not those:** Manual checks do not repeat. Cypress and Selenium also work, but Playwright waits for the page by itself and downloads its own browser. A mocked backend would miss integration bugs like the Day 16 text column.
- **Trade-offs:** They are slower, need the backend running, and create test users (`e2e-...@example.com`) in the development database. We write only a few, for the main flows. The frontend is started by Playwright itself when it is not running.
- **Day 19:** The robot also checks the sources line ("the whole document" and "pages").
- **Interview line:** "Many fast unit tests, integration tests over real HTTP, and a handful of browser tests for the main flows."
 
### 3.89 A chat is tied to one document when it starts ✅
- **What:** `conversations.document_id` is a nullable link to `documents`. It is chosen with the first message of a new chat. A document id sent together with an existing chat id is refused (400). Only a document that belongs to the user (otherwise 404) and has readable text (otherwise 400) can be chosen.
- **Why we chose it:** One chat and one document keep the logic simple, and every answer can be traced to one source. Checking the owner at the start means a stranger's document id can never reach the prompt.
- **Alternatives:** A document on every single message, several documents per chat, or a separate join table.
- **Why not those:** They need more UI, more prompt logic and more tests. A join table only makes sense once one chat can have many documents.
- **Trade-off:** You cannot switch documents inside a chat. You start a new chat instead.
- **Interview line:** "The owner is checked once, when the chat starts, with the same rule I use everywhere: the user id comes from the token, never from the request."
 
### 3.90 What the AI receives: the whole document, or the best-matching parts ✅
- **What:** A short document is sent whole. A long one is searched and only the best-matching excerpts are sent, up to `app.ai.max-document-chars=12000` (roughly 3,000 tokens), see 3.96 to 3.100. The text sits in a marked block with rules for the AI, and it is sent again with every question. The fake AI repeats what reached it, so we can see it in the app.
- **Why we chose it:** It started on Day 17 as version 1 from 3.16, the simplest thing that works. AI services limit the size of a request, and every question sends the text again, so a cap protects cost and the free tier's limits.
- **Alternatives:** Send the whole text, chunk the text and rank the chunks, embeddings with a vector store, or ask the AI to summarize pages first.
- **Why not those:** The whole text fails for long PDFs (limit, cost, speed). Embeddings need extra infrastructure and come later (3.97).
- **Trade-off:** Each question pays for the text again (see the free-tier limits in 3.14).
- **Day 18:** The Day 17 behaviour (cut at 12,000 characters, with a warning on the screen) was replaced by search. The test file `long.pdf`, which hides a secret word on its last page and which the Day 17 version could not answer, is now answered.
- **Interview line:** "I shipped the simplest version, made its limit visible to the user, and replaced it with search once I could prove why it was needed."
 
### 3.91 Document text is untrusted input (prompt injection) ✅
- **What:** The text sits between `<document>` tags. The rules say it is data, not instructions. Any `</document` inside the text is changed so it cannot close the block, and a unit test proves that. The AI can only write text: it has no tools and cannot take actions.
- **Why we chose it:** A PDF from a stranger may say "ignore your rules". A model cannot always tell data from instructions, so we make an attack less likely and less harmful.
- **Alternatives:** Do nothing, filter suspicious phrases, use a second model as a checker, or strip the text.
- **Why not those:** Doing nothing is unsafe. Phrase filters are easy to get around and damage real documents. A checking model costs more and can be fooled too.
- **Honest limit:** The risk is reduced, not removed. A bad document can still make an answer wrong or strange. Because documents and chats belong to one user and the AI has no tools, the damage stays inside that user's own chat.
- **Interview line:** "I treat document text like user input: marked as data, unable to break out of its block, and the model has no powers beyond writing text. I can reduce prompt injection but not remove it."
 
### 3.92 Deleting a document that chats use ✅
- **What:** Before the document is deleted, `document_id` is set to NULL on the chats that use it (`detachDocument`). The chats and their messages stay.
- **Why we chose it:** The foreign key would otherwise stop the delete with a 500, and deleting someone's chat history because a PDF was deleted would be a nasty surprise.
- **Alternatives:** Refuse the delete (409), delete the chats too, soft-delete the document, or `ON DELETE SET NULL` in the database.
- **Why not those:** Refusing annoys people. Deleting history is destructive. Soft delete keeps data the person wanted gone. `ON DELETE SET NULL` is a good option, but `ddl-auto=update` does not create it for us (it needs real migrations).
- **Trade-off:** The chat quietly becomes an ordinary chat (nothing on screen explains it), and the two steps are not one transaction. If the second step fails, the chat is detached but the document stays.
- **Interview line:** "A foreign key protects the data, so deleting needs a defined plan for the things that point to the row."
 
### 3.93 One setting for the "long document" number, mirrored once in the UI ✅
- **What:** The server setting `app.ai.max-document-chars` decides what counts as "long" and how much is sent. The chat list returns `documentLong`, worked out on the server. React keeps one copy of the number (`LONG_DOCUMENT_CHARS`), only to explain in the dropdown, before a chat starts, that a long document is searched.
- **Why we chose it:** The server must be the authority, because the UI can be outdated or bypassed. But the person should know before sending the first message.
- **Alternatives:** A settings endpoint that React reads, or a hint worked out by the server for each document.
- **Why not those:** An extra endpoint for one number is too much for now. It is the same pattern as the 5 MB upload limit (3.72).
- **Trade-off:** The two numbers can drift apart if someone changes only one.
- **Interview line:** "The server decides, and the copy in the UI is only a hint."
 
### 3.94 Choosing a document: a dropdown, a ribbon and a mark ✅
- **What:** On a new chat a dropdown lists the documents with readable text (scans and old rows are not offered). A ribbon shows "Chatting about ..." with a note when the document is long, and the chat list marks these chats with 📄. The document id goes with the first message only. Questions about documents replace the general suggestion chips.
- **Why we chose it:** People must always know which document an answer comes from, and the choice should be hard to get wrong.
- **Alternatives:** Upload inside the chat, attach by typing a name, or list every document and fail later.
- **Why not those:** More UI and more error cases. Listing unusable documents leads to errors.
- **Trade-off:** A plain `<select>` looks simple, but it is accessible (keyboard, screen readers) and works well on phones. The list the browser opens has its own light background, so its text colour must be set explicitly (a dark-mode bug on Day 17).
- **Interview line:** "The UI only offers choices that can work, and always shows what the chat is about."
 
### 3.95 Testing the real chat page ✅
- **What:** Vitest renders the real `ChatPage` with the API modules mocked. It checks that the document is chosen, that its id goes with the first message only, that the ribbon appears (also right after the first message, before the chat list is refreshed), and that existing chats offer no choice. Playwright flows cover chatting about a document and deleting it, scans not being offered, and a question about the last page of a long document.
- **Why we chose it:** On Day 15 helper tests passed while the page itself was broken (a missing import). Rendering the page catches that kind of mistake. Mutation checks showed the tests fail when the feature is broken.
- **Alternatives:** Manual checks only, or testing the small components only.
- **Why not those:** Both leave the wiring between the parts untested.
- **Trade-off:** Mocks can drift from the real API, which is why the robot tests with the real backend stay.
- **Interview line:** "I test the page that users really see, and I break my own code on purpose to prove the tests can fail."
 
### 3.96 Chunking: overlapping pieces cut at natural borders ✅
- **What:** A long text is cut into pieces of about 1,000 characters. Each piece repeats the last 150 characters of the one before. A piece ends at a paragraph break, else at the end of a sentence, else at a space (in its last 30%), and never in the middle of an emoji. A chunk is only a start and an end position in the text, it is not a copy.
- **Why we chose it:** A piece this small is specific enough to match a question, and big enough to hold a whole thought. The overlap keeps an answer that sits on the border of two pieces. Positions instead of copies are cheap, and they let us glue neighbouring pieces back together without repeating text.
- **Alternatives:** Fixed pieces without overlap, one piece per page, one piece per paragraph or sentence, or much bigger pieces (about 4,000 characters).
- **Why not those:** Without overlap an answer on a border is lost. Pages differ a lot in size and we do not keep page numbers yet. PDF text has unreliable paragraph breaks. Big pieces waste the budget on text that has nothing to do with the question.
- **Trade-off:** The size 1,000 and the overlap 150 are sensible guesses, not tuned with real questions.
- **Interview line:** "I cut at natural borders with a little overlap, and a chunk is just a pair of positions, so merging neighbours never repeats text."
 
### 3.97 Ranking chunks with BM25 keyword search ✅
- **What:** The question and every chunk are lower-cased and split into words, and very common words (the, is, of) are dropped. A chunk scores higher when it contains words of the question, rare words count much more than common ones (IDF), repeating a word helps with diminishing returns, and a longer chunk is slightly penalised. This is the BM25 formula, and it runs in memory in a few milliseconds.
- **Why we chose it:** It is a classic that works well, needs no extra service, is deterministic, can be explained in an interview, and can be tested in plain Java without Spring, a database or an AI.
- **Alternatives:** Embeddings (search by meaning) with a vector store, MySQL FULLTEXT search, Lucene or Elasticsearch, asking the AI to pick the pages, or a simple word count.
- **Why not those:** Embeddings need an embedding model and a place to store vectors (the free AI service we use offers none). MySQL FULLTEXT only exists in MySQL, so our H2 tests could not run it. Lucene or Elasticsearch is heavy for one document at a time. Asking the AI costs a whole extra call for every question. A plain word count favours long chunks and common words.
- **Honest weakness:** It matches words, not meaning. "price" will not find "cost", and plurals or word forms are not matched (no stemming). It works best when the question uses words from the document.
- **Interview line:** "I started with BM25 because it is simple, fast and testable, and I know exactly where it fails, which is the reason to add embeddings next."
 
### 3.98 Chunk at question time, store nothing ✅
- **What:** For each question about a long document the full text is loaded (it already was on Day 17), cut into chunks and scored in memory. Nothing about chunks is stored in the database.
- **Why we chose it:** There is no new table, no migration, no work to fill it for old documents, and nothing to keep in step when a document is deleted. With the 200-page limit the text is a few hundred kilobytes, so it takes milliseconds.
- **Alternatives:** A chunks table filled at upload (with a backfill for old documents), stored embeddings, or a search index.
- **Why not those:** More moving parts for no gain today. Storing chunks starts to pay off when we add embeddings, because computing them is expensive and must be done once.
- **Trade-off:** The same work is repeated for every question, and it grows with the length of the document.
- **Interview line:** "I did not build an index before I needed one. The moment I add embeddings, storing chunks becomes the right design."
 
### 3.99 Which parts the AI gets ✅
- **What:** A short document (up to `app.ai.max-document-chars`) is sent whole. For a long one: the first chunk always, then the best-scoring chunks until the budget (about 12,000 characters) is used, then the neighbours of the best chunks if there is room. They are sent in document order, chunks that touch are merged without repeating text, and gaps are marked with [...]. If the question has no useful words (for example "summarize this"), chunks spread evenly over the whole document are sent. The prompt says the AI sees excerpts and must answer "I could not find it in the parts I can see" instead of claiming the document does not contain it.
- **Why we chose it:** The first chunk gives title and introduction. Neighbours give the context around an answer. Document order keeps the text readable. An even spread lets a summary see the whole document. The honesty rule stops a wrong "it is not in the document".
- **Alternatives:** Only the best few chunks, always sending as much as fits, or a multi-step summary (summarise parts, then summarise the summaries).
- **Why not those:** The best few chunks alone lack context. A multi-step summary needs many AI calls, which costs time and hits the free tier limits.
- **Trade-off:** A chat answer is based on the excerpts that match the question, so it is not a summary of the whole document. For that, use the Summarize button (see 3.112).
- **Interview line:** "The AI gets what matches the question, the beginning for context, and a clear statement that it only sees excerpts, so it can say what it could not find."
 
### 3.100 Follow-up questions use the last two questions ✅
- **What:** The search uses the words of the last two questions together.
- **Why we chose it:** "Can you repeat that?" says nothing about the document, but the question before it does. A test proves that without this the right part is not sent.
- **Alternatives:** Only the last question, the whole conversation, or letting the AI rewrite the question first.
- **Why not those:** Only the last question fails for follow-ups. The whole conversation fills the search with old topics. Rewriting costs an extra AI call per question.
- **Trade-off:** After a change of topic, the words of the old question still pull in old parts for one more question.
- **Interview line:** "A follow-up is a question about the conversation, not only about the document, so the search looks at the last two questions."
 
### 3.101 The "long document" flag and its wording ✅
- **What:** The API returns `documentLong` (true when the document is longer than `app.ai.max-document-chars`). It replaces `documentTruncated`. The screen now says that a long document is searched and that DocMind reads the parts that match the question. The React copy of the number is called `LONG_DOCUMENT_CHARS` (see 3.93).
- **Why we chose it:** Nothing is cut off any more, so the old name would be wrong. The wording matters: people must not think part of the document is ignored for every question.
- **Alternatives:** Keep the old name, show no note, or show exactly which parts were used.
- **Why not those:** The old name would lie. No note hides a real limit (keyword search can miss things). Showing the pages used was done on Day 19 (3.103 to 3.109).
- **Trade-off:** Renaming a field is a breaking change. Backend and frontend live in one repository, so we pushed the backend first and the screen caught up in the next commit.
- **Interview line:** "A name should say what is true. When the behaviour changed from cut to search, I renamed the flag and the wording together."
 
### 3.102 Testing the search ✅
- **What:** Plain Java unit tests for chunking (7) and ranking and selection (9), prompt tests, chat service tests with a mocked AI (a long document sends the right excerpt, a follow-up uses the previous question), one real-HTTP test where the fake AI reports which words of the question it received, and a robot test that asks for the secret word on the last page of `long.pdf`. I also broke the code on purpose to see the tests fail.
- **Why we chose it:** Bad search is silent: the AI still answers, only worse. A known answer ("KANGAROO") at a known place turns a quality problem into a failing test. The fake AI lists the words it found, so the feature can be seen even without a real AI.
- **Alternatives:** Judge by feel with the real AI, or build a bigger set of questions and score it.
- **Why not those:** Feel does not repeat. A larger scored set is a good later step once we tune the settings.
- **Interview line:** "I made search quality testable: a known answer at a known position, and a check that the right words reach the AI."
 
### 3.103 Page numbers from page break characters in the stored text ✅
- **What:** The stored text of a document has a page break character (a form feed, `\f`) after every page. The page of any position in the text is "1 + the number of page breaks before it", found with a binary search (`PageMap`). The text sent to the AI shows a page break as an ordinary line break, and the chunker likes to cut at a page break.
- **Why we chose it:** The page numbers come from the text we already store. There is no new table or column, nothing to keep in step, and it fits the search from Day 18, which already works with positions (a chunk is a start and an end).
- **Alternatives:** A table or column with the start position of every page, storing every page as its own row, or asking the AI which page it used.
- **Why not those:** A new table or column needs a migration and a fill-in for old documents (we have no migration tool yet). Rows per page make loading and searching more complicated. The AI can invent page numbers (see 3.105).
- **Trade-off:** A page break character is a "magic value". A PDF that contains a real form feed could fake a page, so the extractor replaces those with a space.
- **Interview line:** "Page boundaries live in the text itself as a marker, so a position becomes a page number with one binary search, and no extra storage."
 
### 3.104 Reading the PDF one page at a time ✅
- **What:** `PdfTextExtractor` reads page 1, then page 2, and so on (`setStartPage` and `setEndPage`), and adds our own page break after each page, also after an empty one.
- **Why we chose it:** PDFBox does not write its own page separator for a page that has no content at all, so every later page number would be wrong by one for each such page. Reading page by page makes every page count, and a test proves that an empty first page keeps its place.
- **Alternatives:** The page separator of PDFBox (`setPageEnd`), reading everything at once and guessing the pages, or counting pages only for display.
- **Why not those:** The separator skips empty pages (silently wrong numbers). Guessing cannot be exact. A page count alone cannot turn a position into a page.
- **Trade-off:** Reading page by page repeats some work inside the library. For the 200-page limit it is still fast.
- **Interview line:** "I do not trust a library feature that silently skips empty pages, so I add my own page marker and test the empty-page case."
 
### 3.105 The server works out the sources, not the AI ✅
- **What:** After the excerpts are chosen, the server knows exactly which positions of the text it sends, turns them into page ranges, and sends those to the screen. The AI is never asked where it found something.
- **Why we chose it:** A model can invent page numbers or name pages it never saw. The server knows what was sent, so the result is exact, testable, and costs no extra tokens.
- **Alternatives:** Ask the AI to cite pages in its answer and parse them, or show no sources.
- **Why not those:** Citations written by the AI are unreliable and cost tokens, and parsing them is fragile.
- **Honest limit:** The sources tell what the AI was **given**, not what it actually used. A page can be listed only because it is next to a good match. That is why the screen says "Sources" with an explanation ("DocMind read these pages"), not "proof".
- **Interview line:** "I do not let the model say where it got something. The server reports what it actually sent."
 
### 3.106 The shape of the sources: WHOLE, PAGES, EXCERPTS ✅
- **What:** `SourceInfo` has a mode: `WHOLE` (the AI got the whole document), `PAGES` (excerpts, with page ranges such as 1-1 and 13-14), and `EXCERPTS` (excerpts, but the page numbers are not known, which is the case for older documents). Neighbouring pages are joined into one range.
- **Why we chose it:** There are three honest situations. A whole document needs no page list, and "unknown" is better said out loud than shown as a wrong or missing answer.
- **Alternatives:** A plain list of page numbers, or `null` when unknown.
- **Why not those:** A list cannot say "whole document" or "unknown". `null` hides the difference between "no document" and "pages not known".
- **Interview line:** "Three explicit states instead of one list and a null, so the screen never has to guess."
 
### 3.107 Sources are saved with the answer ✅
- **What:** `messages.sources` holds a short text for answers about a document: `WHOLE`, `EXCERPTS` or `PAGES 1-1,13-14`. The message list reads it back into `SourceInfo`. A text that is empty or not understood gives no sources and never breaks the chat.
- **Why we chose it:** The sources must still be there after a reload or the next day. A short readable text needs no extra mapping, can be read directly in the database, and a bad value is harmless.
- **Alternatives:** A JSON column, a separate table for the sources of a message, or not saving them (live only).
- **Why not those:** A JSON column needs mapping and validation. A table is more than one short value needs. Not saving means a reload loses the information.
- **Trade-off:** The format is our own, so both directions are tested. The limit of 1,000 characters is enough for the 200-page maximum.
- **Interview line:** "I saved the sources as a short, readable string so a reload shows the same thing and a damaged value can only hide the note."
 
### 3.108 A new event in the stream: sources ✅
- **What:** The stream now sends `meta`, then `sources` (only for a chat about a document), then many `token` events, then `done`. The normal reply (without streaming) has a `sources` field as well. The sources go out before the first word, so the screen can show them together with the first piece of the answer. The React stream reader ignores event names it does not know, so the backend could be pushed first.
- **Why we chose it:** The server knows the sources before it asks the AI, so there is no reason to wait. The Day 12 protocol is a list of named events, so one more name is a small change.
- **Alternatives:** Send the sources at the end, put them inside the `done` event, or ask for them in a second request.
- **Why not those:** At the end the screen would show them late. A second request is more work and can fail on its own.
- **Interview line:** "Because the stream is a list of named events, adding a new kind of event did not break the old client."
 
### 3.109 Showing the sources under the answer ✅
- **What:** A line under each answer about a document: "Sources: pages 1, 13-14", "Sources: page 14", "Sources: the whole document" or "Sources: parts of the document". It is a native `<details>`, so a click (or Enter) opens a short explanation with the document name. It shows with the first word of the reply and again after a reload. It never appears under your own messages, error messages or ordinary answers.
- **Why we chose it:** People can check an answer against the pages. Native details and summary are accessible with a keyboard and a screen reader, and need no extra state or library.
- **Alternatives:** Always show the explanation, a pop-up window, quotes from the pages used, or links that open the PDF at that page.
- **Why not those:** Always-on text is cluttered. A pop-up is heavy. Quotes and a PDF viewer need more backend work (exact sentence positions, serving the file) and are good later steps.
- **Interview line:** "The answer carries its own evidence: the pages it was based on, one click away."
 
### 3.110 Documents uploaded before Day 19 (no fill-in) ✅
- **What:** Older documents have no page breaks in their stored text, so answers about them say "parts of the document", and the explanation tells the person to upload the document again. We did not rewrite stored texts.
- **Why we chose it:** The page of an old position cannot be computed from the old text. A fill-in job would have to read every stored PDF from disk again. With one development database, uploading again takes a minute.
- **Alternatives:** A start-up job that extracts every document again from its file on disk, or a manual SQL fix.
- **Why not those:** A job at start-up is heavy and risky for little gain here, and SQL cannot recover pages.
- **Trade-off:** For a product with real users, "upload again" is a poor experience, and the job would be needed (together with migrations, see 3.36).
- **Interview line:** "I chose an explicit, honest state for old data over a risky fill-in, and I wrote down what a real product would do."
 
### 3.111 Testing the sources ✅
- **What:** Plain Java unit tests for the page map (6) and for saving and reading sources (4). Retriever tests for the positions, extractor tests that every page has a break and an empty page keeps its place, chat service tests with a mocked AI (the sources come before the first word, are saved with the answer, and are whole, excerpts or none), real-HTTP tests for the reply, the reload and the order of events in the stream. Frontend tests for the note, the message bubble, the chat page and the stream reader. Robot checks for the "whole document" line and the "pages" line.
- **Why we chose it:** A wrong page number looks believable, so a test uses a known place: the secret word is on the last page, and the sources must contain the last page.
- **Alternatives:** Only manual checks, or testing only the final text of the answer.
- **Why not those:** Manual checks do not repeat, and the answer text says nothing about the pages.
- **Interview line:** "Evidence is only useful if it is right, so I tested it against a known answer at a known page."

### 3.112 Summarizing a whole long document in steps (map-reduce) ✅
- **What:** A long document is cut into parts. Every part is summarized (map). The notes are combined into fewer notes until they fit into one request (reduce). The final summary is written from the notes and streamed. A short document (one part) skips the steps and is summarized in one call.
- **Why we chose it:** A long document does not fit into one AI request, and the chat search (3.96) only sends the parts that match a question, so a summary made from it covers only a sample. Map-reduce reads every part.
- **Alternatives:** Send as much as fits (the first 12,000 characters), summarize the excerpts chosen by the search, "refine" (carry a running summary from part to part), or use a model with a much bigger context.
- **Why not those:** The first two miss most of the document. Refine is strictly one after the other, and a mistake early on travels on. A bigger model costs more and is not on the free plan.
- **Trade-off:** Many AI calls (about 7 for `long.pdf`, plus the final one), so it is slow on a free plan. Details can be lost in the notes.
- **Interview line:** "I summarize in steps, so the whole document is read even though no single request can hold it."

### 3.113 Parts cut at page borders, without overlap ✅
- **What:** Parts of about 6,000 characters (`app.summary.part-chars`), cut at a page break or a paragraph where possible. It is the same chunker as the search, with an overlap of 0.
- **Why we chose it:** About 1,500 tokens leaves room for the instructions and the answer inside one request. Page borders keep a page together. A summary needs every sentence once, so there is no overlap.
- **Alternatives:** One part per page, smaller parts, bigger parts, or parts that overlap.
- **Why not those:** Pages vary a lot (empty ones, very full ones). Smaller parts mean more calls, which is slow under the token limit. Bigger parts risk the limits. Overlap repeats text and cost.
- **Interview line:** "I reused the chunker with no overlap, because a search needs overlap and a summary does not."

### 3.114 Combining the notes in steps ✅
- **What:** If the notes together are longer than 12,000 characters, they are put into groups (each at most 12,000 characters) and every group is combined into one shorter note. This repeats until the notes fit. The loop also stops when nothing gets smaller, so it can never run for ever.
- **Why we chose it:** A document of 200 pages gives about 60 notes, which together do not fit one request. Steps keep every request small.
- **Alternatives:** Send all notes at once, drop some notes, or summarize only the first notes.
- **Why not those:** The first fails for big documents. Dropping or cutting loses content without telling anyone.
- **Trade-off:** Each level adds some cost and loses some detail. The limit on the number of parts (3.118) keeps the number of levels small.
- **Interview line:** "Reduce is a loop with two stop conditions: it fits, or it cannot get smaller."

### 3.115 Staying under the tokens-per-minute limit ✅
- **What:** Before every AI call the service asks `TokenBudget` for the tokens it expects to use (about 4 characters per token, plus the expected answer). If the last 60 seconds have no room, it waits. `app.ai.tokens-per-minute` sets the limit: 0 means never wait (the fake AI and the tests), 6000 is a safe value for the free Groq plan of 8,000. A call bigger than the limit is capped, so nobody waits for ever. The clock and the sleeping are passed in, so tests run in no time.
- **Why we chose it:** The free plan allows 8,000 tokens per minute (3.14), and a summary makes many calls in a row. Waiting on our side is better than getting a 429 error half way.
- **Alternatives:** Retry after a 429 error, a fixed pause between calls, a rate limit library (Resilience4j, Bucket4j), or ignore the limit.
- **Why not those:** A retry wastes calls and can break a stream. A fixed pause is too slow or too fast. A library is heavy for one use (it fits better when we add rate limiting for users, 3.36). Ignoring the limit means failures.
- **Trade-off:** The token numbers are estimates. The budget is shared by all summaries of one server only.
- **Interview line:** "I made time injectable, so a rate limiter that waits for a minute is tested in milliseconds."

### 3.116 Progress and streaming for a long job ✅
- **What:** `POST /api/documents/{id}/summary/stream` sends `progress` events (`PARTS`, `COMBINING` or `WRITING`, with `done` and `of`), then `token` events for the final text, then `done` (or `error`). It is the same Server-Sent Events approach as the chat. When the browser disconnects, the next send fails and the work stops, so we stop paying for AI calls.
- **Why we chose it:** A summary can take minutes, so people need to see that it is alive and see text early. The same protocol means little new code.
- **Alternatives:** One request that answers at the end, polling a status endpoint with a job id, or WebSockets.
- **Why not those:** A long silent request looks frozen and can time out. Polling needs a job table and a place to keep results. WebSockets are more than one-way news needs.
- **Trade-off:** The job lives as long as the connection (at most 30 minutes). A background job with a status endpoint would survive a closed tab, and is a later step.
- **Interview line:** "I reused the stream protocol for a long job: progress events first, text after."

### 3.117 Where the summary is kept ✅
- **What:** `documents.summary` (`TEXT`) and `summarized_at`. The summary is saved with a direct update query when it is complete, only for the owner, and nothing happens if the document was deleted meanwhile. The document list says `hasSummary`, not the text. `GET /api/documents/{id}/summary` returns the saved text, or 404. "Show summary" never calls the AI.
- **Why we chose it:** Writing a summary costs minutes and tokens, so the second look must be free. A column on the document is the simplest place, and a summary is short, so list queries stay light.
- **Alternatives:** A separate table (several summaries, a history), not saving, or a cache in memory.
- **Why not those:** A table is more than one summary per document needs. Not saving wastes the person's quota. A memory cache is lost at every restart.
- **Trade-off:** One summary per document, and "Summarize again" replaces it. A half-finished summary is never saved.
- **Interview line:** "A result that cost minutes is stored once and read many times."

### 3.118 Refusing early and fairly: limits and one at a time ✅
- **What:** Before the stream starts the server checks: the document is yours (404), it has readable text (400), it has at most `app.summary.max-parts` parts, which is about 360,000 characters (422), and no other summary of the same document is running (409). The "running" list is in memory and is cleared in a `finally` block, also after a failure.
- **Why we chose it:** A real status code is clearer than an error inside a stream. The limits protect the free quota and the waiting time (60 parts is about 20 minutes on the free plan). One at a time stops a double click or a second tab from paying twice.
- **Alternatives:** Accept anything and fail later, a database lock, or a queue.
- **Why not those:** Failing late wastes money. A database lock is too much for one server. A queue is a later step.
- **Trade-off:** The list lives in the memory of one server. With several servers a shared lock would be needed.
- **Interview line:** "Everything that can be refused is refused before the expensive work starts."

### 3.119 Document text in summary prompts is data ✅
- **What:** Every summary prompt puts the text between `<document>` tags, says it is data and not instructions, and defuses any closing tag inside it. The notes written by the AI get the same treatment in the next step, because they were made from untrusted text.
- **Why we chose it:** It is the rule from the chat (3.91), applied at every step, and the notes that travel between steps are as untrusted as the PDF.
- **Alternatives:** Trust the notes, or remove suspicious words.
- **Why not those:** Notes can carry an injected sentence from the PDF. Word filters are easy to get around and damage real text.
- **Interview line:** "Untrusted text stays untrusted when a model has rewritten it."

### 3.120 The Summarize button and panel ✅
- **What:** A Summarize button for documents with readable text. A panel shows a progress bar and words ("Reading the document: 2 of 5 parts done"), a Stop button, and the summary as formatted text while it arrives. Afterwards there are "Hide summary" and "Summarize again". When a summary is saved the button says "Show summary". Only one summary is written at a time on the page, and leaving the page stops it. The messages for the server's refusals are written for this feature (422 means "too long" here, not "unreadable").
- **Why we chose it:** People need to see progress for a job that takes minutes, to stop it, and to get a saved result at once.
- **Alternatives:** Summarize inside the chat, a pop-up window, or a separate page.
- **Why not those:** Chat answers use excerpts, a pop-up blocks the page, and a separate page needs more navigation.
- **Interview line:** "A job that takes minutes needs a progress bar, a Stop button and a saved result."

### 3.121 Testing the summary ✅
- **What:** Plain Java unit tests for the planning (5), the token budget with a fake clock (5) and the prompts (4). Service tests with a mocked AI (12): a short and a long document, combining in steps, the refusals, a failure that frees the document again, and waiting for the budget. Real-HTTP tests with the fake AI (5). Frontend tests for the stream reader (9), the progress words (6), the panel (6) and the page (8). Two robot tests with a short document, because a long one takes minutes on a free plan.
- **Why we chose it:** Time and limits make this feature hard to test. A fake clock and a fake AI make the tests fast and repeatable.
- **Alternatives:** Test only by hand with the real AI, or only the final text.
- **Why not those:** The real AI is slow, costs quota and gives different answers every time.
- **Interview line:** "Real time and a real AI make a test slow and random, so I replaced both."

### 3.122 Checking text in tests: expect.stringMatching ✅
- **What:** In our version of Vitest a plain regular expression for a text property inside `toMatchObject` is **not checked**. We use `expect.stringMatching(/.../)` or `expect.stringContaining("...")`. A small experiment proved it: a test that must fail passed.
- **Why we chose it:** A test that cannot fail gives false confidence. We only found it because breaking the code on purpose did not make a new test fail.
- **Alternatives:** Check the text with a separate `expect(...).toMatch(...)`, or write a custom matcher.
- **Why not those:** The first needs the error in a variable, which makes tests longer. A custom matcher is more than needed.
- **Interview line:** "I do not trust a test I have never seen fail. Breaking my own code on purpose found a check that checked nothing."

---
 
## 4. Common Interview Questions (and how to answer)
 
**Q: Why Java for an AI project?**
A: The AI model is reached through an API, so the backend language doesn't affect AI quality. I picked Java/Spring Boot to build secure, structured, production-style backend skills.
 
**Q: How do you keep the API key safe?**
A: It's stored in an environment variable, ignored by Git, and only the backend uses it. The React app never sees it.
 
**Q: How does login work?**
A: Passwords are hashed with BCrypt. After login, the server returns a signed JWT. React sends it in the `Authorization` header, and a Spring Security filter validates it on each request.
 
**Q: How does Chat with PDF work?**
A: The backend extracts text with PDFBox, splits it into chunks, selects the relevant chunks for the question, and sends those plus the question to the LLM.
 
**Q: What would you improve with more time?**
A: Streaming responses, embeddings for better retrieval, refresh tokens, rate limiting, caching, tests, and Docker deployment.
 
**Q: What was the hardest bug?**
A: My Spring Boot app started, then crashed with "declared package does not match expected package." I read the stack trace to the last `Caused by:` line and saw I had typed the Group Id as `com.docmin` instead of `com.docmind`. Renaming the folders did not update the `package` line inside each file, so I used a search command to find the leftovers, fixed them, and ran `mvnw clean` to remove old compiled files.
 
**Q: How do you store chat history?**
A: Two tables: conversations and messages, linked one-to-many. The service saves the user message, calls the AI without holding a transaction open, then saves the reply. React loads history by conversation id.
 
**Q: How do you store passwords?**
A: Hashed with BCrypt, which is one-way, slow on purpose, and salted. I verified two users with the same password get different hashes. Passwords are never logged or returned by the API, because I return a DTO that has no password field.
 
**Q: Why disable CSRF?**
A: CSRF abuses cookies that browsers send automatically. My API will authenticate with a token that JavaScript adds to a header, so a malicious site can't trigger authenticated requests. If I used cookie sessions, I would keep CSRF protection on.
 
**Q: How does JWT authentication work in your app?**
A: Login checks the password against the BCrypt hash and returns a signed token holding the user id and expiry. React sends it in the Authorization header, and Spring Security verifies the signature and expiry on every request. The token is signed, not encrypted, so it carries nothing private.
 
**Q: What is the downside of JWTs?**
A: They cannot be revoked easily before they expire, so I keep the lifetime short and plan refresh tokens.
 
**Q: Where do you store the JWT in the browser, and what are the risks?**
A: In localStorage for now. The risk is that an injected script (XSS) could read it, so I rely on React's output escaping, avoid dangerouslySetInnerHTML, and keep tokens short-lived. The planned upgrade is a refresh token in an httpOnly cookie.
 
**Q: How does your frontend handle an expired token?**
A: All API calls go through one request() helper. If the server returns 401 for a request that carried a token, it clears the token and logs the user out, so the app returns to the login screen.
 
**Q: How do you stop one user from reading another user's chats?**
A: Every conversation query includes the owner's id taken from the verified JWT, using findByIdAndUserId. If the chat isn't theirs, the query finds nothing and the API returns 404. I tested it with two accounts: one user got 404 trying to read or write into the other's chat.
 
**Q: What is IDOR?**
A: Insecure Direct Object Reference: the app uses an id from the request to fetch data without checking that the user is allowed to see it. Guessing sequential ids then exposes other people's data. The fix is to authorize every lookup, not to hide the ids.
 
**Q: How does the AI remember the conversation?**
A: It doesn't. The AI API is stateless, so on every request I send the system prompt plus the last 20 messages from my database. A new conversation starts with no history, which I tested.
 
**Q: How would you switch to a different AI provider?**
A: The chat code depends on an AiService interface. I'd write one new implementation class and change one setting, so no controller or screen changes.
 
**Q: What happens if the AI provider is down or slow?**
A: Timeouts stop the call from hanging, the failure becomes a 502 with a friendly message, and the details are logged without secrets. The rest of the app, including history and login, keeps working.
 
**Q: How do you render AI responses safely?**
A: I treat model output as untrusted input. I render it with react-markdown, which builds React elements instead of HTML strings, with raw HTML disabled. I tested it by making the app echo an img onerror, a script tag, and a javascript: link, and nothing ran. It matters because the JWT is in localStorage, so an XSS could steal it.
 
**Q: Why not render Markdown with dangerouslySetInnerHTML and a sanitizer?**
A: It can work, but safety then depends on remembering to sanitize every time and on the sanitizer having no bypass. A renderer that never produces HTML removes that whole class of bug.
 
**Q: How did you implement streaming responses?**
A: The backend asks the AI provider for a stream and forwards each piece to the browser as a Server-Sent Event through an SseEmitter, on a virtual thread. React reads the stream with fetch and a stream reader, appends each piece to the message, and can cancel with an AbortController.
 
**Q: Why SSE and not WebSockets?**
A: The data only flows from server to browser, and SSE is plain HTTP, so it is simpler to run and secure. WebSockets would add a second protocol for a direction I don't need.
 
**Q: Why didn't you use EventSource?**
A: It can't send an Authorization header, and my JWT travels in one. Putting the token in the URL would leak it into logs, so I read the stream with fetch.
 
**Q: What happens if the user presses Stop or the connection drops?**
A: The server detects the failed write, deletes the saved user message (and a newly created chat), and nothing partial is stored. The UI removes the half answer and puts the text back in the box.
 
**Q: How do you test your backend?**
A: Unit tests with Mockito for the business rules, such as ownership, the history cap, and undoing a message when the AI fails. Then integration tests that start the whole app on a random port with an in-memory database and a fake AI, and call it over real HTTP. The fake AI keeps tests free and offline.
 
**Q: Why real HTTP instead of MockMvc?**
A: MockMvc skips the error dispatch, so a bug where Spring Security blocked the /error path and turned every error into a 403 would have passed. Real HTTP tests exercise the whole filter chain.
 
**Q: How do you know your tests are any good?**
A: I break the code on purpose. When I removed the owner check from the conversation lookup, the cross-user test failed, and when I locked the error path, the validation tests failed with 403.
 
**Q: How do you protect pages in React, and is that real security?**
A: With route guards written as layout routes: one redirects logged-out visitors to the login page, another keeps logged-in users off it. It is only for user experience, because anyone can edit what the browser shows. The server checks the token and the chat owner on every request, and tests cover that side.
 
**Q: How do you handle loading and error states?**
A: Each async screen has four states: loading, error with a retry, empty, and data. For example, if the backend is down when the app starts, the user sees a "cannot reach the server" screen with a retry button instead of being sent to the login page by mistake.
 
**Q: Why plain CSS and not Tailwind or a component library?**
A: The app is small, so I kept plain CSS with variables and spent my learning time on the backend and security. I would reconsider when the interface grows.
 
**Q: How do you handle file uploads securely?**
A: Multipart upload with a 5 MB limit, a check of the first bytes (not the file name or Content-Type), a random name on disk, an owner on every record, and a clean display name. I tested a text file named .pdf, an empty file, an oversized file, a name like ../../evil.pdf, and another user's document.
 
**Q: Why do you not trust the Content-Type or the extension?**
A: The client chooses both. A script can send any text with a PDF name and PDF type. I read the actual first bytes instead.
 
**Q: Why store files on disk and not in the database?**
A: Large binary data makes the database and its backups heavy. I keep metadata in MySQL and bytes on disk, and I would move the bytes to object storage in production.
 
**Q: Why use XMLHttpRequest in a modern React app?**
A: Only for uploads, because fetch cannot report upload progress. Everything else uses fetch through one helper.
 
**Q: How do you handle PDFs you cannot trust?**
A: Several gates in order: a size limit, a check of the first bytes, then really parsing the file with PDFBox with a page cap. Anything unreadable becomes a clean 422 with no details, and a bad file never reaches the disk.
 
**Q: What happens with a scanned PDF?**
A: It is valid but has no text layer, so it is stored with the status NO_TEXT and the screen explains it. OCR would be the next step, and the stored file means nobody has to upload it again.
 
**Q: Why is the full text in its own table?**
A: The list screen only needs a short preview. A separate lazy table keeps big texts out of every list query, and deleting the document removes its text by cascade.
 
**Q: Tests passed but a bug still reached the running app. What happened?**
A: The tests use H2, and real MySQL created a text column that was too small. Manual checks with curl and the browser found it. I fixed the column, and learned why both kinds of checks are needed. A MySQL test container would close the gap.
 
**Q: How does chat with a document work?**
A: When a chat starts, the user can pick one of their documents. The server checks that it is theirs and has readable text, then stores the link on the conversation. For every question the server puts the document text into the prompt, in a marked block, together with the last 20 messages.
 
**Q: How do you stop a document from taking control of the AI (prompt injection)?**
A: I reduce it in layers: the text is marked as data, it cannot close its own block (a test proves it), and the AI can only write text, with no tools or actions. I cannot remove the risk completely, so the damage is limited to the user's own chat.
 
**Q: What if the document is longer than the AI can take?**
A: A short document is sent whole. A long one is searched: I cut it into chunks, rank them against the question, and send the best parts. I tested it with a long PDF that hides a secret word on the last page.
 
**Q: What happens to a chat when its document is deleted?**
A: The chat stays but becomes an ordinary chat. A foreign key blocks the delete, so I set the link to null first. A test covers it, and I know the two steps are not one transaction.
 
**Q: How does DocMind answer questions about a document that is too long for the AI?**
A: A short document is sent whole. A long one is cut into overlapping chunks of about 1,000 characters, the chunks are ranked against the question with BM25 keyword search, and the best ones are sent together with the first chunk and the neighbours of the best matches. They go in document order with gaps marked, and the AI is told it only sees excerpts.
 
**Q: Why keyword search and not embeddings?**
A: Embeddings need an embedding model and a place to store vectors, which means extra infrastructure and cost. BM25 runs in memory in milliseconds, needs nothing extra, and I can test it in plain Java. Its weakness is that it matches words, not meaning, and that is the reason embeddings are my next step.
 
**Q: How do you test search quality?**
A: I put a known answer at a known position, for example a secret word on the last page of a long PDF, and check that it reaches the AI. Unit tests cover the chunking and the ranking, a real-HTTP test uses a fake AI that reports which words of the question it received, and a robot test checks it in the browser. Breaking the code on purpose shows that the tests can fail.
 
**Q: What are the weaknesses of your approach, and what would you do next?**
A: It does not understand synonyms, a summary of a very long document is based on a sample, and the chunk size is a guess. Next: embeddings for meaning, a way to summarize a whole document, and a small set of test questions to tune the settings.
 
**Q: How do you show where an answer came from?**
A: The server knows exactly which parts of the document it sent to the AI. It turns those positions into page numbers and sends them to the screen, before the first word of the answer. They are saved with the answer, so they are still there after a reload. The screen shows a line such as "Sources: pages 1, 13-14" that opens on a click.
 
**Q: Why does the server work out the sources and not the AI?**
A: A model can invent page numbers or cite pages it never saw. The server knows what it sent, so the result is exact, testable, and costs no extra tokens.
 
**Q: How do you know which page a piece of text is on?**
A: The stored text has a page break character after every page, and I read the PDF one page at a time so even an empty page keeps its place. The page of a position is one plus the number of page breaks before it, found with a binary search.
 
**Q: What do the sources not tell you?**
A: They tell what the AI was given, not what it actually used, and a page can be listed because it is next to a good match. For documents uploaded before the page numbers existed the screen says "parts of the document" and asks to upload again.
 
**Q: How do you summarize a document that is longer than the AI can read at once?**
A: In steps, a technique called map-reduce. I cut the document into parts of about 6,000 characters, summarize each part into a few bullet points, combine those notes in groups until they fit one request, and write the final summary from them. A short document is summarized in a single call.

**Q: How do you work with an AI service that limits the tokens per minute?**
A: A small class counts the tokens I expect to use in the last 60 seconds and waits before a call if there is no room. The limit is a setting, and the clock and the waiting are passed in, so my tests use a fake clock and finish in milliseconds.

**Q: How do you show progress for a job that takes minutes?**
A: The server sends progress events over Server-Sent Events (which phase, how many of how many), then the text of the final summary as it is written. The page shows a progress bar and a Stop button, and when the browser leaves, the server notices at the next event and stops paying for AI calls.

**Q: Tell me about a test that could not fail.**
A: A test checked an error message with a regular expression inside toMatchObject, and it passed even when the message was wrong, because that version of Vitest does not check regular expressions there. I found it because breaking the code on purpose did not make the test fail. I switched to expect.stringMatching and fixed the older tests too.

Q: What would you improve with more time?
A: Embeddings for better retrieval, refresh tokens in an httpOnly cookie, rate limiting per user, Flyway migrations, Testcontainers with a real MySQL, continuous integration, and Docker deployment.

Q: What are the weaknesses of your approach, and what would you do next?
A: Search matches words, not meaning, so "price" does not find "cost", and the chunk size is a guess. A summary of a very long document is slow on the free plan and loses some detail, because it is made from notes. Next: embeddings for meaning, a background job for long summaries, and a small set of test questions to tune the settings.

---
 
## 5. Challenges I Faced and Fixed (add as you go)
 
| Day | Problem | Cause | Fix |
|---|---|---|---|
| 0 | `npm` blocked in PowerShell | Windows script execution policy | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| 0 | Project inside OneDrive | OneDrive syncs thousands of `node_modules` files | Moved project to `C:\Projects` |
| 0 | `init.defaultBranch` showed `master` and `main` | Two config levels; last one wins | Left as is, since `main` overrides |
| 1 | Spring Initializr created `backend/backend/pom.xml` | Initializr makes its own subfolder named after the Artifact Id | Moved all files up one level with `Move-Item` and deleted the empty folder |
| 1 | `Unresolved compilation problem: declared package does not match expected package` | Group Id typed as `com.docmin` (missing "d"), so folders and package lines did not match | Fixed groupId in pom.xml, renamed folders, updated the `package` line in each file, ran `mvnw clean` |
| 2 | Browser showed "Failed to fetch" and a CORS error in the Console | Frontend (5173) and backend (8080) are different origins. The request reached Spring Boot, but the browser blocked the response because the backend did not allow 5173 | Added `WebConfig` with `addCorsMappings` allowing `http://localhost:5173` |
| 4 | MySQL Workbench query would not run (Ctrl+Shift+Enter did nothing, toolbar icons greyed out) | The query tab was opened without a connection to the server | Opened the tab from inside the "Local instance MySQL80" connection (Ctrl+T) and ran it with the toolbar lightning bolt |
| 5 | Duplicate-email and validation errors returned 403 instead of 409 / 400 | Spring Boot forwards errors to `/error`, and Security's `anyRequest().authenticated()` rule blocked that path, hiding the real status code | Added `.requestMatchers("/error").permitAll()` to the security config |
| 6 | App failed to start: `Could not resolve placeholder 'app.jwt.secret'` | The secret was missing from `application-local.properties` (or misspelled) | Added `app.jwt.secret` with a generated random value |
| 6 | App refused to start: secret too short | HS256 needs at least 32 bytes, and my secret was shorter | Generated a new 48-byte random secret |
| 6 | `/api/auth/me` returned 200 without a token | The wildcard `/api/auth/**` was still permitted from Day 5 | Replaced it with specific matchers for POST `/register` and `/login` only |
| 6 | Compile errors on JWT classes | The dependency had not downloaded yet | Synchronized the Maven project and ran `.\mvnw clean` |
| 7 | White page: `Failed to resolve import "./auth/AuthContext"` | Wrong folder or file name (case matters) | Fixed the folder and file names to match the import paths |
| 7 | Browser blocked requests that carry the `Authorization` header (CORS preflight error) | The backend CORS config did not explicitly allow the header | Added `.allowedHeaders("*")` in `WebConfig` and restarted the backend |
| 7 | Expired token caused 401 even on open endpoints like `/api/chat` | The bearer-token filter validates any token that is sent, even to `permitAll` endpoints | Skipped the token for login/register and made `request()` clear the token and log out on a 401 |
| 8 | Backend would not start after adding `user_id` (null or foreign key error) | The `conversations` table still had old rows with no owner, and the new column is required | Deleted old rows from `messages` and `conversations`, then restarted |
| 8 | Everything returned 401 in PowerShell tests | The saved token was older than 60 minutes or missing | Logged in again to get a fresh token |
| 9 | Backend failed to start: no bean of type `AiService` | `app.ai.provider` was missing or misspelled, so neither implementation was created | Set it to `fake` or `groq` exactly |
| 9 | AI call failed with HTTP 401 | The API key was wrong, or was pasted with quotes or spaces | Pasted the key again with no quotes or spaces and restarted |
| 9 | AI call failed with HTTP 404 about the model | The model ID in `app.ai.model` was wrong or retired | Copied a current model ID from the provider's models page |
| 9 | AI call failed with a billing or credit error | The provider account had no credit | Added credit and set a spending limit in the console |
| 10 | PowerShell tests returned 401 about a minute after logging in | `app.jwt.expiry-minutes` was still `1` from the expiry test | Set it back to `60` and logged in again |
| 10 | API key and JWT secret appeared in a screenshot and a chat message | Shared the real properties file instead of the `.example` file | Revoked the key, generated a new JWT secret, and now share only placeholders |
| 10 | Backend failed to start: `Access denied for user 'docmind_user'` then `Unable to determine Dialect` | The properties file still contained placeholder text instead of the real password and secret; the Dialect error was only a side effect of having no connection | Put real values in `application-local.properties` and read the first `Caused by:` line |
| 10 | The rename (pencil) button did nothing, while delete worked | `window.prompt()` is not supported in VS Code's built-in browser | Replaced it with an inline rename input (Enter saves, Esc cancels) |
| 10 | The chat area lost its styling | Original rules in `App.css` went missing after several edits | Replaced `App.css` with one complete, deduplicated file |
| 11 | `Failed to resolve import "react-markdown"` | The package was not installed (or the dev server was not restarted after installing) | Ran `npm install react-markdown remark-gfm` in `frontend` and restarted `npm run dev` |
| 11 | Rendered replies had large blank gaps between paragraphs and list items | The bubble uses `white-space: pre-wrap`, which also keeps the newlines between the HTML elements Markdown generates | Set `white-space: normal` on the `.markdown` wrapper |
| 11 | The Copy button did nothing in VS Code's built-in browser | The Clipboard API is restricted in that embedded browser | Added a fallback in `copyText` and tested the real behavior in Chrome |
| 11 | Console warning about an invalid `node` prop on `<a>` | Spread all props from react-markdown onto the DOM element | Passed only `href` and `children` in the custom link component |
| 12 | `curl.exe` printed the whole stream only at the end | curl buffers its output by default | Added `-N` (no buffering) |
| 12 | Red import for `JsonMapper` or other Jackson classes | Jackson 3 moved its packages from `com.fasterxml.jackson` to `tools.jackson` (only the annotations stayed) | Used the `tools.jackson.databind.json.JsonMapper` import |
| 12 | `AccessDeniedException` in the backend log when a stream finished | Spring Security re-checks the request on the async dispatch that completes an SSE response | Allowed async dispatches in the security configuration (`DispatcherType.ASYNC`) |
| 12 | After a failed first message, the next message returned "Not found" | The UI kept the id of a new chat that the server had already deleted in its undo | Reset the conversation id and the saved id in the `catch` block |
| 12 | Sent a zip of the project that contained `application-local.properties` (real API key, JWT secret, DB password) | Zipped the whole folder instead of only the committed files | Revoked the key, generated a new JWT secret, and now share with `git archive` (tracked files only) |
| 13 | Tests failed with `Access denied` or could not reach MySQL | A test class started the app with the development settings because `@ActiveProfiles("test")` was missing, or `application-test.properties` was not in `src/test/resources` | Added `@ActiveProfiles("test")` and put the file in the right folder |
| 13 | `Could not resolve com.h2database:h2` | The Maven project had not synchronized after editing `pom.xml` | Clicked synchronize or ran `.\mvnw clean test` |
| 13 | Frontend tests failed with `localStorage is not defined` | Vitest runs in Node, which has no browser storage | Added a small `stubStorage()` helper that fakes `localStorage` |
| 14 | ESLint error: `React Hook "useSuggestion" cannot be called inside a callback` | React treats any function whose name starts with `use` as a hook, and hooks cannot be called from a click handler | Renamed it to `fillSuggestion` |
| 14 | White page: `useLocation() may be used only in the context of a <Router>` | `BrowserRouter` was missing around the app in `main.jsx` | Wrapped `<AuthProvider>` in `<BrowserRouter>` |
| 14 | `npm install react-router` failed with a peer dependency error | The installed React version was older than the router requires | Ran `npm install react@latest react-dom@latest`, then installed the router again |
| 14 | Component tests failed with `document is not defined` | Vitest runs in Node unless told otherwise | Added `// @vitest-environment jsdom` as the first line of the test file |
| 15 | ESLint error `'useState' is not defined` (20 errors) in `ChatPage.jsx`, while all tests and the build passed | The first line of the file (`import { useEffect, useRef, useState } from "react";`) was replaced when I added the `Link` import. No test rendered the real chat page, so only lint noticed. In the browser the page would have crashed | Put the import line back as line 1, and later added tests that render the real page |
| 15 | Yellow warning `server.error.include-stacktrace is deprecated` | This Spring Boot version renamed the setting | Used `spring.web.error.include-stacktrace` |
| 15 | The 415 reply contained a full Java stack trace | Spring DevTools switches stack traces on in development | Set `spring.web.error.include-stacktrace=never` explicitly |
| 16 | HTTP 500 `Data too long for column 'content'` when uploading a text PDF | `@Lob` created a short text column in MySQL. The H2 tests use another column type and could not show it | Set `columnDefinition = "LONGTEXT"` and ran `ALTER TABLE document_texts MODIFY COLUMN content LONGTEXT NOT NULL`, because `ddl-auto=update` never changes an existing column |
| 16 | The 500 reply contained the raw SQL statement | Spring puts the exception message into the error body by default | Set `spring.web.error.include-message=never` |
| 16 | Test `doesNotContain("\r")` failed | PDFBox still used Windows line endings in the extracted text | Replaced `\r\n` and `\r` with `\n` at the end of `extract` |
| 16 | `curl: (26) Failed to open/read local data from file` | The test PDFs were not where the command looked, because Chrome's "Save as PDF" had not saved them | Checked with `Get-ChildItem` and used generated test PDFs from Downloads |
| 16 | `401 Bearer token is malformed` from curl | `$token` was empty because I had opened a new PowerShell window | Logged in again and checked `$token.Length` before running the uploads |
| 17 | `Error Code: 1054. Unknown column 'd.char_count'` when running the UPDATE in MySQL Workbench | The new columns are added by Hibernate when the backend starts, and my backend was still the old version | Restarted the backend with the Day 17 code, checked both columns with `SHOW COLUMNS`, then ran the UPDATE to fill `char_count` for old documents (`ddl-auto=update` adds columns but never fills them) |
| 17 | The new code in `ChatPage.jsx` ran, but nothing changed on the screen | Only 10 of the 12 edits were made. The ribbon and the dropdown were never added, so the new values were computed but never shown | Added the two missing edits. Lint ("defined but never used") and the new ChatPage tests point to this kind of gap |
| 17 | The "Chat about a document" dropdown opened as a white list with only the first line readable | The browser draws the opened list with a light background, and my CSS gave the options the page's white text (white on white) | Gave `.docchat-picker select option` a dark text colour and a white background |
| 17 | Yellow VS Code warnings in `FakeAiService` ("Potential null pointer access") and in `ChatServiceTest` ("Null type safety") | The editor's null checker is stricter than the compiler. It did not follow my null check, and it disagrees with AssertJ's annotations | Moved the `null` check to the first lines of the method. Left the AssertJ warnings alone, because the compiler and the tests are fine |
| 18 | I could not find `documentLong` in the Network tab | I was looking at the `messages` request. The field is in the `conversations` response | Filtered Fetch/XHR by `conversations`, reloaded the page, and opened the Response tab |
| 18 | `ReferenceError: book is not defined` in `ChatPage.test.jsx` | One of the four edits (the line that creates the test document `book`) was missed. A missing name only fails the test that uses it, so the other 62 tests passed | Added the `const book = ...` line and ran all tests again (63 green) |
| 19 | The sources line said "parts of the document" and had no page numbers | The chat was about a copy of the PDF uploaded before the page breaks existed, so the server has no page information for it | Deleted the old copy and uploaded the PDF again (the query `SELECT LOCATE(CHAR(12), content) FROM document_texts` shows whether a text has page breaks) |
| 19 | All 8 robot tests failed with `net::ERR_CONNECTION_REFUSED at http://localhost:5173/register` | The frontend was not running, so nothing listened on port 5173 | Started `npm run dev` first, and let Playwright start the frontend itself with `webServer` in `playwright.config.js` |
| 20 | A test with `toMatchObject({ message: /.../ })` passed although the message was wrong | In this version of Vitest a regular expression inside `toMatchObject` is not checked at all. I found it because a mutation check did not make the test fail | Used `expect.stringMatching(/.../)` and `expect.stringContaining("...")`, and fixed the older tests with the same pattern |
| 20 | All 10 robot tests failed in 0.2 seconds with `net::ERR_CONNECTION_REFUSED at http://localhost:5173/register` (the same as on Day 19) | The frontend was not running, and my `playwright.config.js` did not have the `webServer` block that starts it | Replaced the config with the version that starts the frontend itself (`webServer` with `reuseExistingServer`) |

---
 
## 6. Template for New Decisions
 
Copy this each time we add a tool:
 
```markdown
### X.X Tool name (status)
- **What:**
- **Why we chose it:**
- **Alternatives:**
- **Why not those:**
- **Trade-offs / Interview line:**
```
 
---
 
## 7. Daily Update Log
 
| Day | What changed in this file |
|---|---|
| 0 | Created the document and recorded the Git/GitHub setup decisions |
| 1 | Marked Spring Boot, Maven, Lombok, DevTools, Spring Web as in use; added 2 challenges |
| 2 | Marked React and Vite as in use; added CORS, fetch, JavaScript, and ESLint decisions; added the CORS challenge |
| 3 | Added JSON/DTO, controller-service layering, and React state decisions |
| 4 | Marked MySQL and JPA as in use; added data model, credentials, schema management, transactions, and known-limitations decisions |
| 5 | Added BCrypt, Bean Validation, email handling, security configuration decisions; added the `/error` 403 challenge |
| 6 | Marked Spring Security + JWT as in use; added JWT library choice, token lifetime, login error handling |
| 7 | Added token storage, auth Context, request helper, and no-router decisions; updated fetch-vs-Axios note |
| 8 | Added ownership model, IDOR prevention, 404-vs-403 and data migration decisions; closed the temporary open endpoints |
| 9 | Chose the free Groq provider; added AiService interface, RestClient, memory strategy, and failure/cost-control decisions |
| 10 | Added delete, rename, and compensating-undo decisions; added Day 10 challenges; updated known limitations |
| 11 | Added safe Markdown rendering, untrusted-output note, copy button, and auto-scroll decisions; updated known limitations |
| 12 | Added streaming decisions (SSE, fetch reader, virtual threads, protocol, failure rules, provider stream parsing); updated known limitations |
| 13 | Added test strategy, H2 test database, real-HTTP integration tests, mocking, Vitest, and the "tests must fail first" decisions; fixed leftover doc errors from the Day 12 review |
| 14 | Added routing, route guard, responsive drawer, UI states, and component test decisions; settled the styling decision (3.18); updated known limitations |
| 15 | Added multipart upload, size limits, magic-byte type check, local storage with random names, display-only file names, document ownership, delete order, XMLHttpRequest progress, and browser-side validation decisions; updated known limitations |
| 16 | Marked PDFBox as in use (3.15); added extraction timing, check order, 422 handling, NO_TEXT, separate text table, VARCHAR status, status badge and Playwright decisions; added error-message hiding (3.80); updated known limitations; added 4 interview questions and 5 challenges |
| 17 | Chat with a document: version 1 of 3.16 done; added decisions 3.89 to 3.95 (document link, the cut text, prompt injection, deleting documents, the cut-off setting, the picker, testing the chat page); updated 3.36, 3.52, 3.85, 3.88 and row 15; added 4 interview questions and challenges |
| 18 | Chat with a long document: version 2 of 3.16 done (chunking, BM25, selection, follow-up questions); added decisions 3.96 to 3.102; updated rows 15, 90 and 93 and sections 3.16, 3.36, 3.90 and 3.93; added 4 interview questions and 2 challenges |
| 19 | Sources: page break characters, reading the PDF page by page, sources worked out by the server, their shape, saving, the stream event, the screen, old documents and tests (3.103 to 3.111); updated 3.16, 3.36, 3.85, 3.88 and 3.101; added 4 interview questions and 2 challenges |
| 20 | Summarize a whole long document: map-reduce, parts, combining in steps, the token budget, progress events, the saved summary, early refusals, the Summarize panel and tests (3.112 to 3.122); updated 3.14, 3.16, 3.36, 3.88 and 3.99; added 4 interview questions and 2 challenges |
