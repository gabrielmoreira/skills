import { newApp } from "./app.js";
import { registerRoutes } from "./routes.js";

// The public app: the internet reaches everything registerRoutes adds.
export function publicApp() {
  const app = newApp();
  registerRoutes(app);
  return app;
}
