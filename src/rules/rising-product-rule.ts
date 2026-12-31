import { salesGrowth, unitsSold } from "../metrics/sales-metrics.ts";
import type { Rule } from "./rule.ts";

const RULE_ID = "rising-product";

export type RisingProductSettings = {
  /** Önceki döneme göre en az kaç kat satmalı. */
  readonly minimumGrowth: number;
  /** Tek tük satışları trend sanmamak için alt sınır. */
  readonly minimumUnits: number;
};

/** Bir kanalda satışı belirgin biçimde hızlanan ürünü bulur. */
export function createRisingProductRule(settings: RisingProductSettings): Rule {
  return {
    id: RULE_ID,
    evaluate: ({ metrics, titleOf }) =>
      metrics.of(salesGrowth).flatMap(({ subject, value }) => {
        const units = metrics.valueOf(unitsSold, subject) ?? 0;
        if (value < settings.minimumGrowth || units < settings.minimumUnits) return [];
        const title = titleOf(subject.sku);
        const growth = roundToTenth(value);
        return [
          {
            id: [RULE_ID, subject.sku, subject.channel].join(":"),
            ruleId: RULE_ID,
            areas: [subject.channel],
            severity: "info",
            subject,
            summary: `${title}: satış önceki döneme göre ${growth} katına çıktı (${units} adet)`,
            proposal: `${title}: üretimi artır veya benzer model planla`,
            facts: { unitsSold: units, growth },
          },
        ];
      }),
  };
}

function roundToTenth(value: number): number {
  return Math.round(value * 10) / 10;
}
