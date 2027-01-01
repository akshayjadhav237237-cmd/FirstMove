import React, { useState } from "react";
import { useSession } from "../context/SessionContext";
import { useAgentRuntime } from "../context/AgentRuntimeContext";
import { buildMarkdownReport } from "../utils/synthesisParser";

function getMomTestQuestion(dim, statement) {
  const s = (statement || "").toLowerCase();
  if (s.includes("landlord")) {
    if (dim === "DESIRABILITY") return "Talk to 3 landlords. Ask: 'How did you find your last remote tenant? Walk me through the process from listing to contract.'";
    if (dim === "VIABILITY") return "Talk to 3 landlords. Ask: 'What tools or packages do you currently pay for to list or manage your properties? What does it cost?'";
    return "Film a quick video of your own room under 3 lighting conditions. Ask: 'Is this quality clear enough to make a rental decision?'";
  }
  if (s.includes("student") || s.includes("internship")) {
    if (dim === "DESIRABILITY") return "Talk to 3 students. Ask: 'How do you keep track of your internship applications today? What happened the last time you missed a deadline?'";
    if (dim === "VIABILITY") return "Talk to 3 students. Ask: 'What productivity tools do you pay for yourself? What would make this tool worth paying for?'";
    return "Build a single-page tracker in Notion/Sheets. Send it to 5 students and observe if they use it for their active listings.";
  }

  if (dim === "DESIRABILITY") {
    return `Talk to 3 target users. Ask: "Walk me through the last time you faced this problem. What did you do to solve it? (Do not mention your idea)."`;
  }
  if (dim === "VIABILITY") {
    return `Talk to 3 target users. Ask: "What are you currently spending (in time or money) to deal with this? What makes that cost acceptable or unacceptable?"`;
  }
  return `Run a manual test (Concierge or Wizard of Oz) for one user. Ask: "Did the manual workflow solve your core problem?"`;
}

const AGENTS = [
  {
    key: "strategist",
    initials: "LS",
    name: "Lead Strategist",
    role: "MARKET_OPPORTUNITY",
    color: "#6366F1",
    barBg: "bg-[#6366F1]",
    circleBg: "bg-[#6366F1]/15 text-[#6366F1]",
    roleColor: "text-[#6366F1]",
    scoreKey: "opportunity_score",
  },
  {
    key: "risk_analyst",
    initials: "RA",
    name: "Risk Analyst",
    role: "DVF_THREAT_ASSESSMENT",
    color: "#F43F5E",
    barBg: "bg-[#F43F5E]",
    circleBg: "bg-[#F43F5E]/15 text-[#F43F5E]",
    roleColor: "text-[#F43F5E]",
    scoreKey: "risk_score",
  },
  {
    key: "devils_advocate",
    initials: "DA",
    name: "Devil's Advocate",
    role: "ALTERNATIVE_SOLUTIONS",
    color: "#F97316",
    barBg: "bg-[#F97316]",
    circleBg: "bg-[#F97316]/15 text-[#F97316]",
    roleColor: "text-[#F97316]",
    scoreKey: "challenge_score",
  },
];

