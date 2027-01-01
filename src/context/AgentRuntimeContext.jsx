import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { useSession } from "./SessionContext";
import {
  extractJsonObject,
  normalizeQuestions,
  normalizeAgentOutput,
  normalizeBlueprint,
  redactText,
} from "../utils/synthesisParser";

const AgentRuntimeContext = createContext(null);

const COMMIT_DIALOG_COPY = {
  title: "Commit this validation snapshot?",
  sentence:
    "This permanently locks your current multi-agent validation brief into this browser session's validation log and issues a private receipt ID (via sly_data). Your data stays in this browser.",
  confirm: "Lock Validation Snapshot",
  decline: "Keep Editing",
};

function needsKeyCheck(engine) {
  if (!engine) return true;
  return (
    !engine.mockLLM &&
    !engine.publisherFundedLLM &&
    (!engine.byokKey || engine.byokKey === "demo")
  );
}

function summarizeTraceEvent(ev) {
  const kind = ev.kind || "event";
  const phase = ev.phase || "note";
  const agent = ev.agent || ev.from || ev.name || "";
  const tool = ev.tool || ev.action || ev.url || "";
  let summary = "";
  if (kind === "agent") {
    summary = phase === "start" ? `Started agent ${agent}` : `Finished agent ${agent}`;
  } else if (kind === "llm") {
    const model = ev.model ? ` (${ev.model})` : "";
    summary = phase === "start" ? `Model call${model}` : `Model reply${model}`;
  } else if (kind === "tool") {
    summary =
      phase === "start"
        ? `Calling tool ${tool}`
        : ev.status === "error"
        ? `Tool ${tool} failed: ${redactText(ev.error || "unknown error")}`
        : `Tool ${tool} completed`;
  } else if (kind === "remote_fetch") {
    summary =
      phase === "start"
        ? `Fetching peer network ${redactText(ev.peerOrigin || ev.url)}`
        : ev.status === "error"
        ? `Peer fetch failed: ${redactText(ev.error || "blocked")}`
        : `Loaded peer network ${redactText(ev.peerOrigin || ev.network || "")}`;
  } else if (kind === "consent") {
    summary = `Consent decision: ${ev.decision || ev.status || "recorded"}`;
  } else if (ev.error) {
    summary = redactText(ev.error);
  } else {
    summary = redactText(`${kind} (${phase})`);
  }

  return {
    id: `${ev.seq ?? Date.now()}-${phase}`,
    ts: new Date(ev.wall || Date.now()).toLocaleTimeString(),
    phase,
    kind,
    agent: redactText(agent),
    tool: redactText(tool),
    status: ev.status || (phase === "end" ? "ok" : "running"),
    durationMs: typeof ev.durationMs === "number" ? Math.round(ev.durationMs) : null,
    summary: redactText(summary).slice(0, 280),
  };
}

