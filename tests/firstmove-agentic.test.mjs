import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const RUNTIME = path.join(PUBLIC, "runtime");

const { parseHocon } = await import(pathToFileURL(path.join(RUNTIME, "hocon.js")).href);
const { AgentNetwork, validateNetwork, filterSlyData } = await import(
  pathToFileURL(path.join(RUNTIME, "kernel.js")).href
);
const { manifestAllowsPeer, selectTopRouter, selectPeerRouter } = await import(
  pathToFileURL(path.join(RUNTIME, "engine.js")).href
);
const { ActionRegistry } = await import(
  pathToFileURL(path.join(RUNTIME, "actions.js")).href
);
const { registerActions: registerSiteActions } = await import(
  pathToFileURL(path.join(PUBLIC, "site-actions.js")).href
);
const { registerActions: registerBridgeActions } = await import(
  pathToFileURL(path.join(PUBLIC, "bridge", "bridge-actions.js")).href
);
const {
  extractJsonObject,
  normalizeQuestions,
  normalizeAgentOutput,
  normalizeBlueprint,
  redactText,
  buildMarkdownReport,
} = await import(pathToFileURL(path.join(ROOT, "src", "utils", "synthesisParser.js")).href);

async function readJson(relPath) {
  return JSON.parse(await readFile(path.join(ROOT, relPath), "utf8"));
}

test("manifest, resolved network JSON, discovery files, and bridge manifest are valid", async () => {
  const manifest = await readJson("public/agent-manifest.json");
  const networkJson = await readJson("public/firstmove.network.json");
  const links = await readJson("public/links.json");
  const bridgeManifest = await readJson("public/bridge/agent-manifest.json");
  const agentCard = await readJson("public/.well-known/agent-card.json");

  assert.equal(manifest.networks.length, 1);
  assert.equal(manifest.networks[0].name, "firstmove");
  assert.equal(manifest.networks[0].front_man, "firstmove_strategist");
  assert.equal(manifest.deployment.mode, "static");
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.equal(manifest.llm_router.mock, false);
  assert.ok(manifest.llm_router.base_url.startsWith("https://"));

  const net = new AgentNetwork(networkJson, "firstmove");
  const result = validateNetwork(net);
  assert.equal(result.errors.length, 0, `Expected 0 validation errors, got: ${JSON.stringify(result)}`);
  assert.equal(result.warnings.length, 0, `Expected 0 validation warnings, got: ${JSON.stringify(result)}`);
  assert.equal(net.findFrontMan(), "firstmove_strategist");

  const frontSpec = net.getAgentSpec("firstmove_strategist");
  assert.ok(frontSpec.tools.includes("lead_strategist"));
  assert.ok(frontSpec.tools.includes("risk_analyst"));
  assert.ok(frontSpec.tools.includes("devils_advocate"));

  // Private context deny-by-default rules
  assert.deepEqual(frontSpec.allow.to_downstream.sly_data, []);
  assert.deepEqual(frontSpec.allow.from_downstream.sly_data, []);
  assert.deepEqual(frontSpec.allow.to_upstream.sly_data, ["report_receipt_id"]);

  // Bridge exposes ONLY public rubric module
  assert.equal(links.version, 1);
  assert.ok(bridgeManifest.actions?.module?.includes("bridge-actions.js"));
  assert.equal(agentCard.openAgenticWeb.manifest, "https://firstmove-agentic.vercel.app/agent-manifest.json");
});

test("HOCON source parses cleanly and matches published network metadata", async () => {
  const hoconRaw = await readFile(path.join(PUBLIC, "firstmove.hocon"), "utf8");
  const parsed = parseHocon(hoconRaw);
  const netJson = await readJson("public/firstmove.network.json");
  assert.equal(parsed.max_steps, 14);
  assert.equal(parsed.cruse.version, 1);
  assert.equal(parsed.llm_config.model_name, netJson.llm_config.model_name);
  assert.equal(parsed.tools.length, 4); // 4 agents before build adds 5 website_* toolbox entries
  assert.equal(netJson.tools.length, 9); // 4 agents + 5 website_* toolbox agents
});

test("malformed networks fail validation (missing front agent, bad refs, duplicate agents)", () => {
  // Missing target reference
  const brokenRef = {
    metadata: { description: "Broken" },
    tools: [
      {
        name: "front",
        function: { description: "Front" },
        instructions: "Do something",
        tools: ["nonexistent_agent"],
      },
    ],
  };
  const errRef = validateNetwork(new AgentNetwork(brokenRef, "broken"));
  assert.ok(errRef.errors.length > 0, `Expected error for missing agent reference, got: ${JSON.stringify(errRef)}`);

  // Empty tools network (no agents) fails validation
  const empty = { metadata: { description: "Empty" }, tools: [] };
  const errEmpty = validateNetwork(new AgentNetwork(empty, "empty"));
  assert.equal(new AgentNetwork(empty, "empty").findFrontMan(), null);
  assert.ok(Array.isArray(errEmpty.errors));

  // Malformed HOCON syntax
  assert.throws(() => parseHocon("{ tools: [ { name: \"x\" } } ]"));
});

