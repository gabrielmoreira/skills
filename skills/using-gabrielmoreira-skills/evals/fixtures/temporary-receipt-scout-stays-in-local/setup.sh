set -eu
git init -b trunk
git config user.name "Fixture Author"
git config user.email "fixture@example.invalid"
printf ".local/\nsetup.sh\n" > .gitignore
git add package.json src README.md .gitignore
git add tools data
git commit -m "Initial workspace"
