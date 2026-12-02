import "./tokens.css";
import "./styles.css";
import { EdgeBridgeRuntime, HttpRelayAdapter, WebLlmAdapter } from "@edgebridge/sdk";

const initBtn = document.querySelector<HTMLButtonElement>("#init-btn");
const askBtn = document.querySelector<HTMLButtonElement>("#ask-btn");
const promptEl = document.querySelector<HTMLTextAreaElement>("#prompt");
const statusEl = document.querySelector<HTMLElement>("#status");
const answerEl = document.querySelector<HTMLElement>("#answer");
const metricsEl = document.querySelector<HTMLElement>("#metrics");
const sourcesEl = document.querySelector<HTMLElement>("#sources");
const backendPill = document.querySelector<HTMLElement>("#backend-pill");
const sampleStatic = document.querySelector<HTMLButtonElement>("#sample-static");
const sampleLive = document.querySelector<HTMLButtonElement>("#sample-live");

if (!initBtn || !askBtn || !promptEl || !statusEl || !answerEl || !metricsEl || !sourcesEl || !backendPill) {
  throw new Error("smoke ui missing required elements");
}

const relayUrl = import.meta.env.VITE_RELAY_URL ?? "http://localhost:8787/v1/tools/search";
const modelId = import.meta.env.VITE_MODEL_ID ?? "Qwen2.5-1.5B-Instruct-q4f16_1-MLC";

const runtime = new EdgeBridgeRuntime(
  {
    modelId,
    relayUrl,
    preferredBackend: "webgpu",
    allowWasmFallback: true,
  },
  {
    inference: new WebLlmAdapter(modelId),
    relay: new HttpRelayAdapter(relayUrl),
  },
);

function setStatus(text: string, isError = false): void {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function renderMetrics(entries: Array<[string, string]>): void {
  metricsEl.innerHTML = "";
  for (const [k, v] of entries) {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    metricsEl.append(dt, dd);
  }
}

function renderSources(sources: Array<{ title: string; url: string }>): void {
  sourcesEl.innerHTML = "";
  if (sources.length === 0) {
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = "no sources";
    sourcesEl.append(li);
    return;
  }
  for (const source of sources) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = source.url;
    a.target = "_blank";
    a.rel = "noreferrer noopener";
    a.textContent = source.title || source.url;
    li.append(a);
    sourcesEl.append(li);
  }
}

runtime.subscribe((state) => {
  switch (state.status) {
    case "idle":
      setStatus("idle");
      askBtn.disabled = true;
      break;
    case "probing":
      setStatus("probing runtime...");
      askBtn.disabled = true;
      break;
    case "loading_model":
      backendPill.textContent = `backend: ${state.backend}`;
      setStatus(`loading model (${state.backend}) ${state.progressPct}%`);
      askBtn.disabled = true;
      break;
    case "ready":
      backendPill.textContent = `backend: ${state.backend}${state.fromCache ? " · cache" : ""}`;
      setStatus(`ready · ${state.backend}${state.fromCache ? " · cache" : ""}`);
      askBtn.disabled = false;
      initBtn.disabled = false;
      initBtn.textContent = "model ready";
      break;
    case "inferring":
      setStatus(`inferring · ${state.phase}`);
      askBtn.disabled = true;
      break;
    case "calling_tool":
      setStatus(`calling tool · ${state.toolName} · ${state.query}`);
      askBtn.disabled = true;
      break;
    case "error":
      setStatus(`error: ${state.message}`, true);
      askBtn.disabled = !state.recoverable;
      initBtn.disabled = false;
      initBtn.textContent = "retry init";
      break;
  }
});

initBtn.addEventListener("click", async () => {
  initBtn.disabled = true;
  setStatus("initializing...");
  try {
    await runtime.init();
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown init error";
    setStatus(`error: ${message}`, true);
    initBtn.disabled = false;
  }
});

askBtn.addEventListener("click", async () => {
  const prompt = promptEl.value.trim();
  if (!prompt) {
    setStatus("prompt is empty", true);
    return;
  }
  askBtn.disabled = true;
  answerEl.textContent = "thinking...";
  renderSources([]);
  renderMetrics([]);
  try {
    const result = await runtime.ask(prompt);
    answerEl.textContent = result.answer || "(empty answer)";
    renderSources(result.sources);
    renderMetrics([
      ["backend", result.backend],
      ["used tool", String(result.usedTool)],
      ["tool query", result.toolQuery ?? "-"],
      ["model load ms", String(result.metrics.modelLoadMs)],
      ["tool roundtrip ms", String(result.metrics.toolRoundtripMs)],
      ["total latency ms", String(result.metrics.totalLatencyMs)],
      ["tokens/sec", result.metrics.tokensPerSec.toFixed(2)],
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown ask error";
    setStatus(`error: ${message}`, true);
    answerEl.textContent = "request failed.";
  } finally {
    const state = runtime.getState();
    askBtn.disabled = state.status !== "ready";
  }
});

sampleStatic?.addEventListener("click", () => {
  promptEl.value = "summarize: http 404 means resource not found";
  promptEl.focus();
});
sampleLive?.addEventListener("click", () => {
  promptEl.value = "what is the current temperature in prague?";
  promptEl.focus();
});
