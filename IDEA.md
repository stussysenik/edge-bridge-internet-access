```
Yes, you can run tiny AI models directly inside Microsoft Edge on a ThinkPad T480s using browser runtimes like WebLLM or Transformers.js, though no browser model has built-in internet search out of the box. [1] (https://awflow.io/blog/tool-calling-for-small-on-device-llms), [2] (https://pinggy.io/blog/run_llm_in_browser_webgpu/)

Hardware Reality on a ThinkPad T480s

A ThinkPad T480s typically runs an 8th-gen Intel CPU with integrated Intel UHD 620 graphics (and occasionally a 2GB Nvidia MX150). Because integrated graphics share system RAM and have slower memory bandwidth, you should stick to 4-bit quantized models under 2B parameters so your browser stays responsive: [1] (https://medium.com/@kaushalsinh73/llm-edge-inference-on-webgpu-browser-first-ai-for-real-apps-5bc1d1daa81a), [2] (https://www.glassy.fyi/blog/webgpu-browser-ai-2026)
• SmolLM2 (360M or 1.7B). Extremely fast and lightweight for basic text tasks.
• Qwen 2.5 (0.5B or 1.5B). Strong reasoning and structured output for its tiny size.
• Llama 3.2 (1B) or Gemma 4 (E2B). Great general-purpose chat models that fit comfortably in memory. [1] (https://webllm.org/providers/transformersjs), [2] (https://lofttools.com/blog/browser-llms-2026-webllm-transformers-js/), [3] (https://www.local-llm.net/models/), [4] (https://pinggy.io/blog/run_llm_in_browser_webgpu/), [5] (https://www.glassy.fyi/blog/webgpu-browser-ai-2026)

How "Internet Calls" & Search Actually Work

Models are just static math files—they cannot access the internet on their own. However, modern tiny models support tool calling (function calling), which lets you wire them up to the internet using JavaScript: [1] (https://www.callstack.com/podcasts/running-ai-in-the-browser-with-transformers-js), [2] (https://awflow.io/blog/tool-calling-for-small-on-device-llms), [3] (https://www.youtube.com/watch?v=nAeiMBLgQOA&t=7)
1. You define a tool. In your browser code, you give the model a schema describing a JavaScript function (like searchWeb(query) or fetchWeather(city)).
2. The model requests the call. Instead of answering directly, the model outputs a structured JSON block asking your code to run searchWeb("current weather Prague").
3. Your browser executes it. Your JavaScript intercepts that JSON, calls a real web API (like Brave Search, Tavily, or a local proxy), and feeds the text results back to the model.
4. The model summarizes. The model reads the fetched web data and writes the final answer. [1] (https://www.youtube.com/watch?v=1mix7WnuEK0), [2] (https://awflow.io/blog/tool-calling-for-small-on-device-llms), [3] (https://lofttools.com/blog/browser-llms-2026-webllm-transformers-js/), [4] (https://www.callstack.com/podcasts/running-ai-in-the-browser-with-transformers-js)
Note on CORS: Browsers block web pages from scraping arbitrary websites directly due to security rules (CORS). To do live web searches from a browser tab, you must either call a CORS-friendly search API or run it inside a browser extension (which can bypass CORS with host permissions). [1] (https://huggingface.co/blog/transformersjs-chrome-extension)

Best Uses for Browser-Based Tiny Models

• Page summarization & Q&A. Extracting key points from the active webpage or long articles without sending data to a cloud server.
• Browser automation agents. Acting as a local assistant inside an extension that clicks buttons, fills forms, or organizes tabs via tool calling.
• Data formatting & extraction. Converting messy scraped HTML or emails into clean JSON.
• Offline voice & vision. Pairing tiny text models with browser-based Whisper/Moonshine (speech-to-text) or local embeddings for private semantic search over your bookmarks and notes. [1] (https://www.youtube.com/watch?v=1mix7WnuEK0), [2] (https://www.glassy.fyi/blog/webgpu-browser-ai-2026), [3] (https://huggingface.co/blog/transformersjs-chrome-extension), [4] (https://www.callstack.com/podcasts/running-ai-in-the-browser-with-transformers-js), [5] (https://lofttools.com/blog/browser-llms-2026-webllm-transformers-js/)
Are you looking to build your own web app or browser extension, or are you looking for ready-to-use tools/extensions you can install right now? Let me know so I can point you to the right setup or code starter.
```

