import { useEffect, useRef, useState } from "react";
import { listDocuments, uploadDocument, deleteDocument } from "../api";

const MAX_BYTES = 20 * 1024 * 1024; // keep in step with the backend limit
const ALLOWED = ["pdf", "txt"];

const STATUS_STYLES = {
  ready: "bg-[#e4eee4] text-[#3c6848] dark:bg-[#29392f] dark:text-[#a5d1ad]",
  processing:
    "bg-[#f4ead7] text-[#86652d] dark:bg-[#403728] dark:text-[#e8c98b]",
  failed: "bg-[#f6e3e0] text-[#9a4941] dark:bg-[#422d30] dark:text-[#f0aaa4]",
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
        setNotice(
          `${result.skipped_pages} page(s) had no readable text and were skipped.`,
        );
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
    <aside className="flex max-h-[42dvh] min-h-[220px] w-full shrink-0 flex-col gap-4 overflow-y-auto border-t border-[#e2dfd6] bg-[#f2f0e9] px-4 py-4 dark:border-[#333844] dark:bg-[#20242d] md:max-h-none md:w-[300px] md:border-l md:border-t-0">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#858b96] dark:text-[#929bab]">
            Your library
          </p>
          <h3 className="mt-1 flex items-center gap-2 text-base font-semibold tracking-tight text-[#252a38] dark:text-[#eef0f4]">
            Documents
            <span className="rounded-full bg-[#e4e1d8] px-2 py-0.5 text-[10px] font-medium text-[#697183] dark:bg-[#333844] dark:text-[#c2c9d5]">
              {documents.length}
            </span>
          </h3>
        </div>
        <span className="mt-1 rounded-full border border-[#dedacf] px-2 py-1 text-[10px] font-medium text-[#7a8190] dark:border-[#3a404c] dark:text-[#abb3c1]">
          PDF · TXT
        </span>
      </header>

      <input
        ref={fileInput}
        type="file"
        accept=".pdf,.txt"
        className="sr-only"
        onChange={handleFileChange}
        aria-label="Choose a PDF or TXT document"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => fileInput.current?.click()}
        className="group flex items-center gap-3 rounded-2xl border border-dashed border-[#c9c8c1] bg-[#fffefa]/70 p-3.5 text-left transition hover:border-[#8da1c3] hover:bg-[#fffefa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718dbe] disabled:cursor-wait disabled:opacity-60 dark:border-[#4a505c] dark:bg-[#252a34] dark:hover:border-[#7188b2] dark:hover:bg-[#292f3a]"
      >
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e7ebf2] text-xl leading-none text-[#405f99] dark:bg-[#343c4d] dark:text-[#b4c7e8]"
        >
          +
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-[#303746] dark:text-[#e7eaf0]">
            {uploading ? "Uploading and indexing…" : "Add a document"}
          </span>
          <span className="mt-0.5 block text-xs text-[#818795] dark:text-[#a2a9b6]">
            PDF or TXT · up to 20 MB
          </span>
        </span>
      </button>

      {uploading && (
        <p
          role="status"
          aria-live="polite"
          className="px-1 text-xs text-[#777f8e] dark:text-[#a1a8b5]"
        >
          Larger files can take a little while.
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl border border-[#e6d6b6] bg-[#f8f0df] px-3 py-2.5 text-xs leading-relaxed text-[#785d2f] dark:border-[#594b32] dark:bg-[#332d23] dark:text-[#e3c98f]"
        >
          {notice}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[#e9c7c2] bg-[#fbefed] px-3 py-2.5 text-xs leading-relaxed text-[#8b3d38] dark:border-[#613c3c] dark:bg-[#342629] dark:text-[#f0aaa4]"
        >
          {error}
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {documents.map((doc) => (
          <li
            key={doc.id}
            className="flex items-center gap-2.5 rounded-xl border border-[#e3dfd4] bg-[#fffefa] px-3 py-3 shadow-[0_1px_2px_rgba(37,42,56,0.04)] dark:border-[#383e4a] dark:bg-[#252a34]"
          >
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#edf0f5] text-[9px] font-bold tracking-wide text-[#526d9e] dark:bg-[#343c4d] dark:text-[#b4c7e8]"
            >
              FILE
            </span>
            <div className="min-w-0 flex-1">
              <p
                className="truncate text-sm font-medium text-[#343a48] dark:text-[#e4e7ed]"
                title={doc.filename}
              >
                {doc.filename}
              </p>
              <span
                className={
                  "mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium capitalize " +
                  (STATUS_STYLES[doc.status] || STATUS_STYLES.processing)
                }
              >
                {doc.status}
              </span>
            </div>
            <button
              type="button"
              aria-label={`Remove ${doc.filename}`}
              title="Remove document"
              onClick={() => handleDelete(doc)}
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-lg text-[#9298a3] transition hover:bg-[#f6e3e0] hover:text-[#a14943] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718dbe] dark:hover:bg-[#422d30] dark:hover:text-[#f0aaa4]"
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      {loadingDocs && (
        <p
          role="status"
          className="px-1 text-xs text-[#777f8e] dark:text-[#a1a8b5]"
        >
          Loading documents…
        </p>
      )}
      {!loadingDocs && documents.length === 0 && !uploading && (
        <p className="rounded-xl border border-dashed border-[#d9d5ca] px-4 py-5 text-center text-xs leading-relaxed text-[#7e8490] dark:border-[#3a404c] dark:text-[#a1a8b5]">
          No documents yet. Upload one to start asking questions.
        </p>
      )}
    </aside>
  );
}
