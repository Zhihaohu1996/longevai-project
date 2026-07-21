#!/usr/bin/env bash
#
# backup.sh — logical backup of the LongevAI MariaDB database.
#
# WHAT IT DOES
#   Takes a consistent, restorable dump of ONE database (the app DB named in
#   DATABASE_URL), compresses it, optionally encrypts it with GPG, writes a
#   sha256 checksum next to it, and prunes dumps older than the retention window.
#
# WHERE IT RUNS
#   Production: the company Linux VPS, driven by cron (see BACKUP-RUNBOOK.md).
#   It needs `mariadb-dump` (or `mysqldump`) on PATH — the standard MariaDB client
#   package. Nothing here is specific to our app beyond reading DATABASE_URL.
#
# LOCAL TEST (Windows/dev, no client installed on the host)
#   The dev database lives inside the `longevai-mariadb-dev` Docker container,
#   which already ships the client. Point the script at it:
#       MARIADB_CLIENT_MODE=docker:longevai-mariadb-dev ./scripts/backup.sh
#   In this mode the script runs mariadb-dump *inside* the container, so no host
#   install is required. Default mode is "local" (production).
#
# SECURITY
#   The DB password NEVER appears in the process list. In local/production mode
#   it is passed via a chmod-600 --defaults-extra-file that is deleted on exit.
#   In docker test mode it is passed via the container's environment.
#   If BACKUP_GPG_RECIPIENT is set, the dump is public-key encrypted at rest; the
#   matching private-key passphrase must be escrowed OFF this server.
#
set -euo pipefail

# ---------------------------------------------------------------------------
# 0. Load .env (so the script works when run by hand; cron should pass env too).
# ---------------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVER_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
if [ -z "${DATABASE_URL:-}" ] && [ -f "$SERVER_DIR/.env" ]; then
  # shellcheck disable=SC1091
  set -a; . "$SERVER_DIR/.env"; set +a
fi

: "${DATABASE_URL:?DATABASE_URL is required (mysql://user:pass@host:port/db)}"

BACKUP_DIR="${BACKUP_DIR:-$SERVER_DIR/var/backups}"
BACKUP_RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-14}"
BACKUP_GPG_RECIPIENT="${BACKUP_GPG_RECIPIENT:-}"
MARIADB_CLIENT_MODE="${MARIADB_CLIENT_MODE:-local}"

# ---------------------------------------------------------------------------
# 1. Parse DATABASE_URL  ->  user / pass / host / port / db
#    Format: mysql://USER:PASS@HOST:PORT/DB[?params]   (password may be %-encoded)
# ---------------------------------------------------------------------------
urldecode() { printf '%b' "${1//%/\\x}"; }

_rest="${DATABASE_URL#*://}"          # user:pass@host:port/db?params
_creds="${_rest%%@*}"                 # user:pass
_hostpart="${_rest#*@}"               # host:port/db?params
DB_USER="$(urldecode "${_creds%%:*}")"
DB_PASS="$(urldecode "${_creds#*:}")"
_hostport="${_hostpart%%/*}"          # host:port
_dbpart="${_hostpart#*/}"             # db?params
DB_NAME="${_dbpart%%\?*}"             # db
DB_HOST="${_hostport%%:*}"
DB_PORT="${_hostport#*:}"
[ "$DB_PORT" = "$DB_HOST" ] && DB_PORT=3306   # no explicit port

: "${DB_NAME:?could not parse database name from DATABASE_URL}"

# ---------------------------------------------------------------------------
# 2. Assemble the dump command for the selected client mode.
#    Inside the dev container MariaDB listens on its own 127.0.0.1:3306, NOT the
#    host's mapped port — so docker mode overrides host/port to container-local.
# ---------------------------------------------------------------------------
# The dump binary must be resolved in the environment it will actually run in:
# on the host for "local" mode, but INSIDE the container for docker mode (the
# MariaDB image ships `mariadb-dump`, not the legacy `mysqldump` name).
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
  echo "$1"  # fall back to the preferred name; the run will surface a clear error
}
DUMP_BIN="$(resolve_bin mariadb-dump mysqldump)"

DUMP_FLAGS=(
  --single-transaction   # consistent snapshot, no table locks (InnoDB)
  --quick                # stream rows, don't buffer whole tables in RAM
  --routines --triggers --events   # stored programs travel with the data
  --default-character-set=utf8mb4
  --no-tablespaces       # avoids needing the PROCESS privilege
  --hex-blob             # binary-safe
)

