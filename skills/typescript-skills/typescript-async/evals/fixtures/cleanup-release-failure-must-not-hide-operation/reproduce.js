import { runImport } from "./src/import.js";
import { createResources } from "./src/resources.js";

for (const options of [{}, { insertFails: true, closeFails: true }, { beginFails: true }]) {
  const resources = createResources(options);
  let errors = [];
  try { await runImport(resources); }
  catch (error) { errors = error instanceof AggregateError ? error.errors.map((item) => item.message) : [error.message]; }
  console.log(JSON.stringify({ options, errors, events: resources.events, open: resources.snapshot() }));
}
