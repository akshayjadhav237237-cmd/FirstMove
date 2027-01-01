# Open Agentic Web Challenge — Devpost Submission Draft

> Note: This draft contains only verified facts. Do **not** upload a video or submit on Devpost until you review and approve.

## Project Title
**FirstMove — Open Agentic Multi-Agent Startup Validator**

## Public URLs
- **Live Open Agentic Site:** `https://firstmove-agentic.vercel.app/`
- **Agent Manifest:** `https://firstmove-agentic.vercel.app/agent-manifest.json`
- **Network URL (for peer calling):** `https://firstmove-agentic.vercel.app/firstmove`
- **Cross-Origin Peer Demo (PitchCopilot):** `https://pitch-copilot-peer.vercel.app/`
- **Source Repository (Feature Branch):** `https://github.com/akshayjadhav237237-cmd/FirstMove/tree/feat/open-agentic-web`

## Short Pitch / Tagline
Turn a rough startup idea into a stress-tested validation plan inside your browser — powered by a portable, interoperable 4-agent Neuro SAN network with zero server-side LLM lock-in.

## Project Description
Founders routinely commit months to ideas built on untested assumptions. Existing AI validation tools hide a single server-side prompt behind a proprietary API, silently fabricate market statistics, and lock your data inside their platform.

**FirstMove (Open Agentic Web Edition)** converts startup validation into a genuinely open, browser-executed multi-agent website conforming to **MVP Profile 0.3**. When a visitor submits a startup idea, their own browser runs a declarative **4-agent Neuro SAN network**:
1. **`firstmove_strategist` (Front Agent & Synthesizer)** orchestrates the debate, resolves conflicts, separates stated evidence from unverified guesses, isolates the single riskiest hypothesis, and designs a concrete validation experiment.
2. **`lead_strategist`** evaluates market wedges, upside conditions, and distribution hypotheses.
3. **`risk_analyst`** assesses Desirability, Viability, and Feasibility (DVF) threats with conservative confidence scores.
4. **`devils_advocate`** challenges core premises adversarially and surfaces simpler existing workarounds or alternative solutions.

Any standards-compliant open agentic website can discover and reuse FirstMove's published network by URL (`https://firstmove-agentic.vercel.app/firstmove`) after visitor consent. We demonstrate this live with **PitchCopilot** (`https://pitch-copilot-peer.vercel.app/`), a completely separate static peer site with zero FirstMove backend code that discovers FirstMove over HTTPS, displays a consent card, runs FirstMove's 4-agent debate in the visitor's browser, keeps API keys and private `sly_data` strictly isolated, and turns the critique into a sharper pitch checklist.

## Substantial New Work Compared to Original FirstMove (`main`)
| Area | Original FirstMove (`main`) | Open Agentic Web Edition (`feat/open-agentic-web`) |
| --- | --- | --- |
| **Agent Execution** | Single server-side Gemini call in `/api/analyze.js` simulating 3 roles in one prompt | True declarative **4-agent Neuro SAN network** executed in the visitor's browser via the official reference runtime (`/runtime/index.js`) |
| **Network Artifacts** | None | Valid `agent-manifest.json`, `firstmove.hocon`, resolved `firstmove.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy*.json`, `.well-known/agent-card.json`, and `bridge/` with CORS headers |
| **Inference & Secrets** | Required host-side `GEMINI_API_KEY` env var | Pluggable inference (`llm_router` + optional BYOK: Otari default, OpenRouter, OpenAI, Gemini, Anthropic, etc.); zero secrets in manifests/bundles/logs |
| **Error Handling & Honesty** | `resilientFetch.js` silently swallowed API errors and returned fake mock data indistinguishable from real output | Silent fallback removed; missing keys/errors fail loudly with actionable guidance; Demo Mode is explicitly opt-in and labeled `SIMULATED DEMO` |
| **Synthesis Depth** | Basic debate cards + DVF matrix + roadmap | Adds **Conflicting Assumptions**, **Evidence vs. Unverified Guesses** (no fabricated stats), **Riskiest Hypothesis**, **Practical Validation Experiment** (pass/kill thresholds + timebox), and Markdown/JSON export |
| **Trust, Consent & Limits** | None | Explicit `sly_data` deny-by-default rules (`to_upstream: ["report_receipt_id"]`), confirmation dialog before irreversible `commit_validation_plan` (with `expectedVersion` check), `max_steps: 14`, 90s deadline, redacted live `TraceBus` viewer |
| **Cross-Origin Interoperability** | None | Cross-origin read-only action bridge exposing ONLY the public DVF rubric (`callerOrigins: ["*"]`), plus live standalone companion peer site **PitchCopilot** calling FirstMove over HTTPS |
| **Verification** | No automated tests | Unit & contract test suite (`tests/firstmove-agentic.test.mjs`), `build_network.mjs --check`, `check_partner.mjs`, and official Stage 1 conformance check (`conformance/check_site.mjs`) |

