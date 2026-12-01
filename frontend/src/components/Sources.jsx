export default function Sources({ sources }) {
  if (!Array.isArray(sources) || sources.length === 0) return null;

  return (
    <details className="mt-2 max-w-[88%] text-xs text-[#687184] dark:text-[#abb3c1]">
      <summary className="inline-flex cursor-pointer select-none items-center gap-2 rounded-full border border-[#e2dfd6] bg-[#fffefa] px-3 py-1.5 font-medium transition hover:border-[#b9c3d4] hover:text-[#405f99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718dbe] dark:border-[#383e4a] dark:bg-[#242832] dark:hover:border-[#596780] dark:hover:text-[#b4c7e8] [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden="true"
          className="flex size-4 items-center justify-center rounded-full bg-[#e7ebf2] text-[9px] font-bold text-[#405f99] dark:bg-[#343c4d] dark:text-[#b4c7e8]"
        >
          {sources.length}
        </span>
        {sources.length === 1 ? "Source" : "Sources"}
      </summary>
      <ul className="mt-2 flex flex-col gap-2">
        {sources.map((source, index) => (
          <li
            key={index}
            className="rounded-xl border border-[#e3dfd4] bg-[#fffefa] p-3 shadow-[0_1px_2px_rgba(37,42,56,0.035)] dark:border-[#383e4a] dark:bg-[#242832]"
          >
            <p className="font-medium text-[#343a48] dark:text-[#e4e7ed]">
              {source.filename}
              {source.page ? ` · page ${source.page}` : ""}
            </p>
            <p className="mt-1.5 line-clamp-4 whitespace-pre-wrap leading-relaxed text-[#727a89] dark:text-[#aeb5c2]">
              {source.text}
            </p>
          </li>
        ))}
      </ul>
    </details>
  );
}
