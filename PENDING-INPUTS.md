# PENDING INPUTS — what is blocked on the company VPS + MariaDB

> **Purpose.** Phase 1 was built **without** any server access. Everything that
> needs the company infrastructure is deliberately left as a clearly-marked
> placeholder. When IT/management hands over the details, fill in the table
> below and the marked lines — nothing else needs to change.
>
> **Search the repo for `### PENDING ###` to find every blank.**

| Legend | Meaning |
|---|---|
| 🟥 **BLOCKING** | Phase 1 cannot be deployed until this is known |
| 🟨 **SOON** | Needed within Week 1–2 |
| 🟩 **LATER** | Week 2–3, not urgent |

---

## 1. 🟥 MariaDB

| # | What we need | Why | Goes into |
|---|---|---|---|
| 1.1 | **Host / port** (expected `127.0.0.1:3306`) | The API connects over loopback; the DB must **not** be exposed publicly | `server/.env` → `DATABASE_URL` |
| 1.2 | **Database name** (suggested `longevai`) | — | `DATABASE_URL` |
| 1.3 | **Dedicated DB user + password** (suggested user `longevai`, **not root**) | Least privilege — a compromised API must not own the whole server | `DATABASE_URL` |
| 1.4 | **MariaDB version** (`mysql --version`) | Prisma `mysql` provider needs **10.6+**; we assume **11.x** | confirm only |
| 1.5 | Confirm the DB is created with **`utf8mb4`** | Spanish accents (`á`, `ñ`) and any emoji in notes corrupt otherwise | DB creation |

**Commands to run on the VPS** (needs root — *you* run these, not me):

```sql
CREATE DATABASE longevai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'longevai'@'localhost' IDENTIFIED BY 'A_STRONG_PASSWORD_HERE';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON longevai.* TO 'longevai'@'localhost';
FLUSH PRIVILEGES;
```

```bash
# Confirm MariaDB listens on loopback ONLY (expect 127.0.0.1:3306, never 0.0.0.0)
sudo ss -lntp | grep 3306
```

> **Hardening for later (Week 3):** once migrations are settled, revoke
> `CREATE/ALTER/DROP` from the runtime user and run migrations as a separate
> migration user. Also revoke `UPDATE`/`DELETE` on `audit_logs` so the
> append-only audit chain is enforced by the database itself, not by our code.

---

## 2. 🟥 VPS / deployment

| # | What we need | Goes into |
|---|---|---|
| 2.1 | **Deploy path** for the API (suggested `/srv/longevai-api`) | `deploy/longevai-api.service.template` → `WorkingDirectory` |
| 2.2 | **Service user** (suggested `longevai`, unprivileged, `nologin`) | same file → `User=` / `Group=` |
| 2.3 | **Node path** (`which node`) and version (**must be ≥ 22**) | same file → `ExecStart` |
| 2.4 | **Free port** for the API (assumed **3001** — confirm nothing else uses it) | `server/.env` → `PORT`, and the nginx `proxy_pass` |
| 2.5 | 🟥 **RESOLVE:** the SPA web root — `README.md` says **`/srv/longevai`**, but `deploy/nginx-longevai.conf` says **`/var/www/longevai`**. Which is actually live? | `deploy/nginx-longevai-api.conf.template` → `root` |
| 2.6 | The existing `develop-longevai` nginx + systemd config (**redact secrets**) so we mirror your working pattern | reference only |

---

## 3. 🟨 Domain & TLS

| # | What we need | Notes |
|---|---|---|
| 3.1 | Confirm the domain is **`longevai.cerounocero.online`** | `nginx-longevai-api.conf.template` → `server_name` |
| 3.2 | Is **HTTPS/certbot** already set up? The current committed nginx conf is **plain HTTP (port 80) only** | If not: `sudo certbot --nginx -d longevai.cerounocero.online` |
| 3.3 | **No new DNS record needed** — the API is same-origin at `/api/` under the existing domain | ✅ nothing to do |

---

