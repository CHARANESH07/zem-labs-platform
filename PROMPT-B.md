# PROMPT B — EXECUTION / QA / UAT

## Purpose
Validate the completed ZEM Labs application through systematic testing across all roles, workflows, and quality dimensions.

## Prerequisites
- Application built and running (PROMPT A completed)
- Dev server at `http://localhost:3001`
- Demo data seeded (`npm run db:seed`)

## Test Matrix

### 1. Role-Based Access Control (RBAC)
Test each role against every permission:

| Role | Clients | Projects | Pricing | Quotations | Approvals | Invoices | Payments | Docs | Analytics | Admin |
|------|---------|----------|---------|------------|-----------|----------|----------|------|-----------|-------|
| Super Admin | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ R | ✅ RW |
| Admin | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ RW | ✅ R | ✅ R |
| Project Manager | ✅ RW | ✅ RW | ✅ R | ✅ RW | ✅ R | ✅ R | ✅ R | ✅ RW | ✅ R | ❌ |
| Accounts | ✅ R | ✅ R | ✅ RW | ✅ RW | ❌ | ✅ RW | ✅ RW | ✅ RW | ✅ R | ❌ |
| Staff | ✅ R | ✅ R | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ RW | ❌ | ❌ |
| Viewer | ✅ R | ✅ R | ❌ | ✅ R | ❌ | ❌ | ❌ | ✅ R | ❌ | ❌ |

**Test Method**: Login as each role, attempt UI actions + API calls, verify 403 on unauthorized.

### 2. Core Workflow (End-to-End)
```bash
# 1. Create Client
curl -X POST /api/clients -H "Content-Type: application/json" -b <cookie> \
  -d '{"legalName":"Test Corp","companyName":"Test Corp","address":"123 Main St","contactName":"John Doe","email":"john@test.com","phone":"+1234567890","gstin":"29AAAAA0000A1Z5","authorizedRepresentative":"John Doe","designation":"Director"}'

# 2. Create Project with SOW fields
curl -X POST /api/projects -H "Content-Type: application/json" -b <cookie> \
  -d '{"clientId":"<id>","name":"Test Project","status":"DRAFT","sowRef":"SOW-001","objective":"Build X","deliverables":"X,Y,Z",...}'

# 3. Add Pricing
curl -X POST /api/projects/<id>/services -H "Content-Type: application/json" -b <cookie> \
  -d '{"description":"Development","quantity":1,"ratePaise":500000}'

# 4. Generate Quotation via Wizard
curl -X POST /api/generate -H "Content-Type: application/json" -b <cookie> \
  -d '{"projectId":"<id>","clientId":"<id>","documentType":"quotation"}'
# Poll /api/jobs/<jobId> until SUCCEEDED
# Download PDF: /api/documents/<docId>/download

# 5. Approve Quotation (Admin/Super Admin)
curl -X POST /api/quotations/<id>/approve -H "Content-Type: application/json" -b <admin_cookie>

# 6. Generate Agreement
curl -X POST /api/generate ... -d '{"documentType":"agreement",...}'

# 7. Generate Invoice
curl -X POST /api/generate ... -d '{"documentType":"invoice",...}'

# 8. Record Payment (idempotent)
curl -X POST /api/payments -H "Content-Type: application/json" -b <cookie> \
  -d '{"clientId":"<id>","projectId":"<id>","invoiceId":"<id>","amountPaise":5000000,"method":"BANK_TRANSFER","utr":"UTR123","paymentDate":"2026-08-15"}'

# 9. Generate Receipt
curl -X POST /api/generate ... -d '{"documentType":"receipt",...}'

# 10. Generate Document Pack
curl -X POST /api/generate ... -d '{"documentType":"pack",...}'
```

### 3. Financial Safety Tests

| Scenario | Expected | Verify |
|----------|----------|--------|
| Double-click Generate Invoice | 1 invoice created | Check DB count |
| Double-submit Payment | 1 payment recorded | Check DB count, idempotency key |
| Network retry on Generate | 1 PDF generated | Job status SUCCEEDED once |
| Concurrent Project edits | Optimistic lock rejects stale | 409 CONFLICT on stale version |

### 4. Concurrency Tests
```bash
# Simulate concurrent edits
# Terminal 1: PATCH /api/projects/<id> with version=5
# Terminal 2: PATCH /api/projects/<id> with version=5 (after T1 commits)
# Terminal 2 should get 409 CONFLICT
```

