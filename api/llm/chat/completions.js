// Publisher-funded OpenAI-compatible LLM proxy for Open Agentic Web MVP Profile 0.3 (§4).
// Uses ONLY the server-side encrypted GEMINI_API_KEY environment variable.
// Never forwards visitor Authorization headers, never exposes keys, and enforces
// strict CORS, model allowlist, request size, max_tokens, and rate limits.

const UPSTREAM_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

const ALLOWED_ORIGINS = new Set([
  "https://firstmove-agentic.vercel.app",
  "https://pitch-copilot-peer.vercel.app",
]);

const ALLOWED_MODELS = new Map([
  ["gemini-3.1-flash-lite", "gemini-3.1-flash-lite"],
  ["models/gemini-3.1-flash-lite", "gemini-3.1-flash-lite"],
  ["gemini-3.5-flash-lite", "gemini-3.5-flash-lite"],
  ["models/gemini-3.5-flash-lite", "gemini-3.5-flash-lite"],
]);

const MAX_BODY_BYTES = 240_000;
const MAX_TOKENS_CAP = 4096;
const PER_IP_PER_MINUTE = 30;
const PER_IP_PER_DAY = 180;
const GLOBAL_PER_DAY = 800;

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

function setCors(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.has(origin) || isLoopbackOrigin(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function getRateState() {
  if (!globalThis.__fmLlmRate) {
    globalThis.__fmLlmRate = {
      dayKey: new Date().toISOString().slice(0, 10),
      globalDay: 0,
      ipMinute: new Map(),
      ipDay: new Map(),
    };
  }
  const st = globalThis.__fmLlmRate;
  const today = new Date().toISOString().slice(0, 10);
  if (st.dayKey !== today) {
    st.dayKey = today;
    st.globalDay = 0;
    st.ipDay.clear();
  }
  return st;
}

function redact(text, secret) {
  let out = String(text || "");
  if (secret) out = out.replaceAll(secret, "[REDACTED]");
  out = out.replace(/AQ\.[A-Za-z0-9._-]{10,}/g, "[REDACTED]");
  out = out.replace(/AIza[A-Za-z0-9_-]{10,}/g, "[REDACTED]");
  return out;
}

function checkRateLimit(req) {
  const st = getRateState();
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown")
    .split(",")[0]
    .trim();
  const now = Date.now();

  if (st.globalDay >= GLOBAL_PER_DAY) {
    return "Today's free allowance on this site is used up. To keep going, add your own key in AI model settings.";
  }

  const mRec = st.ipMinute.get(ip) || { count: 0, reset: now + 60_000 };
  if (now > mRec.reset) {
    mRec.count = 0;
    mRec.reset = now + 60_000;
  }
  if (mRec.count >= PER_IP_PER_MINUTE) {
    return "Rate limit reached (30 requests/minute). Wait a moment or add your own key in AI model settings.";
  }

  const dCount = st.ipDay.get(ip) || 0;
  if (dCount >= PER_IP_PER_DAY) {
    return "Your daily free allowance on this site is used up. To keep going, add your own key in AI model settings.";
  }

  mRec.count += 1;
  st.ipMinute.set(ip, mRec);
  st.ipDay.set(ip, dCount + 1);
  st.globalDay += 1;
  return null;
}

export default async function handler(req, res) {
  setCors(req, res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(405).send("Method not allowed. Use POST.");
  }

  // Reject unexpected cross-origin browsers that are not on the allowlist.
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin) && !isLoopbackOrigin(origin)) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(403).send("Origin not allowed on the free publisher-funded router. Add your own key (BYOK) in AI model settings.");
  }

  const limitMsg = checkRateLimit(req);
  if (limitMsg) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(429).send(limitMsg);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(503).send("Free default router is not configured on this deployment. Add your own key in AI model settings.");
  }

  let body;
  try {
    const raw = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.status(413).send("Request too large for the free default router.");
    }
    body = typeof req.body === "object" && req.body !== null ? req.body : JSON.parse(raw);
  } catch {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(400).send("Invalid JSON request body.");
  }

  const requestedModel = String(body.model || "gemini-3.1-flash-lite").trim();
  const mappedModel = ALLOWED_MODELS.get(requestedModel);
  if (!mappedModel) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res
      .status(400)
      .send(`Model "${requestedModel}" is not enabled on the free router. Use gemini-3.1-flash-lite or gemini-3.5-flash-lite, or add your own key.`);
  }

  const requestedMax = Number(body.max_tokens);
  const clampedMax =
    Number.isFinite(requestedMax) && requestedMax > 0
      ? Math.min(Math.floor(requestedMax), MAX_TOKENS_CAP)
      : MAX_TOKENS_CAP;

  // Build sanitized payload (never forward client Authorization or unexpected fields).
  const payload = {
    model: mappedModel,
    messages: Array.isArray(body.messages) ? body.messages : [],
    stream: body.stream === true,
    max_tokens: clampedMax,
  };
  if (Array.isArray(body.tools) && body.tools.length > 0) {
    payload.tools = body.tools;
  }
  if (body.tool_choice !== undefined) {
    payload.tool_choice = body.tool_choice;
  }
  if (typeof body.temperature === "number" && body.temperature >= 0 && body.temperature <= 2) {
    payload.temperature = body.temperature;
  }

  try {
    const upstream = await fetch(UPSTREAM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!upstream.ok) {
      const errText = redact(await upstream.text(), apiKey).slice(0, 500);
      console.error("LLM proxy upstream error:", upstream.status, errText);
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      if (upstream.status === 429) {
        return res.status(429).send("Today's free allowance on this site is used up. To keep going, add your own key in AI model settings.");
      }
      return res.status(upstream.status).send(`Free router upstream error (${upstream.status}).`);
    }

    if (payload.stream && upstream.body) {
      res.status(200);
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      if (typeof res.flushHeaders === "function") res.flushHeaders();

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = redact(decoder.decode(value, { stream: true }), apiKey);
        res.write(chunk);
      }
      const tail = decoder.decode();
      if (tail) res.write(redact(tail, apiKey));
      return res.end();
    }

    const text = redact(await upstream.text(), apiKey);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(200).send(text);
  } catch (err) {
    console.error("LLM proxy error:", redact(err?.message || String(err), apiKey));
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(502).send("Could not reach the free default LLM upstream. Try again or add your own key in AI model settings.");
  }
}
