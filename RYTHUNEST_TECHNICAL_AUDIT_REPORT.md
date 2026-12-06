# RythuNest — Comprehensive Technical Audit, Zero-Budget Infrastructure & Scalability Assessment

**Date:** December 6, 2026  
**Scope:** Read-only Technical, Security, Database, Infrastructure, Scalability & Financial Feasibility Audit  
**Status:** Independent Review Deliverable (No code or database modifications performed during this audit)

---

## 1. Executive Summary

RythuNest is currently a **modular monolith** built on **Next.js 16.5.0 (App Router)**, **React 19.3.1**, **TypeScript 5**, **Tailwind CSS 4.3.3**, and **Prisma ORM 6.19.3** backed by **SQLite (`prisma/dev.db`)**. **[Verified from the codebase]**

Key audit findings:
1. **Core Marketplace & Phase 2 Foundations Work Locally:** Role-based authentication (5 roles), distance-based delivery rules (10 km retail cap, ₹0 Farm Pickup, wholesale minimums), atomic inventory reservation, quality inspection logging, dispute case management, unit economics calculation, and the bilingual Legal & Compliance Center are implemented and verified by 12 passing automated tests. **[Verified from the codebase / Measured through testing]**
2. **Critical Production Gaps:** SQLite is unsuitable for concurrent multi-writer serverless production; file uploads currently use URL strings rather than object storage; OTP/SMS, payment gateways, and real-time notifications are in sandbox/stub mode; and rate limiting is not yet implemented. **[Verified from the codebase]**
3. **Zero-Budget Commercial Hosting Trap:** **Vercel Hobby** strictly prohibits commercial/e-commerce use (`$20/month/seat` Pro required). **Cloudflare Pages + Workers + R2** explicitly permits commercial use on its free tier (`100,000` requests/day, `10 GB` R2 storage, `0` egress fees). **[Verified from official documentation]**

---

## 2. Current Technology Stack

| Layer | Technology & Version | Purpose | Status | Recurring Cost | Evidence |
|---|---|---|---|---|---|
| **Frontend & Backend** | Next.js `16.5.0` (App Router), React `19.3.1`, TypeScript `5` | Full-stack SSR/CSR UI & REST API routes | Working | ₹0 (Open Source) | `package.json`, `src/app/` |
| **Styling & Icons** | Tailwind CSS `4.3.3`, `lucide-react` `1.88.0` | Mobile-first responsive UI & bottom nav | Working | ₹0 | `package.json`, `src/components/Navbar.tsx` |
| **Database & ORM** | SQLite (`file:./dev.db`), Prisma `6.19.3` | Relational persistence & transactions | Working (Dev only) | ₹0 | `prisma/schema.prisma`, `src/lib/prisma.ts` |
| **Authentication** | `jose` `6.3.0`, `bcryptjs` `3.0.3` | HS256 JWT in HTTP-only cookies | Working | ₹0 | `src/lib/auth.ts`, `src/app/api/auth/*` |
| **Validation** | `zod` `4.6.7` | Server-side API payload validation | Working | ₹0 | `src/app/api/crops/route.ts`, `orders/route.ts` |
| **Testing** | Node.js `v24.22.1` (`node:test`), `vitest` `5.1.2` | Unit & business-rule tests | 12/12 passing (`node:test`) | ₹0 | `tests/acceptance.test.ts`, `tests/phase2.test.ts` |
| **PWA** | Web App Manifest | Installable mobile web app | Partial (no SW) | ₹0 | `public/manifest.json` |

**[Verified from the codebase]**

---

## 3. Existing Application Architecture

RythuNest is a **Single-Deployment Modular Monolith** (Next.js App Router serving both React UI and `/api/*` Route Handlers). **[Verified from the codebase]**

```mermaid
flowchart TD
    Client["Mobile / Desktop Browser (PWA)"] --> NextUI["Next.js App Router UI (src/app/)"]
    Client --> NextAPI["Next.js API Routes (src/app/api/)"]
    NextAPI --> Auth["JWT / RBAC (src/lib/auth.ts)"]
    NextAPI --> Distance["Distance & Rules (src/lib/distance.ts)"]
    NextAPI --> Prisma["Prisma ORM (src/lib/prisma.ts)"]
    Prisma --> DB[("SQLite dev.db")]
```

- **Working Features:** Multi-role auth, crop listing & filtering, 10 km retail delivery enforcement, Farm Pickup OTP, wholesale minimums, atomic inventory reservation, quality inspection API, dispute case workflow, admin finance metrics, bilingual legal consent. **[Verified from the codebase]**
- **Mock / Sandbox Features:** Mobile OTP verification (auto-verified on registration), payment gateway (sandbox status), road distance (Haversine formula). **[Verified from the codebase]**
- **Missing Features:** Real object storage (S3/R2) for photos/KYC docs, SMS/Email/Push delivery, API rate limiting, Service Worker offline caching. **[Verified from the codebase]**

