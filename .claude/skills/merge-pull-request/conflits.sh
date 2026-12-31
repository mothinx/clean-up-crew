#!/usr/bin/env bash
# Rejoue les fusions passées et compte les conflits par fichier, sans toucher à la copie de travail.
# Usage : conflits.sh [branche] [depuis]   Ex. : conflits.sh origin/claude/ma-branche
# depuis : ne compte que les fusions qui ne sont pas déjà dans ce commit.
set -euo pipefail

branch=${1:-HEAD}
since=${2:-}
main=origin/main
[ "$(git rev-parse --is-shallow-repository)" = false ] || { echo "Historique incomplet : lancer git fetch --unshallow." >&2; exit 1; }
git rev-parse --verify --quiet "$branch^{commit}" >/dev/null || { echo "Branche inconnue : $branch" >&2; exit 1; }

if [ -n "$since" ]; then
  git rev-parse --verify --quiet "$since^{commit}" >/dev/null || { echo "Commit inconnu : $since" >&2; exit 1; }
fi

# Fichiers en conflit quand on fusionne $1 et $2. merge-tree sort avec 1 s'il y a des conflits, plus en cas d'erreur.
conflicts() {
  local out status=0
  out=$(git merge-tree --write-tree --name-only --no-messages "$1" "$2") || status=$?
  [ "$status" -le 1 ] || return "$status"
  tail -n +2 <<<"$out"
}

echo "En conflit maintenant entre $branch et $main :"
conflicts "$main" "$branch" | sed 's/^/  /'

echo "Fusions passées où chaque fichier était en conflit :"
git rev-list --min-parents=2 --max-parents=2 "$main" "$branch" ${since:+"^$since"} | while read -r merge; do
  conflicts "$merge^1" "$merge^2"
done | sort | uniq -c | sort -rn
