import type { Agent, Suggestion } from "../agents/agent.ts";
import { runAgents } from "../agents/run-agents.ts";
import type { Snapshot } from "../domain/records.ts";
import { type Decision, decide } from "../mastermind/mastermind.ts";
import type { Reasoner } from "../mastermind/reasoner.ts";
import { computeMetrics, type MetricDefinition, type Period } from "../metrics/metric.ts";
import type { Finding, Rule } from "../rules/rule.ts";
import type { StageFailure } from "../shared/stage-failure.ts";

export type AnalysisPipeline = {
  readonly metrics: readonly MetricDefinition[];
  readonly rules: readonly Rule[];
  readonly agents: readonly Agent[];
  readonly reasoner: Reasoner;
};

export type Report = {
  readonly findings: readonly Finding[];
  readonly suggestions: readonly Suggestion[];
  readonly decisions: readonly Decision[];
  readonly discardedCount: number;
  readonly failures: readonly StageFailure[];
};

/** Katmanları sırayla çalıştırır: veri, matematik, kurallar, ajanlar, üst akıl. */
export async function analyze(
  snapshot: Snapshot,
  period: Period,
  { metrics, rules, agents, reasoner }: AnalysisPipeline,
): Promise<Report> {
  const ruleInput = {
    metrics: computeMetrics(metrics, snapshot, period),
    titleOf: productTitles(snapshot),
  };
  const findings = rules.flatMap((rule) => rule.evaluate(ruleInput));
  const advice = await runAgents(agents, findings, reasoner);
  const outcome = await decide(advice.suggestions, findings, reasoner);
  return {
    findings,
    suggestions: advice.suggestions,
    decisions: outcome.decisions,
    discardedCount: advice.discardedCount + outcome.discardedCount,
    failures: [...advice.failures, ...outcome.failures],
  };
}

function productTitles(snapshot: Snapshot): (sku: string) => string {
  const titles = new Map(snapshot.products.map((product) => [product.sku, product.title]));
  return (sku) => titles.get(sku) ?? sku;
}
