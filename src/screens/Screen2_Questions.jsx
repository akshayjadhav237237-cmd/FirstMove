import React, { useState } from "react";
import { useSession } from "../context/SessionContext";
import { useAgentRuntime } from "../context/AgentRuntimeContext";
import { getMockAnalyze } from "../utils/mockData";
import { QuestionSkeleton } from "../components/SkeletonLoader";
import { PanelGroup, Panel, PanelResizeHandle } from "react-resizable-panels";

const AGENTS = [
  {
    key: "firstmove_strategist",
    initials: "FM",
    name: "FirstMove Synthesizer",
    role: "FRONT_AGENT_ORCHESTRATOR",
    bgCls: "bg-emerald-900/40 border-emerald-500/30 text-emerald-300",
    barBg: "bg-[#10B981]",
  },
  {
    key: "lead_strategist",
    initials: "LS",
    name: "Lead Strategist",
    role: "OPPORTUNITY_ANALYSIS",
    bgCls: "bg-indigo-900/40 border-indigo-500/30 text-indigo-400",
    barBg: "bg-[#6366F1]",
  },
  {
    key: "risk_analyst",
    initials: "RA",
    name: "Risk Analyst",
    role: "DVF_THREAT_ASSESSMENT",
    bgCls: "bg-rose-900/40 border-rose-500/30 text-rose-400",
    barBg: "bg-[#F43F5E]",
  },
  {
    key: "devils_advocate",
    initials: "DA",
    name: "Devil's Advocate",
    role: "ADVERSARIAL_CHALLENGE",
    bgCls: "bg-orange-900/40 border-orange-500/30 text-orange-400",
    barBg: "bg-[#F97316]",
  },
];

