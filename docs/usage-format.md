# Usage JSONL Format

Each line is one JSON object:

```json
{
  "model": "sample-frontier",
  "input_tokens": 1000,
  "output_tokens": 300,
  "latency_ms": 1200,
  "retry": false,
  "status": "ok",
  "step": "draft"
}
```

Required:

- `model`
- `input_tokens`
- `output_tokens`

Optional:

- `latency_ms`
- `retry`
- `status`: `ok` or `error`
- `step`
