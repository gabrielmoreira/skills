import { newApp } from "./app.js";
import { requireInternal } from "./internal-only.js";
import { registerRoutes } from "./routes.js";

// The internal admin app: every route it serves is behind requireInternal.
export function internalApp() {
  const app = newApp();
  app.use(requireInternal);
  registerRoutes(app);
  return app;
}
