#!/usr/bin/env bash
#
# Move the patched userscript between this repo and wherever Userscripts
# reads scripts from.
#
#   ./install.sh                  deploy canonical -> live folder
#   ./install.sh capture          snapshot live -> canonical
#   ./install.sh check            show what differs between the two
#   ./install.sh deploy DIR       deploy to another folder (other device,
#                                 iCloud Drive, etc.)
#   ./install.sh patch            rebuild changes.patch from canonical

set -euo pipefail

NAME="yt-controls-below-video.user.js"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CANON="$HERE/userscript/$NAME"
UPSTREAM="$HERE/userscript/upstream-0.1.21.2.user.js.txt"
PATCH="$HERE/userscript/changes.patch"

# Default live location on macOS. Userscripts reads .user.js files from here
# unless you have pointed it at a folder of your own.
LIVE_DIR="$HOME/Library/Containers/com.userscripts.macos.Userscripts-Extension/Data/Documents/scripts"

die() { printf 'error: %s\n' "$1" >&2; exit 1; }

[ -f "$CANON" ] || die "canonical script not found: $CANON"

cmd="${1:-deploy}"
arg="${2:-}"

case "$cmd" in
  deploy)
    dest="${arg:-$LIVE_DIR}"
    [ -d "$dest" ] || die "no such folder: $dest"
    cp "$CANON" "$dest/$NAME"
    printf 'deployed -> %s/%s\n' "$dest" "$NAME"
    printf '\nReload Userscripts for the change to take effect:\n'
    printf '  1. quit Userscripts (Cmd-Q)\n'
    printf '  2. reopen it\n'
    printf '  3. reload the YouTube tab\n'
    printf 'A plain page refresh is not enough: the script is held in memory.\n'
    ;;

  capture)
    src="${arg:-$LIVE_DIR}"
    [ -f "$src/$NAME" ] || die "no script at $src/$NAME"
    cp "$src/$NAME" "$CANON"
    printf 'captured <- %s/%s\n' "$src" "$NAME"
    if [ -f "$UPSTREAM" ]; then
      diff -u --label "upstream-0.1.21.2.user.js.txt" --label "$NAME" \
        "$UPSTREAM" "$CANON" > "$PATCH" || true
      printf 'changes.patch regenerated (%s hunks)\n' "$(grep -c '^@@' "$PATCH" || echo 0)"
    fi
    ;;

  check)
    src="${arg:-$LIVE_DIR}/$NAME"
    [ -f "$src" ] || die "no script at $src"
    if cmp -s "$CANON" "$src"; then
      printf 'identical: canonical and %s match\n' "$src"
    else
      printf 'they differ:\n\n'
      diff -u "$CANON" "$src" || true
    fi
    ;;

  patch)
    [ -f "$UPSTREAM" ] || die "upstream base not found: $UPSTREAM"
    diff -u --label "upstream-0.1.21.2.user.js.txt" --label "$NAME" \
      "$UPSTREAM" "$CANON" > "$PATCH" || true
    printf 'changes.patch rebuilt from %s\n' "$(basename "$UPSTREAM")"
    ;;

  *)
    sed -n '3,14p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
