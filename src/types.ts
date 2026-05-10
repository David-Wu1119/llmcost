export type PricingTable = {
  currency: "USD";
  source: string;
  updated_at?: string;
  models: Record<
    string,
    {
      input_per_million: number;
      output_per_million: number;
    }
  >;
};

export type UsageEvent = {
  id?: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  latency_ms?: number;
  retry?: boolean;
  status?: "ok" | "error";
  step?: string;
};

export type CostLine = UsageEvent & {
  input_cost_usd: number;
  output_cost_usd: number;
  total_cost_usd: number;
};

export type CostReport = {
  currency: "USD";
  pricing_source: string;
  event_count: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_cost_usd: number;
  retry_count: number;
  error_count: number;
  p95_latency_ms: number | null;
  by_model: Record<
    string,
    {
      calls: number;
      input_tokens: number;
      output_tokens: number;
      cost_usd: number;
    }
  >;
  recommendations: string[];
  lines: CostLine[];
};
