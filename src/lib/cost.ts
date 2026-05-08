/**
 * Cost calculation for Claude Sonnet 4.6 (USD per 1M tokens).
 * Source: https://www.anthropic.com/pricing
 */
const PRICE_PER_MTOK = {
  input: 3.0,
  output: 15.0,
  cacheWrite5m: 3.75,
  cacheRead: 0.3,
};

export type Usage = {
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
};

export function estimateCostUsd(u: Usage): number {
  const inp = (u.input_tokens ?? 0) / 1_000_000;
  const out = (u.output_tokens ?? 0) / 1_000_000;
  const cacheW = (u.cache_creation_input_tokens ?? 0) / 1_000_000;
  const cacheR = (u.cache_read_input_tokens ?? 0) / 1_000_000;
  return (
    inp * PRICE_PER_MTOK.input +
    out * PRICE_PER_MTOK.output +
    cacheW * PRICE_PER_MTOK.cacheWrite5m +
    cacheR * PRICE_PER_MTOK.cacheRead
  );
}

export function formatCost(usd: number): string {
  if (usd < 0.01) return `<$0.01`;
  if (usd < 1) return `$${usd.toFixed(3).replace(/0$/, "")}`;
  return `$${usd.toFixed(2)}`;
}

export function totalTokens(u: Usage): number {
  return (
    (u.input_tokens ?? 0) +
    (u.output_tokens ?? 0) +
    (u.cache_creation_input_tokens ?? 0) +
    (u.cache_read_input_tokens ?? 0)
  );
}

/** Fraction of input tokens that came from cache (0–1). */
export function cacheHitRate(u: Usage): number {
  const cached = u.cache_read_input_tokens ?? 0;
  const total =
    cached +
    (u.input_tokens ?? 0) +
    (u.cache_creation_input_tokens ?? 0);
  return total > 0 ? cached / total : 0;
}
