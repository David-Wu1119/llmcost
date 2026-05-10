import fs from "node:fs/promises";
import type { PricingTable } from "./types.js";

export const SAMPLE_PRICING: PricingTable = {
  currency: "USD",
  source: "bundled sample pricing; pass --pricing for billing decisions",
  models: {
    "sample-cheap": {
      input_per_million: 0.1,
      output_per_million: 0.4,
    },
    "sample-frontier": {
      input_per_million: 5,
      output_per_million: 15,
    },
  },
};

export async function loadPricing(path?: string): Promise<PricingTable> {
  if (!path) return SAMPLE_PRICING;
  const parsed = JSON.parse(await fs.readFile(path, "utf8")) as PricingTable;
  validatePricing(parsed);
  return parsed;
}

export function validatePricing(pricing: PricingTable): void {
  if (pricing.currency !== "USD")
    throw new Error("pricing.currency must be USD.");
  if (!pricing.source) throw new Error("pricing.source is required.");
  if (!pricing.models || typeof pricing.models !== "object")
    throw new Error("pricing.models is required.");
  for (const [model, entry] of Object.entries(pricing.models)) {
    if (!model.trim())
      throw new Error("pricing model names must be non-empty.");
    if (
      !Number.isFinite(entry.input_per_million) ||
      entry.input_per_million < 0
    ) {
      throw new Error(
        `pricing for ${model}.input_per_million must be non-negative.`,
      );
    }
    if (
      !Number.isFinite(entry.output_per_million) ||
      entry.output_per_million < 0
    ) {
      throw new Error(
        `pricing for ${model}.output_per_million must be non-negative.`,
      );
    }
  }
}
