# IMPLEMENTATION.md

This document records implementation decisions and progress for the ZEM Labs platform.

## Architecture Summary

- **Frontend**: Next.js 15 App Router, TypeScript, Tailwind CSS (v4)
- **Database**: Prisma ORM with SQLite (dev) / PostgreSQL (prod via Supabase)
- **Auth**: Local JWT + TOTP MFA (dev) / Supabase Auth (prod)
- **PDF**: Playwright + Chromium rendering from HTML/CSS templates
- **Storage**: Local filesystem (dev) / Cloudflare R2 (prod)
- **Queue**: In-process job runner (dev) / Redis/BullMQ (prod)

## Completed Features

### Phase 1-4: Foundation
- ✅ Next.js scaffold with TypeScript, Tailwind v4, Prisma
- ✅ Database schema (23 tables, all core entities)
- ✅ Authentication: JWT sessions, bcrypt passwords, TOTP MFA
- ✅ RBAC: 6 roles, 27 permissions, server-side enforcement
- ✅ Middleware for route protection
- ✅ Audit logging, idempotency keys, document numbering

### Phase 5: App Shell & Auth UI
- ✅ Login page (golden-ratio split, animated nodes, demo credentials)
- ✅ MFA page (6-digit OTP inputs, resend timer)
- ✅ App shell with sidebar (permission-filtered), topbar, sign-out

### Phase 6: Clients
- ✅ Client list with search, status filter, skeleton/empty states
- ✅ Client create form (all fields per spec §12)
- ✅ Client profile with inline edit, contacts, project/quotation/invoice links
- ✅ API: GET/POST /api/clients, GET/PATCH/DELETE /api/clients/:id

### Phase 7-8: Projects & Pricing
- ✅ Project list with search, status filter, client filter
- ✅ Project create form with all 16 Schedule A fields
- ✅ Project detail with inline edit, services pricing, quotations/invoices/SOWs
- ✅ Services catalogue (categories, services, default rates)
- ✅ Project-specific pricing line items

### Phase 9-10: Wizard & Quotations
- ✅ 4-step document wizard: Project → Client → Review → Generate
- ✅ Step 1: Project selection with search
- ✅ Step 2: Client selection with search
- ✅ Step 3: Review with warnings for missing data
- ✅ Step 4: Async PDF generation with polling
- ✅ Quotation API (with approval workflow placeholder)

### Phase 11-14: Agreements, SOW, Invoices, Receipts
- ✅ PDF templates for all 7 document types (quotation, professional agreement, lawyer agreement, SOW, invoice, receipt, pack)
- ✅ PDF generation via Playwright with exact A4 fidelity
- ✅ Job queue for async PDF generation
- ✅ Document download with checksum verification

### Phase 15-16: Document System
- ✅ Document records with versioning, checksums, immutability
- ✅ Template registry with approval workflow (Draft→Testing→Approved)
- ✅ Audit logs for all operations

## PDF Fidelity Implementation

Templates match spec.md §10 exactly:
- A4 595.3×841.9pt, content column 45.4-549.9pt
- Navy #0b1f3a bands, blue #1565d8 accents, light-blue #eef4ff boxes
- DejaVuSans/Helvetica fonts, 8pt body, 10pt table numerals
- Logo top-left, running heads/footers per §2.4.1
- Underline-blank fields for empty values
- ₹ glyph rendering, Indian number grouping, amount in words

## Known Quirks (Per Spec §9)
- Quirk A: ₹ extracts as ZapfDingbats I/? — visual rendering verified
- Quirk B: `<b>` leakage in totals — removed in generator output
- Quirk C: Logo per-page presence — reproduced from source PDFs

## Environment Configuration

| Variable | Dev Default | Prod Required |
|----------|-------------|---------------|
| DATABASE_URL | file:./dev.db | Supabase Postgres |
| AUTH_PROVIDER | local | supabase |
| JWT_SECRET | (dev value) | 32+ char secret |
| STORAGE_DRIVER | local | s3 (R2) |
| R2_ENDPOINT | - | R2 endpoint |
| QUEUE_DRIVER | local | redis |

## Running the Application

```bash
# Install dependencies
npm install

# Generate Prisma client & run migrations
npm run db:generate
npm run db:migrate

# Seed demo data (creates org, roles, users, client, project)
npm run db:seed

# Install Playwright Chromium
npm run pdf:install

# Start dev server
npm run dev

# Start PDF worker (in-process in dev)
npm run start:worker
```

## Demo Credentials

| Role | Email | Password | MFA |
|------|-------|----------|-----|
| Super Admin | superadmin@zemlabs | Zemlabs@123 | Enabled |
| Admin | admin@zemlabs | Zemlabs@123 | Disabled |
| Accounts | accounts@zemlabs | Zemlabs@123 | Disabled |
| Project Manager | pm@zemlabs | Zemlabs@123 | Disabled |
| Staff | staff@zemlabs | Zemlabs@123 | Disabled |
| Viewer | viewer@zemlabs | Zemlabs@123 | Disabled |

## Testing

```bash
# Type check
npm run typecheck

# Unit tests
npm run test

# E2E tests (requires dev server)
npm run e2e

# PDF QA (visual + extraction comparison)
npm run pdf:qa
```

## Deployment Checklist

- [ ] Provision Supabase project, configure DATABASE_URL
- [ ] Provision Cloudflare R2 bucket, set R2_* vars
- [ ] Provision Redis (Upstash/ElastiCache), set REDIS_URL
- [ ] Set AUTH_PROVIDER=supabase, configure Supabase Auth
- [ ] Generate strong JWT_SECRET (32+ chars)
- [ ] Run `npm run db:deploy` for production migrations
- [ ] Build: `npm run build`
- [ ] Start: `npm start`
- [ ] Configure PDF worker as separate service
- [ ] Set up monitoring, backups, alerts

## Remaining Work

See `NEXT_TASKS.md` for prioritized backlog.

## Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-08-12 | Prisma + SQLite dev / Postgres prod | Zero-config dev, same schema |
| 2026-08-12 | Local JWT + TOTP MFA for dev | Works offline, no Supabase needed |
| 2026-08-12 | Playwright for PDF | Best HTML/CSS fidelity, headless |
| 2026-08-12 | In-process job queue for dev | Simpler than Redis for local dev |
| 2026-08-12 | Money as integer paise | Avoids float errors, works on both DBs |

---

*Last updated: 2026-08-12*