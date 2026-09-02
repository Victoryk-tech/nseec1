"use client";

/**
 * Generic responsive table renderer — pass `columns` ({key,label,align?})
 * and `rows` (plain objects). Reused across every Education Data sub-page
 * that needs a tabular breakdown instead of copy-pasting <table> markup.
 */
export default function DataTable({ columns, rows, caption }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {caption && (
        <div className="px-6 py-4 border-b border-gray-100">
          <h3 className="font-playfair text-lg font-bold text-[#0e4f6b]">{caption}</h3>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-6 py-3.5 text-xs font-bold text-gray-400 uppercase tracking-wider ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row, i) => (
              <tr key={row._key ?? i} className="hover:bg-gray-50/70 transition-colors">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-6 py-4 text-gray-700 ${col.align === "right" ? "text-right" : "text-left"} ${
                      col.emphasize ? "font-bold text-[#0e4f6b]" : ""
                    }`}
                  >
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
