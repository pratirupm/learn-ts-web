export class DomainError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 400, code = 'bad_request') {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
  }
}

export class InvalidInput extends DomainError {
  readonly errors: Record<string, string>;

  constructor(message: string, errors: Record<string, string> = {}) {
    super(message, 422, 'invalid_input');
    this.errors = errors;
  }
}

export class NotFound extends DomainError {
  constructor(message = 'That item does not exist.') {
    super(message, 404, 'not_found');
  }
}

export class Conflict extends DomainError {
  constructor(message = 'That already exists.') {
    super(message, 409, 'conflict');
  }
}

export class Unauthorized extends DomainError {
  constructor(message = 'Sign in to continue.') {
    super(message, 401, 'unauthorized');
  }
}

export class Forbidden extends DomainError {
  constructor(message = 'You do not have permission to do that.') {
    super(message, 403, 'forbidden');
  }
}
