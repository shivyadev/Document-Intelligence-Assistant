export default function Sources({ sources }) {
  if (!Array.isArray(sources) || sources.length === 0) return null;

  return (
    <details className="mt-1.5 max-w-[85%] text-xs text-gray-500">
      <summary className="cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-300">
        {sources.length} source{sources.length > 1 ? "s" : ""}
      </summary>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {sources.map((s, i) => (
          <li
            key={i}
            className="rounded-lg border border-gray-200 bg-white p-2 dark:border-gray-800 dark:bg-gray-950"
          >
            <p className="font-medium text-gray-700 dark:text-gray-300">
              {s.filename}
              {s.page ? ` · page ${s.page}` : ""}
            </p>
            <p className="mt-1 line-clamp-4 whitespace-pre-wrap">{s.text}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}