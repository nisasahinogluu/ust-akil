import { randomBytes } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import type { Report } from "../app/analyze.ts";
import { createUstAkil } from "../app/create-ust-akil.ts";
import { ClaudeReasoner } from "../infrastructure/claude-reasoner.ts";
import { TemplateReasoner } from "../infrastructure/template-reasoner.ts";
import type { Reasoner } from "../mastermind/reasoner.ts";
import { demoConnectors } from "./demo-connectors.ts";

const WORKSPACE_ID = "demo-isletme";

function chooseReasoner(): Reasoner {
  if (process.argv.includes("--claude")) return new ClaudeReasoner(new Anthropic());
  console.log("Yapay zekâ kapalı; öneriler kural metinlerinden geliyor. Açmak için: --claude\n");
  return new TemplateReasoner();
}

function printReport(report: Report): void {
  console.log(`${report.findings.length} bulgu, ${report.suggestions.length} ajan önerisi\n`);
  for (const decision of report.decisions) {
    console.log(`${decision.priority}. ${decision.title}`);
    console.log(`   Neden: ${decision.reasoning}`);
    console.log(`   Dayanak: ${decision.suggestionIds.join(", ")}\n`);
  }
  for (const failure of report.failures)
    console.error(`Hata (${failure.stage}): ${failure.reason}`);
}

const ustAkil = createUstAkil({
  connectors: demoConnectors,
  reasoner: chooseReasoner(),
  encryptionKey: randomBytes(32),
});

for (const connector of ustAkil.connections.availableConnectors()) {
  await ustAkil.connections.connectWithKeys(WORKSPACE_ID, connector.id, { apiKey: "demo" });
  console.log(`Bağlandı: ${connector.name}`);
}
await ustAkil.sync(WORKSPACE_ID);
printReport(await ustAkil.analyze(WORKSPACE_ID));
