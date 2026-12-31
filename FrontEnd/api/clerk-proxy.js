export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ error: "CLERK_SECRET_KEY is not configured on Vercel" });
  }

  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const proxyUrl = `${proto}://${host}/__clerk`;

  const urlObj = new URL(req.url || "/", `${proto}://${host}`);
  const explicitPath = urlObj.searchParams.get("__clerk_path");
  let targetPath = explicitPath;
  if (targetPath) {
    urlObj.searchParams.delete("__clerk_path");
  } else {
    targetPath = urlObj.pathname.replace(/^\/(?:api\/)?__clerk/, "") || "/";
  }
  const qs = urlObj.searchParams.toString();
  const targetUrl = `https://frontend-api.clerk.dev${targetPath.startsWith("/") ? targetPath : `/${targetPath}`}${qs ? `?${qs}` : ""}`;

  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    const lower = k.toLowerCase();
    if (["host", "connection", "content-length"].includes(lower)) continue;
    if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : String(v));
  }

  headers.set("Clerk-Proxy-Url", proxyUrl);
  headers.set("Clerk-Secret-Key", secretKey);
  if (req.headers["x-forwarded-for"] || req.socket?.remoteAddress) {
    headers.set("X-Forwarded-For", String(req.headers["x-forwarded-for"] || req.socket.remoteAddress));
  }

  let body;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    if (chunks.length > 0) body = Buffer.concat(chunks);
  }

  const upstream = await fetch(targetUrl, {
    method: req.method,
    headers,
    body,
    redirect: "manual",
  });

  res.status(upstream.status);

  const setCookies = upstream.headers.getSetCookie ? upstream.headers.getSetCookie() : [];
  if (setCookies.length > 0) {
    res.setHeader("set-cookie", setCookies);
  }

  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (["transfer-encoding", "content-encoding", "content-length", "set-cookie"].includes(lower)) return;
    res.setHeader(key, value);
  });

  const buf = Buffer.from(await upstream.arrayBuffer());
  res.send(buf);
}
