import { useRouter } from "next/router";

/**
 * Read a single query-string value. Returns `{ value, isReady }`.
 * On statically-rendered pages the query is empty until the router is ready,
 * so callers that redirect on a missing value must wait for `isReady`.
 */
export default function useQueryParam(key) {
  const { query, isReady } = useRouter();
  const raw = query[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return { value: value ?? "", isReady };
}
