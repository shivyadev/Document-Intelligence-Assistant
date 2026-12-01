import { act, useEffect, useState } from "react";
import { listChats, createChat, deleteChat } from "./api";
import { UserButton } from "@clerk/react";
import DocumentPanel from "./components/DocumentPanel";
import ChatView from "./components/ChatView";


export default function App() {
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [error, setError] = useState("");
  const [loadingChats, setLoadingChats] = useState(true)

  async function refreshChats() {
    try {
      setChats(await listChats());
      setError("");
    } catch (e) {
      setError(`Could not load chats: ${e.message}`);
    } finally {
      setLoadingChats(false)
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
      setActiveId(chat['chat_id']);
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
    <div className="flex h-screen bg-white text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <aside className="flex w-64 shrink-0 flex-col gap-3 overflow-y-auto border-r border-gray-200 bg-gray-100 p-3 dark:border-gray-800 dark:bg-gray-900">
        <button
          className="cursor-pointer rounded-lg border border-gray-300 bg-white p-2.5 text-sm hover:bg-gray-200 dark:border-gray-700 dark:bg-gray-800 dark:hover:bg-gray-700"
          onClick={handleNewChat}
        >
          + New chat
        </button>

        <ul className="flex flex-col gap-0.5">
          {chats.map((chat) => (
            <li
              key={chat.id}
              className={
                "flex items-center rounded-lg " +
                (chat.id === activeId
                  ? "bg-indigo-100 dark:bg-indigo-950"
                  : "hover:bg-gray-200 dark:hover:bg-gray-800")
              }
            >
              <button
                className="min-w-0 flex-1 cursor-pointer truncate px-2.5 py-2 text-left text-sm"
                onClick={() => setActiveId(chat.id)}
              >
                {chat.title || `Chat ${chat.id}`}
              </button>
              <button
                className="mr-1 size-7 cursor-pointer rounded-md text-lg text-gray-500 hover:text-red-600 dark:hover:text-red-400"
                aria-label="Delete chat"
                onClick={() => handleDelete(chat)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>

        {loadingChats && <p className="mx-1 text-sm text-gray-500">Loading chats…</p>}
        {!loadingChats && chats.length === 0 && (
          <p className="mx-1 text-sm text-gray-500">No chats yet.</p>
        )}

        <div className="mt-auto px-1 pt-2">
          <UserButton />
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        {error && (
          <div className="m-3 rounded-lg bg-red-100 px-3.5 py-2.5 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">
            {error}
          </div>
        )}

        {activeId === null ? (
          <div className="m-auto p-6 text-center text-gray-500">
            <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-gray-100">
              Document assistant
            </h2>
            <p>Create a chat or pick one from the list to begin.</p>
          </div>
        ) : (
          <div key={activeId} className="flex min-h-0 flex-1">
            {/* key makes React start fresh whenever the active chat changes */}
            <ChatView chatId={activeId} onAnswered={refreshChats} />
            <DocumentPanel chatId={activeId} />
          </div>
        )}
      </main>
    </div>
  );
}