## Judge Test Configuration
- **Free & open access (ZERO key needed):** Both `https://firstmove-agentic.vercel.app/` and `https://pitch-copilot-peer.vercel.app/` use FirstMove's **publisher-funded, rate-limited default router** (`https://firstmove-agentic.vercel.app/api/llm`, model `gemini-3.1-flash-lite`) backed by a hidden Vercel Secret (`GEMINI_API_KEY`).
  - No login, signup, credit card, or API key required to run live 4-agent debates and live cross-origin `PitchCopilot → Consent → Allow → FirstMove` calls.
  - Strict abuse guardrails: exact origin allowlist (`firstmove-agentic.vercel.app` and `pitch-copilot-peer.vercel.app`), model allowlist, `max_tokens: 4096` cap, request body size cap, per-IP and daily rate limits, and zero forwarding of browser `Authorization` headers.
- **Optional BYOK:** Open **AI model settings** to switch to your own key (Otari, OpenRouter, OpenAI, Gemini, Anthropic, Groq, etc.). Visitor keys automatically route to `byok_router` and are **never** sent to `/api/llm` or peer sites.
- **Zero-key UI preview fallback:** If the free allowance hits a rate limit, visitors can explicitly click **Try Simulated Demo (Not Live AI)**, which stays clearly labeled `SIMULATED DEMO`.

## Architecture Diagram
```mermaid
flowchart LR
    U["Founder / Browser"] --> FM["FirstMove SPA (React + Vite)"]
    FM --> RT["Official Browser Runtime (/runtime/index.js)"]
    RT --> M["agent-manifest.json + firstmove.network.json"]
    RT --> LLM["Active LLM Router (Otari / BYOK)"]
    RT --> A0["firstmove_strategist (Front Agent)"]
    A0 --> A1["lead_strategist"]
    A0 --> A2["risk_analyst"]
    A0 --> A3["devils_advocate"]
    A0 --> SA["Site Actions (local + irreversible confirm)"]
    P["PitchCopilot Peer Site (separate HTTPS origin)"] -->|"Consent card + CORS fetch"| M
    P -->|"Read-only public rubric"| BR["bridge/action-bridge.html"]
```

## Video Demo Script (Under 2 Minutes — Human Narrated)

**Target length: ~1:45 (105 seconds)**

- **[0:00 – 0:15] Hook & Problem (Landing Page)**
  - *Visual:* Open `https://firstmove-agentic.vercel.app/` hero, scroll gently to reveal the dark **Run FirstMove Directly in Your Browser** console and manifest pills (`agent-manifest.json`, `firstmove.network.json`, `agent-card.json`).
  - *Narration:* "Most startup validators hide one prompt behind a company's server and invent confident market stats. FirstMove is different — it's an Open Agentic Web site where four Neuro SAN agents debate your idea right inside your browser, using your own model key."

- **[0:15 – 0:30] BYOK & Browser Runtime (Screen 1)**
  - *Visual:* Briefly show **AI model settings** (no key visible on screen!), click **Analyze My Idea →**, enter *"An app that gives affordable 3D tours of rental flats in Pune"*, trigger browser runtime clarification.
  - *Narration:* "There's no login and no FirstMove backend paying for inference. I connect my own LLM router — here hosted Otari — and the browser runtime executes the front agent directly to ask three targeted Socratic questions."

- **[0:30 – 0:55] Live 4-Agent Debate & Trace (Screen 2)**
  - *Visual:* Fill quick honest answers (note what is unknown!), click **Launch Live Browser Debate →**. Show the right panel streaming real-time `firstmove_strategist`, `lead_strategist`, `risk_analyst`, and `devils_advocate` status + redacted `TraceBus` stream.
  - *Narration:* "Instead of roleplaying three personas in one API call, the synthesizer actually delegates to Lead Strategist, Risk Analyst, and Devil's Advocate in my browser. You can watch every real agent and tool call live in the trace stream — with API keys automatically redacted."

- **[0:55 – 1:18] Synthesis & Safe Irreversible Commit (Screen 3)**
  - *Visual:* Scroll through the 3 agent verdicts, **Riskiest Hypothesis**, **Practical Validation Experiment** (Pass/Kill signals), **Conflicting Assumptions**, and **Evidence vs. Unverified Guesses**. Click **Lock Validation Snapshot**, show the confirmation dialog, confirm, and point to the private `sly_data` receipt ID.
  - *Narration:* "FirstMove surfaces where the agents disagree, separates my stated evidence from guesses without fabricating statistics, isolates the riskiest hypothesis, and gives a 72-hour experiment. Locking the snapshot requires explicit browser confirmation and returns a private receipt via `sly_data`."

