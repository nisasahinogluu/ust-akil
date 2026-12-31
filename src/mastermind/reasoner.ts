import type { Advisor } from "../agents/advisor.ts";
import type { Strategist } from "./strategist.ts";

/** Hem ajanları hem üst aklı çalıştıran yapay zekâ. */
export type Reasoner = Advisor & Strategist;
