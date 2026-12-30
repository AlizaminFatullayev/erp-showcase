#!/usr/bin/env bash
# Layihə reposunun kökünə AvenoxBeyin qurur. Hər yeni clone-dan sonra bir dəfə işlədin.
# Tələb: git, Python 3.11+
set -euo pipefail
COMMIT=2cbad8ddbb10addc4455bab19202704c62c535ba   # 3.45.2, 2026-12-30-da sınanıb
VAULT="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
git init -q "$TMP/src"
git -C "$TMP/src" fetch -q --depth 1 https://github.com/avenoxai/avenoxbeyin "$COMMIT"
git -C "$TMP/src" checkout -q FETCH_HEAD
python3 "$TMP/src/scripts/install_v3.py" --vault "$VAULT" "$@" >/dev/null
cd "$VAULT"
python3 beyin.py preferences --secret-filter on >/dev/null
python3 beyin.py sync >/dev/null
echo "AvenoxBeyin quruldu: $VAULT (sirr filtri açıqdır)"
