import type { RecordKind, RecordTypes, Snapshot } from "../domain/records.ts";

export type RecordOrigin = { readonly workspaceId: string; readonly connectionId: string };

export type RecordStore = {
  /** Aynı anahtarlı kaydı günceller, yenisini ekler. */
  upsert<Kind extends RecordKind>(
    origin: RecordOrigin,
    kind: Kind,
    records: readonly RecordTypes[Kind][],
  ): Promise<void>;
  snapshot(workspaceId: string): Promise<Snapshot>;
  removeConnection(origin: RecordOrigin): Promise<void>;
};
