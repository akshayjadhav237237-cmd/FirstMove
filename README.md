# FirstMove — Open Agentic Web Edition

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Open Agentic Web](https://img.shields.io/badge/Open_Agentic_Web-MVP_Profile_0.3-6366F1)](https://github.com/cognizant-ai-labs/agentic-web)
[![React](https://img.shields.io/badge/React-18.x-61dafb?logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.x-646cff?logo=vite)](https://vitejs.dev)

**FirstMove** is an open, browser-executed multi-agent startup idea validation website built for the **Open Agentic Web Challenge** (Cognizant, Mozilla, MIT NANDA, AWS).

Instead of running a single server-side Gemini prompt behind `/api/analyze`, this branch converts FirstMove into a **declarative 4-agent Neuro SAN network** that executes directly inside the visitor's browser using the official Open Agentic Web reference runtime, pluggable BYOK inference, strict private-context boundaries (`sly_data`), explicit confirmation for irreversible actions, and cross-origin interoperability.

---

## Live Public Endpoints

| Resource | URL |
| --- | --- |
| **FirstMove Site** | `https://firstmove-agentic.vercel.app/` |
| **Agent Manifest** | `https://firstmove-agentic.vercel.app/agent-manifest.json` |
| **Published Network URL** | `https://firstmove-agentic.vercel.app/firstmove` |
| **Resolved Network JSON** | `https://firstmove-agentic.vercel.app/firstmove.network.json` |
| **Source HOCON** | `https://firstmove-agentic.vercel.app/firstmove.hocon` |
| **Peer Link Map** | `https://firstmove-agentic.vercel.app/links.json` |
| **Optional A2A Agent Card** | `https://firstmove-agentic.vercel.app/.well-known/agent-card.json` |
| **Cross-Origin Action Bridge** | `https://firstmove-agentic.vercel.app/bridge/action-bridge.html` |
| **Companion Peer Site (PitchCopilot)** | `https://pitch-copilot-peer.vercel.app/` |

> **Free to access & judge-friendly (no API key needed):** Both FirstMove and PitchCopilot ship with a **rate-limited, publisher-funded default router** (`https://firstmove-agentic.vercel.app/api/llm`, model `gemini-3.1-flash-lite`) backed by a hidden server-side Vercel secret (`GEMINI_API_KEY`). Judges and visitors can test live multi-agent execution immediately with zero login, zero credit card, and zero API key. Optional BYOK (Otari, OpenRouter, OpenAI, Gemini, Anthropic, Groq, Mistral, or local Ollama) is available in **AI model settings** — visitor keys switch to `byok_router` and are **never** sent to `/api/llm` or peer websites.
>
> **Honest Demo Mode:** If the free allowance is exhausted and a visitor has no key, they can explicitly choose **"Try Simulated Demo (Not Live AI)"**, which displays a persistent `SIMULATED DEMO` banner and never masquerades as live browser-runtime execution.

---

## Architecture: 4-Agent Neuro SAN Network

```text
Visitor Browser (official agentic-web reference runtime in /public/runtime/)
  ├── firstmove_strategist (Front Agent & Debate Synthesizer, max_steps: 14)
  │     ├── lead_strategist   (Market opportunity, target wedge, upside hypotheses)
  │     ├── risk_analyst      (DVF threat assessment, conservative confidence scores)
  │     ├── devils_advocate   (Adversarial premise challenge, alternative solutions)
  │     ├── website_get_validation_framework   (read — ALSO shared via bridge)
  │     ├── website_get_workspace_state        (read — page-local ONLY)
  │     ├── website_save_clarifying_questions  (write — page-local ONLY)
  │     ├── website_record_validation_brief    (write — page-local ONLY)
  │     └── website_commit_validation_plan     (irreversible — confirms + sly_data receipt)
  └── Active LLM Router (Otari default / visitor BYOK — never shared with peers)
```

### Privacy, Consent & Security Guarantees
- **Browser-local execution:** The validation workflow runs in the visitor's browser, not on `/api/analyze` or `/api/clarify`.
- **Zero secrets in published files:** No API keys appear in manifests, network JSON, frontend bundle, or logs.
- **Private context deny-by-default (`sly_data`):** `to_downstream: []`, `from_downstream: []`, `to_upstream: ["report_receipt_id"]` (strictly named fields — never `*` or `true`).
- **Cross-origin bridge isolation:** `bridge/bridge-actions.js` exposes **only** the public read-only DVF rubric (`get_validation_framework`, `callerOrigins: ["*"]`). Private session ideas, Q&A, and receipts (`get_workspace_state`) are never shared across origins.
- **User-owned irreversible writes:** `commit_validation_plan` checks `expectedVersion`, opens a confirmation dialog with focus on the heading (preventing accidental Enter confirms), and returns its receipt ID via `sly_data`.
- **Bounded execution:** Enforces `max_steps: 14`, `maxAgentCalls: 24`, `maxRemoteCalls: 4`, `maxCallsPerPeer: 1`, and a 90s deadline clock.

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run unit & conformance-contract tests
node --test "tests/*.test.mjs"

# Build production bundle
npm run build

# Rebuild & validate the Neuro SAN network (requires cognizant-ai-labs/agentic-web)
node <agentic-web>/skills/agentify-website/scripts/build_network.mjs public/firstmove.hocon --manifest public/agent-manifest.json --check

# Run the official Stage 1 conformance checker against the live site
node <agentic-web>/conformance/check_site.mjs https://firstmove-agentic.vercel.app/
```

---

## Legacy Note

The original server-side endpoints (`api/clarify.js`, `api/analyze.js`, `api/blueprint.js`) remain untouched on `main` for historical comparison. On this `feat/open-agentic-web` branch, the React frontend executes exclusively through the browser runtime, and `src/utils/resilientFetch.js` no longer silently masks failures with mock data.

## License

Apache 2.0 — see [LICENSE](LICENSE).
