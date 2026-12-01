export class N8nError extends Error {
  constructor(code, message, details) {
    super(message);
    this.name = 'N8nError';
    this.code = code;
    if (details !== undefined) this.details = details;
  }
}