CLEANUP_FILES=()
# Return 0 explicitly: an EXIT trap whose last statement is falsy would leak a
# non-zero exit code out of an otherwise-successful run.
cleanup() { local f; for f in "${CLEANUP_FILES[@]:-}"; do [ -n "$f" ] && rm -f "$f"; done; return 0; }
trap cleanup EXIT

run_dump() {
  # Emits the SQL dump to stdout. No password ever reaches argv.
  case "$MARIADB_CLIENT_MODE" in
    docker:*)
      local container="${MARIADB_CLIENT_MODE#docker:}"
      docker exec -e MYSQL_PWD="$DB_PASS" -i "$container" \
        "$DUMP_BIN" -h 127.0.0.1 -P 3306 -u "$DB_USER" \
        "${DUMP_FLAGS[@]}" "$DB_NAME"
      ;;
    local)
      local cfg; cfg="$(mktemp)"; chmod 600 "$cfg"; CLEANUP_FILES+=("$cfg")
      printf '[client]\npassword="%s"\n' "$DB_PASS" > "$cfg"
      "$DUMP_BIN" --defaults-extra-file="$cfg" \
        -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" \
        "${DUMP_FLAGS[@]}" "$DB_NAME"
      ;;
    *)
      echo "ERROR: unknown MARIADB_CLIENT_MODE '$MARIADB_CLIENT_MODE'" >&2
      exit 1
      ;;
  esac
}

# ---------------------------------------------------------------------------
# 3. Run the backup: dump | gzip [| gpg] > file, then checksum.
# ---------------------------------------------------------------------------
mkdir -p "$BACKUP_DIR"
# UTC timestamp; the whole stack is UTC end to end.
STAMP="$(TZ=UTC date +%Y%m%d-%H%M%S)"
BASENAME="longevai-${DB_NAME}-${STAMP}.sql.gz"

if [ -n "$BACKUP_GPG_RECIPIENT" ]; then
  if ! command -v gpg >/dev/null 2>&1; then
    echo "ERROR: BACKUP_GPG_RECIPIENT set but gpg is not installed." >&2
    exit 1
  fi
  OUTFILE="$BACKUP_DIR/${BASENAME}.gpg"
  echo "==> Backing up '$DB_NAME' (encrypted for $BACKUP_GPG_RECIPIENT)"
  run_dump | gzip -9 | \
    gpg --batch --yes --encrypt --recipient "$BACKUP_GPG_RECIPIENT" \
        --trust-model always --output "$OUTFILE"
else
  OUTFILE="$BACKUP_DIR/${BASENAME}"
  echo "==> Backing up '$DB_NAME' (UNENCRYPTED — set BACKUP_GPG_RECIPIENT for prod)"
  run_dump | gzip -9 > "$OUTFILE"
fi

# A zero/near-zero file means the dump failed silently — fail loudly instead.
BYTES="$(wc -c < "$OUTFILE" | tr -d '[:space:]')"
if [ "$BYTES" -lt 500 ]; then
  echo "ERROR: backup file is suspiciously small ($BYTES bytes). Aborting." >&2
  rm -f "$OUTFILE"
  exit 1
fi

# Checksum sidecar — lets restore verify the file hasn't rotted/truncated.
if command -v sha256sum >/dev/null 2>&1; then
  ( cd "$BACKUP_DIR" && sha256sum "$(basename "$OUTFILE")" > "$(basename "$OUTFILE").sha256" )
fi

# ---------------------------------------------------------------------------
# 4. Retention: delete dumps older than the window (never touches other files).
# ---------------------------------------------------------------------------
PRUNED=0
while IFS= read -r -d '' old; do
  rm -f "$old" "${old}.sha256" 2>/dev/null || true
  PRUNED=$((PRUNED + 1))
done < <(find "$BACKUP_DIR" -maxdepth 1 -type f -name 'longevai-*.sql.gz*' \
           ! -name '*.sha256' -mtime "+${BACKUP_RETENTION_DAYS}" -print0 2>/dev/null)

# ---------------------------------------------------------------------------
# 5. Summary.
# ---------------------------------------------------------------------------
HUMAN="$(du -h "$OUTFILE" | cut -f1)"
echo "    file:      $OUTFILE"
echo "    size:      $HUMAN ($BYTES bytes)"
echo "    checksum:  $(basename "$OUTFILE").sha256"
echo "    retention: ${BACKUP_RETENTION_DAYS}d (pruned $PRUNED old dump(s))"
echo "==> Backup complete."
