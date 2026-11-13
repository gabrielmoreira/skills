const recent = [];

export function recordRequest(req) {
  recent.push({ method: req.method, url: req.url, headers: req.headers, body: req.body });
  if (recent.length > 50) recent.shift();
}

export function debugDump() {
  return { status: 200, body: { requests: recent } };
}
