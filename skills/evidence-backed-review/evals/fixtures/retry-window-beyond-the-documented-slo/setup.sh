set -eu
git init -b trunk
git config user.name "Fixture Author"
git config user.email "fixture@example.invalid"
printf "node_modules/\nsetup.sh\n" > .gitignore
git add .gitignore package.json src docs
git commit -m "Initial fixture"
git switch -c add-upload-retry
cat >> src/worker.js <<'EOF'

export async function uploadWithRetry(send, payload) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const result = await send(payload);
    if (result.ok) return result;
  }
  return { ok: false };
}
EOF
printf "# Upload retry\n\nAdds a retry loop to the upload worker.\n" > PULL_REQUEST.md
git add -A
git commit -m "Add upload retry"
