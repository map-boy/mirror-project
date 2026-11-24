# Security and privacy checklist
Status of each law below is UNVERIFIED. Confirm with a lawyer before launch.
- [ ] Rwanda personal data law (Law No 058/2021) - consent, purpose, retention, data subject rights, registration with the authority if required
- [ ] Face image = sensitive: explicit consent, delete after 24h by default, delete-my-photo button
- [ ] Under 18: block or require guardian (COPPA applies only if US users under 13)
- [ ] GDPR/CCPA: only if you serve EU/US users; keep export + delete ready
- [ ] FERPA: not applicable unless schools are involved
- [ ] WCAG 2.1 AA: large touch targets, contrast, captions, language switch
- [ ] No secrets in repo, secret scanning on
- [ ] Device-to-API auth with per-device key
- [ ] Payment callbacks verified with secret
- [ ] No photos in logs
- [ ] Moderation on any generated image