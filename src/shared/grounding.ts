/** Taslağın dayanağı var mı ve hepsi gerçekten bizim verdiğimiz kimlikler mi? */
export function isGrounded(citedIds: readonly string[], knownIds: ReadonlySet<string>): boolean {
  return citedIds.length > 0 && citedIds.every((id) => knownIds.has(id));
}
