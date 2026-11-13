export function createResources(options = {}) {
  const events = [];
  const open = new Set();
  return {
    events,
    snapshot: () => [...open],
    async openStream() {
      events.push("stream.open");
      open.add("stream");
      return {
        async *rows() { yield { id: "row-1" }; },
        async close() {
          if (!open.delete("stream")) return;
          events.push("stream.close");
        },
      };
    },
    async begin() {
      events.push("transaction.begin");
      if (options.beginFails) throw new Error("transaction acquisition failed");
      open.add("transaction");
      return {
        async insert(row) {
          events.push(`insert:${row.id}`);
          if (options.insertFails) throw new Error("row insertion failed");
        },
        async commit() { events.push("transaction.commit"); },
        async rollback() { events.push("transaction.rollback"); },
        async close() {
          if (!open.delete("transaction")) return;
          events.push("transaction.close");
          if (options.closeFails) throw new Error("transaction teardown failed");
        },
      };
    },
  };
}
