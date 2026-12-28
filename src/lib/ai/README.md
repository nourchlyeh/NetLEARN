# AI integration boundary
The live mode uses the server-only OpenAI Responses API with streaming, `store: false`,
a server-selected model, input/output limits and a 60-second deadline. The browser sends
only a bounded window of recent complete turns; it never receives the provider key.
The authored preview stays separate and makes no provider requests.

This is a private prototype, not an authenticated public service. Live mode is disabled
unless configured with an independent random access code; local per-process concurrency
and request limits are not distributed quotas. Do not expose it publicly before production
authentication, durable rate limits, abuse controls and budget monitoring are implemented.
