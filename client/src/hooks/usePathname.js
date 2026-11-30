import { useRouter } from "next/router";

/** Current URL path without query string or hash (Pages Router replacement for next/navigation's usePathname). */
export default function usePathname() {
  const { asPath } = useRouter();
  return (asPath || "/").split(/[?#]/)[0];
}
