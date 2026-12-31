import type { Channel } from "../domain/channel.ts";
import type { MetricSet, Subject } from "../metrics/metric.ts";

/** Bir bulgunun ilgilendirdiği iş alanı; ajanlar buna göre seçilir. */
export type Area = Channel | "seo";

export type Severity = "info" | "warning" | "critical";

/** Kuralın tespiti. Yapay zekâ yalnızca bulguları yorumlar, sayı üretmez. */
export type Finding = {
  readonly id: string;
  readonly ruleId: string;
  readonly areas: readonly Area[];
  readonly severity: Severity;
  readonly subject: Subject;
  readonly summary: string;
  readonly proposal: string;
  /** Tespitin dayandığı sayılar ve yerler. */
  readonly facts: Readonly<Record<string, number | string>>;
};

export type RuleInput = {
  readonly metrics: MetricSet;
  /** Ürün adını verir; ad bilinmiyorsa ürün kodunu döndürür. */
  readonly titleOf: (sku: string) => string;
};

export type Rule = {
  readonly id: string;
  evaluate(input: RuleInput): Finding[];
};
