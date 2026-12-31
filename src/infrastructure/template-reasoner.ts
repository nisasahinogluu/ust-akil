import type { AgentBrief } from "../agents/advisor.ts";
import type { SuggestionDraft } from "../agents/agent.ts";
import type { Reasoner } from "../mastermind/reasoner.ts";
import type { DecisionDraft, StrategyBrief } from "../mastermind/strategist.ts";
import type { Finding, Severity } from "../rules/rule.ts";

const URGENCY: Record<Severity, number> = { critical: 0, warning: 1, info: 2 };

/**
 * Yapay zekâ kullanmadan kural metinlerini öneriye çevirir. Demo, test ve
 * API anahtarı olmayan ortamlar içindir; yorum yapmaz.
 */
export class TemplateReasoner implements Reasoner {
  async suggest({ findings }: AgentBrief): Promise<SuggestionDraft[]> {
    return findings.map((finding) => ({
      title: finding.proposal,
      reasoning: finding.summary,
      findingIds: [finding.id],
    }));
  }

  /** Aynı bulgudan doğan önerileri birleştirir, acil olanı öne alır. */
  async decide({ suggestions, findings }: StrategyBrief): Promise<DecisionDraft[]> {
    return findings
      .toSorted((a, b) => URGENCY[a.severity] - URGENCY[b.severity])
      .map((finding) => ({
        title: finding.proposal,
        reasoning: finding.summary,
        suggestionIds: suggestions.filter(cites(finding)).map((suggestion) => suggestion.id),
      }))
      .filter((draft) => draft.suggestionIds.length > 0);
  }
}

function cites(finding: Finding) {
  return (suggestion: SuggestionDraft) => suggestion.findingIds.includes(finding.id);
}
