// How many proxies sit between the internet and this server, in production.
//
// Rate limiting tells visitors apart by IP address. Behind a proxy the real
// IP is in the X-Forwarded-For header, and every proxy adds one entry, so
// Express must be told how many entries to trust:
//
//   Render only (browser talks to Render directly):       1
//   Vercel then Render (the Next.js /api proxy, ADR 0007):  2
//
// Too LOW a number makes every visitor look like the proxy's own address
// (everyone shares one rate-limit allowance). Too HIGH a number lets a
// visitor invent their own address by sending a fake X-Forwarded-For header.
//
// Outside production the header is ignored completely.
const MAX_HOPS = 3;

function trustProxyHops(env = process.env) {
  if (env.NODE_ENV !== "production") return false;

  const raw = env.TRUST_PROXY_HOPS;
  if (raw === undefined || String(raw).trim() === "") return 1;

  const hops = Number(raw);
  if (!Number.isInteger(hops) || hops < 1 || hops > MAX_HOPS) {
    throw new Error(
      `TRUST_PROXY_HOPS must be a whole number from 1 to ${MAX_HOPS} (got "${raw}").`
    );
  }
  return hops;
}

module.exports = { trustProxyHops };
