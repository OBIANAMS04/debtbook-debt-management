// Errors the domain core raises. Each carries a stable `code` the UI and tests read, and a sentence a person can act on.

export class DebtBookError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'DebtBookError';
    this.code = code;
    this.details = details;
  }
}

/** Input that breaks a rule. `errors` lists every broken rule as { field, message }, not just the first. */
export class ValidationError extends DebtBookError {
  constructor(what, errors) {
    super('invalid', `${what}: ${errors.map((e) => e.message).join('; ')}.`, { errors });
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export class AccessDeniedError extends DebtBookError {
  constructor(message, details) {
    super('forbidden', message, details);
    this.name = 'AccessDeniedError';
  }
}

export class NotFoundError extends DebtBookError {
  constructor(message, details) {
    super('not-found', message, details);
    this.name = 'NotFoundError';
  }
}

/** The data store could not be read or written. Nothing was changed: writes are all-or-nothing. */
export class StoreUnavailableError extends DebtBookError {
  constructor(message = 'The data store is unavailable. Nothing was changed.', cause) {
    super('store-unavailable', message, cause ? { cause: String(cause.message ?? cause) } : {});
    this.name = 'StoreUnavailableError';
  }
}