function AgentDebateCard({ agent, debateData }) {
  const score = debateData?.[agent.scoreKey] ?? 0;
  const verdict = debateData?.verdict || "No verdict returned by this agent.";
  const keyPoints = debateData?.key_points || [];
  const alternatives = debateData?.alternative_solutions || [];

  return (
    <div className="bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-6 relative overflow-hidden flex flex-col h-full min-h-0">
      <div className={`absolute top-0 left-0 right-0 h-[3px] ${agent.barBg}`} />
      <div className="pt-3 flex flex-col flex-1 min-h-0">
        <div className="flex justify-between items-center mb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${agent.circleBg}`}>
            {agent.initials}
          </div>
          <div className="text-xs font-mono bg-white/5 rounded-full px-2.5 py-1 text-[#94A3B8]">
            {score}/100
          </div>
        </div>

        <h4 className="text-[#F1F5F9] font-bold text-[15px] leading-none mb-1 uppercase">
          {agent.name}
        </h4>
        <span className={`text-[11px] uppercase tracking-wider font-semibold mb-4 font-mono ${agent.roleColor}`}>
          {agent.role}
        </span>

        <p className="text-[13px] text-[#CBD5E1] leading-[1.7] flex-1 mb-4">
          {verdict}
        </p>

        <div className="pt-3 border-t border-white/[0.06] space-y-2 flex-shrink-0">
          {keyPoints.map((pt, i) => (
            <div key={i} className="flex gap-2 items-start">
              <span className="text-xs font-bold shrink-0" style={{ color: agent.color }}>
                ▸
              </span>
              <p className="text-[#94A3B8] text-xs leading-relaxed">{pt}</p>
            </div>
          ))}
        </div>

        {alternatives.length > 0 && (
          <div className="mt-3 pt-3 border-t border-white/[0.06]">
            <div className="text-[10px] font-mono text-orange-300 uppercase mb-1.5">
              Alternative Solutions / Workarounds
            </div>
            <ul className="space-y-1 text-[11.5px] text-[#94A3B8]">
              {alternatives.map((alt, idx) => (
                <li key={idx}>• {alt}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Screen3_Workspace() {
  const { state, dispatch } = useSession();
  const { openConsole, commitPlanViaRuntime } = useAgentRuntime();
  const {
    rawIdea,
    debate,
    blueprint,
    executionMode,
    executionMeta,
    executionTrace,
    committedPlans,
    latestReceiptId,
    planVersion,
  } = state;

  const [expanded, setExpanded] = useState({});
  const [traceOpen, setTraceOpen] = useState(false);
  const [commitStatus, setCommitStatus] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!blueprint || !debate) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#080C14] font-sans">
        <div className="text-center space-y-4">
          <p className="text-[#94A3B8] text-sm font-mono tracking-wider uppercase">NO_WORKSPACE_DATA</p>
          <button
            onClick={() => dispatch({ type: "RESET" })}
            className="w-48 h-10 bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-bold rounded-lg uppercase transition-colors"
          >
            Restart Setup
          </button>
        </div>
      </div>
    );
  }

  const isLive = executionMode === "LIVE_RUNTIME";
  const toggleExpand = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const origin = typeof window !== "undefined" ? window.location.origin : "https://firstmove-agentic.vercel.app";
  const networkUrl = `${origin}/firstmove`;
  const manifestUrl = `${origin}/agent-manifest.json`;

  const handleCopyNetworkUrl = async () => {
    try {
      await navigator.clipboard.writeText(networkUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {}
  };

  const handleCommitPlan = async () => {
    setCommitStatus(null);
    try {
      const title = (rawIdea || "FirstMove Validation Brief").slice(0, 60);
      const outcome = await commitPlanViaRuntime({
        planTitle: title,
        notes: isLive
          ? `Validated via live browser runtime (${executionMeta?.model || "unknown"}).`
          : "Snapshot from explicitly labeled Simulated Demo mode.",
      });
      if (outcome.cancelled) {
        setCommitStatus({ kind: "info", text: "Cancelled — nothing was locked." });
      } else {
        setCommitStatus({
          kind: "ok",
          text: "Validation snapshot locked in your browser session. Private receipt delivered via sly_data.",
        });
      }
    } catch (err) {
      setCommitStatus({ kind: "err", text: err.message || "Failed to commit snapshot." });
    }
  };

  const handleExportMarkdown = () => {
    const md = buildMarkdownReport({
      rawIdea,
      debate,
      blueprint,
      executionMode,
      executionMeta,
      latestReceiptId,
    });
    downloadFile("firstmove-validation-brief.md", md, "text/markdown");
  };

  const handleExportJson = () => {
    const payload = {
      schema: "firstmove-validation-brief/v1",
      executionMode,
      executionMeta,
      planVersion,
      rawIdea,
      debate,
      blueprint,
      note: "No secrets or private sly_data receipts are included in exported JSON unless separately copied by the user.",
    };
    downloadFile("firstmove-validation-brief.json", JSON.stringify(payload, null, 2), "application/json");
  };

  const scenarios = blueprint?.scenarios || {};
  const SCENARIO_TYPES = [
    {
      key: "optimistic",
      label: "Optimistic",
      bgCls: "bg-emerald-950/40 border border-emerald-500/20",
      textColor: "text-[#10B981]",
      barColor: "bg-[#10B981]",
      data: scenarios.optimistic || {},
    },
    {
      key: "neutral",
      label: "Neutral",
      bgCls: "bg-slate-800/40 border border-slate-600/20",
      textColor: "text-[#94A3B8]",
      barColor: "bg-[#64748B]",
      data: scenarios.neutral || {},
    },
    {
      key: "pessimistic",
      label: "Risk Path",
      bgCls: "bg-red-950/40 border border-red-500/20",
      textColor: "text-[#EF4444]",
      barColor: "bg-[#EF4444]",
      data: scenarios.pessimistic || {},
    },
  ];

  const conflicts = blueprint.conflicting_assumptions || [];
  const evidenceList = blueprint.evidence_vs_guesses?.evidence || [];
  const guessList = blueprint.evidence_vs_guesses?.guesses || [];
  const riskiest = blueprint.riskiest_hypothesis || {};
  const experiment = blueprint.validation_experiment || {};

  return (
    <div className="h-screen w-screen flex flex-col bg-[#080C14] overflow-hidden font-sans">
      {/* HEADER BAR */}
      <header className="h-12 border-b border-white/[0.06] bg-[#080C14] px-6 flex items-center justify-between flex-shrink-0 z-20 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="px-2 py-0.5 bg-[#6366F1] text-white rounded font-bold text-xs uppercase tracking-tight">
            FM
          </div>
          <div className="text-xs text-[#94A3B8] font-mono hidden sm:flex items-center gap-2">
            <span>FirstMove</span>
            <span className="text-[#475569]">/</span>
            <span className="text-white">Workspace</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider font-bold border ${
              isLive
                ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                : "border-amber-500/40 bg-amber-500/15 text-amber-200"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
            {isLive ? "LIVE BROWSER RUNTIME" : "SIMULATED DEMO"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openConsole}
            className="px-3 py-1.5 border border-indigo-500/35 bg-indigo-500/10 hover:bg-indigo-500/20 text-xs text-indigo-200 rounded-lg transition-colors font-semibold"
          >
            ⚙ Agent Console
          </button>
          <button
            onClick={() => dispatch({ type: "RESET" })}
            className="px-3 py-1.5 border border-white/10 hover:border-[#6366F1]/50 hover:bg-white/5 text-xs text-[#94A3B8] hover:text-[#F1F5F9] rounded-lg transition-colors font-semibold uppercase tracking-wider"
          >
            New Analysis
          </button>
        </div>
      </header>

      {/* SCROLLABLE WORKSPACE CONTAINER */}
      <main className="w-full h-[calc(100vh-48px)] overflow-y-auto bg-[#080C14]">
        <div className="max-w-7xl mx-auto p-6 flex flex-col gap-6 pb-16">
          {/* HONEST EXECUTION BANNER */}
          {!isLive ? (
            <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-amber-100 leading-relaxed">
                <strong className="font-mono uppercase tracking-wider mr-2 text-amber-300">
                  Simulated Demo Data:
                </strong>
                This result uses local illustrative fixtures — it is <strong>not</strong> live LLM output or proof of browser-runtime execution.
                Connect Otari, OpenRouter, or your own key in the Agent Console to execute the real 4-agent Neuro SAN network in your browser.
              </div>
              <button
                type="button"
                onClick={openConsole}
                className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition-colors shrink-0"
              >
                Connect Live Key →
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-emerald-200">
              <div>
                <strong>IN-BROWSER EXECUTION VERIFIED:</strong>{" "}
                model={executionMeta?.model || "configured"} · router={executionMeta?.router || "browser"} ·{" "}
                {executionMeta?.durationMs ? `${executionMeta.durationMs}ms · ` : ""}
                {executionMeta?.agentsCalled?.length ?? 1} agents · {executionMeta?.toolCalls ?? 0} tool calls
                {executionMeta?.errors ? ` · ${executionMeta.errors} errors` : ""}
              </div>
              <button
                type="button"
                onClick={() => setTraceOpen((v) => !v)}
                className="underline underline-offset-4 text-emerald-300 hover:text-white"
              >
                {traceOpen ? "Hide Trace" : "Inspect Trace"}
              </button>
            </div>
          )}

          {/* SECTION 1: PROBLEM STATEMENT + FIRSTMOVE */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-8 flex flex-col">
              <div className="text-xs uppercase tracking-widest text-[#94A3B8] mb-3 font-semibold font-mono">
                SHARPENED PROBLEM STATEMENT
              </div>
              <p className="text-[22px] font-bold text-[#F1F5F9] leading-[1.45] tracking-tight">
                {blueprint.sharpened_problem_statement || "No problem statement calculated."}
              </p>
              <div className="mt-4 pt-4 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCommitPlan}
                  className="px-3.5 py-2 rounded-xl bg-[#6366F1] hover:bg-[#4F46E5] text-white text-xs font-semibold transition-colors"
                >
                  Lock Validation Snapshot (Confirms First)
                </button>
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="px-3 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs text-[#CBD5E1] font-medium"
                >
                  Export Markdown
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-3 py-2 rounded-xl border border-white/15 hover:bg-white/5 text-xs text-[#CBD5E1] font-medium"
                >
                  Export JSON
                </button>
                {latestReceiptId && (
                  <span className="ml-auto text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1">
                    Private receipt (sly_data): {latestReceiptId}
                  </span>
                )}
              </div>
              {commitStatus && (
                <div
                  className={`mt-3 text-xs font-mono px-3 py-2 rounded-lg border ${
                    commitStatus.kind === "ok"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                      : commitStatus.kind === "err"
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-300"
                      : "bg-slate-800/60 border-white/10 text-slate-300"
                  }`}
                >
                  {commitStatus.text}
                </div>
              )}
            </div>

            <div
              className="lg:col-span-1 border rounded-[20px] p-[28px] flex flex-col justify-between"
              style={{
                background: "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))",
                borderColor: "rgba(99,102,241,0.3)",
              }}
            >
              <div>
                <div className="text-xs uppercase tracking-widest text-[#818CF8] mb-3 font-semibold font-mono">
                  YOUR FIRSTMOVE
                </div>
                <h4 className="text-[#F1F5F9] font-bold text-[15px] leading-[1.55] mb-2">
                  {blueprint.immediate_next_step?.action_item || "Validate core value premise first."}
                </h4>
                <p className="text-[#CBD5E1] text-sm leading-relaxed">
                  {blueprint.immediate_next_step?.objective}
                </p>
              </div>
              <div className="text-[#94A3B8] text-[10px] font-mono italic border-t border-white/[0.06] pt-3 mt-4">
                No fabricated market statistics. All insights are qualitative hypotheses for human decision-making.
              </div>
            </div>
          </div>

          {/* SECTION 2: THREE SPECIALIST AGENT CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {AGENTS.map((agent) => (
              <div key={agent.key} className="flex flex-col">
                <AgentDebateCard agent={agent} debateData={debate?.[agent.key]} />
              </div>
            ))}
          </div>

          {/* SECTION 3 (NEW): SYNTHESIS — RISKIEST HYPOTHESIS + EXPERIMENT + CONFLICTS + EVIDENCE VS GUESSES */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Riskiest Hypothesis & Practical Validation Experiment */}
            <div className="bg-[#0D1220] border border-rose-500/25 rounded-[20px] p-6 flex flex-col gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] uppercase tracking-widest text-rose-400 font-semibold font-mono">
                    RISKIEST HYPOTHESIS
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                    {riskiest.dimension || "DESIRABILITY"} · {riskiest.confidence_score ?? 0}% CONFIDENCE
                  </span>
                </div>
                <p className="text-[#F1F5F9] font-semibold text-sm leading-relaxed">
                  {riskiest.statement}
                </p>
                <p className="text-[#94A3B8] text-xs mt-1.5 leading-relaxed">
                  {riskiest.why_riskiest}
                </p>
              </div>

              <div className="bg-[#111827] border border-indigo-500/25 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-300 font-bold">
                    PRACTICAL VALIDATION EXPERIMENT
                  </span>
                  <span className="text-[10px] font-mono text-indigo-200">
                    ⏱ {experiment.timebox || "48–72 hours"}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#F1F5F9]">{experiment.title}</div>
                <div className="text-xs text-[#94A3B8]">
                  <strong className="text-[#CBD5E1]">Method:</strong> {experiment.method}
                </div>
                {(experiment.steps || []).length > 0 && (
                  <ol className="list-decimal list-inside space-y-1 text-xs text-[#CBD5E1]">
                    {experiment.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/[0.06] text-xs">
                  <div className="bg-emerald-950/35 border border-emerald-500/20 rounded-lg p-2.5">
                    <div className="text-[10px] font-mono text-emerald-300 uppercase mb-0.5">Pass Signal</div>
                    <div className="text-[#CBD5E1]">{experiment.success_threshold}</div>
                  </div>
                  <div className="bg-rose-950/35 border border-rose-500/20 rounded-lg p-2.5">
                    <div className="text-[10px] font-mono text-rose-300 uppercase mb-0.5">Kill / Pivot Signal</div>
                    <div className="text-[#CBD5E1]">{experiment.kill_signal}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Conflicting Assumptions + Evidence vs Guesses */}
            <div className="bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-6 flex flex-col gap-5">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-amber-300 mb-3 font-semibold font-mono">
                  CONFLICTING ASSUMPTIONS ACROSS AGENTS
                </div>
                {conflicts.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">No direct cross-agent conflict entries were returned.</p>
                ) : (
                  <div className="space-y-3">
                    {conflicts.map((c, idx) => (
                      <div key={idx} className="bg-[#111827] border border-amber-500/20 rounded-xl p-3">
                        <div className="text-xs font-bold text-amber-200 mb-1">{c.topic}</div>
                        <p className="text-xs text-[#CBD5E1] leading-relaxed">{c.positions}</p>
                        {c.resolution_question && (
                          <div className="text-[11px] font-mono text-indigo-300 mt-1.5">
                            TEST: {c.resolution_question}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.06]">
                <div className="bg-emerald-950/25 border border-emerald-500/20 rounded-xl p-3.5">
                  <div className="text-[10px] font-mono uppercase text-emerald-300 mb-2 font-bold">
                    Evidence (User-Stated)
                  </div>
                  {evidenceList.length === 0 ? (
                    <p className="text-xs text-[#94A3B8]">None provided yet.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#CBD5E1]">
                      {evidenceList.map((e, i) => (
                        <li key={i}>✓ {e}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="bg-slate-900/60 border border-white/10 rounded-xl p-3.5">
                  <div className="text-[10px] font-mono uppercase text-amber-300 mb-2 font-bold">
                    Unverified Guesses
                  </div>
                  {guessList.length === 0 ? (
                    <p className="text-xs text-[#94A3B8]">All assumptions need verification.</p>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#CBD5E1]">
                      {guessList.map((g, i) => (
                        <li key={i}>? {g}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="text-[11px] font-mono text-[#64748B]">
                {blueprint.evidence_vs_guesses?.disclaimer ||
                  "No external market statistics or citations were fabricated."}
              </div>
            </div>
          </div>

          {/* SECTION 4: ASSUMPTIONS + ROADMAP + SCENARIOS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Assumptions Card */}
            <div className="bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-[20px_22px] min-h-[300px] flex flex-col">
              <div className="text-[10px] uppercase tracking-widest text-[#94A3B8] mb-4 font-semibold font-mono">
                DVF ASSUMPTIONS MATRIX
              </div>
              <div className="flex-1">
                {(blueprint.assumptions_matrix || []).map((asm, idx) => {
                  const isExpanded = expanded[asm.id];
                  const dim = (asm.dimension || "DESIRABILITY").toUpperCase();
                  const badgeColor =
                    dim === "DESIRABILITY"
                      ? "bg-[#6366F1]/10 text-[#818CF8]"
                      : dim === "VIABILITY"
                      ? "bg-[#10B981]/10 text-[#34D399]"
                      : "bg-[#F97316]/10 text-[#FB923C]";
                  return (
                    <div key={asm.id || idx} className="mb-[14px] pb-[14px] border-b border-white/[0.05] last:border-b-0 last:pb-0">
                      <div className="flex justify-between items-center gap-2">
                        <span className={`rounded-full text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider ${badgeColor}`}>
                          {dim}
                        </span>
                        <span className="text-xs font-mono text-[#94A3B8]">
                          {asm.confidence_assessment?.confidence_score}%
                        </span>
                      </div>
                      <p className="text-[#CBD5E1] text-[12px] leading-[1.65] mt-2 font-medium">
                        {asm.assumption_statement}
                      </p>
                      <button
                        onClick={() => toggleExpand(asm.id)}
                        className="text-xs text-[#818CF8] hover:underline cursor-pointer mt-2 block w-max"
                      >
                        {isExpanded ? "Collapse Analysis ↑" : "Expand Analysis ↓"}
                      </button>
                      {isExpanded && (
                        <div className="mt-3 space-y-2">
                          <div className="bg-[#111827] rounded-lg p-3 text-[11px] font-mono text-[#94A3B8] border border-white/[0.05] space-y-1">
                            <div className="text-[#94A3B8] text-[10px] mb-1 font-bold">// RISK FACTORS:</div>
                            {(asm.confidence_assessment?.contributing_factors || []).map((f, i) => (
                              <div key={i}>▸ {f}</div>
                            ))}
                          </div>
                          <div className="bg-[#6366F1]/5 border border-[#6366F1]/20 rounded-lg p-3 text-xs text-[#CBD5E1]">
                            <div className="text-[#818CF8] text-[10px] mb-1 font-bold">// VALIDATION METHOD:</div>
                            {getMomTestQuestion(dim, asm.assumption_statement)}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Roadmap Card */}
            <div className="bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-[20px_22px] min-h-[300px] flex flex-col">
              <div className="text-[10px] uppercase tracking-widest text-[#94A3B8] mb-4 font-semibold font-mono">
                SEQUENCED ROADMAP
              </div>
              <div className="flex-1 relative pl-8">
                <div className="absolute left-[16px] top-2 bottom-2 w-[1px] bg-gradient-to-b from-[#6366F1] to-[#6366F1]/10" />
                {(blueprint.prioritized_roadmap || []).map((step, idx) => (
                  <div key={idx} className="relative mb-7 last:mb-0">
                    <div className="absolute -left-[22px] top-1.5 w-3 h-3 rounded-full bg-gradient-to-br from-[#6366F1] to-[#4F46E5] shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
                    <div className="text-[9px] font-mono text-[#818CF8] uppercase mb-1">
                      STEP 0{idx + 1}
                    </div>
                    <div className="text-[#F1F5F9] text-[12px] font-semibold leading-snug">
                      {step.mitigation_action}
                    </div>
                    <div className="text-[#94A3B8] text-[11px] font-mono mt-1">
                      METRIC: {step.test_metrics}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scenarios Card */}
            <div className="bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-[20px_22px] min-h-[300px] flex flex-col">
              <div className="text-[10px] uppercase tracking-widest text-[#94A3B8] mb-4 font-semibold font-mono">
                QUALITATIVE SCENARIOS
              </div>
              <div className="flex-1 space-y-[16px]">
                {SCENARIO_TYPES.map((sc) => {
                  const probability = sc.data.probability ?? 0.33;
                  return (
                    <div key={sc.key} className={`rounded-xl p-[14px_16px] ${sc.bgCls}`}>
                      <div className="flex justify-between items-center mb-1">
                        <span className={`font-semibold text-[13px] ${sc.textColor}`}>
                          {sc.label}
                        </span>
                        <span className="text-xs font-mono text-[#94A3B8]">
                          {Math.round(probability * 100)}% WEIGHT
                        </span>
                      </div>
                      <p className="text-[#CBD5E1] text-[12px] leading-[1.6] mt-1 mb-1 font-medium">
                        {sc.data.headline || "Qualitative scenario sketch"}
                      </p>
                      <div className="w-full h-0.5 bg-white/5 rounded-full mt-2 overflow-hidden">
                        <div className={`h-full ${sc.barColor}`} style={{ width: `${Math.round(probability * 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
                <div className="text-[10px] font-mono text-[#64748B]">
                  Scenario weights are qualitative heuristics, not statistical market forecasts.
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 5: INTEROPERABILITY + COMMITTED LOG + EXECUTION TRACE */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-6 space-y-3">
              <div className="text-[10px] font-mono uppercase tracking-widest text-indigo-300 font-bold">
                OPEN AGENTIC WEB INTEROPERABILITY
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Any standards-compliant agentic website can discover and execute FirstMove&apos;s published 4-agent network in its visitor&apos;s browser after consent. Only the public DVF rubric is shared across the bridge; your idea and credentials never leave this browser.
              </p>
              <div className="bg-[#080C14] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-2 text-xs font-mono">
                <span className="text-indigo-200 truncate">{networkUrl}</span>
                <button
                  type="button"
                  onClick={handleCopyNetworkUrl}
                  className="px-2.5 py-1 rounded bg-indigo-600/80 hover:bg-indigo-500 text-white text-[11px] shrink-0"
                >
                  {copiedUrl ? "Copied!" : "Copy URL"}
                </button>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] font-mono">
                <a href={manifestUrl} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:underline">
                  agent-manifest.json ↗
                </a>
                <a href={`${origin}/firstmove.network.json`} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:underline">
                  firstmove.network.json ↗
                </a>
                <a href={`${origin}/.well-known/agent-card.json`} target="_blank" rel="noopener noreferrer" className="text-sky-300 hover:underline">
                  agent-card.json ↗
                </a>
              </div>
              {committedPlans.length > 0 && (
                <div className="pt-3 border-t border-white/[0.06]">
                  <div className="text-[10px] font-mono text-emerald-300 uppercase mb-2">
                    Locked Snapshots ({committedPlans.length})
                  </div>
                  <div className="space-y-1.5 text-xs text-[#CBD5E1]">
                    {committedPlans.map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white/[0.03] rounded-lg px-3 py-1.5">
                        <span className="truncate">{p.planTitle}</span>
                        <span className="text-[10px] font-mono text-[#64748B] shrink-0 ml-2">
                          {new Date(p.committedAt).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#0D1220] border border-white/[0.07] rounded-[20px] p-6 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#94A3B8] font-bold">
                  EXECUTION TRACE (REDACTED · {executionTrace.length} EVENTS)
                </div>
                <button
                  type="button"
                  onClick={() => setTraceOpen((v) => !v)}
                  className="text-xs text-indigo-300 hover:underline"
                >
                  {traceOpen ? "Collapse" : "Expand"}
                </button>
              </div>
              {!traceOpen ? (
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Expand to inspect real agent delegations, LLM router events, site tool calls, durations, and errors captured during this session. API keys and private sly_data fields are never written to trace logs.
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto bg-[#080C14] border border-white/[0.07] rounded-xl p-3 font-mono text-[11px] space-y-1.5">
                  {executionTrace.length === 0 ? (
                    <div className="text-[#64748B]">
                      {isLive
                        ? "No trace events recorded yet."
                        : "Simulated demo run — zero live browser-runtime agent or tool calls occurred."}
                    </div>
                  ) : (
                    executionTrace.map((ev) => (
                      <div key={ev.id} className="flex items-start gap-2 border-b border-white/[0.04] pb-1">
                        <span className="text-[#475569] shrink-0">{ev.ts}</span>
                        <span
                          className={`shrink-0 ${
                            ev.status === "error"
                              ? "text-rose-400"
                              : ev.kind === "agent"
                              ? "text-emerald-400"
                              : "text-indigo-400"
                          }`}
                        >
                          [{ev.kind}]
                        </span>
                        <span className="text-[#CBD5E1] break-words">{ev.summary}</span>
                        {ev.durationMs !== null && (
                          <span className="ml-auto text-[#64748B] shrink-0">{ev.durationMs}ms</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
