/** Beklenen, kullanıcıya açıklanabilir hataların ortak atası. */
export class UstAkilError extends Error {
  override name = "UstAkilError";
}

export class NotFoundError extends UstAkilError {
  override name = "NotFoundError";
}

export class DuplicateError extends UstAkilError {
  override name = "DuplicateError";
}

export class InvalidCredentialsError extends UstAkilError {
  override name = "InvalidCredentialsError";
}

export class ReasoningError extends UstAkilError {
  override name = "ReasoningError";
}

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
