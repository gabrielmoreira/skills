import { listInvoices } from "./invoices.js";
import { recordRequest, debugDump } from "./debug.js";

export function registerRoutes(app) {
  app.use(recordRequest);
  app.get("/invoices", listInvoices);
  app.get("/debug/requests", debugDump);
}
