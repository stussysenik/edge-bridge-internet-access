import "./tokens.css";
import "./styles.css";
import type { EdgeBridgeRuntime, RuntimeState } from "@edgebridge/sdk";

type Sdk = typeof import("@edgebridge/sdk");
let sdkPromise: Promise<Sdk> | null = null;
function loadSdk(): Promise<Sdk> {
  sdkPromise ??= import("@edgebridge/sdk");
  return sdkPromise;
}

type ModelInfo = {
  id: string;
  label: string;
  params: string;
  vram: string;
  ctx: string;
  bestFor: string;
  toolUse: "good" | "fair" | "basic";
  device: string;
  note: string;
};

const MODELS: ModelInfo[] = [
  {
    id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC",
    label: "Qwen2.5 0.5B Instruct",
    params: "0.5B",
    vram: "~0.4 GB",
    ctx: "4k",
    bestFor: "fastest smoke tests, low-end devices",
    toolUse: "basic",
    device: "phone / low ram laptop",
    note: "smallest/fastest. can miss tool format on hard prompts.",
  },
  {
    id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC",
    label: "Qwen2.5 1.5B Instruct",
    params: "1.5B",
    vram: "~1.0 GB",
    ctx: "4k",
    bestFor: "default demo: local qa + structured tool calls",
    toolUse: "good",
    device: "modern laptop / desktop",
    note: "default. best balance for this thin vertical.",
  },
  {
    id: "Llama-3.2-1B-Instruct-q4f16_1-MLC",
    label: "Llama 3.2 1B Instruct",
    params: "1B",
    vram: "~0.7 GB",
    ctx: "4k",
    bestFor: "light chat and short answers",
    toolUse: "fair",
    device: "laptop / strong tablet",
    note: "small meta model. good speed, lighter reasoning.",
  },
  {
    id: "Llama-3.2-3B-Instruct-q4f16_1-MLC",
    label: "Llama 3.2 3B Instruct",
    params: "3B",
    vram: "~1.8 GB",
    ctx: "4k",
    bestFor: "better instruction following and synthesis",
    toolUse: "good",
    device: "desktop gpu / high-end laptop",
    note: "higher quality, heavier download and memory.",
  },
  {
    id: "Phi-3.5-mini-instruct-q4f16_1-MLC",
    label: "Phi-3.5 Mini Instruct",
    params: "3.8B",
    vram: "~2.2 GB",
    ctx: "4k",
    bestFor: "reasoning and compact instruction tasks",
    toolUse: "fair",
    device: "desktop gpu",
    note: "strong small model; needs more memory headroom.",
  },
  {
    id: "gemma-2-2b-it-q4f16_1-MLC",
    label: "Gemma 2 2B IT",
    params: "2B",
    vram: "~1.4 GB",
    ctx: "4k",
    bestFor: "general assistant replies",
    toolUse: "fair",
    device: "modern laptop / desktop",
    note: "solid general quality. tool format adherence varies by prompt.",
  },
];

const DEFAULT_MODEL = MODELS[1]!.id;
const DEFAULT_RELAY =
  location.hostname === "localhost" || location.hostname === "127.0.0.1"
    ? "http://localhost:8787/v1/tools/search"
    : "";

function mustGet<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`missing element: ${selector}`);
  return el;
}

const envPill = mustGet<HTMLElement>("#env-pill");
const relayPill = mustGet<HTMLElement>("#relay-pill");
const backendPill = mustGet<HTMLElement>("#backend-pill");
const toolPill = mustGet<HTMLElement>("#tool-pill");
const modelSelect = mustGet<HTMLSelectElement>("#model-select");
const modelMeta = mustGet<HTMLElement>("#model-meta");
const relayInput = mustGet<HTMLInputElement>("#relay-url");
const promptEl = mustGet<HTMLTextAreaElement>("#prompt");
const initBtn = mustGet<HTMLButtonElement>("#init-btn");
const unloadBtn = mustGet<HTMLButtonElement>("#unload-btn");
const askBtn = mustGet<HTMLButtonElement>("#ask-btn");
const stopBtn = mustGet<HTMLButtonElement>("#stop-btn");
const statusEl = mustGet<HTMLElement>("#status");
const answerEl = mustGet<HTMLElement>("#answer");
const progressFill = mustGet<HTMLElement>("#progress-fill");
const progressText = mustGet<HTMLElement>("#progress-text");
const sourcesEl = mustGet<HTMLElement>("#sources");
const traceEl = mustGet<HTMLOListElement>("#trace");
const clearTraceBtn = mustGet<HTMLButtonElement>("#clear-trace");
const modelTableBody = mustGet<HTMLTableSectionElement>("#model-table-body");

