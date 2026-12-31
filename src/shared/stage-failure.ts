/** Analizin bir adımı çalışamadı; geri kalan adımlar devam etti. */
export type StageFailure = { readonly stage: string; readonly reason: string };