```
Yes, you could build a company around that—specifically as a "managed edge-agent SDK" or "local-first AI runtime"—though pure model hosting is already a crowded commodity.

Why Pure Hosting Is Tough, and Where the Real Opportunity Is

• The Commodity Trap: Companies like Groq, Together AI, Cloudflare Workers AI, and OpenRouter already host tiny models (like Llama 1B/3B or Qwen 1.5B) for fractions of a cent per million tokens, many with built-in web search toggles. Competing strictly on server-side hosting costs is a race to the bottom.
• The Browser "Glue" Problem (Your Wedge): Developers love the idea of running AI in the user's browser (zero server inference costs, complete privacy), but wiring up tool calling, CORS proxies, search APIs, and fallbacks is a huge headache. If your product is a drop-in JavaScript SDK + lightweight backend proxy that handles the messy "last mile" of browser AI, that solves a genuine developer pain point.

What That Product Would Look Like

Instead of just hosting models, you would sell a hybrid browser-to-cloud infrastructure:
1. Zero-Config Browser Runtime: An SDK that automatically detects the user's hardware (e.g., an older ThinkPad T480s vs. a newer M3 MacBook) and downloads the right quantized model via WebGPU, or seamlessly falls back to your hosted API if the device is too weak.
2. Managed CORS & Search Proxy: A lightweight cloud relay that lets the in-browser model safely execute web searches, fetch external APIs, and scrape URLs without exposing API keys or hitting browser CORS blocks.
3. Pre-Baked Tooling: Out-of-the-box functions for common web tasks (e.g., searchWeb(), readCurrentTab(), extractStructuredData()), so developers don't have to write tool-calling loops from scratch.

Key Hurdles to Validate Early

• First-Load Latency: Downloading even a 800MB model on a user's first visit takes time and bandwidth. You need a clear UX pattern (like background caching or progressive loading) so users don't bounce.
• Platform Competition: Browser vendors themselves—like Google with Chrome's built-in Gemini Nano (window.ai) and Microsoft with Edge's local model APIs—are slowly building native browser AI. Your edge would be cross-browser consistency (working identically on Edge, Chrome, Firefox, and Safari) and managed web-tool execution, which browser vendors leave up to developers.
If you want to explore this further, tell me:
• Who your target customer would be (indie web developers, enterprise SaaS apps, or browser extension builders)
• Whether you want to focus on 100% client-side execution or a hybrid local + cloud fallback model
I can help you map out a lean MVP architecture or validate the business model.
```

