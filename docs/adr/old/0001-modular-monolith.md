# ADR 0001: Modular monolith

Status: replaced by [ADR 0007](../0007-one-project.md)
Context: solo team, MVP, low budget.
Decision: one Go API with feature folders. No microservices or Kubernetes.
Consequences: simple deploy and debug. Split a feature out only when a scaling signal in [the scaling plan](../../architecture/scaling.md) appears.
