import { randomBytes } from "node:crypto";
import { expect, test } from "vitest";
import { createUstAkil } from "../src/app/create-ust-akil.ts";
import { demoConnectors } from "../src/demo/demo-connectors.ts";
import { TemplateReasoner } from "../src/infrastructure/template-reasoner.ts";

test("bağlanan kaynaklardan sıralı kararlara uçtan uca ulaşır", async () => {
  const ustAkil = createUstAkil({
    connectors: demoConnectors,
    reasoner: new TemplateReasoner(),
    encryptionKey: randomBytes(32),
  });
  for (const connector of demoConnectors) {
    await ustAkil.connections.connectWithKeys("isletme-1", connector.id, { apiKey: "demo" });
  }
  const syncResults = await ustAkil.sync("isletme-1");
  const report = await ustAkil.analyze("isletme-1");

  expect(syncResults.every((result) => result.status === "synced")).toBe(true);
  expect(new Set(report.findings.map((item) => item.ruleId))).toEqual(
    new Set(["stock-transfer", "rising-product", "low-click-through"]),
  );
  expect(report.decisions[0]?.priority).toBe(1);
  expect(report.failures).toEqual([]);
});

test("veri yokken boş rapor üretir", async () => {
  const ustAkil = createUstAkil({
    connectors: [],
    reasoner: new TemplateReasoner(),
    encryptionKey: randomBytes(32),
  });
  expect(await ustAkil.analyze("isletme-1")).toMatchObject({ findings: [], decisions: [] });
});
