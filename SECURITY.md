# Security

LLMCost v0.1 reads local usage logs and pricing files.

## Protected In v0.1

- Validates usage events before cost calculation.
- Requires explicit pricing entries for every model.
- Labels sample pricing so it is not confused with live provider billing.
- Flags retry, error, latency, and spend-concentration waste.

## Not Protected In v0.1

- Current provider price accuracy.
- Hosted billing reconciliation.
- Secret redaction inside usage logs.
- Automatic capture of provider telemetry.

Do not upload sensitive prompts or logs to third-party services just to analyze cost. Keep usage files local unless reviewed.
