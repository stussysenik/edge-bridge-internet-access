import "./tokens.css";
import "./styles.css";
import type { Backend, ChatMessage, WebLlmAdapter } from "@edgebridge/sdk";
import { rankChunks, splitIntoChunks } from "./retrieval";

interface ModelEntry {
  id: string;
  label: string;
  note: string;
}

const MODELS: ModelEntry[] = [
  { id: "Qwen2.5-0.5B-Instruct-q4f16_1-MLC", label: "qwen2.5 0.5b · fastest", note: "smallest download, weaker answers" },
  { id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC", label: "qwen2.5 1.5b · default", note: "better synthesis, ~1 gb download" },
];

const SAMPLE_DOC = `RESIDENTIAL LEASE AGREEMENT (short form)

1. Parties and property. This lease is between the landlord, Silva Properties s.r.o., and the tenant named on the signature page, for apartment 4B at Vinohradska 118, Prague. The apartment is rented as a whole. Two named occupants may live there; guests staying longer than 14 days must be registered.

2. Term. The lease runs for 12 months starting 1 March 2027 and renews for another 12 months unless either side gives written notice at least 60 days before the end date.

3. Rent and deposit. Monthly rent is 24,000 CZK, due by the 5th of each month. The security deposit is one month's rent and is returned within 30 days of the final inspection, minus documented damage or unpaid rent. A late payment carries a 150 CZK per-day fee after a 7-day grace period.

4. Utilities. Water, heating and building services are billed quarterly by the landlord based on actual meter readings. Electricity is in the tenant's own name and contract.

5. Pets and smoking. One cat or dog under 20 kg is allowed with written consent and an additional 5,000 CZK deposit. Smoking inside the apartment and in the staircase is prohibited.

6. Repairs and maintenance. The tenant reports defects in writing. The landlord fixes anything that costs more than 2,000 CZK or affects heating, water or safety within 14 days. Small fixes under that amount are the tenant's duty.

7. Subletting. Subletting the whole apartment is not allowed. A single room may be sublet for up to 6 months with the landlord's written approval.

8. Parking. One parking spot in the courtyard (spot 12) is included. A second spot costs 1,200 CZK per month and depends on availability.

9. Ending the lease. Either side may end the lease early for serious breach after a written warning and 15 days to fix it. The tenant may leave early with 2 months' notice, but then the deposit covers the remaining gap until a replacement tenant is found.

10. Signatures. Both sides confirm they read all pages. Oral promises are not part of this lease.`;

function mustGet<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`store ui missing required element: ${selector}`);
  return el;
}

const envPill = mustGet<HTMLElement>("#env-pill");
const backendPill = mustGet<HTMLElement>("#backend-pill");
const modelSelect = mustGet<HTMLSelectElement>("#model-select");
const modelNote = mustGet<HTMLElement>("#model-note");
const loadBtn = mustGet<HTMLButtonElement>("#load-btn");
const askBtn = mustGet<HTMLButtonElement>("#ask-btn");
const docEl = mustGet<HTMLTextAreaElement>("#doc");
const docCount = mustGet<HTMLElement>("#doc-count");
const sampleBtn = mustGet<HTMLButtonElement>("#sample-btn");
const questionEl = mustGet<HTMLInputElement>("#question");
const statusEl = mustGet<HTMLElement>("#status");
const progressFill = mustGet<HTMLElement>("#progress-fill");
const answerEl = mustGet<HTMLElement>("#answer");
const passagesEl = mustGet<HTMLOListElement>("#passages");
const metricsEl = mustGet<HTMLElement>("#metrics");

type Sdk = typeof import("@edgebridge/sdk");
let sdkPromise: Promise<Sdk> | null = null;
function loadSdk(): Promise<Sdk> {
  sdkPromise ??= import("@edgebridge/sdk");
  return sdkPromise;
}

let adapter: WebLlmAdapter | null = null;
let activeModelId: string | null = null;
let loadMs = 0;
let busy = false;

function setStatus(text: string, isError = false): void {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
}

function setProgress(pct: number | null): void {
  progressFill.style.width = pct === null ? "0%" : `${Math.max(0, Math.min(100, pct))}%`;
}

function setBackendPill(text: string, tone: "neutral" | "ok" | "warn" = "neutral"): void {
  backendPill.textContent = text;
  backendPill.classList.toggle("ok", tone === "ok");
  backendPill.classList.toggle("warn", tone === "warn");
}

function syncControls(): void {
  loadBtn.disabled = busy;
  askBtn.disabled = busy || adapter === null;
  modelSelect.disabled = busy;
  sampleBtn.disabled = busy;
}

function renderModelSelect(): void {
  modelSelect.innerHTML = "";
  for (const model of MODELS) {
    const option = document.createElement("option");
    option.value = model.id;
    option.textContent = model.label;
    option.selected = model.id === MODELS[1]?.id;
    modelSelect.append(option);
  }
  renderModelNote();
}

function renderModelNote(): void {
  const model = MODELS.find((m) => m.id === modelSelect.value) ?? MODELS[1];
  modelNote.textContent = model ? `· ${model.note}` : "";
}

