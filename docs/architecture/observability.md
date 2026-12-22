# Observability

**Logs.** One JSON line per request: method, path, status, time. Never names, phones, addresses, pictures or measurements.

**Errors.** Add one tracker before launch. Turn off session replay: it would film her body.

**Metrics.** Count events, not people. Five to start:

| Metric | Counted when |
|---|---|
| scan_started, scan_done, scan_issue (which) | Scan screen |
| fit_answer (verdict only) | Product page |
| look_shared | Share button |
| order_placed, order_kept, order_returned | Orders |
| fit_was_wrong | The question after delivery |

**Alerts to a phone:** site down 2 minutes, over 2% failed requests in 10 minutes, scans slower than 1 second per picture, any wrong FITS report.

**Goal:** 99.5% uptime, which allows about 3.6 hours down in a month.