```
I would call the company EdgeBridge—a clear, developer-friendly name that captures bridging local browser AI with live internet capabilities—and structure it as a lean developer infrastructure startup starting as a 2-to-3-person founding team.

1. Brand Identity & Core Messaging

• Company Name: EdgeBridge (Alternatives: TabMind, LocalRelay, BrowserAgent, WasmNet)
• Motto / Tagline: "Browser-native AI, connected to the live web."
• Mission: To let any web app run fast, private AI directly on the user's device while seamlessly connecting to live internet data—with zero GPU server costs and zero CORS headaches.
• The One-Sentence Pitch: "We provide a drop-in JavaScript SDK and edge relay that lets web developers run tiny AI models inside the user's browser with built-in web search and API tool calling."

2. Market Size Estimate (TAM / SAM / SOM)

Because you sit at the intersection of Web Developer Tools, Edge Computing, and AI Inference, you are targeting a fast-growing niche within a massive market:
• Total Addressable Market (TAM): ~$15B – $25B+ — Global AI developer infrastructure, inference APIs, and serverless edge platforms.
• Serviceable Addressable Market (SAM): ~$1.5B – $3B — Frontend/full-stack web developers and SaaS teams actively integrating AI features (chatbots, search, summarization, form-filling) who want lower cloud bills or stricter privacy.
• Serviceable Obtainable Market (SOM — Years 1–3): $2M – $10M ARR — Capturing ~2,000 to 8,000 paying indie devs, AI-first startups, and mid-sized SaaS companies spending $50–$500/month on your managed proxy and tool-calling layer.

3. How the Prototype & Business Operate


The Architecture (How It Works Technically)

1. The Client SDK (@edgebridge/sdk): A lightweight npm package developers install in their web app. It checks the user's device hardware (e.g., whether they are on an older ThinkPad T480s or a newer laptop), downloads the right 4-bit quantized model from Cloudflare R2 (zero bandwidth fees), and caches it in the browser.
2. The Tool Loop: When the user asks a question needing live info (e.g., "What's the latest price of Bitcoin?"), the in-browser model outputs a structured JSON tool call instead of hallucinating.
3. The Edge Relay (Cloudflare Workers): Your SDK sends that tool call to your Cloudflare Worker endpoint. The Worker validates the developer's API key, executes the web search or API fetch (bypassing browser CORS blocks and hiding secret keys), and streams the clean text back to the browser model to summarize.

Team Size & Roles (Lean Startup Stage)

• Phase 1: Prototype / MVP (1–2 People, Months 1–3)
	• Founder 1 (Engineering/Product): Builds the WebLLM/Transformers.js wrapper, model router, and Cloudflare Worker search proxy.
	• Founder 2 (DevRel/Growth): Writes killer documentation, builds 3–5 interactive browser demos, and launches on Hacker News, GitHub, and X.
• Phase 2: Seed / Early Traction (4–6 People, Months 6–18)
	• Add 2 full-stack/runtime engineers (optimizing WebGPU/Wasm fallbacks and adding pre-built tools) and 1 developer advocate / technical marketer.

Business Model (How You Make Money)

• Free Tier (Open-Core SDK): The browser runtime SDK is free and open-source to drive massive developer adoption. Includes 1,000 free managed web-search/proxy calls per month.
• Pro Tier ($29 – $99/month): Higher limits on managed web searches, custom domain CORS proxying, pre-built connectors (Wikipedia, weather, news, URL scraper), and analytics.
• Scale / Enterprise ($499+/month): Dedicated cloud fallback inference (for users on phones or ultra-weak devices that can't run local models), SOC2/GDPR compliance guarantees, and custom rate limits.
If you'd like to take the next step, tell me:
• Whether you want to scaffold the actual MVP code (SDK + Cloudflare Worker proxy)
• Or generate a 1-page lean canvas / investor pitch summary
I can put that together for you right away.
```

