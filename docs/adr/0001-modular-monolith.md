# ADR 0001: Modular monolith

Status: accepted
Context: solo team, MVP, low budget.
Decision: one Go API with feature folders. No microservices or Kubernetes.
Consequences: simple deploy and debug. Split a feature out only when a scaling signal in docs/scaling-path.md appears.
