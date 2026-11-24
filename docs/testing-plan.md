# Testing plan
| Level | What | Tool | MVP target |
|-------|------|------|-----------|
| Unit | feature services, i18n key parity | go test, vitest, pytest | 70% on services/api features |
| Integration | API + DB + payment sandbox | go test with tags | all payment and consent paths |
| E2E | consent -> capture -> pay -> deliver | Playwright | 3 happy paths + 3 failure paths |
| User tests | 10 real shoppers, 2 shops | observation + form | 8 of 10 finish without help |
| Device | 8h soak, power cut, offline | manual checklist | no crash |