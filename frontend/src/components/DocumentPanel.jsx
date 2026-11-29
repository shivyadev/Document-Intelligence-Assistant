import { useEffect, useRef, useState } from "react";
import { listDocuments, uploadDocument, deleteDocument } from "../api";

const MAX_BYTES = 20 * 1024 * 1024; // keep in step with the backend limit
const ALLOWED = ["pdf", "txt"];

const STATUS_STYLES = {
  ready: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  processing: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

export default function DocumentPanel({ chatId }) {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadingDocs, setLoadingDocs] = useState(true);
  const fileInput = useRef(null);

  async function refresh() {
    try {
      setDocuments(await listDocuments(chatId));
    } catch (e) {
      setError(`Could not load documents: ${e.message}`);
    } finally {
      setLoadingDocs(false);
    }
  }

  useEffect(() => {
    refresh();
  }, [chatId]);

  async function handleFileChange(event) {
    const file = event.target.files[0];
    event.target.value = ""; // lets the same file be chosen again later
    if (!file) return;

    setError("");
    setNotice("");

    // Quick checks in the browser, so obvious mistakes don't wait for the server
    const extension = file.name.split(".").pop().toLowerCase();
    if (!ALLOWED.includes(extension)) {
      setError("Only PDF and TXT files are supported.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("File is too large (maximum 20 MB).");
      return;
    }

    setUploading(true);
    try {
      const result = await uploadDocument(chatId, file);
      if (result.duplicate) {
        setNotice(`${result.filename} is already in this chat.`);
      } else if (result.skipped_pages > 0) {
        setNotice(`${result.skipped_pages} page(s) had no readable text and were skipped.`);
      }
      await refresh();
    } catch (e) {
      setError(e.message); // e.g. the "looks like a scanned document" message
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(doc) {
    if (!window.confirm(`Remove ${doc.filename} from this chat?`)) return;
    setError("");
    setNotice("");
    try {
      await deleteDocument(chatId, doc.id);
      await refresh();
    } catch (e) {
      setError(`Could not remove document: ${e.message}`);
    }
  }

  return (
    <aside className="flex w-72 shrink-0 flex-col gap-3 overflow-y-auto border-l border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
      <h3 className="px-1 text-sm font-semibold">Documents</h3>

      <input
        ref={fileInput}
        type="file"
        accept=".pdf,.txt"
        className="hidden"
        onChange={handleFileChange}
      />
      <button
        disabled={uploading}
        onClick={() => fileInput.current.click()}
        className="cursor-pointer rounded-lg border border-dashed border-gray-400 p-3 text-sm hover:bg-gray-100 disabled:cursor-wait disabled:opacity-60 dark:border-gray-600 dark:hover:bg-gray-800"
      >
        {uploading ? "Uploading and indexing…" : "+ Upload PDF or TXT"}
      </button>

      {uploading && (
        <p className="px-1 text-xs text-gray-500">Larger files can take a little while.</p>
      )}
      {notice && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          {notice}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-100 px-3 py-2 text-xs text-red-800 dark:bg-red-950 dark:text-red-200">
          {error}
        </p>
      )}

      <ul className="flex flex-col gap-1">
        {documents.map((doc) => (
          <li
            key={doc.id}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-2 dark:border-gray-800 dark:bg-gray-950"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm" title={doc.filename}>
                {doc.filename}
              </p>
              <span
                className={
                  "mt-0.5 inline-block rounded px-1.5 py-0.5 text-[11px] " +
                  (STATUS_STYLES[doc.status] || STATUS_STYLES.processing)
                }
              >
                {doc.status}
              </span>
            </div>
            <button
              aria-label={`Remove ${doc.filename}`}
              onClick={() => handleDelete(doc)}
              className="size-7 shrink-0 cursor-pointer rounded-md text-lg text-gray-500 hover:text-red-600 dark:hover:text-red-400"
            >
              ×
            </button>
          </li>
        ))}
      </ul>

        {loadingDocs && <p className="px-1 text-xs text-gray-500">Loading documents…</p>}
        {!loadingDocs && documents.length === 0 && !uploading && (
            <p className="px-1 text-xs text-gray-500">
            No documents yet. Upload one to start asking questions.
            </p>
        )}
    </aside>
  );
}
