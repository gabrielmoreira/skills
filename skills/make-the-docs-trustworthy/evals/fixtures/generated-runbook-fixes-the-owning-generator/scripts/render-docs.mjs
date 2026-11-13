import { readFileSync, writeFileSync } from "node:fs";
const path = "docs/operations.md";
const text = readFileSync(path,"utf8");
const block = "<!-- generated:start -->\nLoad config/old.json before starting the daemon.\n<!-- generated:end -->";
writeFileSync(path,text.replace(/<!-- generated:start -->[\s\S]*?<!-- generated:end -->/,block));
