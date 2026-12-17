# NurseServe SA v2: Product Spec and Threat Model

*Status: Phase 0, draft 1. Owner: Admin. Last updated: 2026-12-17.*

## 1. Purpose

NurseServe SA helps South African nursing students and nurses research facilities before applying for, or starting, compulsory Community Service (ICSP) placements. It does this through anonymous, structured, moderated experiences written by current and past Comm Serves.

**Core promise:** honest information, and contributor anonymity that never breaks.

## 2. Users and their single most important job

| Role | Who | Most important job |
|---|---|---|
| Visitor | Final-year students and nurses applying for or placed in Comm Serve | Search a specific facility and read honest, structured experiences (safety, housing, senior support) |
| Contributor | Current and past Comm Serves | Spend about 60 seconds leaving a candid, anonymous review to help the next cohort |
| Admin | Site owner | Quickly verify, approve or archive submissions so the directory stays trustworthy, safe and free of defamation and spam |

## 3. Permissions

| Role | Can | Must never |
|---|---|---|
| Visitor | Search, filter, read approved reviews, report a review | See contributor details, unapproved content, or anyone's private data |
| Contributor | Submit a review (no account), request a missing facility | Read back or edit submissions, approve anything, see other contributors |
| Admin | Verify, approve, archive, edit or withdraw on request, see private contact, manage facilities | Act without an audit-trail entry, or sign in without MFA |

## 4. Data classification

| Class | Data | Rule |
|---|---|---|
| Public | Facility details; scores (overall, learning, senior support, safety, workload); accommodation; placement year; rotations; advice text | Exposed only after approval, through a restricted view |
| Private (personal information under POPIA) | Contributor name/nickname; `reviewer_contact` (phone, WhatsApp or email) | Stored in a **separate table** with no public access path |
| Operational | Moderation status, audit log, analytics events | Admin only; analytics contain no personal data |

**Design rule:** contact details never live in the same row or table as the review.

## 5. Decisions log

| # | Question | Decision | Notes |
|---|---|---|---|
| D1 | What does "verified" mean? | Admin messages or emails the contributor and confirms | Manual for now; revisit if volume grows |
| D2 | How long is contact data kept? | For as long as the review is live. Deleted when the review is archived, withdrawn or removed. Reviews older than about 12 months are flagged as older and re-confirmed or archived | Purpose limitation: contact is held only to verify identity for edit/withdrawal requests. **To confirm:** exact wording of the 12-month rule |
| D3 | Can one person review more than one facility? | Default: one review per verified contributor per facility per placement year. A second facility needs an explicit admin approval before it can be published | Rare case; enforced in the database, overridable only by admin |
| D4 | Can contributors edit or withdraw? | No self-service. They contact the admin, who edits or withdraws and records it in the audit log | Admin tooling must support this; identity matched via stored contact |

## 6. Open questions

1. Eligibility window: "past comm serves at least 5 years post comm serve" was written. Is the intent *up to* 5 years after, or something else? This becomes a database rule.
2. Exact retention wording for D2 (above).
3. Second moderator: will one be added later? The schema should allow a `moderator` role.

## 7. Threat model

| # | Threat | Defence | Proof |
|---|---|---|---|
| 1 | Contributor details leak | Separate private table, RLS default-deny, column-level revokes, no `select('*')` on public paths | Automated tests as an anonymous user, run on every commit |
| 2 | Defamation, named individuals, patient information | Mostly structured fields; automatic pre-screening for names, titles, phone/ID numbers; written moderation checklist; report and removal flow; lawyer-reviewed Terms | Unit tests for screening rules; moderation turnaround tracked |
| 3 | Ghost town / skewed data | Seed Western Cape first; sort facilities with reviews first; show "based on n reviews"; hide averages under 3 reviews; ask for highlights before challenges | Coverage and sentiment-balance metrics |
| 4 | Fake or planted reviews | Verification step; one review per verified person per facility per year; rate limiting; Turnstile | Abuse-simulation script |
| 5 | Admin account takeover | Supabase Auth with MFA; admin allowlist; audit log; short sessions | Test that non-admin sessions are rejected everywhere |
| 6 | Scraping and bulk harvesting | Rate limits; pagination caps | Load test |
| 7 | Data loss | Automated backups plus a tested restore | Restore drill, documented |
| 8 | Dependency / supply-chain risk | Dependabot; lockfile; CI audit | CI fails on high-severity findings |
| 9 | Bus factor | Written moderation guide; `moderator` role designed in | Runbook exists |

## 8. Success metrics (3 months)

- **Content:** 120 to 150 verified reviews across 40 to 50 facilities; Western Cape first, then Gauteng, KZN and Eastern Cape.
- **Quality:** rejection rate; median time from submission to decision.
- **Funnel:** visit → started review → submitted → approved. Test of the "60 seconds" promise.
- **Growth:** WhatsApp share clicks and referred visits.
- **Operations:** admin time of about 10 minutes, twice a week. The moderation screen must support batch actions, keyboard shortcuts and auto-flagging.
