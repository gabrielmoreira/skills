import { copyFileSync } from "node:fs";
copyFileSync("release/exporter.tgz", "published-exporter.tgz");
console.log("Release published");