function openCommitDialog(content) {
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");

    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    heading.tabIndex = -1;
    heading.autofocus = true;

    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);

    const entries = Object.entries(content.details || {});
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const desc = document.createElement("dd");
        desc.textContent = String(value);
        list.append(term, desc);
      }
      dialog.append(list);
    }

    const tech = document.createElement("details");
    const techSummary = document.createElement("summary");
    techSummary.textContent = "Technical details";
    const techPre = document.createElement("pre");
    techPre.textContent = content.exact;
    tech.append(techSummary, techPre);
    dialog.append(tech);

    const actions = document.createElement("div");
    actions.className = "assistant-review-actions";

    const confirmBtn = document.createElement("button");
    confirmBtn.className = "assistant-confirm";
    confirmBtn.textContent = content.confirm;
    confirmBtn.addEventListener("click", () => dialog.close("confirm"));

    const declineBtn = document.createElement("button");
    declineBtn.className = "assistant-decline";
    declineBtn.textContent = content.decline;
    declineBtn.addEventListener("click", () => dialog.close("decline"));

    actions.append(confirmBtn, declineBtn);
    dialog.append(actions);

    dialog.addEventListener("close", () => {
      const ok = dialog.returnValue === "confirm";
      dialog.remove();
      resolve(ok);
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}

function focusConsentCard() {
  const cards = document.querySelectorAll("#ns-msgs .ns-consent");
  const card = cards[cards.length - 1];
  const title = card ? card.querySelector(".ns-consent-title") : null;
  if (!title) return;
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", title.textContent || "External agent request");
  const active = document.activeElement;
  if (active && active !== document.body && !active.closest("#agent-app")) {
    return;
  }
  title.tabIndex = -1;
  title.focus();
}

function keepFocusInChat() {
  if (document.activeElement === document.body || document.activeElement === null) {
    document.querySelector("#ns-input")?.focus();
  }
}

export function AgentRuntimeProvider({ children }) {
  const { state, dispatch } = useSession();
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const traceRef = useRef(null);
  const bootedRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState(null);
  const [needsKey, setNeedsKey] = useState(true);
  const [activeModel, setActiveModel] = useState("");
  const [activeRouter, setActiveRouter] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);
  const [consoleOpen, setConsoleOpen] = useState(false);

  const refreshEngineMeta = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setNeedsKey(needsKeyCheck(engine));
    const model =
      engine.modelOverride ||
      engine.top?.network?.config?.llm_config?.model_name ||
      "gemini-3.1-flash-lite";
    const router =
      engine.top?.llm?.baseUrl ||
      engine.routerOverride ||
      engine.top?.manifest?.llm_router?.base_url ||
      "";
    setActiveModel(model);
    setActiveRouter(router);
  }, []);

  // Expose live workspace state & operations to public/site-actions.js.
  useEffect(() => {
    globalThis.__FIRSTMOVE_PAGE__ = {
      getWorkspaceState() {
        const s = stateRef.current;
        return {
          currentState: s.currentState,
          rawIdea: s.rawIdea,
          socraticQuestions: s.socraticQuestions,
          userAnswers: s.userAnswers,
          hasBrief: !!(s.debate && s.blueprint),
          executionMode: s.executionMode,
          planVersion: s.planVersion,
          committedPlansCount: s.committedPlans.length,
        };
      },
      saveClarifyingQuestions(args) {
        const normalized = normalizeQuestions(args);
        if (!normalized) {
          return { ok: false, reason: "Provide at least 1 valid Socratic question." };
        }
        dispatch({
          type: "SAVE_QUESTIONS_FROM_AGENT",
          payload: { idea: args.idea, socratic_questions: normalized },
        });
        return {
          ok: true,
          savedCount: normalized.length,
          planVersion: stateRef.current.planVersion + 1,
        };
      },
      recordValidationBrief(args) {
        if (!args?.debate || !args?.blueprint) {
          return { ok: false, reason: "Both debate and blueprint objects are required." };
        }
        const debate = {
          strategist: normalizeAgentOutput("strategist", args.debate.strategist),
          risk_analyst: normalizeAgentOutput("risk_analyst", args.debate.risk_analyst),
          devils_advocate: normalizeAgentOutput("devils_advocate", args.debate.devils_advocate),
        };
        const blueprint = normalizeBlueprint(args.blueprint, debate);
        dispatch({
          type: "ANALYSIS_COMPLETE",
          payload: {
            idea: args.idea,
            debate,
            blueprint,
            executionMode: "LIVE_RUNTIME",
            executionMeta: {
              router: engineRef.current?.top?.llm?.baseUrl || "browser",
              model:
                engineRef.current?.modelOverride ||
                engineRef.current?.top?.network?.config?.llm_config?.model_name ||
                "unknown",
              recordedViaTool: true,
            },
          },
        });
        return {
          ok: true,
          status: "recorded_in_workspace",
          planVersion: stateRef.current.planVersion + 1,
          riskiestHypothesis: blueprint.riskiest_hypothesis?.statement,
        };
      },
      checkCommitPlan(args) {
        const s = stateRef.current;
        if (!s.debate || !s.blueprint) {
          return { ok: false, reason: "No completed validation brief exists yet. Run a debate first." };
        }
        if (typeof args.expectedVersion === "number" && args.expectedVersion !== s.planVersion) {
          return {
            ok: false,
            reason: `Plan version mismatch (expected ${args.expectedVersion}, current ${s.planVersion}). Read website_get_workspace_state again first.`,
          };
        }
        return {
          ok: true,
          ideaPreview: (s.rawIdea || "").slice(0, 140),
          planVersion: s.planVersion,
          riskiest: s.blueprint.riskiest_hypothesis?.statement || "N/A",
        };
      },
      commitValidationPlan(args) {
        const check = globalThis.__FIRSTMOVE_PAGE__.checkCommitPlan(args);
        if (!check.ok) return check;
        const receiptId = `FM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        const committedAt = new Date().toISOString();
        const plan = {
          receiptId,
          planTitle: String(args.planTitle || "Validation Snapshot").trim(),
          notes: String(args.notes || "").trim(),
          committedAt,
          idea: stateRef.current.rawIdea,
          executionMode: stateRef.current.executionMode,
          riskiestHypothesis: stateRef.current.blueprint?.riskiest_hypothesis?.statement || "",
        };
        dispatch({ type: "COMMIT_PLAN", payload: { plan } });
        return {
          ok: true,
          receiptId,
          planTitle: plan.planTitle,
          committedAt,
          totalCommitted: stateRef.current.committedPlans.length + 1,
        };
      },
    };
    return () => {
      delete globalThis.__FIRSTMOVE_PAGE__;
    };
  }, [dispatch]);

  // Boot the official unmodified browser runtime once.
  useEffect(() => {
    if (bootedRef.current) return;
    const mountEl = mountRef.current;
    if (!mountEl) return;
    bootedRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        // Use runtime dynamic import so Vite preserves /runtime/ verbatim as native ES modules.
        const runtimeUrl = new URL("/runtime/index.js", window.location.origin).href;
        const { boot } = await import(/* @vite-ignore */ runtimeUrl);
        if (cancelled) return;

        const siteBase = new URL("/", window.location.origin).href;
        const booted = await boot(mountEl, {
          originUrl: siteBase,
          sandboxWorkerUrl: new URL("/runtime/sandbox-worker.js", window.location.origin).href,
        });
        if (cancelled) return;

        const { engine, trace } = booted;
        engineRef.current = engine;
        traceRef.current = trace;

        // Custom dark confirmation dialog for FirstMove's irreversible commit action.
        const defaultReview = engine.onActionConfirm;
        engine.onActionConfirm = async (items) => {
          const pageOrigin = window.location.origin;
          if (
            items.length > 1 &&
            items.some((i) => i.origin === pageOrigin && i.action === "commit_validation_plan")
          ) {
            throw new Error(
              'Nothing ran. "Lock Validation Snapshot" requires its own confirmation dialog.'
            );
          }
          let confirmed = false;
          if (
            items.length === 1 &&
            items[0].origin === pageOrigin &&
            items[0].action === "commit_validation_plan"
          ) {
            const item = items[0];
            const check = globalThis.__FIRSTMOVE_PAGE__?.checkCommitPlan(item.arguments || {});
            if (!check?.ok) {
              throw new Error(check?.reason || "Cannot commit validation plan right now.");
            }
            confirmed = await openCommitDialog({
              ...COMMIT_DIALOG_COPY,
              details: {
                "Snapshot Title": item.arguments?.planTitle || "Validation Snapshot",
                Idea: check.ideaPreview || "Current workspace idea",
                "Plan Version": check.planVersion,
                "Riskiest Hypothesis": check.riskiest,
                Notes: item.arguments?.notes || "None",
              },
              exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
            });
          } else {
            confirmed = await defaultReview(items);
          }
          keepFocusInChat();
          return confirmed;
        };

        // Accessible focus management around peer consent cards.
        const defaultConsent = engine.onConsent;
        engine.onConsent = async (info) => {
          const answer = defaultConsent(info);
          focusConsentCard();
          const decision = await answer;
          keepFocusInChat();
          return decision;
        };

        // Subscribe to real TraceBus events for the live execution UI (skip noisy streaming deltas).
        trace.addEventListener("event", (event) => {
          const ev = event.detail;
          if (!ev) return;
          if (ev.kind === "model_call" && ev.phase === "update") return;
          const summary = summarizeTraceEvent(ev);
          setLiveEvents((prev) => [...prev.slice(-79), summary]);
          dispatch({ type: "APPEND_TRACE", payload: summary });
        });

        // Watch key settings updates inside the runtime panel.
        const observer = new MutationObserver(() => refreshEngineMeta());
        observer.observe(mountEl, { childList: true, subtree: true, characterData: true });

        // Also update the greeting when ready.
        const firstBot = mountEl.querySelector("#ns-msgs .ns-msg.bot");
        if (firstBot && !needsKeyCheck(engine)) {
          firstBot.textContent =
            "FirstMove 4-agent validation network ready in your browser. Describe a startup idea, ask about the DVF rubric, or ask me to debate and synthesize your workspace idea.";
        }

        const statusEl = document.querySelector("#assistant-status");
        if (statusEl) {
          statusEl.textContent = engine.publisherFundedLLM
            ? "Browser runtime connected. Free default router active (no API key needed; rate-limited). Optional BYOK available in AI model settings."
            : needsKeyCheck(engine)
            ? "Browser runtime loaded. Add your API key (or Connect with Otari / OpenRouter) below to run live multi-agent debates."
            : "Browser runtime connected. All agent execution runs locally in your browser.";
        }

        refreshEngineMeta();
        setReady(true);
      } catch (err) {
        if (cancelled) return;
        const msg = err?.message || "Failed to initialize Open Agentic Web browser runtime.";
        setBootError(msg);
        const statusEl = document.querySelector("#assistant-status");
        if (statusEl) {
          statusEl.textContent = `Runtime could not load: ${msg}. You can still inspect the page or use explicitly labeled Demo Mode.`;
        }
        console.error("FirstMove runtime boot error:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [dispatch, refreshEngineMeta]);

  const ensureLiveReady = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) {
      throw new Error("The browser agent runtime is still loading or failed to initialize.");
    }
    refreshEngineMeta();
    if (needsKeyCheck(engine)) {
      setConsoleOpen(true);
      throw new Error(
        "No API key configured. Open AI Model Settings to Connect with Otari / OpenRouter or paste your own key — or explicitly click 'Try Simulated Demo'."
      );
    }
    return engine;
  }, [refreshEngineMeta]);

  const runClarifyInBrowser = useCallback(
    async (ideaText) => {
      const engine = ensureLiveReady();
      setIsRunning(true);
      setLiveEvents([]);
      const started = performance.now();
      try {
        const prompt = `Generate exactly 3 targeted, non-yes/no Socratic clarifying questions for this startup idea. Focus on (1) who specifically feels the pain, (2) the existing workaround/bottleneck, and (3) observable 30-day success criteria. Do NOT fabricate market stats. Return ONLY a raw JSON object with shape {"socratic_questions":[{"id":"q1","target_variable":"...","question_text":"...","contextual_rationale":"..."}]}.\n\nIdea: ${ideaText}`;
        const result = await engine.runTurn(prompt);
        const parsed = extractJsonObject(result?.text);
        const questions = normalizeQuestions(parsed);
        if (!questions) {
          throw new Error(
            "The model did not return valid Socratic questions JSON. Check your selected model supports instructions and try again."
          );
        }
        return {
          questions,
          executionMode: "LIVE_RUNTIME",
          executionMeta: {
            router: engine.top?.llm?.baseUrl || "browser",
            model:
              engine.modelOverride ||
              engine.top?.network?.config?.llm_config?.model_name ||
              "unknown",
            durationMs: Math.round(performance.now() - started),
          },
        };
      } finally {
        setIsRunning(false);
        refreshEngineMeta();
      }
    },
    [ensureLiveReady, refreshEngineMeta]
  );

  const runDebateInBrowser = useCallback(
    async (ideaText, qa) => {
      const engine = ensureLiveReady();
      setIsRunning(true);
      setLiveEvents([]);
      const started = performance.now();
      const agentsCalled = new Set();
      let toolCalls = 0;
      let errorCount = 0;

      const onTrace = (event) => {
        const ev = event.detail;
        if (!ev) return;
        if (ev.kind === "agent" && ev.phase === "start" && ev.agent) {
          agentsCalled.add(ev.agent);
        }
        if (ev.kind === "tool" && ev.phase === "start") {
          toolCalls++;
        }
        if (ev.status === "error") {
          errorCount++;
        }
      };

      traceRef.current?.addEventListener("event", onTrace);
      try {
        const qaText = qa
          .map((q, idx) => `Q${idx + 1}: ${q.question_text}\nA${idx + 1}: ${q.answer}`)
          .join("\n\n");

        const prompt = `Evaluate the startup idea below by following these mandatory steps:
Step 1: Call ALL THREE specialist agent tools right now in parallel: lead_strategist, risk_analyst, and devils_advocate. Pass the startup idea and founder Q&A in each tool's request parameter. Do NOT answer directly without calling all three tools first.
Step 2: After receiving all three real tool responses, synthesize their actual outputs into the JSON structure below without fabricating any market statistics, growth rates, or citations.

Output ONLY this concise JSON object at the end (no extra prose; keep each string 1-2 sentences so it finishes completely):
{
  "debate": {
    "strategist": { "verdict": "...", "key_points": ["..."], "opportunity_score": 0-100, "stated_evidence": ["..."], "unverified_guesses": ["..."], "target_wedge": "...", "distribution_hypothesis": "..." },
    "risk_analyst": { "verdict": "...", "key_points": ["..."], "risk_score": 0-100, "stated_evidence": ["..."], "unverified_guesses": ["..."] },
    "devils_advocate": { "verdict": "...", "key_points": ["..."], "challenge_score": 0-100, "stated_evidence": ["..."], "unverified_guesses": ["..."], "alternative_solutions": ["..."], "kill_condition": "..." }
  },
  "blueprint": {
    "sharpened_problem_statement": "...",
    "conflicting_assumptions": [{ "topic": "...", "positions": "...", "resolution_question": "..." }],
    "evidence_vs_guesses": { "evidence": ["..."], "guesses": ["..."] },
    "riskiest_hypothesis": { "statement": "...", "dimension": "DESIRABILITY|VIABILITY|FEASIBILITY", "confidence_score": 0-100, "why_riskiest": "..." },
    "validation_experiment": { "title": "...", "hypothesis_tested": "...", "method": "...", "steps": ["..."], "success_threshold": "...", "kill_signal": "...", "timebox": "..." },
    "assumptions_matrix": [{ "id": "a1", "dimension": "DESIRABILITY|VIABILITY|FEASIBILITY", "assumption_statement": "...", "confidence_assessment": { "confidence_score": 0-100, "qualitative_label": "LOW|MODERATE|HIGH", "contributing_factors": ["..."] } }],
    "prioritized_roadmap": [{ "sequence_number": 1, "target_assumptions": ["a1"], "mitigation_action": "...", "test_metrics": "..." }],
    "immediate_next_step": { "action_item": "...", "objective": "..." },
    "scenarios": {
      "optimistic": { "probability": 0.2, "headline": "...", "key_conditions": ["..."], "impact_score": 8, "estimated_timeline": "Qualitative sketch" },
      "neutral": { "probability": 0.55, "headline": "...", "key_conditions": ["..."], "impact_score": 5, "estimated_timeline": "Qualitative sketch" },
      "pessimistic": { "probability": 0.25, "headline": "...", "key_conditions": ["..."], "impact_score": 2, "estimated_timeline": "Qualitative sketch" }
    }
  }
}

Startup Idea:
${ideaText}

Founder Clarifying Q&A:
${qaText}`;

        const result = await engine.runTurn(prompt);
        const parsed = extractJsonObject(result?.text);
        if (!parsed || (!parsed.debate && !parsed.blueprint)) {
          throw new Error(
            "The multi-agent network returned text that could not be parsed as the structured debate JSON. Check the Agent Console trace for details."
          );
        }

        const debate = {
          strategist: normalizeAgentOutput("strategist", parsed.debate?.strategist),
          risk_analyst: normalizeAgentOutput("risk_analyst", parsed.debate?.risk_analyst),
          devils_advocate: normalizeAgentOutput("devils_advocate", parsed.debate?.devils_advocate),
        };
        const blueprint = normalizeBlueprint(parsed.blueprint || parsed, debate);

        return {
          debate,
          blueprint,
          executionMode: "LIVE_RUNTIME",
          executionMeta: {
            router: engine.top?.llm?.baseUrl || "browser",
            model:
              engine.modelOverride ||
              engine.top?.network?.config?.llm_config?.model_name ||
              "unknown",
            durationMs: Math.round(performance.now() - started),
            agentsCalled: Array.from(agentsCalled),
            toolCalls,
            errors: errorCount,
          },
        };
      } finally {
        traceRef.current?.removeEventListener("event", onTrace);
        setIsRunning(false);
        refreshEngineMeta();
      }
    },
    [ensureLiveReady, refreshEngineMeta]
  );

  const commitPlanViaRuntime = useCallback(
    async ({ planTitle, notes = "" }) => {
      const page = globalThis.__FIRSTMOVE_PAGE__;
      if (!page) {
        throw new Error("Workspace controller is not ready.");
      }
      const engine = engineRef.current;
      const expectedVersion = stateRef.current.planVersion;
      const check = page.checkCommitPlan({ planTitle, notes, expectedVersion });
      if (!check.ok) {
        throw new Error(check.reason);
      }

      if (engine?.actions) {
        const scope = { base: engine.top.base, network: engine.top.network.name };
        const entry = engine.actions
          .catalog(scope)
          .find((a) => a.name === "commit_validation_plan");
        if (entry) {
          const plan = engine.actions.prepare({
            kind: "action",
            action: entry.ref,
            arguments: { planTitle, notes, expectedVersion },
          });
          const receipts = await engine.actions.execute(
            plan,
            engine.onActionConfirm,
            `fm-commit-${Date.now()}`
          );
          if (!receipts) {
            return { cancelled: true };
          }
          return { cancelled: false, receipts };
        }
      }

      // Direct confirmation fallback if runtime is not booted yet
      const ok = await openCommitDialog({
        ...COMMIT_DIALOG_COPY,
        details: {
          "Snapshot Title": planTitle,
          Idea: check.ideaPreview,
          "Plan Version": check.planVersion,
          "Riskiest Hypothesis": check.riskiest,
          Notes: notes || "None",
        },
        exact: `commit_validation_plan (${window.location.origin}, irreversible)\n${JSON.stringify({ planTitle, notes, expectedVersion }, null, 2)}`,
      });
      if (!ok) return { cancelled: true };
      const res = page.commitValidationPlan({ planTitle, notes, expectedVersion });
      return { cancelled: false, result: res };
    },
    []
  );

  const value = {
    mountRef,
    ready,
    bootError,
    needsKey,
    activeModel,
    activeRouter,
    isRunning,
    liveEvents,
    consoleOpen,
    setConsoleOpen,
    openConsole: () => setConsoleOpen(true),
    closeConsole: () => setConsoleOpen(false),
    toggleConsole: () => setConsoleOpen((v) => !v),
    runClarifyInBrowser,
    runDebateInBrowser,
    commitPlanViaRuntime,
    refreshEngineMeta,
  };

  return (
    <AgentRuntimeContext.Provider value={value}>
      {children}
    </AgentRuntimeContext.Provider>
  );
}

export function useAgentRuntime() {
  return useContext(AgentRuntimeContext);
}
