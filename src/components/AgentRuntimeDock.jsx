import React from "react";
import { useAgentRuntime } from "../context/AgentRuntimeContext";

// Single persistent mount for the official Open Agentic Web browser runtime.
// When `inline` is true (Landing view), it sits cleanly inside the page flow so
// visitors and conformance checks immediately see #ns-key, #ns-apply, #ns-input,
// and #ns-send. When `inline` is false (Screens 1-3), the exact same DOM node
// renders as a sleek slide-over drawer toggled from the header bar — zero unmounts!
export default function AgentRuntimeDock({ inline }) {
  const {
    mountRef,
    consoleOpen,
    closeConsole,
    needsKey,
    activeModel,
    bootError,
  } = useAgentRuntime();

  const wrapperClass = inline
    ? "fm-agent-section"
    : `fm-agent-drawer ${consoleOpen ? "is-open" : ""}`;

  return (
    <section
      id="assistant"
      className={wrapperClass}
      aria-labelledby="assistant-heading"
    >
      <div className="fm-agent-inner">
        <div className="fm-agent-topbar">
          <div>
            <div className="fm-agent-eyebrow">
              OPEN AGENT NETWORK · NEURO SAN · MVP PROFILE 0.3
            </div>
            <h2 id="assistant-heading" className="fm-agent-title">
              Run FirstMove Directly in Your Browser
            </h2>
            <p className="fm-agent-subtitle">
              Your messages and workspace context go directly to the LLM provider you choose below — never through FirstMove&apos;s server.
              Peer sites only see the public DVF rubric; visitor credentials and private context stay in your browser.
            </p>
          </div>
          <div className="fm-agent-badges">
            <span
              className={`fm-runtime-pill ${
                bootError ? "is-err" : needsKey ? "is-warn" : "is-live"
              }`}
            >
              {bootError
                ? "RUNTIME ERROR"
                : needsKey
                ? "KEY REQUIRED (BYOK)"
                : `FREE LIVE · ${activeModel || "READY"}`}
            </span>
            {!inline && (
              <button
                type="button"
                onClick={closeConsole}
                className="fm-drawer-close"
                aria-label="Close agent console"
              >
                Close ✕
              </button>
            )}
          </div>
        </div>

        <p id="assistant-status" role="status" className="fm-assistant-status">
          Connecting the browser agent runtime…
        </p>

        <div className="fm-manifest-links">
          <a href="/agent-manifest.json" target="_blank" rel="noopener noreferrer">
            agent-manifest.json ↗
          </a>
          <a href="/firstmove.network.json" target="_blank" rel="noopener noreferrer">
            firstmove.network.json ↗
          </a>
          <a href="/firstmove.hocon" target="_blank" rel="noopener noreferrer">
            firstmove.hocon ↗
          </a>
          <a href="/.well-known/agent-card.json" target="_blank" rel="noopener noreferrer">
            agent-card.json ↗
          </a>
          <a href="/links.json" target="_blank" rel="noopener noreferrer">
            links.json ↗
          </a>
        </div>

        <div id="agent-app" ref={mountRef}>
          <div data-ns-slot="header"></div>
          <div className="assistant-panels">
            <div data-ns-slot="chat"></div>
            <div data-ns-slot="agents"></div>
          </div>
          <div data-ns-slot="settings"></div>
        </div>
      </div>
    </section>
  );
}
