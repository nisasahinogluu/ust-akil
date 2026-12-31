import type { Area } from "../rules/rule.ts";

/** Ajan bir veri tanımıdır: hangi alana bakar ve nasıl düşünür. */
export type Agent = {
  readonly id: string;
  readonly name: string;
  readonly areas: readonly Area[];
  readonly instructions: string;
};

export type SuggestionDraft = {
  readonly title: string;
  readonly reasoning: string;
  readonly findingIds: readonly string[];
};

export type Suggestion = SuggestionDraft & {
  readonly id: string;
  readonly agentId: string;
};