### 5. PDF Fidelity Validation (Dual-Dimension QA)

#### A. Visual Fidelity
- [ ] Page count matches spec (Quotation: 1, Agreement: 6, Invoice: 1, Receipt: 1, Pack: 6)
- [ ] A4 dimensions: 595.3 × 841.9 pt
- [ ] Logo position/presence per §2.4.1
- [ ] Running heads/footers exact per template
- [ ] Navy bands, blue accents, light-blue boxes
- [ ] Table columns, row spacing, borders
- [ ] Signature blocks, underline blanks
- [ ] ₹ glyph renders correctly
- [ ] Page breaks at correct positions

#### B. Text/Extraction Fidelity
- [ ] Text selectable, searchable, copy/paste works
- [ ] Document numbers extract correctly
- [ ] Dates, amounts, client names extract
- [ ] No `<b>` leakage in totals
- [ ] No `{{...}}` binding leakage
- [ ] ₹ extraction documented (ZapfDingbats I/?)

**Tool**: `npm run pdf:qa` — outputs visual diff + extraction comparison reports.

### 6. UI/UX QA (All 17 Screens)
Test each screen for states:

| Screen | Loading | Skeleton | Empty | Success | Error | Validation | Permissions | Saved | Unsaved | Confirm | Retry | Session Expired |
|--------|---------|----------|-------|---------|-------|------------|-------------|-------|---------|---------|-------|-----------------|
| Login | ✅ | - | - | ✅ | ✅ | ✅ | - | - | - | - | ✅ | ✅ |
| MFA | ✅ | - | - | ✅ | ✅ | ✅ | - | - | - | - | ✅ | ✅ |
| Dashboard | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | - | - | - | ✅ | ✅ |
| Clients List | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | - | - | - | ✅ | ✅ |
| Client Profile | ✅ | - | - | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | ✅ |
| New Client | ✅ | - | - | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Projects List | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | - | - | - | ✅ | ✅ |
| Project Detail | ✅ | - | - | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | ✅ |
| New Project | ✅ | - | - | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Pricing | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | - | - | - | ✅ | ✅ |
| Wizard Steps 1-4 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | - | - | ✅ | ✅ | ✅ |
| Approvals | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | - | - | - | ✅ | ✅ |
| Documents | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | - | - | - | ✅ | ✅ |
| Invoices | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | - | - | - | ✅ | ✅ |
| Payments | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | - | - | - | ✅ | ✅ |
| Analytics | ✅ | ✅ | ✅ | ✅ | ✅ | - | ✅ | - | - | - | ✅ | ✅ |

Test on: Desktop (1920px), Tablet (768px), Mobile (375px)

### 7. Security Tests
- [ ] MFA required for superadmin
- [ ] JWT tokens expire, refresh works
- [ ] Passwords bcrypt-hashed (not plaintext)
- [ ] Rate limiting on auth endpoints
- [ ] No secrets in client bundle
- [ ] HTTPS enforced in prod
- [ ] Security headers present (CSP, HSTS, etc.)
- [ ] Audit logs capture all mutations
- [ ] Idempotency keys prevent duplicate financial records

### 8. Regression Tests
After any change, re-run:
- [ ] All 6 role logins
- [ ] Full workflow (client → project → quotation → agreement → invoice → payment → receipt → pack)
- [ ] PDF generation for all 7 types
- [ ] Idempotency on payment/invoice generation
- [ ] Optimistic locking on concurrent edits

### 9. UAT Checklist (Stakeholder Sign-off)
- [ ] Super Admin: User management, template approval, audit review
- [ ] Admin: Client/project oversight, approval queue, template mgmt
- [ ] Project Manager: Project creation, quotation gen, agreement gen, doc pack
- [ ] Accounts: Invoice gen, payment recording, receipt gen, financial reports
- [ ] Staff: Document generation, client/project read
- [ ] Viewer: Read-only access to all documents

## Test Reporting
Generate report with:
- Test cases passed/failed
- Screenshots of failures
- PDF QA reports (visual + extraction)
- Performance metrics (PDF gen time, API latency)
- Security scan results

## Go/No-Go Criteria
**Go**: All critical tests pass, 0 high-severity bugs, PDF fidelity ≥ 95% visual, 100% extraction accuracy for critical fields.
**No-Go**: Any critical workflow broken, PDF visual fidelity < 90%, security findings unaddressed.

## Next Step
After QA passes → Run PROMPT C for production deployment.