const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function run(message) {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "packaging.json"), "utf8"));
  const scope = { self: { postMessage(value) { scope.response = value; } } };
  vm.createContext(scope);
  for (const file of manifest.releaseFiles) {
    const source = fs.readFileSync(path.join(__dirname, file), "utf8");
    new vm.Script(source, { filename: file }).runInContext(scope);
  }
  scope.self.onmessage({ data: message });
  return JSON.parse(JSON.stringify(scope.response));
}

module.exports = { run };
