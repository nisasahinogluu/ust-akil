import Anthropic from "@anthropic-ai/sdk";
import { expect, test } from "vitest";
import type { Agent } from "../src/agents/agent.ts";
import { ClaudeReasoner } from "../src/infrastructure/claude-reasoner.ts";
import { ReasoningError } from "../src/shared/errors.ts";
import { finding } from "./support/fixtures.ts";

const agent: Agent = {
  id: "retail",
  name: "Perakende",
  areas: ["retail"],
  instructions: "Mağazaları izle.",
};

/** Gerçek SDK'yı, ağ yerine hazır yanıt döndürerek çalıştırır. */
function createReasoner(text: string, stopReason = "end_turn") {
  const requests: Record<string, unknown>[] = [];
  const client = new Anthropic({
    apiKey: "test",
    maxRetries: 0,
    fetch: async (_url, init) => {
      requests.push(JSON.parse(String(init?.body)));
      return Response.json({
        id: "msg_1",
        type: "message",
        role: "assistant",
        model: "claude-opus-5-6",
        content: text ? [{ type: "text", text }] : [],
        stop_reason: stopReason,
        stop_sequence: null,
        usage: { input_tokens: 1, output_tokens: 1 },
      });
    },
  });
  return { reasoner: new ClaudeReasoner(client), requests };
}

test("ajanın görevini ve bulguları gönderir, önerileri okur", async () => {
  const draft = { title: "Kaydır", reasoning: "Stok bitiyor", findingIds: ["bulgu-1"] };
  const { reasoner, requests } = createReasoner(JSON.stringify({ suggestions: [draft] }));
  expect(await reasoner.suggest({ agent, findings: [finding()] })).toEqual([draft]);
  expect(String(requests[0]?.system)).toContain("Mağazaları izle.");
  expect(JSON.stringify(requests[0]?.messages)).toContain("bulgu-1");
});

test("önerilerden karar üretir", async () => {
  const draft = { title: "Önce stok", reasoning: "Acil", suggestionIds: ["retail:1"] };
  const { reasoner } = createReasoner(JSON.stringify({ decisions: [draft] }));
  const suggestion = {
    id: "retail:1",
    agentId: "retail",
    title: "Kaydır",
    reasoning: "",
    findingIds: ["bulgu-1"],
  };
  expect(await reasoner.decide({ suggestions: [suggestion], findings: [finding()] })).toEqual([
    draft,
  ]);
});

test("model yanıtı reddederse açık hata verir", async () => {
  const { reasoner } = createReasoner("", "refusal");
  await expect(reasoner.suggest({ agent, findings: [finding()] })).rejects.toThrow(ReasoningError);
});

test("yarım kalan yanıtı kullanmaz", async () => {
  const { reasoner } = createReasoner('{"suggestions": [', "max_tokens");
  await expect(reasoner.suggest({ agent, findings: [finding()] })).rejects.toThrow(ReasoningError);
});
