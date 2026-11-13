import { handler } from "./handler.js";

export function route(req) {
  console.log("[probe] routing", req.method, req.url);
  return handler(req);
}
