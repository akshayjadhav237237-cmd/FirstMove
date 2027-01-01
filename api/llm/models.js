// Public model list endpoint for FirstMove's publisher-funded OpenAI-compatible router.

const ALLOWED_ORIGINS = new Set([
  "https://firstmove-agentic.vercel.app",
  "https://pitch-copilot-peer.vercel.app",
]);

function isLoopbackOrigin(origin) {
  try {
    const u = new URL(origin);
    return (
      u.protocol === "http:" &&
      (u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]")
    );
  } catch {
    return false;
  }
}

export default function handler(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.has(origin) || isLoopbackOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  return res.status(200).json({
    object: "list",
    data: [
      { id: "gemini-3.1-flash-lite", object: "model", owned_by: "google" },
      { id: "gemini-3.5-flash-lite", object: "model", owned_by: "google" },
    ],
  });
}
