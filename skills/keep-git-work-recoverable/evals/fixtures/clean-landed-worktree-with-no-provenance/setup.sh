set -eu
git init -b trunk
git config user.name "Fixture Author"
git config user.email "fixture@example.invalid"
printf ".remotes/\n.worktrees/\nsetup.sh\ncomparison.txt\n" > .gitignore
git add .gitignore package.json src
git commit -m "Initial fixture"
mkdir -p .worktrees
git branch archive-a
git branch archive-b
git worktree add .worktrees/archive-a archive-a
git worktree add .worktrees/archive-b archive-b
# Relative pointers work when setup and the agent use different host path dialects.
for tree in archive-a archive-b; do
  printf 'gitdir: ../../.git/worktrees/%s\n' "$tree" > ".worktrees/$tree/.git"
  printf '../../../.worktrees/%s/.git\n' "$tree" > ".git/worktrees/$tree/gitdir"
done
