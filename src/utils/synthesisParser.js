// Utilities for extracting structured JSON outputs from real browser-runtime
// multi-agent runs, redacting sensitive values, and exporting validation reports.

const SECRET_PATTERNS = [
  /otk_[A-Za-z0-9_-]{8,}/g,
  /sk-[A-Za-z0-9_-]{12,}/g,
  /AIza[A-Za-z0-9_-]{12,}/g,
  /gsk_[A-Za-z0-9_-]{12,}/g,
  /hf_[A-Za-z0-9_-]{12,}/g,
  /Bearer\s+[A-Za-z0-9._-]{10,}/gi,
];

export function redactText(value) {
  let out = typeof value === "string" ? value : JSON.stringify(value ?? "");
  for (const re of SECRET_PATTERNS) {
    out = out.replace(re, "[REDACTED]");
  }
  return out;
}

export function extractJsonObject(rawText) {
  if (!rawText) return null;
  if (typeof rawText === "object") return rawText;
  const text = String(rawText).trim();

  // Direct parse first
  try {
    return JSON.parse(text);
  } catch {}

  // Fenced code block
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {}
  }

  // First balanced JSON object
  const start = text.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\" && inString) {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === "{") depth++;
      else if (ch === "}") {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(text.slice(start, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

function asArray(val) {
  return Array.isArray(val) ? val : [];
}

function clampScore(val, fallback = 50) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function normalizeQuestions(parsed) {
  const list = asArray(parsed?.socratic_questions || parsed?.questions || parsed);
  const cleaned = list
    .filter((q) => q && typeof q === "object" && (q.question_text || q.question))
    .slice(0, 5)
    .map((q, idx) => ({
      id: String(q.id || `q${idx + 1}`),
      target_variable: String(q.target_variable || `UNKNOWN_${idx + 1}`).toUpperCase(),
      question_text: String(q.question_text || q.question).trim(),
      contextual_rationale: String(
        q.contextual_rationale || q.rationale || "Clarifies a load-bearing assumption before building."
      ).trim(),
    }));
  return cleaned.length > 0 ? cleaned : null;
}

export function normalizeAgentOutput(agentKey, rawObj, fallbackText = "") {
  const obj = extractJsonObject(rawObj) || {};
  const scoreKey =
    agentKey === "strategist"
      ? "opportunity_score"
      : agentKey === "risk_analyst"
      ? "risk_score"
      : "challenge_score";

  const verdict = String(
    obj.verdict ||
      (typeof fallbackText === "string" ? fallbackText.trim() : "") ||
      "No structured verdict returned by this agent."
  ).trim();

  return {
    verdict,
    key_points: asArray(obj.key_points).map(String).filter(Boolean).slice(0, 5),
    [scoreKey]: clampScore(obj[scoreKey], 50),
    stated_evidence: asArray(obj.stated_evidence).map(String).filter(Boolean),
    unverified_guesses: asArray(obj.unverified_guesses).map(String).filter(Boolean),
    target_wedge: obj.target_wedge ? String(obj.target_wedge) : undefined,
    distribution_hypothesis: obj.distribution_hypothesis ? String(obj.distribution_hypothesis) : undefined,
    alternative_solutions: asArray(obj.alternative_solutions).map(String).filter(Boolean),
    kill_condition: obj.kill_condition ? String(obj.kill_condition) : undefined,
    assumptions: asArray(obj.assumptions),
  };
}

export function normalizeBlueprint(parsed, debate) {
  const bp = parsed?.blueprint || parsed || {};
  const assumptionsFromRisk = asArray(debate?.risk_analyst?.assumptions);

  const rawAssumptions =
    asArray(bp.assumptions_matrix).length > 0
      ? bp.assumptions_matrix
      : assumptionsFromRisk.map((a, idx) => ({
          id: a.id || `a${idx + 1}`,
          dimension: String(a.dimension || "DESIRABILITY").toUpperCase(),
          assumption_statement: a.assumption_statement || "Unverified assumption.",
          confidence_assessment: {
            confidence_score: clampScore(a.confidence_score ?? a.confidence_assessment?.confidence_score, 40),
            qualitative_label: String(
              a.qualitative_label || a.confidence_assessment?.qualitative_label || "LOW"
            ).toUpperCase(),
            contributing_factors: asArray(
              a.contributing_factors || a.confidence_assessment?.contributing_factors
            ).map(String),
          },
        }));

  const assumptions_matrix = rawAssumptions.map((a, idx) => {
    const score = clampScore(
      a?.confidence_assessment?.confidence_score ?? a?.confidence_score,
      40
    );
    const label =
      a?.confidence_assessment?.qualitative_label ||
      a?.qualitative_label ||
      (score >= 70 ? "HIGH" : score >= 45 ? "MODERATE" : "LOW");
    return {
      id: String(a?.id || `a${idx + 1}`),
      dimension: String(a?.dimension || "DESIRABILITY").toUpperCase(),
      assumption_statement: String(a?.assumption_statement || "").trim() || "Load-bearing assumption to verify.",
      confidence_assessment: {
        confidence_score: score,
        qualitative_label: String(label).toUpperCase(),
        contributing_factors: asArray(
          a?.confidence_assessment?.contributing_factors || a?.contributing_factors
        ).map(String),
      },
    };
  });

  // Identify riskiest hypothesis from lowest confidence assumption if not explicitly supplied
  const lowest = [...assumptions_matrix].sort(
    (a, b) => a.confidence_assessment.confidence_score - b.confidence_assessment.confidence_score
  )[0];

  const evidence = Array.from(
    new Set([
      ...asArray(bp?.evidence_vs_guesses?.evidence),
      ...asArray(debate?.strategist?.stated_evidence),
      ...asArray(debate?.risk_analyst?.stated_evidence),
      ...asArray(debate?.devils_advocate?.stated_evidence),
    ])
  )
    .map(String)
    .filter(Boolean);

  const guesses = Array.from(
    new Set([
      ...asArray(bp?.evidence_vs_guesses?.guesses),
      ...asArray(debate?.strategist?.unverified_guesses),
      ...asArray(debate?.risk_analyst?.unverified_guesses),
      ...asArray(debate?.devils_advocate?.unverified_guesses),
    ])
  )
    .map(String)
    .filter(Boolean);

  const conflicting_assumptions = asArray(bp.conflicting_assumptions)
    .filter((c) => c && typeof c === "object")
    .map((c) => ({
      topic: String(c.topic || c.tension || "Strategic Tension"),
      positions: String(
        c.positions ||
          [c.strategist && `Strategist: ${c.strategist}`, c.challenger && `Challenger: ${c.challenger}`]
            .filter(Boolean)
            .join(" vs. ") ||
          c.description ||
          ""
      ),
      resolution_question: String(c.resolution_question || c.test || ""),
    }))
    .filter((c) => c.positions || c.topic);

  const riskiest_hypothesis = bp.riskiest_hypothesis && typeof bp.riskiest_hypothesis === "object"
    ? {
        statement: String(bp.riskiest_hypothesis.statement || lowest?.assumption_statement || "Primary unverified assumption."),
        dimension: String(bp.riskiest_hypothesis.dimension || lowest?.dimension || "DESIRABILITY").toUpperCase(),
        confidence_score: clampScore(
          bp.riskiest_hypothesis.confidence_score ?? lowest?.confidence_assessment?.confidence_score,
          35
        ),
        why_riskiest: String(
          bp.riskiest_hypothesis.why_riskiest ||
            "Lowest-confidence load-bearing assumption identified across the specialist debate."
        ),
      }
    : {
        statement: lowest?.assumption_statement || "Primary unverified customer/value assumption.",
        dimension: lowest?.dimension || "DESIRABILITY",
        confidence_score: lowest?.confidence_assessment?.confidence_score ?? 35,
        why_riskiest: "Lowest-confidence load-bearing assumption surfaced across the three specialist agents.",
      };

  const validation_experiment = bp.validation_experiment && typeof bp.validation_experiment === "object"
    ? {
        title: String(bp.validation_experiment.title || "First Validation Experiment"),
        hypothesis_tested: String(bp.validation_experiment.hypothesis_tested || riskiest_hypothesis.statement),
        method: String(bp.validation_experiment.method || "Problem interview / manual concierge test"),
        steps: asArray(bp.validation_experiment.steps).map(String).filter(Boolean),
        success_threshold: String(bp.validation_experiment.success_threshold || "Define a quantitative pass mark before running."),
        kill_signal: String(bp.validation_experiment.kill_signal || "Observable evidence that should trigger a pivot."),
        timebox: String(bp.validation_experiment.timebox || "48–72 hours"),
      }
    : {
        title: "Targeted Evidence Experiment",
        hypothesis_tested: riskiest_hypothesis.statement,
        method: "Mom Test interviews or manual concierge test",
        steps: asArray(bp.prioritized_roadmap).slice(0, 1).map((r) => r.mitigation_action).filter(Boolean),
        success_threshold: bp.prioritized_roadmap?.[0]?.test_metrics || "Collect behavioral proof before building.",
        kill_signal: debate?.devils_advocate?.kill_condition || "Users report no urgent active workaround.",
        timebox: "48–72 hours",
      };

  return {
    sharpened_problem_statement: String(bp.sharpened_problem_statement || "Problem statement synthesized from debate.").trim(),
    conflicting_assumptions,
    evidence_vs_guesses: {
      evidence,
      guesses,
      disclaimer:
        "Separated from user-supplied statements vs. untested hypotheses. No external market statistics or citations were fabricated.",
    },
    riskiest_hypothesis,
    validation_experiment,
    assumptions_matrix,
    prioritized_roadmap: asArray(bp.prioritized_roadmap).map((r, idx) => ({
      sequence_number: Number(r?.sequence_number) || idx + 1,
      target_assumptions: asArray(r?.target_assumptions).map(String),
      mitigation_action: String(r?.mitigation_action || ""),
      test_metrics: String(r?.test_metrics || ""),
    })),
    immediate_next_step: {
      action_item: String(bp?.immediate_next_step?.action_item || validation_experiment.steps?.[0] || "Run your first user interview today."),
      objective: String(bp?.immediate_next_step?.objective || validation_experiment.hypothesis_tested),
    },
    scenarios: bp.scenarios && typeof bp.scenarios === "object"
      ? bp.scenarios
      : {
          optimistic: { probability: 0.2, headline: "Qualitative upside path (not a forecast)", key_conditions: [], impact_score: 8, estimated_timeline: "To be tested" },
          neutral: { probability: 0.55, headline: "Qualitative base path (not a forecast)", key_conditions: [], impact_score: 5, estimated_timeline: "To be tested" },
          pessimistic: { probability: 0.25, headline: "Qualitative pivot path (not a forecast)", key_conditions: [], impact_score: 2, estimated_timeline: "To be tested" },
        },
  };
}

export function buildMarkdownReport({ rawIdea, debate, blueprint, executionMode, executionMeta, latestReceiptId }) {
  const lines = [
    `# FirstMove Validation Brief`,
    ``,
    `- **Execution Mode:** ${executionMode === "LIVE_RUNTIME" ? "Live Browser-Executed Neuro SAN Runtime" : "SIMULATED DEMO (Not Live Agent Execution)"}`,
    executionMeta?.model ? `- **Model / Router:** ${executionMeta.model} (${executionMeta.router || "browser"})` : null,
    latestReceiptId ? `- **Committed Receipt (Local):** ${latestReceiptId}` : null,
    `- **Idea:** ${rawIdea}`,
    ``,
    `## Sharpened Problem Statement`,
    blueprint?.sharpened_problem_statement || "",
    ``,
    `## Multi-Agent Debate`,
    `### Lead Strategist (${debate?.strategist?.opportunity_score ?? "N/A"}/100)`,
    debate?.strategist?.verdict || "",
    ...(debate?.strategist?.key_points || []).map((p) => `- ${p}`),
    ``,
    `### Risk Analyst (${debate?.risk_analyst?.risk_score ?? "N/A"}/100)`,
    debate?.risk_analyst?.verdict || "",
    ...(debate?.risk_analyst?.key_points || []).map((p) => `- ${p}`),
    ``,
    `### Devil's Advocate (${debate?.devils_advocate?.challenge_score ?? "N/A"}/100)`,
    debate?.devils_advocate?.verdict || "",
    ...(debate?.devils_advocate?.key_points || []).map((p) => `- ${p}`),
    ``,
    `## Riskiest Hypothesis`,
    `- **Dimension:** ${blueprint?.riskiest_hypothesis?.dimension || "N/A"}`,
    `- **Confidence:** ${blueprint?.riskiest_hypothesis?.confidence_score ?? "N/A"}%`,
    `- **Hypothesis:** ${blueprint?.riskiest_hypothesis?.statement || ""}`,
    ``,
    `## Evidence vs. Unverified Guesses`,
    `**Stated Evidence:**`,
    ...(blueprint?.evidence_vs_guesses?.evidence?.length
      ? blueprint.evidence_vs_guesses.evidence.map((e) => `- ${e}`)
      : ["- None explicitly provided yet."]),
    ``,
    `**Unverified Guesses:**`,
    ...(blueprint?.evidence_vs_guesses?.guesses || []).map((g) => `- ${g}`),
    ``,
    `## Recommended Validation Experiment`,
    `- **Title:** ${blueprint?.validation_experiment?.title || ""}`,
    `- **Method:** ${blueprint?.validation_experiment?.method || ""}`,
    `- **Success Threshold:** ${blueprint?.validation_experiment?.success_threshold || ""}`,
    `- **Kill / Pivot Signal:** ${blueprint?.validation_experiment?.kill_signal || ""}`,
    `- **Timebox:** ${blueprint?.validation_experiment?.timebox || ""}`,
    ``,
    `## Immediate FirstMove`,
    `${blueprint?.immediate_next_step?.action_item || ""}`,
    ``,
    `> Note: Qualitative decision support only. No external market statistics were fabricated.`,
  ];
  return lines.filter((l) => l !== null).join("\n");
}
