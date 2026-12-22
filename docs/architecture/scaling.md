# Scaling path

| | MVP | About 10,000 users | About 1,000,000 users |
|---|---|---|---|
| Structure | This repository | Same. Add a jobs process | Same repository. Split out only the parts that hurt |
| Database | One SQLite file ([ADR 0008](../adr/0008-sqlite-for-the-pilot.md)) | Managed Postgres, daily backups, one read copy | Read copies, large tables split by month, cache for the catalog |
| Vision | One CPU server | 2 or 3 CPU servers behind a balancer | GPU servers that grow and shrink, or on-device only |
| Pictures | Garment photos in the database, max 400 KB each | Garment photos in object storage with a CDN | Same, with more CDN locations |
| Hosting | One provider, Rwanda or with NCSA permission | Same, plus a test environment | Two locations, tested failover |
| Team | 2 engineers, 1 founder, 2 for shops | 3 to 5 engineers, 1 designer, support | Teams per area: vision, shop, mirror, platform |
| **Signal to move on** | Database over 60% busy at peak, or scans wait over 1 second | One team blocks another every week, or one part needs 10 times the servers of the rest | |

Measured here: YOLO needs about 95 ms per picture on a plain cloud CPU. A scan uses 20 or more good pictures. So one server finishes very roughly 15 to 25 scans a minute. Measure again on the real server.

We do not use Kubernetes, microservices or queues now. Nothing in the MVP needs them.
