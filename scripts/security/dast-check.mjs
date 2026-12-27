// Non-destructive, detection-only DAST check for live API endpoints
const target = process.env.DAST_TARGET_URL;

if (!target) {
  console.log("DAST_TARGET_URL not set. Skipping live API checks.");
  process.exit(0);
}

const baseUrl = target.replace(/\/$/, "");
const results = [];

async function checkEndpoint(path, method = "GET", body = null) {
  try {
    const opts = { method, headers: { "Content-Type": "application/json" } };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${baseUrl}${path}`, opts);
    results.push({
      endpoint: path,
      method,
      status: res.status,
      acao: res.headers.get("access-control-allow-origin") || "none",
      xContentTypeOptions: res.headers.get("x-content-type-options") || "missing",
      xFrameOptions: res.headers.get("x-frame-options") || "missing",
      csp: res.headers.get("content-security-policy") ? "present" : "missing",
    });
  } catch (err) {
    results.push({ endpoint: path, method, error: err.message });
  }
}

await checkEndpoint("/api/health", "GET");
await checkEndpoint("/api/ai/status", "GET");
await checkEndpoint("/api/tickets/search?origin=DEL&destination=BOM&date=2026-12-30", "GET");

console.log(JSON.stringify({ target: baseUrl, checks: results }, null, 2));
