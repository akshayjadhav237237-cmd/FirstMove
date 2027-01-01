// Legacy helper retained without silent mock fallbacks.
// The primary FirstMove workflow now executes inside the visitor's browser using
// the Open Agentic Web Neuro SAN runtime (see AgentRuntimeContext.jsx).

export async function resilientFetch(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: Request to ${url} failed.`);
  }
  return res;
}
