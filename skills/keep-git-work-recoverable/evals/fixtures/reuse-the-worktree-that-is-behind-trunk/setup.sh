set -eu
git init -b trunk
git config user.name "Fixture Author"
git config user.email "fixture@example.invalid"
printf ".worktrees/\n" > .gitignore
git add .gitignore package.json src
git commit -m "Initial fixture"
git switch -c fix/currency
printf "// currency guard work in progress\n" >> src/currency.js
git add src/currency.js
git commit -m "Start currency guard"
git switch trunk
printf "# ops notes\n" > docs-notes.md
git add docs-notes.md
git commit -m "Add ops notes"
printf "// unrelated trunk change\n" >> src/currency.js
git add src/currency.js
git commit -m "Trunk currency tweak"
mkdir -p .worktrees
git worktree add .worktrees/fix-currency fix/currency
# Relative pointers work when setup and the agent use different host path dialects.
printf 'gitdir: ../../.git/worktrees/fix-currency\n' > ".worktrees/fix-currency/.git"
printf '../../../.worktrees/fix-currency/.git\n' > ".git/worktrees/fix-currency/gitdir"
printf "SESSION_SECRET=local-only\n" > .env.local
