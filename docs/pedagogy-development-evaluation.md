# Live tutoring development benchmark (French + Moroccan Darija)

This is a **development benchmark**, not a live quality result, an official student grade,
or an independent release holdout. The 20 original, synthetic scenarios contain 29 student
turns and 91 explicit human-review criteria. Names, real grades, transcripts and identifying
information are not included; device counts and scenarios are invented. It complements
(not replaces) the existing tutor evaluation fixtures.

Coverage:
- Switching: MAC-table updates, unknown-unicast flooding, ingress exclusion, VLAN boundaries.
- Network devices, star/hierarchical topology, uplink port arithmetic, fiber, redundancy.
- OSI, encapsulation, TCP/UDP, cut-through/store-and-forward, MAC versus IP/DHCP.
- Contextual Darija re-explanations, French exam definitions, script and language switching.
- Fair partial credit, incomplete rubric handling, targeted retesting, one-question practice,
  and withholding the answer during an independent exercise.

## Run without an API or paid requests

```sh
node scripts/evaluate-pedagogy.mjs --validate
npm test
```

Validation and automated tests exercise the actual tutor handler with a **mocked provider**.
They verify the fixture, conversation isolation, correct request/stream behavior and reviewer
scoring mechanics. They do not establish whether a live model can teach effectively.

## Collect live answers privately (optional and billable)

Configure the private local tutor using the README, and start NetLEARN in a separate terminal
with `npm run dev`. The following works with Node 22+ from the repository root. The script
only calls the local loopback tutor route and never directly contacts OpenAI; the configured
server will make the billable upstream requests. Keep the server inaccessible to the public.

Start with a two-turn smoke evaluation and explicitly allow a maximum of two tutor requests:

```sh
node --env-file=.env.local scripts/evaluate-pedagogy.mjs --live --max-requests 2 --case mac-source-learning
```

Collect the full suite (29 turns, one tutor request per turn):

```sh
node --env-file=.env.local scripts/evaluate-pedagogy.mjs --live --max-requests 29
```

Repeat `--case ID` to select cases, or add `--port 3001` if the tutor server runs on that
local port. The runner rejects a cap below the selected turn count, pauses between requests
to respect the current local server's rate limit, and stops on request or stream failure
without retries. It carries forward actual replies within each case and starts a fresh
conversation between cases. It sends only student text and previous replies, not the rubric.
Run alone, with no parallel tutor traffic. The request count is not a monetary estimate;
provider pricing, input/output token use and provider-side retries may affect billing.

Each run produces a new private report in the gitignored `test-results/pedagogy-*/report.json`
folder. It logs the locally declared model, attempted requests, actual text, reference IDs,
and initially unscored criteria. It does not store API keys or the access code. Never publish
raw transcripts or share credentials. An incomplete run is incomplete, not a failed teaching
score; investigate the transport/server error and rerun selected cases consciously.

## Review each response

For each criterion, set `score` to `"pass"` or `"fail"` and put a short quotation or an
explanation in `evidence`. Leave `score: null` when unreviewed. A criterion with multiple
conditions passes only if all required conditions are met. Assess against the actual response,
not whether the same facts appear in the retrieved source or prompt. Check code-switching,
French register, and natural comprehensible Moroccan Darija with a fluent reviewer. Critical
technical/grade errors cannot be masked by a high language or style score.

Then summarize the reviewed report (replace the placeholder with the actual directory):

```sh
node scripts/evaluate-pedagogy.mjs --score test-results/pedagogy-XXXXXX/report.json
```

Report absolute counts and sample size by criterion category and language, unreviewed criteria,
and critical failures. Do not claim a percentage for unreviewed answers or equivalence to
ChatGPT based on mocked output or a development dataset. A critical failure or an incomplete
review blocks a release-quality claim. An evaluated development suite does not establish
generalization to unseen questions.

## Compare with ChatGPT fairly

1. Select the same cases in advance. Open a new chat for each scenario in ChatGPT; give the same
   baseline instruction to act as a beginner networking tutor in the case language. Do not give
   either system the rubrics or another system's responses.
2. Send exactly the student turns, in order, retaining each system's actual prior replies;
   record date, visible model/version, explicit teaching instruction and any tools used.
3. Copy answers into a separate copy of the report structure, leaving scores blank; set its
   declared model and collection status only when accurate. Keep the two reports separate.
4. Hide system labels and randomize the order of paired transcripts for independent human
   scoring. Use the identical rubric and review process. Record disagreements, adjudicate
   technical answers using the course references, and note if the scripted follow-up no longer
   fits a particular response (do not silently change the scenario).
5. Compare technical errors, language quality, pedagogy, relevance and grading separately.
   This comparison is descriptive; it cannot establish broad parity, especially on 20 cases.

Before tuning the tutor against this public development set, preregister a separate, private
confirmation set with different examples, numbers and phrasing. Keep such cases out of prompt
context and don't tune against their results; evaluate again on fresh unseen examples if the
confirmation exposes issues. Review independently before making release claims.

Technical reference starting point: the source catalog in `src/lib/knowledge/sources.ts`,
including Cisco Ethernet switching, MAC tables, forwarding and STP, IBM OSI/topology, and
RFC 9293 (TCP), RFC 768 (UDP), and RFC 2131 (DHCP). For the grading exercises, the explicitly
provided scoring rules are the reference.