- **[1:18 – 1:42] Cross-Origin Peer Interoperability (PitchCopilot → FirstMove)**
  - *Visual:* Switch to a separate browser tab at `https://pitch-copilot-peer.vercel.app/`. Show the distinct origin URL. Ask: *"Stress-test my startup idea using FirstMove before I write my pitch deck: a tool helping college students track internship applications."* Show the **consent card** naming FirstMove, click **Allow**, show the peer running FirstMove's network locally and returning the critique.
  - *Narration:* "Here's real Open Agentic Web interoperability: PitchCopilot is a completely separate website with zero FirstMove backend code. It discovers FirstMove's published manifest over HTTPS, asks my permission on a consent card before sending anything, runs FirstMove's 4-agent network locally on my router, and keeps my key and private context completely isolated."

- **[1:42 – 1:48] Wrap-up**
  - *Visual:* Show quick split or end card with URL + GitHub repo + `Stage 1: PASS`.
  - *Narration:* "Apache 2.0 open source, Stage 1 conformant, live right now. Try FirstMove and plug it into your own agentic site."

## Verified Conformance & Test Outcomes (Honest Status)
- **Unit & contract tests (`node --test "tests/*.test.mjs"`):** 7/7 PASS (including `publisher_funded: true` default path + BYOK upgrade isolation)
- **Network build & validation (`build_network.mjs --check`):** 0 errors, 0 warnings (`firstmove`: 4 agents + 5 `website_*` toolbox agents)
- **Production Vite build (`npm run build`):** PASS
- **Publisher-funded router smoke test (`/api/llm`):** `GET /models` `200`, `POST /chat/completions` streaming SSE `200` with zero client key & `ACAO: https://pitch-copilot-peer.vercel.app`, unauthorized origin blocked with `403`
- **Cross-origin partner check (`check_partner.mjs`):** `OK: https://firstmove-agentic.vercel.app/firstmove can be called from https://pitch-copilot-peer.vercel.app.`
- **FULL Official Stage 1 Conformance (`conformance/check_site.mjs https://firstmove-agentic.vercel.app/` — NO `--scripted-only`!):** **`Result: PASS`** (Chrome/159.0.8154.113)
  - `S1–S2`, `M1–M5`, `L1`, `N1–N12`, `F1`, `R1`, `P1`, **`P2 page.model` (`200 OK` from publisher-funded router!)**, `P3`, `P5`, `P6`: **PASS**
  - `P4`: **INFO** (safe refusal — `commit_validation_plan` rejected stale `expectedVersion`)
- **Official Stage 1 Conformance on Peer (`conformance/check_site.mjs https://pitch-copilot-peer.vercel.app/`):** **`Result: PASS`** (`P5 page.partner` PASS — consent card shown and declined; `P2` emits a WARN only because the checker blocks cross-origin calls to `firstmove-agentic.vercel.app` during the isolated real-request visit)
- **Real Live End-to-End Browser Verification (ZERO simulated data):**
  - FirstMove Screen 1 → live `gemini-3.1-flash-lite` generated 3 Socratic questions via `website_save_clarifying_questions`
  - FirstMove Screen 2 → live parallel delegation to ALL 3 specialists (`lead_strategist`, `risk_analyst`, `devils_advocate`) captured in clean redacted `TraceBus` stream
  - FirstMove Screen 3 → **`LIVE BROWSER RUNTIME` (`8793ms · 4 agents · 3 tool calls`)**, honest scores (`35/100`, `78/100`, `78/100`), Riskiest Hypothesis, Experiment, Conflicts, Evidence vs Guesses, and confirmation dialog (`08b-confirm-dialog.png`)
  - PitchCopilot → Consent Card (`10-pitchcopilot-consent-card.png`) → **Allow** → real cross-origin fetch of `firstmove-agentic.vercel.app/firstmove` → 4-agent execution (`lead_strategist`, `risk_analyst`, `devils_advocate` all `ok`) → synthesized 5-slide pitch checklist (`11-pitchcopilot-after-firstmove.png`, 18s total!)

## Prepared Submission Media
- **Video (visual cut ready for human voiceover, 106.96s / 1.50 MB H.264 MP4):** `docs/demo/firstmove-open-agentic-demo.mp4`
  - Aligns 1:1 with the under-2-minute narration script above. Record your voiceover over it (or narrate live in a screen capture) before uploading to YouTube.
- **Real Screenshots (`docs/screenshots/`):**
  - `01-landing-hero.png`, `02-agent-console-dark.png`, `03-screen1-idea.png`, `04-screen2-questions.png`, `05-screen2-live-trace.png`, `06-screen3-workspace-live.png`, `07-screen3-synthesis.png`, `08-screen3-interop-trace.png`, `08b-confirm-dialog.png`, `09-pitchcopilot-home.png`, `10-pitchcopilot-consent-card.png`, `11-pitchcopilot-after-firstmove.png`
