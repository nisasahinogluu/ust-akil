import { clickThroughRate, searchImpressions } from "../metrics/traffic-metrics.ts";
import type { Rule } from "./rule.ts";

const RULE_ID = "low-click-through";

export type LowClickThroughSettings = {
  /** Oranın anlamlı olması için gereken en az gösterim. */
  readonly minimumImpressions: number;
  /** Bu oranın (0-1) altı düşük sayılır. */
  readonly maximumRate: number;
};

/** Aramada çok görünen ama az tıklanan ürün sayfalarını bulur. */
export function createLowClickThroughRule(settings: LowClickThroughSettings): Rule {
  return {
    id: RULE_ID,
    evaluate: ({ metrics, titleOf }) =>
      metrics.of(clickThroughRate).flatMap(({ subject, value: rate }) => {
        const impressions = metrics.valueOf(searchImpressions, subject) ?? 0;
        if (impressions < settings.minimumImpressions || rate >= settings.maximumRate) return [];
        const title = titleOf(subject.sku);
        const ratePercent = Math.round(rate * 10_000) / 100;
        return [
          {
            id: [RULE_ID, subject.sku, subject.channel].join(":"),
            ruleId: RULE_ID,
            areas: ["seo"],
            severity: "warning",
            subject,
            summary: `${title}: aramada ${impressions} kez göründü, tıklanma oranı %${ratePercent}`,
            proposal: `${title}: sayfa başlığını ve açıklamasını yenile`,
            facts: { impressions, ratePercent },
          },
        ];
      }),
  };
}