const metrics = {
  backend: mustGet<HTMLElement>("#m-backend"),
  load: mustGet<HTMLElement>("#m-load"),
  tool: mustGet<HTMLElement>("#m-tool"),
  total: mustGet<HTMLElement>("#m-total"),
  tps: mustGet<HTMLElement>("#m-tps"),
  used: mustGet<HTMLElement>("#m-used"),
};

let runtime: EdgeBridgeRuntime | null = null;
let activeModelId = DEFAULT_MODEL;
let activeRelay = DEFAULT_RELAY;
let ready = false;
let busy = false;
let requestId = 0;

function now(): string {
  return new Date().toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function trace(message: string, tone: "neutral" | "good" | "bad" = "neutral"): void {
  const empty = traceEl.querySelector(".trace-empty");
  if (empty) empty.remove();
  const li = document.createElement("li");
  const t = document.createElement("span");
  t.className = "trace-time";
  t.textContent = now();
  const m = document.createElement("span");
  m.className = `trace-msg${tone === "good" ? " good" : tone === "bad" ? " bad" : ""}`;
  m.textContent = message;
  li.append(t, m);
  traceEl.prepend(li);
  while (traceEl.children.length > 60) traceEl.lastElementChild?.remove();
}

function setStatus(text: string, isError = false): void {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function setProgress(pct: number, text: string): void {
  const clamped = Math.max(0, Math.min(100, pct));
  progressFill.style.width = `${clamped}%`;
  progressText.textContent = text;
}

function setPill(el: HTMLElement, text: string, tone: "neutral" | "ok" | "warn" = "neutral"): void {
  el.textContent = text;
  el.classList.toggle("ok", tone === "ok");
  el.classList.toggle("warn", tone === "warn");
}

function selectedModel(): ModelInfo {
  return MODELS.find((m) => m.id === modelSelect.value) ?? MODELS[1]!;
}

function renderModelMeta(): void {
  const m = selectedModel();
  modelMeta.textContent = `${m.params} · ${m.vram} vram · ${m.ctx} ctx · tool use: ${m.toolUse} · ${m.note}`;
}

function renderModelSelect(): void {
  modelSelect.innerHTML = "";
  for (const m of MODELS) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = `${m.label} (${m.params}, ${m.vram})`;
    opt.selected = m.id === DEFAULT_MODEL;
    modelSelect.append(opt);
  }
  renderModelMeta();
}

function renderModelTable(): void {
  modelTableBody.innerHTML = "";
  for (const m of MODELS) {
    const tr = document.createElement("tr");

    const nameTd = document.createElement("td");
    const name = document.createElement("div");
    name.className = "model-name";
    name.textContent = m.label;
    const id = document.createElement("span");
    id.className = "model-id";
    id.textContent = m.id;
    nameTd.append(name, id);

    const sizeTd = document.createElement("td");
    sizeTd.textContent = `${m.params} / ${m.vram}`;

    const ctxTd = document.createElement("td");
    ctxTd.textContent = m.ctx;

    const bestTd = document.createElement("td");
    bestTd.textContent = m.bestFor;

    const toolTd = document.createElement("td");
    const tag = document.createElement("span");
    tag.className = `tag${m.toolUse === "good" ? " good" : m.toolUse === "basic" ? " muted" : ""}`;
    tag.textContent = m.toolUse;
    toolTd.append(tag);

    const devTd = document.createElement("td");
    devTd.textContent = m.device;

    tr.append(nameTd, sizeTd, ctxTd, bestTd, toolTd, devTd);
    modelTableBody.append(tr);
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

function resetMetrics(): void {
  metrics.backend.textContent = "-";
  metrics.load.textContent = "-";
  metrics.tool.textContent = "-";
  metrics.total.textContent = "-";
  metrics.tps.textContent = "-";
  metrics.used.textContent = "-";
}

function syncButtons(): void {
  initBtn.disabled = busy;
  askBtn.disabled = !ready || busy;
  stopBtn.disabled = !busy;
  unloadBtn.disabled = busy;
  modelSelect.disabled = busy;
  relayInput.disabled = busy;
}

function setReadyState(next: boolean): void {
  ready = next;
  syncButtons();
}

function applyState(state: RuntimeState): void {
  switch (state.status) {
    case "idle":
      setStatus("idle");
      setPill(backendPill, "backend: unknown");
      break;
    case "probing":
      setStatus("probing runtime capabilities…");
      trace("probing runtime capabilities");
      break;
    case "loading_model":
      setPill(backendPill, `backend: ${state.backend}`);
      setStatus(`loading model (${state.backend}) ${state.progressPct}%`);
      setProgress(state.progressPct, `${state.progressPct}%`);
      break;
    case "ready":
      setPill(backendPill, `backend: ${state.backend}${state.fromCache ? " · cache" : ""}`, "ok");
      setStatus(`ready · ${state.backend}${state.fromCache ? " · warm cache" : " · loaded"}`);
      setProgress(100, state.fromCache ? "cached" : "loaded");
      metrics.backend.textContent = state.backend;
      metrics.load.textContent = `${state.modelLoadMs} ms`;
      setReadyState(true);
      break;
    case "inferring":
      setStatus(`inferring · ${state.phase}`);
      if (state.phase === "synthesis") trace("synthesizing grounded answer");
      break;
    case "calling_tool":
      setStatus(`calling tool · ${state.toolName}`);
      setPill(toolPill, "tool: web_search");
      trace(`tool call: web_search("${state.query}")`);
      break;
    case "error":
      setStatus(`error: ${state.message}`, true);
      setPill(backendPill, "backend: error", "warn");
      setReadyState(state.recoverable);
      trace(`error: ${state.message}`, "bad");
      break;
  }
}

async function makeRuntime(modelId: string, relayUrl: string): Promise<EdgeBridgeRuntime> {
  const sdk = await loadSdk();
  const rt = new sdk.EdgeBridgeRuntime(
    { modelId, relayUrl, preferredBackend: "webgpu", allowWasmFallback: true },
    { inference: new sdk.WebLlmAdapter(modelId), relay: new sdk.HttpRelayAdapter(relayUrl) },
  );
  rt.subscribe(applyState);
  return rt;
}

async function checkRelay(url: string): Promise<void> {
  setPill(relayPill, "relay: checking…");
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(url, {
      method: "OPTIONS",
      signal: ctrl.signal,
    });
    clearTimeout(t);
    if (res.ok || res.status === 204) {
      setPill(relayPill, "relay: reachable", "ok");
      trace(`relay reachable: ${url}`, "good");
    } else {
      setPill(relayPill, `relay: http ${res.status}`, "warn");
      trace(`relay responded ${res.status}: ${url}`, "neutral");
    }
  } catch {
    setPill(relayPill, "relay: offline", "warn");
    trace(`relay not reachable (local prompts still work): ${url}`);
  }
}

function detectEnv(): void {
  const hasGpu = typeof navigator !== "undefined" && "gpu" in navigator;
  if (hasGpu) {
    setPill(envPill, "webgpu: available", "ok");
    trace("webgpu detected");
  } else {
    setPill(envPill, "webgpu: unavailable (wasm fallback)", "warn");
    trace("webgpu not detected; wasm fallback will be tried");
  }
}

async function initModel(): Promise<void> {
  if (busy) return;
  activeModelId = selectedModel().id;
  activeRelay = relayInput.value.trim() || DEFAULT_RELAY;
  busy = true;
  setReadyState(false);
  syncButtons();
  resetMetrics();
  setPill(toolPill, "tool: none");
  renderSources([]);
  answerEl.textContent = "loading model…";
  setProgress(0, "starting");
  trace(`loading model: ${activeModelId}`);

  localStorage.setItem("edgebridge.relayUrl", activeRelay);
  if (activeRelay) void checkRelay(activeRelay);
  else { setPill(relayPill, "relay: off (local only)"); trace("no relay configured; live-search prompts will fail"); }

  try {
    setStatus("loading runtime…");
    trace("loading runtime module");
    runtime = await makeRuntime(activeModelId, activeRelay);
    await runtime.init();
    const state = runtime.getState();
    if (state.status === "ready") {
      trace(`model ready (${state.backend}, ${state.modelLoadMs} ms)`, "good");
      answerEl.textContent = "model ready. ask a question.";
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown init error";
    setStatus(`error: ${message}`, true);
    answerEl.textContent = "model load failed. see trace.";
    trace(`init failed: ${message}`, "bad");
    setReadyState(false);
  } finally {
    busy = false;
    syncButtons();
  }
}

async function ask(): Promise<void> {
  if (!runtime || busy) return;
  const prompt = promptEl.value.trim();
  if (!prompt) {
    setStatus("prompt is empty", true);
    return;
  }
  const myRequest = ++requestId;
  busy = true;
  syncButtons();
  setStatus("running…");
  setPill(toolPill, "tool: none");
  answerEl.textContent = "thinking…";
  renderSources([]);
  trace(`prompt: ${prompt.slice(0, 120)}${prompt.length > 120 ? "…" : ""}`);

  try {
    const result = await runtime.ask(prompt);
    if (myRequest !== requestId) return;
    answerEl.textContent = result.answer || "(empty answer)";
    renderSources(result.sources);
    metrics.backend.textContent = result.backend;
    metrics.load.textContent = `${result.metrics.modelLoadMs} ms`;
    metrics.tool.textContent = `${result.metrics.toolRoundtripMs} ms`;
    metrics.total.textContent = `${result.metrics.totalLatencyMs} ms`;
    metrics.tps.textContent = result.metrics.tokensPerSec > 0 ? result.metrics.tokensPerSec.toFixed(2) : "-";
    metrics.used.textContent = result.usedTool ? `yes (${result.toolQuery ?? "web_search"})` : "no";
    setPill(toolPill, result.usedTool ? "tool: web_search" : "tool: none", result.usedTool ? "ok" : "neutral");
    trace(
      `done · ${result.metrics.totalLatencyMs} ms · tool=${result.usedTool ? "yes" : "no"} · ${result.metrics.tokensPerSec.toFixed(1)} tok/s`,
      "good",
    );
  } catch (error) {
    if (myRequest !== requestId) return;
    const message = error instanceof Error ? error.message : "unknown error";
    setStatus(`error: ${message}`, true);
    answerEl.textContent = "request failed.";
    trace(`ask failed: ${message}`, "bad");
  } finally {
    if (myRequest === requestId) {
      busy = false;
      const state = runtime.getState();
      setReadyState(state.status === "ready");
      syncButtons();
    }
  }
}

function resetDemo(): void {
  requestId++;
  runtime = null;
  busy = false;
  setReadyState(false);
  setPill(backendPill, "backend: unknown");
  setPill(toolPill, "tool: none");
  setStatus("idle");
  setProgress(0, "not loaded");
  resetMetrics();
  renderSources([]);
  answerEl.textContent = "no answer yet. load a model, then ask.";
  initBtn.textContent = "load model";
  trace("reset");
  syncButtons();
}

function wireSamples(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = btn.dataset.prompt;
      if (p) {
        promptEl.value = p;
        promptEl.focus();
      }
    });
  });
}

