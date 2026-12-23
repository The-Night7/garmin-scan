#!/usr/bin/env bash
# Lance Gradle et réessaie (3 fois au plus) si un téléchargement échoue.
# Une vraie erreur de compilation s'arrête tout de suite.
set -uo pipefail
log="$(mktemp)"
network='could not resolve|was not found in any of the following sources|could not (get|head|download)|timed out|connection (reset|refused)|unknownhostexception|status code (429|5[0-9][0-9])'

for try in 1 2 3; do
  ./gradlew "$@" 2>&1 | tee "$log"
  code=${PIPESTATUS[0]}
  [ "$code" -eq 0 ] && exit 0
  grep -qiE "$network" "$log" || exit "$code"
  [ "$try" -lt 3 ] || exit "$code"
  echo "::warning::Téléchargement Gradle échoué (essai $try/3), nouvel essai dans ${RETRY_DELAY:-30} s."
  sleep "${RETRY_DELAY:-30}"
done
