import dns from "node:dns/promises";
import net from "node:net";

/**
 * SSRF-safe fetch for user-supplied URLs (link previews).
 *  - http/https only, default ports only, no credentials in the URL
 *  - every hop (redirects are followed manually) must resolve to a public IP,
 *    so the server can't be used to reach localhost, the cloud metadata
 *    endpoint (169.254.169.254) or private networks
 *  - body is capped so a huge response can't exhaust memory
 */

const MAX_REDIRECTS = 3;

function isPrivateIPv4(ip) {
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) ||            // link-local / cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224                               // multicast / reserved
  );
}

function isPrivateIP(ip) {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return isPrivateIP(v6.slice(7));
  return (
    v6 === "::" || v6 === "::1" ||
    v6.startsWith("fc") || v6.startsWith("fd") || // unique local
    v6.startsWith("fe8") || v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb") || // link-local
    v6.startsWith("ff") // multicast
  );
}

export async function assertPublicUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Only http(s) links are allowed");
  if (u.username || u.password) throw new Error("Credentials in URLs are not allowed");
  if (u.port && !["80", "443"].includes(u.port)) throw new Error("Non-standard ports are not allowed");

  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".internal") || host.endsWith(".local")) {
    throw new Error("Private addresses are not allowed");
  }
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true, verbatim: true });
  if (!addrs.length || addrs.some((a) => isPrivateIP(a.address))) throw new Error("Private addresses are not allowed");
  return u;
}

export async function safeFetch(raw, { headers, timeoutMs = 8000, maxBytes = 1_500_000 } = {}) {
  const signal = AbortSignal.timeout(timeoutMs);
  let url = raw;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const u = await assertPublicUrl(url);
    const res = await fetch(u, { headers, signal, redirect: "manual" });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = new URL(res.headers.get("location"), u).href;
      continue;
    }
    // Read at most maxBytes of the body.
    const reader = res.body?.getReader();
    const chunks = [];
    let size = 0;
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxBytes) {
          await reader.cancel();
          break;
        }
        chunks.push(value);
      }
    }
    const body = Buffer.concat(chunks).toString("utf8");
    return { ok: res.ok, status: res.status, headers: res.headers, url, text: () => body };
  }
  throw new Error("Too many redirects");
}
