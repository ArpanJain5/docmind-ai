# Learning Log

## Day 0
- Installed Git, Node, Java 21, MySQL
- Created the GitHub repo and folder structure
- Learned: add, commit, push
- Fixed PowerShell script error with Set-ExecutionPolicy
- Moved project out of OneDrive to C:\Projects
- Verified MySQL Workbench and VS Code extensions

## Day 1
- Created Spring Boot project (Java 21, Maven) with Spring Web, Lombok, DevTools
- Built my first REST endpoint: GET /api/hello
- Learned: a Controller is where requests come in
- Learned to read a stack trace: the last "Caused by:" line shows the real error
- Fixed 3 problems: nested folder, groupId typo, package names not matching folders

## Day 2
- Created the React frontend with Vite in the frontend folder
- Ran two servers at once: Spring Boot on 8080 and React on 5173
- Used fetch + useState + useEffect to call GET /api/hello
- Learned: CORS is enforced by the browser. The request reached Spring Boot, but the browser blocked React from reading the response until the server allowed the origin
- Fixed it with a WebConfig class in Spring Boot

## Day 3
- Built POST /api/chat that accepts and returns JSON
- Learned DTOs (Java records), the Controller → Service split, and dependency injection
- Built a chat screen in React: message list, input box, loading state, error bubble, auto-scroll
- Moved fetch code into src/api/chatApi.js
- Learned: test the backend alone first (Invoke-RestMethod), then connect the frontend
- Learned: a POST with JSON triggers a CORS preflight (OPTIONS) request

## Day 4
- Created the docmind database and a dedicated MySQL user (least privilege, utf8mb4)
- Added Spring Data JPA + MySQL driver
- Learned: entities (Java class = table), repositories (Spring writes the SQL), Conversation 1-to-many Message
- Kept the DB password out of Git using a git-ignored application-local.properties profile
- Saved every chat message to MySQL and loaded history after a page refresh
- Learned: do not keep a DB transaction open while waiting for a slow call

## Day 5
- Added Spring Security and Bean Validation
- Created the User entity and POST /api/auth/register
- Learned: passwords are hashed with BCrypt (one-way, salted), never stored or logged
- Verified in MySQL: same password for two users gives two different 60-character hashes
- Learned: Spring Security locks every endpoint by default; I opened only what is needed
- Learned: Spring Security must be told to use the CORS rules, or React is blocked again
- Handled duplicate emails two ways: a pre-check plus the database unique constraint (409 Conflict)
- Debugged: all error responses were 403 because Spring Security blocked the internal /error path. Reading the symptom (every error is 403, even validation failures) pointed to a security rule, not my controller code

## Day 6
- Added POST /api/auth/login that checks the BCrypt hash and returns a signed JWT
- Added GET /api/auth/me, which only works with a valid Bearer token
- Learned: a JWT is signed, not encrypted; I decoded my own token in PowerShell
- Learned: tampered or missing tokens give 401, and I opened only register and login to strangers
- Learned: the same error message for wrong email and wrong password avoids leaking which emails exist
- Kept the JWT secret out of Git using application-local.properties

## Day 7
- Built login/register screens in React and a Log out button
- Added a central request() helper that attaches the Bearer token and logs the user out on 401
- Learned: React Context (AuthProvider) shares "who is logged in" across the app
- Learned: a token sent to an open endpoint is still validated, so an expired token causes 401 even there
- Tested: token expiry (1 minute), tampered token, wrong password, refresh keeps me logged in
- Learned: the login gate is only in the UI today; the backend still allows chat requests without a token

## Day 8
- Added a user_id owner to conversations (many conversations per user)
- Learned IDOR / Broken Access Control: guessing ids must never expose another user's data
- Every conversation lookup now includes the owner: findByIdAndUserId
- The user id comes from the verified JWT subject, never from the request body
- Non-owners get 404, not 403, so ids of other users' chats are not revealed
- Closed the temporary open endpoints: chat and conversations now require a token
- Tested with two users in PowerShell (401, 404, 404, own chat works)
- Built a "My chats" sidebar in React

