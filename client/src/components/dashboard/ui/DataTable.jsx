import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import EmptyState from "./EmptyState";

/** Checkbox with an indeterminate state (some rows selected). */
export function Checkbox({ checked, indeterminate = false, onChange, label }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
      className="w-4 h-4 rounded border-gray-300 accent-[#24c2c2] cursor-pointer align-middle"
    />
  );
}

/**
 * Table with optional multi-select.
 *   selectable        show checkboxes
 *   selectedIds       array of selected row ids (controlled)
 *   onSelectionChange (ids) => void
 * "Select all" acts on the rows of the current page.
 */
export default function DataTable({
  columns, data, isLoading, pagination, onPageChange, emptyText = "No records found", emptyArt = "search", emptyHint,
  selectable = false, selectedIds = [], onSelectionChange, rowId = (r) => r._id,
}) {
  const selected = new Set(selectedIds);
  const pageIds = (data || []).map(rowId);
  const selectedOnPage = pageIds.filter((id) => selected.has(id)).length;
  const allOnPage = pageIds.length > 0 && selectedOnPage === pageIds.length;
  const colCount = columns.length + (selectable ? 1 : 0);

  const togglePage = () => {
    const next = new Set(selected);
    if (allOnPage) pageIds.forEach((id) => next.delete(id));
    else pageIds.forEach((id) => next.add(id));
    onSelectionChange?.([...next]);
  };
  const toggleRow = (id) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    onSelectionChange?.([...next]);
  };

  const head = (
    <thead>
      <tr className="border-b border-gray-100 bg-gray-50/50">
        {selectable && (
          <th className="w-10 pl-4 pr-1 py-3">
            <Checkbox
              checked={allOnPage}
              indeterminate={selectedOnPage > 0}
              onChange={togglePage}
              label={allOnPage ? "Deselect all on this page" : "Select all on this page"}
            />
          </th>
        )}
        {columns.map((col, i) => (
          <th key={i} className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider ${col.className || ""}`}>
            {col.header}
          </th>
        ))}
      </tr>
    </thead>
  );

  if (isLoading) {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          {head}
          <tbody>
            {Array.from({ length: 6 }).map((_, i) => (
              <tr key={i} className="border-b border-gray-50">
                {Array.from({ length: colCount }).map((_, j) => (
                  <td key={j} className="px-4 py-3">
                    <motion.div className="h-4 bg-gray-100 rounded" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity, delay: (i + j) * 0.05 }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          {head}
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={colCount}>
                  {typeof emptyText === "string" ? <EmptyState art={emptyArt} title={emptyText} description={emptyHint} /> : emptyText}
                </td>
              </tr>
            ) : (
              data.map((row, i) => {
                const id = rowId(row);
                const isSelected = selectable && selected.has(id);
                return (
                  <motion.tr
                    key={id || i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i, 12) * 0.02 }}
                    aria-selected={selectable ? isSelected : undefined}
                    className={`border-b border-gray-50 transition-colors ${isSelected ? "bg-[#24c2c2]/[0.07] hover:bg-[#24c2c2]/10" : "hover:bg-gray-50/70"}`}
                  >
                    {selectable && (
                      <td className="w-10 pl-4 pr-1 py-3">
                        <Checkbox checked={isSelected} onChange={() => toggleRow(id)} label="Select row" />
                      </td>
                    )}
                    {columns.map((col, j) => (
                      <td key={j} className={`px-4 py-3 ${col.className || ""}`}>
                        {col.render ? col.render(row) : row[col.accessor]}
                      </td>
                    ))}
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <p className="text-xs text-gray-500">
            Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onPageChange(pagination.page - 1)}
              disabled={!pagination.hasPrev}
              aria-label="Previous page"
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs text-gray-600 px-2">
              {pagination.page} / {pagination.pages}
            </span>
            <button
              onClick={() => onPageChange(pagination.page + 1)}
              disabled={!pagination.hasNext}
              aria-label="Next page"
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
