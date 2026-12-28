# Implementation roadmap
| Phase | Deliverable | Acceptance gate |
|---|---|---|
| 0 | Foundation, responsive local preview, automated checks | Build, type checks, tests pass |
| 1 | Server-only streaming AI tutor; language and pedagogy evaluation | Grounded, accurate French/Darija multi-turn conversations and error handling |
| 2 | Reviewed networking curriculum and prerequisite graph | Reference definitions and misconception tests |
| 3 | Typed, validated interactive network diagrams | Reference packet-flow scenarios pass |
| 4 | Quizzes, case studies and rubric-based practice grading | Deterministic scores and reviewed rubric alignment |
| 5 | Authentication and student memory | User isolation, consent, deletion and persistence verified |
| 6 | Mastery tracking and adaptive practice | Evidence-based scores with uncertainty and retention |
| 7 | Course upload and retrieval | Private files, page references, injection resistance |
| 8 | Mock exams and targeted revision | End-to-end graded practice workflow |
| 9 | Production readiness | Accessibility, security, cost limits, monitoring and release evaluations |

Proposed architecture: Next.js/React/TypeScript, server-side model adapter, PostgreSQL/Supabase,
private storage, retrieval with pgvector. Confirm provider, storage and deployment choices before integration.
