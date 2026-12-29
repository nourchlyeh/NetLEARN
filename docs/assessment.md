# Phase 4 — Formative assessment

The assessment engine is independent of the UI and works offline with no paid model or new dependency. It covers all 25 reviewed curriculum concepts; 34 authored questions and three case-study templates reuse those definitions and sources. Mixed quizzes select up to five distinct concepts; practice exams select ten. Case studies cover campus design, IPv4 addressing and Ethernet switching. Campus counts and CIDRs vary deterministically with the seed. Answer options are shuffled; switching case facts are fixed.

## Rubric
- Each criterion awards one point by default. Multiple independent criteria per question provide partial credit. Every case has exactly ten points, and quizzes/exams show their actual raw point totals. A score of 10 or 20 is calculated from earned/possible points and rounded to two decimals. Unanswered criteria receive zero. Unknown answer keys are ignored.
- Choices require the exact selected option. Numeric fields require a plain nonnegative integer. Short answers require an explicitly accepted term, sigle, or dotted address. Normalize accents, case, whitespace and terminal punctuation; do not guess meaning from arbitrary prose. Contradictory or unsupported answers receive zero. A correct unlisted synonym may be rejected, so the user can compare the expected answer against the feedback.
- Corrections explain each criterion in French or Moroccan Darija, linking weak concepts to tutoring or simulations. A revision quiz samples missed concepts (up to five), prioritizing unseen question variants where present. Further attempts may repeat questions; this is not evidence of durable mastery.
- The answer key resides in the browser for transparent formative use. No exam integrity, secure proctoring, official certification, live AI generation, or semantic open-response grading is claimed. Phase 5 permits manually saving formative summaries after consent; raw answers are not retained. Free-form reasoning assessment requires a future separately validated rubric/evaluator and human review.
- Source definitions and limitations are in the curriculum and lab documentation. Subnet cases use the reviewed IPv4 calculator and only conventional LAN prefixes /25–/27, not /31 or /32.

## Validation
Unit fixtures verify all concept IDs, rubric arithmetic, partial credit, missing answers, contradictory claims, mixed terminology, generated address/campus values, choice generation and targeted retries. Playwright covers score calculation, Darija corrections, mobile layout and fresh attempts. Live model evaluation is separate.
