import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiGet } from "@/lib/api/content";

const SchoolsContext = createContext(null);
const PER_PAGE = 5;

/**
 * Schools directory state. Searching, state filtering and paging happen on the
 * server (Supabase), so the directory stays fast however many schools exist.
 */
export function SchoolsProvider({ children }) {
  const [schools, setSchools] = useState([]);
  const [total, setTotal] = useState(0);
  const [states, setStates] = useState(["All States"]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [schoolSearchTerm, setSchoolSearchTermRaw] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedState, setSelectedStateRaw] = useState("All States");
  const [currentPage, setCurrentPage] = useState(1);

  const stateParam = selectedState === "All States" ? "" : selectedState;
  const query = (page, limit) => {
    const q = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (stateParam) q.set("state", stateParam);
    if (debouncedSearch) q.set("search", debouncedSearch);
    return `/schools?${q}`;
  };

  // Debounce typing so we query once the user pauses.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(schoolSearchTerm.trim()), 300);
    return () => clearTimeout(t);
  }, [schoolSearchTerm]);

  useEffect(() => {
    apiGet("/schools/states")
      .then((d) => setStates(["All States", ...(d?.states || []).map((s) => s.state)]))
      .catch(() => {});
  }, []);

  const fetchSchools = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const d = await apiGet(query(currentPage, PER_PAGE));
      setSchools(d?.data || []);
      setTotal(d?.pagination?.total || 0);
    } catch {
      setError("Failed to load schools");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, stateParam, debouncedSearch]);

  useEffect(() => {
    fetchSchools();
  }, [fetchSchools]);

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  /** Every school matching the current filters (for CSV export). */
  const fetchAllFiltered = useCallback(async () => {
    const all = [];
    for (let page = 1; page <= 100; page++) {
      const d = await apiGet(query(page, 100));
      all.push(...(d?.data || []));
      if (!d?.pagination?.hasNext) break;
    }
    return all;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateParam, debouncedSearch]);

  const value = useMemo(
    () => ({
      loading,
      error,
      schools,
      total,
      currentSchools: schools,
      fetchSchools,
      fetchAllFiltered,
      schoolSearchTerm,
      setSchoolSearchTerm: (v) => {
        setSchoolSearchTermRaw(v);
        setCurrentPage(1);
      },
      selectedState,
      setSelectedState: (v) => {
        setSelectedStateRaw(v);
        setCurrentPage(1);
      },
      currentPage,
      totalPages,
      perPage: PER_PAGE,
      nextPage: () => setCurrentPage((p) => Math.min(p + 1, totalPages)),
      prevPage: () => setCurrentPage((p) => Math.max(p - 1, 1)),
      goToPage: (p) => setCurrentPage(p),
      states,
    }),
    [loading, error, schools, total, fetchSchools, fetchAllFiltered, schoolSearchTerm, selectedState, currentPage, totalPages, states]
  );

  return <SchoolsContext.Provider value={value}>{children}</SchoolsContext.Provider>;
}

export const useSchools = () => useContext(SchoolsContext);