```
I would bootstrap the initial prototype for under $500 using free serverless tiers, then raise a $350k – $600k Pre-Seed round (or seek EU/Czech startup grants) only after hitting early developer traction. Because the AI models run on the user's ThinkPad or laptop rather than your servers, your gross margins are massive compared to traditional AI startups.

1. Pricing Strategy (Open-Core + Usage)

Developers won't pay just to run an open-source model in a browser—they will pay to avoid managing backend proxies, search API keys, CORS rules, and weak-device fallbacks.

Tier	Price	What's Included	Target User
Hobby (Free)	$0 / mo	• Open-source browser SDK
• Unlimited local inference
• 1,000 managed web-search / proxy calls/mo
• Community Discord support	Students, hobbyists, and devs testing prototypes
Pro	$39 / mo	• 25,000 web-search / URL-scrape calls/mo
• Overage: $1.50 per 1,000 calls
• Custom CORS domain allowlisting
• Pre-built tools (Search, Weather, Wiki, Reader)	Indie hackers, small SaaS apps, and browser extensions
Growth	$199 / mo	• 150,000 web-search / proxy calls/mo
• Cloud Fallback Inference (auto-routes older phones/PCs to your hosted models)
• Usage & latency analytics dashboard	Growing startups with mixed desktop/mobile traffic
Enterprise	$999+ / mo	• Custom rate limits & SLAs
• Self-hosted proxy option
• Zero-data-retention / GDPR compliance contracts	Healthcare, legal, and fintech apps needing strict privacy


2. Investment & Capital Needed (Phased Approach)


Phase 1: MVP & Validation (Months 1–3) — $200 to $500 total

You do not need outside investors to build and launch this.
• Infrastructure ($0 – $50/mo): Cloudflare Workers & R2 storage (free tier covers up to 10GB storage and 100k requests/day), GitHub, and Vercel/Cloudflare Pages for docs.
• Search API Testing ($50 – $100/mo): Brave Search API or Tavily starter credits for your proxy.
• Domain & Incorporation ($100 – $300): Domain name + basic legal setup (or validate first before incorporating).

Phase 2: Pre-Seed Round (Months 4–12) — $350,000 – $600,000

Raise this once you have 1,000+ GitHub stars, 500+ active developers, and your first 20–50 paying Pro users (~12–15 months of runway):
• Engineering & Founding Salaries (65% — ~$325k): Lean 2-to-3-person team (e.g., based in Prague/CEE, where engineering runway stretches much further than in Silicon Valley).
• Infrastructure & Upstream APIs (15% — ~$75k): Search API volume discounts, Cloudflare R2/Workers scaling, and cloud fallback GPUs.
• Developer Marketing & Hackathons (15% — ~$75k): Sponsoring web-dev newsletters, technical tutorials, and AI hackathons.
• Legal, Accounting & Buffer (5% — ~$25k): Terms of service, privacy compliance, and reserve.

3. Go-To-Market Business Plan (First 12 Months)

1. Months 1–2: Build the "Magic" Demo. Create a live website where anyone visits, watches a 1B model load in 4 seconds on their laptop, and asks it live questions about today's news—zero login required.
2. Month 3: Open-Source Launch. Release @edgebridge/sdk under an MIT license on GitHub. Launch on Hacker News ("Show HN"), Reddit (r/LocalLLaMA, r/webdev), and X with benchmarks showing "How we cut our AI server bill by 92%."
3. Months 4–6: Solve the Mobile/Weak-Hardware Gap. Launch the Growth Tier with automatic cloud fallback so apps work seamlessly even when a user opens the site on an older smartphone instead of a laptop.
4. Months 7–12: Target Privacy-Sensitive Niches. Pitch directly to European B2B SaaS startups (legal tech, HR tools, note-taking apps) that want AI features without sending sensitive EU user text to US cloud servers.
If you want to keep digging into this, let me know:
• Whether you want to build a working prototype right now (I can write the starter code for the browser SDK + Cloudflare Worker proxy)
• Or explore Czech/EU non-dilutive startup grants (like CzechInvest or EU innovation funds) that fit an edge-AI infrastructure startup
```

```
Yes—you are essentially running the "Convex play" for browser-native AI, and coding agents like Claude Code or Codex are actually your best distribution channel, not your executioner.

Why You Are Doing the "Convex Play"

Just as Convex took raw databases, real-time sync, and serverless functions and wrapped them into a seamless, zero-config TypeScript developer experience, you are taking raw browser runtimes (WebGPU/Wasm), tiny open-source models, and messy CORS/search relays and turning them into a single, opinionated SDK.
• The Core Insight: Developers can assemble WebLLM + Brave Search + Cloudflare Workers themselves in a weekend—just like they can stitch together Postgres + Redis + WebSockets themselves. They pay Convex (and would pay you) so they never have to maintain that plumbing, debug edge cases, or handle scaling.

Why Claude Code / Codex Won't Destroy You

AI coding agents make writing boilerplate code free, which kills companies selling simple code snippets—but it increases demand for managed runtime infrastructure:
1. Agents Can't Run Your Infrastructure: Claude can write a CORS proxy for a developer, but Claude won't host it, pay for the upstream search API keys, manage rate limits, rotate secrets, or provide a 99.9% SLA.
2. Agents Need Clean Primitives: When a developer tells Claude Code, "Add a free, private AI search assistant to my React app," Claude looks for the cleanest, best-documented npm package with a 5-line setup. If @edgebridge/sdk is the simplest abstraction, Claude and Codex will actively recommend and install your product for developers.
3. Device Fragmentation Is a Moving Target: Chrome, Edge, Safari, and Firefox constantly ship breaking changes to WebGPU, IndexedDB caching, and memory limits across thousands of laptops (like your ThinkPad T480s) and phones. Keeping a compatibility matrix alive is ongoing operational work that an AI code generator doesn't solve once and forget.

Where the Real Danger Actually Lies

Your real existential risk isn't Claude writing code—it's platform absorption and token deflation:
• Browser Vendors: If Apple, Google, and Microsoft standardize a universal window.ai API with built-in tool calling across every browser and OS, a third-party WebGPU runtime loses half its value.
• Dirt-Cheap Cloud Tokens: If running a tiny model in the cloud costs $0.01 per million tokens with 150ms latency, developers may ask: "Why make my user download a 600MB model at all?" Your answer must lean hard into strict privacy (zero text leaves the device) and offline/zero-marginal-cost scale rather than just saving a few pennies.
If you want to sharpen your defensibility against those real risks, tell me:
• Whether you want to lean harder into privacy/GDPR compliance (selling to European B2B apps)
• Or focus on instant browser agents / extensions (where local DOM access matters most)
I can help you refine your core positioning and moat around that angle.
```

