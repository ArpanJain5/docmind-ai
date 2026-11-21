import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import {
  deleteConversation,
  fetchConversations,
  fetchMessages,
  renameConversation,
  streamMessage,
} from "../api/chatApi";
import { LONG_DOCUMENT_CHARS, fetchDocuments } from "../api/documentsApi";
import DocumentBanner from "../components/DocumentBanner";
import DocumentPicker from "../components/DocumentPicker";
import MessageBubble from "../components/MessageBubble";
import { useAuth } from "../auth/AuthContext";
import { usePageTitle } from "../hooks/usePageTitle";
import "../App.css";

const STORAGE_KEY = "docmind.conversationId";
const WELCOME = {
  role: "assistant",
  text: "Hi! I'm DocMind. Ask me anything.",
  welcome: true,
};
const DOCUMENT_SUGGESTIONS = [
  "Summarize this document in 5 bullet points",
  "What are the key points?",
  "List any dates, names or numbers mentioned",
];
const SUGGESTIONS = [
  "Explain how JWT authentication works",
  "Write a polite email asking for a deadline extension",
  "Give me 3 tips to prepare for a Java interview",
];

function ChatPage() {
  usePageTitle("Chat");

  const { user, logout } = useAuth();
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false); // a reply is on its way
  const [receiving, setReceiving] = useState(false); // the first word has arrived
  const [opening, setOpening] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [chatsStatus, setChatsStatus] = useState("loading"); // loading, ready, or error
  const [sidebarOpen, setSidebarOpen] = useState(false); // the phone-sized drawer
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [docs, setDocs] = useState({ status: "loading", items: [] }); // the person's documents
  const [selectedDocId, setSelectedDocId] = useState(null); // the document for a NEW chat
  const [conversationId, setConversationId] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Number(saved) : null;
  });
  const bottomRef = useRef(null);
  const messagesRef = useRef(null);
  const textareaRef = useRef(null);
  const abortRef = useRef(null);
  // True while the reader is at the bottom. Only then do we auto-scroll.
  const stickToBottom = useRef(true);

  const busy = loading || opening;
  const isEmptyChat = messages.length === 1 && messages[0].welcome;

  // Which document is this chat about? The chat list knows (it comes from the server).
  // Right after the first message the list is not refreshed yet, so we fall back to the choice.
  const selectedDoc = docs.items.find((doc) => doc.id === selectedDocId) ?? null;
  const currentChat = conversations.find((chat) => chat.id === conversationId) ?? null;
  let attached = null;
  if (currentChat?.documentName) {
    attached = { name: currentChat.documentName, isLong: currentChat.documentLong };
  } else if (conversationId !== null && !currentChat && selectedDoc) {
    attached = {
      name: selectedDoc.originalFilename,
      isLong: selectedDoc.charCount > LONG_DOCUMENT_CHARS,
    };
  }
  const suggestions = selectedDoc ? DOCUMENT_SUGGESTIONS : SUGGESTIONS;

  // First load: the sidebar list, and the chat that was open last time
  useEffect(() => {
    fetchConversations()
      .then((list) => {
        setConversations(list);
        setChatsStatus("ready");
      })
      .catch(() => setChatsStatus("error"));

    if (!conversationId) return;

    fetchMessages(conversationId)
      .then((history) => {
        if (history === null) {
          // Gone, or not ours: forget it
          localStorage.removeItem(STORAGE_KEY);
          setConversationId(null);
        } else if (history.length > 0) {
          setMessages(history);
        }
      })
      .catch((error) => {
        setMessages([
          WELCOME,
          {
            role: "assistant",
            text: "Could not load your previous messages: " + error.message,
            error: true,
          },
        ]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on first load
  }, []);

  // The person's documents, for the "chat about a document" choice
  useEffect(() => {
    let cancelled = false;
    fetchDocuments()
      .then((items) => {
        if (!cancelled) setDocs({ status: "ready", items });
      })
      .catch(() => {
        if (!cancelled) setDocs({ status: "error", items: [] });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // If this screen disappears (for example on logout), stop any reply in progress
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  // On a phone the Escape key closes the chat list drawer
  useEffect(() => {
    if (!sidebarOpen) return;

    function onKeyDown(event) {
      if (event.key === "Escape") setSidebarOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sidebarOpen]);

  // Scroll to the newest message, but only if the reader is already at the bottom
  useEffect(() => {
    if (stickToBottom.current) {
      bottomRef.current?.scrollIntoView({ behavior: loading ? "auto" : "smooth" });
    }
  }, [messages, loading]);

  function handleScroll() {
    const el = messagesRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  // Quietly updates the sidebar after a change (if it fails, the old list stays)
  async function refreshConversations() {
    try {
      setConversations(await fetchConversations());
      setChatsStatus("ready");
    } catch {
      // ignore
    }
  }

  // The "Try again" button when the chat list could not be loaded
  function reloadChats() {
    setChatsStatus("loading");
    fetchConversations()
      .then((list) => {
        setConversations(list);
        setChatsStatus("ready");
      })
      .catch(() => setChatsStatus("error"));
  }

  function showError(text) {
    setMessages((prev) => [...prev, { role: "assistant", text, error: true }]);
  }

  async function handleSend() {
    const text = input.trim();
    if (!text || busy) return;

    const isNewChat = conversationId === null;
    const baseLength = messages.length; // how many messages exist before this exchange
    const controller = new AbortController();
    abortRef.current = controller;

    let reply = "";
    let started = false;
    let sources = null; // which parts of the document the answer is based on (a chat about a document)

    stickToBottom.current = true; // sending a message always jumps to the bottom
    setMessages((prev) => [...prev, { role: "user", text }]);
    setInput("");
    setLoading(true);
    setReceiving(false);

    try {
      await streamMessage(
        text,
        conversationId,
        {
          onMeta: (id) => {
            setConversationId(id);
            localStorage.setItem(STORAGE_KEY, String(id));
          },
          onSources: (info) => {
            sources = info; // arrives before the first word, and is shown with the reply
          },
          onToken: (piece) => {
            reply += piece;
            const current = reply;
            if (!started) {
              started = true;
              setReceiving(true);
              setMessages((prev) => [
                ...prev,
                { role: "assistant", text: current, streaming: true, sources },
              ]);
            } else {
              setMessages((prev) => [
                ...prev.slice(0, -1),
                { role: "assistant", text: current, streaming: true, sources },
              ]);
            }
          },
        },
        controller.signal,
        isNewChat ? selectedDocId : null // the document is chosen with the FIRST message only
      );

      // Finished: swap the "streaming" bubble for the final one
      setMessages((prev) => {
        const finalMessage = { role: "assistant", text: reply.trim(), sources };
        return started ? [...prev.slice(0, -1), finalMessage] : [...prev, finalMessage];
      });
      if (isNewChat) {
        refreshConversations(); // the new chat appears in the sidebar
      }
    } catch (error) {
      // The server undoes a failed or stopped exchange, so we undo it on screen too
      // and put the text back in the box, ready to send again.
      const stopped = error.name === "AbortError";
      setMessages((prev) => [
        ...prev.slice(0, baseLength),
        {
          role: "assistant",
          text: stopped
            ? "Stopped. Your message is back in the box."
            : "Sorry, something went wrong: " +
              error.message +
              " Your message is back in the box. Press Send to try again.",
          error: true,
        },
      ]);
      setInput(text);
      if (isNewChat) {
        // The server deleted the new chat, so forget its id
        setConversationId(null);
        localStorage.removeItem(STORAGE_KEY);
      }
    } finally {
      abortRef.current = null;
      setLoading(false);
      setReceiving(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  // Do not name this "useSomething": React reads names starting with "use" as hooks
  function fillSuggestion(text) {
    setInput(text);
    textareaRef.current?.focus();
  }

  async function handleSelect(id) {
    if (busy || id === conversationId) return;

    setOpening(true);
    try {
      const history = await fetchMessages(id);
      if (history === null) {
        await refreshConversations(); // it vanished: update the list
        return;
      }
      stickToBottom.current = true;
      setSelectedDocId(null);
      setConversationId(id);
      localStorage.setItem(STORAGE_KEY, String(id));
      setMessages(history.length > 0 ? history : [WELCOME]);
      setSidebarOpen(false);
    } catch (error) {
      showError("Could not open that chat: " + error.message);
    } finally {
      setOpening(false);
    }
  }

  // ---- rename: edit the title right in the sidebar ----
  function startRename(chat) {
    if (busy) return;
    setEditingId(chat.id);
    setEditingTitle(chat.title);
  }

  function cancelRename() {
    setEditingId(null);
  }

  async function saveRename(chat) {
    const clean = editingTitle.trim().slice(0, 120);
    setEditingId(null);
    if (!clean || clean === chat.title) return;

    try {
      const updated = await renameConversation(chat.id, clean);
      setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (error) {
      showError("Could not rename the chat: " + error.message);
    }
  }

  async function handleDelete(chat) {
    if (busy) return;
    if (!window.confirm(`Delete "${chat.title}"? This cannot be undone.`)) return;

    try {
      await deleteConversation(chat.id);
      if (chat.id === conversationId) {
        localStorage.removeItem(STORAGE_KEY);
        setSelectedDocId(null);
        setConversationId(null);
        setMessages([WELCOME]);
      }
      await refreshConversations();
    } catch (error) {
      showError("Could not delete the chat: " + error.message);
    }
  }

  function handleNewChat() {
    if (busy) return;
    stickToBottom.current = true;
    localStorage.removeItem(STORAGE_KEY);
    setSelectedDocId(null);
    setConversationId(null);
    setMessages([WELCOME]);
    setSidebarOpen(false);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="shell">
      <aside
        id="chat-sidebar"
        className={`sidebar${sidebarOpen ? " open" : ""}`}
        aria-label="Your chats"
      >
        <h2>My chats</h2>

        {chatsStatus === "loading" && (
          <ul aria-hidden="true">
            <li className="skeleton" />
            <li className="skeleton" />
            <li className="skeleton" />
          </ul>
        )}

        {chatsStatus === "error" && (
          <div className="sidebar-error" role="alert">
            <p>Could not load your chats.</p>
            <button className="link-button" onClick={reloadChats}>
              Try again
            </button>
          </div>
        )}

        {chatsStatus === "ready" && conversations.length === 0 && (
          <p className="empty">No chats yet. Say hello!</p>
        )}

        {chatsStatus === "ready" && (
          <ul>
            {conversations.map((c) => (
              <li key={c.id} className="chat-row">
                {editingId === c.id ? (
                  <input
                    className="rename-input"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveRename(c);
                      if (e.key === "Escape") {
                        e.stopPropagation(); // cancel the rename only, not the drawer
                        cancelRename();
                      }
                    }}
                    onBlur={cancelRename}
                    onFocus={(e) => e.target.select()}
                    maxLength={120}
                    aria-label="Chat name"
                    autoFocus
                  />
                ) : (
                  <>
                    <button
                      className={`chat-item${c.id === conversationId ? " active" : ""}`}
                      onClick={() => handleSelect(c.id)}
                      disabled={busy}
                      title={c.documentName ? `${c.title} (about ${c.documentName})` : c.title}
                    >
                      {c.documentId && <span aria-hidden="true">📄 </span>}
                      {c.title}
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => startRename(c)}
                      disabled={busy}
                      title="Rename"
                      aria-label={`Rename ${c.title}`}
                    >
                      ✏️
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => handleDelete(c)}
                      disabled={busy}
                      title="Delete"
                      aria-label={`Delete ${c.title}`}
                    >
                      🗑️
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </aside>

      {sidebarOpen && <div className="backdrop" onClick={() => setSidebarOpen(false)} />}

      <div className="app">
        <div className="header">
          <button
            className="menu-btn"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label="Show or hide my chats"
            aria-expanded={sidebarOpen}
            aria-controls="chat-sidebar"
          >
            ☰
          </button>
          <h1>DocMind AI 🧠</h1>
          <div className="header-actions">
            <span className="user-name">{user.displayName}</span>
            <button className="new-chat" onClick={handleNewChat} disabled={busy}>
              New chat
            </button>
            <Link className="new-chat" to="/documents">
              Documents
            </Link>
            <button className="new-chat" onClick={logout} disabled={busy}>
              Log out
            </button>
          </div>
        </div>

        {attached && <DocumentBanner name={attached.name} isLong={attached.isLong} />}

        <div
          className="messages"
          ref={messagesRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-busy={loading}
        >
          {messages.map((m, index) => (
            <MessageBubble key={index} message={m} documentName={attached?.name} />
          ))}

          {isEmptyChat && conversationId === null && !busy && (
            <DocumentPicker
              documents={docs.items}
              status={docs.status}
              selectedId={selectedDocId}
              onSelect={setSelectedDocId}
            />
          )}

          {isEmptyChat && !busy && (
            <div className="suggestions">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  className="chip"
                  onClick={() => fillSuggestion(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {opening && <div className="bubble assistant typing">Loading messages...</div>}
          {loading && !receiving && (
            <div className="bubble assistant typing">DocMind is typing...</div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="input-row">
          <textarea
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Your message"
            placeholder="Type a message... (Enter to send, Shift+Enter for a new line)"
          />
          {loading ? (
            <button className="stop" onClick={handleStop}>
              Stop
            </button>
          ) : (
            <button onClick={handleSend} disabled={busy || !input.trim()}>
              Send
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatPage;