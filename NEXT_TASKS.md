# NEXT TASKS — Remaining Work

This document tracks incomplete work after the initial implementation session.

## High Priority (Complete Before UAT)

### Analytics Dashboard (Phase 17)
- [ ] `/analytics` page with role-gated widgets
- [ ] Revenue charts (quotations → invoices → payments)
- [ ] Pipeline: clients → projects → quotations → agreements → invoices → receipts
- [ ] Aging reports (overdue invoices, pending approvals)
- [ ] User activity audit summary

### PDF Fidelity QA Automation (Phase 18)
- [ ] `npm run pdf:qa` script using Playwright + pixelmatch
- [ ] Visual comparison: generated vs. source PDFs (per-page screenshots)
- [ ] Extraction comparison: text content + critical fields
- [ ] CI integration: fail build on fidelity regression
- [ ] Baseline images for all 5 templates (6+6+6+1+1=20 pages)

### Security & Compliance Tests (Phase 19)
- [ ] OWASP ZAP scan against running app
- [ ] Dependency audit: `npm audit fix`
- [ ] Penetration test: auth bypass, IDOR, XSS, CSRF
- [ ] Rate limit verification under load
- [ ] Secret scanning: `truffleHog` / `gitleaks`
- [ ] CSP header validation

### Concurrency & Idempotency Tests (Phase 20)
- [ ] Automated test: 100 concurrent payment submissions → exactly 1 recorded
- [ ] Automated test: 50 concurrent project edits → optimistic lock works
- [ ] Automated test: network retry simulation (fetch abort + retry)
- [ ] Database deadlock detection under stress

## Medium Priority (Post-UAT)

### Documentation Completion
- [ ] `API.md` — OpenAPI spec for all endpoints
- [ ] `DATABASE.md` — ERD, table descriptions, indexes
- [ ] `DEPLOYMENT.md` — Detailed infra, CI/CD, scaling
- [ ] `TESTING.md` — Unit, integration, e2e, PDF QA
- [ ] `PDF-PIPELINE.md` — Template development guide, adding new templates
- [ ] `RUNBOOK.md` — Incident procedures, rollback, DR

### AGENTS.md & README.md Updates
- [ ] Add implementation status to AGENTS.md
- [ ] Update README with quick-start for developers
- [ ] Document PDF template development workflow

### Production Hardening
- [ ] Structured logging with correlation IDs
- [ ] Health check endpoint with dependency checks
- [ ] Graceful shutdown for PDF worker
- [ ] Database connection pooling tuning
- [ ] CDN for static assets (logo, fonts)
- [ ] Rate limiting with Redis backend
- [ ] Feature flags for gradual rollout

## Low Priority (Future Enhancements)

### User Experience
- [ ] Dark mode toggle (already in mockups)
- [ ] Keyboard shortcuts (Cmd+K command palette)
- [ ] Real-time notifications (WebSocket/SSE)
- [ ] Drag-and-drop project kanban
- [ ] Bulk client import (CSV/Excel)

### Document Features
- [ ] Template editor (visual HTML/CSS editor)
- [ ] Digital signature integration (DocuSign/Adobe Sign)
- [ ] Document comparison (diff between versions)
- [ ] Automated reminder emails (due dates, expirations)
- [ ] Multi-language support (i18n)

### Integrations
- [ ] Razorpay/Stripe payment links on invoices
- [ ] GSTN e-invoice API (India compliance)
- [ ] Slack/Teams notifications
- [ ] Webhook system for external systems
- [ ] Zapier/Make.com connectors

---

## Quick Wins (Can Do in Next Session)

1. **Analytics skeleton** — Add `/analytics` page with static cards, wire to real queries
2. **PDF QA script** — Basic pixelmatch comparison for quotation template
3. **API.md** — Generate from Zod schemas using `@anatine/zod-openapi`
4. **GitHub Actions CI** — Typecheck, build, test on push
5. **Dependabot** — Auto-update dependencies

---

*Last updated: 2026-08-12*
*Priority order follows PROMPT 15 (priority order) from master spec.*