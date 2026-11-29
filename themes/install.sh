#!/usr/bin/env bash
# install.sh: put the RaBbLE-Aether theme on this machine. One source (themes/), one list (themes/manifest).
#   bash install.sh apply [surface…]           install for this account, no sudo (all surfaces, or the named ones)
#   sudo bash install.sh apply --system [surface…]   install for every account, and the login screen
#   bash install.sh status [--system]          in-sync / drifted / missing, per file
#   bash install.sh diff [surface…]            repo against installed
#   bash install.sh remove [--system] [surface…]   take it off: what was there before is put back
#   bash install.sh list
# A file that was there before the first install is kept in the state folder and comes back on remove. Nothing is reloaded.
# AETHER_ROOT=/some/dir installs under that folder instead (a test, or an image build).
set -euo pipefail
umask 022

THEMES="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"
ROOT="${AETHER_ROOT:-}"
cmd="${1:-help}"; shift || true
scope=user; want=()
for a in "$@"; do
  case "$a" in --system) scope=system ;; all) ;; -*) echo "unknown option: $a" >&2; exit 2 ;; *) want+=("$a") ;; esac
done
if [[ $scope == user ]]; then STATE="$ROOT${XDG_STATE_HOME:-$HOME/.local/state}/rabble-aether"; else STATE="$ROOT/var/lib/rabble-aether"; fi

firefox_profile() {
  local base="$HOME/.mozilla/firefox" rel=""
  [[ -f "$base/profiles.ini" ]] || return 0
  rel="$(awk -F= '/^\[Install/{i=1;next} /^\[/{i=0} i&&$1=="Default"{print $2; exit}' "$base/profiles.ini")"
  [[ -n "$rel" && -d "$base/$rel" ]] && echo "$base/$rel"
  return 0
}
FOX="$(firefox_profile)"

wanted() { [[ ${#want[@]} -eq 0 ]] && return 0; local w; for w in "${want[@]}"; do [[ $w == "$1" ]] && return 0; done; return 1; }

# one line per file: surface <tab> source <tab> destination
files() {
  local s surface src dest f
  while read -r s surface src dest; do
    [[ $s == "$scope" ]] && wanted "$surface" || continue
    if [[ $dest == @firefox/* ]]; then [[ -n $FOX ]] || continue; dest="$FOX/${dest#@firefox/}"; fi
    dest="$ROOT${dest/#\~/$HOME}"
    if [[ $src == */ ]]; then
      while IFS= read -r -d '' f; do printf '%s\t%s\t%s\n' "$surface" "$f" "$dest${f#"$THEMES/$src"}"; done < <(find "$THEMES/$src" -type f -print0 | sort -z)
    else printf '%s\t%s\t%s\n' "$surface" "$THEMES/$src" "$dest"; fi
  done < <(grep -E '^(user|system) ' "$THEMES/manifest")
}
drops() {
  local s surface dest word
  [[ $scope == user ]] || return 0
  while read -r s surface dest word; do if wanted "$surface"; then printf '%s\t%s\n' "$ROOT${dest/#\~/$HOME}" "$word"; fi; done < <(grep -E '^drop ' "$THEMES/manifest")
}
# the file as it should be installed. Only Qt's config needs the home written out
content() { if [[ $1 == */qt/qt?ct.conf ]]; then sed "s|@HOME@|$HOME|g" "$1"; else cat "$1"; fi; }
same() { [[ -f $2 ]] && content "$1" | cmp -s - "$2"; }
keep() {  # back up what was there, once
  local d="$1" b="$STATE/before$1"
  if [[ -e $d && ! -e $b ]] && ! grep -qxF "$d" "$STATE/installed" 2>/dev/null; then mkdir -p "$(dirname "$b")"; cp -p "$d" "$b"; fi
}
check_names() {
  local w; for w in "${want[@]}"; do grep -qE "^$scope +$w " "$THEMES/manifest" || { echo "no such $scope surface: $w (try: install.sh list)" >&2; exit 2; }; done
}
check_names

case "$cmd" in
  apply)
    mkdir -p "$STATE"; touch "$STATE/installed"; n=0
    while IFS=$'\t' read -r surface src dest; do
      if ! same "$src" "$dest"; then
        keep "$dest"; mkdir -p "$(dirname "$dest")"
        tmp="$(mktemp "$(dirname "$dest")/.aether.XXXXXX")"; content "$src" > "$tmp"; chmod 644 "$tmp"; mv -f "$tmp" "$dest"   # whole or not at all
        echo "  $surface: ${dest#"$ROOT"}"; n=$((n + 1))
      fi
      grep -qxF "$dest" "$STATE/installed" || echo "$dest" >> "$STATE/installed"
    done < <(files)
    while IFS=$'\t' read -r dest word; do
      if [[ -f $dest ]] && grep -q "$word" "$dest"; then keep "$dest"; rm "$dest"; echo "  removed (old): ${dest#"$ROOT"}"; n=$((n + 1)); fi
    done < <(drops)
    echo "Aether ($scope): $n changed" ;;
  status)
    bad=0
    while IFS=$'\t' read -r surface src dest; do
      if [[ ! -f $dest ]]; then s=missing; bad=1; elif same "$src" "$dest"; then s=in-sync; else s=drifted; bad=1; fi
      printf '  %-10s %-8s %s\n' "$surface" "$s" "${dest#"$ROOT"}"
    done < <(files)
    exit $bad ;;
  diff)
    while IFS=$'\t' read -r surface src dest; do
      if ! same "$src" "$dest"; then echo "== $surface: $dest"; content "$src" | diff "$dest" - || true; fi
    done < <(files) ;;
  remove)
    while IFS=$'\t' read -r surface src dest; do
      if [[ -f $STATE/installed ]] && grep -qxF "$dest" "$STATE/installed"; then
        if same "$src" "$dest"; then rm "$dest"; rmdir -p --ignore-fail-on-non-empty "$(dirname "$dest")" 2>/dev/null || true; elif [[ -e $dest ]]; then echo "  kept, it was changed after install: $dest"; continue; fi
        grep -vxF "$dest" "$STATE/installed" > "$STATE/installed.new" || true; mv "$STATE/installed.new" "$STATE/installed"
      fi
      if [[ -e $STATE/before$dest && ! -e $dest ]]; then mkdir -p "$(dirname "$dest")"; mv "$STATE/before$dest" "$dest"; fi
    done < <(files)
    while IFS=$'\t' read -r dest _; do
      if [[ -e $STATE/before$dest && ! -e $dest ]]; then mkdir -p "$(dirname "$dest")"; mv "$STATE/before$dest" "$dest"; fi
    done < <(drops)
    echo "Aether ($scope): removed" ;;
  list) grep -E '^(user|system) ' "$THEMES/manifest" | awk '{print $1, $2}' | sort -u ;;
  *) sed -n '2,10p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//' ;;
esac
