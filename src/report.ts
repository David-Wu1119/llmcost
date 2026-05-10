import type { CostLine, CostReport } from "./types.js";

export function renderTextReport(report: CostReport): string {
  const lines = [
    "LLMCost report",
    `Pricing: ${report.pricing_source}`,
    `Events: ${report.event_count}`,
    `Input tokens: ${report.total_input_tokens}`,
    `Output tokens: ${report.total_output_tokens}`,
    `Total cost: $${report.total_cost_usd.toFixed(6)}`,
    `Retries: ${report.retry_count}`,
    `Errors: ${report.error_count}`,
    `P95 latency: ${report.p95_latency_ms ?? "n/a"} ms`,
    "",
    "By model:",
  ];
  for (const [model, item] of Object.entries(report.by_model)) {
    lines.push(
      `- ${model}: calls=${item.calls} tokens=${item.input_tokens}+${item.output_tokens} cost=$${item.cost_usd.toFixed(6)}`,
    );
  }
  lines.push("", "Recommendations:");
  for (const rec of report.recommendations) lines.push(`- ${rec}`);
  return `${lines.join("\n")}\n`;
}

export function renderEstimate(line: CostLine, source: string): string {
  return [
    "LLMCost estimate",
    `Pricing: ${source}`,
    `Model: ${line.model}`,
    `Input tokens: ${line.input_tokens}`,
    `Output tokens: ${line.output_tokens}`,
    `Input cost: $${line.input_cost_usd.toFixed(6)}`,
    `Output cost: $${line.output_cost_usd.toFixed(6)}`,
    `Total cost: $${line.total_cost_usd.toFixed(6)}`,
  ].join("\n");
}
