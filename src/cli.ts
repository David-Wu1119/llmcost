#!/usr/bin/env node
import fs from "node:fs/promises";
import { Command } from "commander";
import pc from "picocolors";
import {
  analyzeUsage,
  estimateCost,
  loadPricing,
  readUsageJsonl,
  renderEstimate,
  renderTextReport,
} from "./index.js";

type EstimateOptions = {
  model: string;
  inputTokens: string;
  outputTokens: string;
  pricing?: string;
  json?: boolean;
};

type AnalyzeOptions = {
  pricing?: string;
  json?: boolean;
  out?: string;
};

async function main(): Promise<void> {
  const program = new Command()
    .name("llmcost")
    .description(
      "Profile local LLM usage logs for cost, retries, latency, and waste.",
    )
    .version("0.1.0");

  program
    .command("estimate")
    .description("Estimate one model call from explicit token counts.")
    .requiredOption("--model <name>", "Model name in the pricing table.")
    .requiredOption("--input-tokens <count>", "Input token count.")
    .requiredOption("--output-tokens <count>", "Output token count.")
    .option(
      "--pricing <path>",
      "Pricing JSON path. Uses sample pricing if omitted.",
    )
    .option("--json", "Print JSON.", false)
    .action(async (options: EstimateOptions) => {
      const pricing = await loadPricing(options.pricing);
      const line = estimateCost(
        options.model,
        parseCount(options.inputTokens, "input-tokens"),
        parseCount(options.outputTokens, "output-tokens"),
        pricing,
      );
      console.log(
        options.json
          ? JSON.stringify(line, null, 2)
          : renderEstimate(line, pricing.source),
      );
    });

  program
    .command("analyze <usage-jsonl>")
    .description(
      "Analyze JSONL usage logs. Each line requires model, input_tokens, and output_tokens.",
    )
    .option(
      "--pricing <path>",
      "Pricing JSON path. Uses sample pricing if omitted.",
    )
    .option("--out <path>", "Write JSON report.")
    .option("--json", "Print JSON.", false)
    .action(async (usagePath: string, options: AnalyzeOptions) => {
      const pricing = await loadPricing(options.pricing);
      const report = analyzeUsage(await readUsageJsonl(usagePath), pricing);
      if (options.out)
        await fs.writeFile(
          options.out,
          `${JSON.stringify(report, null, 2)}\n`,
          "utf8",
        );
      console.log(
        options.json
          ? JSON.stringify(report, null, 2)
          : renderTextReport(report),
      );
    });

  await program.parseAsync(process.argv);
}

function parseCount(value: string, field: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 0)
    throw new Error(`--${field} must be a non-negative integer.`);
  return parsed;
}

main().catch((error: unknown) => {
  console.error(pc.red(error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
});