export default function Screen2_Questions({ isLoading }) {
  const { state, dispatch } = useSession();
  const { needsKey, liveEvents, runDebateInBrowser, openConsole } = useAgentRuntime();
  const [answers, setAnswers] = useState(state.userAnswers || {});

  const allAnswered =
    state.socraticQuestions.length > 0 &&
    state.socraticQuestions.every((q) => (answers[q.id] || "").trim().length > 0);

  const buildQa = () =>
    state.socraticQuestions.map((q) => ({
      question_text: q.question_text,
      answer: answers[q.id] || "",
    }));

  const handleSubmit = async () => {
    if (!allAnswered || isLoading) return;
    const qa = buildQa();
    dispatch({ type: "SUBMIT_ANSWERS", payload: answers });
    try {
      const result = await runDebateInBrowser(state.rawIdea, qa);
      dispatch({
        type: "ANALYSIS_COMPLETE",
        payload: {
          debate: result.debate,
          blueprint: result.blueprint,
          executionMode: result.executionMode,
          executionMeta: result.executionMeta,
        },
      });
    } catch (err) {
      dispatch({
        type: "SET_ERROR",
        payload: err.message || "Multi-agent browser execution failed.",
      });
    }
  };

  const handleSimulatedDebate = () => {
    if (!allAnswered || isLoading) return;
    const qa = buildQa();
    dispatch({ type: "SUBMIT_ANSWERS", payload: answers });
    const mock = getMockAnalyze(state.rawIdea, qa);
    dispatch({
      type: "ANALYSIS_COMPLETE",
      payload: {
        debate: mock.debate,
        blueprint: mock.blueprint,
        executionMode: "SIMULATED_DEMO",
        executionMeta: {
          router: "none (simulated local demo)",
          model: "demo-fixture",
          durationMs: 0,
          agentsCalled: [],
          toolCalls: 0,
          errors: 0,
        },
      },
    });
  };

  const getAgentStatus = (agentKey) => {
    if (!isLoading) return "STANDBY · READY";
    const matching = liveEvents.filter((ev) => ev.agent === agentKey);
    const last = matching[matching.length - 1];
    if (!last) return "QUEUED...";
    if (last.status === "error") return `ERROR: ${last.summary}`;
    if (last.phase === "end") return `DONE (${last.durationMs ?? "?"} ms)`;
    return last.summary || "RUNNING...";
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#080C14] flex">
      <style>{`
        @keyframes slide-indicator {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .animate-slide {
          animation: slide-indicator 2.4s linear infinite;
        }
      `}</style>

      <PanelGroup direction="horizontal" className="h-full w-full">
        {/* LEFT PANEL: 40% */}
        <Panel defaultSize={40} minSize={30} maxSize={50}>
          <div className="h-full flex flex-col bg-[#080C14] border-r border-white/[0.06] overflow-hidden relative">
            <div className="px-8 pt-8 pb-5 flex-shrink-0 select-none relative">
              <div className="flex items-center justify-between mb-5">
                <button
                  onClick={() => dispatch({ type: "RESET" })}
                  className="text-[#94A3B8] hover:text-[#6366F1] text-xs font-semibold flex items-center gap-1 uppercase transition-colors"
                >
                  &lt; Back
                </button>
                <button
                  type="button"
                  onClick={openConsole}
                  className="text-[11px] font-mono text-indigo-300 hover:text-white border border-indigo-500/30 bg-indigo-500/10 rounded-lg px-2.5 py-1"
                >
                  ⚙ AI Console
                </button>
              </div>

              {state.executionMode === "SIMULATED_DEMO" && (
                <div className="mb-3 px-3 py-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-200 text-[10px] font-mono uppercase tracking-wider">
                  SIMULATED DEMO QUESTIONS — NOT LIVE AI
                </div>
              )}

              <div className="text-[64px] font-bold text-[#111827] leading-none mb-1 select-none pointer-events-none">
                02
              </div>
              <h1 className="text-xl font-bold text-[#F1F5F9] leading-tight">
                Answer these questions.
              </h1>
              <p className="text-[#94A3B8] text-sm mt-1">
                Your answers become explicit evidence for the 4-agent debate.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto px-8 pb-44">
              {isLoading ? (
                <div className="space-y-4">
                  <p className="text-indigo-300 text-xs font-mono uppercase tracking-widest animate-pulse">
                    EXECUTING_NEURO_SAN_NETWORK...
                  </p>
                  <QuestionSkeleton />
                </div>
              ) : (
                state.socraticQuestions.map((q, i) => (
                  <div key={q.id} className="flex flex-col mb-7">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="bg-[#6366F1]/10 text-[#6366F1] text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                        Q{i + 1}
                      </span>
                      <span className="text-[10px] font-mono text-[#64748B] uppercase">
                        {q.target_variable}
                      </span>
                    </div>
                    <h2 className="text-[#F1F5F9] font-semibold text-sm leading-relaxed mb-1">
                      {q.question_text}
                    </h2>
                    <p className="text-[#94A3B8] text-xs italic mb-3">
                      {q.contextual_rationale}
                    </p>
                    <textarea
                      value={answers[q.id] || ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Share what you actually know (or state 'unknown' honestly)..."
                      className="w-full bg-[#111827] border border-white/[0.07] rounded-xl p-3 text-sm text-white placeholder-[#94A3B8]/40 min-h-[72px] resize-none outline-none focus:border-[#6366F1] transition-colors leading-relaxed"
                    />
                  </div>
                ))
              )}
            </div>

            <div className="absolute bottom-0 left-0 right-0 bg-[#080C14]/95 backdrop-blur-md px-8 py-5 border-t border-white/[0.06] z-10 space-y-2">
              {state.error && (
                <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-3 text-red-300 text-xs font-mono space-y-2">
                  <div>ERROR: {state.error}</div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={openConsole}
                      className="px-2 py-1 rounded bg-indigo-600 text-white text-[11px] font-sans font-semibold"
                    >
                      AI Settings
                    </button>
                    <button
                      type="button"
                      onClick={handleSimulatedDebate}
                      className="px-2 py-1 rounded border border-amber-400/40 text-amber-200 text-[11px] font-sans font-semibold"
                    >
                      Run Simulated Demo
                    </button>
                  </div>
                </div>
              )}

              <button
                onClick={handleSubmit}
                disabled={!allAnswered || isLoading}
                className="w-full h-12 bg-[#6366F1] hover:bg-[#4F46E5] text-white text-sm font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>RUNNING 4-AGENT DEBATE...</span>
                  </>
                ) : (
                  "Launch Live Browser Debate →"
                )}
              </button>

              {!isLoading && (
                <button
                  type="button"
                  onClick={handleSimulatedDebate}
                  disabled={!allAnswered}
                  className="w-full py-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 disabled:opacity-35 transition-colors"
                >
                  {needsKey
                    ? "Preview with Simulated Demo Data (Not Live AI)"
                    : "Or run Simulated Demo (skips LLM key)"}
                </button>
              )}
            </div>
          </div>
        </Panel>

        <PanelResizeHandle className="w-[1px] bg-white/[0.06] hover:bg-[#6366F1]/50 hover:w-1 transition-all cursor-col-resize z-30" />

        {/* RIGHT PANEL: 60% Live Agent Telemetry */}
        <Panel defaultSize={60}>
          <div className="h-full bg-[#080C14] px-8 pt-8 overflow-y-auto pb-16 flex flex-col">
            <div className="flex items-center justify-between mb-6 select-none">
              <div className="text-xs uppercase tracking-widest text-[#94A3B8] font-semibold">
                {isLoading ? "Live Browser Execution" : "Agent Network Standing By"}
              </div>
              <div className="text-[11px] font-mono text-[#64748B]">
                network: firstmove · max_steps: 14
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {AGENTS.map((agent) => {
                const status = getAgentStatus(agent.key);
                const isActive = isLoading && !status.startsWith("DONE") && !status.startsWith("QUEUED");
                return (
                  <div
                    key={agent.key}
                    className={`rounded-2xl border p-4 transition-colors ${
                      isActive
                        ? "bg-[#0D1220] border-indigo-500/40"
                        : "bg-[#0D1220]/70 border-white/[0.07]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl border flex items-center justify-center flex-shrink-0 font-bold text-xs ${agent.bgCls}`}
                      >
                        {agent.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[#F1F5F9] font-semibold text-sm leading-tight">
                          {agent.name}
                        </h3>
                        <div className="text-[#64748B] text-[10px] font-mono uppercase tracking-wider mt-0.5 mb-2">
                          {agent.role}
                        </div>
                        {isLoading && isActive && (
                          <div className="w-full bg-[#111827] rounded-full h-1 overflow-hidden relative mb-2">
                            <div
                              className={`h-full animate-slide ${agent.barBg}`}
                              style={{ width: "60%" }}
                            />
                          </div>
                        )}
                        <div className="text-[11px] font-mono text-[#94A3B8] truncate">
                          {status}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Real-time redacted execution stream */}
            <div className="bg-[#0D1220] border border-white/[0.07] rounded-2xl p-4 flex-1 min-h-[200px] flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#94A3B8]">
                  TraceBus Stream (Secrets Redacted)
                </span>
                <span className="text-[10px] font-mono text-[#64748B]">
                  {liveEvents.length} events
                </span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1.5 font-mono text-[11px]">
                {liveEvents.length === 0 ? (
                  <p className="text-[#64748B] leading-relaxed">
                    Launch the debate to inspect real in-browser agent delegations, LLM router calls, tool calls, errors, and timings here.
                  </p>
                ) : (
                  liveEvents.slice(-30).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-start gap-2 border-b border-white/[0.04] pb-1.5"
                    >
                      <span className="text-[#475569] shrink-0">{ev.ts}</span>
                      <span
                        className={`shrink-0 uppercase ${
                          ev.status === "error"
                            ? "text-rose-400"
                            : ev.kind === "agent"
                            ? "text-emerald-400"
                            : ev.kind === "tool"
                            ? "text-indigo-400"
                            : "text-slate-400"
                        }`}
                      >
                        [{ev.kind}]
                      </span>
                      <span className="text-[#CBD5E1] break-words">{ev.summary}</span>
                      {ev.durationMs !== null && (
                        <span className="ml-auto text-[#64748B] shrink-0">
                          {ev.durationMs}ms
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </Panel>
      </PanelGroup>
    </div>
  );
}
