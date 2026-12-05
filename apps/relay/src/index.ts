import { BraveSearchAdapter } from "./braveSearchAdapter.js";
import { FreeLiveAdapter } from "./freeLiveAdapter.js";
import { createApp } from "./app.js";
import type { SearchPort } from "./domain.js";

type WorkerEnv = {
  BRAVE_API_KEY?: string;
  SEARCH_PROVIDER?: string;
};

export default {
  fetch(request: Request, env: WorkerEnv): Response | Promise<Response> {
    const provider = (env.SEARCH_PROVIDER ?? "auto").toLowerCase();
    const searchPort: SearchPort =
      provider === "brave" && env.BRAVE_API_KEY
        ? new BraveSearchAdapter(env.BRAVE_API_KEY)
        : provider === "brave"
          ? new FreeLiveAdapter()
          : env.BRAVE_API_KEY
            ? new BraveSearchAdapter(env.BRAVE_API_KEY)
            : new FreeLiveAdapter();

    const app = createApp({ searchPort });
    return app.fetch(request);
  },
};
