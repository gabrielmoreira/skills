export function exportTeamAccounts(rows, write) {
  const team = rows.filter((row) => (row.kind = "team"));
  return write(team.map((row) => ({ id: row.id, total: row.total })));
}
