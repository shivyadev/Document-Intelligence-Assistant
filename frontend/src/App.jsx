import { useEffect, useState } from "react";
import { listChats, createChat, deleteChat } from "./api";
import { UserButton, useUser } from "@clerk/react";
import DocumentPanel from "./components/DocumentPanel";
import ChatView from "./components/ChatView";

export default function App() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [error, setError] = useState("");
  const [loadingChats, setLoadingChats] = useState(true);
  const { user } = useUser();
  const displayName =
    user?.username ||
    user?.fullName ||
    user?.primaryEmailAddress?.emailAddress ||
    "";

  async function refreshChats() {
    try {
      setChats(await listChats());
      setError("");
    } catch (e) {
      setError(`Could not load chats: ${e.message}`);
    } finally {
      setLoadingChats(false);
    }
  }

  // Runs once when the page first loads
  useEffect(() => {
    refreshChats();
  }, []);

  async function handleNewChat() {
    try {
      const chat = await createChat("New chat");
      await refreshChats();
      setActiveId(chat["chat_id"]);
    } catch (e) {
      setError(`Could not create chat: ${e.message}`);
    }
  }

  async function handleDelete(chat) {
    if (!window.confirm("Delete this chat and its documents?")) return;
    try {
      await deleteChat(chat.id);
      if (chat.id === activeId) setActiveId(null);
      await refreshChats();
    } catch (e) {
      setError(`Could not delete chat: ${e.message}`);
    }
  }

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-[#f7f6f1] text-[#252a38] dark:bg-[#191c24] dark:text-[#eef0f4] md:flex-row">
      <aside className="flex max-h-[34dvh] min-h-0 w-full shrink-0 flex-col gap-4 overflow-y-auto border-b border-[#e2dfd6] bg-[#f0eee7] px-3 py-3 dark:border-[#333844] dark:bg-[#20242d] md:h-dvh md:max-h-none md:w-64 md:border-b-0 md:border-r md:px-4 md:py-5">
        <div className="px-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71798a] dark:text-[#a3adbf]">
            Workspace
          </p>
          <p className="mt-1 text-lg font-semibold tracking-tight">
            Document Assistant
          </p>
        </div>

        <button
          type="button"
          className="flex items-center justify-center gap-2 rounded-xl bg-[#405f99] px-3.5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#344f83] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718dbe] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f0eee7] dark:focus-visible:ring-offset-[#20242d]"
          onClick={handleNewChat}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
          New chat
        </button>

        <div className="flex min-h-0 flex-col gap-2">
          <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#858b96] dark:text-[#929bab]">
            Recent conversations
          </p>
          <ul className="flex flex-col gap-1">
            {chats.map((chat) => (
              <li
                key={chat.id}
                className={
                  "group flex items-center rounded-xl transition-colors " +
                  (chat.id === activeId
                    ? "bg-[#e2e8f2] text-[#263b61] dark:bg-[#303747] dark:text-[#eff3fb]"
                    : "text-[#596273] hover:bg-[#e7e5de] dark:text-[#c1c7d2] dark:hover:bg-[#292e39]")
                }
              >
                <button
                  type="button"
                  aria-current={chat.id === activeId ? "page" : undefined}
                  className="min-w-0 flex-1 truncate rounded-l-xl px-3 py-2.5 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#718dbe]"
                  onClick={() => setActiveId(chat.id)}
                >
                  {chat.title || `Chat ${chat.id}`}
                </button>
                <button
                  type="button"
                  className="mr-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-lg text-[#9298a3] transition hover:bg-white/70 hover:text-[#b94c4c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718dbe] dark:hover:bg-[#3a3037] dark:hover:text-[#ff9b9b]"
                  aria-label={`Delete ${chat.title || `Chat ${chat.id}`}`}
                  title="Delete chat"
                  onClick={() => handleDelete(chat)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>

          {loadingChats && (
            <p
              role="status"
              className="px-2 py-2 text-xs text-[#7e8490] dark:text-[#a1a8b5]"
            >
              Loading chats…
            </p>
          )}
          {!loadingChats && chats.length === 0 && (
            <p className="rounded-xl border border-dashed border-[#d9d5ca] px-3 py-4 text-center text-xs leading-relaxed text-[#7e8490] dark:border-[#3a404c] dark:text-[#a1a8b5]">
              No chats yet. Start a new conversation to begin.
            </p>
          )}
        </div>

        <div className="mt-auto flex items-center gap-2.5 border-t border-[#e2dfd6] px-1 pt-3 dark:border-[#333844]">
          <UserButton />
          <span
            className="min-w-0 truncate text-sm text-white"
            title={displayName}
          >
            {displayName}
          </span>
        </div>
      </aside>

      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        {error && (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-xl border border-[#e9c7c2] bg-[#fbefed] px-4 py-3 text-sm text-[#8b3d38] dark:border-[#613c3c] dark:bg-[#342629] dark:text-[#f0aaa4]"
          >
            {error}
          </div>
        )}

        {activeId === null ? (
          <div className="m-auto max-w-lg px-6 py-12 text-center">
            <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl border border-[#e3dfd4] bg-[#fffefa] text-xl font-semibold text-[#405f99] shadow-sm dark:border-[#3a404c] dark:bg-[#242832] dark:text-[#a9bee5]">
              D
            </div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#788196] dark:text-[#a4aec0]">
              Your knowledge, ready to explore
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-[#252a38] dark:text-[#f1f2f5]">
              Document Assistant
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#6b7281] dark:text-[#b3bac7]">
              Create a chat or pick one from the list to begin.
            </p>
            <button
              type="button"
              onClick={handleNewChat}
              className="mt-6 rounded-xl bg-[#405f99] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#344f83] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718dbe] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f6f1] dark:focus-visible:ring-offset-[#191c24]"
            >
              Start a conversation
            </button>
          </div>
        ) : (
          <div
            key={activeId}
            className="flex min-h-0 flex-1 flex-col md:flex-row"
          >
            {/* key makes React start fresh whenever the active chat changes */}
            <ChatView chatId={activeId} onAnswered={refreshChats} />
            <DocumentPanel chatId={activeId} />
          </div>
        )}
      </main>
    </div>
  );
}
