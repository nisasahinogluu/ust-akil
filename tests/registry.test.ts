import { expect, test } from "vitest";
import { DuplicateError, NotFoundError } from "../src/shared/errors.ts";
import { Registry } from "../src/shared/registry.ts";

test("kayıtlı öğeyi kimliğiyle bulur", () => {
  const registry = new Registry("kural", [{ id: "a" }]);
  expect(registry.get("a")).toEqual({ id: "a" });
});

test("aynı kimliğin iki kez kaydını reddeder", () => {
  expect(() => new Registry("kural", [{ id: "a" }, { id: "a" }])).toThrow(DuplicateError);
});

test("bilinmeyen kimlikte anlaşılır hata verir", () => {
  expect(() => new Registry("kural", []).get("yok")).toThrow(NotFoundError);
});
