# Phase 1 evaluation

Automated tests check the strategy heuristic, request validation, access code,
rate limit, bounded streams, interruption and UI behavior with mocked output. They do
not prove the live model follows its instructions or achieves a quality percentage.

Before a live-model release, run the independent conversations in
`tests/fixtures/tutor-evaluations.json` using the configured model. Review the response
against every criterion; record model, date, transcript, criterion scores and errors.
Do not tune prompts against the holdout set; create new unseen conversations for confirmation.

Score each criterion pass/fail. Report technical accuracy, language, relevance and
pedagogy separately, plus failures and sample size. Any material technical error blocks
promotion; no numerical accuracy claim is justified until actual outputs are reviewed.
