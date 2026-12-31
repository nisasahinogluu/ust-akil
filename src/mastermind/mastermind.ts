import type { Suggestion } from "../agents/agent.ts";
import type { Finding } from "../rules/rule.ts";
import { describeError } from "../shared/errors.ts";
import { isGrounded } from "../shared/grounding.ts";
import type { StageFailure } from "../shared/stage-failure.ts";
import type { DecisionDraft, Strategist } from "./strategist.ts";

/** Kullanıcıya sunulan nihai öneri. Kendiliğinden hiçbir işlem başlatmaz. */
export type Decision = DecisionDraft & {
  /** 1 en önemlidir. */
  readonly priority: number;
};

export type MastermindResult = {
  readonly decisions: readonly Decision[];
  readonly discardedCount: number;
  readonly failures: readonly StageFailure[];
};

const NOTHING_TO_DECIDE: MastermindResult = { decisions: [], discardedCount: 0, failures: [] };

export async function decide(
  suggestions: readonly Suggestion[],
  findings: readonly Finding[],
  strategist: Strategist,
): Promise<MastermindResult> {
  if (suggestions.length === 0) return NOTHING_TO_DECIDE;
  try {
    const drafts = await strategist.decide({ suggestions, findings });
    const knownIds = new Set(suggestions.map((suggestion) => suggestion.id));
    const grounded = drafts.filter((draft) => isGrounded(draft.suggestionIds, knownIds));
    return {
      decisions: grounded.map((draft, index) => ({ ...draft, priority: index + 1 })),
      discardedCount: drafts.length - grounded.length,
      failures: [],
    };
  } catch (error) {
    const failure = { stage: "mastermind", reason: describeError(error) };
    return { ...NOTHING_TO_DECIDE, failures: [failure] };
  }
}
