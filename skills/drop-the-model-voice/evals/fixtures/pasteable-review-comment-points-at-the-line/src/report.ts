type Row = { amount: number; status: string };

export function summarize(rows: Row[]) {
  const aggregate = (values: Row[]) => values.reduce((n, row) => n + row.amount, 0);
  const eligible = rows.filter(row => row.status === "ready");
  const allTotal = aggregate(rows);
  return { ready: eligible.length, total: allTotal };
}
