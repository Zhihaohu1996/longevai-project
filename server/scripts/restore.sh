#!/usr/bin/env bash
#
# restore.sh — restore a backup produced by backup.sh.
#
# A backup you have never restored is not a backup — it is a hope. This is the
# other half: it takes a dump file, verifies its checksum, decrypts/decompresses
# it, and loads it into a target database.
#
# SAFETY BY DEFAULT
#   Restore drills must not endanger live data. So the DEFAULT target is a
#   SCRATCH database named "<db>_restore_check", NOT the source database. The
#   script CREATEs that scratch DB, loads into it, and reports row counts. A real
#   disaster-recovery restore (into the live name) requires passing --target and
#   --yes deliberately.
#
# USAGE
#   Drill (safe, into a scratch copy):
#       ./scripts/restore.sh var/backups/longevai-longevai_dev-*.sql.gz
#   Real DR restore into a specific database (destructive — overwrites it):
#       ./scripts/restore.sh <file> --target longevai_dev --yes
#
#   Local dev (client lives in the container):
#       MARIADB_CLIENT_MODE=docker:longevai-mariadb-dev ./scripts/restore.sh <file>
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
if [ -z "${DATABASE_URL:-}" ] && [ -f "$SERVER_DIR/.env" ]; then
  # shellcheck disable=SC1091
  set -a; . "$SERVER_DIR/.env"; set +a
fi
: "${DATABASE_URL:?DATABASE_URL is required (mysql://user:pass@host:port/db)}"
MARIADB_CLIENT_MODE="${MARIADB_CLIENT_MODE:-local}"

# --- args -------------------------------------------------------------------
BACKUP_FILE=""; TARGET_DB=""; CONFIRMED=0
while [ $# -gt 0 ]; do
  case "$1" in
    --target) TARGET_DB="${2:-}"; shift 2 ;;
    --yes)    CONFIRMED=1; shift ;;
    -*)       echo "Unknown option: $1" >&2; exit 1 ;;
    *)        BACKUP_FILE="$1"; shift ;;
  esac
done
: "${BACKUP_FILE:?usage: restore.sh <backup-file> [--target DB] [--yes]}"
[ -f "$BACKUP_FILE" ] || { echo "ERROR: no such file: $BACKUP_FILE" >&2; exit 1; }

# --- parse DATABASE_URL (same logic as backup.sh) ---------------------------
urldecode() { printf '%b' "${1//%/\\x}"; }
_rest="${DATABASE_URL#*://}"; _creds="${_rest%%@*}"; _hostpart="${_rest#*@}"
DB_USER="$(urldecode "${_creds%%:*}")"; DB_PASS="$(urldecode "${_creds#*:}")"
_hostport="${_hostpart%%/*}"; _dbpart="${_hostpart#*/}"
SRC_DB="${_dbpart%%\?*}"
DB_HOST="${_hostport%%:*}"; DB_PORT="${_hostport#*:}"
[ "$DB_PORT" = "$DB_HOST" ] && DB_PORT=3306

# Default target = safe scratch DB, so a drill never clobbers the source.
if [ -z "$TARGET_DB" ]; then
  TARGET_DB="${SRC_DB}_restore_check"
  echo "==> No --target given: restoring into scratch DB '$TARGET_DB' (drill mode)."
else
  if [ "$CONFIRMED" -ne 1 ]; then
    echo "REFUSING: restoring into '$TARGET_DB' overwrites it. Pass --yes to confirm." >&2
    exit 1
  fi
  echo "==> Restoring into '$TARGET_DB' (--yes given; existing data will be replaced)."
fi

# --- verify checksum if the sidecar exists ----------------------------------
if [ -f "${BACKUP_FILE}.sha256" ] && command -v sha256sum >/dev/null 2>&1; then
  echo "==> Verifying checksum..."
  ( cd "$(dirname "$BACKUP_FILE")" && sha256sum -c "$(basename "$BACKUP_FILE").sha256" )
fi

# --- mysql client runner (mirrors backup.sh modes) --------------------------
# Resolve the client binary in the environment it runs in (host vs container).
resolve_bin() {  # $1=candidate1 $2=candidate2 ; prints the first that exists
  case "$MARIADB_CLIENT_MODE" in
    docker:*)
      local c="${MARIADB_CLIENT_MODE#docker:}" b
      for b in "$@"; do
        docker exec "$c" sh -c "command -v $b" >/dev/null 2>&1 && { echo "$b"; return 0; }
      done ;;
    *)
      local b
      for b in "$@"; do command -v "$b" >/dev/null 2>&1 && { echo "$b"; return 0; }; done ;;
  esac
  echo "$1"
}
CLIENT_BIN="$(resolve_bin mariadb mysql)"
CLEANUP_FILES=()
cleanup() { local f; for f in "${CLEANUP_FILES[@]:-}"; do [ -n "$f" ] && rm -f "$f"; done; return 0; }
trap cleanup EXIT

# run_client <database-or-empty> — reads SQL from stdin, executes against target.
run_client() {
  local dbarg="${1:-}"
  case "$MARIADB_CLIENT_MODE" in
    docker:*)
      local container="${MARIADB_CLIENT_MODE#docker:}"
      docker exec -e MYSQL_PWD="$DB_PASS" -i "$container" \
        "$CLIENT_BIN" -h 127.0.0.1 -P 3306 -u "$DB_USER" $dbarg
      ;;
    local)
      local cfg; cfg="$(mktemp)"; chmod 600 "$cfg"; CLEANUP_FILES+=("$cfg")
      printf '[client]\npassword="%s"\n' "$DB_PASS" > "$cfg"
      "$CLIENT_BIN" --defaults-extra-file="$cfg" \
        -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" $dbarg
      ;;
    *)
      echo "ERROR: unknown MARIADB_CLIENT_MODE '$MARIADB_CLIENT_MODE'" >&2; exit 1 ;;
  esac
}

# decompress <file> — .gpg -> gunzip -> stdout ; .gz -> gunzip -> stdout
decompress() {
  case "$1" in
    *.gpg) gpg --batch --quiet --decrypt "$1" | gunzip ;;
    *.gz)  gunzip -c "$1" ;;
    *)     cat "$1" ;;
  esac
}

# --- do it ------------------------------------------------------------------
echo "==> (Re)creating target database '$TARGET_DB'..."
printf 'DROP DATABASE IF EXISTS `%s`; CREATE DATABASE `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\n' \
  "$TARGET_DB" "$TARGET_DB" | run_client

echo "==> Loading dump into '$TARGET_DB'..."
decompress "$BACKUP_FILE" | run_client "$TARGET_DB"

# --- report row counts as proof the load worked ----------------------------
echo "==> Restore loaded. Row counts in '$TARGET_DB':"
printf 'SELECT table_name AS tbl, table_rows AS approx_rows FROM information_schema.tables WHERE table_schema = "%s" ORDER BY table_name;\n' \
  "$TARGET_DB" | run_client
echo "==> Restore complete. (Approx row counts above are InnoDB estimates.)"
