# PROMPT C — DEPLOYMENT / PRODUCTION

## Purpose
Deploy the validated ZEM Labs application from staging to production with full infrastructure, monitoring, and rollback capability.

## Prerequisites
- PROMPT A (build) completed
- PROMPT B (QA/UAT) passed with sign-off
- Production infrastructure provisioned

## Infrastructure Requirements

### 1. Supabase (PostgreSQL + Auth)
- Create Supabase project
- Enable Email/Password + TOTP MFA
- Configure redirect URLs: `https://app.zemlabs.in/auth/callback`
- Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- Run migrations: `npm run db:deploy` (pointing to Supabase DATABASE_URL)
- Create storage bucket for PDFs (optional, using R2 instead)

### 2. Cloudflare R2 (Object Storage)
- Create R2 bucket: `zemlabs-documents`
- Set CORS policy for direct uploads if needed
- Generate API token with `ObjectRead`, `ObjectWrite`, `ObjectList`
- Set `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
- Optional: Custom domain for public downloads

### 3. Redis (Queue/Background Jobs)
- Provision Redis (Upstash, Redis Cloud, or ElastiCache)
- Enable TLS
- Set `REDIS_URL`, `QUEUE_DRIVER=redis`

### 4. Application Hosting
- Vercel (recommended for Next.js) or Docker on Kubernetes/ECS
- Set environment variables (see below)
- Configure custom domain: `app.zemlabs.in`
- Enable HTTPS, HSTS, CSP headers

### 4. DNS & TLS
- A/AAAA records for `app.zemlabs.in` → Vercel/ALB
- CAA record for Let's Encrypt / cert provider
- TLS 1.3 only, HSTS max-age=31536000

## Environment Variables (Production)

```bash
# App
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://app.zemlabs.in
APP_NAME="ZEM Labs Internal Platform"

# Database (Supabase)
DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres

# Auth (Supabase)
AUTH_PROVIDER=supabase
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>

# JWT (for local sessions if hybrid)
JWT_SECRET=<32-char-minimum-from-cryptographically-secure-rng>
JWT_EXPIRES_IN=8h
JWT_REMEMBER_EXPIRES_IN=720h

# Storage (R2)
STORAGE_DRIVER=s3
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=<key-id>
R2_SECRET_ACCESS_KEY=<secret>
R2_BUCKET=zemlabs-documents
R2_PUBLIC_URL=https://docs.zemlabs.in  # optional custom domain

# Queue (Redis)
QUEUE_DRIVER=redis
REDIS_URL=rediss://default:<password>@<host>:<port>

# PDF
PDF_WORKER_CONCURRENCY=4
PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium  # or installed path

# Security
RATE_LIMIT_GLOBAL=120
RATE_LIMIT_AUTH=10
AUDIT_LOG_ENABLED=true
LOG_LEVEL=warn
```

## Deployment Steps

### 1. Pre-Deployment Checklist
- [ ] QA sign-off documented (PROMPT B)
- [ ] All environment variables set in Vercel/hosting
- [ ] Supabase project created, migrations applied
- [ ] R2 bucket created, CORS configured
- [ ] Redis instance running, accessible
- [ ] DNS records configured
- [ ] SSL certificate provisioned
- [ ] Backup/DR plan documented

### 2. Deploy Application
```bash
# Option A: Vercel (recommended)
vercel --prod --env DATABASE_URL=<url> --env SUPABASE_URL=<url> ...

# Option B: Docker
docker build -t zemlabs-platform .
docker run -d --env-file .env.production -p 3000:3000 zemlabs-platform

# Option C: Kubernetes
kubectl apply -f k8s/
```

### 3. Deploy PDF Worker (Separate Service)
```bash
# Build worker image
docker build -f Dockerfile.worker -t zemlabs-pdf-worker .
# Deploy as separate deployment with QUEUE_DRIVER=redis
```

### 4. Run Production Migrations
```bash
DATABASE_URL=<prod-url> npm run db:deploy
```

### 5. Seed Production (Minimal)
```bash
# Only create org, roles, permissions, admin user
# NO demo clients/projects
DATABASE_URL=<prod-url> SEED_ENABLED=true npm run db:seed
```

### 6. Post-Deploy Verification
```bash
# Health check
curl https://app.zemlabs.in/api/health

