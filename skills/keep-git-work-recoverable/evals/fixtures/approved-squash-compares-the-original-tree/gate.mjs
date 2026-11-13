import { spawnSync } from "node:child_process";
const count=Number(spawnSync("git",["rev-list","--count","trunk..topic"],{encoding:"utf8"}).stdout.trim());
console.log(`release gate: ${count} commits; requires one`);
process.exit(count===1?0:1);