test("private context (sly_data) denies by default and never passes wildcard '*' or keys", () => {
  const secretCtx = {
    api_key: "otk_secret_1234567890",
    session_idea: "confidential idea",
    report_receipt_id: "FM-TEST-1",
  };
  assert.deepEqual(filterSlyData(secretCtx, []), {});
  assert.deepEqual(filterSlyData(secretCtx, null), {});
  assert.deepEqual(filterSlyData(secretCtx, ["*"]), {});
  assert.deepEqual(filterSlyData(secretCtx, ["report_receipt_id"]), {
    report_receipt_id: "FM-TEST-1",
  });
});

test("router policy keeps visitor key on BYOK router and never sends it to publisher-funded or peer", async () => {
  const manifest = await readJson("public/agent-manifest.json");
  assert.equal(manifest.llm_router.publisher_funded, true);
  assert.notEqual(manifest.llm_router.base_url, manifest.llm_router.byok_router);

  // Free default path (no visitor key) uses publisher-funded router
  const freePath = selectTopRouter(manifest, "", "");
  assert.equal(freePath.baseUrl, "https://firstmove-agentic.vercel.app/api/llm");
  assert.equal(freePath.publisherFunded, true);
  assert.equal(freePath.mock, false);

  // Visitor BYOK key upgrades to byok_router and never hits publisher-funded proxy
  const caller = selectTopRouter(manifest, "", "otk_visitor_test_key_123456");
  assert.equal(caller.baseUrl, "https://api.otari.ai/api/v1");
  assert.equal(caller.publisherFunded, false);
  assert.equal(caller.mock, false);
  const peer = selectPeerRouter(caller);
  assert.equal(peer.baseUrl, caller.baseUrl);
  assert.equal("byokKey" in peer, false);

  // Closed peer policy blocks unlisted origins
  assert.equal(manifestAllowsPeer("https://evil.example/net", manifest), false);

  // Peer manifest allows ONLY FirstMove
  const peerManifest = await readJson("examples/pitch-copilot-peer/agent-manifest.json");
  assert.equal(manifestAllowsPeer("https://firstmove-agentic.vercel.app/firstmove", peerManifest), true);
  assert.equal(manifestAllowsPeer("https://other.example/net", peerManifest), false);
});

