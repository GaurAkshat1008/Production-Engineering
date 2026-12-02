# Production Engineering Handbook

An interactive study site covering scaling, caching and messaging, data at scale, APIs and resilience, design patterns, security, observability, DevOps and cloud, disaster recovery, and hands-on production incident drills. It's aimed at engineers moving to senior level.

**Read online:** https://gaurakshat1008.github.io/Production-Engineering/

10 tracks · 22 phases · 84 chapters. Each phase is one page you can finish in an evening.

| Track | Phases |
|---|---|
| 01 Foundations | Scaling, networks and estimation · State, load balancing, CAP and architecture |
| 02 Caching and Messaging | Caching, Redis and CDNs · Queues, Kafka and event-driven design |
| 03 Data at Scale | Databases, indexes and replication · Sharding, analytics, search and streams |
| 04 APIs and Resilience | API styles, idempotency and rate limiting · Resilience, consensus and IDs |
| 05 Design Patterns | Consistency, sagas and CQRS · Messaging, caching, resilience and structure · Distribution, internals, workflows and anti-patterns |
| 06 Security | Threat modeling, identity and OWASP · Zero trust, secrets, supply chain and compliance |
| 07 Observability | Monitoring, logs and metrics · Tracing, SLOs and on-call |
| 08 DevOps and Cloud | Linux, containers, Kubernetes and CI/CD · Safe releases, Terraform and the cloud |
| 09 Disaster Recovery | Outages, backups and DR strategies · Multi-region, chaos engineering and incident response |
| 10 Production Incidents | Three pages of on-call drills, from "service down" to leaked secrets |

## What makes it interactive

- **Quizzes** after each idea, with explanations (+10 XP when you're right first time).
- **Branching on-call scenarios** with good, meh and bad endings (+15 XP).
- **Order and sort puzzles**, and **flashcards** for key ideas.
- **18 simulators**: load balancer, cache eviction, Kafka consumer groups, rate limiters, retry storms, circuit breaker, consistent hashing, queueing and Little's Law, quorums, CAP partitions, sagas, sharding, canary rollouts, SLO burn rates, DR strategy, JWT inspector, the latency ladder and a capacity estimator.
- **XP, ranks and a daily streak**, plus a **review queue** of the interview questions you marked "Review later". All of this is stored in your browser.

## Layout

- `docs/`: the built site, served by GitHub Pages (Settings → Pages → branch `main`, folder `/docs`).
- `src/pages/*.html`: the content for each phase (body fragments).
- `src/shared.css`, `src/shared.js`: styles and the interactive engine (no dependencies; mermaid loads from a CDN).
- `src/build.py`: the phase registry and page builder.
- `AUTHORING.md`: the component reference for writing pages.

## Rebuild

```bash
python3 src/build.py
```
