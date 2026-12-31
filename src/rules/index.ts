import { createLowClickThroughRule } from "./low-click-through-rule.ts";
import { createRisingProductRule } from "./rising-product-rule.ts";
import type { Rule } from "./rule.ts";
import { createStockTransferRule } from "./stock-transfer-rule.ts";

/** Başlangıç eşikleri tahmindir; işletmenin gerçek verisiyle ayarlanmalıdır. */
export const defaultRules: readonly Rule[] = [
  createStockTransferRule({ lowCoverDays: 7, highCoverDays: 45, targetCoverDays: 21 }),
  createRisingProductRule({ minimumGrowth: 1.5, minimumUnits: 10 }),
  createLowClickThroughRule({ minimumImpressions: 1000, maximumRate: 0.01 }),
];
