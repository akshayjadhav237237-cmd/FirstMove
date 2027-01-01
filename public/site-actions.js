// Registers FirstMove's workspace actions with the Open Agentic Web browser runtime.
// Loaded by agent-manifest.json ("actions.module"). Only names listed in
// "actions.agentTools" become website_* model tools.
//
// Business state lives in the React SessionContext and is exposed through
// globalThis.__FIRSTMOVE_PAGE__. Public methodology data comes from
// ./validation-framework.js (shared safely with bridge/bridge-actions.js).

import { getValidationFrameworkSummary } from "./validation-framework.js";

function getPageController() {
  return globalThis.__FIRSTMOVE_PAGE__ || null;
}

class FirstMoveSiteActions {
  static registerActions(actions) {
    actions.register(FirstMoveSiteActions.getValidationFrameworkAction());
    actions.register(FirstMoveSiteActions.getWorkspaceStateAction());
    actions.register(FirstMoveSiteActions.saveClarifyingQuestionsAction());
    actions.register(FirstMoveSiteActions.recordValidationBriefAction());
    actions.register(FirstMoveSiteActions.commitValidationPlanAction());
  }

  static getValidationFrameworkAction() {
    return {
      name: "get_validation_framework",
      description:
        "Read FirstMove's public DVF (Desirability, Viability, Feasibility) validation rubric, agent role definitions, epistemic grounding policy (no fabricated market stats), evidence standards, and experiment templates. Safe and read-only.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          dimension: {
            type: "string",
            enum: ["ALL", "DESIRABILITY", "VIABILITY", "FEASIBILITY"],
            description: "Optional DVF dimension filter.",
          },
        },
      },
      execute: (args = {}) => ({
        ok: true,
        framework: getValidationFrameworkSummary(args.dimension),
      }),
    };
  }

  static getWorkspaceStateAction() {
    return {
      name: "get_workspace_state",
      description:
        "Read the visitor's active FirstMove session state (current screen, raw startup idea, clarifying questions and answers, whether a synthesis brief exists, plan version, and committed plan receipts). Page-local only; never shared across origins.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {},
      },
      execute: () => {
        const page = getPageController();
        if (!page) {
          return {
            ok: true,
            workspaceMounted: false,
            note: "No active FirstMove workspace state is mounted; proceed using the user's request text.",
          };
        }
        return {
          ok: true,
          workspaceMounted: true,
          ...page.getWorkspaceState(),
        };
      },
    };
  }

  static saveClarifyingQuestionsAction() {
    return {
      name: "save_clarifying_questions",
      description:
        "Call it only when the visitor asks to generate or update clarifying questions for an idea. Saves exactly 3 targeted, non-yes/no Socratic clarifying questions into the FirstMove workspace.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["idea", "socratic_questions"],
        properties: {
          idea: {
            type: "string",
            minLength: 3,
            maxLength: 2000,
            description: "The startup idea being clarified.",
          },
          socratic_questions: {
            type: "array",
            minItems: 1,
            maxItems: 5,
            items: {
              type: "object",
              additionalProperties: false,
              required: ["id", "target_variable", "question_text", "contextual_rationale"],
              properties: {
                id: { type: "string" },
                target_variable: { type: "string" },
                question_text: { type: "string" },
                contextual_rationale: { type: "string" },
              },
            },
          },
        },
      },
      execute: (args) => {
        const page = getPageController();
        if (!page) {
          return { ok: false, reason: "FirstMove workspace is not mounted on this page." };
        }
        return page.saveClarifyingQuestions(args);
      },
    };
  }

  static recordValidationBriefAction() {
    const agentSchema = {
      type: "object",
      additionalProperties: false,
      required: ["verdict"],
      properties: {
        verdict: { type: "string" },
        key_points: { type: "array", items: { type: "string" } },
        opportunity_score: { type: "number", minimum: 0, maximum: 100 },
        risk_score: { type: "number", minimum: 0, maximum: 100 },
        challenge_score: { type: "number", minimum: 0, maximum: 100 },
        stated_evidence: { type: "array", items: { type: "string" } },
        unverified_guesses: { type: "array", items: { type: "string" } },
        target_wedge: { type: "string" },
        distribution_hypothesis: { type: "string" },
        alternative_solutions: { type: "array", items: { type: "string" } },
        kill_condition: { type: "string" },
      },
    };
    const scenarioSchema = {
      type: "object",
      additionalProperties: false,
      required: ["probability", "headline"],
      properties: {
        probability: { type: "number", minimum: 0, maximum: 1 },
        headline: { type: "string" },
        key_conditions: { type: "array", items: { type: "string" } },
        impact_score: { type: "number", minimum: 1, maximum: 10 },
        estimated_timeline: { type: "string" },
      },
    };
    return {
      name: "record_validation_brief",
      description:
        "Call it only when the visitor asks to evaluate or debate an idea and update the workspace. Records the synthesized multi-agent debate, conflicting assumptions, evidence vs. guesses split, riskiest hypothesis, validation experiment, DVF assumptions, roadmap, and scenarios into the FirstMove Workspace.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["idea", "debate", "blueprint"],
        properties: {
          idea: {
            type: "string",
            minLength: 3,
            maxLength: 2000,
            description: "The evaluated startup idea.",
          },
          debate: {
            type: "object",
            additionalProperties: false,
            description: "Synthesized outputs from lead_strategist, risk_analyst, and devils_advocate.",
            required: ["strategist", "risk_analyst", "devils_advocate"],
            properties: {
              strategist: agentSchema,
              risk_analyst: agentSchema,
              devils_advocate: agentSchema,
            },
          },
          blueprint: {
            type: "object",
            additionalProperties: false,
            description: "Structured synthesis blueprint.",
            required: [
              "sharpened_problem_statement",
              "assumptions_matrix",
              "prioritized_roadmap",
              "immediate_next_step",
            ],
            properties: {
              sharpened_problem_statement: { type: "string" },
              conflicting_assumptions: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["topic", "positions"],
                  properties: {
                    topic: { type: "string" },
                    positions: { type: "string" },
                    resolution_question: { type: "string" },
                  },
                },
              },
              evidence_vs_guesses: {
                type: "object",
                additionalProperties: false,
                properties: {
                  evidence: { type: "array", items: { type: "string" } },
                  guesses: { type: "array", items: { type: "string" } },
                  disclaimer: { type: "string" },
                },
              },
              riskiest_hypothesis: {
                type: "object",
                additionalProperties: false,
                required: ["statement", "dimension", "confidence_score"],
                properties: {
                  statement: { type: "string" },
                  dimension: { type: "string" },
                  confidence_score: { type: "number", minimum: 0, maximum: 100 },
                  why_riskiest: { type: "string" },
                },
              },
              validation_experiment: {
                type: "object",
                additionalProperties: false,
                required: ["title", "method", "success_threshold", "kill_signal"],
                properties: {
                  title: { type: "string" },
                  hypothesis_tested: { type: "string" },
                  method: { type: "string" },
                  steps: { type: "array", items: { type: "string" } },
                  success_threshold: { type: "string" },
                  kill_signal: { type: "string" },
                  timebox: { type: "string" },
                },
              },
              assumptions_matrix: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["id", "dimension", "assumption_statement", "confidence_assessment"],
                  properties: {
                    id: { type: "string" },
                    dimension: { type: "string", enum: ["DESIRABILITY", "VIABILITY", "FEASIBILITY"] },
                    assumption_statement: { type: "string" },
                    confidence_assessment: {
                      type: "object",
                      additionalProperties: false,
                      required: ["confidence_score", "qualitative_label", "contributing_factors"],
                      properties: {
                        confidence_score: { type: "number", minimum: 0, maximum: 100 },
                        qualitative_label: { type: "string", enum: ["LOW", "MODERATE", "HIGH"] },
                        contributing_factors: { type: "array", items: { type: "string" } },
                      },
                    },
                  },
                },
              },
              prioritized_roadmap: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  required: ["sequence_number", "target_assumptions", "mitigation_action", "test_metrics"],
                  properties: {
                    sequence_number: { type: "integer" },
                    target_assumptions: { type: "array", items: { type: "string" } },
                    mitigation_action: { type: "string" },
                    test_metrics: { type: "string" },
                  },
                },
              },
              immediate_next_step: {
                type: "object",
                additionalProperties: false,
                required: ["action_item", "objective"],
                properties: {
                  action_item: { type: "string" },
                  objective: { type: "string" },
                },
              },
              scenarios: {
                type: "object",
                additionalProperties: false,
                properties: {
                  optimistic: scenarioSchema,
                  neutral: scenarioSchema,
                  pessimistic: scenarioSchema,
                },
              },
            },
          },
        },
      },
      execute: (args) => {
        const page = getPageController();
        if (!page) {
          return { ok: false, reason: "FirstMove workspace is not mounted on this page." };
        }
        return page.recordValidationBrief(args);
      },
    };
  }

  static commitValidationPlanAction() {
    return {
      name: "commit_validation_plan",
      description:
        "Permanently snapshot and lock the current validation brief into the visitor's browser validation log and issue a private receipt ID. In the turn you call it, first read website_get_workspace_state to get the current planVersion. The browser always asks the visitor to confirm before locking.",
      effect: "irreversible",
      slyData: {
        reads: [],
        writes: ["report_receipt_id"],
      },
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["planTitle", "expectedVersion"],
        properties: {
          planTitle: {
            type: "string",
            minLength: 2,
            maxLength: 120,
            description: "Short title for the locked validation snapshot.",
          },
          notes: {
            type: "string",
            maxLength: 500,
            description: "Optional founder notes to attach to the committed snapshot.",
          },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "Latest planVersion from website_get_workspace_state.",
          },
        },
      },
      execute: (args) => {
        const page = getPageController();
        if (!page) {
          return { ok: false, reason: "FirstMove workspace is not mounted on this page." };
        }
        const res = page.commitValidationPlan(args);
        if (!res.ok) return res;
        // Return receipt in sly_data so it stays private to the visitor's browser session.
        return {
          ok: true,
          status: "committed",
          planTitle: res.planTitle,
          committedAt: res.committedAt,
          totalCommitted: res.totalCommitted,
          sly_data: {
            report_receipt_id: res.receiptId,
          },
        };
      },
    };
  }
}

export const registerActions = FirstMoveSiteActions.registerActions;
