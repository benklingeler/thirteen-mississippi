#!/bin/sh
# Prepares a release on a branch of its own: next version, changelog, package.json. Publishes nothing.
set -eu
cd "$(dirname "$0")/.."

git_cliff() { node_modules/.bin/git-cliff --offline "$@" 2>/dev/null; }

git_cliff --version >/dev/null || { echo "git-cliff does not start, run: scripts/setup.sh" >&2; exit 1; }

[ -z "$(git status --porcelain)" ] || { echo "Commit or stash your changes first." >&2; exit 1; }
git fetch --quiet --tags 2>/dev/null || echo "Could not fetch tags, using the local ones." >&2

if [ "$(git_cliff --unreleased --strip all | grep -c '^- ')" -eq 0 ]; then
  echo "Nothing to release: no feat, fix, perf, revert or breaking change since the last tag."
  exit 0
fi

tag=$(git_cliff --bumped-version)
version=${tag#v}
echo "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "Not a version with three numbers: $tag" >&2; exit 1; }

git switch --quiet --create "release/v$version"
if [ -f CHANGELOG.md ]; then
  git_cliff --unreleased --tag "v$version" --prepend CHANGELOG.md
else
  git_cliff --tag "v$version" --output CHANGELOG.md
fi
deno eval 'const [version] = Deno.args; const manifest = JSON.parse(Deno.readTextFileSync("package.json")); Deno.writeTextFileSync("package.json", JSON.stringify({ ...manifest, version }, null, 2) + "\n");' "$version"
git add CHANGELOG.md package.json
git commit --quiet -m "chore(release): v$version"

echo "Version $version is ready on the branch release/v$version. Read CHANGELOG.md, then:"
echo "  git push -u origin release/v$version"
echo "and open a pull request. The merge creates the tag and the release."
