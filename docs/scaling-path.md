# Scaling path
| Stage | Structure | Database | Hosting | Team | Move when |
|-------|-----------|----------|---------|------|-----------|
| MVP | modular monolith | Firebase or one Postgres | one small host + static hosting | solo | - |
| ~10,000 users | same monolith, split features into clean packages, add queue for try-on jobs | managed Postgres + object storage with lifecycle rules | 2 api instances, CDN | 2-3 devs + 1 support | api p95 slow, try-on jobs block requests |
| ~1,000,000 users | extract try-on worker first, then payments | read replicas, partitioned sessions | multi-instance, autoscale, regional CDN | 8-10 incl. SRE | one feature needs different scaling or team ownership |