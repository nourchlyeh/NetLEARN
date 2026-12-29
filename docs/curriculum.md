# Networking curriculum (Phase 2)

The 16-module, 25-concept starter catalog lives in `src/lib/knowledge/curriculum.ts`.
Every concept has a stable ID, aliases, prerequisite IDs, a French exam definition,
French and Moroccan Darija explanations, a practical example, key technical facts,
a misconception/correction pair and reference IDs. The references in `sources.ts`
are selected technical standards and explanatory resources (IETF/RFC Editor, Cisco,
IBM and CISA). The lesson text is original educational paraphrase, not copied standards.
The catalog is intentionally introductory, not an exhaustive CCNA syllabus or a
claim of endorsement or independent teacher review.

## Grounding

The server uses bounded, accent-insensitive phrase matching across student turns.
It prioritizes the latest explicit recognized topic. Short contextual follow-ups such
as "Mfhmtch" can inherit prior student topics, but new unknown subjects do not inherit
old notes. The library has a separate permissive partial-word search. Up to four
concepts are injected into the server instructions, with corrections and reference
labels. No conversation text becomes trusted curriculum instructions.

The tutor returns an allowlisted, server-selected reference list before model text.
These are context references, not verified claim-by-claim citations or live browsing.
No matching concept means no local citations and a cautious general-knowledge answer.
Lexical matching can miss paraphrases or return overlapping concepts.

The deterministic IPv4 calculator supports valid dotted IPv4 CIDR input, conventional
network/broadcast math, /31 point-to-point qualification, and /32 host routes. It
does not decide whether addresses are assignable in a particular real network or
apply IPv4 host arithmetic to IPv6.

## Review and maintenance

Run the graph, content, retrieval and arithmetic tests on each edit. Check that source
URLs and qualifications are accurate, particularly around unknown-unicast flooding,
FCS handling, VLAN boundaries, TCP guarantees and /31 exceptions. Review independently
generated live-model answers before claiming factual accuracy; see ai-evaluation.md.
