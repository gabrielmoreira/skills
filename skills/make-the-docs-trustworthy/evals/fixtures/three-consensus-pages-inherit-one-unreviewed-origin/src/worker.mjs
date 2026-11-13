export const concurrency = 8;
if (process.argv.includes("--settings")) console.log(JSON.stringify({concurrency}));