---

## 4. Database Audit

- **Engine:** SQLite (`prisma/dev.db`) with **19 models** (`User`, `FarmerProfile`, `DeliveryPartnerProfile`, `CustomerAddress`, `Category`, `CropListing`, `Order`, `OrderItem`, `GroupBuy`, `GroupBuyMember`, `Review`, `Notification`, `AuditLog`, `QualityInspection`, `ChainOfCustodyEvent`, `FinancialLedger`, `DisputeCase`, `LegalAgreement`, `UserConsent`, `ProductRecall`). **[Verified from the codebase]**
- **Strengths:** Normalized foreign keys, `@unique` constraints (`phone`, `email`, `orderNumber`, `idempotencyKey`), and `prisma.$transaction` for atomic inventory reservation. **[Verified from the codebase]**
- **Issues Identified:**
  1. **Concurrency:** SQLite uses file-level locking; concurrent writes under `100+` users will cause `SQLITE_BUSY` errors. **[Estimated]**
  2. **Missing Indexes:** No explicit `@@index` on `CropListing(farmerId, categoryId, isPaused)` or `Order(buyerId, farmerId, status)`. **[Verified from the codebase]**
  3. **Row-Level Security:** Not supported in SQLite; enforced at the API layer. **[Verified from the codebase]**
- **Migration Recommendation:** Retain SQLite for local development; migrate to **PostgreSQL (Neon or Supabase)** before public launch. Prisma makes this a low-effort schema provider change. **[Verified from official documentation]**

---

## 5. Six Critical Business Systems Implementation Status

| System | Status | Evidence & Notes |
|---|---|---|
| **1. Quality Assurance & Fraud Prevention** | **Partially Implemented** | `QualityInspection` & `ProductRecall` models + `/api/quality` (>5% weight mismatch detection) working. Photo upload storage & lab integration pending. |
| **2. Crop Availability & Order Commitment** | **Implemented (Core)** | Pre-harvest disabled in `POST /api/crops`; atomic inventory reservation & release on cancel/reject in `POST/PATCH /api/orders`. |
| **3. Delivery Accountability & Damage Protection** | **Implemented (Core)** | `ChainOfCustodyEvent` + OTP delivery verification in `/api/orders/[id]` and `/api/quality`. GPS/temperature sensors pending. |
| **4. Unit Economics & Reserve Fund** | **Implemented (Core)** | `FinancialLedger` + `/api/admin/finance` computes GMV, revenue, expenses, contribution margin, refund %, and reserve balance. |
| **5. Legal Compliance & Bilingual Agreements** | **Implemented (Draft)** | `/legal` + `/api/legal` with 25 policies, English/Telugu toggle, non-preselected checkboxes, SHA-256 hash. Marked `DRAFT_PENDING_LEGAL_CLEARANCE`. |
| **6. Farmer Identity & Fake Seller Prevention** | **Partially Implemented** | `farmerType` (Tenant/Marginal/FPO/Landowner), `verificationStatus`, `trustScore`, `riskScore` in schema. Automated duplicate-doc/bank verification pending. |

**[Verified from the codebase]**

---

## 6. Security Audit Findings

| Severity | Finding | Affected Path | Recommendation |
|---|---|---|---|
| **High** | No API rate limiting on auth/orders | `src/app/api/auth/*`, `orders/route.ts` | Add Upstash Redis or Cloudflare rate limiting. |
| **High** | Hardcoded fallback JWT secret in dev | `src/lib/auth.ts` | Fail fast in production if `JWT_SECRET` is unset. |
| **Medium** | `npm audit` could not reach registry | `package.json` | Run `npm audit` in CI/CD with network access. |
| **Medium** | No file upload validation / private bucket | `FarmerProfile.verificationDocUrl` | Use Cloudflare R2 / Supabase Storage with signed URLs. |
| **Low** | SQLite lacks database-level RLS | `prisma/schema.prisma` | Enable PostgreSQL RLS upon migration. |

**[Verified from the codebase]**

---

## 7. Performance Assessment

- **Measured Test Execution:** `node --test --experimental-strip-types tests/acceptance.test.ts tests/phase2.test.ts` completed **12/12 tests in 193.7 ms**. **[Measured through testing]**
- **API & Load Testing:** Live HTTP load testing (P50/P95/P99 latency, memory/CPU under concurrency) is **Not yet verified** in this read-only audit. Proposed strategy: run `autocannon` or `k6` against a local `next start` instance with seeded SQLite/PostgreSQL.

---

## 8. Free-Tier Infrastructure Comparison & Commercial Restrictions