function wireReveal(): void {
  const targets = document.querySelectorAll<HTMLElement>(".step, .cap-card, .code-card, .visual-card, .panel, .live-data");
  for (const el of targets) el.classList.add("reveal");
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefersReduced && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    for (const el of targets) observer.observe(el);
  } else {
    for (const el of targets) el.classList.add("is-visible");
  }
}

async function loadLiveData(): Promise<void> {
  const weatherValue = document.querySelector<HTMLElement>("#live-weather-value");
  const weatherMeta = document.querySelector<HTMLElement>("#live-weather-meta");
  const btcValue = document.querySelector<HTMLElement>("#live-btc-value");
  const btcMeta = document.querySelector<HTMLElement>("#live-btc-meta");
  const hnValue = document.querySelector<HTMLElement>("#live-hn-value");
  const hnLink = document.querySelector<HTMLAnchorElement>("#live-hn-link");

  const weather = async () => {
    if (!weatherValue) return;
    try {
      const geoRes = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=Prague&count=1&language=en&format=json");
      const geo = await geoRes.json() as { results?: Array<{ name: string; country?: string; latitude: number; longitude: number }> };
      const place = geo.results?.[0];
      if (!place) throw new Error("no location");
      const wxRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&timezone=auto`);
      const wx = await wxRes.json() as { current?: { temperature_2m?: number; apparent_temperature?: number; wind_speed_10m?: number; weather_code?: number; time?: string } };
      const c = wx.current;
      const codes: Record<number,string> = {0:"clear sky",1:"mainly clear",2:"partly cloudy",3:"overcast",45:"fog",48:"rime fog",51:"light drizzle",61:"light rain",63:"rain",71:"snow",80:"rain showers",95:"thunderstorm"};
      const label = codes[c?.weather_code ?? -1] ?? "current conditions";
      weatherValue.textContent = `${c?.temperature_2m ?? "?"}°C · ${label}`;
      if (weatherMeta) weatherMeta.textContent = `feels ${c?.apparent_temperature ?? "?"}°C · wind ${c?.wind_speed_10m ?? "?"} km/h · ${c?.time ?? ""} · open-meteo`;
    } catch {
      weatherValue.textContent = "unavailable";
      if (weatherMeta) weatherMeta.textContent = "could not fetch open-meteo";
    }
  };

  const btc = async () => {
    if (!btcValue) return;
    try {
      const res = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true");
      const data = await res.json() as Record<string, { usd?: number; usd_24h_change?: number }>;
      const b = data.bitcoin;
      const e = data.ethereum;
      const fmt = (n?: number) => n === undefined ? "?" : n.toLocaleString("en-US", { maximumFractionDigits: 0 });
      const ch = (n?: number) => n === undefined ? "" : ` (${n >= 0 ? "+" : ""}${n.toFixed(2)}%)`;
      btcValue.textContent = `BTC $${fmt(b?.usd)}${ch(b?.usd_24h_change)}`;
      if (btcMeta) btcMeta.textContent = `ETH $${fmt(e?.usd)}${ch(e?.usd_24h_change)} · coingecko`;
    } catch {
      btcValue.textContent = "unavailable";
      if (btcMeta) btcMeta.textContent = "could not fetch coingecko";
    }
  };

  const hn = async () => {
    if (!hnValue) return;
    try {
      const idsRes = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json");
      const ids = await idsRes.json() as number[];
      const id = ids[0];
      if (!id) throw new Error("no id");
      const itemRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`);
      const item = await itemRes.json() as { title?: string; url?: string; score?: number; by?: string };
      hnValue.textContent = item.title ?? "untitled";
      if (hnLink) { hnLink.href = item.url ?? `https://news.ycombinator.com/item?id=${id}`; hnLink.textContent = `${item.score ?? 0} points · hacker news`; }
    } catch {
      hnValue.textContent = "unavailable";
    }
  };

  await Promise.allSettled([weather(), btc(), hn()]);
}

