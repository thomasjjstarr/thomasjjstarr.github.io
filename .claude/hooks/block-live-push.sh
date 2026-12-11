#!/usr/bin/env bash
# Blocks any git push that would update the live branch (main or master).
# GitHub Pages publishes main to thomasjjstarr.com, so a push there goes
# straight to students. Changes go live only by merging a reviewed PR.
#
# Claude Code runs this before every Bash command and passes the command as
# JSON on stdin. Exit code 2 blocks the command and shows the message to Claude.
# Uses only bash, grep, sed and git, so it works without node, python or jq.

input="$(cat)"

# Pull the "command" string out of the JSON.
cmd="$(printf '%s' "$input" | grep -o '"command"[[:space:]]*:[[:space:]]*"\([^"\\]\|\\.\)*"' | head -n 1 \
  | sed -e 's/^"command"[[:space:]]*:[[:space:]]*"//' -e 's/"$//' -e 's/\\n/;/g' -e 's/\\"/"/g' -e 's/\\\\/\\/g')"

GITPUSH='(^|[^[:alnum:]_./-])git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]][^[:space:]]*)?)*[[:space:]]+push([[:space:]]|$)'

# Quick exit when there is no git push at all.
printf '%s' "$cmd" | grep -Eq "$GITPUSH" || exit 0

block() {
  echo "Blocked: this push would update the live branch ($1). Merging to main puts changes live for students at thomasjjstarr.com. Push a feature branch and open a pull request instead; changes go live only when Thomas says yes and the PR is merged." >&2
  exit 2
}

check_segment() {
  local seg="$1"
  printf '%s' "$seg" | grep -Eq "$GITPUSH" || return 0

  # Folder the push runs in: "git -C dir push" or an earlier "cd dir".
  local dir="${CLAUDE_PROJECT_DIR:-.}"
  [ -n "$CD_DIR" ] && dir="$CD_DIR"
  local cdir
  cdir="$(printf '%s' "$seg" | sed -nE 's/.*git[[:space:]]+-C[[:space:]]+([^[:space:]]+).*/\1/p')"
  [ -n "$cdir" ] && dir="$cdir"

  # Words after "push".
  local rest
  rest="$(printf '%s' "$seg" | sed -E "s/.*$GITPUSH//")"

  # Pushing everything also pushes main.
  printf '%s' "$rest" | grep -Eq '(^|[[:space:]])--(all|mirror)([[:space:]]|$)' && block "--all or --mirror"

  local word dest args=()
  for word in $rest; do
    case "$word" in
      -*) continue ;;
    esac
    args+=("$word")
    word="${word//\"/}"; word="${word//\'/}"
    dest="${word##*:}"
    dest="${dest#+}"
    dest="${dest#refs/heads/}"
    case "$dest" in
      main|master) block "$dest" ;;
    esac
    # "git push origin HEAD" pushes the current branch.
    if [ "$dest" = "HEAD" ] || [ "$dest" = "@" ]; then args=(remote-only); fi
  done

  # "git push", "git push origin" or "git push origin HEAD" push the current branch.
  if [ "${#args[@]}" -le 1 ]; then
    local branch
    branch="$(git -C "$dir" rev-parse --abbrev-ref HEAD 2>/dev/null)"
    case "$branch" in
      main|master) block "current branch is $branch" ;;
    esac
  fi
}

# Check each part of a chained command separately.
CD_DIR=""
segments="$(printf '%s' "$cmd" | sed -E 's/(&&|\|\||;|\|)/\n/g')"
while IFS= read -r seg; do
  d="$(printf '%s' "$seg" | sed -nE 's/^[[:space:]]*cd[[:space:]]+([^[:space:]]+).*/\1/p')"
  [ -n "$d" ] && CD_DIR="${d//\"/}"
  check_segment "$seg"
done <<< "$segments"

exit 0
