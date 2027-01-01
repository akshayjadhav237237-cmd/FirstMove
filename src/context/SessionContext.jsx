import React, { createContext, useReducer, useEffect, useContext } from "react";

const initialState = {
  currentState: "IDLE",
  rawIdea: "",
  socraticQuestions: [],
  userAnswers: {},
  debate: null,
  blueprint: null,
  executionMode: null, // "LIVE_RUNTIME" | "SIMULATED_DEMO" | null
  executionMeta: null, // { router, model, durationMs, agentsCalled, toolCalls, errors, rawSummary }
  executionTrace: [],
  planVersion: 0,
  committedPlans: [],
  latestReceiptId: null, // In-memory only (from sly_data); never persisted to storage or sent to peers
  error: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "SUBMIT_IDEA":
      return {
        ...state,
        currentState: "PROCESSING_QUESTIONS",
        rawIdea: action.payload,
        executionTrace: [],
        error: null,
      };
    case "QUESTIONS_RECEIVED":
      return {
        ...state,
        currentState: "QUESTIONING",
        socraticQuestions: action.payload.questions || action.payload,
        executionMode: action.payload.executionMode || state.executionMode,
        executionMeta: action.payload.executionMeta || state.executionMeta,
        planVersion: state.planVersion + 1,
        error: null,
      };
    case "SAVE_QUESTIONS_FROM_AGENT":
      return {
        ...state,
        rawIdea: action.payload.idea || state.rawIdea,
        socraticQuestions: action.payload.socratic_questions || [],
        currentState:
          state.currentState === "IDLE" || state.currentState === "PROCESSING_QUESTIONS"
            ? "QUESTIONING"
            : state.currentState,
        planVersion: state.planVersion + 1,
        error: null,
      };
    case "SUBMIT_ANSWERS":
      return {
        ...state,
        currentState: "PROCESSING_ANALYSIS",
        userAnswers: action.payload,
        executionTrace: [],
        error: null,
      };
    case "APPEND_TRACE":
      return {
        ...state,
        executionTrace: [...state.executionTrace.slice(-119), action.payload],
      };
    case "ANALYSIS_COMPLETE":
      return {
        ...state,
        currentState: "ANALYSIS_COMPLETE",
        rawIdea: action.payload.idea || state.rawIdea,
        debate: action.payload.debate,
        blueprint: action.payload.blueprint,
        executionMode: action.payload.executionMode || state.executionMode || "LIVE_RUNTIME",
        executionMeta: action.payload.executionMeta || state.executionMeta,
        planVersion: state.planVersion + 1,
        error: null,
      };
    case "COMMIT_PLAN":
      return {
        ...state,
        committedPlans: [...state.committedPlans, action.payload.plan],
        latestReceiptId: action.payload.plan.receiptId,
        planVersion: state.planVersion + 1,
      };
    case "SET_ERROR":
      return {
        ...state,
        currentState:
          state.currentState === "PROCESSING_QUESTIONS" ? "IDLE" : "QUESTIONING",
        error: action.payload,
      };
    case "CLEAR_ERROR":
      return {
        ...state,
        error: null,
      };
    case "RESET":
      sessionStorage.removeItem("firstmove_session");
      return initialState;
    default:
      return state;
  }
}

export const SessionContext = createContext(null);

function loadSavedState() {
  try {
    const saved = sessionStorage.getItem("firstmove_session");
    if (!saved) return initialState;
    const parsed = JSON.parse(saved);
    return {
      ...initialState,
      ...parsed,
      // Never restore secrets or sly_data receipts from storage.
      latestReceiptId: null,
      error: null,
    };
  } catch {
    return initialState;
  }
}

export function SessionProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState, loadSavedState);

  useEffect(() => {
    try {
      // Omit latestReceiptId (private sly_data) from sessionStorage.
      const { latestReceiptId: _omit, ...persistable } = state;
      sessionStorage.setItem("firstmove_session", JSON.stringify(persistable));
    } catch {
      // Ignore quota or storage restriction errors cleanly.
    }
  }, [state]);

  return (
    <SessionContext.Provider value={{ state, dispatch }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}