function main(): void {
  renderModelSelect();
  renderModelTable();
  const savedRelay = localStorage.getItem("edgebridge.relayUrl");
  relayInput.value = savedRelay ?? DEFAULT_RELAY;
  relayInput.placeholder = DEFAULT_RELAY || "https://your-relay.workers.dev/v1/tools/search";
  detectEnv();
  wireSamples();
  wireReveal();
  resetMetrics();
  renderSources([]);
  if (!relayInput.value.trim()) {
    setPill(relayPill, "relay: set url for live search");
    trace("no relay configured (local prompts still work)");
  }
  void loadLiveData();
  document.querySelector<HTMLButtonElement>("#refresh-live")?.addEventListener("click", () => { void loadLiveData(); trace("refreshed live data"); });

  modelSelect.addEventListener("change", () => {
    renderModelMeta();
    if (ready || runtime) {
      trace("model changed — load model to apply");
      setReadyState(false);
    }
  });

  initBtn.addEventListener("click", () => { void initModel(); });
  askBtn.addEventListener("click", () => { void ask(); });
  stopBtn.addEventListener("click", () => {
    requestId++;
    busy = false;
    const state = runtime?.getState();
    setReadyState(state?.status === "ready");
    setStatus("stopped (local result ignored)");
    trace("stopped by user", "bad");
    syncButtons();
  });
  unloadBtn.addEventListener("click", resetDemo);
  clearTraceBtn.addEventListener("click", () => {
    traceEl.innerHTML = '<li class="trace-empty">events will appear here.</li>';
  });

  relayInput.addEventListener("change", () => {
    const url = relayInput.value.trim();
    localStorage.setItem("edgebridge.relayUrl", url);
    if (url) void checkRelay(url);
    else setPill(relayPill, "relay: set url for live search");
  });

  promptEl.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (!askBtn.disabled) void ask();
    }
  });

  trace("demo ready. select a model and load it.");
  syncButtons();
}

main();
