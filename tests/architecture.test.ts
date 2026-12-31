import { globSync, readFileSync } from "node:fs";
import { dirname, normalize } from "node:path";
import { expect, test } from "vitest";

/** Her katmanın kullanabileceği katmanlar. Yeni katman eklenince buraya yazılır. */
const allowedImports: Record<string, readonly string[]> = {
  shared: [],
  domain: ["shared"],
  connections: ["domain", "shared"],
  data: ["connections", "domain", "shared"],
  metrics: ["domain", "shared"],
  rules: ["metrics", "domain", "shared"],
  agents: ["rules", "domain", "shared"],
  mastermind: ["agents", "rules", "domain", "shared"],
  infrastructure: ["mastermind", "agents", "rules", "data", "connections", "domain", "shared"],
};

const layerOf = (path: string) => path.split("/")[1] ?? "";

function importsOf(file: string): string[] {
  const matches = readFileSync(file, "utf8").matchAll(/from "(\.[^"]+)"/g);
  return [...matches].map(([, path = ""]) => normalize(`${dirname(file)}/${path}`));
}

test.each(Object.entries(allowedImports))(
  "%s katmanı yalnızca izinli katmanları kullanır",
  (layer, allowed) => {
    const violations = globSync(`src/${layer}/**/*.ts`).flatMap((file) =>
      importsOf(file)
        .filter((target) => layerOf(target) !== layer && !allowed.includes(layerOf(target)))
        .map((target) => `${file} -> ${target}`),
    );
    expect(violations).toEqual([]);
  },
);
