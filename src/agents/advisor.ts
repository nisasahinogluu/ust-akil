import type { Finding } from "../rules/rule.ts";
import type { Agent, SuggestionDraft } from "./agent.ts";

export type AgentBrief = { readonly agent: Agent; readonly findings: readonly Finding[] };

/** Bir ajanın gözünden bulguları yorumlayan yapay zekâ. */
export type Advisor = {
  suggest(brief: AgentBrief): Promise<SuggestionDraft[]>;
};
