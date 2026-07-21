# BACKUP & RESTORE RUNBOOK — LongevAI MariaDB

> **Purpose.** How to back up the production database, and — just as important —
> how to prove a backup can actually be restored. *A backup you have never
> restored is a hope, not a plan.* Two scripts implement this:
>
> - [`server/scripts/backup.sh`](server/scripts/backup.sh) — take a dump.
> - [`server/scripts/restore.sh`](server/scripts/restore.sh) — restore a dump.
>
> Both read `DATABASE_URL` from `server/.env`. Pointing them at the company
> MariaDB is a one-line env change — **no code change**. Values still blocked on
> the company server are tracked in [PENDING-INPUTS.md](PENDING-INPUTS.md) §5.

---

## 1. What the backup contains

A **logical** dump (SQL text) of the single application database named in
`DATABASE_URL`, taken with a consistent snapshot so it is internally coherent
even while the app is writing:

| Flag | Why |
|---|---|
| `--single-transaction` | Consistent snapshot of InnoDB tables with no table locks — the app keeps running during backup |
| `--quick` | Streams rows instead of buffering whole tables in RAM |
| `--routines --triggers --events` | Stored programs travel with the data |
| `--default-character-set=utf8mb4` | Preserves Spanish accents / emoji correctly |
| `--hex-blob` | Binary-safe |
| `--no-tablespaces` | Avoids needing the `PROCESS` privilege (backup user stays least-privileged) |

Output is `gzip -9` compressed and, when `BACKUP_GPG_RECIPIENT` is set,
**public-key encrypted** at rest. A `.sha256` checksum sidecar is written next to
every dump so `restore.sh` can detect a truncated / rotted file before trusting it.

Filename: `longevai-<db>-YYYYMMDD-HHMMSS.sql.gz[.gpg]` (UTC timestamp).

---

## 2. Configuration (`server/.env`)

```ini
# Where dumps are written. On the VPS use an absolute path on a data volume.
BACKUP_DIR=/var/backups/longevai
# Dumps older than this are pruned by backup.sh after each successful run.
BACKUP_RETENTION_DAYS=14
# GPG public-key recipient. REQUIRED in production — dumps contain PHI.
# Leave blank ONLY for local synthetic-data dev.
BACKUP_GPG_RECIPIENT=ops@yourdomain.example
```

> ⚠️ **Production must set `BACKUP_GPG_RECIPIENT`.** An unencrypted PHI backup
> sitting on disk is a data-breach waiting to happen. The matching **private-key
> passphrase must be escrowed OFF the server** (a password manager), or an
> encrypted backup you cannot decrypt becomes useless. See PENDING-INPUTS §5.2–5.3.

---

## 3. Running a backup

### Production (Linux VPS, MariaDB client installed)

```bash
cd /path/to/app/server
bash scripts/backup.sh
```

### Local dev (Windows / no client on host — DB is in Docker)

The dev database lives inside the `longevai-mariadb-dev` container, which ships
the client. Run the dump *inside* it — no host install needed:

```bash
cd server
MARIADB_CLIENT_MODE=docker:longevai-mariadb-dev bash scripts/backup.sh
```

`MARIADB_CLIENT_MODE` defaults to `local` (production). The `docker:<container>`
form is a **test hook only**; production never sets it.

### Automate it with cron (on the VPS)

```cron
# Daily at 02:30 UTC. Logs to a rotating file; alert if the job exits non-zero.
30 2 * * *  cd /path/to/app/server && /usr/bin/bash scripts/backup.sh >> /var/log/longevai-backup.log 2>&1
```

> The dump stays on the VPS. **A backup on the same box does not survive losing
> the box** — a second cron step (or `rsync`/`rclone`) must copy each dump to an
> off-box destination. That destination is still PENDING (§5.1).

---

## 4. The restore drill (do this regularly — it is the whole point)

`restore.sh` **defaults to a safe drill**: with no `--target`, it restores into a
throwaway scratch database `<db>_restore_check` and never touches live data.

### Production drill

```bash
cd /path/to/app/server
bash scripts/restore.sh /var/backups/longevai/longevai-<db>-<stamp>.sql.gz
```

### Local drill (Docker)

```bash
cd server
MARIADB_CLIENT_MODE=docker:longevai-mariadb-dev \
  bash scripts/restore.sh var/backups/longevai-longevai_dev-<stamp>.sql.gz
```

The script will:

1. **Verify the sha256 checksum** (fails loudly if the file is corrupt).
2. Decrypt (`.gpg`) → decompress (`.gz`).
3. Drop & recreate the scratch DB, then load the dump.
4. Print per-table row counts as proof the load worked.

**Drill acceptance:** row counts in the scratch DB match production. Drop the
scratch DB afterwards (`DROP DATABASE <db>_restore_check;`).

### Real disaster-recovery restore (destructive — overwrites the live DB)

Only in an actual recovery, and only deliberately:

```bash
bash scripts/restore.sh <file> --target <live_db_name> --yes
```

Without `--yes`, restoring over a named target is refused.

---

## 5. Verified round-trip (local, 2026-07-17)

Proven end-to-end against a real MariaDB 11.4 container, synthetic data only:

- `backup.sh` → 14 KB gzip dump + sha256 sidecar, exit 0.
- `restore.sh` → checksum **OK**, loaded into scratch DB.
- **Exact row counts matched across all 9 tables** (users 12, residents 3,
  vital_signs 466, audit_logs 21, organizations 1, consents 6, resident_access 1,
  refresh_tokens 14, fixed_inputs 1).
- Content spot-check: residents + latest glucose reading (188 mg/dL) restored intact.

---

## 6. Still blocked on the company server (see PENDING-INPUTS §5)

| # | Needed | Why |
|---|---|---|
| 5.1 | Off-box backup destination | A same-VPS backup dies with the VPS |
| 5.2 | GPG recipient / public key | Dumps contain PHI and must be encrypted at rest |
| 5.3 | Passphrase escrow location (NOT the server) | An undecryptable backup is not a backup |
| 5.4 | A host to run the restore drill on | An untested backup is a hope |
