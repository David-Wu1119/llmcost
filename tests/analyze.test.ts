import { describe, expect, it } from "vitest";
import {
  analyzeUsage,
  estimateCost,
  loadPricing,
  readUsageJsonl,
} from "../src/index.js";

describe("LLMCost analyzer", () => {
  it("estimates and analyzes usage logs with explicit pricing", async () => {
    const pricing = await loadPricing("tests/fixtures/pricing.json");
    const estimate = estimateCost("cheap", 1_000_000, 500_000, pricing);
    expect(estimate.total_cost_usd).toBe(2);

    const report = analyzeUsage(
      await readUsageJsonl("tests/fixtures/usage.jsonl"),
      pricing,
    );
    expect(report.event_count).toBe(2);
    expect(report.retry_count).toBe(1);
    expect(report.error_count).toBe(1);
    expect(report.total_cost_usd).toBe(0.052);
    expect(
      report.recommendations.some((item) => item.includes("Retries")),
    ).toBe(true);
  });
});
