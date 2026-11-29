import { useEffect, useRef, useState } from "react";
import { listMessages, streamMessage } from "../api";
import Sources from "./Sources";

export default function ChatView({ chatId, onAnswered }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true)
  const bottomRef = useRef(null);

  // Load the saved history when the chat opens
  useEffect(() => {
    let cancelled = false;
    listMessages(chatId)
      .then((data) => {
        if (!cancelled) setMessages(data);
      })
      .catch((e) => {
        if (!cancelled) setError(`Could not load messages: ${e.message}`);
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false)
      });   
    return () => {
      cancelled = true; // ignore the response if the user switched chats meanwhile
    };
  }, [chatId]);

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: (sending ? "auto" : "smooth") });
  }, [messages, sending]);

    async function handleSend() {
    const question = input.trim();
    if (!question || sending) return;

    setInput("");
    setError("");
    setSending(true);

    // Add the question and an empty answer bubble that will fill up as text arrives
    const userId = `user-${Date.now()}`;
    const answerId = `answer-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: userId, role: "user", content: question },
      { id: answerId, role: "assistant", content: "", sources: [], streaming: true },
    ]);

    const updateAnswer = (change) =>
      setMessages((prev) => prev.map((m) => (m.id === answerId ? change(m) : m)));

    let failure = null;
    try {
      await streamMessage(chatId, question, (event) => {
        console.log(Math.round(performance.now()), event.type, event.text?.length);
        if (event.type === "sources") {
          updateAnswer((m) => ({ ...m, sources: event.sources }));
        } else if (event.type === "token") {
          updateAnswer((m) => ({ ...m, content: m.content + event.text }));
        } else if (event.type === "error") {
          failure = event.detail;
        }
      });
    } catch (e) {
      failure = e.message;
    }

    if (failure) {
      // The server saves nothing on failure: undo both messages and restore the text
      setMessages((prev) => prev.filter((m) => m.id !== userId && m.id !== answerId));
      setInput(question);
      setError(failure);
    } else {
      updateAnswer((m) => ({ ...m, streaming: false }));
      onAnswered?.()
    }
    setSending(false);
  }

  function handleKeyDown(event) {
    // Enter sends, Shift+Enter makes a new line
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto p-4">
        {loadingHistory && (
          <p className="mt-16 text-center text-sm text-gray-500">Loading messages…</p>
        )}
        {!loadingHistory && messages.length === 0 && !error && (
          <p className="mt-16 text-center text-sm text-gray-500">
            No messages yet. Upload a document, then ask a question.
          </p>
        )}

        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                "flex flex-col " + (m.role === "user" ? "items-end" : "items-start")
              }
            >
              <div
                className={
                  "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed " +
                  (m.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 dark:bg-gray-800")
                }
              >
                {m.content || (m.streaming ? "Thinking…" : "")}
              </div>
              {m.role === "assistant" && !m.streaming && <Sources sources={m.sources} />}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-gray-200 p-3 dark:border-gray-800">
        <div className="mx-auto max-w-3xl">
          {error && (
            <p className="mb-2 rounded-lg bg-red-100 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">
              {error}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={2000}
              rows={1}
              placeholder="Ask a question about your documents…"
              className="max-h-40 min-h-10 flex-1 resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900"
            />
            <button
              onClick={handleSend}
              disabled={sending || !input.trim()}
              className="h-10 cursor-pointer rounded-lg bg-indigo-600 px-4 text-sm text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}