## Day 9
- Put the AI behind an AiService interface with two implementations: a fake one and a real one, chosen by app.ai.provider
- Called a real AI API with Spring's RestClient: API key header, version header, system prompt, max_tokens, and timeouts
- Learned: the AI API is stateless, so the app resends the last 20 messages each time
- Learned: keep the API key in a git-ignored file, and verify with git grep --cached before committing
- Handled failures: provider errors and timeouts become a 502 plus a friendly message, with details only in the logs
- Tested: memory within a chat, no memory in a new chat, wrong key, timeout, and a misspelled provider name
- Chose Groq's free tier because I have no budget for a paid API, and wrote the OpenAI-compatible implementation myself

## Day 10
- Added PATCH /api/conversations/{id} (rename) and DELETE /api/conversations/{id}, both with the ownership check (404 for other users' chats)
- Learned: delete in one transaction, messages first then the conversation; derived deletes need @Transactional
- Learned: PATCH must be allowed in CORS, and a 204 response has no body to parse
- A failed AI call now undoes the saved user message (and a new empty conversation), and React puts the text back in the box
- Built inline rename and delete buttons in the sidebar (window.prompt is not supported in VS Code's browser)
- Learned to rotate leaked secrets and to share only the .example config file

## Day 11
- Rendered AI replies as Markdown with react-markdown and remark-gfm (lists, tables, code blocks)
- Learned: AI output is untrusted input. Never inject it as raw HTML, because that allows XSS and token theft from localStorage
- Tested the safety: HTML and javascript: links in a reply did nothing
- Added a Copy button that copies the original Markdown text, with a fallback for browsers that restrict the Clipboard API
- Auto-scroll now only follows new messages when the reader is already at the bottom
- Extracted a MessageBubble component to keep ChatPage readable

## Day 12
- Streamed AI replies end to end: Groq stream (data: lines until [DONE]) to Spring SseEmitter to a React fetch stream reader
- Learned: SSE is one long HTTP response of named events, simpler than WebSockets for one-way data
- Learned: EventSource cannot send an Authorization header, so React reads the stream with fetch
- Learned: an HTTP status cannot change after streaming starts, so the ownership check runs before the stream and later failures become an error event
- Added a Stop button: the server notices the disconnect and undoes the exchange
- Tested the backend alone with curl.exe -N before building the UI
- Refactored ChatService so chat() and chatStreaming() share one method with one undo rule

## Day 13
- Wrote 9 unit tests for ChatService with Mockito: ownership, the 20-message history cap, the undo rule on AI failure, streaming, and a browser that leaves mid-stream
- Wrote 10 integration tests that start the whole app on a random port with H2 and the fake AI and call it over real HTTP
- Learned: MockMvc skips the error dispatch to /error, so it would not have caught my Day 5 "everything is 403" bug; real HTTP does
- Wrote 19 Vitest tests for the request() helper and the SSE stream reader
- Broke the app on purpose (removed the ownership check, locked /error, broke the 401 rule) and watched the right tests fail
- Learned: flipping the last character of a base64 JWT signature may not change its bytes, so tamper with the first character
- Kept real secrets out of the test profile and used the fake AI so tests are free and offline

## Day 14
- Added React Router: /login, /register, /chat, a not-found page, and a redirect from /
- Built route guards as layout routes (ProtectedRoute and PublicOnlyRoute); learned they are for user experience, and the backend enforces the real security
- Fixed an old limitation: if the backend is down on page load the app now says so, with a Try again button, instead of showing the login page
- Added the four faces of a screen: loading placeholders, error with retry, empty state with suggestion buttons, and data
- Turned the chat list into a drawer on phone-sized screens (Escape and backdrop close it)
- Added accessibility basics: visible keyboard focus, labels, live region for new messages, reduced-motion support
- Moved colors and sizes into CSS variables and recorded the decision to keep plain CSS
- Added component tests with jsdom and Testing Library (route guards and the server-down screen)
- Learned: React treats function names starting with "use" as hooks

## Day 15
- Built PDF upload: POST /api/documents (multipart), GET /api/documents, DELETE /api/documents/{id}
- Learned: a file upload is multipart/form-data, and the server must set size limits (5 MB per file)
- Learned: a file name and a Content-Type are only claims, so the server checks the first bytes (%PDF-)
- Learned: store files under a random name in a git-ignored folder, and keep the person's file name only for display
- Added a documents table with an owner; every lookup includes the user id (404 for other people's documents)
- Learned: delete the database row first, then the file, so a failure never leaves a row pointing at nothing
- Built a documents page in React with upload progress (XMLHttpRequest, because fetch cannot report upload progress)
- Wrote 8 backend tests (wrong type, empty, too big, hostile file name, other user's document) and 15 frontend tests
- Broke the code on purpose (removed the PDF check, removed the owner check, skipped name cleaning) and watched the right tests fail
- Learned: lint caught a missing import line that tests and the build did not, because no test rendered the real chat page
- Learned: a reply must not show a stack trace (spring.web.error.include-stacktrace=never)

## Day 16
- Added Apache PDFBox and read the page count and the text of every uploaded PDF
- Learned: the first-bytes check is only a cheap first gate. The real second gate is parsing the file, and broken, password-protected or 200+ page PDFs get a clean 422
- Learned the order of checks: cheap first, expensive second, save to disk last, so a bad file never touches the disk
- Learned: a PDF with no text (a scan) is a normal case, not an error. It gets the status NO_TEXT, and OCR is a future improvement
- Learned: keep heavy data (the full text) in its own table, so lists stay light and only need a 300-character preview
- Learned: ddl-auto=update never changes an existing column, so I had to fix the text column by hand with ALTER TABLE
- Learned: the H2 tests passed while real MySQL refused the text (the column was too small). Live checks with curl found it, so tests and live checks are both needed
- Learned: error replies must not show stack traces, exception names or SQL (spring.web.error.include-*=never)
- Built the Documents page: a status badge, the page count, a preview, a note for scanned PDFs and a clear message for unreadable PDFs
- Wrote 7 backend tests (5 unit tests for the extractor, 2 API tests) and 6 frontend tests
- Added 5 Playwright browser tests that register a user, upload a text PDF, a blank PDF, a fake PDF, a broken PDF and a too-big file, refresh, and delete
- Used generated test PDFs instead of personal documents
- Broke the code on purpose in several places and watched the right tests fail

## Day 17
- Built chat with a document: a new chat can be about one of my documents with readable text, and the AI gets the document text with every question
- Learned: only the first part of the text is sent (12,000 characters), and the person is told when it was cut. Chunks and retrieval are the next step
- Learned prompt injection: text inside a PDF can try to give the AI orders. I mark it as data, I stop the text from closing its own block, and the AI can only write text
- Used the ownership rule in a new place: a document id from the request is only used if the document belongs to the user (404 otherwise)
- Learned: a foreign key blocks deleting a document that chats point to, so I detach those chats first
- Learned two Hibernate tricks: a read-only copy of a column to get an id without loading a lazy object, and a fetch join (EntityGraph) to load the document name together with the chat list
- Learned: ddl-auto=update adds columns but never fills them, so I ran an UPDATE to fill char_count for old documents
- Made the fake AI show the start of the document, so I can see the text arrive in the app
- Built the UI: a dropdown on a new chat, a ribbon with the document name and a cut-off warning, a 📄 mark in the chat list, and question chips for documents
- Learned: the list of a dropdown is drawn by the browser with a light background, so white text became invisible (white on white)
- Wrote 15 backend tests (50 in total) and 16 frontend tests (62 in total), and 3 more Playwright tests (8 in total)
- Wrote the first tests that render the real chat page, with the API mocked. Mutation checks showed they fail when the feature breaks

## Day 18
- Made chat work for long documents: a short document is still sent whole, a long one is cut into chunks and searched, so the AI gets the parts that match the question
- Learned chunking: pieces of about 1,000 characters that overlap a little, cut at a paragraph, sentence or word, and never inside an emoji. A chunk is only a start and an end position in the text
- Learned BM25, a classic keyword search: rare words count more than common ones, repeated words help with diminishing returns, and very common words (the, is, of) are dropped
- Learned why I chose keyword search and not embeddings: no extra service, no vector storage, and it can be tested in plain Java. Its weakness is that it cannot match different words with the same meaning (price and cost)
- Learned to choose what the AI sees: the first chunk always, then the best matches, then their neighbours, in document order with [...] between gaps. A question without useful words (summarize this) gets chunks spread over the whole document
- Learned that a follow-up question (can you repeat that?) has no words about the document, so the search also uses my previous question
- Learned to tell the AI the truth about what it sees: it only gets excerpts, so it must say "I could not find it in the parts I can see" and not "the document does not contain it"
- Changed the API flag documentTruncated into documentLong and updated the screen wording, because nothing is cut off any more
- Made the fake AI list which words of my question it found in the text it received, so I can see the search work without a real AI
- Wrote 18 backend tests (68 in total), 1 frontend test (63 in total), and changed the robot test so it asks for the secret word on the last page of a long PDF
- Checked the search on my real long.pdf: the question about the final secret word now sends 4 of 35 chunks and finds KANGAROO, which the first-12,000-characters version could never do
- Broke the code on purpose in several places and watched the right tests fail

## Day 19
- Made every answer about a document say which pages it is based on (sources), shown as a line under the answer that opens on a click
- Learned how a position in a text becomes a page number: the stored text has a page break character after every page, and the page is one plus the number of page breaks before the position (a binary search)
- Learned to read the PDF one page at a time, because PDFBox does not write its own page separator for a page without content, which would make every later page number wrong
- Learned that the server must work out the sources from what it really sent. The AI can invent page numbers
- Learned the limit of sources: they say what the AI was given, not what it actually used
- Learned a new kind of event in the stream (sources), sent after the chat id and before the first word. The old screen ignored it, so the backend could go first
- Saved the sources with each answer in a short readable text (WHOLE, EXCERPTS or PAGES 1-1,13-14), so they are still there after a reload
- Learned to be honest about old data: documents uploaded before Day 19 have no page numbers, so the screen says "parts of the document" and asks to upload again
- Wrote 23 backend tests (91 in total) and 17 frontend tests (80 in total), and the robot checks the sources line too
- Learned: ERR_CONNECTION_REFUSED in the robot tests means the frontend was not running. Playwright can start it itself (webServer)
- Broke the code on purpose in several places and watched the right tests fail
 
## Day 20
- Made DocMind summarize a whole long document, not just a sample: map-reduce (cut it into parts, summarize each part, combine the notes, write the final summary)
- Learned that a long job needs a plan: parts of about 6,000 characters cut at page borders, notes combined in steps when there are too many, and a limit on the number of parts
- Learned to live with a rate limit: a TokenBudget counts tokens per minute and waits before an AI call. Time is injected (a fake clock), so tests do not really wait
- Learned to show progress for a job that takes minutes: progress events (parts, combining, writing) before the text, and a Stop button
- Saved the summary on the document, so "Show summary" is free and instant
- Refused early with real status codes: not yours 404, no text 400, too long 422, already running 409
- Kept the rule that document text is data in every prompt, also for the notes that pass between the steps
- Built the Summarize button, the progress bar, the Stop button and the summary panel
- Learned that a regular expression inside toMatchObject is not checked in my Vitest version, and fixed the tests with expect.stringMatching
- Wrote 31 backend tests (122 in total), 29 frontend tests (109 in total), and 2 more robot tests (10 in total)
- Broke the code on purpose in several places and watched the right tests fail