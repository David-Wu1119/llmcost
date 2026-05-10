import fs from "node:fs/promises";
import type {
  CostLine,
  CostReport,
  PricingTable,
  UsageEvent,
} from "./types.js";

export async function readUsageJsonl(file: string): Promise<UsageEvent[]> {
  const raw = await fs.readFile(file, "utf8");
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) =>
      normalizeEvent(JSON.parse(line) as Partial<UsageEvent>, index + 1),
    );
}

export function analyzeUsage(
  events: UsageEvent[],
  pricing: PricingTable,
): CostReport {
  const lines = events.map((event) => costLine(event, pricing));
  const latencies = lines
    .map((line) => line.latency_ms)
    .filter((value): value is number => typeof value === "number")
    .sort((a, b) => a - b);
  const report: CostReport = {
    currency: "USD",
    pricing_source: pricing.source,
    event_count: lines.length,
    total_input_tokens: sum(lines, "input_tokens"),
    total_output_tokens: sum(lines, "output_tokens"),
    total_cost_usd: roundMoney(
      lines.reduce((total, line) => total + line.total_cost_usd, 0),
    ),
    retry_count: lines.filter((line) => line.retry).length,
    error_count: lines.filter((line) => line.status === "error").length,
    p95_latency_ms: percentile(latencies, 0.95),
    by_model: {},
    recommendations: [],
    lines,
  };

  for (const line of lines) {
    const current = report.by_model[line.model] ?? {
      calls: 0,
      input_tokens: 0,
      output_tokens: 0,
      cost_usd: 0,
    };
    current.calls += 1;
    current.input_tokens += line.input_tokens;
    current.output_tokens += line.output_tokens;
    current.cost_usd = roundMoney(current.cost_usd + line.total_cost_usd);
    report.by_model[line.model] = current;
  }

  report.recommendations = recommendations(report);
  return report;
}

export function estimateCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
  pricing: PricingTable,
): CostLine {
  return costLine(
    { model, input_tokens: inputTokens, output_tokens: outputTokens },
    pricing,
  );
}

function costLine(event: UsageEvent, pricing: PricingTable): CostLine {
  const price = pricing.models[event.model];
  if (!price)
    throw new Error(
      `No pricing entry for model ${event.model}. Pass --pricing with an explicit pricing table.`,
    );
  const inputCost = (event.input_tokens / 1_000_000) * price.input_per_million;
  const outputCost =
    (event.output_tokens / 1_000_000) * price.output_per_million;
  return {
    ...event,
    input_cost_usd: roundMoney(inputCost),
    output_cost_usd: roundMoney(outputCost),
    total_cost_usd: roundMoney(inputCost + outputCost),
  };
}

function normalizeEvent(event: Partial<UsageEvent>, line: number): UsageEvent {
  if (!event.model) throw new Error(`line ${line}: model is required.`);
  const input = numberField(event.input_tokens, `line ${line}: input_tokens`);
  const output = numberField(
    event.output_tokens,
    `line ${line}: output_tokens`,
  );
  return {
    ...event,
    model: event.model,
    input_tokens: input,
    output_tokens: output,
    latency_ms:
      event.latency_ms === undefined
        ? undefined
        : numberField(event.latency_ms, `line ${line}: latency_ms`),
  };
}

function recommendations(report: CostReport): string[] {
  const recs: string[] = [];
  if (report.retry_count > 0)
    recs.push(
      "Retries added cost. Inspect failing steps and add idempotent retry limits.",
    );
  if (report.error_count > 0)
    recs.push(
      "Errored calls still consumed tokens. Validate prompts and tool inputs before model calls.",
    );
  if (report.p95_latency_ms !== null && report.p95_latency_ms > 30_000)
    recs.push(
      "P95 latency exceeds 30s. Consider smaller models or shorter context.",
    );
  const costly = Object.entries(report.by_model)
    .filter(
      ([, model]) =>
        model.cost_usd > report.total_cost_usd * 0.5 &&
        report.total_cost_usd > 0,
    )
    .map(([model]) => model);
  if (costly.length)
    recs.push(
      `Most spend is concentrated in ${costly.join(", ")}. Consider routing simple steps to cheaper models.`,
    );
  if (!recs.length)
    recs.push(
      "No obvious retry, error, latency, or concentration waste detected.",
    );
  return recs;
}

function numberField(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    throw new Error(`${field} must be a non-negative number.`);
  return value;
}

function sum<T extends Record<string, unknown>>(
  items: T[],
  key: keyof T,
): number {
  return items.reduce((total, item) => total + Number(item[key] ?? 0), 0);
}

function percentile(values: number[], pct: number): number | null {
  if (!values.length) return null;
  return (
    values[Math.min(values.length - 1, Math.ceil(values.length * pct) - 1)] ??
    null
  );
}

function roundMoney(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}