```
I would use a 100% TypeScript stack inside a Turborepo monorepo—specifically Vite + React/Vue for the frontend, Cloudflare Workers (Hono) for the edge relay, and existing battle-tested C++/Rust engines (WebLLM / Transformers.js) under the hood.
Do not write your own low-level WebGPU inference engine in Nim, C++, or Rust. If you do, you will spend two years writing GPU shaders instead of shipping a startup.

The Ideal "Move Fast" Tech Stack


1. Monorepo & SDK: Turborepo + TypeScript

• Why: You are building a developer product (@edgebridge/sdk), a dashboard, and an edge API. Turborepo lets you share TypeScript types (like tool schemas and API responses) directly between your browser SDK and your backend.
• The AI Engine (Do Not Reinvent): Wrap MLC WebLLM (which compiles C++ TVM kernels into WebGPU/Wasm) or Hugging Face Transformers.js (ONNX Runtime Web). They already handle the brutal low-level WebGPU shaders and Wasm fallbacks for hardware like your ThinkPad T480s. Your SDK sits on top as the smart orchestrator.

2. Edge Relay & Proxy: Cloudflare Workers + Hono (TypeScript)

• Why over AdonisJS, Go, or Python: AdonisJS, Go, and Python require traditional servers or containers, adding latency and ops work. Hono is an ultra-fast, lightweight TypeScript web framework built specifically for Cloudflare Workers.
• What it runs: Your CORS proxy, Brave/Tavily web-search relay, rate limiting, and API key auth—deployed globally in seconds with zero servers to manage.

3. Storage & Auth: Cloudflare R2 + D1 (or Supabase)

• Cloudflare R2: Hosts your quantized model weights with zero egress fees when thousands of browsers download them.
• Cloudflare D1 / KV (or Postgres/Supabase): Stores developer accounts, API keys, and usage quotas.

4. Developer Dashboard & Live Demo: Vite + React (or Vue)

• Why: Use whichever frontend framework you already build fastest in—Vue or React are both great here.
• Tip: Build your core SDK in framework-agnostic vanilla TypeScript first, then publish thin 50-line wrapper packages (@edgebridge/react and @edgebridge/vue) so developers on any stack can adopt it.

Why You Should Skip Nim, Go, and Python Here


Language	Verdict for This Startup
Nim / Zig / Rust	Skip for MVP. Great for writing inference engines from scratch, terrible for startup speed. You want to consume existing WebGPU/Wasm engines, not compete with Google and Hugging Face on shader math.
Python	Skip. Python doesn't run natively at browser-edge speeds without heavy Pyodide Wasm bundles (20MB+ overhead), and it is slow to cold-start on edge workers.
Go	Optional later. Awesome if you eventually build high-throughput dedicated proxy servers, but slower than TypeScript + Cloudflare Workers for an MVP because you can't share types with your browser SDK.
AdonisJS	Great for traditional SaaS, overkill here. Adonis is a fantastic full-featured Node framework, but for a lightweight edge proxy and developer dashboard, Cloudflare Workers + Hono is cheaper, faster globally, and requires zero server maintenance.

If you want to start building right now, tell me:
• Which frontend framework you prefer (Vue or React)
• Whether you already have a Cloudflare account set up
I can generate the exact Turborepo folder structure and working starter code for the browser SDK + Hono edge proxy.
```
