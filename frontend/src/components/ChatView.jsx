import { useEffect, useRef, useState } from "react";
import { listMessages, streamMessage } from "../api";
import Sources from "./Sources";

export default function ChatView({ chatId, onAnswered }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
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
        if (!cancelled) setLoadingHistory(false);
      });
    return () => {
      cancelled = true; // ignore the response if the user switched chats meanwhile
    };
  }, [chatId]);

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: sending ? "auto" : "smooth",
    });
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
      {
        id: answerId,
        role: "assistant",
        content: "",
        sources: [],
        streaming: true,
      },
    ]);

    const updateAnswer = (change) =>
      setMessages((prev) =>
        prev.map((m) => (m.id === answerId ? change(m) : m)),
      );

    let failure = null;
    try {
      await streamMessage(chatId, question, (event) => {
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
      setMessages((prev) =>
        prev.filter((m) => m.id !== userId && m.id !== answerId),
      );
      setInput(question);
      setError(failure);
    } else {
      updateAnswer((m) => ({ ...m, streaming: false }));
      onAnswered?.();
    }
    setSending(false);
  }

  function handleKeyDown(event) {
    // Enter sends, Shift+Enter makes a new line
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#faf9f5] dark:bg-[#191c24]">
      <header className="flex items-center justify-between gap-4 border-b border-[#e7e3d9] px-5 py-3.5 dark:border-[#333844] sm:px-7">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#858b96] dark:text-[#929bab]">
            Document assistant
          </p>
          <p className="mt-0.5 text-sm font-medium text-[#343a48] dark:text-[#e4e7ed]">
            Conversation
          </p>
        </div>
        <span className="rounded-full border border-[#e1ddd2] bg-[#fffefa] px-3 py-1 text-[10px] font-medium text-[#727a8a] dark:border-[#3a404c] dark:bg-[#242832] dark:text-[#b3bac7]">
          Grounded in your files
        </span>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto flex max-w-3xl flex-col gap-5">
          {loadingHistory && (
            <p
              role="status"
              className="py-16 text-center text-sm text-[#7e8490] dark:text-[#a1a8b5]"
            >
              Loading messages…
            </p>
          )}
          {!loadingHistory && messages.length === 0 && !error && (
            <div className="mx-auto mt-8 max-w-md rounded-3xl border border-[#e6e2d8] bg-[#fffefa] px-6 py-8 text-center shadow-[0_2px_12px_rgba(37,42,56,0.035)] dark:border-[#383e4a] dark:bg-[#242832]">
              <div
                aria-hidden="true"
                className="mx-auto mb-4 flex size-11 items-center justify-center rounded-2xl bg-[#e7ebf2] text-sm font-semibold text-[#405f99] dark:bg-[#343c4d] dark:text-[#b4c7e8]"
              >
                Q&A
              </div>
              <h2 className="text-base font-semibold text-[#303746] dark:text-[#e7eaf0]">
                Start with a question
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#737a89] dark:text-[#aeb5c2]">
                Upload a document, then ask something you&apos;d like to
                understand.
              </p>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={
                "flex w-full flex-col " +
                (m.role === "user" ? "items-end" : "items-start")
              }
            >
              <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8a909c] dark:text-[#9da5b4]">
                {m.role === "user" ? "You" : "Assistant"}
              </p>
              <div
                className={
                  "max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 shadow-[0_1px_2px_rgba(37,42,56,0.04)] sm:px-5 " +
                  (m.role === "user"
                    ? "rounded-br-md bg-[#405f99] text-white"
                    : "rounded-bl-md border border-[#e5e1d8] bg-[#fffefa] text-[#343a48] dark:border-[#383e4a] dark:bg-[#242832] dark:text-[#e2e5eb]")
                }
              >
                {m.content || (m.streaming ? "Thinking…" : "")}
              </div>
              {m.role === "assistant" && !m.streaming && (
                <Sources sources={m.sources} />
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      <footer className="border-t border-[#e5e1d8] bg-[#f4f2ec] px-4 py-4 dark:border-[#333844] dark:bg-[#20242d] sm:px-6">
        <div className="mx-auto max-w-3xl">
          {error && (
            <p
              role="alert"
              className="mb-3 rounded-xl border border-[#e9c7c2] bg-[#fbefed] px-3.5 py-2.5 text-sm text-[#8b3d38] dark:border-[#613c3c] dark:bg-[#342629] dark:text-[#f0aaa4]"
            >
              {error}
            </p>
          )}
          <div className="flex items-end gap-2 rounded-2xl border border-[#dcd8ce] bg-[#fffefa] p-2 shadow-[0_2px_8px_rgba(37,42,56,0.045)] transition focus-within:border-[#8da1c3] focus-within:ring-2 focus-within:ring-[#405f99]/15 dark:border-[#3b414d] dark:bg-[#252a34] dark:focus-within:border-[#7188b2]">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={2000}
              rows={1}
              aria-label="Ask a question about your documents"
              placeholder="Ask a question about your documents…"
              className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 text-[#303746] outline-none placeholder:text-[#969ba5] dark:text-[#eef0f4] dark:placeholder:text-[#858d9b]"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={sending || !input.trim()}
              className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#405f99] px-4 text-sm font-medium text-white transition hover:bg-[#344f83] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718dbe] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffefa] disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-[#252a34]"
            >
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
          <p className="mt-2 px-1 text-[10px] text-[#8a909c] dark:text-[#9da5b4]">
            Press Enter to send · Shift+Enter for a new line
          </p>
        </div>
      </footer>
    </section>
  );
}
