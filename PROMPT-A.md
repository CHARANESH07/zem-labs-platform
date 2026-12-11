# PROMPT A — DEVELOPMENT / BUILD

## Purpose
Build the complete ZEM Labs application and PDF generation pipeline from the existing project at `C:\Users\chara\New folder`.

## Prerequisites
- Node.js 20+ (tested on 24.15.0)
- npm 10+ (tested on 11.12.1)
- Git 2.40+
- 2GB+ free disk space

## Steps

### 1. Inspect Existing Project
```bash
cd "C:\Users\chara\New folder"
ls -la
cat spec.md | head -100
cat README.md
```

### 2. Install Dependencies
```bash
npm install --no-audit --no-fund
npm run pdf:install  # Installs Playwright Chromium (~150MB)
```

### 3. Database Setup
```bash
npm run db:generate    # Generates Prisma Client
npm run db:migrate     # Runs migrations, creates dev.db
npm run db:seed        # Seeds org, roles, users, demo client/project
```

### 4. Verify Build
```bash
npm run typecheck      # TypeScript compilation check
npm run build          # Next.js production build
```

### 5. Run Development Server
```bash
npm run dev            # Starts on http://localhost:3001 (or 3000)
# In another terminal:
npm run start:worker   # Background PDF job processor
```

### 6. Verify Core Flows
```bash
# Login as Project Manager
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"pm@zemlabs","password":"Zemlabs@123","remember":false}'

# Check session
curl -b "zem_session=<token>" http://localhost:3001/api/auth/me

# List clients
curl -b "zem_session=<token>" http://localhost:3001/api/clients

# Run wizard: project → client → review → generate
curl -X POST http://localhost:3001/api/generate \
  -H "Content-Type: application/json" \
  -b "zem_session=<token>" \
  -d '{"projectId":"demo-project-ecom","clientId":"demo-client-apex","documentType":"quotation"}'
```

### 7. PDF Quality Check
```bash
npm run pdf:qa  # Compares generated PDFs against source templates
```

## Expected Outcomes
- ✅ All 6 roles can login with correct permissions
- ✅ Client CRUD works with validation
- ✅ Project CRUD with 16 SOW fields
- ✅ Services/pricing catalogue + project pricing
- ✅ 4-step wizard completes end-to-end
- ✅ PDFs generated for all 7 document types
- ✅ PDFs match source templates visually
- ✅ Document versioning and audit logs created

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Port 3000 in use | Server auto-selects 3001; check dev output |
| Playwright Chromium missing | `npm run pdf:install` |
| DB locked | Delete `prisma/dev.db` and re-run migrate |
| MFA token invalid | Check system clock; TOTP is time-sensitive |
| PDF generation timeout | Increase `PDF_WORKER_CONCURRENCY` or check Chromium |

## Next Steps After Build
1. Run PROMPT B for QA/UAT validation
2. Configure production environment (Supabase, R2, Redis)
3. Run PROMPT C for deployment