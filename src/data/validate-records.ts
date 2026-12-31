import { type RecordKind, type RecordTypes, recordDefinitions } from "../domain/records.ts";

export type ValidatedRecords<Item> = {
  readonly accepted: readonly Item[];
  readonly rejectedCount: number;
};

export function validateRecords<Kind extends RecordKind>(
  kind: Kind,
  records: readonly unknown[],
): ValidatedRecords<RecordTypes[Kind]> {
  const { schema } = recordDefinitions[kind];
  const accepted = records.flatMap((record) => {
    const parsed = schema.safeParse(record);
    return parsed.success ? [parsed.data] : [];
  });
  return { accepted, rejectedCount: records.length - accepted.length };
}
