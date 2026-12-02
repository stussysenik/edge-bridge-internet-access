import { BraveSearchAdapter } from "./braveSearchAdapter.js";
import { createApp } from "./app.js";
import type { SearchPort, SearchResult } from "./domain.js";

type WorkerEnv = {
  BRAVE_API_KEY?: string;
  SEARCH_PROVIDER?: string;
};

class EmptySearchAdapter implements SearchPort {
  async search(): Promise<SearchResult[]> {
    return [];
  }
}

export default {
  fetch(request: Request, env: WorkerEnv): Response | Promise<Response> {
    const provider = (env.SEARCH_PROVIDER ?? "brave").toLowerCase();
    const searchPort: SearchPort =
      provider === "brave" && env.BRAVE_API_KEY
        ? new BraveSearchAdapter(env.BRAVE_API_KEY)
        : new EmptySearchAdapter();

    const app = createApp({ searchPort });
    return app.fetch(request);
  },
};