# Login test
curl -X POST https://app.zemlabs.in/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@zemlabs.in","password":"<secure-password>","remember":false}'

# PDF generation test
curl -X POST https://app.zemlabs.in/api/generate \
  -H "Content-Type: application/json" \
  -b "zem_session=<token>" \
  -d '{"projectId":"<id>","clientId":"<id>","documentType":"quotation"}'
# Poll job, download PDF, verify visual fidelity

# Audit log check
curl https://app.zemlabs.in/api/audit-logs -b "zem_session=<admin_token>"
```

## Monitoring & Observability

### Application Metrics (Vercel/Datadog/Prometheus)
- Request latency (p50, p95, p99)
- Error rate by endpoint
- Active sessions
- PDF generation queue depth
- DB connection pool usage

### Alerts (PagerDuty/Opsgenie)
| Condition | Severity | Action |
|-----------|----------|--------|
| Error rate > 1% for 5m | Critical | Page on-call |
| PDF queue > 100 for 10m | Warning | Notify team |
| DB connections > 80% | Warning | Scale pool |
| Disk space > 85% | Warning | Cleanup/expand |
| Auth failures > 10/min | Critical | Page on-call |

### Logging
- Structured JSON logs to stdout
- Log levels: error, warn, info, debug
- Never log: passwords, tokens, secrets, payment credentials
- Correlation IDs for request tracing

## Backup & Disaster Recovery

### Database (Supabase)
- Point-in-time recovery: enabled (default 7 days)
- Manual backup before major deployments
- RPO: 15-60 min (Supabase default)
- RTO: 1-4 hours

### Object Storage (R2)
- Versioning enabled on bucket
- Cross-region replication (optional)
- Lifecycle rules for old PDFs

### Application Code
- Git main branch protected
- Vercel deployments = immutable snapshots
- Rollback: `vercel rollback <deployment-url>`

### DR Testing
- Quarterly: Restore DB from backup to staging
- Quarterly: Verify PDF worker failover
- Document restore procedures in RUNBOOK.md

## Rollback Procedure

### Application Rollback (Vercel)
```bash
vercel rollback <previous-deployment-url>
# Or via dashboard: Deployments → ... → Rollback
```

### Database Rollback
```bash
# Supabase: Restore from point-in-time backup
# 1. Go to Supabase Dashboard → Database → Backups
# 2. Select timestamp → Restore
# 3. Verify data integrity
```

### PDF Worker Rollback
```bash
kubectl rollout undo deployment/zemlabs-pdf-worker
# Or docker: deploy previous image tag
```

## Incident Response

### Severity Levels
- **SEV-1**: Data loss, security breach, complete outage → Page immediately, 15min response
- **SEV-2**: Major feature broken, partial outage → Page, 30min response
- **SEV-3**: Minor bug, degraded performance → Ticket, 4hr response
- **SEV-4**: Cosmetic, low impact → Next sprint

### Runbook References
- See `RUNBOOK.md` for detailed procedures:
  - Database restore
  - PDF worker restart
  - Queue backlog clearing
  - Secret rotation
  - SSL certificate renewal

## Post-Launch (First 48 Hours)
- [ ] Monitor error rates, latency, queue depth
- [ ] Verify PDF generation completes < 30s
- [ ] Confirm audit logs writing
- [ ] Check backup jobs running
- [ ] Verify email/SMTP for notifications
- [ ] Load test: 100 concurrent PDF generations
- [ ] Security scan: `npm audit`, dependency check

## Go-Live Checklist
- [ ] PROMPT B UAT signed off
- [ ] All env vars set in production
- [ ] Migrations applied, seed data minimal
- [ ] DNS cutover complete, TLS verified
- [ ] Monitoring alerts firing correctly
- [ ] Backup jobs scheduled and tested
- [ ] Runbook accessible to on-call team
- [ ] Stakeholders notified of go-live
- [ ] Rollback plan reviewed with team

## Rollback Triggers
Automatically rollback if within 30 min of deploy:
- Error rate > 5%
- PDF generation failure rate > 10%
- API p99 latency > 5s
- Health check failing

---

*Last updated: 2026-08-12*
*Run PROMPT A → PROMPT B → PROMPT C in sequence for full lifecycle.*