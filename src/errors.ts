/**
 * Custom error types for x-client-transaction-id.
 */

/** Options accepted by the constructors of the base error classes. */
export interface ClientTransactionErrorOptions {
  /** The underlying error, exposed as `Error#cause` */
  cause?: unknown;
  /** Machine-readable error code; each class has its own default */
  code?: string;
}

/** Base error class for all client transaction related errors. */
export class ClientTransactionError extends Error {
  /** Machine-readable error code, such as `X_WEB_MODULE_FETCH_ERROR` */
  readonly code: string;

  /**
   * Creates a new ClientTransactionError.
   * @param message Error message
   * @param options Optional cause and error code
   */
  constructor(message: string, options: ClientTransactionErrorOptions = {}) {
    super(message, options.cause ? { cause: options.cause } : undefined);
    this.name = new.target.name;
    this.code = options.code ?? "CLIENT_TRANSACTION_ERROR";
  }
}

/** Error thrown when ClientTransaction initialization fails. */
export class ClientTransactionInitializationError extends ClientTransactionError {
  /**
   * Creates a new ClientTransactionInitializationError.
   * @param message Error message
   * @param options Optional cause and error code
   */
  constructor(message: string, options: ClientTransactionErrorOptions = {}) {
    super(message, {
      code: options.code ?? "CLIENT_TRANSACTION_INITIALIZATION_ERROR",
      cause: options.cause,
    });
  }
}

/** Error thrown when key byte indices cannot be extracted from the web signer module. */
export class KeyByteIndicesExtractionError extends ClientTransactionInitializationError {
  /**
   * Creates a new KeyByteIndicesExtractionError.
   * @param detail What the search for the signer module found
   */
  constructor(detail?: string) {
    super(
      `Unable to extract key byte indices from the X web signer module.${detail ? ` ${detail}` : ""}`,
      { code: "KEY_BYTE_INDICES_EXTRACTION_ERROR" },
    );
  }
}

/** Error thrown when the twitter-site-verification meta tag is not found. */
export class SiteVerificationKeyNotFoundError extends ClientTransactionInitializationError {
  constructor() {
    super(
      "Unable to find the twitter-site-verification meta tag in the homepage document.",
      { code: "SITE_VERIFICATION_KEY_NOT_FOUND_ERROR" },
    );
  }
}

/** Error thrown when animation frame data cannot be built for a given row. */
export class AnimationFrameDataError extends ClientTransactionInitializationError {
  /** Frame row selected by the verification key */
  readonly rowIndex: number;

  /**
   * Creates a new AnimationFrameDataError.
   * @param rowIndex Row index that failed
   */
  constructor(rowIndex: number) {
    super(
      `Unable to build animation data for row ${rowIndex}. The homepage animation markup may have changed.`,
      { code: "ANIMATION_FRAME_DATA_ERROR" },
    );
    this.rowIndex = rowIndex;
  }
}

/** Error thrown when ClientTransaction is used before initialization. */
export class ClientTransactionNotInitializedError extends ClientTransactionError {
  constructor() {
    super(
      "ClientTransaction has not been initialized. Call initialize() or use ClientTransaction.create() first.",
      { code: "CLIENT_TRANSACTION_NOT_INITIALIZED_ERROR" },
    );
  }
}

/** Error thrown when fetching the X homepage fails. */
export class XHomePageFetchError extends ClientTransactionError {
  /** HTTP status code of the failed response */
  readonly status: number;
  /** HTTP status text of the failed response */
  readonly statusText: string;

  /**
   * Creates a new XHomePageFetchError.
   * @param status HTTP status code
   * @param statusText HTTP status text
   */
  constructor(status: number, statusText: string) {
    super(`Unable to fetch the X homepage: ${status} ${statusText}.`, {
      code: "X_HOMEPAGE_FETCH_ERROR",
    });
    this.status = status;
    this.statusText = statusText;
  }
}

/** Error thrown when interpolation inputs have mismatched lengths. */
export class InterpolationInputError extends ClientTransactionError {
  /** Length of the `fromList` array */
  readonly fromLength: number;
  /** Length of the `toList` array */
  readonly toLength: number;

  /**
   * Creates a new InterpolationInputError.
   * @param fromLength Length of the from array
   * @param toLength Length of the to array
   */
  constructor(fromLength: number, toLength: number) {
    super(
      `Interpolation requires arrays of the same length, but received ${fromLength} and ${toLength}.`,
      { code: "INTERPOLATION_INPUT_ERROR" },
    );
    this.fromLength = fromLength;
    this.toLength = toLength;
  }
}
