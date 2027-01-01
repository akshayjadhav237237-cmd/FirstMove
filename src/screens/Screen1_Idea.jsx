import React, { useState } from "react";
import { useSession } from "../context/SessionContext";
import { useAgentRuntime } from "../context/AgentRuntimeContext";
import { getMockClarify } from "../utils/mockData";
import { QuestionSkeleton } from "../components/SkeletonLoader";

const CHIPS = [
  "An app that gives affordable 3D tours of rental flats in Pune",
  "A platform to help college students find internships faster",
  "A tool for solo founders to validate startup ideas quickly",
];

export default function Screen1_Idea({ isLoading }) {
  const { state, dispatch } = useSession();
  const {
    ready,
    needsKey,
    activeModel,
    runClarifyInBrowser,
    openConsole,
  } = useAgentRuntime();
  const [idea, setIdea] = useState(state.rawIdea || "");

  const handleSubmit = async () => {
    if (!idea.trim() || isLoading) return;
    const trimmed = idea.trim();
    dispatch({ type: "SUBMIT_IDEA", payload: trimmed });
    try {
      const result = await runClarifyInBrowser(trimmed);
      dispatch({ type: "QUESTIONS_RECEIVED", payload: result });
    } catch (err) {
      dispatch({
        type: "SET_ERROR",
        payload: err.message || "Browser agent runtime failed to generate questions.",
      });
    }
  };

  const handleSimulatedDemo = () => {
    if (!idea.trim() || isLoading) return;
    const trimmed = idea.trim();
    dispatch({ type: "SUBMIT_IDEA", payload: trimmed });
    const mock = getMockClarify(trimmed);
    dispatch({
      type: "QUESTIONS_RECEIVED",
      payload: {
        questions: mock.socratic_questions,
        executionMode: "SIMULATED_DEMO",
        executionMeta: {
          router: "none (simulated local demo)",
          model: "demo-fixture",
          durationMs: 0,
        },
      },
    });
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#080C14] flex flex-col items-center">
      {/* Compact top bar with runtime status & AI settings trigger */}
      <div className="w-full max-w-5xl px-6 pt-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => dispatch({ type: "RESET" })}
          className="text-xs font-mono text-[#94A3B8] hover:text-white transition-colors"
        >
          ← Back to Home
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-mono px-2.5 py-1 rounded-full border ${
              !ready
                ? "border-white/10 text-[#94A3B8]"
                : needsKey
                ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
            }`}
          >
            {!ready
              ? "LOADING RUNTIME..."
              : needsKey
              ? "BYOK KEY NEEDED"
              : `IN-BROWSER · ${activeModel}`}
          </span>
          <button
            type="button"
            onClick={openConsole}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-[#F1F5F9] transition-colors"
          >
            ⚙ AI Settings &amp; Console
          </button>
        </div>
      </div>

      <div className="max-w-2xl w-full px-6 mx-auto flex flex-col items-center text-center my-auto py-8">
        {/* TOP Logo row */}
        <div className="flex items-center gap-2 mb-8 text-sm font-semibold select-none">
          <div className="px-2 py-1 bg-[#6366F1] text-white rounded-lg font-bold text-xs uppercase tracking-tight">
            FM
          </div>
          <span className="text-[#F1F5F9] font-bold">FirstMove</span>
          <span className="text-[#475569]">|</span>
          <span className="text-xs px-2 py-0.5 bg-indigo-500/15 border border-indigo-500/30 rounded-full text-indigo-300">
            Open Agentic · Neuro SAN
          </span>
        </div>

        {/* HEADLINE */}
        <div className="mb-4 tracking-tight leading-none text-left w-full select-none">
          <div className="text-4xl sm:text-5xl font-extrabold text-[#F1F5F9] leading-tight">
            Turn your rough idea
          </div>
          <div className="text-4xl sm:text-5xl font-extrabold text-[#6366F1] leading-tight mt-1">
            into a battle-tested plan.
          </div>
        </div>

        {/* SUBTEXT */}
        <p className="text-[#94A3B8] text-sm sm:text-base max-w-xl text-left w-full mb-6 leading-relaxed">
          Four declarative agents (Synthesizer, Lead Strategist, Risk Analyst, Devil&apos;s Advocate) run directly inside your browser on your chosen LLM router.
        </p>

        {isLoading ? (
          <div className="w-full bg-[#0D1220] border border-white/[0.07] rounded-3xl p-8 flex flex-col gap-6 text-left">
            <p className="text-indigo-300 text-xs font-mono uppercase tracking-widest animate-pulse">
              RUNNING_FIRSTMOVE_STRATEGIST_IN_BROWSER...
            </p>
            <QuestionSkeleton />
          </div>
        ) : (
          <div className="w-full flex flex-col items-start">
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Describe your startup concept or idea in a few sentences..."
              className="w-full bg-[#0D1220] border border-white/10 rounded-[20px] p-5 min-h-[120px] text-sm sm:text-base text-white placeholder-[#475569] leading-relaxed outline-none focus:border-[#6366F1] focus:ring-4 focus:ring-[#6366F1]/15 transition-all duration-300 mb-4"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  handleSubmit();
                }
              }}
            />

            {/* CHIPS */}
            <div className="flex flex-wrap gap-2 mb-4 justify-start w-full">
              {CHIPS.map((chip, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdea(chip)}
                  className="bg-transparent border border-white/10 text-[#94A3B8] hover:border-[#6366F1] hover:text-white rounded-full px-4 py-1.5 text-sm transition-all duration-200 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>

            {state.error && (
              <div className="w-full bg-red-500/10 border border-red-500/25 rounded-xl p-3.5 text-red-300 text-xs font-mono mb-4 text-left space-y-2">
                <div>RUNTIME_ERROR: {state.error}</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openConsole}
                    className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-sans font-semibold"
                  >
                    Open AI Model Settings
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulatedDemo}
                    className="px-2.5 py-1 rounded border border-amber-400/40 text-amber-200 text-[11px] font-sans font-semibold"
                  >
                    Run Simulated Demo Instead
                  </button>
                </div>
              </div>
            )}

            {/* Primary Live Action */}
            <button
              onClick={handleSubmit}
              disabled={!idea.trim()}
              className="w-full h-12 bg-[#6366F1] hover:bg-[#4F46E5] text-white text-base font-semibold rounded-2xl shadow-[0_0_40px_rgba(99,102,241,0.4)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all duration-200 flex items-center justify-center gap-2"
            >
              Analyze My Idea in Browser →
            </button>

            {/* Explicit honest Demo Mode option */}
            <div className="w-full mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
              <span>
                {needsKey
                  ? "No key yet? Connect Otari/OpenRouter in AI Settings — or preview the UI:"
                  : "Free judge/visitor router active (rate-limited, no key needed) — or switch to your own key in AI Settings."}
              </span>
              <button
                type="button"
                onClick={handleSimulatedDemo}
                disabled={!idea.trim()}
                className="text-amber-300 hover:text-amber-200 underline underline-offset-4 disabled:opacity-40 font-medium"
              >
                Try Simulated Demo (Not Live AI)
              </button>
            </div>
          </div>
        )}

        {/* BOTTOM indicators */}
        {!isLoading && (
          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm font-semibold select-none">
            <div className="flex items-center gap-2 text-[#94A3B8]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
              <span>Synthesizer (Front Agent)</span>
            </div>
            <div className="flex items-center gap-2 text-[#94A3B8]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#6366F1]" />
              <span>Lead Strategist</span>
            </div>
            <div className="flex items-center gap-2 text-[#94A3B8]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F43F5E]" />
              <span>Risk Analyst</span>
            </div>
            <div className="flex items-center gap-2 text-[#94A3B8]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F97316]" />
              <span>Devil&apos;s Advocate</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
