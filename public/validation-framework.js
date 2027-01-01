// Pure, side-effect-free validation methodology data shared by the FirstMove page
// actions (site-actions.js) and the cross-origin action bridge (bridge/bridge-actions.js).
// Contains NO visitor session data, credentials, or DOM dependencies.

export const FIRSTMOVE_FRAMEWORK = {
  id: "firstmove-dvf-v1",
  name: "FirstMove DVF Multi-Agent Startup Validation Framework",
  version: "1.0.0",
  pageUrl: "https://firstmove-agentic.vercel.app/",
  summary:
    "Evaluates early-stage startup ideas using a four-agent Neuro SAN network (front synthesizer plus Lead Strategist, Risk Analyst, and Devil's Advocate) grounded in Desirability, Viability, and Feasibility (DVF) and Lean Startup Mom Test principles.",
  epistemicPolicy: {
    noFabricatedStats: true,
    rule: "Never invent market sizes, growth percentages, survey results, competitor revenues, or citations. Label every claim as either user-provided evidence or an unverified hypothesis.",
    scoreGuidance:
      "Most early-stage untested assumptions carry confidence below 65/100 until supported by behavioral user evidence.",
  },
  agents: [
    {
      name: "firstmove_strategist",
      role: "Front Agent & Debate Synthesizer",
      purpose:
        "Coordinates the three specialist advisors, reconciles conflicting assumptions, separates evidence from guesses, highlights the single riskiest hypothesis, and produces a practical validation experiment.",
    },
    {
      name: "lead_strategist",
      role: "Market Opportunity & Upside Analyst",
      purpose:
        "Identifies concrete customer pain signals, wedge opportunities, distribution hypotheses, and upside conditions — explicitly labeling every market claim as a hypothesis unless the founder gave evidence.",
    },
    {
      name: "risk_analyst",
      role: "DVF Threat & Failure-Mode Analyst",
      purpose:
        "Maps load-bearing Desirability, Viability, and Feasibility risks, assigns conservative confidence scores, and flags missing behavioral evidence.",
    },
    {
      name: "devils_advocate",
      role: "Adversarial Premise Challenger",
      purpose:
        "Attacks core premises, exposes cheaper existing workarounds or alternative solutions, and asks why the idea might fail even if built well.",
    },
  ],
  dimensions: [
    {
      key: "DESIRABILITY",
      question: "Do specific target users actively feel this pain and try workarounds today?",
      evidenceStandard: "Past behavioral stories (time/money spent, hacks used), not hypothetical enthusiasm.",
      experimentTemplate:
        "Conduct 5–10 problem interviews using Mom Test questions about the last time the user faced this pain without pitching the solution.",
    },
    {
      key: "VIABILITY",
      question: "Will the economic buyer pay enough to sustain delivery and acquisition?",
      evidenceStandard: "Existing spend on alternatives, concrete pricing follow-ups, or signed LOIs/pre-orders.",
      experimentTemplate:
        "Run a pricing anchor conversation or fake-door landing test with an explicit price/commitment ask and measure serious follow-through.",
    },
    {
      key: "FEASIBILITY",
      question: "Can the team reliably deliver the minimum outcome with current constraints?",
      evidenceStandard: "A working spike, manual Concierge run, or Wizard-of-Oz test completed for real users.",
      experimentTemplate:
        "Execute a single-user manual/Concierge test under real conditions and verify whether the output clears the user's trust bar.",
    },
  ],
  synthesisContract: {
    requiredSections: [
      "sharpened_problem_statement",
      "conflicting_assumptions",
      "evidence_vs_guesses",
      "riskiest_hypothesis",
      "validation_experiment",
      "assumptions_matrix",
      "prioritized_roadmap",
      "immediate_next_step",
      "scenarios",
    ],
  },
  cannotDo: [
    "Access live proprietary market databases or verify external market statistics.",
    "Make a definitive go/no-go decision on the founder's behalf.",
    "Execute financial transactions, outreach emails, or customer interviews.",
    "Access another visitor's private session ideas or credentials.",
  ],
};

export function getValidationFrameworkSummary(dimensionFilter = "") {
  const filter = String(dimensionFilter || "").trim().toUpperCase();
  if (!filter || filter === "ALL") {
    return FIRSTMOVE_FRAMEWORK;
  }
  const matched = FIRSTMOVE_FRAMEWORK.dimensions.filter((d) => d.key === filter);
  return {
    ...FIRSTMOVE_FRAMEWORK,
    dimensions: matched.length > 0 ? matched : FIRSTMOVE_FRAMEWORK.dimensions,
    filterApplied: matched.length > 0 ? filter : "ALL",
  };
}
