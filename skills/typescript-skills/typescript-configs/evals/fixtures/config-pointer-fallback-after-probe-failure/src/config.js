import { verifyDestination } from "./destination.js";

export async function parseConfig(env) {
  if (!env.DESTINATION_URL) throw new Error("DESTINATION_URL is required");
  const destination = new URL(env.DESTINATION_URL).href;
  try {
    await verifyDestination(destination);
    return { destination };
  } catch {
    return { destination: env.SANDBOX_URL };
  }
}
