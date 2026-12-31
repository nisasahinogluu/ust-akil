import type { Suggestion } from "../agents/agent.ts";
import type { Finding } from "../rules/rule.ts";

export type DecisionDraft = {
  readonly title: string;
  readonly reasoning: string;
  readonly suggestionIds: readonly string[];
};

export type StrategyBrief = {
  readonly suggestions: readonly Suggestion[];
  readonly findings: readonly Finding[];
};

/** Bütün ajanların önerilerini birlikte tartan yapay zekâ. En önemliyi önce döndürür. */
export type Strategist = {
  decide(brief: StrategyBrief): Promise<DecisionDraft[]>;
};
