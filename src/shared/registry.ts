import { DuplicateError, NotFoundError } from "./errors.ts";

type Identified = { readonly id: string };

/** Sisteme takılan parçaların (bağlantı, ölçüm, kural, ajan) ortak listesi. */
export class Registry<Item extends Identified> {
  readonly #items = new Map<string, Item>();
  readonly #label: string;

  constructor(label: string, items: readonly Item[]) {
    this.#label = label;
    for (const item of items) this.#add(item);
  }

  get(id: string): Item {
    const item = this.#items.get(id);
    if (!item) throw new NotFoundError(`Bilinmeyen ${this.#label}: ${id}`);
    return item;
  }

  list(): Item[] {
    return [...this.#items.values()];
  }

  #add(item: Item): void {
    if (this.#items.has(item.id)) {
      throw new DuplicateError(`Aynı kimlikle iki ${this.#label} var: ${item.id}`);
    }
    this.#items.set(item.id, item);
  }
}
