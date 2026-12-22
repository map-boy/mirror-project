# ADR 0003: Short photo retention and Mobile Money payments

Status: replaced by [ADR 0007](../0007-one-project.md)
Context: face photos are personal data; customers pay by MoMo/Airtel.
Decision: explicit consent before capture, photos auto-delete (default 24h), pay through the existing payment gateway service.
Consequences: less data risk. Need a delete job and a gateway sandbox test.
