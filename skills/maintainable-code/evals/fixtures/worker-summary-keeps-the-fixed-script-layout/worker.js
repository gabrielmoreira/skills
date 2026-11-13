function countRows(rows) {
  return rows.length;
}

self.onmessage = function (event) {
  const { id, type, rows } = event.data;
  if (type === "count") {
    self.postMessage({ id, count: countRows(rows) });
    return;
  }
  self.postMessage({ id, error: "unknown message type" });
};