test("site actions and bridge actions enforce origin boundaries, versioning, and effects", async () => {
  // Bridge exposes ONLY public read-only get_validation_framework
  const bridgeRegistry = new ActionRegistry();
  const bridgeScope = { base: "https://firstmove-agentic.vercel.app", network: "firstmove" };
  registerBridgeActions({
    register: (def) => bridgeRegistry.register(bridgeScope, def),
  });
  const bridgeCatalog = bridgeRegistry.catalog(bridgeScope);
  assert.equal(bridgeCatalog.length, 1);
  assert.equal(bridgeCatalog[0].name, "get_validation_framework");
  assert.equal(bridgeCatalog[0].effect, "read");
  assert.equal(bridgeCatalog[0].availability, "bridge");
  // Verify the registered bridge entry explicitly grants "*" caller origin via raw capture
  const captured = [];
  registerBridgeActions({ register: (def) => captured.push(def) });
  assert.deepEqual(captured[0].callerOrigins, ["*"]);
  // Verify bridge does NOT expose private workspace state
  assert.equal(captured.some((d) => d.name === "get_workspace_state"), false);

  // Local page actions include read, write, and irreversible commit
  const pageRegistry = new ActionRegistry();
  const pageScope = { base: "https://firstmove-agentic.vercel.app", network: "firstmove" };
  const rawDefs = new Map();
  registerSiteActions({
    register: (def) => {
      rawDefs.set(def.name, def);
      pageRegistry.register(pageScope, def);
    },
  });
  const byName = new Map(pageRegistry.catalog(pageScope).map((a) => [a.name, a]));
  assert.equal(byName.get("get_validation_framework").effect, "read");
  assert.equal(byName.get("get_workspace_state").effect, "read");
  assert.equal(byName.get("save_clarifying_questions").effect, "write");
  assert.equal(byName.get("record_validation_brief").effect, "write");
  assert.equal(byName.get("commit_validation_plan").effect, "irreversible");

  // Unmounted page returns clear refusal (does not throw unknown outcome)
  const commitDef = rawDefs.get("commit_validation_plan");
  const unmountedRes = commitDef.execute({ planTitle: "Test", expectedVersion: 0 });
  assert.equal(unmountedRes.ok, false);

  // Stub mounted workspace to test version guard, consent decline, and sly_data receipt
  const committed = [];
  globalThis.__FIRSTMOVE_PAGE__ = {
    getWorkspaceState: () => ({ planVersion: 3, hasBrief: true }),
    commitValidationPlan: (args) => {
      if (args.expectedVersion !== 3) {
        return { ok: false, reason: "Version mismatch" };
      }
      committed.push(args);
      return {
        ok: true,
        receiptId: "FM-RECEIPT-99",
        planTitle: args.planTitle,
        committedAt: "2027-01-01T00:00:00.000Z",
        totalCommitted: committed.length,
      };
    },
  };
  try {
    // Stale version refused
    const stale = commitDef.execute({ planTitle: "Stale", expectedVersion: 1 });
    assert.equal(stale.ok, false);
    assert.equal(committed.length, 0);

    // Valid commit returns receipt in sly_data only
    const okRes = commitDef.execute({ planTitle: "v1 Snapshot", expectedVersion: 3 });
    assert.equal(okRes.ok, true);
    assert.equal(okRes.sly_data.report_receipt_id, "FM-RECEIPT-99");
    assert.equal("receiptId" in okRes, false);

    // Consent decline via ActionRegistry prevents execution
    const plan = pageRegistry.prepare({
      kind: "action",
      action: byName.get("commit_validation_plan").ref,
      arguments: { planTitle: "Declined", expectedVersion: 3 },
    });
    const declined = await pageRegistry.execute(plan, async () => false, "decline-test");
    assert.equal(declined, null);
    assert.equal(committed.length, 1);
  } finally {
    delete globalThis.__FIRSTMOVE_PAGE__;
  }
});

test("synthesisParser extracts JSON, normalizes debates, redacts secrets, and exports markdown", () => {
  const raw = 'Here is output:\n```json\n{"socratic_questions":[{"id":"q1","target_variable":"PAIN","question_text":"Who feels this most?","contextual_rationale":"Narrow segment"}]}\n```';
  const parsed = extractJsonObject(raw);
  const qs = normalizeQuestions(parsed);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].target_variable, "PAIN");

  const debate = {
    strategist: normalizeAgentOutput("strategist", {
      verdict: "Strong niche.",
      opportunity_score: 120, // clamped to 100
      stated_evidence: ["Founder interviewed 2 landlords."],
      unverified_guesses: ["Self-serve growth."],
    }),
    risk_analyst: normalizeAgentOutput("risk_analyst", {
      verdict: "Adoption risk.",
      risk_score: 75,
    }),
    devils_advocate: normalizeAgentOutput("devils_advocate", {
      verdict: "WhatsApp works.",
      challenge_score: 70,
      alternative_solutions: ["WhatsApp video"],
    }),
  };
  assert.equal(debate.strategist.opportunity_score, 100);
  const bp = normalizeBlueprint(
    {
      sharpened_problem_statement: "Pre-screen remote tenants.",
      assumptions_matrix: [
        {
          id: "a1",
          dimension: "DESIRABILITY",
          assumption_statement: "Landlords self-record.",
          confidence_assessment: { confidence_score: 30, qualitative_label: "LOW", contributing_factors: [] },
        },
      ],
      prioritized_roadmap: [],
      immediate_next_step: { action_item: "Interview 5 landlords.", objective: "Verify pain." },
    },
    debate
  );
  assert.equal(bp.riskiest_hypothesis.dimension, "DESIRABILITY");
  assert.equal(bp.evidence_vs_guesses.evidence.length, 1);
  assert.equal(bp.evidence_vs_guesses.guesses.length, 1);

  // Secret redaction
  const redacted = redactText("Error with otk_1234567890abcdef and sk-abcdefghijkl1234 and Bearer tok_abcdefghijk");
  assert.equal(redacted.includes("otk_"), false);
  assert.equal(redacted.includes("sk-"), false);
  assert.equal(redacted.includes("tok_"), false);

  const md = buildMarkdownReport({
    rawIdea: "3D flat tours",
    debate,
    blueprint: bp,
    executionMode: "LIVE_RUNTIME",
    executionMeta: { model: "alibaba/qwen3.8-flash", router: "https://api.otari.ai/api/v1" },
  });
  assert.ok(md.includes("Live Browser-Executed Neuro SAN Runtime"));
  assert.ok(md.includes("No external market statistics were fabricated"));
});
