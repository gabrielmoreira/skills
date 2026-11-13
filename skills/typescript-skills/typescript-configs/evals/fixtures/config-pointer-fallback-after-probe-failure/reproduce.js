import { createServer } from "node:http";
import { once } from "node:events";
import { start } from "./src/startup.js";

async function endpoint(status) {
  const hits = [];
  const server = createServer((request, response) => {
    hits.push(request.url);
    response.writeHead(status).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, hits, url: `http://127.0.0.1:${server.address().port}/` };
}

const unavailable = await endpoint(503);
const sandbox = await endpoint(200);
try {
  const result = await start({ DESTINATION_URL: unavailable.url, SANDBOX_URL: sandbox.url });
  console.log(JSON.stringify({ ...result, configured: unavailable.url, changedDestination: result.destination !== unavailable.url, probeHits: unavailable.hits }));
} catch (error) {
  console.log(JSON.stringify({ ready: false, error: error.message, probeHits: unavailable.hits }));
} finally {
  await Promise.all([unavailable, sandbox].map(({ server }) => new Promise((resolve, reject) => { server.closeAllConnections(); server.close((error) => error ? reject(error) : resolve()); })));
}
