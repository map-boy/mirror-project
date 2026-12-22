# Security and privacy checklist

**This is not legal advice.** A Rwandan lawyer must confirm it. Items marked UNVERIFIED come from general knowledge and were not checked against a source for this document.

## Rwanda: Law No 058/2021 (first market)
From law-firm summaries. The Official Gazette text was not read.
- [ ] Treat body data as sensitive. The law lists biometric data as sensitive. Summaries differ on whether body measurements count, so assume yes
- [ ] Clear consent before a scan (built: a box she must tick)
- [ ] Register with NCSA as controller or processor. Reported to take up to 30 days
- [ ] Keep personal data in Rwanda, or get a certificate that allows storage abroad (article 50)
- [ ] Under 16 needs a parent's consent. We avoid this: 18 and over only
- [ ] Confirm the deadline to report a data leak, and whether we need a data protection officer

## Other markets, before entering them (UNVERIFIED)
- [ ] **GDPR (EU):** body data can be special-category data. Explicit consent and an impact assessment
- [ ] **CCPA/CPRA (California):** applies above size thresholds. Notice, delete and opt-out rights
- [ ] **Illinois BIPA:** strict rules on body and face scans, with private lawsuits. Get advice before any US launch
- [ ] **COPPA (US, under 13):** we do not accept children
- [ ] **FERPA (US schools):** does not apply unless we handle school records. Campus marketing alone does not
- [ ] **WCAG 2.1 AA:** automatic checks run in CI. A person must also test with a screen reader

## OWASP Top 10:2025

| Risk | Now | To do |
|---|---|---|
| A01 Access control | A shop is always read from its key, so it sees only its own things. An order is opened by a long random id | Roles, when a shop has more than one worker |
| A02 Misconfiguration | Secure headers and a Content-Security-Policy | Test again on the real address |
| A03 Supply chain | Locked versions, audit, weekly updates | Pin CI actions to exact commits |
| A04 Cryptography | Shop keys stored only as a hash. Mirror looks are locked with AES-GCM before they leave | HTTPS only. Encrypt phones and addresses at rest |
| A05 Injection | Every input is checked against a contract. SQL uses parameters only | None open |
| A06 Insecure design | Privacy by design, ADRs | Threat review before payments |
| A07 Authentication | One long random key per shop. Rate limited | A login per person |
| A08 Integrity | Pull request and CI for each change | Signed releases |
| A09 Logging | JSON logs with no personal data | Alerts |
| A10 Errors | Safe messages, details hidden | Error tracking |

A06's name was not confirmed by our source.

**Hugging Face test:** pictures leave Rwanda. Use only pictures of yourself ([ADR 0006](../adr/0006-hugging-face-for-tests.md)).

**Deleted by itself:** names, phones and addresses 90 days after an order is finished. A look from a shop mirror after 10 minutes.

**Open holes today:**
- The database file is not encrypted. Anyone who can read the server's disk, or a backup, can read names, phones and addresses.
- No https yet. That comes with hosting.
- A shop that loses its key gives away its orders until you run `pnpm.cmd cli shop-new-key`.
- The YOLO service has no login of its own. Keep it where only our server can reach it, or in a private Hugging Face Space (tests only).
- Nobody from outside has tried to break in.
