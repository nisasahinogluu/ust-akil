import { expect, test } from "vitest";
import type { Suggestion } from "../src/agents/agent.ts";
import { decide } from "../src/mastermind/mastermind.ts";
import type { Strategist } from "../src/mastermind/strategist.ts";
import { finding } from "./support/fixtures.ts";

const suggestion = (id: string): Suggestion => ({
  id,
  agentId: "retail",
  title: id,
  reasoning: "",
  findingIds: ["bulgu-1"],
});

const strategistReturning = (...groups: string[][]): Strategist => ({
  decide: async () =>
    groups.map((suggestionIds) => ({
      title: suggestionIds.join("+"),
      reasoning: "",
      suggestionIds,
    })),
});

test("kararları öncelik sırasıyla numaralandırır", async () => {
  const strategist = strategistReturning(["b"], ["a"]);
  const { decisions } = await decide([suggestion("a"), suggestion("b")], [finding()], strategist);
  expect(decisions.map(({ priority, title }) => [priority, title])).toEqual([
    [1, "b"],
    [2, "a"],
  ]);
});

test("var olmayan öneriye dayanan karar atılır", async () => {
  const strategist = strategistReturning(["yok"], ["a"]);
  const result = await decide([suggestion("a")], [finding()], strategist);
  expect(result.decisions).toMatchObject([{ priority: 1, title: "a" }]);
  expect(result.discardedCount).toBe(1);
});

test("öneri yoksa yapay zekâyı çağırmaz", async () => {
  const strategist: Strategist = {
    decide: async () => {
      throw new Error("çağrılmamalıydı");
    },
  };
  expect(await decide([], [], strategist)).toEqual({
    decisions: [],
    discardedCount: 0,
    failures: [],
  });
});

test("yapay zekâ hatası rapora yazılır", async () => {
  const strategist: Strategist = {
    decide: async () => {
      throw new Error("zaman aşımı");
    },
  };
  const result = await decide([suggestion("a")], [finding()], strategist);
  expect(result.failures).toEqual([{ stage: "mastermind", reason: "zaman aşımı" }]);
});
