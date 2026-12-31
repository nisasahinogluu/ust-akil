import { expect, test } from "vitest";
import type { Advisor } from "../src/agents/advisor.ts";
import type { Agent } from "../src/agents/agent.ts";
import { runAgents } from "../src/agents/run-agents.ts";
import { finding } from "./support/fixtures.ts";

const retail: Agent = { id: "retail", name: "Perakende", areas: ["retail"], instructions: "" };
const seo: Agent = { id: "seo", name: "SEO", areas: ["seo"], instructions: "" };

const echoAdvisor: Advisor = {
  suggest: async ({ findings }) =>
    findings.map(({ id, proposal }) => ({ title: proposal, reasoning: "", findingIds: [id] })),
};

test("her ajan yalnızca kendi alanındaki bulguları görür", async () => {
  const findings = [finding({ id: "a" }), finding({ id: "b", areas: ["seo"] })];
  const { suggestions } = await runAgents([retail, seo], findings, echoAdvisor);
  expect(suggestions.map(({ agentId, findingIds }) => [agentId, findingIds])).toEqual([
    ["retail", ["a"]],
    ["seo", ["b"]],
  ]);
});

test("bulgusu olmayan ajan yapay zekâyı çağırmaz", async () => {
  const called: string[] = [];
  const advisor: Advisor = {
    suggest: async ({ agent }) => {
      called.push(agent.id);
      return [];
    },
  };
  await runAgents([retail, seo], [finding()], advisor);
  expect(called).toEqual(["retail"]);
});

test("verilmemiş bir bulguya dayanan öneri atılır", async () => {
  const advisor: Advisor = {
    suggest: async () => [
      { title: "uydurma", reasoning: "", findingIds: ["yok"] },
      { title: "dayanaksız", reasoning: "", findingIds: [] },
      { title: "sağlam", reasoning: "", findingIds: ["bulgu-1"] },
    ],
  };
  const result = await runAgents([retail], [finding()], advisor);
  expect(result.suggestions.map((item) => item.title)).toEqual(["sağlam"]);
  expect(result.discardedCount).toBe(2);
});

test("bir ajanın hatası diğer ajanları durdurmaz", async () => {
  const advisor: Advisor = {
    suggest: async (brief) => {
      if (brief.agent.id === "seo") throw new Error("model yanıt vermedi");
      return echoAdvisor.suggest(brief);
    },
  };
  const findings = [finding({ areas: ["retail", "seo"] })];
  const result = await runAgents([retail, seo], findings, advisor);
  expect(result.suggestions).toHaveLength(1);
  expect(result.failures).toEqual([{ stage: "agent:seo", reason: "model yanıt vermedi" }]);
});
