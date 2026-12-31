import { expect, test } from "vitest";
import { daysOfCover, MAX_COVER_DAYS } from "../src/metrics/days-of-cover.ts";
import { dailySales, salesGrowth, unitsSold } from "../src/metrics/sales-metrics.ts";
import { clickThroughRate } from "../src/metrics/traffic-metrics.ts";
import { daysAgo, NOW, sale, snapshot, stock, traffic } from "./support/fixtures.ts";

const period = { end: NOW, days: 10 };

test("satılan adet, iadeleri düşer ve dönem dışını saymaz", () => {
  const sales = [
    sale({ quantity: 5 }),
    sale({ quantity: -2 }),
    sale({ quantity: 9, soldAt: daysAgo(11) }),
  ];
  expect(unitsSold.compute(snapshot({ sales }), period)).toEqual([
    { metricId: "units-sold", subject: { sku: "CEKET-01", channel: "retail" }, value: 3 },
  ]);
});

test("günlük satış her lokasyon için ayrı hesaplanır", () => {
  const sales = [sale({ quantity: 20 }), sale({ quantity: 5, locationId: "moda" })];
  const values = dailySales.compute(snapshot({ sales }), period).map((metric) => metric.value);
  expect(values).toEqual([2, 0.5]);
});

test("satış artışı, önceki eşit uzunluktaki döneme oranıdır", () => {
  const sales = [sale({ quantity: 12 }), sale({ quantity: 4, soldAt: daysAgo(15) })];
  expect(salesGrowth.compute(snapshot({ sales }), period)[0]?.value).toBe(3);
});

test("önceki dönemde hiç satmayan ürünün artışı sonsuz olmaz", () => {
  const sales = [sale({ quantity: 12 })];
  expect(salesGrowth.compute(snapshot({ sales }), period)[0]?.value).toBe(12);
});

test("stok yeterliliği, stoğun kaç gün yeteceğidir", () => {
  const data = snapshot({ sales: [sale({ quantity: 20 })], stock: [stock({ quantity: 8 })] });
  expect(daysOfCover.compute(data, period)[0]?.value).toBe(4);
});

test("hiç satmayan ürünün stok yeterliliği üst sınırda kalır", () => {
  const data = snapshot({ stock: [stock({ quantity: 8 })] });
  expect(daysOfCover.compute(data, period)[0]?.value).toBe(MAX_COVER_DAYS);
});

test("tıklanma oranı yalnızca arama trafiğinden hesaplanır", () => {
  const data = snapshot({
    traffic: [
      traffic({ impressions: 1000, clicks: 10 }),
      traffic({ impressions: 1000, clicks: 30, date: daysAgo(2) }),
      traffic({ impressions: 1000, clicks: 900, source: "shopping" }),
    ],
  });
  expect(clickThroughRate.compute(data, period)[0]?.value).toBe(0.02);
});
