import { isProduction } from "@/lib/env";

function forbidden() {
  return new Response(JSON.stringify({ error: "Forbidden" }), {
    status: 403,
    headers: { "Content-Type": "application/json" },
  });
}

/** Block cross-site state changes that carry cookies. Skip GET/HEAD/OPTIONS. */
export function assertSameOriginMutation(req: Request) {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return;

  const site = (req.headers.get("sec-fetch-site") || "").toLowerCase();
  if (site === "same-origin" || site === "none") return;

  const origin = req.headers.get("origin");
  if (!site) {
    if (origin && origin !== "null") return;
    if (!isProduction()) return;
    throw forbidden();
  }

  throw forbidden();
}
