import { DAY_MS } from "../shared/clock.ts";
import type { Period } from "./metric.ts";

export function startOf(period: Period): Date {
  return new Date(period.end.getTime() - period.days * DAY_MS);
}

export function precedingPeriod(period: Period): Period {
  return { end: startOf(period), days: period.days };
}

export function isWithin(date: Date, period: Period): boolean {
  return date > startOf(period) && date <= period.end;
}
