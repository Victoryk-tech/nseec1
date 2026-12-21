import { useCallback, useEffect, useState } from "react";

/**
 * Row selection for bulk actions. Esc clears it; pass `resetKey` (e.g. the
 * current filters/page) so the selection never silently covers hidden rows.
 */
export default function useSelection(resetKey) {
  const [selected, setSelected] = useState([]);
  const clear = useCallback(() => setSelected([]), []);

  useEffect(() => {
    setSelected([]);
  }, [resetKey]);

  useEffect(() => {
    if (!selected.length) return;
    const onKey = (e) => e.key === "Escape" && setSelected([]);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected.length]);

  return { selected, setSelected, clear };
}
