const siteBase = new URL("./", import.meta.url).href;
const status = document.querySelector("#assistant-status");

try {
  const { boot } = await import("./runtime/index.js");
  const booted = await boot("#agent-app", {
    originUrl: siteBase,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
  });

  const defaultConsent = booted.engine.onConsent;
  booted.engine.onConsent = async (info) => {
    const answer = defaultConsent(info);
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card?.querySelector(".ns-consent-title");
    if (title) {
      card.setAttribute("role", "group");
      card.setAttribute("aria-label", title.textContent);
      title.tabIndex = -1;
      title.focus();
    }
    return await answer;
  };

  const needsKey =
    !booted.engine.mockLLM &&
    !booted.engine.publisherFundedLLM &&
    (!booted.engine.byokKey || booted.engine.byokKey === "demo");

  status.textContent = booted.engine.publisherFundedLLM
    ? "PitchCopilot connected with free judge/visitor router (no API key needed; rate-limited). Ask it to stress-test your startup idea using FirstMove across origins."
    : needsKey
    ? "PitchCopilot runtime loaded. Add your API key (or Connect with Otari / OpenRouter) below, then ask it to validate a startup idea via FirstMove."
    : "PitchCopilot connected. Ask it to stress-test your startup idea using FirstMove across origins.";
} catch (err) {
  status.textContent = `PitchCopilot failed to boot: ${err.message}`;
  console.error(err);
}