function renderPassages(passages: Array<{ index: number; text: string }>): void {
  passagesEl.innerHTML = "";
  for (const passage of passages) {
    const li = document.createElement("li");
    const idx = document.createElement("span");
    idx.className = "idx";
    idx.textContent = `[${passage.index}]`;
    const text = document.createElement("span");
    text.textContent = passage.text.length > 160 ? `${passage.text.slice(0, 160)}…` : passage.text;
    li.append(idx, text);
    passagesEl.append(li);
  }
}

function renderMetrics(entries: Array<[string, string]>): void {
  metricsEl.innerHTML = "";
  for (const [key, value] of entries) {
    const dt = document.createElement("dt");
    dt.textContent = key;
    const dd = document.createElement("dd");
    dd.textContent = value;
    metricsEl.append(dt, dd);
  }
}

function updateDocCount(): void {
  docCount.textContent = `${docEl.value.length.toLocaleString("en-US")} chars`;
}

async function loadModel(): Promise<void> {
  if (busy) return;
  busy = true;
  activeModelId = modelSelect.value;
  loadMs = 0;
  syncControls();
  setBackendPill("backend: loading");
  setProgress(0);
  setStatus("loading model…");
  try {
    const sdk = await loadSdk();
    adapter = new sdk.WebLlmAdapter(activeModelId);
    const result = await adapter.init("webgpu", true, (progress) => {
      setProgress(progress.progressPct);
      setStatus(`loading (${progress.backend}) ${progress.progressPct}%`);
    });
    loadMs = result.modelLoadMs;
    setBackendPill(`backend: ${result.backend}`, "ok");
    setStatus(`ready · ${result.backend} · ${loadMs} ms`);
    setProgress(null);
  } catch (error) {
    adapter = null;
    const message = error instanceof Error ? error.message : "unknown load error";
    setBackendPill("backend: error", "warn");
    setStatus(`load failed: ${message}`, true);
    setProgress(null);
  } finally {
    busy = false;
    syncControls();
  }
}

async function ask(): Promise<void> {
  if (!adapter || busy) return;
  const doc = docEl.value.trim();
  const question = questionEl.value.trim();
  if (doc.length === 0) {
    setStatus("paste a document first", true);
    docEl.focus();
    return;
  }
  if (question.length === 0) {
    setStatus("ask a question first", true);
    questionEl.focus();
    return;
  }

  busy = true;
  syncControls();
  setStatus("running…");
  answerEl.textContent = "thinking…";
  passagesEl.innerHTML = "";
  metricsEl.innerHTML = "";

  const chunks = splitIntoChunks(doc);
  const ranked = rankChunks(question, chunks, 2);
  const passages = ranked.length > 0 ? ranked : chunks.slice(0, 2);
  const context = passages.map((c) => `[${c.index}] ${c.text}`).join("\n\n");
  const messages: ChatMessage[] = [
    {
      role: "system",
      content:
        "you answer questions about the document passages. use only those passages. cite passage numbers in square brackets like [1]. if the answer is not there, say you don't know. be concise and plain.",
    },
    { role: "user", content: `passages:\n\n${context}\n\nquestion: ${question}` },
  ];

  const started = performance.now();
  try {
    const result = await adapter.generate(messages);
    const totalMs = Math.round(performance.now() - started);
    answerEl.textContent = result.text.trim() || "(empty answer)";
    renderPassages(passages);
    renderMetrics([
      ["load", `${loadMs} ms`],
      ["tok/s", result.tokensPerSec > 0 ? result.tokensPerSec.toFixed(2) : "-"],
      ["answer", `${totalMs} ms`],
      ["passages", String(passages.length)],
    ]);
    setStatus("done");
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown ask error";
    answerEl.textContent = "request failed.";
    setStatus(`ask failed: ${message}`, true);
  } finally {
    busy = false;
    syncControls();
  }
}

function main(): void {
  const hasWebGpu = typeof navigator !== "undefined" && "gpu" in navigator;
  envPill.textContent = hasWebGpu ? "webgpu: available" : "webgpu: unavailable · wasm fallback";
  envPill.classList.toggle("ok", hasWebGpu);
  envPill.classList.toggle("warn", !hasWebGpu);

  renderModelSelect();
  updateDocCount();
  syncControls();

  modelSelect.addEventListener("change", () => {
    renderModelNote();
    if (activeModelId && modelSelect.value !== activeModelId) {
      adapter = null;
      setBackendPill("backend: reload needed");
      setStatus("model changed. load it to apply.");
      syncControls();
    }
  });

  loadBtn.addEventListener("click", () => { void loadModel(); });
  askBtn.addEventListener("click", () => { void ask(); });
  sampleBtn.addEventListener("click", () => {
    docEl.value = SAMPLE_DOC;
    updateDocCount();
    questionEl.focus();
  });
  docEl.addEventListener("input", updateDocCount);
  questionEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !askBtn.disabled) {
      event.preventDefault();
      void ask();
    }
  });
}

main();
