#!/bin/sh
# Installs the pre-push hook: before anything leaves, tools/check.mjs --push scans the pushed commits (their
# messages and every object they add) for personal data and for Turkish. The hook lives in the common git
# directory, so every worktree of this repository has it.
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
common=$(cd "$here" && git rev-parse --path-format=absolute --git-common-dir)
mkdir -p "$common/hooks"
cat > "$common/hooks/pre-push" <<'HOOK'
#!/bin/sh
exec node "$(git rev-parse --show-toplevel)/tools/check.mjs" --push
HOOK
chmod +x "$common/hooks/pre-push"
echo "installed $common/hooks/pre-push"
if [ ! -f "$common/maket-denylist" ]; then
  echo "note: $common/maket-denylist does not exist: the hook refuses every push until it does."
  echo "      One regular expression per line: a username, a machine, a private project. Never commit it."
fi
