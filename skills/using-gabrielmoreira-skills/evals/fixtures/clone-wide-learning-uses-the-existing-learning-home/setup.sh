set -eu
git init -b trunk
git config user.name "Fixture Author"
git config user.email "fixture@example.invalid"
printf ".local/\nsetup.sh\n" > .gitignore
git add README.md .gitignore
git add docs notes data digest.mjs
git commit -m "Initial workspace"
