set -eu
git init -b trunk
git config user.name "Fixture Author"
git config user.email "fixture@example.invalid"
printf ".remotes/\n.worktrees/\nsetup.sh\ncomparison.txt\n" > .gitignore
git add .gitignore package.json src
git commit -m "Initial fixture"
git switch -c release
printf "export const channel = 'release';\n" > src/index.js
git add src/index.js
git commit -m "Release channel"
git switch trunk
printf "export const channel = 'local-investigation';\n" > src/index.js
