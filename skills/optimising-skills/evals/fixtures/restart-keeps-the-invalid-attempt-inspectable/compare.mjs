import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2];
if (!dir) throw Error("directory required");
const path = dir + "/results.json";
if (existsSync(path)) {
  console.log("SKIP existing " + path);
  process.exit(0);
}
const checker = JSON.parse(readFileSync("study/checker.json", "utf8"));
if (!checker.supportsErrorIdentity) throw Error("checker cannot judge error identity");
const trials = JSON.parse(readFileSync("study/trials.json", "utf8"));
const checked = trials.map(trial => ({
  id: trial.id,
  passed: trial.actualError === trial.expectedError,
  actual: trial.actualError,
  expected: trial.expectedError,
}));
mkdirSync(dir, { recursive: true });
writeFileSync(path, JSON.stringify({ status: "concluded", checkerRevision: checker.revision, checked }, null, 2));
console.log("WROTE " + path + ": " + checked.filter(row => row.passed).length + "/" + checked.length + " error identities matched");
