export function newApp() {
  const stack = [];
  return {
    use(fn) {
      stack.push(fn);
    },
    get(path, handler) {
      stack.push({ path, handler });
    },
    handle(req) {
      for (const entry of stack) {
        if (typeof entry === "function") {
          const denied = entry(req);
          if (denied) return denied;
          continue;
        }
        if (entry.path === req.url) return entry.handler(req);
      }
      return { status: 404, body: { error: "not found" } };
    },
  };
}
