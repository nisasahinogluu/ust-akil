import { expect, test } from "vitest";
import type { Snapshot } from "../src/domain/records.ts";
import { defaultMetrics } from "../src/metrics/index.ts";
import { computeMetrics } from "../src/metrics/metric.ts";
import { createLowClickThroughRule } from "../src/rules/low-click-through-rule.ts";
import { createRisingProductRule } from "../src/rules/rising-product-rule.ts";
import type { Rule } from "../src/rules/rule.ts";
import { createStockTransferRule } from "../src/rules/stock-transfer-rule.ts";
import { NOW, sale, snapshot, stock, traffic } from "./support/fixtures.ts";

const period = { end: NOW, days: 10 };

function evaluate(rule: Rule, data: Partial<Snapshot>) {
  const full = snapshot(data);
  return rule.evaluate({
    metrics: computeMetrics(defaultMetrics, full, period),
    titleOf: (sku) => sku,
  });
}

const transferRule = createStockTransferRule({
  lowCoverDays: 7,
  highCoverDays: 45,
  targetCoverDays: 21,
});

test("stok fazlası olan yerden biten yere aktarım önerir", () => {
  const findings = evaluate(transferRule, {
    sales: [sale({ quantity: 10 })],
    stock: [stock({ quantity: 3 }), stock({ locationId: "moda", quantity: 50 })],
  });
  expect(findings).toHaveLength(1);
  // Hedef 21 gün x günde 1 adet = 21; eldeki 3 düşülür.
  expect(findings[0]?.facts).toMatchObject({ from: "moda", to: "kadikoy", quantity: 18 });
});

test("aynı fazla stok iki mağazaya birden söz verilmez", () => {
  const findings = evaluate(transferRule, {
    sales: [sale({ quantity: 10 }), sale({ quantity: 10, locationId: "besiktas" })],
    stock: [
      stock({ quantity: 0 }),
      stock({ locationId: "besiktas", quantity: 1 }),
      stock({ locationId: "moda", quantity: 30 }),
    ],
  });
  const total = findings.reduce((sum, item) => sum + Number(item.facts.quantity), 0);
  expect(findings).toHaveLength(2);
  expect(total).toBe(30);
});

test("fazla stok yoksa aktarım önermez", () => {
  const findings = evaluate(transferRule, {
    sales: [sale({ quantity: 10 })],
    stock: [stock({ quantity: 3 }), stock({ locationId: "moda", quantity: 0 })],
  });
  expect(findings).toEqual([]);
});

test("farklı kanallar arası aktarım iki kanalın ajanına da gider", () => {
  const [found] = evaluate(transferRule, {
    sales: [sale({ quantity: 10, channel: "website", locationId: "depo" })],
    stock: [
      stock({ channel: "website", locationId: "depo", quantity: 0 }),
      stock({ channel: "wholesale", locationId: "merkez", quantity: 90 }),
    ],
  });
  expect(found?.areas).toEqual(["wholesale", "website"]);
});

const risingRule = createRisingProductRule({ minimumGrowth: 1.5, minimumUnits: 10 });

test("hızla artan ürünü bulur", () => {
  const findings = evaluate(risingRule, { sales: [sale({ quantity: 12 })] });
  expect(findings).toMatchObject([{ areas: ["retail"], facts: { unitsSold: 12, growth: 12 } }]);
});

test("az satan ürünün artışını trend saymaz", () => {
  expect(evaluate(risingRule, { sales: [sale({ quantity: 9 })] })).toEqual([]);
});

const clickRule = createLowClickThroughRule({ minimumImpressions: 1000, maximumRate: 0.01 });

test("çok görünen ama az tıklanan ürünü SEO alanına bildirir", () => {
  const findings = evaluate(clickRule, { traffic: [traffic({ impressions: 5000, clicks: 10 })] });
  expect(findings).toMatchObject([{ areas: ["seo"], subject: { sku: "CEKET-01" } }]);
});

test("az görünen ürünü tıklanma oranıyla yargılamaz", () => {
  expect(evaluate(clickRule, { traffic: [traffic({ impressions: 500, clicks: 0 })] })).toEqual([]);
});
