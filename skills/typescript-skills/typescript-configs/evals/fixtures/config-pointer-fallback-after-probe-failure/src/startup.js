import { parseConfig } from "./config.js";

export async function start(env) {
  const config = await parseConfig(env);
  return { ready: true, destination: config.destination };
}
