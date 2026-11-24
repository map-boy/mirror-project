# ADR 0002: 2D try-on first, generative only for paid premium

Status: accepted
Context: per-image AI cost can kill margin.
Decision: v1 uses on-device landmarks plus garment overlay. Hosted generative try-on only after payment, with a cost cap per session.
Consequences: low cost, lower realism at first. Revisit after 1,000 paid sessions.
