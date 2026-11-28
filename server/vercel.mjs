// Vercel serverless entry for the API (see vercel.api.json). Each instance
// checks the schema once, on its first request, over the direct connection.
import { handleRequest } from "./index.mjs";
import { migrate } from "./db.mjs";

let ready = null;

function ensureSchema() {
  const url = process.env.DATABASE_URL_UNPOOLED?.trim();
  if (!url) return Promise.resolve();
  if (!ready) {
    ready = migrate(url).catch((err) => {
      ready = null; // retry on the next request
      console.error("Database migration failed:", err.message);
      throw err;
    });
  }
  return ready;
}

export default async function handler(req, res) {
  try {
    await ensureSchema();
  } catch {
    res.writeHead(503, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ error: "Database is not ready. Try again shortly." }));
  }
  return handleRequest(req, res);
}