## 4. 🟨 Secrets

> ⚠️ **Never send these to me, never commit them.** Generate them **on the server**,
> put them in `/srv/longevai-api/.env`, `chmod 600`, owned by the service user.

| # | Secret | How to generate |
|---|---|---|
| 4.1 | `JWT_ACCESS_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| 4.2 | `JWT_REFRESH_SECRET` | same command again — **must differ** from 4.1 |
| 4.3 | `DATABASE_URL` password | from §1.3 (URL-encode any special characters) |
| 4.4 | `COOKIE_DOMAIN` | `longevai.cerounocero.online` |

---

## 5. 🟩 Backups (before any real resident data)

| # | What we need | Why |
|---|---|---|
| 5.1 | **Off-box backup destination** (another host / object storage) | A backup on the same VPS does not survive losing the VPS |
| 5.2 | **GPG recipient / key** for encrypting dumps | Backups contain PHI |
| 5.3 | **Passphrase escrow location** (a password manager, *not* the server) | An encrypted backup you cannot decrypt is not a backup |
| 5.4 | A host to run the **restore drill** on | An untested backup is a hope, not a plan |

---

## 6. 🟩 Anthropic (Week 2 — not needed for Phase 1)

| # | What we need | Notes |
|---|---|---|
| 6.1 | **`ANTHROPIC_API_KEY`** | Goes in the server `.env` only. My code reads `process.env.ANTHROPIC_API_KEY` — I never need to see the value |
| 6.2 | **Monthly spend cap** (default assumed **$50 USD**) | `AI_MONTHLY_SPEND_CAP_USD` |
| 6.3 | 🟥 **DPA + zero-retention agreement with Anthropic** | **Required before any real PHI reaches the API.** Until then the AI runs on synthetic data only |

---

## 7. 🟨 GitHub

| # | What we need |
|---|---|
| 7.1 | Confirm I should keep committing to the branch **`feat/phase1-backend`** |
| 7.2 | Who reviews/merges the PR (I do **not** push without your say-so) |
| 7.3 | Is a CI runner available (GitHub Actions), or is deploy manual for now? |

---

## 8. Decisions I took as defaults (change any of these freely)

| Decision | Default I used | Why |
|---|---|---|
| Backend location | monorepo **`server/`** | Same origin, shared conventions, one clone |
| Language | **TypeScript** | It is a clinical system; types catch real bugs |
| Node | **22 LTS** | Matches your local `v22.19.0` |
| Framework | **Fastify 5** | Per the roadmap |
| Password hashing | **argon2id** (`@node-rs/argon2`, m=19MiB t=2 p=1) | OWASP baseline; prebuilt binaries, no node-gyp |
| Tokens | **JWT access (15m) + rotating opaque refresh (30d)**, httpOnly cookies | XSS cannot read them |
| Money | **BigInt centavos**, `Intl.NumberFormat` MXN | No float money, ever |
| Branch | `feat/phase1-backend` | — |

---

## 9. What already works WITHOUT any of the above

These were built and verified with **zero server access**:

- ✅ `server/` Fastify app + `/api/v1/health` (+ `/health/ready`)
- ✅ Prisma schema for MariaDB — **validated**, and the initial migration SQL
  generates correctly (`npm run migration:preview`)
- ✅ Money util — **14 unit tests pass**, incl. float-safety and >2^53 precision
- ✅ RBAC matrix — **11 unit tests pass** (chef can't read vitals; family is
  scoped to their own resident; CEO is read-only)
- ✅ Auth skeleton: argon2id + JWT + rotating refresh + login/refresh/logout/me
- ✅ Hash-chained append-only `AuditLog`
- ✅ `db:seed` / `db:wipe` (4 guards) / `db:reset` scripts
- ✅ i18n audit script — **already measuring: 99.7% ES/EN coverage, 5 issues**
- ✅ nginx + systemd templates, fully written, awaiting only the values above

**The only thing missing to run it end-to-end is a MariaDB connection string.**
