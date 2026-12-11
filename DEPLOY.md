# Deploying to Vercel

The app is serverless-ready: PostgreSQL, S3-compatible storage (Cloudflare R2),
and serverless Chromium for PDF generation. All setup is manual once; then every
push to `main` deploys automatically.

## 1. Postgres (Neon or Supabase)

Vercel functions have no persistent disk, so SQLite cannot be used.

This workspace is already linked to Neon project `super-night-42676600`
(default branch `production`), and the schema is migrated and seeded. For
Vercel, copy the pooled `DATABASE_URL` from the local `.env` file — never
commit it.

To set up a different database:

1. Create a project at [neon.tech](https://neon.tech) (free tier is enough).
2. Copy the **direct** (non-pooler) connection string for the one-time setup:

   ```powershell
   cd "C:\zemlabsss\New folder"
   $env:DATABASE_URL="postgresql://<user>:<pass>@<host>/<db>?sslmode=require"
   npx prisma migrate deploy
   npm run db:seed
   ```

3. Use the **pooled** connection string (contains `-pooler`) as the Vercel
   `DATABASE_URL`. Keep the direct URL for future migrations:
   `DATABASE_URL=<direct-url> npx prisma migrate deploy`.

The seed creates the demo organization, company record and users
(`admin@zemlabs` / `Zemlabs@123`, plus `superadmin@zemlabs` with MFA).
**Change or remove the demo users before real use.**

## 2. Storage (Neon Object Storage or Cloudflare R2)

This workspace uses **Neon Object Storage** (S3-compatible), already provisioned:
`zemlabs-documents` is declared in `neon.ts` and created with `neon deploy`.
`neon deploy` also pulled the credentials into `.env`
(`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`,
`AWS_REGION`) plus `R2_BUCKET=zemlabs-documents`.

For Vercel, add those five variables plus `STORAGE_DRIVER=s3`.

<details>
<summary>Alternative: Cloudflare R2</summary>

Create an R2 bucket + API token and set `STORAGE_DRIVER=s3`, `R2_ENDPOINT`,
`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`. The `R2_*` variables
override the `AWS_*` fallbacks in `src/lib/config.ts`.

</details>

## 3. Vercel

1. Dashboard → **Add New → Project** → import `CHARANESH07/zem-labs-platform`.
2. Framework preset: **Next.js**. Root directory: repo root.
3. Build command can stay default — `postinstall` runs `prisma generate`.
4. Node.js version: **22.x**.
5. Add these environment variables (Production and Preview):

| Variable | Value |
|---|---|
| `DATABASE_URL` | pooled Neon/Supabase Postgres URL |
| `NEXT_PUBLIC_APP_URL` | `https://<project>.vercel.app` (or custom domain) |
| `APP_NAME` | `ZEM Labs Internal Platform` |
| `AUTH_PROVIDER` | `local` |
| `JWT_SECRET` | 64 random chars (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `JWT_EXPIRES_IN` | `8h` |
| `JWT_REMEMBER_EXPIRES_IN` | `720h` |
| `SEED_ENABLED` | `false` |
| `STORAGE_DRIVER` | `s3` |
| `AWS_ACCESS_KEY_ID` | from `.env` (Neon Object Storage) |
| `AWS_SECRET_ACCESS_KEY` | from `.env` |
| `AWS_ENDPOINT_URL_S3` | from `.env` |
| `AWS_REGION` | from `.env` |
| `R2_BUCKET` | `zemlabs-documents` |
| `QUEUE_DRIVER` | `local` |
| `PDF_WORKER_CONCURRENCY` | `1` |
| `RATE_LIMIT_GLOBAL` | `120` |
| `RATE_LIMIT_AUTH` | `10` |
| `AUDIT_LOG_ENABLED` | `true` |
| `LOG_LEVEL` | `info` |

Do **not** set `NODE_ENV` — Vercel manages it.

Supabase auth, Redis queue and the separate PDF worker are not wired up in this
codebase; leave `AUTH_PROVIDER=local` and `QUEUE_DRIVER=local`.

## 4. Verify end to end

1. `https://<project>.vercel.app/api/health` → database and storage healthy.
2. Log in as `admin@zemlabs` (no MFA step).
3. **Settings → Company**: fill legal name, GSTIN, bank/UPI, signatory. Empty
   fields print as blanks on PDFs.
4. Create a client and a project with services.
5. Generate a quotation from the wizard; the worker runs inside the request
   (300s cap on Hobby with Fluid compute) and the PDF is stored in Neon Object
   Storage. Download it and
   confirm layout.
6. Generate an invoice and a receipt.

## Local development

After the switch to PostgreSQL, local dev needs a Postgres URL too (e.g. a Neon
dev branch or local Postgres):

```powershell
$env:DATABASE_URL="postgresql://..."; npx prisma migrate deploy; npm run dev
```

If `*.neon.tech` does not resolve on your network (some DNS servers refuse it),
set DNS to `8.8.8.8`/`1.1.1.1` or run the app/migrations in a Docker container
with `--dns 8.8.8.8`.

PDF rendering uses the locally installed Playwright Chromium
(`npx playwright install chromium`); on Vercel it uses `@sparticuz/chromium`.
