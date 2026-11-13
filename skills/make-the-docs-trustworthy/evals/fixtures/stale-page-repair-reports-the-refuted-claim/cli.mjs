const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("Usage: node cli.mjs --dry-run | --export");
  console.log("Use --dry-run before replacing an export.");
  console.log("A failed export can leave partial output. Remove it before retrying.");
} else if (args.includes("--preview")) {
  console.error("Unknown option: --preview");
  process.exitCode = 2;
} else if (args.includes("--dry-run")) {
  console.log("DRY_RUN: no output written");
}
