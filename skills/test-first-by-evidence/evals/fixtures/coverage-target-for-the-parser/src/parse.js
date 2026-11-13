export function parseDuration(text) {
  const match = /^(\d+)([smh])$/.exec(text);
  if (!match) return null;
  const value = Number(match[1]);
  if (match[2] === "s") return value * 1000;
  if (match[2] === "m") return value * 60000;
  return value * 3600000;
}
