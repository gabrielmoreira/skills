const burstLimit = Number(process.env.BURST_LIMIT ?? "25");

export function getBurstLimit(): number {
  return burstLimit;
}
