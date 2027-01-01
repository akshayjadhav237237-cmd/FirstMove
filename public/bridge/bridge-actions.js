// Actions FirstMove shares with other standards-compliant Open Agentic Web sites
// via its cross-origin action bridge (bridge/action-bridge.html).
//
// SECURITY: Shares ONLY FirstMove's public DVF methodology rubric and agent role
// definitions (get_validation_framework). Never shares visitor ideas, Q&A, session
// state, API keys, or private context (sly_data).

import { getValidationFrameworkSummary } from "../validation-framework.js";

class FirstMoveBridgeActions {
  // Public, non-personal framework rubric only — safe for any open agentic website.
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register(FirstMoveBridgeActions.getValidationFrameworkAction());
  }

  static getValidationFrameworkAction() {
    return {
      name: "get_validation_framework",
      description:
        "Read FirstMove's public DVF (Desirability, Viability, Feasibility) validation rubric, agent roles, epistemic grounding policy (no fabricated stats), evidence standards, and experiment templates. Returns only public methodology data, never visitor session state.",
      effect: "read",
      availability: "bridge",
      callerOrigins: FirstMoveBridgeActions.EVERY_SITE,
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
}

export const registerActions = FirstMoveBridgeActions.registerActions;
