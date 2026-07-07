export class HttpError extends Error {
  public readonly expose: boolean;

  constructor(
    public readonly statusCode: number,
    message: string,
    options: {
      expose?: boolean;
      cause?: unknown;
    } = {}
  ) {
    super(message, { cause: options.cause });
    this.name = "HttpError";
    this.expose = options.expose ?? statusCode < 500;
  }
}

export function toPublicError(error: unknown) {
  if (error instanceof HttpError) {
    return {
      statusCode: error.statusCode,
      message: error.expose ? error.message : "Internal server error.",
    };
  }

  if (error instanceof SyntaxError) {
    return {
      statusCode: 400,
      message: "Request body is invalid JSON.",
    };
  }

  return {
    statusCode: 500,
    message: "Internal server error.",
  };
}
