# LLMCost

LLMCost profiles local LLM usage logs for token cost, retries, latency, errors, and obvious waste.

It works with JSONL usage events:

```json
{
  "model": "sample-frontier",
  "input_tokens": 1000,
  "output_tokens": 300,
  "latency_ms": 1200,
  "status": "ok"
}
```

## Install

```bash
corepack pnpm install
corepack pnpm build
node dist/cli.js --help
```

## CLI

```bash
node dist/cli.js estimate --model sample-frontier --input-tokens 1000 --output-tokens 300
node dist/cli.js analyze usage.jsonl --pricing pricing.sample.json
```

## Pricing

The bundled pricing is sample pricing for tests and demos. Pass `--pricing pricing.json` with current provider prices before making billing decisions.

## Verification

```bash
corepack pnpm install
corepack pnpm format:check
corepack pnpm check
npm pack --dry-run
```