| Service | Free-Tier Limits | Commercial Use Allowed? | Risk / Limitation |
|---|---|---|---|
| **Cloudflare Pages + Workers + R2** | Unlimited static bandwidth; `100k` req/day; `10 GB` R2 storage, `0` egress | **Yes** | `10 ms` CPU limit per Worker invocation. |
| **Vercel Hobby** | `100 GB` bandwidth, `1M` invocations/mo | **No (Strictly Prohibited)** | Must upgrade to Pro (`$20/mo/seat`) for commercial marketplace. |
| **Neon (PostgreSQL)** | `1 GB` storage/project, `100` CU-hrs/mo, `5 GB` egress | **Yes** | Auto-suspends after 5 min inactivity (cold start). |
| **Supabase Free** | `500 MB` DB, `50,000` MAU, `1 GB` storage, `5 GB` egress | **Yes** | Pauses after 7 days of low activity. |

**[Verified from official documentation]**

---

## 9. Scalability Assessment (Registered vs. Concurrent Users)

| Scenario | Est. DB Connections | Est. Bandwidth/mo | Bottleneck | Monthly Infra Cost (INR) |
|---|---|---|---|---|
| **100 Reg / 10 Concurrent** | 1–5 | `< 2 GB` | None (SQLite/Neon Free OK) | **₹0** |
| **1,000 Reg / 50 Concurrent** | 10–20 | `~10 GB` | SQLite write locks; migrate to Neon/Supabase | **₹0 – ₹500** |
| **10,000 Reg / 100 Concurrent** | 20–50 (Pooled) | `~50 GB` | Serverless cold starts; add PgBouncer + CDN | **₹1,500 – ₹4,000** |
| **100,000 Reg / 1,000 Concurrent** | 100+ (Pooled) | `~300 GB` | DB I/O; read replicas + Redis caching | **₹12,000 – ₹30,000** |
| **1,000,000 Reg / 10,000 Concurrent** | 500+ (Pooled) | `> 2 TB` | Monolith scaling; dedicated cluster + queues | **₹80,000+** |

**[Estimated]**

---

## 10. Website & Mobile Application Strategy

- **Recommended Launch Path:** Launch **Mobile-First Responsive Web + PWA** first (`₹0` app store fees, 100% code reuse, instant updates).
- **Phase 2 Mobile:** Wrap or extend with **React Native (Expo)** sharing the exact same Next.js/PostgreSQL REST APIs once order volume justifies Google Play (`$25` one-time) and Apple App Store (`$99/year`) fees. **[Estimated]**

---

## 11. Estimated Infrastructure & Operational Expenses (INR / Month)

| Expense Category | Scenario A: Zero-Budget Dev | Scenario B: Min-Cost Public MVP | Scenario C: Growing Production |
|---|---|---|---|
| **Hosting & DB** | ₹0 (Local) | ₹0 (Cloudflare + Neon Free) | ₹4,000 – ₹15,000 |
| **Domain (.in)** | ₹0 | ~₹60/mo (₹700/yr) | ~₹60/mo |
| **SMS / OTP (DLT)** | ₹0 (Sandbox) | ₹500 – ₹1,500 | ₹3,000 – ₹10,000 |
| **Payment Gateway (~2%)** | ₹0 | Pass-through / ₹2,000 | Volume-based |
| **Reserve Fund / Refunds** | ₹0 | ₹2,000 – ₹5,000 | 2–3% of GMV |
| **Total Est. Monthly** | **₹0** | **₹4,560 – ₹8,560** | **₹15,000 – ₹40,000+** |

**[Estimated]**

---

## 12. Three Alternative Technology Stacks (Scored / 10)

1. **Option A — Retain & Optimize Existing Stack (Next.js + Prisma + Neon PostgreSQL + Cloudflare R2):** **Score: 9.0 / 10** — Minimal migration effort, commercial-safe free tiers, full TypeScript reuse.
2. **Option B — Pure Free-Tier Open-Source (Cloudflare Pages/Workers + Supabase Free + R2):** **Score: 8.0 / 10** — ₹0 hosting, but requires adapting Next.js Node APIs to Edge/Workers runtime.
3. **Option C — Production-Scalable (AWS/GCP Managed Kubernetes + RDS PostgreSQL + S3 + Redis):** **Score: 7.5 / 10** — High reliability, but high initial cost (`₹15,000+/mo`) and DevOps overhead; overengineered for MVP.

---

## 13. Final Technical Recommendation

1. **Retain the Next.js + Prisma + TypeScript codebase** (Option A).
2. **Do not deploy to Vercel Hobby** for commercial operations; use **Cloudflare Pages/Workers** or a low-cost VPS/Render paid tier when ready for public launch.
3. **Immediate Pre-Launch Priorities:** Migrate SQLite → **Neon/Supabase PostgreSQL**, add **rate limiting**, configure **Cloudflare R2** for private KYC/quality photos, and complete **legal clearance** on the draft policies.
