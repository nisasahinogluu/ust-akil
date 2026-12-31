import type { Finding } from "../rules/rule.ts";
import { describeError } from "../shared/errors.ts";
import { isGrounded } from "../shared/grounding.ts";
import type { StageFailure } from "../shared/stage-failure.ts";
import type { Advisor, AgentBrief } from "./advisor.ts";
import type { Agent, Suggestion } from "./agent.ts";

export type AgentsResult = {
  readonly suggestions: readonly Suggestion[];
  /** Verilen bulgulara dayanmadığı için atılan öneri sayısı. */
  readonly discardedCount: number;
  readonly failures: readonly StageFailure[];
};

export async function runAgents(
  agents: readonly Agent[],
  findings: readonly Finding[],
  advisor: Advisor,
): Promise<AgentsResult> {
  const briefs = agents
    .map((agent) => ({ agent, findings: findingsFor(agent, findings) }))
    .filter((brief) => brief.findings.length > 0);
  const results = await Promise.all(briefs.map((brief) => runAgent(brief, advisor)));
  return {
    suggestions: results.flatMap((result) => result.suggestions),
    discardedCount: results.reduce((total, result) => total + result.discardedCount, 0),
    failures: results.flatMap((result) => result.failures),
  };
}

function findingsFor(agent: Agent, findings: readonly Finding[]): Finding[] {
  return findings.filter((finding) => finding.areas.some((area) => agent.areas.includes(area)));
}

async function runAgent(brief: AgentBrief, advisor: Advisor): Promise<AgentsResult> {
  const agentId = brief.agent.id;
  try {
    const drafts = await advisor.suggest(brief);
    const knownIds = new Set(brief.findings.map((finding) => finding.id));
    const grounded = drafts.filter((draft) => isGrounded(draft.findingIds, knownIds));
    return {
      suggestions: grounded.map((draft, index) => ({
        ...draft,
        id: `${agentId}:${index + 1}`,
        agentId,
      })),
      discardedCount: drafts.length - grounded.length,
      failures: [],
    };
  } catch (error) {
    const failure = { stage: `agent:${agentId}`, reason: describeError(error) };
    return { suggestions: [], discardedCount: 0, failures: [failure] };
  }
}
