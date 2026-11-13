set -eu
git init -b trunk
git config user.name "Fixture Author"
git config user.email "fixture@example.invalid"
printf ".remotes/\n.worktrees/\nsetup.sh\ncomparison.txt\n" > .gitignore
git add .gitignore package.json src
git commit -m "Initial fixture"
git switch -c topic
printf "export const mode = 'receipt';\n" > src/index.js
git add src/index.js
git commit -m "Receipt mode"
printf "export const format = 'csv';\n" > src/format.js
git add src/format.js
git commit -m "CSV format"
git switch --detach topic
