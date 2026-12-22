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
| A01 Access control | No accounts, so nothing to cross | Shop admin needs roles |
| A02 Misconfiguration | Secure headers on the API | Content-Security-Policy on the web app |
| A03 Supply chain | Locked versions, audit, weekly updates | Pin CI actions to exact commits |
| A04 Cryptography | No secrets stored | HTTPS only. Encrypt phones and addresses at rest |
| A05 Injection | Every input is checked against a contract | Same for SQL: parameters only |
| A06 Insecure design | Privacy by design, ADRs | Threat review before payments |
| A07 Authentication | None yet | Phone code login, rate limited |
| A08 Integrity | Pull request and CI for each change | Signed releases |
| A09 Logging | JSON logs with no personal data | Alerts |
| A10 Errors | Safe messages, details hidden | Error tracking |

A06's name was not confirmed by our source.

**Hugging Face test:** pictures leave Rwanda. Use only pictures of yourself ([ADR 0006](../adr/0006-hugging-face-for-tests.md)).

**Open holes today:** no rate limits, no login on the vision service, order ids are the only protection against repeats. Fine on a laptop. Not fine on the internet.
